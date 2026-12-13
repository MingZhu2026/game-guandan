const G = require("../../engine");
const deck = Array.from({ length: 108 }, (_, c) => c);
const weights = { control: 0.42, threats: 0.025, bomb: 0.3, wild: 0.16 };
// Only expose physical cards that left hands through public plays.
function seen(events) {
  const played = [];
  for (const e of events)
    if (e.phase === "play") for (const c of e.a.cards) played.push(c);
  return played;
}
function count(v, played) {
  const used = new Uint8Array(108);
  for (const c of [...played, ...v.hand]) {
    if (used[c] || !Number.isInteger(c) || c < 0 || c >= 108)
      throw Error("invalid card history");
    used[c] = 1;
  }
  const pool = deck.filter((c) => !used[c]);
  if (pool.length + v.hand.length !== v.counts.reduce((x, y) => x + y))
    throw Error("incomplete history");
  const faces = new Uint8Array(54),
    ranks = new Uint8Array(17);
  for (const c of pool) {
    faces[c % 54]++;
    ranks[G.rank(c)]++;
  }
  return {
    pool,
    faces,
    ranks,
    wilds: pool.filter((c) => G.wild(c, v.l)).length,
  };
}
function threats(v, m) {
  // Pool includes partner. An impossible pooled reply is impossible for any seat.
  const max = Math.max(...v.counts.map((n, i) => (i === v.turn ? 0 : n)));
  const bombs = [],
    powers = {};
  for (const a of G.moves(m.pool, v.l)) {
    if (a.cards.length > max) continue;
    if (a.b) bombs.push(a);
    else (powers[a.t] ??= new Set()).add(a.p);
  }
  return (a) => ({
    higher: [...(powers[a.t] || [])].filter((p) => p > a.p).length,
    bombPossible: bombs.some((b) => G.beats(b, a)),
    unseenWilds: m.wilds,
    unseen: m.pool.length,
  });
}
function policy(v, played) {
  const base = G.policy(v);
  if (
    v.phase !== "play" ||
    v.top?.seat === (v.turn + 2) % 4 ||
    base.a.cards.length === v.hand.length ||
    v.hand.length > 12
  )
    return base;
  const m = count(v, played);
  const moves = G.choices(v).filter((a) => a.cards.length);
  if (!moves.length) return base;
  const info = threats(v, m);
  // Reopen wildcard choices and passes only for a provable two-play exit.
  for (const a of moves) {
    const t = info(a);
    if (t.higher || t.bombPossible) continue;
    const left = v.hand.filter((c) => !a.cards.includes(c));
    if (G.moves(left, v.l, null, true).length) {
      if (same(a, base.a)) return base;
      return {
        a,
        reason: "secureExit",
        alt: base.a,
        other: base.reason,
        evidence: t,
      };
    }
  }
  if (
    !base.a.cards.length ||
    ["setup", "feed", "block", "bombStop", "wildStop", "forced"].includes(
      base.reason,
    )
  )
    return base;
  const candidates = moves.filter(
    (a) => a.b || !a.cards.some((c) => G.wild(c, v.l)),
  );
  if (candidates.length < 2) return base;
  const remaining = G.plan(v, v.top ? G.moves(v.hand, v.l) : G.choices(v));
  function score(a) {
    const t = info(a);
    const price = remaining(a) + (a.b ? 1.8 + a.b * 0.04 : a.p * 0.036);
    const scarcity =
      a.cards.some((c) => G.wild(c, v.l)) && !m.wilds ? weights.wild : 0;
    return (
      price +
      scarcity +
      weights.threats * t.higher -
      (t.higher === 0 ? weights.control : 0) -
      (a.b && !t.bombPossible ? weights.bomb : 0)
    );
  }
  let best = base.a,
    value = score(best);
  for (const a of candidates) {
    const x = score(a);
    if (x < value - 1e-8) {
      best = a;
      value = x;
    }
  }
  if (same(best, base.a)) return base;
  return {
    a: best,
    reason: "count",
    alt: base.a,
    other: base.reason,
    evidence: info(best),
    alternative: info(base.a),
  };
}
function same(a, b) {
  return (
    a.t === b.t &&
    a.r === b.r &&
    a.extra === b.extra &&
    a.s === b.s &&
    a.cards.join() === b.cards.join()
  );
}
module.exports = { seen, count, threats, policy };
