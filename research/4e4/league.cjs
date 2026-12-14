const G = require("../../engine");
for (let i = +process.argv[2]; i < 500; i += 2)
  for (const side of [0, 1]) {
    const g = G.create(
      "gd4e4-" + i,
      [0, 1, 2, 3].map((s) => (s % 2 === side ? 3 : 2)),
    );
    const calls = [],
      changes = {},
      scores = Array.from({ length: 3 }, () => [0, 0, 0, 0]);
    function record(j, p, y) {
      const a = scores[j];
      a[0]++;
      a[1] += p;
      a[2] += +y;
      a[3] += (p - y) ** 2;
    }
    for (let k = 0; g.result?.win == null; k++) {
      if (k > 50000) throw Error("limit");
      if (g.phase === "end") {
        G.next(g);
        continue;
      }
      const start = performance.now();
      G.step(g);
      const e = g.events.at(-1);
      if (e.seat % 2 !== side) continue;
      calls.push(performance.now() - start);
      const { reason, forecast } = e.why;
      if (!forecast) continue;
      changes[reason] = (changes[reason] || 0) + 1;
      let clear = true;
      for (const r of forecast.risks) {
        const hand = g.hands[r.seat],
          a = G.moves(hand, g.l);
        record(
          0,
          r.bomb,
          a.some((m) => m.b),
        );
        record(
          1,
          r.finish,
          a.some((m) => m.cards.length === hand.length),
        );
        if (
          a.some((m) => m.b || (m.t === "pair" && m.p > (g.l === 13 ? 15 : 13)))
        )
          clear = false;
      }
      record(2, forecast.clear, clear);
    }
    calls.sort((a, b) => a - b);
    console.log(
      JSON.stringify({
        i,
        side,
        win: g.result.win === side,
        deals: g.num,
        changes,
        scores,
        p95: calls[Math.floor(calls.length * 0.95)],
      }),
    );
  }
