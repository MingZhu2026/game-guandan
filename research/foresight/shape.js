module.exports = (id) => {
  const w = require("./gen2.json").best[0];
  const shapes = {
    group: [3, 4, 5, 6, 7],
    short: [3, 4, 5],
    long: [5, 6, 7],
    two: [3, 4],
    extra: [4, 7],
    swap: [3, 4, 5, 6, 7, 13],
    mix: [0, 1, 2, 3, 4, 5, 6, 7, 13],
    triple: [4],
    wide: [0, 1, 2, 3, 4, 5, 6, 7, 14],
    mild: [0, 1, 2, 3, 4, 5, 6, 7],
  };
  const set = shapes[id.slice(1)];
  if (!set) throw Error(id);
  return require("./evolve")(
    w.map((a, i) => (set.includes(i) ? a * (id === "Smild" ? 0.5 : 1) : 0)),
  );
};
