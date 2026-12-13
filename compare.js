const G = require("./engine"),
  old = require(process.argv[4]);
for (let j = 0; j < +process.argv[2]; j++)
  for (let side of [0, 1]) {
    let g = G.create(process.argv[3] + "-" + j),
      stats = [
        [0, 0, 0],
        [0, 0, 0],
      ];
    for (let k = 0; g.result?.win == null; k++) {
      if (k > 50000) throw Error("limit");
      if (g.phase === "end") {
        G.next(g);
        continue;
      }
      let v = G.view(g),
        i = Number(g.turn % 2 === side),
        d = (i ? G : old).policy(v, 2),
        a = d.a;
      if (v.phase === "play" && a.cards.some((c) => G.wild(c, v.l)))
        stats[i][a.b ? 0 : a.cards.length === v.hand.length ? 1 : 2]++;
      G.act(g, a, d);
    }
    console.log(
      JSON.stringify({ j, side, winner: g.result.win, deals: g.num, stats }),
    );
  }
