const G = require("../../engine"),
  M = require("../4d1/memory.cjs");
const weights = { opponent: 0.36, partner: 0.24 };
// Only use public actions. A partner yield says nothing about willingness to contest.
function history(events) {
  const bySeat = Array.from({ length: 4 }, () => []);
  for (const { phase, seat, top, a } of events) {
    if (phase !== "play" || !top || seat % 2 === top.seat % 2 || top.b)
      continue;
    if (a.t === "pass" || a.t === top.t)
      bySeat[seat].push({ shape: top.t, power: top.p, passed: a.t === "pass" });
  }
  return bySeat;
}
// Pass against an equal or lower rank is weak evidence. A successful
// response at this threshold or higher counts in the opposite direction.
function reluctance(events, a) {
  let passes = 0,
    replies = 0;
  for (const e of events) {
    if (e.shape !== a.t) continue;
    if (e.passed && e.power <= a.p) passes++;
    if (!e.passed && e.power >= a.p) replies++;
  }
  return (passes - replies) / (1 + passes + replies);
}
function policy(v, played, h) {
  const d = M.policy(v, played);
  if (
    v.phase !== "play" ||
    v.top ||
    v.hand.length > 12 ||
    d.a.cards.length === v.hand.length ||
    d.a.b ||
    ["secureExit", "setup", "feed", "forced"].includes(d.reason)
  )
    return d;
  const leads = G.choices(v);
  const choices = leads.filter(
    (a) => !a.b && !a.cards.some((c) => G.wild(c, v.l)),
  );
  if (choices.length < 2) return d;
  function signal(a) {
    const evidence = v.counts.map((n, i) =>
      n >= a.cards.length && i !== v.turn ? reluctance(h[i], a) : 0,
    );
    const at = (k) => evidence[(v.turn + k) % 4];
    return {
      evidence,
      cost: weights.partner * at(2) - weights.opponent * (at(1) + at(3)),
    };
  }
  const before = signal(d.a);
  if (!choices.some((a) => signal(a).cost < before.cost)) return d;
  const remaining = G.plan(v, leads),
    info = M.threats(v, M.count(v, played));
  function price(a) {
    const t = info(a);
    return (
      remaining(a) +
      a.p * 0.036 +
      0.025 * t.higher -
      (t.higher === 0 ? 0.42 : 0)
    );
  }
  const original = price(d.a);
  let best = d.a,
    delta = 0;
  for (const a of choices) {
    const diff =
      Math.max(0, price(a) - original) + signal(a).cost - before.cost;
    if (diff < delta - 1e-8) {
      best = a;
      delta = diff;
    }
  }
  if (best === d.a) return d;
  return {
    a: best,
    reason: "behavior",
    alt: d.a,
    other: d.reason,
    before,
    after: signal(best),
    delta,
  };
}
module.exports = { history, reluctance, policy };
