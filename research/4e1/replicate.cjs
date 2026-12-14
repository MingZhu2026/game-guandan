// Post-hoc robustness check on identical midgame positions, new sampling stream.
const G = require("../../engine"),
  I = require("./infer.cjs"),
  truth = require("./run.cjs");
const rows = require("fs")
  .readFileSync(process.argv[2], "utf8")
  .trim()
  .split("\n")
  .map((s) => JSON.parse(s));
const totals = [];
for (let deal = 1; deal <= 2; deal++) {
  let n = 0,
    held = 0,
    first = 0,
    repeat = 0,
    random = 0;
  for (const r of rows.filter((x) => x.stage === 1 && x.deal === deal)) {
    const g = G.create("gd4e1-v1-" + r.i, [2, 2, 2, 2]);
    if (deal === 2) {
      while (g.phase !== "end") G.step(g);
      G.next(g);
    }
    while (g.events.length < r.move - 1) G.step(g);
    const v = G.view(g),
      pool = I.unseen(v),
      rand = I.stream(930000 + deal * 1000 + r.i);
    const next = I.sample(v, 700000 + deal * 1000 + r.i).at(-1);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (const [j, s] of r.seats.entries()) {
      const actual = truth(g.hands[s], g.l)[4];
      if (actual !== r.actual[j][4]) throw Error("replay mismatch");
      n++;
      held += actual;
      first += r.samples.at(-1).p[j][4];
      repeat += next.p[j][4];
      random += truth(pool.splice(0, r.sizes[j]), g.l)[4];
    }
  }
  totals.push({
    deal,
    n,
    held: held / n,
    first: first / n,
    repeat: repeat / n,
    reshuffled: random / n,
  });
}
console.log(JSON.stringify(totals, null, 2));
