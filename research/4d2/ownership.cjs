const G = require("../../engine"),
  M = require("../4d1/memory.cjs");
const weights = { opponent: 0.8, partner: 0.55 };
// Lower bounds by visible face. The two unmarked decks are indistinguishable.
function owners(events) {
  const known = [[], [], [], []];
  for (const e of events) {
    if (e.phase !== "play" && e.to === undefined) continue;
    for (const c of e.a.cards) {
      const face = c % 54,
        from = known[e.seat],
        j = from.indexOf(face);
      if (j >= 0) from.splice(j, 1);
      if (e.phase !== "play") known[e.to].push(face);
    }
  }
  return known;
}
function policy(v, played, known) {
  const d = M.policy(v, played);
  if (
    v.phase !== "play" ||
    v.top ||
    v.hand.length > 12 ||
    d.a.cards.length === v.hand.length ||
    ["secureExit", "setup", "feed", "forced"].includes(d.reason) ||
    d.a.b
  )
    return d;
  const partner = (v.turn + 2) % 4;
  const facts = [];
  for (let seat = 0; seat < 4; seat++) {
    if (seat === v.turn) continue;
    for (const face of known[seat]) {
      const p = G.moves([face], v.l)[0].p;
      facts.push({ seat, face, p });
    }
  }
  if (!facts.length) return d;
  // A known higher single matters more when its owner is close to finishing.
  function adjust(a) {
    if (a.t !== "one") return 0;
    let value = 0;
    for (const { seat, p } of facts) {
      if (p <= a.p) continue;
      value +=
        (seat === partner ? -weights.partner : weights.opponent) /
        Math.sqrt(v.counts[seat]);
    }
    return value;
  }
  const leads = G.choices(v);
  const choices = leads.filter(
    (a) => !a.b && !a.cards.some((c) => G.wild(c, v.l)),
  );
  if (!choices.some((a) => adjust(a) < adjust(d.a))) return d;
  const remaining = G.plan(v, leads),
    info = M.threats(v, M.count(v, played));
  // Reuse 4D.1's ordinary valuation before considering ownership.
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
    const difference =
      Math.max(0, price(a) - original) + adjust(a) - adjust(d.a);
    if (difference < delta - 1e-8) {
      delta = difference;
      best = a;
    }
  }
  if (best === d.a) return d;
  return {
    a: best,
    reason: "ownership",
    alt: d.a,
    other: d.reason,
    facts,
    delta,
  };
}
module.exports = { owners, policy };
