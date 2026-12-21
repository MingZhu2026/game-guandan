const G = require("../../engine"),
  fs = require("fs"),
  { createRequire } = require("module");
const file = require.resolve("../../engine"),
  mod = {};
const code = fs
  .readFileSync(file, "utf8")
  .replaceAll("a.p * 0.036", "a.p * 0.036 - lead(v,a)")
  .replace("level - 13);", "base.a.cards.length>=3?1:3);");
let w;
function lead(v, a) {
  if (v.top || a.b) return 0;
  const t = ["one", "pair", "three", "house", "run", "pairs", "plates"].indexOf(
    a.t,
  );
  const p = a.p,
    n = v.hand.length;
  return (
    w[t] +
    (p <= 8 ? w[7] : p <= 12 ? w[8] : p <= 14 ? w[9] : w[10]) +
    (p - 9) * w[11] * 0.2 +
    (a.cards.length >= 3 ? (n > 15 ? w[12] : w[13]) : 0) +
    (t === 1 && p <= 9 ? w[14] : 0)
  );
}
Function("module", "require", "lead", code)(mod, createRequire(file), lead);
module.exports = (i) => {
  w = require("./gen" + i[1] + ".json").best[+i[2]];
  return (v, e) => mod.exports.timing(v, e, 19);
};
if (require.main === module) {
  const [start, set, n, params] = process.argv.slice(2);
  const original = G.timing;
  G.timing = (v, e, d) =>
    d === 20 ? mod.exports.timing(v, e, 19) : original(v, e, d);
  const candidates = JSON.parse(params);
  for (let i = +start; i < n; i += 2) {
    for (let j = 0; j < candidates.length; j++) {
      w = candidates[j];
      let score = 0;
      for (const side of [0, 1]) {
        const g = G.create(
          "coordgenes-" + set + "-" + i,
          side ? [19, 20, 19, 20] : [20, 19, 20, 19],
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
