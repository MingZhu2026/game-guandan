const G = require("../../engine");
function features(v, a) {
  const { turn: t, counts: c, l } = v;
  const rem = v.hand.filter((k) => !a.cards.includes(k)),
    r = Array(18).fill(0);
  for (const k of rem)
    r[G.rank(k) > 14 ? G.rank(k) + 1 : G.rank(k) === l ? 15 : G.rank(k)]++;
  const x = {
    next: c[(t + 1) % 4],
    ally: c[(t + 2) % 4],
    last: c[(t + 3) % 4],
    self: rem.length,
    stage: v.finish.length,
    first: v.finish.length ? (t % 2 === v.finish[0] % 2 ? 1 : -1) : 0,
    strength: a.p,
    bomb: a.b,
    size: a.cards.length,
    stock: G.inventory(rem, l),
    wild: rem.filter((k) => G.wild(k, l)).length,
  };
  for (let i = 1; i < 5; i++) {
    x["groups" + i] = r.filter((n) => n === i).length;
    x["weak" + i] = r.slice(2, 10).filter((n) => n === i).length;
  }
  for (let i = 10; i <= 17; i++) x["high" + i] = r[i];
  for (const k of ["run", "plates", "pairs", "house", "flush"]) x[k] = 0;
  for (const m of G.moves(rem, l))
    if (!m.as.length && Object.hasOwn(x, m.t)) x[m.t]++;
  return x;
}
module.exports = features;
if (require.main === module) {
  for (let i = +process.argv[2]; i < 1800; i += 2) {
    const g = G.create("value-train-" + i, [18, 18, 18, 18]),
      rows = [];
    g.l = 2 + (i % 13);
    g.levels[0] = g.l;
    g.hands = g.hands.map((h) => G.sorted(h, g.l));
    while (g.phase !== "end") {
      const v = G.view(g),
        d = G.timing(v, g.events, 18);
      if (
        d.a.cards.length &&
        v.hand.length >= 6 &&
        d.a.cards.length < v.hand.length
      )
        rows.push([g.turn, features(v, d.a)]);
      G.act(g, d.a, d);
    }
    for (const [seat, x] of rows)
      console.log(
        JSON.stringify([
          i,
          x,
          (g.result.side === seat % 2 ? 1 : -1) * (5 - g.result.place),
        ]),
      );
  }
}
