const assert = require("node:assert/strict"),
  G = require("../../engine"),
  I = require("./infer.cjs"),
  truth = require("./run.cjs");
const rng = I.stream(7521),
  deck = Array.from({ length: 108 }, (_, i) => i);
for (let i = 0; i < 26000; i++) {
  const l = 2 + (i % 13);
  for (let k = 107; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [deck[k], deck[j]] = [deck[j], deck[k]];
  }
  const h = deck.slice(0, 1 + Math.floor(rng() * 27));
  assert.deepEqual(I.flags(h, l), truth(h, l), JSON.stringify({ h, l }));
  if (i < 260) {
    const pool = deck
      .filter((c) => !G.wild(c, l))
      .slice(0, 8)
      .concat(l + 37, l + 91);
    const n = 1 + (i % 9);
    const x = I.enumerate(pool, n, l);
    I.exact(pool, n, l).forEach((p, k) => assert(Math.abs(p - x[k]) < 1e-10));
  }
}
for (let i = 1; i <= 30; i++) {
  const g = G.create("gd4e1-check-" + i);
  for (let j = 0; j < 30; j++) G.step(g);
  const v = G.view(g),
    a = I.sample(v, i);
  const [x, y] = g.hands.filter((h, s) => s !== g.turn && h.length);
  [x[0], y[0]] = [y[0], x[0]];
  const noTime = (rows) => rows.map(({ ms, ...r }) => r);
  assert.deepEqual(noTime(a), noTime(I.sample(G.view(g), i)));
}
console.log("26000 hands, 260 two-wild pools, 30 hidden swaps passed");
