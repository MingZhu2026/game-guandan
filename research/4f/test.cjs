const G = require("../../engine"),
  T = require("./timing.cjs"),
  fs = require("fs"),
  assert = require("node:assert/strict");
const dir = process.argv[2];
const pred = JSON.parse(fs.readFileSync(dir + "/predictions.json"));
let n = 0,
  swaps = 0;
for (const part of ["even", "odd"]) {
  for (const line of fs
    .readFileSync(dir + "/" + part + ".jsonl", "utf8")
    .trim()
    .split("\n")) {
    const { x } = JSON.parse(line);
    assert(Math.abs(T.value(x) - pred[n++]) < 1e-10);
  }
}
assert.equal(n, pred.length);
for (let i = 0; i < 30; i++) {
  const g = G.create("gd4f-check-" + i),
    log = [];
  while (g.phase !== "end") {
    const choose = (h) => {
      const v = G.view(h);
      return T.decide(v, G.policy(v), () => G.learned.visible(h.events, h.l));
    };
    const d = choose(g);
    if (d.delta !== undefined) {
      const hands = g.hands.map((h) => h.slice()),
        [a, b] = hands.filter((h, s) => h.length && s !== g.turn);
      if (b) {
        [a[0], b[0]] = [b[0], a[0]];
        assert.deepEqual(d, choose({ ...g, hands }));
        swaps++;
      }
    }
    log.push(d.a);
    G.act(g, d.a);
  }
  const replay = G.create(g.seed);
  for (const a of log) G.act(replay, a);
  assert.deepEqual(replay.result, g.result);
}
console.log({ n, swaps });
