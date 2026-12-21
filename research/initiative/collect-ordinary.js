const G = require("../../engine"),
  B = require("./ordinary"),
  I = require("../4e1/infer.cjs");
function snap(g) {
  return {
    ...g,
    history: [],
    hands: g.hands.slice(),
    events: g.events.slice(),
    finish: g.finish.slice(),
  };
}
const reward = (g, t) =>
  (g.result.side === t % 2 ? 1 : -1) * (5 - g.result.place);
for (let i = +process.argv[2]; i < 3200; i += 2) {
  const g = G.create("init-ordinary-" + i, [17, 17, 17, 17]),
    rand = I.stream(347000 + i),
    samples = [];
  let n = 0;
  while (g.phase !== "end") {
    const v = G.view(g),
      d = G.timing(v, g.events, 17),
      pair = B.option(v, d);
    if (pair) {
      const j = ++n <= 5 ? n - 1 : Math.floor(rand() * n);
      if (j < 5) samples[j] = [snap(g), d, pair];
    }
    G.act(g, d.a, d);
  }
  for (const [h, d, pair] of samples) {
    const x = B.features(G.view(h), d, pair, h.events),
      t = h.turn;
    G.act(h, pair[d.a.cards.length ? 1 : 0]);
    while (h.phase !== "end") G.step(h);
    const gain = (reward(h, t) - reward(g, t)) * (d.a.cards.length ? -1 : 1);
    console.log(JSON.stringify({ i, x, gain }));
  }
}
