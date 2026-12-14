const G = require("../../engine"),
  assert = require("node:assert/strict"),
  fs = require("fs");
const levels = [5, 4, 6, 7, 8, 9];
const rows = fs
  .readFileSync(process.argv[2] + "/even.jsonl", "utf8")
  .trim()
  .split("\n")
  .slice(0, 30)
  .map(JSON.parse);
assert.equal(rows.length, 30);
let decisions = 0;
for (const r of rows) {
  const g = G.create(
    "gd4f2-0",
    [0, 1, 0, 1].map((s) => levels[s ? r.b : r.a]),
  );
  const used = [0, 0],
    eligible = [0, 0];
  while (g.result?.win == null) {
    if (g.phase === "end") {
      G.next(g);
      continue;
    }
    const side = g.turn % 2;
    G.step(g);
    const d = g.events.at(-1).why;
    if (d.delta != null) {
      decisions++;
      eligible[side]++;
      used[side] += +!!d.a.b;
    }
  }
  assert.equal(g.num, r.deals);
  assert.equal([r.a, r.b][g.result.win], r.winner);
  assert.deepEqual(
    eligible,
    r.stats.map((s) => s.eligible),
  );
  assert.deepEqual(
    used,
    r.stats.map((s) => s.use),
  );
}
console.log({ matches: rows.length, decisions });
