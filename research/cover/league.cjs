const G = require("../../engine"),
  B = require(process.argv[2] + "/engine"),
  assert = require("node:assert/strict");
function score(g, side) {
  const f = g.finish;
  return (f[0] % 2 === side ? 1 : -1) * (5 - g.result.place);
}
function branch(g, a, side) {
  const x = structuredClone({ ...g, history: [] });
  G.act(x, a);
  while (x.phase !== "end") G.act(x, B.timing(G.view(x), x.events, 16).a);
  return score(x, side);
}
for (let i = +process.argv[3]; i < 300; i += 2)
  for (const side of [0, 1]) {
    const g = G.create("gd-cover-v1-" + i, [16, 16, 16, 16]),
      changes = [];
    let checks = 0;
    for (let k = 0; g.result?.win == null; k++) {
      assert(k < 50000);
      if (g.phase === "end") {
        G.next(g);
        continue;
      }
      const v = G.view(g),
        base = B.timing(v, g.events, 16);
      let a = base.a;
      if (v.turn % 2 === side) {
        const d = G.timing(v, g.events, 16);
        checks++;
        if (d.reason === "coverExit") {
          assert.equal(base.reason, "yield");
          changes.push({
            deal: g.num,
            turn: g.events.length,
            seat: v.turn,
            n: v.top.cards.length,
            pass: branch(g, a, side),
            cover: branch(g, d.a, side),
          });
        } else assert.deepEqual(d.a, a);
        a = d.a;
      }
      G.act(g, a);
    }
    console.log(
      JSON.stringify({
        i,
        side,
        win: g.result.win === side,
        deals: g.num,
        checks,
        changes,
      }),
    );
  }
