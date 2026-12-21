const G = require("../../engine"),
  I = require("../4e1/infer.cjs");
const deck = Array.from({ length: 108 }, (_, i) => i);
function evaluate(v, events, passes, hands, a, id) {
  const g = {
    ...v,
    events: events.slice(),
    passes,
    hands: hands.slice(),
    finish: v.finish.slice(),
    history: [],
    bots: [17, 17, 17, 17],
  };
  G.act(g, a);
  while (g.phase !== "end") G.step(g);
  const sign = g.result.side === v.turn % 2 ? 1 : -1;
  const points = 5 - g.result.place;
  if (id.startsWith("Uace") && v.levels[v.active] >= 14) {
    if (g.result.win !== null) return sign * 8;
    return sign * (v.active === g.result.side ? 0.2 : points);
  }
  if (id.includes("race")) return sign * (points + 4);
  if (id.includes("double")) return sign * (points === 3 ? 6 : points);
  if (id.includes("duo")) return sign * (points === 1 ? 0.1 : points);
  if (id.includes("pace"))
    return sign * points + 0.6 * (1.5 - g.finish.indexOf(v.turn));
  return sign * points;
}
module.exports = function sample(v, d, raw, id) {
  const { hand: h, played, counts, turn, top, l } = v;
  if (
    v.phase !== "play" ||
    d.a.cards.length === h.length ||
    v.finish.length === 2 ||
    h.length > 11 ||
    played.length < 68
  )
    return d;
  if (id.includes("ally") && top && top.seat !== (turn + 2) % 4) return d;
  if ((id.includes("lead") && top) || (id.includes("follow") && !top)) return d;
  const choices = G.choices(v);
  if (choices.length < 2) return d;
  if (top && top.seat === (turn + 2) % 4 && !id.includes("team")) return d;
  const candidates = [d.a],
    seen = new Set();
  const key = (a) => [a.t, a.p, a.b, a.extra, ...a.cards.map(G.rank)].join();
  seen.add(key(d.a));
  for (const a of choices.sort(
    (a, b) => b.cards.length - a.cards.length || a.p - b.p,
  )) {
    if (!seen.has(key(a))) {
      candidates.push(a);
      seen.add(key(a));
    }
    if (candidates.length === 4) break;
  }
  if (candidates.length < 2) return d;
  const events = raw.map(({ seat, phase, a, top, to }) => ({
    seat,
    phase,
    a,
    top,
    to,
  }));
  let passes = 0;
  if (top)
    for (let i = events.length - 1; i >= 0 && events[i].a.t === "pass"; i--)
      passes++;
  const known = new Set([...h, ...played]),
    pool = deck.filter((c) => !known.has(c));
  const rng = I.stream(6407 + turn * 115 + played.length * 131);
  const scores = candidates.map(() => 0),
    n = id.includes("deep") ? 8 : 3;
  const samples = [],
    guided = id.includes("fit");
  for (let k = 0; k < (guided ? 10 : n); k++) {
    const left = pool.slice(),
      hands = counts.map((m, s) => (s === turn ? h : []));
    // Reserve publicly transferred cards until that face was played.
    const fixed = G.learned.visible(events, l);
    const held = [[], [], [], []];
    for (const { seat, to, cards } of fixed)
      for (const f of cards) {
        const j = held[seat].indexOf(f);
        if (j >= 0) held[seat].splice(j, 1);
        if (to != null) held[to].push(f);
      }
    for (let s = 0; s < 4; s++)
      if (s !== turn)
        for (const f of held[s]) {
          const j = left.findIndex((c) => c % 54 === f);
          if (j >= 0) hands[s].push(left.splice(j, 1)[0]);
        }
    for (let s = 0; s < 4; s++)
      if (s !== turn) {
        while (hands[s].length < counts[s])
          hands[s].push(left.splice(Math.floor(rng() * left.length), 1)[0]);
        hands[s] = G.sorted(hands[s], l);
      }
    samples.push({
      hands,
      weight: guided ? require("../initiative/belief")(v, events, hands) : 0,
    });
  }
  for (const { hands } of samples
    .sort((a, b) => b.weight - a.weight)
    .slice(0, n)) {
    for (let i = 0; i < candidates.length; i++)
      scores[i] += evaluate(v, events, passes, hands, candidates[i], id);
  }
  const best = scores.indexOf(Math.max(...scores));
  return scores[best] > scores[0] + (id.includes("strict") ? 1 : 0)
    ? { a: candidates[best], reason: id }
    : d;
};
