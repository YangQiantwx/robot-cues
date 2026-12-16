// Small illustrations of the demos. The interactive tasks load the full protocol separately.
const wave = `<svg aria-hidden="true" width="32" height="24" viewBox="0 0 32 24" stroke="currentColor" stroke-linecap="round" stroke-width="3">
  <path d="M2 10v4m6-9v14m6-17v20m6-15v10m6-8v6"/></svg>`;
const cubePath = [
  [32, 51, "1"], [112, 51, "A"], [142, 21, "2"], [142, 101, "B"],
  [112, 131, "3"], [32, 131, "C"], [62, 101, "4"], [62, 21, "D"],
];
const cube = `<svg viewBox="0 0 174 152" role="img" aria-label="The seven lines from 1 to D, ready to complete the cube">
  <polyline points="${cubePath.map(([x, y]) => x + "," + y).join(" ")}"
    fill="none" stroke="currentColor" stroke-width="3" pathLength="1"/>
  ${cubePath.map(([x, y, label]) =>
    `<circle cx="${x}" cy="${y}" r="10.5" fill="white" stroke="currentColor" stroke-width="1.5"/>
     <text x="${x}" y="${y + 4.2}" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">${label}</text>`).join("")}
</svg>`;

export const tasks = [
  {
    id: "conversation",
    title: "Conversation",
    icon: "M26 15c0 6-4.7 10-11.5 10a15 15 0 0 1-4-.6L5 27l1.4-5.6A9.4 9.4 0 0 1 3 15C3 9.5 7.9 5 14.5 5S26 9.5 26 15ZM9.5 15h.2m4.8 0h.2m4.8 0h.2",
    action: "Answer everyday questions",
    description:
      "Start with the date and place, then repeat two sentences. We scored eight response categories when the question was asked and the answer was clear.",
    sample: `<div class="dialogue"><span>${wave}What day of the week is it?</span><b>Tuesday.</b></div>`,
    record: "The prompt, answer and whether we could score it.",
  },
  {
    id: "cube",
    title: "Path & cube",
    icon: "M16 3 28 9.5v13L16 29 4 22.5v-13ZM4 9.5 16 16l12-6.5M16 16v13",
    action: "Connect the dots",
    description:
      "Alternate numbers and letters to draw seven lines. Add the missing edges to finish the cube. You can undo a line before you submit.",
    sample: cube,
    record: "Tap order, corrections and the final drawing.",
  },
  {
    id: "memory",
    title: "Picture memory",
    icon: "M8 5h16q4 0 4 4v14q0 4-4 4H8q-4 0-4-4V9q0-4 4-4ZM5 22l6-6 5 5 7-8 5 5M15 12a2 2 0 1 0 0-.1Z",
    action: "Remember the order",
    description:
      "Listen to four animal or fruit names, then tap their pictures in order from a set of six. Next, choose three forms of transport to remember for the final task.",
    sample: '<div class="pictures">' +
      ["cat", "dog", "lion", "tiger", "elephant", "monkey"].map(
        (item) => '<img src="/tasks/demo-assets/' + item + '.webp" alt="' + item + '">',
      ).join("") + "</div>",
    record: "The spoken sequence, tap order and three chosen targets.",
  },
  {
    id: "subtraction",
    title: "Serial subtraction",
    icon: "M5 10h8M9 6v8m10-4h8M6 20l6 6m0-6-6 6m13-5h8m-8 5h8",
    action: "Count back by seven",
    description:
      "Start at 100 and write one answer at a time for up to a minute. We checked each step against the previous answer, so one mistake could still be followed by a correct step.",
    sample: '<div class="math">100 − 7 = <b>93</b><span>93 − 7 = <b>?</b></span></div>',
    record: "Ink strokes and each answer in sequence.",
  },
  {
    id: "hand",
    title: "Hand shape",
    icon: "M10 16V7a2 2 0 0 1 4 0v7-9a2 2 0 0 1 4 0v9-7a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v10a9 9 0 0 1-9 9c-5 0-7-2-10-7l-3-6a2.3 2.3 0 0 1 4-2l2 3Z",
    action: "Make a fist or open your palm",
    description:
      "A high cue means fist and a low cue means open palm. The rule flips in the second block. Each block had two practice trials and five scored trials, with five seconds to respond.",
    sample: `<div class="hand-rule">
      <div><i class="dots high"></i>High cue<b>Fist</b></div>
      <div><i class="dots low"></i>Low cue<b>Open palm</b></div>
    </div>`,
    record: "The cue, rule and detected gesture, with video for review.",
  },
  {
    id: "direction",
    title: "Direction matching",
    icon: "M10 26V6M4 12l6-6 6 6m6-6v20m-6-6 6 6 6-6",
    action: "Tap only when both cues agree",
    description:
      "Hear “Up” or “Down” and watch the arm. Tap the matching direction if they agree. Wait if they differ or the arm stays still. Three practice trials preceded five scored trials.",
    sample: `<img src="/assets/k1.webp" alt="Booster K1 with one arm raised"><b>${wave} “Up”</b>`,
    record: "When the arm was ready, the word ended, the window opened and taps occurred.",
  },
  {
    id: "recognition",
    title: "Delayed recognition",
    icon: "M6 9V4m0 5h5M6 9a12 12 0 1 1-2 11m7-4 4 4 7-8",
    action: "Find the three words",
    description:
      "Pick the three forms of transport you chose during picture memory. If you start here, the demo supplies three example targets.",
    sample: '<div class="words">' +
      ["Car", "Train", "Ship", "Table", "Chair", "Lamp", "Window", "Pillow", "Blanket"]
        .map((word) => "<span>" + word + "</span>").join("") + "</div>",
    record: "The original targets, choices, corrections and final hits.",
  },
];

export const charts = {
  direction: {
    title: "The K1 group waited more often.",
    story:
      "When cues conflicted or the arm stayed still, the K1 group correctly waited on 39 of 48 trials. The iPad group did so on 27 of 45.",
    rows: [
      ["All correct responses", 54, 75, 66, 80],
      ["Correct taps when cues matched", 27, 30, 27, 32],
      ["Correct waits on conflicting or still cues", 27, 45, 39, 48],
    ],
  },
  hand: {
    title: "The pattern flipped with the rule.",
    story:
      "On low cues, the K1 group showed the requested open palm less often, then the requested fist more often. Seven of 16 people in this group missed a low cue after passing practice. A miss includes a wrong gesture or no response.",
    rows: [
      ["Requested hand shape seen on any cue", 127, 150, 125, 155],
      ["First block · low cue meant open palm", 25, 31, 18, 31],
      ["Reversed rule · low cue meant fist", 23, 29, 28, 32],
    ],
  },
};
