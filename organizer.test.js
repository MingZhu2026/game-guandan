const assert = require("node:assert/strict");
const G = require("./engine");
const organize = require("./organizer");
for (let seed = 1; seed <= 1000; seed++) {
  const {
    hands: [hand],
    l,
  } = G.create(String(seed));
  const groups = organize(G, Object.freeze(hand), l);
  assert.deepEqual(groups.flatMap((a) => a.cards).sort(), hand.slice().sort());
  if (seed === 36)
    assert.deepEqual(
      groups.map((a) => a.t),
      ["bomb", "bomb", "pairs", "run", "house", "loose"],
    );
  for (const a of groups)
    if (a.t !== "loose") {
      assert(!a.cards.some((c) => G.wild(c, l)));
      assert(
        G.moves(a.cards, l, null, true).some((x) => x.t === a.t && x.r === a.r),
      );
    }
}
const {
  hands: [hand],
  l,
} = G.create("1000089");
const pin = G.moves([93, 46, 100, 44, 59], l, null, true)[1];
const groups = organize(G, hand, l, [pin]);
assert.deepEqual(groups[0], { ...pin, pinned: true });
assert.deepEqual(groups.flatMap((a) => a.cards).sort(), hand.slice().sort());
assert(
  !organize(
    G,
    hand.filter((c) => c !== 93),
    l,
    [pin],
  ).some((a) => a.pinned),
);
