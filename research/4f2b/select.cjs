const { grid } = require("./run.cjs"),
  fs = require("fs"),
  assert = require("node:assert/strict");
const rows = [0, 1].flatMap((j) =>
  fs
    .readFileSync(process.argv[2] + "/fit" + j + ".jsonl", "utf8")
    .trim()
    .split("\n")
    .map(JSON.parse),
);
const scores = {};
for (const id of grid) {
  const matches = rows.filter((r) => r.a === id || r.b === id);
  assert.equal(new Set(matches.map((r) => r.seed + r.a)).size, 48);
  scores[id] = matches.filter((r) => r.winner === id).length;
}
const ranked = grid.slice().sort((a, b) => scores[b] - scores[a]);
const zero = ranked.find((id) => id.endsWith("/0")),
  nonzero = ranked.find((id) => !id.endsWith("/0"));
console.log(
  JSON.stringify(
    { zero, nonzero, matched: nonzero.split("/")[0] + "/0", scores },
    null,
    2,
  ),
);
