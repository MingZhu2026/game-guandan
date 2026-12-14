const G = require("../../engine"),
  I = require("./infer.cjs"),
  assert = require("assert/strict");
function truth(h, l) {
  const a = G.moves(h, l),
    p = l === 13 ? 15 : 13;
  return [
    +h.some((c) => G.rank(c) === 16),
    +h.some((c) => G.wild(c, l)),
    +a.some((x) => x.t === "one" && x.p > p),
    +a.some((x) => x.t === "pair" && x.p > p),
    +a.some((x) => x.b),
    +a.some((x) => x.cards.length === h.length),
  ];
}
function measure(g, i, stage) {
  const v = G.view(g),
    seats = [0, 1, 2, 3].filter((s) => s !== v.turn && v.counts[s]);
  const t = performance.now(),
    pool = I.unseen(v),
    exact = seats.map((s) => I.exact(pool, v.counts[s], v.l)),
    ms = performance.now() - t;
  const samples = I.sample(v, 100 * i + 10 * g.num + stage);
  const extra = seats.map((s, j) => {
    const x = I.enumerate(pool, v.counts[s], v.l);
    if (x)
      x.slice(0, 4).forEach((p, k) =>
        assert(Math.abs(p - exact[j][k]) < 1e-10),
      );
    return x?.slice(4) || null;
  });
  const actual = seats.map((s) => truth(g.hands[s], v.l));
  const joint = +seats.every(
    (s, j) => s % 2 === v.turn % 2 || !(actual[j][3] || actual[j][4]),
  );
  return {
    i,
    deal: g.num,
    stage,
    move: g.events.length + 1,
    turn: v.turn,
    l: v.l,
    seats,
    sizes: seats.map((s) => v.counts[s]),
    exact,
    ms,
    extra,
    samples,
    actual,
    joint,
  };
}
if (require.main === module)
  for (let i = 0; i <= 300; i++) {
    const g = G.create("gd4e1-v1-" + i, [2, 2, 2, 2]);
    for (let deal = 1; deal <= 2; deal++) {
      if (deal === 2) G.next(g);
      let stage = 0;
      while (g.phase !== "end") {
        if (
          g.phase === "play" &&
          g.hands.flat().length <= [108, 48, 18][stage]
        ) {
          const row = measure(g, i, stage++);
          if (i) console.log(JSON.stringify(row));
        }
        G.step(g);
      }
    }
  }
module.exports = truth;
