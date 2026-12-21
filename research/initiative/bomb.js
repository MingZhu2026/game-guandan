const G = require("../../engine"),
  T = require("../4f/timing.cjs");
function option(v, d) {
  if (
    v.phase !== "play" ||
    !v.top ||
    v.top.seat % 2 === v.turn % 2 ||
    d.a.cards.length === v.hand.length
  )
    return;
  const bomb = d.a.b
    ? d.a
    : d.alt?.b
      ? d.alt
      : G.choices(v)
          .filter((a) => a.b)
          .sort((a, b) => a.b - b.b || a.p - b.p)[0];
  if (!bomb) return;
  if (d.a.b && d.delta != null) return [bomb, { t: "pass", cards: [] }];
  if (d.a.b)
    return [
      bomb,
      G.choices(v).find((a) => !a.b && a.cards.length) || {
        t: "pass",
        cards: [],
      },
    ];
  return [bomb, d.a];
}
function features(v, d, pair, events) {
  const [b, a] = pair,
    x = T.features(v, d, b, G.learned.visible(events, v.l));
  const remain = (m) => v.hand.filter((c) => !m.cards.includes(c));
  const next = (v.turn + 1) % 4;
  return {
    ...x,
    regular: +!!a.cards.length,
    strength: a.p || 0,
    spent: a.cards.length,
    leadSuit: +!!v.top.as?.length,
    leftBomb: G.inventory(remain(b), v.l),
    leftAlt: G.inventory(remain(a), v.l),
    stock: G.inventory(v.hand, v.l),
    split: v.hand.filter((c) => G.rank(c) === b.r && !b.cards.includes(c))
      .length,
    altExit: +!!G.moves(remain(a), v.l, null, true).length,
    delta: d.delta ?? -1,
    next: v.counts[next],
    nextCanExit: +(v.counts[next] === a.cards.length),
    partnerExit: +(x.partner === a.cards.length),
    gap: x.owner - x.self,
    closest: Math.min(x.owner || 30, x.other || 30),
    partnerGap: x.partner - x.self,
  };
}
module.exports = { option, features };
