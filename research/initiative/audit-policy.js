const G = require("../../engine"),
  assert = require("node:assert/strict");
const id = process.argv[2] || "Lruns+Mteamfit+duel";
const choose = require("./pipeline")(G, G.timing, id);
const publicFields = new Set(["phase", "seat", "to", "a", "top"]);
let total = 0,
  changes = 0;
const latency = [];
for (let i = 0; i < 5; i++) {
  const g = G.create("audit-full-" + i, [17, 17, 17, 17]);
  for (let j = 0; j < 4; j++) {
    if (j) G.next(g);
    while (g.phase !== "end") {
      const v = G.view(g),
        before = JSON.stringify(v),
        d = G.timing(v, g.events, 17);
      const history = g.events.map(
        (e) =>
          new Proxy(e, {
            get(obj, k) {
              if (!publicFields.has(k)) throw Error("Private event field " + k);
              return obj[k];
            },
          }),
      );
      const start = performance.now(),
        candidate = choose(v, history);
      if (
        v.phase === "play" &&
        v.played.length >= 84 &&
        v.hand.length <= 7 &&
        v.finish.length < 2 &&
        G.choices(v).length > 1
      )
        latency.push(performance.now() - start);
      assert.deepEqual(candidate.a, choose(v, g.events).a);
      assert.equal(before, JSON.stringify(v));
      changes += +(JSON.stringify(candidate.a) !== JSON.stringify(d.a));
      total++;
      G.act(g, candidate.a, candidate);
    }
  }
}
latency.sort((a, b) => a - b);
console.log({
  id,
  total,
  changes,
  late: latency.length,
  median: latency[Math.floor(latency.length / 2)],
  p95: latency[Math.floor(latency.length * 0.95)],
});
