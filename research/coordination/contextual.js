const options = require("./context"),
  m = require("./context.json");
function value(x, type) {
  const lin = m.b.reduce((s, b, i) => s + x[i] * b, m.c);
  let boost = m.bias;
  for (let node of m.trees) {
    while (typeof node !== "number")
      node = node[Math.fround(x[node[0]]) <= node[1] ? 2 : 3];
    boost += node;
  }
  return type === "lin" ? lin : type === "tree" ? boost : (lin + boost) / 2;
}
module.exports = (G, id) => {
  const [, type, threshold, guard] = id.split("_");
  const duel = require("../initiative/duel"),
    sample = require("../initiative/sample");
  return (v, e) => {
    let d = G.timing({ ...v, groupPlan: true, favorRuns: true }, e, 17);
    if (v.phase !== "play") return d;
    let high = +threshold / 100;
    const stock = (a) =>
      G.inventory(
        v.hand.filter((c) => !a.cards.includes(c)),
        v.l,
      );
    const base = d.a;
    for (const { a, x } of options(v, d, e)) {
      if (guard?.includes("one") && base.t !== "one") continue;
      if (guard?.includes("big") && a.cards.length < 5) continue;
      if (guard?.includes("move") && a.cards.length <= base.cards.length)
        continue;
      if (guard?.includes("low") && d.reason !== "lowSingle") continue;
      const q =
        type === "agree"
          ? Math.min(
              value(x, "mix"),
              require("./pooled").value(x.slice(0, 51), "tree"),
            )
          : type === "joint"
            ? (value(x, "mix") +
                require("./pooled").value(x.slice(0, 51), "tree")) /
              2
            : value(x, type);
      if (
        q > high &&
        (!guard || guard.includes("free") || stock(a) >= stock(base))
      ) {
        d = { a, reason: "learnedLead" };
        high = q;
      }
    }
    return duel(v, sample(v, d, e, "Mteamfit"));
  };
};
