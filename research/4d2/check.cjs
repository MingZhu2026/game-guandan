const G = require("../../engine"),
  M = require("../4d1/memory.cjs"),
  O = require("./ownership.cjs"),
  assert = require("assert/strict");
const send = { phase: "give", seat: 1, to: 0, a: { cards: [53] } };
const played = (seat) => ({ phase: "play", seat, a: { cards: [107] } });
assert.deepEqual(O.owners([send, played(1)])[0], [53]);
assert.deepEqual(O.owners([send, played(0)])[0], []);
assert.deepEqual(
  O.owners([send, { phase: "return", seat: 0, to: 1, a: { cards: [107] } }]),
  [[], [53], [], []],
);
assert.deepEqual(O.owners([{ ...send, to: undefined }]), [[], [], [], []]);
const stats = {
  steps: 0,
  plays: 0,
  known: 0,
  claims: 0,
  swaps: 0,
  resets: 0,
  waived: 0,
  single: 0,
  double: 0,
  changes: 0,
  examples: [],
};
function choose(g) {
  return O.policy(G.view(g), M.seen(g.events), O.owners(g.events));
}
for (let i = 1; i <= 12; i++) {
  const g = G.create("gd4d2-audit-" + i);
  while (g.result?.win == null) {
    if (g.phase === "end") {
      G.next(g);
      stats.resets++;
      assert(!O.owners(g.events).flat().length);
      if (g.exempt) stats.waived++;
      else if (g.pay.length === 2) stats.double++;
      else stats.single++;
      continue;
    }
    const v = G.view(g),
      d = choose(g);
    if (v.phase === "play") {
      stats.plays++;
      const k = O.owners(g.events);
      if (k.flat().length) stats.known++;
      for (let seat = 0; seat < 4; seat++) {
        const faces = g.hands[seat].map((c) => c % 54);
        for (const f of k[seat]) {
          assert(faces.includes(f));
          faces.splice(faces.indexOf(f), 1);
          stats.claims++;
        }
      }
      if (d.reason === "ownership") {
        stats.changes++;
        assert.deepEqual(
          O.policy(v, M.seen(g.events), [[], [], [], []]).a,
          d.alt,
        );
        assert(!v.top && d.a.cards.length);
        if (stats.examples.length < 3)
          stats.examples.push({
            seed: g.seed,
            deal: g.num,
            turn: g.events.length + 1,
            v: structuredClone(v),
            d,
            exchanges: g.events
              .filter((e) => e.phase !== "play")
              .map((e) => [e.seat, e.to, e.a.cards[0] % 54]),
          });
      }
      if (
        k.flat().length &&
        (g.events.length % 7 === 0 || d.reason === "ownership")
      ) {
        const seats = [0, 1, 2, 3]
          .filter((s) => s !== v.turn)
          .map((s) => [
            g.hands[s],
            g.hands[s].findIndex((c) => !k[s].includes(c % 54)),
          ])
          .filter((x) => x[1] >= 0);
        if (seats.length >= 2) {
          const [[a, j], [b, l]] = seats;
          const swap = () => {
            [a[j], b[l]] = [b[l], a[j]];
          };
          swap();
          assert.deepEqual(choose(g), d);
          swap();
          stats.swaps++;
        }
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
assert(
  stats.changes && stats.swaps && stats.double && stats.single && stats.waived,
);
console.log(JSON.stringify(stats, null, 2));
