// Run decisions with historical hands and diagnostic metadata inaccessible.
const G = require("../../engine"),
  sample = require("./sample"),
  assert = require("node:assert/strict");
const times = [];
let changed = 0;
const publicFields = new Set(["phase", "seat", "to", "a", "top"]);
for (let i = 0; i < 12; i++) {
  const g = G.create("audit-sample-" + i, [17, 17, 17, 17]);
  for (let r = 0; r < 3; r++) {
    if (r) G.next(g);
    while (g.phase !== "end") {
      const v = G.view(g),
        base = G.timing(v, g.events, 17);
      const history = g.events.map(
        (e) =>
          new Proxy(e, {
            get(obj, k) {
              if (!publicFields.has(k)) throw Error("Private event field " + k);
              return obj[k];
            },
          }),
      );
      if (
        v.phase === "play" &&
        v.played.length >= 84 &&
        v.hand.length <= 7 &&
        v.finish.length < 2 &&
        G.choices(v).length > 1
      ) {
        const before = JSON.stringify(v),
          start = performance.now();
        const d = sample(v, base, history, "Mteam");
        times.push(performance.now() - start);
        assert.deepEqual(d.a, sample(v, base, g.events, "Mteam").a);
        assert.equal(before, JSON.stringify(v));
        changed += +(d !== base);
        G.act(g, d.a, d);
      } else G.act(g, base.a, base);
    }
  }
}
times.sort((a, b) => a - b);
assert(changed > 0);
console.log({
  positions: times.length,
  changed,
  medianMs: times[Math.floor(times.length / 2)],
  p95Ms: times[Math.floor(times.length * 0.95)],
});
