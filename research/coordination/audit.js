// Same public position, including the actor's hand. Compare final decisions.
const G = require("../../engine"),
  assert = require("node:assert/strict");
const id = process.argv[2],
  choose = require("./policy")(G, id);
let leads = 0,
  changes = 0,
  wild = 0,
  avoided = 0,
  feed = 0,
  broken = 0,
  decisions = 0,
  natural = 0,
  improved = 0,
  split = 0;
const shifts = {};
for (let i = 0; i < 200; i++) {
  const g = G.create("audit-coordination-" + i, [19, 19, 19, 19]);
  g.l = g.levels[0] = 2 + (i % 13);
  g.hands = g.hands.map((h) => G.sorted(h, g.l));
  while (g.phase !== "end") {
    const v = G.view(g),
      base = G.timing(v, g.events, 19);
    if (!v.top) {
      leads++;
      const events = g.events.map(({ seat, phase, a, top, to }) => ({
        seat,
        phase,
        a,
        top,
        to,
      }));
      const c = choose(v, events);
      assert(
        G.choices(v, c.a.cards).some(
          (a) =>
            a.t === c.a.t &&
            a.r === c.a.r &&
            a.extra === c.a.extra &&
            a.s === c.a.s,
        ),
      );
      if (JSON.stringify(c.a) !== JSON.stringify(base.a)) {
        changes++;
        const key = base.a.t + " to " + c.a.t;
        shifts[key] = (shifts[key] || 0) + 1;
        if (c.a.cards.some((x) => G.wild(x, v.l))) wild++;
        const n = v.counts[(v.turn + 1) % 4];
        if (n === base.a.cards.length && n !== c.a.cards.length) avoided++;
        if (n === c.a.cards.length && n !== base.a.cards.length) feed++;
        const stock = (a) =>
          G.inventory(
            v.hand.filter((x) => !a.cards.includes(x)),
            v.l,
          );
        if (stock(c.a) < stock(base.a)) broken++;
        if (stock(c.a) > stock(base.a)) improved++;
        const breaks = (a) =>
          a.cards.some(
            (x) =>
              !G.wild(x, v.l) &&
              v.hand.filter((y) => G.rank(y) === G.rank(x) && !G.wild(y, v.l))
                .length >= 4,
          );
        if (breaks(c.a) && !breaks(base.a)) natural++;
        if (
          c.a.b &&
          c.a.t === "bomb" &&
          v.hand.some(
            (y) =>
              !c.a.cards.includes(y) && G.rank(y) === c.a.r && !G.wild(y, v.l),
          )
        )
          split++;
      }
    } else if (decisions++ % 13 === 0)
      assert.deepEqual(choose(v, g.events).a, base.a);
    G.act(g, base.a, base);
  }
}
console.log(
  JSON.stringify(
    {
      id,
      leads,
      changes,
      wild,
      avoided,
      feed,
      broken,
      improved,
      natural,
      split,
      shifts: Object.fromEntries(
        Object.entries(shifts).sort((a, b) => b[1] - a[1]),
      ),
    },
    null,
    2,
  ),
);
