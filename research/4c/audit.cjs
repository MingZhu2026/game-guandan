const G = require("./play.cjs")(
    JSON.parse(require("fs").readFileSync(process.argv[2])).weights,
  ),
  assert = require("node:assert/strict");
let hidden = 0,
  leads = 0,
  opportunities = 0,
  missed = 0,
  example = null,
  steps = 0;
for (let i = 1; i <= 30; i++) {
  const seed = "gd4a-audit-" + i,
    g = G.create(seed);
  while (g.result?.win == null) {
    if (g.phase === "end") {
      G.next(g);
      continue;
    }
    assert(++steps < 100000);
    const v = G.view(g),
      d = G.policy(v, 2);
    if (!g.events.length && v.phase === "play") {
      // On the first lead, redistribute two unseen cards without changing the actor's view.
      const a = (v.turn + 1) % 4,
        b = (v.turn + 2) % 4;
      const swap = () => {
        [g.hands[a][0], g.hands[b][0]] = [g.hands[b][0], g.hands[a][0]];
      };
      swap();
      assert.deepEqual(G.view(g), v);
      assert.deepEqual(G.policy(G.view(g)), d);
      swap();
      hidden++;
    }
    if (
      v.phase === "play" &&
      !v.top &&
      v.hand.length <= 8 &&
      d.a.cards.length < v.hand.length
    ) {
      leads++;
      const rest = (a) => v.hand.filter((c) => !a.cards.includes(c));
      const complete = (h) => G.moves(h, v.l, null, true).length > 0;
      // Exhaust the physical subsets, including choices the generator might omit.
      let alt;
      for (let mask = 1; mask < (1 << v.hand.length) - 1; mask += 2) {
        let h = v.hand.filter((_, j) => mask & (1 << j));
        if (complete(h) && complete(rest({ cards: h }))) {
          alt = h;
          break;
        }
      }
      if (alt) {
        opportunities++;
        if (!complete(rest(d.a))) {
          if (!example)
            console.error(
              JSON.stringify({ v, control: require("../../engine").policy(v) }),
            );
          missed++;
          example ??= {
            seed,
            deal: g.num,
            move: g.events.length + 1,
            seat: v.turn,
            level: v.l,
            hand: v.hand,
            counts: v.counts,
            chosen: d.a,
            reason: d.reason,
            partition: [alt, rest({ cards: alt })],
          };
        }
      }
    }
    G.act(g, d.a, d);
  }
  const replay = G.create(seed);
  for (const r of JSON.parse(JSON.stringify(g.history))) {
    if (replay.phase === "end") G.next(replay);
    for (const e of r.events) G.act(replay, e.a, e.why);
    assert.deepEqual(replay.finish, r.finish);
    assert.deepEqual(replay.result, r.result);
  }
}
console.log(
  JSON.stringify(
    { steps, hidden, leads, opportunities, missed, example },
    null,
    2,
  ),
);
