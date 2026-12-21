const G = require("../../engine"),
  base = G.timing;
const [id, set, n, start] = process.argv.slice(2),
  pick = require("./policy")(G, id);
G.timing = (v, e, d) => (d === 20 ? pick(v, e) : base(v, e, d));
for (let i = +start; i < n; i += 2) {
  const result = [];
  for (const side of [0, 1]) {
    const g = G.simulate(
      "coordination-" + set + "-" + i,
      side ? [19, 20, 19, 20] : [20, 19, 20, 19],
    );
    result.push(+(g.result.win === side), g.num);
  }
  console.log([set, id, i, ...result].join(","));
}
