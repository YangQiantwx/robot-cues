import "./style.css";
import "./studio.js";
import { tasks, charts } from "./content.js";
import { parseOutcomes } from "./outcomes.js";

const list = document.getElementById("task-list");
const detail = document.getElementById("task-detail");
const tryTask = document.getElementById("try-task");
let selectedTask;

function selectTask(index) {
  const task = tasks[index];
  selectedTask = task;
  detail.dataset.task = task.id;
  taskButtons.forEach((button, i) =>
    button.setAttribute("aria-pressed", String(i === index)),
  );
  detail.querySelector(".kicker").textContent =
    `Task ${index + 1} of ${tasks.length} · ${task.title}`;
  detail.querySelector(".mono").textContent =
    ["hand", "direction"].includes(task.id) ? "iPad or K1 cue" : "iPad task";
  detail.querySelector("h3").textContent = task.action;
  detail.querySelector(".detail-copy").textContent = task.description;
  // Only samples contain authored markup from content.js.
  detail.querySelector(".sample").innerHTML = task.sample;
  detail.querySelector(".detail-bottom span").textContent = task.record;
  tryTask.textContent = "Try task";
}

const taskButtons = tasks.map((task, index) => {
  const button = document.createElement("button");
  // Paths are authored locally alongside each protocol entry.
  button.dataset.task = task.id;
  button.setAttribute("aria-controls", "task-detail");
  button.innerHTML = `<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
    <path d="${task.icon}" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>
  </svg><span>${task.title}</span>`;
  button.addEventListener("click", () => selectTask(index));
  return button;
});
list.append(...taskButtons);
tryTask.addEventListener("click", async () => {
  const task = selectedTask;
  try {
    await window.HRIDemo.open(task.id);
  } catch {
    if (selectedTask === task) tryTask.textContent = "Retry task ↗";
  }
});
selectTask(tasks.findIndex((task) => task.id === "memory"));
document.querySelector(".slate").addEventListener("click", () => {
  selectTask(tasks.findIndex((task) => task.id === "memory"));
});

function chartBar(name, count, total, className) {
  const percent = ((100 * count) / total).toFixed(1);
  const row = document.createElement("div");
  row.className = `chart-row ${className}`;
  row.setAttribute(
    "aria-label",
    `${name} ${count} of ${total}, ${percent} percent`,
  );
  const track = document.createElement("div");
  track.className = "track";
  const fill = document.createElement("i");
  fill.className = "fill";
  fill.style.setProperty("--width", `${percent}%`);
  track.append(fill);
  const label = document.createElement("span");
  label.textContent = name;
  const rate = document.createElement("strong");
  rate.textContent = percent + "%";
  const caption = document.createElement("small");
  caption.textContent = `${count}/${total}`;
  row.append(label, track, rate, caption);
  return row;
}

function chartGroup([label, tabletCount, tabletTotal, robotCount, robotTotal]) {
  const group = document.createElement("div");
  group.className = "chart-group";
  const heading = document.createElement("h4");
  heading.textContent = label;
  group.append(
    heading,
    chartBar("iPad only", tabletCount, tabletTotal, "tablet"),
    chartBar("iPad + K1", robotCount, robotTotal, "robot"),
  );
  return group;
}

const chartButtons = document.querySelectorAll("[data-chart]");
const chartGroups = new Map();
function changeChart(id) {
  const chart = charts[id];
  document.getElementById("chart-title").textContent = chart.title;
  document.getElementById("chart-story").textContent = chart.story;
  chartButtons.forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.chart === id)),
  );
  if (!chartGroups.has(id)) chartGroups.set(id, chart.rows.map(chartGroup));
  document.getElementById("chart").replaceChildren(...chartGroups.get(id));
}
chartButtons.forEach((button) =>
  button.addEventListener("click", () => changeChart(button.dataset.chart)),
);
changeChart("direction");

