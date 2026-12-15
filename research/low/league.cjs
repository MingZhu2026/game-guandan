const G = require("../../engine"),
  L = require("./strategy")(G),
  assert = require("node:assert/strict");
for (let i = +process.argv[2]; i < 300; i += 2)
  for (const mode of [1, 2, 3])
    for (const side of [0, 1]) {
      const g = G.create("gd-low-v1-" + i, [11, 11, 11, 11]);
      const stats = [0, 1].map(() => ({
        leads: 0,
        singles: 0,
        runs: 0,
        cross: 0,
        low: 0,
        multi: 0,
        lastLow: 0,
        runChanges: 0,
        singleChanges: 0,
      }));
      for (let k = 0; g.result?.win == null; k++) {
        assert(k < 50000);
        if (g.phase === "end") {
          G.next(g);
          continue;
        }
        const v = G.view(g),
          j = +(v.turn % 2 === side),
          s = stats[j],
          base = G.timing(v, g.events, 11);
        const d = L.choose(v, base, j ? mode : 0);
        if (v.phase === "play" && !v.top) {
          s.leads++;
          if (d.reason === "lowRun") s.runChanges++;
          if (d.reason === "lowSingle") s.singleChanges++;
          const n = L.low(v.hand, v.l).filter((c) =>
            d.a.cards.includes(c),
          ).length;
          if (d.a.t === "one" && n) s.singles++;
          if (d.a.t === "run" && n >= 2) s.runs++;
        }
        const n = v.hand.length;
        G.act(g, d.a);
        const h = g.hands[v.turn];
        if (v.phase === "play" && n > 6 && h.length <= 6) {
          const count = L.low(h, v.l).length;
          s.cross++;
          s.low += count;
          s.multi += +(count >= 2);
        }
        if (
          v.phase === "play" &&
          n > 1 &&
          h.length === 1 &&
          L.low(h, v.l).length
        )
          s.lastLow++;
      }
      console.log(
        JSON.stringify({
          i,
          mode,
          side,
          win: g.result.win === side,
          deals: g.num,
          stats,
        }),
      );
    }
