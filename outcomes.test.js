import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseOutcomes } from "./src/outcomes.js";

const header = "measure,tablet,tablet_robot,eligible_tablet,eligible_robot";
const row = "Example,1/2 (50.0%),2/2 (100%),2,2";

test("bundled outcomes preserve every displayed value and row order", () => {
  const csv = readFileSync(new URL("./public/outcomes.csv", import.meta.url), "utf8");
  const rows = parseOutcomes(csv);
  assert.equal(
    [header, ...rows.map((values) => values.join(","))].join("\n"),
    csv.trim().replaceAll("\r\n", "\n"),
  );
});

test("Windows line endings and a trailing newline do not add cells", () => {
  assert.deepEqual(parseOutcomes(`${header}\r\n${row}\r\n`), [row.split(",")]);
});

test("HTML, absent records and incomplete rows trigger the table fallback", () => {
  for (const input of ["<html></html>", header, "bad header\n" + row]) {
    assert.throws(() => parseOutcomes(input), /Unexpected outcomes format/);
  }
  for (const invalid of ["short,row", "a,b, ,c,d", "too,many,a,b,c,d"]) {
    assert.throws(() => parseOutcomes(`${header}\n${row}\n${invalid}`), /Incomplete outcomes row/);
  }
});
