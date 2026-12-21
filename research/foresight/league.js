const G = require("../../engine"),
  base = G.timing;
const [id, set, n, start] = process.argv.slice(2),
  choose = require("./policy")(G, id);
const alt = id.startsWith("S")
  ? require("./shape")(id)
  : id.startsWith("I")
    ? require("./isolate")(id)
    : id.startsWith("E")
      ? require("./evolve")(require("./gen" + id[1] + ".json").best[+id[2]])
      : id.startsWith("O")
        ? require("./opening")(id)
        : null;
G.timing = (v, e, d) =>
  d === 19
    ? alt
      ? choose(v, e, alt.timing(v, e, 18))
      : choose(v, e, base(v, e, 18))
    : base(v, e, d);
for (let i = +start; i < n; i += 2) {
  const result = [];
  for (const side of [0, 1]) {
    const g = G.simulate(
      "foresight-" + set + "-" + i,
      side ? [18, 19, 18, 19] : [19, 18, 19, 18],
    );
    result.push(+(g.result.win === side), g.num);
  }
  console.log([set, id, i, ...result].join(","));
}
