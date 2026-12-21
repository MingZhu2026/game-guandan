const G = require("../../engine"),
  base = G.timing;
const [id, set, n, start] = process.argv.slice(2),
  decide = require("./pipeline")(G, base, id);
G.timing = (v, e, d) => (d === 18 ? decide(v, e) : base(v, e, d));
for (let i = +start; i < n; i += 2) {
  const results = [];
  for (const side of [0, 1]) {
    const g = G.simulate(
      "initiative-" + set + "-" + i,
      side ? [17, 18, 17, 18] : [18, 17, 18, 17],
    );
    results.push(+(g.result.win === side), g.num);
  }
  console.log([set, id, i, ...results].join(","));
}
