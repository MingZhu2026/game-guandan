const fs = require("fs"),
  G = require("../../engine"),
  T = require("./timing.cjs"),
  assert = require("assert/strict");
const data = ["even", "odd"].flatMap((k) =>
  fs
    .readFileSync(process.argv[2] + "/" + k + ".jsonl", "utf8")
    .trim()
    .split("\n")
    .map(JSON.parse),
);
const positions = [];
function follow(g, a, score) {
  const h = {
    ...g,
    hands: g.hands.slice(),
    events: g.events.slice(),
    finish: g.finish.slice(),
    history: [],
  };
  G.act(h, a);
  while (h.phase !== "end") G.step(h);
  assert.equal(
    score,
    (h.result.side === g.turn % 2 ? 1 : -1) * (5 - h.result.place),
  );
  return {
    score,
    finish: h.finish,
    actions: h.events.slice(g.events.length).map((e) => [e.seat, e.a.cards]),
  };
}
for (let i = 700; i < 710; i++) {
  const g = G.create("gd4f-data-" + i);
  for (let deal = 1; deal <= 2; deal++) {
    if (deal === 2) G.next(g);
    const rows = data.filter((r) => r.i === i && r.deal === deal);
    while (g.phase !== "end") {
      const row = rows.find((r) => r.move === g.events.length + 1);
      if (row) {
        const v = G.view(g),
          base = G.policy(v),
          candidate = T.candidate(v, base);
        assert.deepEqual(
          T.features(v, base, candidate, G.learned.visible(g.events, g.l)),
          row.x,
        );
        positions.push({
          i,
          deal,
          move: row.move,
          l: v.l,
          hand: v.hand,
          counts: v.counts,
          turn: v.turn,
          top: v.top,
          bomb: candidate.cards,
          base: !!row.x.counting,
          delta: T.value(row.x),
          play: follow(g, candidate, row.use),
          pass: follow(g, { t: "pass", cards: [] }, row.pass),
        });
      }
      G.step(g);
    }
  }
}
assert.equal(positions.length, 120);
fs.writeFileSync(
  process.argv[3],
  fs
    .readFileSync(__dirname + "/explore.html", "utf8")
    .replace("/*DATA*/", () => JSON.stringify(positions)),
);
