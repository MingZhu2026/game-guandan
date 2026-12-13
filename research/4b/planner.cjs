const G = require("../../engine");
const baseline = G.policy;

// Cost of shedding the hand assuming repeated access to the lead.
// Strong groups can often recover control, so charge less for them.
function cost(a) {
  if (a.b) return -0.45;
  if (a.p >= 15) return 0.18;
  if (a.p >= 13) return 0.65;
  return 1;
}

function plan(v, leads) {
  const bits = new Int32Array(108);
  v.hand.forEach((c, i) => (bits[c] = 1 << i));
  const mask = (a) => a.cards.reduce((m, c) => m | bits[c], 0);
  const groups = v.hand.map(() => []);
  const full = (1 << v.hand.length) - 1;
  for (const a of leads) {
    const m = mask(a);
    groups[31 - Math.clz32(m & -m)].push({ m, value: cost(a) });
  }
  // Every partition has exactly one group holding its first remaining card.
  // Bound search on dense hands. Singles provide a feasible fallback.
  const memo = new Map([[0, 0]]);
  function solve(m) {
    const cached = memo.get(m);
    if (cached !== undefined) return cached;
    let best = Infinity;
    for (const g of groups[31 - Math.clz32(m & -m)]) {
      if ((m & g.m) !== g.m) continue;
      best = Math.min(best, g.value + solve(m ^ g.m));
      if (memo.size >= 2500) break;
    }
    memo.set(m, best);
    return best;
  }
  return (a) => solve(full ^ mask(a));
}

function policy(v, d = 2) {
  const base = baseline(v, d);
  if (
    d !== 2 ||
    v.phase !== "play" ||
    !base.a.cards.length ||
    base.a.cards.length === v.hand.length ||
    [
      "finishPartner",
      "setup",
      "block",
      "wildStop",
      "feed",
      "bombStop",
      "forced",
    ].includes(base.reason)
  )
    return base;
  const moves = G.choices(v).filter(
    (a) => a.cards.length && (a.b || !a.cards.some((c) => G.wild(c, v.l))),
  );
  if (moves.length < 2) return base;
  const remaining = plan(v, v.top ? G.moves(v.hand, v.l) : G.choices(v));
  function score(a) {
    return remaining(a) + (a.b ? 1.8 + a.b * 0.04 : a.p * 0.036);
  }
  let best = base.a,
    value = score(best);
  for (const a of moves) {
    const x = score(a);
    if (x < value - 1e-8) {
      value = x;
      best = a;
    }
  }
  if (best === base.a) return base;
  return {
    a: best,
    reason: "plan",
    alt: base.a,
    other: base.reason,
    remaining: remaining(best),
    alternative: remaining(base.a),
  };
}
module.exports = { policy };
