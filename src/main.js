import "./style.css";
import "./studio.js";
import { tasks, charts } from "./content.js";

const list = document.getElementById("task-list"),
  detail = document.getElementById("task-detail");
function selectTask(index) {
  const t = tasks[index];
  [...list.children].forEach((button, i) =>
    button.setAttribute("aria-pressed", String(i === index)),
  );
  detail.innerHTML =
    '<div class="detail-head"><span class="kicker">Task ' +
    String(index + 1).padStart(2, "0") +
    ' / 07</span><span class="mono">' +
    (["hand", "direction"].includes(t.id) ? "Embodied cue" : "iPad task") +
    "</span></div>" +
    "<div><h3>" +
    t.action +
    '</h3><p class="detail-copy">' +
    t.description +
    '</p></div><div class="sample">' +
    t.sample +
    "</div>" +
    '<div class="detail-bottom"><p><b>Recorded</b><br>' +
    t.record +
    '</p><button class="button" id="try-task">Try task ↗</button></div>';
  detail.querySelector("button").onclick = async (e) => {
    const trigger = e.currentTarget;
    try {
      await window.HRIDemo.open(t.id);
    } catch {
      trigger.textContent = "Retry task ↗";
    }
  };
}
tasks.forEach((t, i) => {
  const b = document.createElement("button");
  b.innerHTML =
    "<small>" +
    String(i + 1).padStart(2, "0") +
    "</small>" +
    t.title +
    '<span class="chev" aria-hidden="true">›</span>';
  b.onclick = () => selectTask(i);
  list.append(b);
});
selectTask(0);
function changeChart(id) {
  const chart = charts[id];
  document.getElementById("chart-title").textContent = chart.title;
  document.getElementById("chart-story").textContent = chart.story;
  document
    .querySelectorAll("[data-chart]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.chart === id)),
    );
  document.getElementById("chart").innerHTML = chart.rows
    .map(([label, tn, td, rn, rd]) => {
      const bar = (name, n, d, cls) => {
        const p = ((100 * n) / d).toFixed(1);
        return (
          '<div class="chart-row ' +
          cls +
          '" aria-label="' +
          name +
          " " +
          n +
          " of " +
          d +
          ", " +
          p +
          ' percent"><div class="track"><i class="fill" style="--width:' +
          p +
          '%"></i></div><span>' +
          n +
          "/" +
          d +
          " · " +
          p +
          "%</span></div>"
        );
      };
      return (
        '<div class="chart-group"><h4>' +
        label +
        "</h4>" +
        bar("Tablet", tn, td, "tablet") +
        bar("Tablet plus robot", rn, rd, "robot") +
        "</div>"
      );
    })
    .join("");
}
document
  .querySelectorAll("[data-chart]")
  .forEach((b) => (b.onclick = () => changeChart(b.dataset.chart)));
changeChart("direction");
async function loadOutcomes() {
  const table = document.getElementById("outcome-rows");
  const response = await fetch("/outcomes.csv");
  if (response.ok) {
    const csv = await response.text();
    for (const row of csv.trim().split(/\r?\n/).slice(1)) {
      const [measure, t, r, nt, nr] = row.split(",");
      const tr = document.createElement("tr");
      for (const [i, value] of [measure, t, r, nt + " / " + nr].entries()) {
        const cell = document.createElement(i ? "td" : "th");
        cell.textContent = value;
        if (!i) cell.scope = "row";
        tr.append(cell);
      }
      table.append(tr);
    }
  }
}
loadOutcomes().catch(() => {
  document.getElementById("outcome-rows").innerHTML =
    '<tr><td colspan="4">Use the CSV download below to read the table.</td></tr>';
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
function showFile(index) {
  const [path, title, body] = files[index];
  const panel = document.getElementById("package-detail");
  panel.innerHTML =
    "<code>" + path + "</code><h4>" + title + "</h4><p>" + body + "</p>";
  document
    .querySelectorAll("[data-file]")
    .forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
}
document
  .querySelectorAll("[data-file]")
  .forEach((b, i) => (b.onclick = () => showFile(i)));
showFile(0);
