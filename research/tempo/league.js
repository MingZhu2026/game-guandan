const G = require("../../engine"),
  choose = require("./tempo")(G),
  old = G.timing;
const [mode, prefix, n, start] = process.argv.slice(2);
if (mode.startsWith("V")) {
  const alt = require("./variants")(mode);
  G.timing = (v, e, d) => (d === 17 ? alt.timing(v, e, 16) : old(v, e, d));
} else
  G.timing = (v, e, d) =>
    d === 17 ? choose(v, old(v, e, 16), mode) : old(v, e, d);
for (let i = +start; i < n; i += 2) {
  let wins = 0,
    deals = 0;
  for (let s of [0, 1]) {
    const g = G.simulate(
      "tempo-" + prefix + "-" + i,
      s ? [16, 17, 16, 17] : [17, 16, 17, 16],
    );
    wins += +(g.result.win === s);
    deals += g.num;
  }
  console.log(i, wins, deals);
}
