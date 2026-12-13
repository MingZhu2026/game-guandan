const G = require("../../engine"),
  M = require("./memory.cjs"),
  assert = require("assert/strict");
for (let i = 1; i <= 200; i++) {
  const g = G.create("gd4d1-contrast-" + i);
  while (g.phase !== "end") {
    const v = G.view(g),
      played = M.seen(g.events),
      d = M.policy(v, played);
    if (v.hand.length <= 12 && d.evidence) {
      for (const [j, e] of g.events.entries()) {
        if (
          e.seat === v.turn ||
          e.a.t !== "one" ||
          v.top?.cards.includes(e.a.cards[0])
        )
          continue;
        for (const c of g.hands[e.seat]) {
          const other = M.policy(
            v,
            played.map((a) => (a === e.a.cards[0] ? c : a)),
          );
          if (JSON.stringify(other.a) === JSON.stringify(d.a)) continue;
          const x = G.create(g.seed);
          let valid = true;
          for (const [k, event] of g.events.entries()) {
            const a = k === j ? G.moves([c], v.l)[0] : event.a;
            if (
              !G.choices(G.view(x), a.cards).some(
                (z) => z.t === a.t && z.r === a.r,
              )
            ) {
              valid = false;
              break;
            }
            G.act(x, a);
          }
          if (!valid) continue;
          assert.deepEqual(G.view(x), v);
          assert.deepEqual(M.policy(G.view(x), M.seen(x.events)), other);
          console.log(
            JSON.stringify(
              {
                seed: g.seed,
                move: g.events.length + 1,
                earlier: j + 1,
                before: e.a.cards[0],
                after: c,
                alternativeTable: [d.a,other.a].map(M.threats(v,M.count(v,M.seen(x.events)))),
                v,
                d,
                other,
              },
              null,
              2,
            ),
          );
          process.exit(0);
        }
      }
    }
    G.act(g, d.a, d);
  }
}
throw Error("No legal contrast found");
