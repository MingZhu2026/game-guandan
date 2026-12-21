// Evolve residual costs of controlling groups using paired deals.
const G = require("../../engine"),
  fs = require("fs"),
  file = require.resolve("../../engine"),
  { createRequire } = require("module");
const code = fs
  .readFileSync(require.resolve("./v130.txt"), "utf8")
  .replace("value: cost(a)", "value: cost(a)+adjust(a)")
  .replaceAll("remaining(a) +", "remaining(a) +");
const mod = {};
let w;
function adjust(a) {
  const p = a.p;
  if (a.b) return w[a.b === 4 ? 0 : 1];
  const type =
    a.t === "one"
      ? 2
      : a.t === "pair"
        ? 3
        : a.t === "three"
          ? 4
          : a.t === "house"
            ? 5
            : a.t === "run"
              ? 6
              : 7;
  return (
    w[type] +
    w[
      p >= 16
        ? 8
        : p === 15
          ? 9
          : p === 14
            ? 10
            : p === 13
              ? 11
              : p >= 10
                ? 12
                : 13
    ] +
    (a.as.length ? w[14] : 0)
  );
}
Function("module", "require", "adjust", code)(mod, createRequire(file), adjust);
module.exports = (weights) => {
  w = weights;
  return mod.exports;
};
if (require.main === module) {
  const [start, set, n, params] = process.argv.slice(2);
  const original = G.timing;
  G.timing = (v, e, d) =>
    d === 19 ? mod.exports.timing(v, e, 18) : original(v, e, d);
  const candidates = JSON.parse(params);
  for (let i = +start; i < n; i += 2) {
    for (let j = 0; j < candidates.length; j++) {
      w = candidates[j];
      let score = 0;
      for (const side of [0, 1]) {
        const g = G.create(
          "evolution-" + set + "-" + i,
          side ? [18, 19, 18, 19] : [19, 18, 19, 18],
        );
        g.l = g.levels[0] = 2 + (i % 13);
        g.hands = g.hands.map((h) => G.sorted(h, g.l));
        while (g.phase !== "end") G.step(g);
        score += (g.result.side === side ? 1 : -1) * (5 - g.result.place);
      }
      console.log(i, j, score);
    }
  }
}
