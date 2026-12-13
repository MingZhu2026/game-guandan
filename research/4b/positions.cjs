// Replay the exact 4A diagnostic positions, comparing both policies on each.
const G = require("../../engine");
const P = require("./planner.cjs");
const assert = require("node:assert/strict");
const original = G.policy;
const stats = {
  leads: 0,
  fixed: 0,
  introduced: 0,
  both: 0,
  gapBefore: 0,
  gapAfter: 0,
};
function gap(v, actions) {
  const h = v.hand,
    full = (1 << h.length) - 1;
  const groups = h.map(() => []);
  const dp = [0];
  for (let m = 1; m <= full; m++) {
    const k = 31 - Math.clz32(m & -m);
    if (
      G.moves(
        h.filter((_, i) => m & (1 << i)),
        v.l,
        null,
        true,
      ).length
    )
      groups[k].push(m);
    dp[m] = Infinity;
    for (const s of groups[k])
      if ((s & m) === s) dp[m] = Math.min(dp[m], 1 + dp[m ^ s]);
  }
  return actions.map(
    (a) =>
      1 +
      dp[h.reduce((m, c, i) => (a.cards.includes(c) ? m : m | (1 << i)), 0)] -
      dp[full],
  );
}
function playOut(g, a) {
  const x = structuredClone(g);
  G.act(x, a);
  while (x.phase !== "end") G.act(x, original(G.view(x)).a);
  return { lead: a.cards, finish: x.finish, result: x.result };
}
for (let i = 1; i <= 30; i++) {
  const g = G.create("gd4a-audit-" + i, [2, 2, 2, 2]);
  while (g.result?.win == null) {
    if (g.phase === "end") {
      G.next(g);
      continue;
    }
    const v = G.view(g),
      a = original(v).a;
    if (v.phase === "play" && !v.top && v.hand.length <= 9) {
      const b = P.policy(v).a;
      const [x, y] = gap(v, [a, b]);
      stats.leads++;
      stats.gapBefore += x;
      stats.gapAfter += y;
      if (x && y) stats.both++;
      else if (x) stats.fixed++;
      else if (y) stats.introduced++;
      if (i === 13 && g.num === 28 && g.events.length === 14) {
        stats.example = { x, y, before: playOut(g, a), after: playOut(g, b) };
        assert.equal(b.r, 9);
      }
    }
    G.act(g, a);
  }
}
assert.equal(stats.leads, 2409);
assert.equal(stats.gapBefore, 31);
assert(stats.example);
console.log(JSON.stringify(stats, null, 2));
