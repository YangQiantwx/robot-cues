export const cubeNodes = {
  F_TL: { x: 200, y: 240, label: "1" },
  F_TR: { x: 360, y: 240, label: "A" },
  F_BR: { x: 360, y: 400, label: "3" },
  F_BL: { x: 200, y: 400, label: "C" },
  B_TL: { x: 260, y: 180, label: "D" },
  B_TR: { x: 420, y: 180, label: "2" },
  B_BR: { x: 420, y: 340, label: "B" },
  B_BL: { x: 260, y: 340, label: "4" },
};

export const cubeOrder = ["F_TL", "F_TR", "B_TR", "B_BR", "F_BR", "F_BL", "B_BL", "B_TL"];
export const cubePhase1Edges = [
  ["F_TL", "F_TR"],
  ["F_TR", "B_TR"],
  ["B_TR", "B_BR"],
  ["B_BR", "F_BR"],
  ["F_BR", "F_BL"],
  ["F_BL", "B_BL"],
  ["B_BL", "B_TL"],
];

export const cubeTrueEdges = [
  ["F_TL", "F_TR"],
  ["F_TR", "F_BR"],
  ["F_BR", "F_BL"],
  ["F_BL", "F_TL"],
  ["B_TL", "B_TR"],
  ["B_TR", "B_BR"],
  ["B_BR", "B_BL"],
  ["B_BL", "B_TL"],
  ["F_TL", "B_TL"],
  ["F_TR", "B_TR"],
  ["F_BR", "B_BR"],
  ["F_BL", "B_BL"],
];

export const cubeEdgeKey = (from, to) => (from < to ? `${from}|${to}` : `${to}|${from}`);
export const cubePhase1EdgeSet = new Set(cubePhase1Edges.map(([from, to]) => cubeEdgeKey(from, to)));
export const cubeTrueEdgeSet = new Set(cubeTrueEdges.map(([from, to]) => cubeEdgeKey(from, to)));
export const cubeMissingEdges = cubeTrueEdges.filter(([from, to]) => !cubePhase1EdgeSet.has(cubeEdgeKey(from, to)));

export const cubeBoardPercent = (value, axis) => {
  const start = axis === "x" ? 150 : 120;
  return ((value - start) / 330) * 100;
};
