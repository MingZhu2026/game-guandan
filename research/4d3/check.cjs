const G = require("../../engine"),
  M = require("../4d1/memory.cjs"),
  B = require("./behavior.cjs"),
  assert = require("assert/strict");
const event = {
  phase: "play",
  seat: 1,
  top: { t: "pair", seat: 0, p: 7, b: 0 },
  a: { t: "pass" },
};
const target = { t: "pair", p: 8 };
const h = B.history([
  event,
  { ...event, top: { ...event.top, seat: 3 } },
  { ...event, top: { ...event.top, b: 4, t: "bomb" } },
  { ...event, a: { t: "bomb" } },
  { ...event, phase: "return" },
]);
assert.equal(h[1].length, 1);
assert.equal(B.reluctance(h[1], target), 0.5);
assert.equal(B.reluctance(h[1], { ...target, p: 6 }), 0);
assert.equal(B.reluctance(h[1], { ...target, t: "one" }), 0);
assert.equal(
  B.reluctance(B.history([{ ...event, a: { t: "pair" } }])[1], {
    ...target,
    p: 6,
  }),
  -0.5,
);
const stats = {
  steps: 0,
  resets: 0,
  passes: 0,
  replies: 0,
  yields: 0,
  swaps: 0,
  changed: 0,
  partnerOnly: 0,
  opponentsOnly: 0,
  both: 0,
  neither: 0,
};
function choose(g) {
  return B.policy(G.view(g), M.seen(g.events), B.history(g.events));
}
for (let i = 1; i <= 12; i++) {
  const g = G.create("gd4d3-audit-" + i);
  let n = 0;
  while (g.result?.win == null) {
    if (g.phase === "end") {
      G.next(g);
      stats.resets++;
      n = 0;
      assert.deepEqual(B.history(g.events), [[], [], [], []]);
      continue;
    }
    const v = G.view(g),
      d = choose(g),
      h = B.history(g.events);
    assert.equal(h.flat().length, n);
    if (v.top && v.phase === "play") {
      if (v.top.seat % 2 === v.turn % 2) {
        assert(d.a.t === "pass" || d.a.cards.length === v.hand.length);
        if (d.a.t === "pass") stats.yields++;
      } else if (!v.top.b && (d.a.t === "pass" || d.a.t === v.top.t)) {
        n++;
        stats[d.a.t === "pass" ? "passes" : "replies"]++;
      }
    }
    if (d.reason === "behavior") {
      stats.changed++;
      assert(!v.top && v.hand.length <= 12);
      const played = M.seen(g.events);
      const original = B.policy(v, played, B.history([]));
      assert.deepEqual(original.a, d.alt);
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      const reproduce = (parity) =>
        same(
          B.policy(
            v,
            played,
            h.map((r, k) => (k % 2 === parity ? r : [])),
          ).a,
          d.a,
        );
      const p = reproduce(v.turn % 2),
        o = reproduce(1 - (v.turn % 2));
      stats[
        p ? (o ? "both" : "partnerOnly") : o ? "opponentsOnly" : "neither"
      ]++;
      stats.example ??= structuredClone({
        seed: g.seed,
        deal: g.num,
        move: g.events.length + 1,
        v,
        d,
        h,
      });
    }
    if (
      v.phase === "play" &&
      (d.reason === "behavior" || g.events.length % 9 === 0)
    ) {
      const [a, b] = g.hands.filter((x, s) => x.length && s !== v.turn);
      if (b) {
        const swap = () => {
          [a[0], b[0]] = [b[0], a[0]];
        };
        swap();
        assert.deepEqual(choose(g), d);
        swap();
        stats.swaps++;
      }
    }
    G.act(g, d.a, d);
  }
  const x = G.create(g.seed);
  for (const r of JSON.parse(JSON.stringify(g.history))) {
    if (x.phase === "end") G.next(x);
    for (const e of r.events) {
      const d = choose(x);
      assert.deepEqual(JSON.parse(JSON.stringify(d)), e.why);
      G.act(x, d.a, d);
      stats.steps++;
    }
    assert.deepEqual(x.result, r.result);
  }
}
console.log(JSON.stringify(stats, null, 2));
