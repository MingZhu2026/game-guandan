// Exploratory follow-up. The metric ignores who will obtain the lead.
const G = require("../../engine");
let leads = 0,
  extra = 0,
  gap = 0,
  example,
  bySize = {};
for (let i = 1; i <= 30; i++) {
  const seed = "gd4a-audit-" + i,
    g = G.create(seed);
  while (g.result?.win == null) {
    if (g.phase === "end") {
      G.next(g);
      continue;
    }
    const v = G.view(g),
      d = G.policy(v),
      h = v.hand;
    if (v.phase === "play" && !v.top && h.length <= 9) {
      const groups = h.map(() => []),
        full = (1 << h.length) - 1,
        dp = [[]];
      const cards = (m) => h.filter((_, j) => m & (1 << j));
      for (let m = 1; m <= full; m++) {
        const k = 31 - Math.clz32(m & -m);
        if (G.moves(cards(m), v.l, null, true).length) groups[k].push(m);
        for (let s of groups[k])
          if ((s & m) === s && (!dp[m] || dp[m].length > 1 + dp[m ^ s].length))
            dp[m] = [s, ...dp[m ^ s]];
      }
      const left = h.reduce(
        (m, c, j) => (d.a.cards.includes(c) ? m : m | (1 << j)),
        0,
      );
      const diff = 1 + dp[left].length - dp[full].length;
      leads++;
      bySize[h.length] ??= [0, 0];
      bySize[h.length][0]++;
      if (diff > 0) {
        extra++;
        gap += diff;
        bySize[h.length][1]++;
        if (!example || diff > example.diff)
          example = {
            seed,
            deal: g.num,
            move: g.events.length + 1,
            seat: v.turn,
            level: v.l,
            hand: h,
            counts: v.counts,
            chosen: d.a,
            reason: d.reason,
            partition: dp[full].map(cards),
            remainder: dp[left].map(cards),
            diff,
          };
      }
    }
    G.act(g, d.a, d);
  }
}
console.log(JSON.stringify({ leads, extra, gap, bySize, example }, null, 2));
