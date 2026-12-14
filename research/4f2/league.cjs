const G = require("../../engine"),
  assert = require("node:assert/strict");
const cut = [-Infinity, 0, 0.15, 0.27, 0.45, Infinity];
function game(i, a, b) {
  const g = G.create("gd4f2-" + i);
  const stats = [a, b].map((id) => ({
    id,
    eligible: 0,
    use: 0,
    hands: 0,
    held: 0,
    teams: 0,
    armed: 0,
    split: 0,
  }));
  let late = 0,
    checked = false;
  for (let k = 0; g.result?.win == null; k++) {
    assert(k < 50000);
    if (g.phase === "end") {
      G.next(g);
      checked = false;
      continue;
    }
    const v = G.view(g);
    if (!checked && v.phase === "play" && v.played.length >= 90) {
      checked = true;
      late++;
      for (let side = 0; side < 2; side++) {
        const s = stats[side],
          live = [side, side + 2].filter((j) => v.counts[j]);
        const n = live.filter((j) =>
          G.moves(g.hands[j], g.l).some((m) => m.b),
        ).length;
        s.hands += live.length;
        s.held += n;
        s.teams += Number(live.length > 0);
        s.armed += Number(n > 0);
      }
    }
    const s = stats[g.turn % 2],
      d = G.timing(v, g.events);
    let move = d.a;
    if (d.delta !== undefined) {
      s.eligible++;
      const use = s.id === 1 ? !!d.a.b : d.delta > cut[s.id];
      move = use === !!d.a.b ? d.a : d.alt;
      assert.equal(!!move.b, use);
      if (use) {
        s.use++;
        if (
          move.t === "bomb" &&
          v.hand.some((c) => !move.cards.includes(c) && G.rank(c) === move.r)
        )
          s.split++;
      }
    }
    G.act(g, move);
  }
  console.log(
    JSON.stringify({
      i,
      a,
      b,
      winner: stats[g.result.win].id,
      deals: g.num,
      late,
      stats,
    }),
  );
}
for (let i = +process.argv[2]; i < 100; i += 2)
  for (let a = 0; a < cut.length; a++)
    for (let b = a + 1; b < cut.length; b++) {
      game(i, a, b);
      game(i, b, a);
    }
