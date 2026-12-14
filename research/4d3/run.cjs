const fs = require("fs"),
  assert = require("assert/strict"),
  crypto = require("crypto");
const src = fs.readFileSync(require.resolve("../../engine"), "utf8");
assert.equal(
  crypto.createHash("sha256").update(src).digest("hex"),
  "93a2897ee3cae601a145b3531f710cbe68ad68a80ce0e32509c7908b271665bc",
);
const G = require("../../engine");
if (require.main === module) {
  const [phase, sideStr, count, ...weights] = process.argv.slice(2),
    side = +sideStr;
  const T = require("../4d1/memory.cjs"),
    O = require("./behavior.cjs"),
    times = [[], []];
  for (let i = 1; i <= +count; i++) {
    const seed = "gd4d3-v1-" + phase + "-" + i,
      g = G.create(seed);
    let changed = 0,
      count = 0,
      secureExit = 0,
      bad = 0,
      over = 0,
      steps = 0;
    while (g.result?.win == null) {
      assert(++steps < 50000);
      if (g.phase === "end") {
        G.next(g);
        continue;
      }
      const v = G.view(g),
        ref = +(g.turn % 2 === side),
        t = performance.now(),
        played = T.seen(g.events),
        d = ref
          ? O.policy(v, played, O.history(g.events))
          : T.policy(v, played);
      if (d.reason === "behavior") changed++;
      if (d.reason === "count") count++;
      if (d.reason === "secureExit") secureExit++;
      if (phase === "test") times[ref].push(performance.now() - t);
      if (
        ref &&
        v.phase === "play" &&
        v.top?.seat === (v.turn + 2) % 4 &&
        d.a.cards.length
      ) {
        over++;
        if (d.a.cards.length !== v.hand.length) bad++;
      }
      G.act(g, d.a, d);
    }
    assert(!bad);
    console.log(
      JSON.stringify({
        seed,
        changed,
        count,
        secureExit,
        side,
        win: +(g.result.win === side),
        deals: g.num,
        over,
        bad,
      }),
    );
  }
  if (phase === "test")
    console.error(
      JSON.stringify(
        times.map((a) => {
          a.sort((x, y) => x - y);
          return { n: a.length, p95: a[Math.ceil(0.95 * a.length) - 1] };
        }),
      ),
    );
}
