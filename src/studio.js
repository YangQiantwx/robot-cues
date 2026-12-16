const byId = (id) => document.getElementById(id);
const scenarios = {
  match: { arm: "up", word: "up", expected: "up" },
  conflict: { arm: "down", word: "up", expected: "none" },
  still: { arm: "still", word: "down", expected: "none" },
};
const host = byId("viewport"),
  preview = byId("model-preview"),
  pill = byId("viewer-kind"),
  hint = byId("view-hint");
let model = null,
  mode = "robot",
  phase = "idle",
  trial = null,
  start = 0,
  timers = [],
  audio = null,
  epoch = 0,
  currentPose = "still",
  fallback = false;
const setStatus = (text) => {
  byId("trial-status").textContent = text;
};
const buttons = () => document.querySelectorAll(".reply button");
function setPose(dir) {
  currentPose = dir;
  model?.pose(dir);
  byId("screen-arm").className = dir;
  byId("screen-status").textContent =
    dir === "up" ? "Raised" : dir === "down" ? "Lowered" : "Still";
}
function viewMode() {
  const tablet = mode === "tablet";
  host.classList.toggle("tablet", tablet);
  host.querySelector(".tablet-cue").hidden = !tablet;
  byId("viewer-title").textContent = tablet ? "iPad cue" : "Booster K1";
  pill.textContent = tablet
    ? "Screen stimulus"
    : fallback
      ? "Photo preview"
      : "3D model";
  hint.textContent = tablet
    ? "Simulated on-screen arm"
    : fallback
      ? "Robot cue described in the trial status"
      : "Drag to rotate the model";
  byId("view-reset").hidden = tablet || fallback;
}
function useFallback() {
  model = null;
  fallback = true;
  viewMode();
}
const observer = new IntersectionObserver(
  (entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    observer.disconnect();
    window.HRIDemo?.prepareSounds?.("direction");
    import("./model.js")
      .then((m) => m.buildViewer(host, preview, useFallback))
      .then((m) => {
        model = m;
        model.pose(currentPose);
      })
      .catch(useFallback);
  },
  { rootMargin: "400px" },
);
observer.observe(host);
byId("view-reset").addEventListener("click", () => model?.reset());
function stop() {
  epoch++;
  timers.forEach(clearTimeout);
  timers = [];
  if (audio) {
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio = null;
  }
}
function later(fn, ms) {
  const token = epoch;
  timers.push(
    setTimeout(() => {
      if (token === epoch) fn();
    }, ms),
  );
}
function event(name, detail = {}) {
  trial.events.push({
    elapsed_ms: Math.round(performance.now() - start),
    event: name,
    ...detail,
  });
  const row = document.createElement("li"),
    label = document.createElement("span"),
    time = document.createElement("time");
  label.textContent = name;
  time.textContent =
    "+" + (trial.events.at(-1).elapsed_ms / 1000).toFixed(2) + " s";
  row.append(label, time);
  const list = byId("events");
  list.append(row);
  list.scrollTop = list.scrollHeight;
}
function updateControls() {
  byId("studio").dataset.phase = phase;
  buttons().forEach((b) => (b.disabled = phase !== "window"));
  byId("play").disabled = ["moving", "speaking", "window"].includes(phase);
  byId("play").firstChild.textContent =
    phase === "done"
      ? "Replay cue "
      : phase === "idle"
        ? "Play cue "
        : "Trial running ";
  byId("export").disabled = phase !== "done";
}
function reset() {
  stop();
  phase = "idle";
  trial = null;
  setPose("still");
  setStatus("Ready to run a trial.");
  byId("events").innerHTML =
    '<li class="empty">Waiting for the first cue…</li>';
  updateControls();
  viewMode();
}
document.querySelectorAll("[data-mode]").forEach((b) =>
  b.addEventListener("click", () => {
    if (mode === b.dataset.mode) return;
    mode = b.dataset.mode;
    document
      .querySelectorAll("[data-mode]")
      .forEach((el) => el.setAttribute("aria-pressed", String(el === b)));
    reset();
  }),
);
byId("scenario").addEventListener("change", reset);
function finish() {
  phase = "done";
  const actual = trial.taps[0]?.direction || "none",
    expected = trial.stimulus.expected;
  const outcome =
    actual === expected
      ? actual === "none"
        ? "correct withholding"
        : "correct tap"
      : expected === "none"
        ? "false alarm"
        : actual === "none"
          ? "missed tap"
          : "wrong direction";
  trial.result = {
    first_response: actual,
    expected_response: expected,
    outcome,
  };
  event("window.closed", { outcome });
  setStatus(
    "Window closed · " +
      outcome +
      ". " +
      (trial.taps.length > 1 ? "The first tap determines the response." : ""),
  );
  updateControls();
}
function deliver() {
  phase = "speaking";
  const config = trial.stimulus;
  setStatus(
    "Arm " +
      (config.arm === "still"
        ? "still"
        : config.arm === "up"
          ? "raised"
          : "lowered") +
      " · spoken word “" +
      config.word +
      "”.",
  );
  event("word.started", { word: config.word });
  let opened = false;
  const token = epoch;
  function openWindow(source) {
    if (opened || token !== epoch) return;
    opened = true;
    phase = "window";
    event("word.ended", { source });
    event("window.opened", { duration_ms: 5000 });
    setStatus(
      "“" +
        config.word +
        "” · arm " +
        (config.arm === "up"
          ? "raised"
          : config.arm === "down"
            ? "lowered"
            : "still") +
        ". Tap or wait five seconds.",
    );
    updateControls();
    later(finish, 5000);
  }
  audio = window.HRIDemo?.cueAudio?.(config.word)
    ?? new Audio("/tasks/demo-assets/" + config.word + ".wav");
  audio.onended = () => openWindow("audio");
  const captionOnly = () => {
    if (opened || token !== epoch) return;
    if (audio) {
      audio.pause();
      audio.onended = null;
    }
    openWindow("caption");
  };
  audio.onerror = () => later(captionOnly, 500);
  audio.play().catch(() => later(captionOnly, 500));
  later(captionOnly, 2500);
}
byId("play").addEventListener("click", () => {
  stop();
  // On stacked layouts the play button can be in view while the cue is offscreen.
  if (window.matchMedia("(max-width: 800px)").matches) {
    const top = host.getBoundingClientRect().top;
    const bottom = document.querySelector(".reply").getBoundingClientRect().bottom;
    if (top < 60 || bottom > window.innerHeight) {
      host.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }
  phase = "moving";
  const config = scenarios[byId("scenario").value];
  trial = {
    synthetic: true,
    schema: "robot-cues/browser-trial-v1",
    task: "direction_matching",
    cue_source: mode,
    stimulus: { ...config },
    events: [],
    taps: [],
  };
  start = performance.now();
  byId("events").replaceChildren();
  event("trial.started");
  updateControls();
  setPose("still");
  setStatus("Preparing the cue…");
  if (mode === "robot")
    event("motion.requested", { arm: "right", target: config.arm });
  later(() => {
    setPose(config.arm);
    if (mode === "tablet") event("screen.cue", { target: config.arm });
  }, 160);
  later(
    () => {
      if (mode === "robot") event("motion.ready", { simulated: true });
      deliver();
    },
    mode === "robot" ? 920 : 360,
  );
});
buttons().forEach((b) =>
  b.addEventListener("click", () => {
    if (phase !== "window") return;
    const direction = b.dataset.answer;
    event("response.tap", { direction });
    trial.taps.push({ direction, elapsed_ms: trial.events.at(-1).elapsed_ms });
    setStatus(
      "Tap recorded · " +
        direction +
        ". The window remains open for five seconds.",
    );
  }),
);
byId("export").addEventListener("click", () => {
  if (!trial || phase !== "done") return;
  const u = URL.createObjectURL(
    new Blob([JSON.stringify(trial, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = u;
  link.download = "robot-cues-example.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
});
viewMode();
