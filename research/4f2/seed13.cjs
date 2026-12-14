const G = require("../../engine"),
  I = require("../4e1/infer.cjs"),
  assert = require("node:assert/strict");
const original = G.create(13, [4, 4, 4, 4]);
G.step(original);
const v = G.view(original),
  options = G.choices(v);
const choices = [
  options.find((a) => a.t === "pass"),
  ...[4, 5].map((n) =>
    options.find((a) => a.t === "bomb" && a.r === 3 && a.cards.length === n),
  ),
];
const rand = I.stream(130462),
  deck = I.unseen(v);
function play(g, a) {
  const h = {
    ...g,
    hands: g.hands.slice(),
    finish: [],
    history: [],
    events: g.events.slice(),
  };
  G.act(h, a);
  while (h.phase !== "end") G.step(h);
  return (h.result.side === 0 ? 1 : -1) * (5 - h.result.place);
}
const face = (a) =>
  a.cards
    .map((c) => c % 54)
    .sort((a, b) => a - b)
    .join(",");
let trials = 0;
for (let i = 0; i <= 1000; ) {
  let g = original;
  if (i) {
    trials++;
    for (let j = deck.length - 1; j > 0; j--) {
      const k = Math.floor(rand() * (j + 1));
      [deck[j], deck[k]] = [deck[k], deck[j]];
    }
    g = G.create(13, [4, 4, 4, 4]);
    g.hands = [
      v.hand,
      deck.slice(0, 27),
      deck.slice(27, 54),
      deck.slice(54).concat(v.top.cards),
    ].map((h) => G.sorted(h, v.l));
    G.step(g);
    if (
      g.top.t !== v.top.t ||
      g.top.r !== v.top.r ||
      face(g.top) !== face(v.top)
    )
      continue;
  }
  assert.equal(
    G.timing(G.view(g), g.events).delta,
    G.timing(v, original.events).delta,
  );
  console.log(
    JSON.stringify({ i, trials, scores: choices.map((a) => play(g, a)) }),
  );
  i++;
}
