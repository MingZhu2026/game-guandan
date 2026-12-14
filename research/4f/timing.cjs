const G = require("../../engine");
function candidate(v, base) {
  if (
    v.phase !== "play" ||
    !v.top ||
    v.turn % 2 === v.top.seat % 2 ||
    base.a.cards.length === v.hand.length
  )
    return;
  if (base.a.b) return base.a;
  if (base.a.t !== "pass") return;
  return G.choices(v)
    .filter((a) => a.b)
    .sort((a, b) => a.b - b.b || a.p - b.p)[0];
}
function features(v, base, bomb, events) {
  const { turn, counts, hand, top, l } = v;
  const left = hand.filter((c) => !bomb.cards.includes(c));
  const freq = Array(17).fill(0);
  for (const c of left) freq[G.rank(c)]++;
  const owner = top.seat,
    partner = (turn + 2) % 4,
    other = (owner + 2) % 4;
  const x = {
    self: hand.length,
    partner: counts[partner],
    owner: counts[owner],
    other: counts[other],
    distance: (owner + 4 - turn) % 4,
    finished: v.finish.length,
    first: v.finish.length ? (v.finish[0] % 2 === turn % 2 ? 1 : -1) : 0,
    topPower: top.p,
    topSize: top.cards.length,
    topBomb: top.b || 0,
    bomb: bomb.b,
    power: bomb.p,
    size: bomb.cards.length,
    usesWild: bomb.cards.filter((c) => G.wild(c, l)).length,
    counting: +!!base.a.b,
    left: left.length,
    oneLead: +!!G.moves(left, l, null, true).length,
    remainingBomb: +G.moves(left, l).some((a) => a.b),
    strong: left.filter((c) => G.rank(c) >= 14 || G.rank(c) === l).length,
    played: v.played.length,
    unseenWild: 2 - [...hand, ...v.played].filter((c) => G.wild(c, l)).length,
  };
  for (let n = 1; n <= 4; n++)
    x["groups" + n] = freq.filter((f) => f === n).length;
  for (const [key, s] of Object.entries({ owner, partner, other })) {
    const moves = events.filter((e) => e.seat === s && e.play);
    x[key + "Pass"] = moves.filter((e) => !e.cards.length).length;
    x[key + "Bomb"] = moves.filter((e) => e.bomb).length;
    x[key + "Lead"] = moves.filter((e) => e.lead).length;
    x[key + "Last"] = moves.at(-1)?.cards.length ?? -1;
  }
  return x;
}
function decide(v, base, events) {
  const bomb = candidate(v, base);
  if (!bomb) return base;
  const x = features(v, base, bomb, events());
  const delta = value(x);
  const use = delta === 0 ? !!base.a.b : delta > 0;
  return {
    a: use ? bomb : { t: "pass", cards: [] },
    alt: use ? { t: "pass", cards: [] } : bomb,
    changed: use !== !!base.a.b,
    delta,
  };
}
function value(x) {
  const { bias, trees } = require("./model.json");
  let delta = bias;
  for (const tree of trees) {
    let n = tree[0];
    while (n.length !== 1) n = tree[x[n[0]] <= n[1] ? n[2] : n[3]];
    delta += n[0];
  }
  return delta;
}
module.exports = { candidate, features, decide, value };
