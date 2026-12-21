const make = require("./policy");
module.exports = (G, base, id) => {
  const stages = id.split("+");
  const first = stages[0].startsWith("L")
    ? require("./leads")(stages.shift())
    : null;
  const rules = stages.map((k) => make(G, k));
  return (v, e) => {
    let d = first ? first.timing(v, e, 17) : base(v, e, 17);
    for (const r of rules) d = r(v, d, e);
    return d;
  };
};
