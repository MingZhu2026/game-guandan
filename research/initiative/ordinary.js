const G = require("../../engine");
function option(v, d) {
  if (
    v.phase !== "play" ||
    !v.top ||
    v.top.seat % 2 === v.turn % 2 ||
    d.a.cards.length === v.hand.length ||
    d.a.b
  )
    return;
  const a = d.a.cards.length
    ? d.a
    : G.choices(v)
        .filter((a) => a.cards.length && !a.b)
        .sort((x, y) => x.p - y.p)[0];
  if (a) return [a, { t: "pass", cards: [] }];
}
function features(v, d, [a]) {
  const { turn: t, counts: n, hand: h, l, top } = v,
    left = h.filter((c) => !a.cards.includes(c));
  const rank = (c) =>
    G.rank(c) === l ? 15 : G.rank(c) > 14 ? G.rank(c) + 1 : G.rank(c);
  const dup = (c) => h.filter((k) => G.rank(k) === G.rank(c)).length;
  const pool = new Set([...h, ...v.played]);
  const owner = n[top.seat],
    friend = n[(t + 2) % 4],
    next = n[(t + 1) % 4];
  const higher = (h) => h.filter((c) => rank(c) > a.p).length;
  const freq = Array(18).fill(0);
  left.forEach((c) => freq[rank(c)]++);
  return {
    regular: +(a.t === "one"),
    counting: +(d.a.t !== "pass"),
    power: a.p,
    top: top.p,
    size: a.cards.length,
    distance: (top.seat + 4 - t) % 4,
    finished: v.finish.length,
    first: v.finish.length ? (v.finish[0] % 2 === t % 2 ? 1 : -1) : 0,
    self: h.length,
    owner,
    friend,
    next,
    other: n[(top.seat + 2) % 4],
    diff: a.p - top.p,
    ownHigher: higher(left),
    outside: higher(
      Array.from({ length: 108 }, (_, i) => i).filter((c) => !pool.has(c)),
    ),
    wild: a.cards.filter((c) => G.wild(c, l)).length,
    stock: G.inventory(h, l),
    remain: G.inventory(left, l),
    max: Math.max(...a.cards.map(dup)),
    strong: left.filter((c) => rank(c) >= 14).length,
    low: left.filter((c) => rank(c) < 9).length,
    singles: freq.filter((i) => i === 1).length,
    pairs: freq.filter((i) => i === 2).length,
    whole: +(left.length <= 10 && !!G.moves(left, l, null, true).length),
    played: v.played.length,
  };
}
module.exports = { option, features };
