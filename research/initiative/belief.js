// Rank possible hands by how well the reference policy predicts public moves.
const G = require("../../engine");
module.exports = function fit(v, events, hands) {
  const history = events.slice(),
    played = v.played.slice(),
    counts = v.counts.slice(),
    finish = v.finish.slice();
  const cards = hands.slice(),
    seen = [0, 0, 0, 0];
  let score = 0;
  for (let i = events.length - 1; i >= Math.max(0, events.length - 14); i--) {
    const { seat, phase, top, a } = history.pop();
    if (phase !== "play") break;
    if (a.cards.length) {
      if (!counts[seat]) finish.pop();
      counts[seat] += a.cards.length;
      played.length -= a.cards.length;
      cards[seat] = G.sorted([...cards[seat], ...a.cards], v.l);
    }
    if (
      seat === v.turn ||
      seen[seat] >= 2 ||
      (top?.seat === (seat + 2) % 4 && !a.cards.length)
    )
      continue;
    const before = {
      ...v,
      played,
      counts,
      finish,
      hand: cards[seat],
      turn: seat,
      top,
    };
    if (G.choices(before).length < 2) {
      if (!a.cards.length && top) score += 1;
      continue;
    }
    seen[seat]++;
    const guess = G.timing(before, history, 17).a;
    if (a.t === guess.t && a.r === guess.r && a.b === guess.b) score += 2;
    else if (!a.cards.length || !guess.cards.length) score -= 2;
    else if (a.t !== guess.t) score -= 1;
  }
  return score;
};
