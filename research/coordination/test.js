const assert = require("node:assert/strict");
const G = require("../../engine");
const copies = require("./copies");
function planner(hand, l = 2) {
  const moves = G.moves(hand, l);
  return [moves, copies({ hand, l }, moves, () => 1, G.rank, G.wild, "safe")];
}
const [moves, value] = planner([1, 15, 3, 16, 29, 4, 5]);
const run = moves.find((a) => a.t === "run");
const pair = moves.find((a) => a.t === "pair");
assert(run.cards.some((c) => pair.cards.includes(c)));
assert.equal(value(run), 1);
assert.equal(value(pair), 1);
assert.equal(value(run), 1);
assert.equal(planner([1, 2, 3, 4, 5])[1], null);
const [wildMoves, wildValue] = planner([1, 15, 39, 4, 5, 0]);
assert.equal(
  wildValue(wildMoves.find((a) => a.cards.length === 1 && a.cards[0] === 0)),
  1,
);
assert.equal(
  wildValue(wildMoves.find((a) => a.cards.length === 1 && a.cards[0] === 39)),
  5,
);
console.log("Overlap, flush fallback and wild identity passed");
