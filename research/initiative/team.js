const G = require("../../engine"),
  O = require("./ordinary");
function option(v, d) {
  const { hand: h, turn: t, top, l, counts: n } = v;
  if (
    !top ||
    top.b ||
    top.seat !== (t + 2) % 4 ||
    n[top.seat] < 2 ||
    d.a.t !== "pass" ||
    d.reason === "forced"
  )
    return;
  const freq = Array(17).fill(0);
  for (const c of h) freq[G.rank(c)]++;
  const candidates = G.choices(v).filter(
    (a) =>
      a.cards.length &&
      !a.b &&
      !a.as.length &&
      a.p <= 15 &&
      !a.cards.some((c) => G.wild(c, l)),
  );
  const damage = (a) =>
    a.p +
    5 *
      a.cards.filter(
        (c) =>
          freq[G.rank(c)] >
          a.cards.filter((k) => G.rank(k) === G.rank(c)).length,
      ).length;
  const a = candidates.sort((a, b) => damage(a) - damage(b))[0];
  if (
    a &&
    G.inventory(
      h.filter((c) => !a.cards.includes(c)),
      l,
    ) === G.inventory(h, l)
  )
    return [a, d.a];
}
function features(v, d, pair) {
  const x = O.features(v, d, pair);
  const prev = v.counts[(v.turn + 3) % 4];
  return {
    ...x,
    prev,
    close: Math.min(prev || 30, x.next || 30),
    topStrong: +(v.top.p >= 13),
    ally: x.self - x.owner,
  };
}
module.exports = { option, features };
