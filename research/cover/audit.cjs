// Replay each affected shuffle with four frozen v0.9.0 players.
const B = require(process.argv[2] + "/engine"),
  fs = require("node:fs");
const affected = new Set();
for (const name of ["even", "odd"]) {
  const lines = fs
    .readFileSync(process.argv[3] + "/" + name + ".jsonl", "utf8")
    .trim()
    .split("\n");
  for (const line of lines) {
    const r = JSON.parse(line);
    if (r.changes.length) affected.add(r.i);
  }
}
for (const i of [...affected].sort((a, b) => a - b)) {
  const g = B.simulate("gd-cover-v1-" + i, [16, 16, 16, 16]);
  console.log(JSON.stringify({ i, winner: g.result.win, deals: g.num }));
}
