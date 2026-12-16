// Sample positions from unchanged v0.9.2 matches. Only the first action differs.
const B = require(process.argv[2] + "/engine"),
  G = require("../../engine");
function result(g, a) {
  const x = structuredClone({ ...g, history: [] });
  B.act(x, a);
  while (x.phase !== "end") B.step(x);
  return [
    x.finish.indexOf(g.turn) + 1,
    (x.result.side === g.turn % 2 ? 1 : -1) * (5 - x.result.place),
  ];
}
for (let i = +process.argv[3]; i < 120; i += 2) {
  const g = B.create("gd-singles-fork-" + i, [16, 16, 16, 16]);
  while (g.result?.win == null) {
    if (g.phase === "end") {
      B.next(g);
      continue;
    }
    if (
      !g.top &&
      g.phase === "play" &&
      g.hands[g.turn].length === 2 &&
      !g.finish.length
    ) {
      const v = B.view(g),
        d = G.timing(v, g.events, 16);
      if (d.reason === "saveHigh") {
        const high = B.timing(v, g.events, 16).a;
        require("node:assert/strict").deepEqual(high, d.alt);
        console.log(
          JSON.stringify({
            i,
            deal: g.num,
            turn: g.events.length,
            low: result(g, d.a),
            high: result(g, high),
          }),
        );
      }
    }
    B.step(g);
  }
}
