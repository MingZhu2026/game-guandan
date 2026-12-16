const G = require("../../engine"),
  assert = require("node:assert/strict");
for (let i = +process.argv[2]; i < 300; i += 2)
  for (const side of [0, 1]) {
    const g = G.create("gd-intact-v1-" + i, [16, 16, 16, 16]);
    const changes = [];
    for (let k = 0; g.result?.win == null; k++) {
      assert(k < 50000);
      if (g.phase === "end") {
        G.next(g);
        continue;
      }
      const d = G.timing(G.view(g), g.events, 16);
      const changed = d.reason === "intactBomb";
      const candidate = g.turn % 2 === side;
      // The only change from v0.9.1 is the final substitution. alt is the original action.
      if (changed && candidate) changes.push([g.num, g.events.length, d.a.b]);
      G.act(g, changed && !candidate ? d.alt : d.a);
    }
    console.log(
      JSON.stringify({
        i,
        side,
        win: g.result.win === side,
        deals: g.num,
        changes,
      }),
    );
  }
