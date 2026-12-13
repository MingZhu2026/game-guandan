const G = require("./engine");
for (let d of [2, 1]) {
  let wins = [0, 0],
    deals = 0;
  for (let j = 0; j < 250; j++)
    for (let side = 0; side < 2; side++) {
      const g = G.simulate(
        "gd-reserve-adjacent-" + d + "-" + j,
        [0, 1, 2, 3].map((i) => (i % 2 === side ? d : d - 1)),
      );
      if (g.result.win === side) wins[side]++;
      deals += g.num;
      console.log(
        JSON.stringify({ d, j, side, win: g.result.win, deals: g.num }),
      );
    }
  console.error({ d, wins, deals });
}
