const G = require("../../engine"),
  T = require("./timing.cjs");
const rival = +process.argv[2];
for (let i = 0; i < 500; i++)
  for (let side = 0; side < 2; side++) {
    const g = G.create("gd4f-match-" + i);
    let k = 0,
      opps = 0,
      more = 0,
      less = 0,
      ms = 0;
    while (g.result?.win == null) {
      if (++k > 50000) throw Error("limit");
      if (g.phase === "end") {
        G.next(g);
        continue;
      }
      if (g.turn % 2 !== side) {
        const d = rival === 2 ? G.policy(G.view(g)) : G.learned.policy(g);
        G.act(g, d.a, d);
        continue;
      }
      const v = G.view(g),
        base = G.policy(v),
        start = performance.now();
      let d;
      if (process.argv[3] === "always") {
        const a = T.candidate(v, base);
        d = a ? { a, changed: !base.a.b, delta: 0 } : base;
      } else d = T.decide(v, base, () => G.learned.visible(g.events, g.l));
      ms += performance.now() - start;
      if (d.delta !== undefined) opps++;
      if (d.changed) {
        if (d.a.b) more++;
        else less++;
      }
      G.act(g, d.a, d);
    }
    console.log(
      JSON.stringify({
        i,
        side,
        rival,
        win: g.result.win === side,
        deals: g.num,
        opps,
        more,
        less,
        ms,
      }),
    );
  }
