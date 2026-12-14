const G = require("../../engine"),
  assert = require("node:assert/strict");
const reasons = new Set();
let swaps = 0;
for (const i of [216, 36, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
  const g = G.create("gd4e4-" + i, [3, 2, 3, 2]);
  while (g.result?.win == null) {
    if (g.phase === "end") {
      G.next(g);
      continue;
    }
    if (g.bots[g.turn] === 3) {
      const d = G.learned.policy(g);
      if (d.forecast) {
        reasons.add(d.reason);
        assert.notEqual(g.top?.seat, (g.turn + 2) % 4);
        const { risks, clear } = d.forecast;
        assert(clear >= 0 && clear <= 1);
        for (const { seat, bomb, finish } of risks) {
          assert(
            g.hands[seat].length > 0 &&
              bomb >= 0 &&
              bomb <= 1 &&
              finish >= 0 &&
              finish <= 1,
          );
        }
        const hands = g.hands.map((h) => h.slice());
        const others = hands.filter((h, s) => s !== g.turn && h.length);
        if (others.length >= 2) {
          const [a, b] = others;
          [a[0], b[0]] = [b[0], a[0]];
          const events = g.events.map(({ seat, a, top, to, phase }) => ({
            seat,
            a,
            top,
            to,
            phase,
          }));
          assert.deepEqual(G.learned.policy({ ...g, hands, events }), d);
          swaps++;
        }
      }
    }
    G.step(g);
  }
}
for (const r of ["saveBomb", "holdLead", "intercept"]) assert(reasons.has(r));
assert(swaps > 50);
console.log({ swaps, reasons });
