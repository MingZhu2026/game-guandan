// Search only after both other hands are empty. Reconstruct the remaining
// opponent from the deck minus our cards and the public discard pile.
const G = require("../../engine");
const deck = Array.from({ length: 108 }, (_, i) => i);
module.exports = function duel(v, d) {
  if (v.finish.length !== 2 || (v.top && v.counts[v.top.seat] === 0)) return d;
  const known = new Set([...v.played, ...v.hand]),
    opp = deck.filter((c) => !known.has(c));
  if (v.hand.length + opp.length > 21) return d;
  const l = v.l,
    cache = new Map(),
    moves = new Map();
  let budget = 1200;
  function plays(hand) {
    const key = hand.join();
    if (!moves.has(key)) {
      const a = G.moves(hand, l).sort(
        (a, b) => b.cards.length - a.cards.length || b.b - a.b || a.p - b.p,
      );
      moves.set(key, a);
    }
    return moves.get(key);
  }
  function wins(hand, other, top) {
    const key =
      hand.join() +
      ";" +
      other.join() +
      ";" +
      (top ? [top.t, top.p, top.b].join() : "");
    if (cache.has(key)) return cache.get(key);
    if (--budget < 0) throw null;
    const list = plays(hand);
    let win = false;
    for (const a of list) {
      if (
        G.beats(a, top) &&
        (a.cards.length === hand.length ||
          !wins(
            other,
            hand.filter((c) => !a.cards.includes(c)),
            a,
          ))
      ) {
        win = true;
        break;
      }
    }
    if (!win && top) win = !wins(other, hand, null);
    cache.set(key, win);
    return win;
  }
  try {
    for (const a of [d.a, ...G.choices(v)]) {
      const left = v.hand.filter((c) => !a.cards.includes(c));
      if (!left.length || !wins(opp, left, a.cards.length ? a : null))
        return a === d.a ? d : { a, reason: "duel" };
    }
  } catch (e) {
    if (e !== null) throw e;
  }
  return d;
};
