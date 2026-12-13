// node partner_bench.js /absolute/path/to/previous-engine.cjs
const G = require("./engine"),
  old = require(process.argv[2]),
  assert = require("node:assert/strict");
for (const d of [0, 1, 2]) {
  const stats = {
    d,
    eligible: 0,
    before: 0,
    after: 0,
    finish: 0,
    wins: [0, 0],
    deals: 0,
  };
  for (let j = 0; j < 100; j++)
    for (let side = 0; side < 2; side++) {
      const g = G.create("gd-partner-04-" + d + "-" + j);
      for (let k = 0; g.result?.win == null; k++) {
        if (k > 50000) throw Error("limit");
        if (g.phase === "end") {
          G.next(g);
          continue;
        }
        const v = G.view(g),
          updated = g.turn % 2 === side;
        let pick;
        if (
          v.phase === "play" &&
          v.top?.seat === (g.turn + 2) % 4 &&
          G.choices(v).length > 1
        ) {
          const a = old.policy(v, d),
            b = G.policy(v, d);
          stats.eligible++;
          if (a.a.cards.length) stats.before++;
          if (b.a.cards.length) {
            stats.after++;
            assert.equal(b.a.cards.length, v.hand.length);
            stats.finish++;
          }
          pick = updated ? b : a;
        } else pick = (updated ? G : old).policy(v, d);
        G.act(g, pick.a, pick);
      }
      stats.deals += g.num;
      if (g.result.win === side) stats.wins[side]++;
    }
  console.log(stats);
}
