const fs = require("fs"),
  { createRequire } = require("module");
module.exports = function search(G, id) {
  const [, size, total, n, pool, flags = ""] = id.split("_");
  const path = require.resolve("../initiative/sample");
  const mod = {};
  let src = fs
    .readFileSync(path, "utf8")
    .replace('(id.includes("wide") ? 9 : 7)', Number(size))
    .replace('(id.includes("wide") ? 77 : 84)', 108 - total)
    .replace("guided ? 10 : n", "guided ? " + Number(pool) + " : n")
    .replace('id.includes("deep") ? 8 : 3', Number(n));
  if (flags.includes("c"))
    src = src.replace("candidates.length === 4", "candidates.length === 9");
  if (flags.includes("p"))
    src = src.replace(
      "b.cards.length - a.cards.length",
      'Number(b.t==="pass")-Number(a.t==="pass") || b.cards.length - a.cards.length',
    );
  if (flags.includes("t"))
    src = src.replace(
      "G.step(g);",
      "G.act(g,G.timing({...G.view(g),groupPlan:true,favorRuns:true},g.events,17).a);",
    );
  if (flags.includes("e"))
    src = src.replace(
      "5 - g.result.place",
      "g.result.win!=null?6:6-g.result.place",
    );
  if (flags.includes("f"))
    src = src.replace(
      "v.finish.length === 2 ||",
      "v.finish.length === 2 || (played.length<84 && !top) ||",
    );
  if (flags.includes("l"))
    src = src.replace(
      "v.finish.length === 2 ||",
      "v.finish.length === 2 || (played.length<84 && top) ||",
    );
  Function("module", "require", src)(mod, createRequire(path));
  const duel = require("../initiative/duel");
  return (v, e) => {
    const d = G.timing({ ...v, groupPlan: true, favorRuns: true }, e, 17);
    if (v.phase !== "play") return d;
    return duel(v, mod.exports(v, d, e, "Mteamfit"));
  };
};
