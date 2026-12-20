const byId = (id) => document.getElementById(id);
const scenarios = {
  match: { arm: "up", word: "up", phrase: "red_kite_goes_up", expected: "up" },
  conflict: { arm: "down", word: "up", phrase: "red_kite_goes_up", expected: "none" },
  still: { arm: "still", word: "down", phrase: "elevator_goes_down", expected: "none" },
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
  audio?.stop();
  audio = null;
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
// The example, full task and studio share one speaker.
let sampleAudio;
function stopSample() {
  sampleAudio?.stop();
  sampleAudio = null;
  document.querySelector(".sample .listen")?.setAttribute("aria-pressed", "false");
}
function leaveTrial() {
  if (["moving", "speaking", "window"].includes(phase)) reset();
  stopSample();
}
byId("try-task").addEventListener("click", leaveTrial);
byId("task-list").addEventListener("click", stopSample);
byId("task-detail").addEventListener("click", (event) => {
  const button = event.target.closest(".listen");
  if (!button || !window.HRIDemo) return;
  if (sampleAudio) return stopSample();
  leaveTrial();
  window.HRIDemo.enableSound();
  const cue = window.HRIDemo.directionCue("red_kite_goes_up", true);
  button.setAttribute("aria-pressed", "true");
  if (button.dataset.failed) {
    button.lastChild.textContent = " “" + cue.text + "”";
    delete button.dataset.failed;
  }
  sampleAudio = window.HRIDemo.playCues([cue.file], stopSample, () => {
    stopSample();
    button.dataset.failed = "true";
    button.lastChild.textContent = "Audio unavailable. Retry";
  });
});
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
  const { arm, text, file } = trial.stimulus;
  const label = arm === "still" ? "still" : arm === "up" ? "raised" : "lowered";
  setStatus("Arm " + label + " · “" + text + "”");
  event("sentence.started", { text, file });
  const token = epoch;
  function openWindow(source) {
    if (token !== epoch || phase !== "speaking") return;
    phase = "window";
    audio = null;
    event("sentence.ended", { source });
    event("window.opened", { duration_ms: 5000 });
    setStatus((source === "caption" ? "Text cue · " : "") + "“" + text + "” Tap or wait five seconds.");
    updateControls();
    later(finish, 5000);
  }
  audio = window.HRIDemo.playCues(
    [file],
    () => openWindow("audio"),
    () => later(() => openWindow("caption"), 1800),
  );
}
byId("play").addEventListener("click", () => {
  stop();
  stopSample();
  if (!window.HRIDemo) {
    setStatus("Audio failed to load. Refresh the page to try again.");
    return;
  }
  window.HRIDemo.enableSound();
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
    schema: "robot-cues/browser-trial-v2",
    task: "direction_matching",
    cue_source: mode,
    stimulus: { ...config, ...window.HRIDemo.directionCue(config.phrase, mode === "robot") },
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
