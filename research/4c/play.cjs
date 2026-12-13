const fs = require("fs"),
  assert = require("assert/strict"),
  crypto = require("crypto");
const src = fs.readFileSync(require.resolve("../../engine"), "utf8");
assert.equal(
  crypto.createHash("sha256").update(src).digest("hex"),
  "ca3de873439c15c3d8e99931f2ea9afc441e0ff21a0246ebd0c1d7308eedd786",
);
const G = require("../../engine");
function build(w) {
  const mod = {};
  const s = src
    .replace("return -0.45;", "return -w[0];")
    .replace("return 0.18;", "return w[1];")
    .replace("return 0.65;", "return w[2];")
    .replace(
      "1.8 + a.b * 0.04 : a.p * 0.036",
      "w[3] + a.b * w[4] : a.p * w[5]",
    );
  new Function("module", "w", s)(mod, w);
  return mod.exports;
}
module.exports = build;
if (require.main === module) {
  const [phase, sideStr, count, ...weights] = process.argv.slice(2),
    side = +sideStr;
  const T = build(weights.map(Number)),
    times = [[], []];
  for (let i = 1; i <= +count; i++) {
    const seed = "gd4c-v1-" + phase + "-" + i,
      g = G.create(seed);
    let bad = 0,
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
        d = (ref ? T : G).policy(v);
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
