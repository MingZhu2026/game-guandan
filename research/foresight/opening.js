// Test reserving all or part of the cost of a combination when it acts as a reply.
const fs = require("fs"),
  { createRequire } = require("module");
module.exports = (id) => {
  const path = require.resolve("../../engine");
  let src = fs.readFileSync(path, "utf8");
  const rules = {
    pairs: 'a.t==="pair"?-.24:0',
    house: 'a.t==="house"?.28:0',
    triples: 'a.t==="three"?.28:0',
    few: 'a.t==="one"&&a.p<8?-.24:0',
    rank: "a.p===14?-.34:0",
    jokers: "a.p>=16?-.38:0",
    level: "a.p===15?-.38:0",
    set: "a.p>=13&&a.cards.length>=2?-.42:0",
    odd: 'a.t==="one"&&a.p<=11?-.14:0',
    tight: 'a.t==="one"&&a.p<=11?.14:0',
    straight: 'a.t==="run"?.28:0',
    tempo: 'a.t==="one"&&a.p>=13?-.36:0',
  };
  const params = id
    .slice(1)
    .split("_")
    .map((k) => {
      if (!rules[k]) throw Error(k);
      return "(" + rules[k] + ")";
    })
    .join("+");
  src = src.replace("value: cost(a)", "value: cost(a)+(a.b?0:" + params + ")");
  const m = {};
  Function("module", "require", src)(m, createRequire(path));
  return m.exports;
};
