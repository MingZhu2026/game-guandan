module.exports = (id) => {
  const w = require("./gen2.json").best[0];
  const sets = {
    middle: [12],
    low: [13],
    ranks: [8, 9, 10, 11, 12, 13],
    shape: [0, 1, 2, 3, 4, 5, 6, 7],
    light: [12, 13],
    run: [6, 12, 13],
    pairs: [3, 4, 12, 13],
    wild: [12, 13, 14],
    plain: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14],
    half: w.map((_, i) => i),
  };
  const set = sets[id.slice(1)];
  if (!set) throw Error(id);
  return require("./evolve")(
    w.map((a, i) => (set.includes(i) ? a * (id === "Ihalf" ? 0.5 : 1) : 0)),
  );
};
