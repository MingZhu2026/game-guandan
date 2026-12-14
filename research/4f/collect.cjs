const G = require("../../engine"),
  T = require("./timing.cjs"),
  I = require("../4e1/infer.cjs");
const assert = require("node:assert/strict");
function snapshot(g) {
  return {
    ...g,
    history: [],
    hands: g.hands.slice(),
    events: g.events.slice(),
    finish: g.finish.slice(),
  };
}
function reward(g, a) {
  const h = snapshot(g);
  G.act(h, a);
  while (h.phase !== "end") G.step(h);
  return (h.result.side === g.turn % 2 ? 1 : -1) * (5 - h.result.place);
}
for (let i = +process.argv[2]; i < 1000; i += 2) {
  const g = G.create("gd4f-data-" + i),
    rand = I.stream(i + 241000);
  for (let deal = 1; deal <= 2; deal++) {
    if (deal === 2) G.next(g);
    const pool = [];
    let eligible = 0;
    while (g.phase !== "end") {
      const v = G.view(g),
        base = G.policy(v),
        bomb = T.candidate(v, base);
      if (bomb) {
        const j =
          ++eligible <= 6 ? eligible - 1 : Math.floor(rand() * eligible);
        if (j < 6) pool[j] = { state: snapshot(g), base, bomb };
      }
      G.act(g, base.a, base);
    }
    for (const { state, base, bomb } of pool) {
      const x = T.features(
        G.view(state),
        base,
        bomb,
        G.learned.visible(state.events, state.l),
      );
      const pass = reward(state, { t: "pass", cards: [] }),
        use = reward(state, bomb);
      assert.equal(
        x.counting ? use : pass,
        (g.result.side === state.turn % 2 ? 1 : -1) * (5 - g.result.place),
      );
      console.log(
        JSON.stringify({
          i,
          deal,
          eligible,
          move: state.events.length + 1,
          x,
          pass,
          use,
        }),
      );
    }
  }
}
