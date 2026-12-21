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
function options(v, d, events) {
  const passes = [{}, {}, {}, {}];
  for (const { phase, seat, top, a } of events) {
    if (phase !== "play" || !top || a.cards.length || top.seat % 2 === seat % 2)
      continue;
    passes[seat][top.t] = Math.min(top.p, passes[seat][top.t] || 18);
  }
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
  function details(a) {
    const left = v.hand.filter((c) => !a.cards.includes(c));
    const freq = new Uint8Array(17);
    for (const c of left) freq[G.rank(c)]++;
    const soft = left.filter((c) => G.rank(c) < 13 && G.rank(c) !== v.l);
    const loose = soft.filter((c) => freq[G.rank(c)] === 1);
    const high = left.length - soft.length;
    return [
      G.inventory(left, v.l),
      loose.length,
      loose.filter((c) => G.rank(c) < 8).length,
      high,
      left.length,
      a.extra,
      ...[1, 2, 3].map((i) => passes[(v.turn + i) % 4][a.t] || 18),
      ...[1, 2, 3].map((i) => +(a.p >= (passes[(v.turn + i) % 4][a.t] || 18))),
      +left.some((c) => G.wild(c, v.l)),
      +!!G.moves(left, v.l, null, true).length,
    ];
  }
  const old = row(d.a),
    seen = new Set(),
    state = details(d.a);
  const list = [];
  for (const a of moves) {
    if (a.b || (a.p >= 15 && a.cards.length === 1)) continue;
    const x = row(a);
    if (x[2] > 0.26 || x[2] > old[2] + 0.75) continue;
    if (a.t === d.a.t && a.p === d.a.p && a.extra === d.a.extra) continue;
    const key = [a.t, a.p, x[2].toFixed(3)].join();
    if (seen.has(key)) continue;
    seen.add(key);
    const after = details(a);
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
        ...state,
        ...after,
        ...after.map((e, i) => e - state[i]),
        +(d.reason === "lowSingle"),
        +(d.reason === "lowRun"),
        +(a.cards.length > d.a.cards.length),
        +(a.p > d.a.p),
        +(x[2] < old[2]),
        +!!v.finish.length,
      ],
    });
  }
  return list;
}
if (require.main === module) {
  const rand = require("../4e1/infer.cjs").stream(
    61139 + Number(process.argv[2]),
  );
  for (let i = Number(process.argv[2]); i < 5000; i += 2) {
    const g = G.create("leadcontext-" + i, [19, 19, 19, 19]);
    g.l = g.levels[0] = 2 + (i % 13);
    g.hands = g.hands.map((h) => G.sorted(h, g.l));
    const cases = [];
    while (g.phase !== "end") {
      const v = G.view(g),
        d = G.timing(v, g.events, 19);
      const list = options(v, d, g.events);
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
