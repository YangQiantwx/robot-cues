export const tasks = [
  {
    id: "conversation",
    title: "Conversation",
    action: "Talk through familiar prompts.",
    description:
      "Answer orientation and everyday questions, then repeat two sentences. Eight response categories were scored when the prompt was asked and the answer was clear.",
    sample: '<span class="say">“What day of the week is it?”</span>',
    record: "Prompt, response and whether it could be scored.",
  },
  {
    id: "cube",
    title: "Path & cube",
    action: "Connect, then complete.",
    description:
      "Alternate numbers and letters along a seven-edge path. Next, complete the missing edges of a cube. You can undo an edge before submitting the final drawing.",
    sample: ["1", "A", "2", "B", "3"]
      .map((t) => '<b class="tile">' + t + "</b>")
      .join(" → "),
    record: "Tap order, corrections and the final set of edges.",
  },
  {
    id: "memory",
    title: "Picture memory",
    action: "Listen before you choose.",
    description:
      "Hear four animals or fruits, then select them in order from six pictures. A separate transportation set lets you choose three items to remember for the final task.",
    sample: ["cat", "elephant", "lion", "monkey"]
      .map(
        (t) => '<img src="/tasks/demo-assets/' + t + '.webp" alt="' + t + '">',
      )
      .join(""),
    record: "Sequence presented, selection order and encoded targets.",
  },
  {
    id: "subtraction",
    title: "Serial subtraction",
    action: "Count back by seven.",
    description:
      "Starting at 100, write one answer at a time for up to a minute. Each subtraction is checked against the preceding answer, so an earlier error need not invalidate the next step.",
    sample:
      '<b class="tile">100</b> − 7 → <b class="tile">93</b> − 7 → <b class="tile">?</b>',
    record: "Ink strokes and each submitted answer in sequence.",
  },
  {
    id: "hand",
    title: "Hand shape",
    action: "Make a fist or open your palm.",
    description:
      "A high cue asks for a fist and a low cue for an open palm. The mapping reverses in the second block. Each block has two practice and five scored trials with five-second windows.",
    sample: '<b class="tile">High → fist</b><b class="tile">Low → palm</b>',
    record: "Cue, mapping, detection and a video-checkable window.",
  },
  {
    id: "direction",
    title: "Direction matching",
    action: "Tap only when both cues agree.",
    description:
      "Hear “Up” or “Down” and watch the arm. Tap the matching direction when word and movement agree. Withhold your response if they conflict or the arm stays still. Three practice trials precede five scored trials.",
    sample:
      '<b class="tile">Arm ↑</b><span>+</span><b class="tile">“Up”</b><span>→ tap</span>',
    record: "Movement readiness, cue end, response window and taps.",
  },
  {
    id: "recognition",
    title: "Delayed recognition",
    action: "Return to the three targets.",
    description:
      "Pick the three transportation words you encoded during picture memory. Both tasks share the same targets. Starting this demo here seeds an example set so you can try it on its own.",
    sample:
      '<b class="tile">Car</b><b class="tile">Train</b><b class="tile">Ship</b>',
    record: "Encoded targets, choices, corrections and final hits.",
  },
];

export const charts = {
  direction: {
    title: "The difference was in waiting.",
    story:
      "When movement and speech conflicted, or the arm stayed still, the robot group withheld more often. On matching trials both groups made exactly 27 correct taps.",
    rows: [
      ["Correct tap on matching cues", 27, 30, 27, 32],
      ["Correct withholding on other cues", 27, 45, 39, 48],
    ],
  },
  hand: {
    title: "A lowered arm could be missed.",
    story:
      "In the first block, fewer robot trials showed the open palm requested by a low cue. The gap changed direction after the mapping reversed. Seven of sixteen robot participants missed at least one lowered-arm cue after passing practice.",
    rows: [
      ["Low cue → open palm · first block", 25, 31, 18, 31],
      ["Low cue → fist · reversed block", 23, 29, 28, 32],
    ],
  },
};
