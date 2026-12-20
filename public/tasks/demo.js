/* Local, offline HRI task adaptation. No production API, camera, microphone, or robot control. */
(() => {
  "use strict";
  const SCRIPT_URL = new URL(
    document.currentScript?.src || "demo.js",
    location.href,
  );
  const BASE = new URL(".", SCRIPT_URL).href;
  // The field app used separate recordings for iPad and robot delivery.
  const sentences = {
    red_kite_goes_up: "The red kite goes up.",
    bright_elevator_moves_up: "The bright elevator moves up.",
    blue_balloon_drifts_up: "The blue balloon drifts up.",
    elevator_goes_down: "The elevator goes down.",
    move_down_gently: "Please move down gently.",
    lower_it_down_slowly: "Please lower it down slowly.",
  };
  function directionCue(key, robot) {
    return {
      text: sentences[key],
      file: (robot ? "gate_robot_sentence_" : "gate_sentence_") + key + ".mp3",
    };
  }

  // Unlock on the user gesture, even when an arm has to move before speech.
  let context;
  const buffers = new Map();
  function enableSound() {
    try {
      context ??= new AudioContext();
      if (context.state !== "running") context.resume().catch(() => {});
    } catch {} // Captions are also available without Web Audio.
  }
  function loadCue(file) {
    if (!buffers.has(file)) {
      const request = fetch(new URL("demo-assets/" + file, BASE))
        .then((r) => {
          if (!r.ok) throw Error("Cue unavailable");
          return r.arrayBuffer();
        })
        .then((bytes) => context.decodeAudioData(bytes))
        .catch((e) => {
          buffers.delete(file);
          throw e;
        });
      buffers.set(file, request);
    }
    return buffers.get(file);
  }
  // Schedule the sequence on one audio clock. The app waits 700 ms after
  // every picture name (including the last), and never pads a gate sentence.
  function playCues(files, onEnd, onError, pauseMs = 0) {
    let stopped = false;
    const sources = [];
    let timer = setTimeout(fail, 8000);
    function stop() {
      stopped = true;
      clearTimeout(timer);
      for (const source of sources) {
        source.onended = null;
        source.stop();
      }
    }
    function fail() {
      if (stopped) return;
      stop();
      onError();
    }
    async function play() {
      if (!context) throw Error("Audio unavailable");
      const clips = await Promise.all(files.map(loadCue));
      if (stopped) return;
      if (context.state !== "running") throw Error("Audio blocked");
      clearTimeout(timer);
      let when = context.currentTime;
      for (const clip of clips) {
        const source = context.createBufferSource();
        source.buffer = clip;
        source.connect(context.destination);
        source.start(when);
        sources.push(source);
        when += clip.duration + pauseMs / 1000;
      }
      sources.at(-1).onended = () => {
        if (stopped) return;
        if (pauseMs) timer = setTimeout(onEnd, pauseMs);
        else onEnd();
      };
    }
    play().catch(fail);
    return { stop };
  }
  const IDS = [
    "conversation",
    "cube",
    "memory",
    "subtraction",
    "hand",
    "direction",
    "recognition",
  ];
  const TITLES = {
    conversation: "Conversation",
    cube: "Path / cube drawing",
    memory: "Picture memory",
    subtraction: "Serial subtraction",
    hand: "Hand-shape response",
    direction: "Direction matching",
    recognition: "Delayed recognition",
  };
  // Reuse the Web application's unchanged cube graph; only map its coordinates to this SVG viewBox.
  let NODES = [],
    CUBE_BASE = [],
    CUBE_COMPLETE = [];
  const CUBE_STAGES = ["phase1_formal", "phase2_formal"];
  const TRANSPORT = ["Car", "Bus", "Bicycle", "Train", "Airplane", "Ship"];
  // First six entries from finalRecallWords.ts; the native app shuffles this pool.
  const DISTRACTORS = [
    "Table",
    "Chair",
    "Lamp",
    "Window",
    "Pillow",
    "Blanket",
    "Spoon",
    "Plate",
    "Clock",
    "Door",
    "Bottle",
    "Towel",
    "Notebook",
    "Key",
    "Sofa",
    "Cup",
    "Drawer",
    "Mirror",
  ];
  const recallOptions = (targets) => [
    ...targets,
    ...DISTRACTORS.slice(0, Math.max(0, 9 - targets.length)),
  ];
  const QUESTION = {
    full_date: "Could you please tell me today’s full calendar date?",
    day: "What day of the month is it?",
    month: "What month is it?",
    year: "What year is it?",
    day_of_week: "What day of the week is it?",
    place: "Where are we now?",
    city: "What city are we in?",
    morning_activity: "What is something you enjoy doing in the morning?",
    nice_weather_activity:
      "What is something you like to do when the weather is nice?",
    sentence_a:
      "Please repeat: The young woman mailed the package from the post office before sunrise.",
    sentence_b:
      "Please repeat: The musician completed his performance just in time for the evening broadcast.",
  };
  const HAND_TRIALS = [
    ...["top", "bottom", "top", "bottom", "top"].map((cue) => ({
      phase: "copy",
      rule: "copy",
      cue,
      expected: cue === "top" ? "fist" : "palm",
    })),
    ...["top", "bottom", "top", "bottom", "top"].map((cue) => ({
      phase: "opposite",
      rule: "opposite",
      cue,
      expected: cue === "top" ? "palm" : "fist",
    })),
  ];
  const GATE_TRIALS = [
    {
      phase: "formal",
      condition: "raise_up",
      sentence: "bright_elevator_moves_up",
      arm: "up",
      word: "up",
      correct: "up",
    },
    {
      phase: "formal",
      condition: "lower_down",
      sentence: "elevator_goes_down",
      arm: "down",
      word: "down",
      correct: "down",
    },
    {
      phase: "formal",
      condition: "raise_down",
      sentence: "move_down_gently",
      arm: "up",
      word: "down",
      correct: "none",
    },
    {
      phase: "formal",
      condition: "lower_up",
      sentence: "blue_balloon_drifts_up",
      arm: "down",
      word: "up",
      correct: "none",
    },
    {
      phase: "formal",
      condition: "still_down",
      sentence: "lower_it_down_slowly",
      arm: "still",
      word: "down",
      correct: "none",
    },
  ];
  const now = () => Date.now();
  const iso = () => new Date().toISOString();
  const esc = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const edge = (a, b) => [a, b].sort().join("-");
  const uuid = () => Math.random().toString(36).slice(2, 9).toUpperCase();
  const makeSession = () => ({
    participantId: "DEMO-" + uuid(),
    appSessionId: "DEMO-SESSION-" + uuid(),
    deliveryMode: "pure_tablet",
    taskConfigVersion: "robot-cues-formal-demo-1",
    appReferenceVersion: "native-ipad-v4",
    demoProtocolVersion: "robot-cues-formal-demo-1",
    createdAt: iso(),
    status: "running",
    taskLogs: {},
    tasks: {},
    recallTargets: [],
    recallOptions: [],
    demoMeta: {
      synthetic: true,
      source: "robot_cues_public_demo",
      storage: "memory_only",
      simulation: ["voice prompt", "hand recognition", "robot cue"],
      ruleBoundary:
        "Formal responses open directly; native Start/practice overlays are intentionally omitted. Direction uses paper study rule; current app v4 differs. Conversation uses 8 spoken prompt turns to populate 10 current app fields; the paper scores 8 response categories.",
    },
  });
  const freshTask = (id) => {
    if (id === "conversation")
      return { index: 0, turns: [], draft: "", done: false };
    if (id === "cube")
      return {
        stageIndex: 0,
        surface: "unstarted",
        taps: [],
        edges: [],
        anchor: null,
        invalid: 0,
        done: false,
      };
    if (id === "memory")
      return {
        stageIndex: 0,
        surface: "unstarted",
        selections: [],
        playCount: 0,
        corrections: 0,
        sequence: [],
        imagesVisible: false,
        playing: false,
        done: false,
      };
    if (id === "subtraction")
      return {
        surface: "unstarted",
        answers: [],
        strokes: [],
        typed: "",
        done: false,
      };
    if (id === "hand")
      return { surface: "unstarted", trialIndex: 0, trials: [], done: false };
    if (id === "direction")
      return {
        surface: "unstarted",
        trialIndex: 0,
        trials: [],
        taps: [],
        done: false,
      };
    return { surface: "unstarted", selections: [], done: false };
  };
  let session = makeSession(),
    current = null,
    root = null,
    protocol = null,
    timer = null,
    deadline = 0,
    remaining = 0;
  let showLog = false,
    readingPaused = false,
    fullJson = false,
    expanded = false,
    pausedSnapshot = "",
    returnFocus = null;
  let draw = null,
    activeAudio = null,
    previewTimer = null,
    taskStartAt = 0,
    stageStartAt = 0;
  const task = () =>
    session.tasks[current] || (session.tasks[current] = freshTask(current));
  const events = (id) => session.taskLogs[id]?.events || [];
  function log(id, eventType, payload = {}) {
    const rec =
      session.taskLogs[id] ||
      (session.taskLogs[id] = {
        lastEventType: "",
        latestPayload: null,
        events: [],
      });
    const event = { ts: iso(), eventType, payload };
    rec.events.push(event);
    rec.lastEventType = eventType;
    rec.latestPayload = payload;
    updateLog();
    return event;
  }
  const demoLog = (eventType, payload = {}) =>
    log("_demo", eventType, { ...payload, demoOnly: true });
  function clearTimer() {
    if (timer) clearInterval(timer);
    timer = null;
    deadline = 0;
    remaining = 0;
    if (current && session.tasks[current])
      session.tasks[current].timerRemainingMs = 0;
  }
  function suspendTimer() {
    if (current && timer) {
      remaining = Math.max(0, deadline - now());
      task().timerRemainingMs = remaining;
      clearInterval(timer);
      timer = null;
      deadline = 0;
    }
    if (current === "direction" && session.tasks.direction?.surface === "cue") {
      session.tasks.direction.surface = "cue_paused";
      stopMedia();
    }
    if (current === "memory" && session.tasks.memory?.playing) {
      session.tasks.memory.playing = false;
      session.tasks.memory.textCue = false;
      session.tasks.memory.imagesVisible = false;
      session.tasks.memory.playCount = Math.max(
        0,
        session.tasks.memory.playCount - 1,
      );
      log("memory", "audio_interrupted", {
        stageIndex: session.tasks.memory.stageIndex,
        source: "navigation",
        demoOnly: true,
      });
      stopMedia();
    }
    if (current) {
      task().taskStartedAtMs = taskStartAt;
      task().stageStartedAtMs = stageStartAt;
    }
  }
  function stopMedia() {
    activeAudio?.stop();
    activeAudio = null;
    if (previewTimer) {
      clearTimeout(previewTimer);
      previewTimer = null;
    }
  }
  function startTimer(ms, onExpire) {
    clearTimer();
    remaining = ms;
    task().timerRemainingMs = ms;
    deadline = now() + ms;
    timer = setInterval(() => {
      remaining = Math.max(0, deadline - now());
      task().timerRemainingMs = remaining;
      const el = root?.querySelector("[data-timer]");
      if (el) el.textContent = String(Math.ceil(remaining / 1000)) + "s";
      if (remaining <= 0) {
        clearTimer();
        onExpire();
      }
    }, 150);
  }
  function pauseTimer() {
    if (!timer) return;
    remaining = Math.max(0, deadline - now());
    task().timerRemainingMs = remaining;
    clearInterval(timer);
    timer = null;
    deadline = 0;
    log(current, "timer_paused", { remainingMs: remaining, demoOnly: true });
    render();
  }
  function resumeTimer() {
    const ms = task().timerRemainingMs;
    if (!ms || timer) return;
    const id = current;
    let onExpire;
    if (id === "cube") onExpire = () => cubeFinish("timeout");
    else if (id === "memory") onExpire = () => memoryFinish("timeout");
    else if (id === "subtraction") onExpire = () => subFinish("timeout");
    else if (id === "hand") onExpire = () => handRespond("none", true);
    else if (id === "direction") onExpire = () => gateRespond("none", true);
    else onExpire = () => recognitionFinish("timeout");
    startTimer(ms, onExpire);
    log(id, "timer_resumed", { remainingMs: ms, demoOnly: true });
    render();
  }
  function taskTimer(ms, onExpire) {
    taskStartAt ||= now();
    stageStartAt = now();
    task().taskStartedAtMs = taskStartAt;
    task().stageStartedAtMs = stageStartAt;
    startTimer(ms, onExpire);
  }
  function setMode(mode) {
    if (
      !["pure_tablet", "tablet_robot"].includes(mode) ||
      session.deliveryMode === mode
    )
      return;
    session.deliveryMode = mode;
    demoLog("delivery_mode_changed", { deliveryMode: mode });
    // If the source changes mid-sentence, restart with the matching voice.
    if (current === "direction" && task().surface === "cue") {
      enableSound();
      gateCue();
    } else render();
  }
  async function loadProtocol() {
    if (protocol) return protocol;
    const [res, model] = await Promise.all([
      fetch(new URL("protocol.json", BASE)),
      import(new URL("demo-assets/cubeModel.js", BASE).href),
    ]);
    if (!res.ok) throw Error("protocol.json unavailable");
    const label = (id) => model.cubeNodes[id].label;
    NODES = Object.values(model.cubeNodes).map((n) => ({
      id: n.label,
      x: ((n.x - 150) / 330) * 100,
      y: ((n.y - 120) / 330) * 75,
    }));
    CUBE_BASE = model.cubePhase1Edges.map(([a, b]) => edge(label(a), label(b)));
    CUBE_COMPLETE = model.cubeTrueEdges.map(([a, b]) =>
      edge(label(a), label(b)),
    );
    protocol = await res.json();
    return protocol;
  }
  async function open(id) {
    if (!IDS.includes(id)) throw Error("Unknown demo task: " + id);
    if (id === "direction") enableSound();
    await loadProtocol();
    if (current && current !== id) {
      suspendTimer();
      stopMedia();
    }
    current = id;
    taskStartAt = task().taskStartedAtMs || 0;
    stageStartAt = task().stageStartedAtMs || 0;
    remaining = task().timerRemainingMs || 0;
    showLog = false;
    readingPaused = false;
    fullJson = false;
    expanded = false;
    pausedSnapshot = "";
    const wasOpen = !!root && !root.hidden;
    if (!root) {
      root = document.createElement("div");
      root.id = "demo-root";
      root.setAttribute("role", "dialog");
      root.setAttribute("aria-label", "Interactive protocol task");
      root.setAttribute("aria-modal", "true");
      document.body.appendChild(root);
      root.addEventListener("keydown", onKey);
      root.addEventListener("click", onClick);
      root.addEventListener("input", onInput);
    }
    root.hidden = false;
    document.body.classList.add("hri-demo-open");
    if (!wasOpen) {
      returnFocus = document.activeElement;
      document
        .querySelectorAll(
          "body > header,body > main,body > footer,body > a.skip",
        )
        .forEach((el) => (el.inert = true));
    }
    demoLog("task_opened", { taskId: id, deliveryMode: session.deliveryMode });
    if (task().surface === "unstarted") startFormalTask(id);
    else render();
    requestAnimationFrame(() =>
      root?.querySelector("[data-demo-close]")?.focus(),
    );
  }
  function close() {
    if (!root || root.hidden) return;
    suspendTimer();
    stopMedia();
    const focused = document.activeElement;
    if (root.contains(focused)) focused.blur();
    root.hidden = true;
    current = null;
    document.body.classList.remove("hri-demo-open");
    document
      .querySelectorAll("body > header,body > main,body > footer,body > a.skip")
      .forEach((el) => (el.inert = false));
    (returnFocus?.isConnected
      ? returnFocus
      : document.getElementById("try-task")
    )?.focus({ preventScroll: true });
  }
  function reset(id) {
    if (id && IDS.includes(id)) {
      if (id === current) {
        clearTimer();
        stopMedia();
      }
      session.tasks[id] = freshTask(id);
      delete session.taskLogs[id];
      if (id === "memory") {
        session.recallTargets = [];
        session.recallOptions = [];
        session.tasks.recognition = freshTask("recognition");
        delete session.taskLogs.recognition;
      }
      demoLog("task_reset", { taskId: id });
    } else {
      clearTimer();
      stopMedia();
      session = makeSession();
      demoLog("session_reset", { appSessionId: session.appSessionId });
    }
    if (!id || id === current) {
      taskStartAt = 0;
      stageStartAt = 0;
    }
    if (current) {
      if (task().surface === "unstarted") startFormalTask(current);
      else render();
    }
  }
  function startFormalTask(id) {
    if (id === "cube") cubeStart();
    else if (id === "memory") memoryStart();
    else if (id === "subtraction") subStart();
    else if (id === "hand") handStart();
    else if (id === "direction") gateCue();
    else if (id === "recognition") recognitionStart();
    else render();
  }
  function getState() {
    return JSON.parse(JSON.stringify(session));
  }
  function download() {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = session.appSessionId + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    demoLog("json_exported", { fileName: a.download });
  }
  function copy() {
    const data = JSON.stringify(getState(), null, 2);
    const fallback = () => {
      const t = document.createElement("textarea");
      t.value = data;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
      demoLog("json_copied", { bytes: data.length, method: "fallback" });
    };
    if (navigator.clipboard?.writeText)
      navigator.clipboard
        .writeText(data)
        .then(() =>
          demoLog("json_copied", { bytes: data.length, method: "clipboard" }),
        )
        .catch(fallback);
    else fallback();
  }
  function summary() {
    const x = task(),
      last = events(current).at(-1) || null,
      keys = [
        "stage",
        "stage_id",
        "item",
        "trialIndex",
        "condition",
        "label",
        "word",
        "actualResponse",
        "response",
        "state",
        "status",
        "outcome",
        "correct",
        "correctCount",
        "selectedWords",
        "recall_selection_targets",
        "reason",
        "text",
      ];
    const payload = {};
    if (last?.payload) {
      for (const key of keys) {
        if (!(key in last.payload) || Object.keys(payload).length >= 4)
          continue;
        const value = last.payload[key];
        payload[key] =
          typeof value === "string" && value.length > 72
            ? value.slice(0, 69) + "…"
            : Array.isArray(value) && value.length > 4
              ? [...value.slice(0, 4), `+${value.length - 4} more`]
              : value;
      }
    }
    const stage =
      current === "cube"
        ? CUBE_STAGES[x.stageIndex] || "complete"
        : current === "memory"
          ? protocol.tasks.memory.stages[x.stageIndex]?.id || "complete"
          : current === "hand"
            ? HAND_TRIALS[x.trialIndex]?.phase || "complete"
            : current === "direction"
              ? GATE_TRIALS[x.trialIndex]?.phase || "complete"
              : (x.index ?? x.surface ?? null);
    return {
      participantId: session.participantId,
      appSessionId: session.appSessionId,
      deliveryMode: session.deliveryMode,
      taskId: current,
      stage,
      status: x.done ? "completed" : "in_progress",
      eventCount: events(current).length,
      lastEvent: last
        ? {
            ts: last.ts,
            eventType: last.eventType,
            ...(Object.keys(payload).length ? { payload } : {}),
          }
        : null,
      ...(["memory", "recognition"].includes(current)
        ? { recallTargets: session.recallTargets }
        : {}),
    };
  }
  function updateLog() {
    if (!root || root.hidden || !current) return;
    const pane = root.querySelector("[data-json]");
    if (!pane) return;
    if (readingPaused) {
      pane.textContent = pausedSnapshot;
      const n = root.querySelector("[data-event-count]");
      if (n) n.textContent = events(current).length;
      return;
    }
    const value = fullJson ? session : summary();
    pane.textContent = JSON.stringify(value, null, 2);
    if (!expanded) pane.scrollTop = pane.scrollHeight;
    const n = root.querySelector("[data-event-count]");
    if (n) n.textContent = events(current).length;
  }
  const btn = (action, text, cls = "", extra = "") =>
    `<button type="button" class="hd-btn ${cls}" data-action="${action}" ${extra}>${text}</button>`;
  const pill = (text) => `<span class="hd-pill">${esc(text)}</span>`;
  function shell(body) {
    const mode = session.deliveryMode;
    const title = TITLES[current];
    return `<div class="hd-shell"><header class="hd-top"><div class="hd-brand"><span class="hd-index">HRI / 07</span><strong>${esc(title)}</strong><span class="hd-demo-tag">DEMO</span></div><div class="hd-top-actions">${btn("mode-tablet", "Tablet only", mode === "pure_tablet" ? "active" : "")}${btn("mode-robot", "Tablet + robot", mode === "tablet_robot" ? "active" : "")}${btn("toggle-log", showLog ? "Hide JSON" : "Show JSON")}${btn("close", "×", "hd-close", 'data-demo-close aria-label="Close demo"')}</div></header>
      <div class="hd-main ${showLog ? "with-logs" : "without-logs"}"><aside class="hd-nav"><div class="hd-nav-label">TASKS</div>${IDS.map((id, i) => `<button type="button" class="hd-nav-item ${current === id ? "selected" : ""}" data-open="${id}"><span>${String(i + 1).padStart(2, "0")}</span>${esc(TITLES[id])}${session.tasks[id]?.done ? "<i>✓</i>" : ""}</button>`).join("")}<div class="hd-nav-bottom">${btn("reset-task", "Reset task")}${btn("reset-all", "Reset session")}</div></aside>
      <section class="hd-participant"><div class="hd-panel-head"><span>PARTICIPANT VIEW</span><span>${pill(mode === "tablet_robot" && ["hand", "direction"].includes(current) ? "Robot cue • simulated" : "iPad task")}</span></div><div class="hd-ipad"><div class="hd-ipad-bar"><span class="hd-camera"></span><span>Adapted cognitive task · demonstration</span><span data-timer>${timer || task().timerRemainingMs ? Math.ceil((timer ? deadline - now() : task().timerRemainingMs) / 1000) + "s" : ""}</span></div>${timer ? `<div class="hd-timer-control">${btn("pause-task", "Pause task timer")}</div>` : task().timerRemainingMs ? `<div class="hd-timer-control">${btn("resume-task", "Resume task timer")}</div>` : ""}<div class="hd-ipad-content">${body}</div></div><p class="hd-source">Local DEMO · real text, touch and ink · simulated camera recognition and robot movement.</p></section>
      <section class="hd-logs ${expanded ? "expanded" : ""}" ${showLog ? "" : "hidden"}><div class="hd-panel-head"><span>LIVE EVENT RECORD</span><span><b data-event-count>${events(current).length}</b> events</span></div><div class="hd-log-tools">${btn("summary", "Summary", !fullJson ? "active" : "")}${btn("full", "Full JSON", fullJson ? "active" : "")}${btn("pause-log", readingPaused ? "Resume feed" : "Pause feed", readingPaused ? "active" : "")}${btn("expand", expanded ? "Collapse" : "Expand")}${btn("copy", "Copy")}${btn("export", "Export")}</div><pre data-json class="hd-json ${expanded ? "expanded" : ""}"></pre><div class="hd-json-note">DEMO IDs · in-memory only · no production storage</div></section></div></div>`;
  }
  function modeCue(message, kind = "visual") {
    const robot =
      session.deliveryMode === "tablet_robot" &&
      ["hand", "direction"].includes(current);
    const transition = session.deliveryMode === "tablet_robot" && !robot;
    return `<div class="hd-cue ${robot ? "robot" : "tablet"}"><span class="hd-cue-icon">${robot ? "◉" : "▣"}</span><div><small>${robot ? "SIMULATED ROBOT ARM" : "iPAD TASK CUE"} · ${esc(kind)}</small><strong>${esc(message)}</strong>${transition ? "<em>Robot spoken transitions are simulated; this task remains on the iPad.</em>" : ""}</div></div>`;
  }
  function actions(...v) {
    return `<div class="hd-actions">${v.join("")}</div>`;
  }
  function render() {
    if (!root || root.hidden || !current) return;
    const active = root.contains(document.activeElement)
      ? document.activeElement.dataset.action
      : null;
    const views = {
      conversation,
      cube,
      memory,
      subtraction,
      hand,
      direction,
      recognition,
    };
    root.innerHTML = shell(views[current]());
    if (active) {
      (
        root.querySelector('[data-action="' + active + '"]') ||
        root.querySelector("[data-demo-close]")
      )?.focus({ preventScroll: true });
    }
    updateLog();
    if (current === "subtraction" && task().surface === "running") drawInk();
  }
  function conversation() {
    const x = task(),
      keys = protocol.tasks.conversation.promptOrder;
    if (x.done)
      return doneView(
        "Conversation complete",
        `${x.turns.length} prompts recorded.`,
      );
    const key = keys[x.index];
    return `<div class="hd-task"><div class="hd-progress">PROMPT ${x.index + 1} / ${keys.length}</div>${modeCue(QUESTION[key], "simulated spoken prompt")}<p class="hd-instruction">Enter a fictional example response. This browser does not infer speech or correctness.</p><label class="hd-field">Response<textarea data-answer rows="3" placeholder="Type a response here">${esc(x.draft || "")}</textarea></label>${actions(btn("conversation-submit", "Record response", "primary"), btn("conversation-skip", "Skip prompt"))}<p class="hd-micro">${esc(key)} · typed transcript proxy · 8 prompts / 10 app fields</p></div>`;
  }
  function conversationRecord(skip) {
    const x = task(),
      key = protocol.tasks.conversation.promptOrder[x.index],
      value = root.querySelector("[data-answer]")?.value.trim() || "";
    if (!skip && !value) return;
    x.turns.push({
      item: key,
      response: skip ? null : value,
      status: skip ? "skipped" : "answered",
      ts: iso(),
      sourceType: "typed_demo_input",
    });
    x.draft = "";
    log("conversation", skip ? "item_skipped" : "transcript_turn", {
      item: key,
      role: "user",
      text: skip ? "" : value,
      sourceType: "typed_demo_input",
      simulatedVoicePrompt: true,
    });
    x.index++;
    if (x.index >= protocol.tasks.conversation.promptOrder.length) {
      x.done = true;
      log("conversation", "task_completed", {
        promptCount: x.turns.length,
        requiredFieldCount: protocol.tasks.conversation.items.length,
        scoredCategoryCountInPaper: 8,
        scoringPerformed: false,
      });
    }
    render();
  }
  function doneView(title, detail) {
    return `<div class="hd-complete"><span class="hd-complete-mark">✓</span><h2>${esc(title)}</h2><p>${esc(detail)}</p>${actions(btn("reset-task", "Try again", "primary"))}</div>`;
  }
  function cube() {
    const x = task();
    if (x.done)
      return doneView("Path / cube complete", "Both drawing phases recorded.");
    const stage = CUBE_STAGES[x.stageIndex],
      phase = stage.includes("phase1") ? 1 : 2;
    const points = NODES;
    const base = phase === 2 ? CUBE_BASE : [];
    const all = [...base, ...x.edges];
    let lines = "";
    for (const e of all) {
      const [a, b] = e.split("-"),
        p = points.find((n) => n.id === a),
        q = points.find((n) => n.id === b);
      if (p && q)
        lines += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" class="${base.includes(e) ? "base" : ""}"/>`;
    }
    return `<div class="hd-task hd-cube"><div class="hd-progress">${phase === 1 ? "PATH DRAWING" : "CUBE COPYING"} · MAIN ${pill("90 s")}</div><p class="hd-instruction">${phase === 1 ? "Connect 1 → A → 2 → B → 3 → C → 4 → D." : `Complete the cube by joining two circles per missing line. ${x.anchor ? "Selected: " + x.anchor : ""}`}</p><svg class="hd-cube-svg" viewBox="0 0 100 75" preserveAspectRatio="xMidYMid meet"><g class="hd-cube-lines">${lines}</g>${points.map((n) => `<g class="hd-node ${x.anchor === n.id ? "anchor" : ""}" data-node="${n.id}" role="button" tabindex="0" aria-label="Point ${n.id}"><circle cx="${n.x}" cy="${n.y}" r="5.8"/><text x="${n.x}" y="${n.y + 1.7}" text-anchor="middle">${n.id}</text></g>`).join("")}</svg>${actions(btn("cube-undo", "Undo"), btn("cube-clear", "Reset lines"), btn("cube-finish", "Continue", "primary"), btn("cube-skip", "Skip stage"))}<p class="hd-micro">${x.edges.length} added lines · ${x.invalid} invalid taps</p></div>`;
  }
  function cubeStart() {
    const x = task(),
      stage = CUBE_STAGES[x.stageIndex];
    x.surface = "running";
    x.taps = [];
    x.edges = [];
    x.anchor = null;
    x.invalid = 0;
    log("cube", "task_started", { stage, surface: "task", scored: true });
    taskTimer(90000, () => cubeFinish("timeout"));
    render();
  }
  function cubeTap(label) {
    const x = task(),
      stage = CUBE_STAGES[x.stageIndex],
      phase = stage.includes("phase1") ? 1 : 2;
    if (x.surface !== "running") return;
    let valid = true,
      reason = "",
      from = x.anchor;
    if (phase === 1) {
      if (x.taps.length && label === x.taps.at(-1)) {
        valid = false;
        reason = "repeat_anchor";
      } else {
        x.taps.push(label);
        if (from) x.edges.push(edge(from, label));
        x.anchor = label;
      }
    } else {
      if (!x.anchor) {
        x.anchor = label;
      } else if (label === x.anchor) {
        valid = false;
        reason = "repeat_anchor";
      } else {
        const e = edge(x.anchor, label);
        if (x.edges.includes(e) || CUBE_BASE.includes(e)) {
          valid = false;
          reason = "duplicate_edge";
          x.invalid++;
        } else {
          x.edges.push(e);
        }
        x.anchor = null;
      }
    }
    log("cube", "interaction", {
      stage,
      phase: `phase${phase}`,
      eventType: "tap",
      valid,
      nodeId: label,
      from: from || null,
      to: label,
      reason: reason || null,
      coordinateSpace: "canvas_local_px",
      demoOnlyCoordinates: true,
    });
    render();
  }
  function cubeFinish(reason = "manual_confirm") {
    const x = task(),
      stage = CUBE_STAGES[x.stageIndex];
    if (x.surface !== "running" && reason !== "skipped") return;
    const phase = stage.includes("phase1") ? 1 : 2;
    const target =
      phase === 1
        ? CUBE_BASE
        : CUBE_COMPLETE.filter((e) => !CUBE_BASE.includes(e));
    const exact =
      target.length === x.edges.length &&
      target.every((e) => x.edges.includes(e));
    log("cube", "stage_completed", {
      stage,
      surface: "task",
      exitReason: reason,
      elapsedMs: stageStartAt ? now() - stageStartAt : 0,
      acceptedCount: x.taps.length,
      renderedLineCount: x.edges.length,
      invalidTapCount: x.invalid,
      correct: exact,
      scored: true,
    });
    clearTimer();
    x.stageIndex++;
    if (x.stageIndex >= CUBE_STAGES.length) {
      x.done = true;
      log("cube", "task_completed", { stageCount: CUBE_STAGES.length });
      render();
    } else cubeStart();
  }
  function cubeSkip() {
    const x = task(),
      stage = CUBE_STAGES[x.stageIndex];
    log("cube", "stage_skipped", { stage, surface: x.surface, scored: false });
    clearTimer();
    x.stageIndex++;
    if (x.stageIndex >= CUBE_STAGES.length) {
      x.done = true;
      log("cube", "task_completed", { status: "skipped_final_stage" });
      render();
    } else cubeStart();
  }
  function memory() {
    const x = task();
    if (x.done)
      return doneView(
        "Picture memory complete",
        `${session.recallTargets.length} transportation targets carried to delayed recognition.`,
      );
    const stage = protocol.tasks.memory.stages[x.stageIndex],
      recall = stage.kind === "recall";
    const assets = { Grapes: "grape" };
    const cards = stage.items
      .map((item) => {
        const index = x.selections.indexOf(item),
          file = (assets[item] || item.toLowerCase()) + ".webp";
        return `<button type="button" class="hd-picture ${index >= 0 ? "selected" : ""}" data-picture="${item}"><img src="${BASE}demo-assets/${file}" alt=""><span>${esc(item)}</span>${index >= 0 ? `<b>${recall ? "✓" : index + 1}</b>` : ""}</button>`;
      })
      .join("");
    const prompt = x.textCue ? "Memorize these four names."
      : x.playing ? "Listen to the four spoken names."
      : x.imagesVisible ? "Tap the pictures in the same order."
      : x.playCount ? "Get ready to tap the pictures." : "Press Play to hear four names.";
    const cue = recall ? modeCue("Select three to remember for Final Recall.")
      : modeCue(prompt, x.textCue ? "Audio unavailable · text cue" : "local audio cue")
        + actions(btn("memory-play", x.playCount ? "Replay" : "Play sequence", "",
          x.playCount >= 2 || x.playing ? "disabled" : ""));
    const preview = x.textCue ? esc(x.sequence.join(" → "))
      : `<span aria-hidden="true" class="hd-sound${x.playing ? " active" : ""}"><i></i><i></i><i></i><i></i><i></i></span>
         ${x.playing ? "Listening…" : x.playCount ? "Get ready" : "Four pictures, in order" }`;
    const content = recall || x.imagesVisible ? `<div class="hd-picture-grid">${cards}</div>`
      : `<div class="hd-memory-wait" role="status">${preview}</div>`;
    return `<div class="hd-task hd-memory">
      <div class="hd-progress">${esc(stage.title.toUpperCase())} · ${recall ? "Choose 3" : "Sequence of 4"} ${pill("60 s response")}</div>
      ${cue}${content}
      <div class="hd-selection-count">${x.selections.length} / ${stage.targetCount} selected</div>
      ${actions(btn("memory-undo", "Undo"), btn("memory-clear", "Reset"), btn("memory-finish", recall ? "Confirm choices" : "Confirm order", "primary"), btn("memory-skip", "Skip part"))}
    </div>`;
  }
  function memoryStart() {
    const x = task(),
      stage = protocol.tasks.memory.stages[x.stageIndex];
    x.surface = "running";
    x.selections = [];
    x.playCount = 0;
    x.textCue = false;
    x.corrections = 0;
    x.sequence = protocol.tasks.memory.demoSequences[stage.id] || [];
    x.imagesVisible = stage.kind === "recall";
    x.playing = false;
    stageStartAt = now();
    taskStartAt ||= stageStartAt;
    x.stageStartedAtMs = stageStartAt;
    x.taskStartedAtMs = taskStartAt;
    log("memory", "stage_started", {
      stage_id: stage.id,
      category_label: stage.title,
      kind: stage.kind,
      options: stage.items,
      sequence: x.sequence,
      started_at_ms: stageStartAt,
    });
    if (stage.kind === "recall")
      startTimer(60000, () => memoryFinish("timeout"));
    render();
  }
  function memoryPlay() {
    const x = task(),
      stage = protocol.tasks.memory.stages[x.stageIndex];
    if (stage.kind !== "sequence" || x.playing || x.playCount >= 2) return;
    stopMedia();
    enableSound();
    x.playCount++;
    x.textCue = false;
    x.playing = true;
    x.imagesVisible = false;
    log("memory", "play_pressed", {
      stage_id: stage.id,
      play_count: x.playCount,
      sequence: x.sequence,
      audioSource: "ipad_mp3",
    });
    render();
    const index = x.stageIndex;
    const category = index === 0 ? "animal" : "fruit";
    const files = x.sequence.map((word) => "task2_" + category + "_" + word.toLowerCase() + ".mp3");
    const done = (status) => {
      if (activeAudio !== a) return;
      if (
        current !== "memory" ||
        task().stageIndex !== index ||
        task().surface !== "running"
      )
        return;
      activeAudio = null;
      x.textCue = false;
      x.playing = false;
      if (!timer && !x.timerRemainingMs)
        startTimer(60000, () => memoryFinish("timeout"));
      log("memory", "sequence_audio_ended", {
        stage_id: stage.id,
        audioStatus: status,
        responseWindowMs: 60000,
        previewDelayMs: 700,
      });
      render();
      previewTimer = setTimeout(() => {
        previewTimer = null;
        if (
          current !== "memory" ||
          task().stageIndex !== index ||
          task().surface !== "running"
        )
          return;
        x.imagesVisible = true;
        log("memory", "preview_revealed", {
          stage_id: stage.id,
          audioStatus: status,
          sequence: x.sequence,
          afterAudioDelayMs: 700,
        });
        render();
      }, 700);
    };
    const showText = () => {
      if (activeAudio !== a || x.textCue) return;
      x.textCue = true;
      render();
      // A browser-only alternative cue, removed before the pictures appear.
      previewTimer = setTimeout(() => {
        previewTimer = null;
        done("text_fallback");
      }, 3000);
    };
    const a = playCues(files, () => done("played"), showText, 700);
    activeAudio = a;
  }
  function memorySelect(label) {
    const x = task(),
      stage = protocol.tasks.memory.stages[x.stageIndex],
      recall = stage.kind === "recall";
    if (x.surface !== "running" || (!recall && !x.imagesVisible)) return;
    const i = x.selections.indexOf(label);
    if (i >= 0) {
      if (!recall) return;
      x.selections.splice(i, 1);
      x.corrections++;
      log("memory", "item_unselected", {
        stage_id: stage.id,
        label,
        next_selections: [...x.selections],
        correction: true,
      });
    } else if (x.selections.length < stage.targetCount) {
      x.selections.push(label);
      log("memory", "item_selected", {
        stage_id: stage.id,
        label,
        selection_order: x.selections.length,
        next_selections: [...x.selections],
      });
    }
    render();
  }
  function memoryFinish(reason = "completed") {
    const x = task(),
      stage = protocol.tasks.memory.stages[x.stageIndex];
    if (x.surface !== "running") return;
    if (reason === "completed" && x.selections.length !== stage.targetCount)
      return;
    const selections = [...x.selections],
      correct =
        stage.kind === "sequence"
          ? selections.every((v, i) => v === x.sequence[i])
          : null;
    log("memory", "stage_completed", {
      stage_id: stage.id,
      category_id: stage.id,
      category_label: stage.title,
      kind: stage.kind,
      options: stage.items,
      sequence: x.sequence,
      selections,
      correct,
      play_count: x.playCount,
      correction_count: x.corrections,
      selection_action_count: selections.length + x.corrections,
      started_at_ms: stageStartAt,
      completed_at_ms: now(),
      duration_ms: now() - stageStartAt,
      auto_advanced: reason === "timeout",
      outcome: reason,
    });
    if (stage.kind === "recall") {
      session.recallTargets = selections;
      session.recallOptions = recallOptions(selections);
      session.tasks.recognition = freshTask("recognition");
      delete session.taskLogs.recognition;
      log("memory", "final_recall_options_prepared", {
        recall_category_label: "Transportation",
        recall_selection_targets: selections,
        final_recall_options: session.recallOptions,
      });
    }
    clearTimer();
    stopMedia();
    x.stageIndex++;
    x.selections = [];
    if (x.stageIndex >= 3) {
      x.done = true;
      log("memory", "task_completed", { status: reason });
      render();
    } else memoryStart();
  }
  function memorySkip() {
    const x = task(),
      stage = protocol.tasks.memory.stages[x.stageIndex];
    log("memory", "stage_skipped", {
      stage_id: stage.id,
      kind: stage.kind,
      skip_surface: x.surface,
      selections: [...x.selections],
      outcome: "skipped",
    });
    if (stage.kind === "recall") {
      session.recallTargets = [...x.selections];
      session.recallOptions = recallOptions(x.selections);
      session.tasks.recognition = freshTask("recognition");
      delete session.taskLogs.recognition;
    }
    clearTimer();
    stopMedia();
    x.stageIndex++;
    x.selections = [];
    if (x.stageIndex >= 3) {
      x.done = true;
      log("memory", "task_completed", { status: "skipped_final_stage" });
      render();
    } else memoryStart();
  }
  function subtraction() {
    const x = task();
    if (x.done)
      return doneView(
        "Serial subtraction complete",
        `${x.answers.length} answer bursts recorded.`,
      );
    return `<div class="hd-task hd-sub"><div class="hd-progress">ANSWER ${x.answers.length + 1} ${pill("60 s total")}</div>${modeCue(`100 − 7 = ?  Continue subtracting 7 each time.`)}<canvas data-ink width="1000" height="420" aria-label="Drawing area for handwritten answer"></canvas><div class="hd-sub-row"><label class="hd-field">Optional typed transcription<input data-sub-answer type="text" inputmode="numeric" placeholder="e.g. 93" value="${esc(x.typed)}"></label>${btn("sub-clear", "Clear ink")}</div>${actions(btn("sub-next", "Next answer", "primary"), btn("sub-finish", "I want to finish now"), btn("sub-skip", "Skip task"))}<p class="hd-micro">Ink is the response. Typed transcription is entered by the demonstrator, not OCR.</p></div>`;
  }
  function subStart() {
    const x = task();
    x.surface = "running";
    x.answers = [];
    x.strokes = [];
    x.typed = "";
    log("subtraction", "start", {
      startValue: 100,
      step: 7,
      responseWindowMs: 60000,
    });
    taskTimer(60000, () => subFinish("timeout"));
    render();
  }
  function subNext() {
    const x = task();
    x.typed = root.querySelector("[data-sub-answer]")?.value.trim() || "";
    if (!x.strokes.length && !x.typed) return;
    const answer = {
      burstIndex: x.answers.length + 1,
      strokes: JSON.parse(JSON.stringify(x.strokes)),
      manualTranscription: x.typed || null,
      atMs: now(),
      segmentCount: x.strokes.reduce(
        (n, s) => n + Math.max(0, s.length - 1),
        0,
      ),
    };
    x.answers.push(answer);
    log("subtraction", "flush", {
      pauseIndex: answer.burstIndex,
      reason: "manual_next",
      segmentCount: answer.segmentCount,
      imageCaptured: false,
      manualTranscription: answer.manualTranscription,
      inkStrokes: answer.strokes,
      demoOnly: true,
    });
    x.strokes = [];
    x.typed = "";
    render();
  }
  function subFinish(reason = "manual_next") {
    const x = task();
    if (x.surface !== "running") return;
    if (
      x.strokes.length ||
      root?.querySelector("[data-sub-answer]")?.value.trim()
    )
      subNext();
    clearTimer();
    x.done = true;
    log("subtraction", "finish", {
      reason,
      answerCount: x.answers.length,
      answers: x.answers.map((a) => ({
        burstIndex: a.burstIndex,
        manualTranscription: a.manualTranscription,
        segmentCount: a.segmentCount,
      })),
    });
    render();
  }
  function subSkip() {
    const x = task();
    clearTimer();
    x.done = true;
    log("subtraction", "skipped", { surface: x.surface });
    render();
  }
  function drawInk() {
    const canvas = root?.querySelector("[data-ink]");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const x = task();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#142a3c";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const paint = (points) => {
      if (!points.length) return;
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (const p of points.slice(1)) ctx.lineTo(p[0], p[1]);
      ctx.stroke();
    };
    x.strokes.forEach(paint);
    const point = (e) => {
      const b = canvas.getBoundingClientRect();
      return [
        ((e.clientX - b.left) * canvas.width) / b.width,
        ((e.clientY - b.top) * canvas.height) / b.height,
      ].map((v) => Math.round(v));
    };
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      draw = [point(e)];
      paint(draw);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!draw) return;
      e.preventDefault();
      draw.push(point(e));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      x.strokes.forEach(paint);
      paint(draw);
    });
    canvas.addEventListener("pointerup", (e) => {
      if (!draw) return;
      draw.push(point(e));
      x.strokes.push(draw);
      log("subtraction", "ink_stroke_end", {
        strokeIndex: x.strokes.length,
        pointCount: draw.length,
        coordinateSpace: "canvas_local_px",
        demoOnly: true,
      });
      draw = null;
    });
    canvas.addEventListener("pointercancel", () => {
      draw = null;
    });
  }
  function handCueView(tr) {
    if (session.deliveryMode === "tablet_robot")
      return `<div class="hd-hand-signal"><div class="hd-arm ${tr.cue === "top" ? "up" : "down"} robot-arm"><span class="hd-arm-head"></span><span class="hd-arm-body"></span><span class="hd-arm-limb"></span></div><small>SIMULATED K1 ARM · ${tr.cue === "top" ? "RAISED" : "LOWERED"}</small></div>`;
    return `<div class="hd-hand-signal"><div class="hd-dot-signal"><span class="${tr.cue === "top" ? "lit" : ""}"></span><span class="${tr.cue === "bottom" ? "lit" : ""}"></span></div><small>iPAD SCREEN DOT · ${tr.cue.toUpperCase()}</small></div>`;
  }
  function hand() {
    const x = task();
    if (x.done)
      return doneView(
        "Hand-shape response complete",
        `${x.trials.length} attempt/trial records.`,
      );
    const tr = HAND_TRIALS[x.trialIndex],
      number = (x.trialIndex % 5) + 1;
    return `<div class="hd-task"><div class="hd-progress">${tr.rule.toUpperCase()} · MAIN ${number} / 5 ${pill("5 s")}</div>${handCueView(tr)}<p class="hd-instruction">${tr.rule === "copy" ? "Use the matching hand shape." : "Use the opposite hand shape."}</p><div class="hd-hand-options">${btn("hand-fist", "✊ Fist", "choice")}${btn("hand-palm", "✋ Open palm", "choice")}</div><p class="hd-micro">${x.samples?.length || 0} simulated observation${x.samples?.length === 1 ? "" : "s"} · the 5-second window stays open after a tap.</p>${actions(btn("hand-skip", "Skip trial"))}<p class="hd-micro">Each tap marks a simulated detector sample; no camera is used.</p></div>`;
  }
  function handStart() {
    const x = task();
    x.surface = "running";
    x.samples = [];
    beginHandTrial();
  }
  function beginHandTrial() {
    const x = task(),
      tr = HAND_TRIALS[x.trialIndex];
    x.samples = [];
    stageStartAt = now();
    x.stageStartedAtMs = stageStartAt;
    taskStartAt ||= stageStartAt;
    x.taskStartedAtMs = taskStartAt;
    log("hand", "stage_trial_started", {
      stage: tr.phase,
      rule: tr.rule,
      trialIndex: x.trialIndex,
      shownTargetState: tr.cue === "top" ? "UU" : "DD",
      expectedResponseState: tr.expected === "fist" ? "UU" : "DD",
      responseWindowMs: 5000,
      simulatedRecognition: true,
    });
    startTimer(5000, () => handRespond("none", true));
    render();
  }
  function handRespond(response, expired = false, skip = false) {
    const x = task();
    if (x.done || x.surface !== "running") return;
    const tr = HAND_TRIALS[x.trialIndex];
    if (!expired && !skip && response !== "none") {
      const sample = {
        state: response === "fist" ? "UU" : "DD",
        response,
        atMs: now(),
        latencyMs: now() - stageStartAt,
        source: "manual_demo_selection",
      };
      x.samples.push(sample);
      log("hand", "simulated_detection_sample", {
        stage: tr.phase,
        trialIndex: x.trialIndex,
        ...sample,
        demoOnly: true,
      });
      render();
      return;
    }
    const samples = [...(x.samples || [])],
      last = samples.at(-1),
      anyCorrect = samples.some((v) => v.response === tr.expected);
    const record = {
      stage: tr.phase,
      rule: tr.rule,
      blockIndex: tr.rule === "copy" ? 1 : 2,
      trialIndex: x.trialIndex,
      shownTargetState: tr.cue === "top" ? "UU" : "DD",
      expectedResponseState: tr.expected === "fist" ? "UU" : "DD",
      trialOnsetTimestampMs: stageStartAt,
      trialEndTimestampMs: now(),
      trialDurationMs: now() - stageStartAt,
      finalDetectedState: last?.state || "ambiguous",
      anyCorrectState: skip ? null : anyCorrect,
      firstCorrectStateTimestampMs:
        samples.find((v) => v.response === tr.expected)?.atMs || null,
      responseSummary: skip
        ? "skipped"
        : anyCorrect
          ? "correct"
          : samples.length
            ? "incorrect"
            : "none",
      sampleCount: samples.length,
      samples,
      source: "manual_demo_selection",
      timedOut: expired,
      skipped: skip,
    };
    x.trials.push(record);
    log("hand", "trial_recorded", record);
    clearTimer();
    x.trialIndex++;
    if (x.trialIndex >= HAND_TRIALS.length) {
      x.done = true;
      log("hand", "task_completed", {
        trialCount: x.trials.length,
        simulatedRecognition: true,
      });
      render();
      return;
    }
    beginHandTrial();
  }
  function direction() {
    const x = task();
    if (x.done)
      return doneView(
        "Direction matching complete",
        `${x.trials.length} cue trials recorded.`,
      );
    if (x.surface === "cue_paused")
      return `<div class="hd-task"><div class="hd-progress">CUE PAUSED</div><h2>Resume this cue</h2><p class="hd-instruction">The local spoken cue will replay, then the 5-second response window begins.</p>${actions(btn("resume-cue", "Replay cue", "primary"), btn("gate-skip", "Skip trial"))}</div>`;
    const tr = GATE_TRIALS[x.trialIndex],
      n = x.trialIndex + 1;
    const spoken = sentences[tr.sentence];
    return `<div class="hd-task"><div class="hd-progress">MAIN ${n} / 5 ${pill(x.surface === "cue" ? "audio cue" : "5 s after cue")}</div>${modeCue(`“${spoken}”`, x.textCue ? "text cue" : "app audio")}<div role="img" aria-label="Arm ${tr.arm}" class="hd-arm ${tr.arm} ${session.deliveryMode === "tablet_robot" ? "robot-arm" : "screen-arm"}"><span class="hd-arm-head"></span><span class="hd-arm-body"></span><span class="hd-arm-limb"></span></div><p class="hd-instruction">Tap only when the arm and direction match. Otherwise, wait.</p><div class="hd-hand-options">${btn("gate-up", "↑ Up", "choice", x.surface === "cue" ? "disabled" : "")}${btn("gate-down", "↓ Down", "choice", x.surface === "cue" ? "disabled" : "")}</div><p class="hd-micro">${x.taps?.length || 0} tap${x.taps?.length === 1 ? "" : "s"} in this response window. The first tap counts.</p>${actions(btn("gate-skip", "Skip trial"))}</div>`;
  }
  function gateCue() {
    const x = task(),
      index = x.trialIndex,
      tr = GATE_TRIALS[index];
    stopMedia();
    const cue = directionCue(tr.sentence, session.deliveryMode === "tablet_robot");
    x.taps = [];
    x.textCue = false;
    x.surface = "cue";
    stageStartAt = now();
    task().stageStartedAtMs = stageStartAt;
    taskStartAt ||= stageStartAt;
    task().taskStartedAtMs = taskStartAt;
    log("direction", "trial_started", {
      blockType: tr.phase,
      blockTrialIndex: index,
      condition: tr.condition,
      handState: tr.arm,
      cueType: tr.word,
      correctResponse: tr.correct,
      responseWindowMs: 5000,
      simulatedStimulus: true,
    });
    log("direction", "spoken_cue_started", {
      trialIndex: index,
      cueType: tr.word,
      audioSource: "ipad_mp3",
      audioFile: cue.file,
      sentence: cue.text,
      armState: tr.arm,
    });
    render();
    const beginWindow = (audioStatus) => {
      if (activeAudio !== a) return;
      if (
        current !== "direction" ||
        task().trialIndex !== index ||
        task().surface !== "cue"
      )
        return;
      activeAudio = null;
      x.textCue = audioStatus === "text_fallback";
      x.surface = "running";
      stageStartAt = now();
      task().stageStartedAtMs = stageStartAt;
      log("direction", "spoken_cue_ended", {
        trialIndex: index,
        cueType: tr.word,
        audioStatus,
        responseWindowMs: 5000,
        responseWindowStartsAtMs: stageStartAt,
      });
      startTimer(5000, () => gateRespond("none", true));
      render();
    };
    const a = playCues([cue.file], () => beginWindow("played"), () => beginWindow("text_fallback"));
    activeAudio = a;
  }
  function gateRespond(response, expired = false, skipped = false) {
    const x = task();
    if (x.surface === "cue" && !skipped) {
      log("direction", "early_tap_ignored", {
        actualResponse: response,
        reason: "before_audio_end",
      });
      return;
    }
    if (!expired && !skipped && response !== "none") {
      const tap = {
        response,
        atMs: now(),
        latencyFromCueEndMs: now() - stageStartAt,
      };
      x.taps.push(tap);
      log("direction", "tap_recorded", {
        trialIndex: x.trialIndex,
        actualResponse: response,
        responseLatencyMs: tap.latencyFromCueEndMs,
        tapIndex: x.taps.length,
      });
      render();
      return;
    }
    if (skipped) stopMedia();
    const tr = GATE_TRIALS[x.trialIndex],
      first = x.taps?.[0],
      actual = skipped ? null : first?.response || "none",
      correct = skipped ? null : actual === tr.correct;
    const record = {
      blockType: tr.phase,
      blockTrialIndex: x.trialIndex,
      condition: tr.condition,
      handState: tr.arm,
      cueType: tr.word,
      correctResponse: tr.correct,
      actualResponse: actual,
      responseLatencyMs: first?.latencyFromCueEndMs || null,
      responseTimestamp: first ? new Date(first.atMs).toISOString() : null,
      isCorrect: correct,
      isMiss: skipped ? null : tr.correct !== "none" && actual === "none",
      isFalseAlarm: skipped ? null : tr.correct === "none" && actual !== "none",
      isSideError: skipped
        ? null
        : tr.correct !== "none" && actual !== "none" && actual !== tr.correct,
      additionalTapCount: Math.max(0, (x.taps?.length || 0) - 1),
      taps: [...(x.taps || [])],
      simulatedStimulus: true,
      responseWindowElapsedMs: now() - stageStartAt,
      timedOut: expired,
      skipped,
    };
    x.trials.push(record);
    log("direction", "trial_recorded", record);
    clearTimer();
    x.trialIndex++;
    if (x.trialIndex >= GATE_TRIALS.length) {
      x.done = true;
      log("direction", "task_completed", { trialCount: x.trials.length });
    } else gateCue();
    render();
  }
  function recognition() {
    const x = task();
    if (x.done)
      return doneView(
        "Delayed recognition complete",
        `${x.selections.length} choices submitted.`,
      );
    const options = session.recallOptions.length
      ? session.recallOptions
      : recallOptions(["Car", "Train", "Ship"]);
    return `<div class="hd-task"><div class="hd-progress">FINAL RECALL ${pill("60 s")}</div>${modeCue("Tap exactly three remembered words.")}<div class="hd-word-grid">${options.map((w) => `<button type="button" class="hd-word ${x.selections.includes(w) ? "selected" : ""}" data-word="${w}">${esc(w)}${x.selections.includes(w) ? "<span>✓</span>" : ""}</button>`).join("")}</div><div class="hd-selection-count">${x.selections.length} / 3 selected</div>${actions(btn("rec-clear", "Reset choices"), btn("rec-finish", "Finish", "primary"), btn("rec-skip", "Skip task"))}</div>`;
  }
  function recognitionStart() {
    const x = task();
    if (!session.recallTargets.length) {
      session.recallTargets = ["Car", "Train", "Ship"];
      session.recallOptions = recallOptions(session.recallTargets);
      demoLog("recognition_targets_seeded", {
        reason: "direct_entry_without_memory",
        targets: [...session.recallTargets],
      });
    }
    x.surface = "running";
    x.selections = [];
    log("recognition", "start", {
      recall_category_label: "Transportation",
      options: session.recallOptions,
      target_words: session.recallTargets,
      target_count: 3,
    });
    taskTimer(60000, () => recognitionFinish("timeout"));
    render();
  }
  function recognitionSelect(word) {
    const x = task();
    if (x.surface !== "running") return;
    const i = x.selections.indexOf(word);
    if (i >= 0) x.selections.splice(i, 1);
    else if (x.selections.length < 3) x.selections.push(word);
    else return;
    log("recognition", i >= 0 ? "item_unselected" : "item_selected", {
      word,
      selectedWords: [...x.selections],
      selectionCount: x.selections.length,
    });
    render();
  }
  function recognitionFinish(reason = "completed") {
    const x = task();
    if (x.surface !== "running") return;
    if (reason === "completed" && x.selections.length !== 3) return;
    const remainingAtFinish = remaining;
    clearTimer();
    x.done = true;
    log("recognition", "finished", {
      taskId: "final_recall",
      status: reason,
      recallCategoryLabel: "Transportation",
      options: session.recallOptions,
      selectedWords: [...x.selections],
      targetWords: [...session.recallTargets],
      correctCount: x.selections.filter((w) =>
        session.recallTargets.includes(w),
      ).length,
      startedAtMs: taskStartAt,
      remainingSec: Math.ceil(remainingAtFinish / 1000),
    });
    render();
  }
  function recognitionSkip() {
    const x = task();
    clearTimer();
    x.done = true;
    log("recognition", "skipped", {
      surface: x.surface,
      selectedWords: [...x.selections],
      targetWords: [...session.recallTargets],
    });
    render();
  }
  function onClick(e) {
    e.stopPropagation();
    const target = e.target.closest(
      "[data-action],[data-open],[data-node],[data-picture],[data-word]",
    );
    if (!target || !root?.contains(target)) return;
    if (target.dataset.open) {
      void open(target.dataset.open);
      return;
    }
    if (target.dataset.node) {
      cubeTap(target.dataset.node);
      return;
    }
    if (target.dataset.picture) {
      memorySelect(target.dataset.picture);
      return;
    }
    if (target.dataset.word) {
      recognitionSelect(target.dataset.word);
      return;
    }
    const action = target.dataset.action;
    if (action === "toggle-log") {
      showLog = !showLog;
      expanded = false;
      render();
    } else if (action === "close") close();
    else if (action === "mode-tablet") setMode("pure_tablet");
    else if (action === "mode-robot") setMode("tablet_robot");
    else if (action === "reset-task") reset(current);
    else if (action === "reset-all") reset();
    else if (action === "summary") {
      fullJson = false;
      render();
    } else if (action === "full") {
      fullJson = true;
      render();
    } else if (action === "pause-log") {
      if (!readingPaused)
        pausedSnapshot = root.querySelector("[data-json]")?.textContent || "";
      readingPaused = !readingPaused;
      render();
    } else if (action === "expand") {
      expanded = !expanded;
      render();
    } else if (action === "copy") copy();
    else if (action === "export") download();
    else if (action === "pause-task") pauseTimer();
    else if (action === "resume-task") resumeTimer();
    else if (action === "conversation-submit") conversationRecord(false);
    else if (action === "conversation-skip") conversationRecord(true);
    else if (action === "cube-undo") {
      const x = task();
      if (x.surface === "running") {
        if (x.anchor && x.edges.length === 0) x.anchor = null;
        else if (x.edges.length) {
          x.edges.pop();
          if (x.taps.length) x.taps.pop();
          x.anchor = x.taps.at(-1) || null;
        }
        log("cube", "undo", {
          stage: CUBE_STAGES[x.stageIndex],
          remainingEdges: x.edges.length,
        });
        render();
      }
    } else if (action === "cube-clear") {
      const x = task();
      x.edges = [];
      x.taps = [];
      x.anchor = null;
      log("cube", "reset", { stage: CUBE_STAGES[x.stageIndex] });
      render();
    } else if (action === "cube-finish") cubeFinish();
    else if (action === "cube-skip") cubeSkip();
    else if (action === "memory-play") memoryPlay();
    else if (action === "memory-undo") {
      const x = task();
      if (x.selections.length) {
        const label = x.selections.pop();
        x.corrections++;
        log("memory", "undo", {
          stage_id: protocol.tasks.memory.stages[x.stageIndex].id,
          label,
          next_selections: [...x.selections],
        });
        render();
      }
    } else if (action === "memory-clear") {
      const x = task();
      x.selections = [];
      x.corrections++;
      log("memory", "reset", {
        stage_id: protocol.tasks.memory.stages[x.stageIndex].id,
        next_selections: [],
      });
      render();
    } else if (action === "memory-finish") memoryFinish();
    else if (action === "memory-skip") memorySkip();
    else if (action === "sub-clear") {
      const previousSegmentCount = task().strokes.reduce(
        (n, stroke) => n + Math.max(0, stroke.length - 1),
        0,
      );
      task().strokes = [];
      log("subtraction", "reset", { previousSegmentCount });
      render();
    } else if (action === "sub-next") subNext();
    else if (action === "sub-finish") subFinish();
    else if (action === "sub-skip") subSkip();
    else if (action === "hand-fist") handRespond("fist");
    else if (action === "hand-palm") handRespond("palm");
    else if (action === "hand-skip") handRespond("none", false, true);
    else if (action === "resume-cue") {
      enableSound();
      gateCue();
    }
    else if (action === "gate-up") gateRespond("up");
    else if (action === "gate-down") gateRespond("down");
    else if (action === "gate-skip") gateRespond("none", false, true);
    else if (action === "rec-clear") {
      task().selections = [];
      log("recognition", "reset", { selectedWords: [] });
      render();
    } else if (action === "rec-finish") recognitionFinish();
    else if (action === "rec-skip") recognitionSkip();
  }
  function onInput(e) {
    if (!current) return;
    if (e.target.matches?.("[data-answer]")) task().draft = e.target.value;
    if (e.target.matches?.("[data-sub-answer]")) task().typed = e.target.value;
  }
  function onKey(e) {
    if (!root || root.hidden) return;
    e.stopImmediatePropagation();
    e.stopPropagation();
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "PageUp",
        "PageDown",
        " ",
        "Escape",
      ].includes(e.key)
    ) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.target === root || e.target.tagName === "BODY") {
        e.preventDefault();
      }
    }
    if (
      (e.key === "Enter" || e.key === " ") &&
      e.target.matches?.("[data-node]")
    ) {
      e.preventDefault();
      cubeTap(e.target.dataset.node);
    }
  }
  window.HRIDemo = {
    directionCue,
    enableSound,
    playCues,
    open,
    close,
    reset,
    getState,
    getProtocol: loadProtocol,
    export: download,
    ids: [...IDS],
  };
})();
