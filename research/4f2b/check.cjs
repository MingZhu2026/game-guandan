const G = require("../../engine"),
  inv = require("./inventory.cjs"),
  assert = require("node:assert/strict");
const { choose } = require("./run.cjs");
// Independent exhaustive partition for small hands using the engine's exact matcher.
function brute(h, l) {
  if (h.length < 4) return 0;
  const masks = [];
  for (let m = 1; m < 1 << h.length; m++) {
    const cards = h.filter((_, i) => m & (1 << i));
    if (cards.length >= 4 && G.moves(cards, l, null, true).some((a) => a.b))
      masks.push(m);
  }
  function best(start, taken) {
    let n = 0;
    for (let i = start; i < masks.length; i++)
      if (!(masks[i] & taken))
        n = Math.max(n, 1 + best(i + 1, taken | masks[i]));
    return n;
  }
  return best(0, 0);
}
const cases = [
  [0, 13, 26, 54, 67, 80, 39],
  [52, 53, 106, 107, 0, 13, 26, 39],
  [0, 1, 2, 3, 4, 54, 55, 56, 57, 58],
  [0, 13, 26, 54, 67, 80, 39, 93],
  [0, 1, 2, 3, 4, 13, 26, 54, 67],
  [0, 1, 2, 3, 13, 14, 15, 16, 39, 93],
];
for (let i = 0; i < 100; i++) {
  const h = G.create("inv-" + i).hands[0];
  cases.push([...new Set([39, 93, ...h])].slice(0, 10));
}
for (const h of cases) assert.equal(inv(h, 2), brute(h, 2));
let checks = 0;
for (let i = 0; i < 30; i++) {
  const g = G.create("safe-" + i);
  while (g.phase !== "end") {
    const v = G.view(g),
      d = G.timing(v, g.events);
    if (d.delta != null) {
      const hands = g.hands.map((h) => h.slice()),
        [a, b] = hands.filter((h, s) => h.length && s !== g.turn);
      if (b) {
        [a[0], b[0]] = [b[0], a[0]];
        const alt = G.view({ ...g, hands });
        for (const id of ["15/10", "45/-10", "last"])
          assert.deepEqual(
            choose(v, d, id),
            choose(alt, G.timing(alt, g.events), id),
          );
        checks++;
      }
    }
    G.act(g, d.a);
  }
}
console.log({ partitions: cases.length, checks });
