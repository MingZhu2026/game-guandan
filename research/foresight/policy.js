module.exports = (G, policyId) => (v, e, d) => {
  let id = policyId;
  const { top, hand: h, l, counts: c, turn: t } = v;
  if (id.length > 3 && id.startsWith("E")) id = "force" + id.slice(3);
  if (
    id.startsWith("U") &&
    v.phase === "play" &&
    h.length <= 7 &&
    v.played.length >= 84 &&
    v.finish.length < 2
  )
    return require("./utility")(
      v,
      G.timing({ ...v, favorRuns: true }, e, 17),
      e,
      id + "teamfit",
    );
  if (
    id.startsWith("M") &&
    v.finish.length < 2 &&
    (h.length > 7 || v.played.length < 84)
  ) {
    if (id.includes("rush") && h.length > 6) return d;
    if (id.includes("short") && h.length > 8) return d;
    if (id.includes("safe") && top && d.a.t === "pass") return d;
    if (id.includes("bomb") && d.delta == null) return d;
    return require("./expanded")(v, d, e, id + "teamfit");
  }
  if (
    v.phase === "play" &&
    id.startsWith("V") &&
    h.length >= 8 &&
    d.a.cards.length &&
    !d.a.b
  ) {
    const [kind, threshold] = id.slice(1).split("_");
    if (
      (kind === "lead" && top) ||
      (kind === "reply" && !top) ||
      (kind === "one" && (!top || top.t !== "one"))
    )
      return d;
    const model = require("./value.json"),
      features = require("./value");
    function score(a) {
      const x = features(v, a);
      let sum = 0;
      for (const tree of model) {
        let n = tree[0];
        while (n.length > 1) n = tree[x[n[0]] <= n[1] ? n[2] : n[3]];
        sum += n[0];
      }
      return sum;
    }
    let best = d.a,
      value = score(best) + Number(threshold) / 100;
    const seen = new Set();
    for (const a of G.choices(v)) {
      if (!a.cards.length || a.b || a.as.length) continue;
      const key = [a.t, a.r, a.extra].join();
      if (seen.has(key)) continue;
      seen.add(key);
      const s = score(a);
      if (s > value) {
        best = a;
        value = s;
      }
    }
    if (best !== d.a) return { a: best, reason: id };
  }
  if (v.phase !== "play" || d.a.cards.length === h.length) return d;
  if (id.startsWith("force") && d.delta != null && !d.exit && !d.threat) {
    const bomb = d.a.b ? d.a : d.alt,
      n = G.inventory(h, l),
      opp = c[top.seat],
      ally = c[(t + 2) % 4],
      ours = h.length;
    const x = {
      reserve: (bomb.b - 4) * -0.13 - (n === 1 ? 0.18 : 0),
      rare: (n === 1 ? -0.12 : 0) - (bomb.b > 4 ? 0.08 : 0),
      high: bomb.p >= 13 ? -0.16 : 0,
      modest: bomb.b === 4 && bomb.p < 10 ? 0.16 : 0,
      last: n === 1 && ours > 8 ? -0.28 : 0,
      share: ally > 0 && ally < ours && opp > 6 ? -0.2 : 0,
      weak: ours > opp + 4 ? -0.16 : 0,
      side: (top.seat + 4 - t) % 4 === 3 ? -0.15 : 0,
      price: (bomb.b - 4) * -0.13,
      big: bomb.b >= 5 ? -0.22 : 0,
      save: n === 1 ? -0.18 : 0,
      spend: n >= 2 ? 0.16 : 0,
      attack: ours <= 10 ? 0.28 : 0,
      slow: ours > 14 ? -0.2 : 0,
      tight: opp > 6 ? -0.14 : 0,
      block: opp > 0 && opp <= 6 ? 0.25 : 0,
    };
    const offset = x[id.slice(5)];
    if (offset === undefined) throw Error(id);
    const bar =
      (v.played.length < 48 ? 0.15 : v.played.length < 90 ? 0.075 : -0.15) +
      0.1 * (2 - Math.min(4, n));
    const use = d.delta + (opp > 8 ? -0.28 : 0.15) + offset > bar;
    if (use !== !!d.a.b) return { a: d.alt, reason: id };
  }
  return d;
};
