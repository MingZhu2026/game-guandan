const G = require("../../engine");
const [phase, shard] = process.argv.slice(2);
const pairs =
  phase === "pilot"
    ? [
        [16, 4],
        [4, 11],
        [16, 11],
        [4, 2],
        [16, 2],
      ]
    : [
        [16, 4],
        [4, 2],
        [16, 2],
      ];
for (let i = Number(shard); i < (phase === "pilot" ? 60 : phase === "mixed" ? 100 : 300); i += 2) {
  for (const [a, b] of pairs)
    for (const side of [0, 1]) {
      const bots = [0, 1, 2, 3].map((s) => (s % 2 === side ? a : b));
      // Both teams have a Hard teammate. Rotate which two seats vary.
      if (phase === "mixed") bots[2*(i%2)] = bots[2*(i%2)+1] = 16;
      const g = G.simulate("gd-tier-" + phase + "-" + i, bots);
      console.log(
        JSON.stringify({
          a,
          b,
          i,
          side,
          win: g.result.win === side,
          deals: g.num,
        }),
      );
    }
}
