const G = require("../../engine"),
  M = require("../4d1/memory.cjs"),
  B = require("./behavior.cjs"),
  assert = require("assert/strict");
const choose = (g) =>
  B.policy(G.view(g), M.seen(g.events), B.history(g.events));
function tryPair(g, i, j, d) {
  const events = g.events,
    x = G.create(g.seed);
  for (let k = 0; k < events.length; k++) {
    const a = events[k === i ? j : k === j ? i : k].a;
    if (!G.choices(G.view(x), a.cards).some((z) => z.t === a.t && z.r === a.r))
      return;
    G.act(x, a);
  }
  assert.deepEqual(G.view(x), G.view(g));
  assert.deepEqual(M.seen(x.events).sort(), M.seen(g.events).sort());
  const other = choose(x);
  if (JSON.stringify(other.a) === JSON.stringify(d.a)) return;
  const control = (y) => M.policy(G.view(y), M.seen(y.events));
  assert.deepEqual(control(x), control(g));
  assert.deepEqual(x.hands, g.hands);
  function finish(state, action) {
    const copy = structuredClone(state);
    G.act(copy, action);
    while (copy.phase !== "end") G.act(copy, control(copy).a);
    return copy.finish;
  }
  console.log(
    JSON.stringify(
      {
        seed: g.seed,
        move: events.length + 1,
        swap: [i + 1, j + 1],
        seat: events[i].seat,
        cards: [events[i].a.cards, events[j].a.cards],
        view: G.view(g),
        d,
        other,
        control: control(x),
        finishes: [finish(g, d.a), finish(x, other.a)],
      },
      null,
      2,
    ),
  );
  process.exit(0);
}
for (let i = 1; i <= 100; i++) {
  const g = G.create("gd4d3-contrast-" + i);
  while (g.phase !== "end") {
    const d = choose(g);
    if (d.reason === "behavior") {
      const es = g.events;
      for (let a = 0; a < es.length; a++)
        for (let b = a + 1; b < es.length; b++) {
          if (
            es[a].seat === es[b].seat &&
            es[a].a.t === "one" &&
            es[b].a.t === "one" &&
            es[a].a.r !== es[b].a.r
          )
            tryPair(g, a, b, d);
        }
    }
    G.act(g, d.a, d);
  }
}
throw Error("No valid contrast found");
