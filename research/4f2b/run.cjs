const G = require("../../engine"),
  inventory = require("./inventory.cjs"),
  fs = require("fs"),
  assert = require("node:assert/strict");
const grid = [15, 30, 45].flatMap((e) =>
  [0, 10, -10, 20].map((k) => e + "/" + k),
);
const { choose } = require("./dynamic.js")(G, inventory);
function game(seed, a, b) {
  const g = G.create(seed),
    stats = [a, b].map((id) => ({ id, armed: 0, played: 0, by: {} }));
  let late = false,
    seen = false,
    checks = 0;
  for (let k = 0; g.result?.win == null; k++) {
    assert(k < 50000);
    if (g.phase === "end") {
      G.next(g);
      late = seen = false;
      continue;
    }
    const v = G.view(g);
    if (!late && v.phase === "play" && v.played.length >= 90) {
      late = true;
      checks++;
      for (let j = 0; j < 2; j++)
        if ([j, j + 2].some((s) => inventory(g.hands[s], v.l)))
          stats[j].armed++;
    }
    const s = stats[v.turn % 2],
      d = G.timing(v, g.events);
    let m = d.a;
    if (d.delta !== undefined) {
      const r = choose(v, d, s.id);
      m = r.move;
      const add = (key) => {
        const pair = (s.by[key] ??= [0, 0]);
        pair[0]++;
        pair[1] += +r.use;
      };
      add("all");
      add(r.stage);
      add("n" + Math.min(r.n, 4));
      if (!r.threat && !r.exit) add("free" + r.stage + Math.min(r.n, 4));
      if (r.threat) add("threat");
      if (r.exit) add("exit");
      const leader = g.hands[v.top.seat];
      if (leader.length && G.moves(leader, v.l, null, true).length)
        add("actual");
    }
    if (m.b) s.played++;
    G.act(g, m);
  }
  return {
    seed,
    a,
    b,
    winner: stats[g.result.win].id,
    deals: g.num,
    checks,
    stats,
  };
}
module.exports = { choose, game, grid };
if (require.main === module) {
  const [phase, part, dir] = process.argv.slice(2);
  let pairs = grid.map((id) => [id, "4F"]);
  if (phase === "test") {
    const { zero, nonzero, matched } = JSON.parse(
      fs.readFileSync(dir + "/selection.json"),
    );
    const ids = ["4F", zero, nonzero, "last"];
    pairs = ids.flatMap((id, i) =>
      ids.slice(i + 1).map((other) => [id, other]),
    );
    if (zero !== matched) pairs.push([nonzero, matched]);
  }
  for (let i = +part; i < (phase === "test" ? 150 : 24); i += 2)
    for (const [a, b] of pairs)
      for (const ids of [
        [a, b],
        [b, a],
      ])
        console.log(JSON.stringify(game("gd4f2b-" + phase + "-" + i, ...ids)));
}