const outcomes = document.getElementById("outcome-rows");
async function loadOutcomes() {
  const response = await fetch("/outcomes.csv");
  if (!response.ok) throw new Error(`Outcomes unavailable (${response.status})`);
  const csv = await response.text();
  const records = parseOutcomes(csv).map(([measure, tablet, robot, nt, nr]) => {
    const tr = document.createElement("tr");
    const heading = document.createElement("th");
    heading.scope = "row";
    const [task, metric] = measure.split(" · ");
    heading.textContent = task;
    const sub = document.createElement("small");
    sub.textContent = metric;
    heading.append(sub);
    tr.append(heading);
    for (const value of [tablet, robot, `${nt} / ${nr}`]) {
      const cell = tr.insertCell();
      cell.dataset.label = ["iPad only", "iPad + K1", "Eligible people"][cell.cellIndex - 1];
      const [fraction, rate] = value.split(" (");
      cell.textContent = rate ? rate.replace(")", "") : value;
      if (rate) {
        const count = document.createElement("small");
        count.textContent = fraction;
        cell.append(count);
      }
      if (cell.cellIndex < 3 && value.includes("%")) {
        cell.style.setProperty("--rate", parseFloat(rate || value) + "%");
        cell.classList.add("rate");
      }
    }
    return tr;
  });
  outcomes.replaceChildren(...records);
}
loadOutcomes().catch(() => {
  const cell = outcomes.insertRow().insertCell();
  cell.colSpan = 4;
  cell.textContent = "Use the CSV download below to read the table.";
});

const files = [
  [
    "session/manifest.json",
    "What was supposed to happen?",
    "The condition, protocol version and expected task order establish which sequence the session should contain. The manifest indexes saved artifacts.",
  ],
  [
    "session/task_timeline.json",
    "When did each task run?",
    "The session timeline locates each task in the visit. Task summaries and detail records then let an analyst align a cue or response with its task clip.",
  ],
  [
    "tasks/06_subtract7/ink_replay.json",
    "What produced the answer?",
    "Each written answer retains its strokes and a rendered preview. Replaying the strokes lets an analyst return to the original response when a digit is ambiguous.",
  ],
  [
    "qc/summary.json",
    "Can the record be reviewed?",
    "Quality checks and task clips accompany the response files. A missing response window stays distinguishable from a recorded window with no response.",
  ],
];
const panel = document.getElementById("package-detail");
const fileButtons = document.querySelectorAll("[data-file]");
function showFile(index) {
  const [path, title, body] = files[index];
  panel.querySelector("code").textContent = path;
  panel.querySelector("h4").textContent = title;
  panel.querySelector("p").textContent = body;
  fileButtons.forEach((button, i) =>
    button.setAttribute("aria-pressed", String(i === index)),
  );
}
fileButtons.forEach((button, i) =>
  button.addEventListener("click", () => showFile(i)),
);
showFile(0);

// Only animate the hero while visible. A deliberate pause survives scrolling.
const robot = document.getElementById("k1");
const playback = document.getElementById("playback");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let autoplay = !reduced.matches && !navigator.connection?.saveData;
let inView = false;
let loading = false;
async function syncPlayback() {
  const shouldPlay = () => autoplay && inView && !document.hidden;
  if (!shouldPlay()) return robot.pause();
  if (loading) return;
  if (!robot.hasAttribute("src")) {
    // Give WebKit a seekable local copy even when the host answers Range with HTTP 200.
    const compact = matchMedia("(max-width: 820px), (max-resolution: 1.25dppx)").matches;
    const url = compact || navigator.connection?.saveData ? robot.dataset.smallClip : robot.dataset.clip;
    loading = true;
    updateLabel();
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Animation unavailable");
      const clip = await response.blob();
      robot.src = clip.type === "video/mp4" ? URL.createObjectURL(clip) : url;
    } catch {
      robot.src = url;
    } finally {
      loading = false;
      updateLabel();
    }
    if (!shouldPlay()) return;
  }
  robot.play().catch((error) => {
    if (error.name !== "AbortError") autoplay = false;
  });
}
function updateLabel() {
  const playing = loading ? autoplay : !robot.paused;
  playback.classList.toggle("playing", playing);
  playback.setAttribute("aria-label", (playing ? "Pause" : "Play") + " robot animation");
}
robot.addEventListener("play", updateLabel);
robot.addEventListener("pause", updateLabel);
robot.addEventListener("error", () => {
  playback.hidden = true;
  robot.removeAttribute("src");
  robot.load();
}, { once: true });
playback.hidden = false;
playback.addEventListener("click", () => {
  autoplay = loading ? !autoplay : robot.paused;
  updateLabel();
  syncPlayback();
});
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  syncPlayback();
}).observe(robot);
document.addEventListener("visibilitychange", syncPlayback);
reduced.addEventListener("change", () => {
  if (reduced.matches) {
    autoplay = false;
    syncPlayback();
  }
});
