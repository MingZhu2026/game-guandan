const G = require("../../engine"),
  M = require("./memory.cjs"),
  assert = require("assert/strict");
const stats = {
  replayed: 0,
  counts: 0,
  swaps: 0,
  reset: 0,
  secure: 0,
  changed: 0,
};
for (let i = 1; i <= 12; i++) {
  const g = G.create("gd4d1-audit-" + i);
  while (g.result?.win == null) {
    if (g.phase === "end") {
      G.next(g);
      assert.deepEqual(M.seen(g.events), []);
      stats.reset++;
      continue;
    }
    const v = G.view(g),
      seen = M.seen(g.events),
      d = M.policy(v, seen);
    if (v.phase === "play") {
      const m = M.count(v, seen);
      assert.deepEqual(
        m.pool,
        g.hands
          .filter((h, k) => k !== g.turn)
          .flat()
          .sort((a, b) => a - b),
      );
      stats.counts++;
      if (d.evidence) {
        stats.changed++;
        if (d.reason === "secureExit") {
          for (const [k, h] of g.hands.entries())
            if (k !== g.turn) assert.equal(G.moves(h, v.l, d.a).length, 0);
          assert(
            G.moves(
              v.hand.filter((c) => !d.a.cards.includes(c)),
              v.l,
              null,
              true,
            ).length,
          );
          stats.secure++;
        }
      }
      if (v.hand.length <= 12 && g.events.length % 7 === 0) {
        const [a, b] = g.hands.filter((h, k) => h.length && k !== g.turn);
        if (b) {
          [a[0], b[0]] = [b[0], a[0]];
          assert.deepEqual(M.policy(G.view(g), M.seen(g.events)), d);
          [a[0], b[0]] = [b[0], a[0]];
          stats.swaps++;
        }
      }
    }
    G.act(g, d.a, d);
  }
  const x = G.create(g.seed);
  for (const deal of JSON.parse(JSON.stringify(g.history))) {
    if (x.phase === "end") G.next(x);
    for (const e of deal.events) {
      const d = M.policy(G.view(x), M.seen(x.events));
      assert.deepEqual(JSON.parse(JSON.stringify(d)), e.why);
      G.act(x, d.a, d);
      stats.replayed++;
    }
    assert.deepEqual(x.result, deal.result);
  }
}
console.log(JSON.stringify(stats, null, 2));
