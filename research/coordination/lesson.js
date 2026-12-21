const G = require("../../engine"),
  fs = require("fs"),
  file = require.resolve("../../engine");
const mod = {};
Function(
  "module",
  "require",
  fs
    .readFileSync(file, "utf8")
    .replace("    exchangeCards,", "    plan, exchangeCards,"),
)(mod, require("module").createRequire(file));
function options(v, d) {
  if (
    v.phase !== "play" ||
    v.top ||
    v.hand.length <= 3 ||
    d.a.b ||
    d.a.cards.length === v.hand.length ||
    ["setup", "secureExit"].includes(d.reason)
  )
    return [];
  const moves = G.choices(v),
    cost = mod.exports.plan({ ...v, groupPlan: true }, moves);
  const initial = cost({ cards: [] }),
    own = v.hand.length,
    friend = v.counts[(v.turn + 2) % 4],
    next = v.counts[(v.turn + 1) % 4],
    prev = v.counts[(v.turn + 3) % 4];
  const bombs = G.inventory(v.hand, v.l);
  const row = (a) => {
    const n = a.cards.length,
      p = a.p;
    return [
      n,
      p,
      cost(a) - initial,
      +!!a.as.length,
      +a.b,
      +("pairs" === a.t),
      +("plates" === a.t),
      +("run" === a.t),
      +("house" === a.t),
      +(friend === n),
      +(next === n),
      +(prev === n),
      +(p >= 13),
      +(p >= 15),
      +(p <= 7),
    ];
  };
  const old = row(d.a),
    seen = new Set();
  const list = [];
  for (const a of moves) {
    if (a.b || (a.p >= 15 && a.cards.length === 1)) continue;
    const x = row(a);
    if (x[2] > 0.26 || x[2] > old[2] + 0.75) continue;
    if (a.t === d.a.t && a.p === d.a.p && a.extra === d.a.extra) continue;
    const key = [a.t, a.p, x[2].toFixed(3)].join();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      a,
      x: [
        own,
        friend,
        next,
        prev,
        initial,
        bombs,
        ...old,
        ...x,
        ...x.map((e, i) => e - old[i]),
      ],
    });
  }
  return list;
}
if (require.main === module) {
  const rand = require("../4e1/infer.cjs").stream(
    39823 + Number(process.argv[2]),
  );
  for (let i = Number(process.argv[2]); i < 3200; i += 2) {
    const g = G.create("leadlesson-" + i, [19, 19, 19, 19]);
    g.l = g.levels[0] = 2 + (i % 13);
    g.hands = g.hands.map((h) => G.sorted(h, g.l));
    const cases = [];
    while (g.phase !== "end") {
      const v = G.view(g),
        d = G.timing(v, g.events, 19);
      const list = options(v, d);
      if (list.length)
        cases.push([
          {
            ...g,
            history: [],
            hands: g.hands.map((h) => h.slice()),
            events: g.events.slice(),
            finish: g.finish.slice(),
          },
          list[Math.floor(rand() * list.length)],
        ]);
      G.act(g, d.a, d);
    }
    for (let j = 0; j < 5 && cases.length; j++) {
      const [h, { a, x }] = cases.splice(
          Math.floor(rand() * cases.length),
          1,
        )[0],
        side = h.turn % 2;
      G.act(h, a);
      while (h.phase !== "end") G.step(h);
      const score = (r) => (r.side === side ? 1 : -1) * (5 - r.place);
      console.log([i, score(h.result) - score(g.result), ...x].join(","));
    }
  }
}
module.exports = options;
