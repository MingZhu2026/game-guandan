const G = require("../../engine"),
  inventory = require("./inventory.cjs");
for (let i = 0; i < 2000; i++) {
  const g = G.create("gd4f2b-open-" + i, [4, 4, 4, 4]);
  const counts = g.hands.map((h) => inventory(h, g.l));
  while (g.phase !== "end") G.step(g);
  console.log(
    JSON.stringify({ i, counts, winner: g.result.side, first: g.finish[0] }),
  );
}
