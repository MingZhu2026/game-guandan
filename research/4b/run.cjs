const fs = require("node:fs"),
  crypto = require("node:crypto"),
  assert = require("node:assert/strict"),
  os = require("node:os");
const G = require("../../engine"),
  planner = require("./planner.cjs");
const hash = (f) =>
  crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
assert.equal(
  hash(require.resolve("../../engine")),
  "ea6db548776d8ed08c3b072212bfa152ceef9979b219ac82513896caaca8e6f5",
);
const start = performance.now(),
  times = [];
function match(code, i, side, seed) {
  const g = G.create(seed),
    starter = g.turn;
  let decisions = 0,
    eligible = 0,
    over = 0,
    bad = 0,
    bombs = 0,
    finish = 0,
    other = 0,
    plans = 0;
  for (let k = 0; g.result?.win == null; k++) {
    if (k >= 50000) throw Error("step limit");
    if (g.phase === "end") {
      G.next(g);
      continue;
    }
    const v = G.view(g),
      ref = g.turn % 2 === side;
    const agent =
      ref && (code !== "ONE" || Math.floor(g.turn / 2) === i % 2) ? planner : G;
    const difficulty =
      !ref &&
      (code === "MM" || (code === "MIX" && Math.floor(g.turn / 2) === i % 2))
        ? 1
        : 2;
    const t = performance.now(),
      d = agent.policy(v, difficulty),
      ms = performance.now() - t;
    if (ref) {
      times.push(ms);
      decisions++;
      if (d.reason === "plan") plans++;
      if (v.phase === "play") {
        if (v.top?.seat === (v.turn + 2) % 4 && G.choices(v).length > 1) {
          eligible++;
          if (d.a.cards.length) {
            over++;
            if (d.a.cards.length !== v.hand.length) bad++;
          }
        }
        if (d.a.cards.some((c) => G.wild(c, v.l))) {
          if (d.a.b) bombs++;
          else if (d.a.cards.length === v.hand.length) finish++;
          else other++;
        }
      }
    }
    G.act(g, d.a, d);
  }
  assert([0, 1].includes(g.result.win));
  let first = 0,
    double = 0,
    ace = 0,
    fail = 0,
    reset = 0;
  for (const r of g.history) {
    if (r.result.side === side) {
      first++;
      if (r.result.place === 2) double++;
    }
    if (r.active === side && r.levels[side] >= 14) {
      ace++;
      if (r.result.failed) {
        fail++;
        if (r.levels[side] === 16) reset++;
      }
    }
  }
  assert.equal(ace - fail, Number(g.result.win === side));
  return {
    starter,
    winner: g.result.win,
    deals: g.num,
    opening: g.history[0].result.side,
    first,
    double,
    ace,
    fail,
    reset,
    decisions,
    eligible,
    over,
    bad,
    bombs,
    finish,
    other,
    plans,
  };
}
for (const [code, n] of Object.entries(
  process.argv[2] === "dev"
    ? { DEV: 20 }
    : {
        H: 500,
        ONE: 100,
        MM: 100,
      },
)) {
  for (let i = 1; i <= n; i++)
    for (const side of code === "SAME" ? [0] : [0, 1]) {
      const seed = "gd-4b-01-" + code + "-" + i;
      try {
        console.log(
          JSON.stringify({ code, seed, side, ...match(code, i, side, seed) }),
        );
      } catch (e) {
        console.log(JSON.stringify({ code, seed, side, error: e.message }));
        process.exitCode = 1;
      }
    }
}
const elapsed = (performance.now() - start) / 1000;
times.sort((a, b) => a - b);
const q = (p) => times[Math.ceil(times.length * p) - 1];
console.error(
  JSON.stringify(
    {
      node: process.version,
      platform: os.platform(),
      cpu: os.cpus()[0].model,
      decisions: times.length,
      median_ms: q(0.5),
      p95_ms: q(0.95),
      p99_ms: q(0.99),
      peakRSS_KiB: process.resourceUsage().maxRSS,
      elapsed_s: elapsed,
    },
    null,
    2,
  ),
);
