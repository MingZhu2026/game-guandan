module.exports = function relay(G, v, d, depth, max, lead) {
  const { top, turn, counts, hand: h, l } = v,
    partner = (turn + 2) % 4;
  if (
    v.phase !== "play" ||
    top?.seat !== partner ||
    top.b ||
    d.a.t !== "pass" ||
    counts[partner] <= +lead ||
    d.reason === "forced"
  )
    return d;
  const plan = G.plan(v, G.moves(h, l)),
    before = plan({ cards: [] });
  if (before > +depth / 10) return d;
  const options = G.choices(v).filter(
    (a) => a.cards.length && !a.b && !a.as.length && a.p <= +max,
  );
  let value = 0,
    best;
  for (const a of options) {
    const gain = before - plan(a) - 0.012 * a.p;
    if (gain > value) {
      best = a;
      value = gain;
    }
  }
  return best ? { a: best, reason: "relayPlan" } : d;
};
