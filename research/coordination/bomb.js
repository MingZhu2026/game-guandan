module.exports = function chooseBomb(G, v, d, weight, price, size) {
  if (
    !d.a.b ||
    !v.top ||
    v.phase !== "play" ||
    d.a.cards.length === v.hand.length
  )
    return d;
  const list = G.choices(v).filter((a) => a.b);
  if (list.length < 2) return d;
  const remaining = G.plan(v, G.moves(v.hand, v.l));
  const score = (a) =>
    (remaining(a) * weight) / 100 + (a.p * price) / 100 + (a.b * size) / 100;
  let a = d.a,
    best = score(a);
  for (const move of list) {
    if (
      move.t === "bomb" &&
      v.hand.some(
        (c) =>
          !move.cards.includes(c) && !G.wild(c, v.l) && G.rank(c) === move.r,
      )
    )
      continue;
    const val = score(move);
    if (val < best - 1e-8) {
      best = val;
      a = move;
    }
  }
  return a === d.a ? d : { a, alt: d.a, reason: "bombPlan" };
};
