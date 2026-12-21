module.exports = (G, id) => (v, d, events) => {
  const { hand: h, l, top, turn, counts } = v,
    friend = (turn + 2) % 4;
  const play = (a) => ({ a, reason: id });
  if (id.startsWith("M")) return require("./sample")(v, d, events, id);
  if (id === "read" && v.phase === "play")
    return require("./read")(v, d, events);
  if (
    id.startsWith("F") &&
    top?.seat === friend &&
    d.a.t === "pass" &&
    counts[friend] > 1 &&
    !top.b &&
    d.reason !== "forced"
  ) {
    const n = counts[friend],
      stock = G.inventory(h, l);
    const last = h.length <= 11,
      close = h.length < n;
    const strong = h.length - 4 * stock < n - 5;
    const shape = {
      ahead: close,
      last,
      strong,
      any: true,
      short: last && close,
      cheap: true,
      help: strong && last,
      early: h.length > 12,
      mid: h.length <= 16,
    }[id.slice(1)];
    if (!shape) return d;
    const cheap = ["Fcheap", "Fearly", "Fmid"].includes(id);
    const list = G.choices(v)
      .filter(
        (a) => a.cards.length && !a.b && !a.as.length && (!cheap || a.p <= 12),
      )
      .sort((a, b) => a.p - b.p);
    for (const a of list) {
      const left = h.filter((c) => !a.cards.includes(c));
      if (G.inventory(left, l) < stock) continue;
      if (a.t === "one" && left.some((c) => G.rank(c) === a.r) && a.p < 14)
        continue;
      return play(a);
    }
  }
  if (id.includes("duel") && v.phase === "play" && v.finish.length === 2)
    return require("./duel")(v, d);
  if (id.startsWith("T")) {
    const B = require("./team"),
      pair = B.option(v, d);
    if (!pair) return d;
    const x = B.features(v, d, pair),
      value = predict(require("./team.json"), x);
    return value >
      (id === "Tmix" ? (x.regular ? -0.15 : 0.1) : +id.slice(1) / 100)
      ? { a: pair[0], reason: id, value }
      : d;
  }
  if (v.phase === "return" && id.startsWith("R")) {
    const all = G.moves(h, l);
    function score(c) {
      const r = G.rank(c),
        n = h.filter((x) => G.rank(x) === r).length;
      const chains = all.filter(
        (a) =>
          a.cards.includes(c) &&
          !a.as.length &&
          ["run", "flush", "pairs", "plates"].includes(a.t),
      ).length;
      return (
        (id === "RH" ? -r : r) +
        n * 10 +
        chains * (id === "RN" ? 4 : 0) -
        20 *
          G.inventory(
            h.filter((x) => x !== c),
            l,
          )
      );
    }
    return play(
      G.choices(v).sort((a, b) => score(a.cards[0]) - score(b.cards[0]))[0],
    );
  }
  if (
    v.phase !== "play" ||
    h.length === d.a.cards.length ||
    top?.seat === friend
  )
    return d;
  const owner = top && counts[top.seat],
    pass = () => play({ t: "pass", cards: [] });
  if (
    id.startsWith("Z") &&
    !top &&
    h.length >= 7 &&
    d.reason !== "setup" &&
    !d.a.b &&
    d.a.t !== "run"
  ) {
    const list = G.choices(v).filter(
      (a) => a.t === "run" && (!a.as.length || id.includes("wild")),
    );
    if (!list.length) return d;
    const singles = h.filter(
      (c) => h.filter((k) => G.rank(k) === G.rank(c)).length === 1,
    );
    const n = G.inventory(h, l);
    const sheds = (a) => singles.filter((c) => a.cards.includes(c)).length;
    const score = (a) => a.p - (id.includes("low") ? 0 : 15) * sheds(a);
    for (const a of list.sort((a, b) => score(a) - score(b))) {
      if (
        (id.includes("two") && sheds(a) < 2) ||
        (id.includes("three") && sheds(a) < 3)
      )
        continue;
      if (
        (id.includes("early") && h.length < 14) ||
        (id.includes("late") && h.length >= 14)
      )
        continue;
      if (
        G.inventory(
          h.filter((c) => !a.cards.includes(c)),
          l,
        ) === n
      )
        return play(a);
    }
  }
  if (id.startsWith("D") && d.delta != null && !d.exit && !d.threat) {
    const stock = G.inventory(h, l),
      them = counts[(top.seat + 2) % 4],
      ally = counts[friend],
      dist = (top.seat - turn + 4) % 4;
    const x = {
      near: owner <= 8,
      far: owner <= 12,
      short: owner <= 5,
      wide: owner <= 10,
      panic: Math.min(owner, them || 31) <= 6,
      after: owner <= 8 || v.finish.length > 0,
      only: owner <= 8 && stock >= 2,
      ratio: owner <= h.length * 0.65,
      bank: owner <= 3 + 3 * stock,
      stock: owner <= 8 || stock >= 3,
      flat: owner <= 8 && top.b === 0,
      seat: owner <= (dist === 1 ? 11 : 6),
      lead: owner <= (h.length < 10 ? 14 : 6),
      partner: owner <= (ally && ally <= 5 ? 4 : 10),
    }[id.slice(1)];
    if (x == null) throw Error(id);
    return x === !!d.a.b ? d : play(d.alt);
  }
  if (id.startsWith("A") && d.a.t === "pass" && top) {
    const n = G.inventory(h, l);
    const choices = G.choices(v).filter((a) => a.cards.length && !a.b);
    const O = require("./ordinary");
    let best = -Infinity,
      pick;
    for (const a of choices) {
      const remain = G.inventory(
        h.filter((c) => !a.cards.includes(c)),
        l,
      );
      if (!id.includes("risk") && remain < n) continue;
      if (id.includes("long") && a.cards.length < 3) continue;
      const val = id.includes("model")
        ? predict(require("./ordinary.json"), O.features(v, d, [a]))
        : 1 - a.p / 25;
      if (val > best) {
        best = val;
        pick = a;
      }
    }
    if (best > 0) return play(pick);
  }
  if (id.startsWith("J") && top && d.a.t === "one" && owner > 4) {
    const power = d.a.p;
    if (
      (id === "Jhigh" && power === 17) ||
      (id === "Jboth" && power >= 16) ||
      (id === "Jearly" && power >= 16 && owner >= 16) ||
      (id === "Jsmall" && power === 16) ||
      (id === "Jlevel" && power === 15)
    )
      return pass();
  }
  if (id.startsWith("P") && top && !d.a.b) {
    const O = require("./ordinary"),
      pair = O.option(v, d);
    if (!pair) return d;
    const [kind, threshold] = id.slice(1).split("_");
    if (
      (kind === "play" && !d.a.cards.length) ||
      (kind === "pass" && d.a.cards.length)
    )
      return d;
    const x = O.features(v, d, pair),
      value = predict(require("./ordinary.json"), x);
    return { a: pair[+(value <= +threshold / 100)], reason: id, value };
  }
  if (id.startsWith("B") && top) {
    const B = require("./bomb"),
      pair = B.option(v, d);
    if (!pair) return d;
    const [kind, price] = id.slice(1).split("_");
    if (
      (kind === "play" && !pair[1].cards.length) ||
      (kind === "pass" && pair[1].cards.length)
    )
      return d;
    const x = B.features(v, d, pair, events),
      value = predict(require("./roll.json"), x);
    const a = pair[+(value <= +price / 100)];
    return { a, reason: id, value };
  }
  if (top && owner === 0) {
    if (id === "yield") return pass();
    if (id === "save" && d.a.b && !d.exit) return pass();
    if (id === "relay" && d.a.t === "pass") {
      const a = G.choices(v)
        .filter((a) => a.cards.length)
        .sort((a, b) => a.b - b.b || a.p - b.p)[0];
      if (a) return play(a);
    }
  }
  if (
    top &&
    id.startsWith("cut") &&
    owner <= +id.slice(3) &&
    d.a.cards.length &&
    !d.a.b
  ) {
    const a = G.choices(v)
      .filter((a) => a.b)
      .sort((a, b) => a.b - b.b || a.p - b.p)[0];
    if (a) return play(a);
  }
  return d;
};
function predict(model, x) {
  let result = model.bias;
  for (const tree of model.trees) {
    let n = tree[0];
    while (n.length > 1) n = tree[x[n[0]] <= n[1] ? n[2] : n[3]];
    result += n[0];
  }
  return result;
}
