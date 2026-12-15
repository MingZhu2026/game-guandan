const G = require("../../engine"),
  L = require("./strategy")(G),
  I = require("../4e1/infer.cjs"),
  assert = require("node:assert/strict");
const make = () => G.create("3", [11, 11, 6, 11]);
if (process.argv[2]) {
  const record = JSON.parse(
    require("fs").readFileSync(process.argv[2], "utf8"),
  );
  const g = make(),
    h = record.history[0];
  assert.deepEqual(g.bots, record.bots);
  for (const e of h.events) {
    assert.equal(g.turn, e.seat);
    assert.deepEqual(g.hands[g.turn], e.hand);
    if (g.turn !== 0)
      assert.deepEqual(G.timing(G.view(g), g.events, g.bots[g.turn]).a, e.a);
    G.act(g, e.a);
  }
  assert.deepEqual(g.finish, h.finish);
  assert.deepEqual(g.result, h.result);
  console.error("Recorded moves verified", g.events.length, g.finish);
}
const v = G.view(make()),
  base = G.timing(v, [], 6);
assert.deepEqual(base.a, G.timing(v, [], 11).a);
const run = L.choose(v, base, 3).a;
assert.equal(run.t, "run");
assert.equal(run.r, 7);
assert.equal(
  G.inventory(v.hand, 2),
  G.inventory(
    v.hand.filter((c) => !run.cards.includes(c)),
    2,
  ),
);
const plays = [
  base.a,
  run,
  G.choices(v).find((a) => a.t === "one" && a.r === 3),
];
const pool = I.unseen(v),
  rng = I.stream(464);
for (let i = 0; i <= 1000; i++) {
  if (i)
    for (let j = pool.length - 1; j > 0; j--) {
      const k = Math.floor(rng() * (j + 1));
      [pool[k], pool[j]] = [pool[j], pool[k]];
    }
  const results = plays.map((a) => {
    const g = make();
    if (i)
      [0, 1, 3].forEach(
        (s, j) => (g.hands[s] = G.sorted(pool.slice(27 * j, 27 * j + 27), 2)),
      );
    assert.deepEqual(L.choose(G.view(g), G.timing(G.view(g), [], 6), 3).a, run);
    G.act(g, a);
    while (g.phase !== "end") G.step(g);
    return [
      g.finish.indexOf(2) + 1,
      (g.result.side === 0 ? 1 : -1) * (5 - g.result.place),
      g.hands[2].length,
    ];
  });
  console.log(JSON.stringify({ i, results }));
}
