module.exports = (G) => (v, d, mode) => {
  const { hand: h, l, top, turn, counts } = v;
  if (mode.startsWith("S")) {
    if (
      v.phase !== "play" ||
      top?.seat !== (turn + 2) % 4 ||
      counts[top.seat] < 4 ||
      d.a.t !== "pass" ||
      top.b
    )
      return d;
    const n = counts[top.seat];
    if (mode.includes("u") && h.length > n) return d;
    const limit = mode.includes("h") ? 14 : mode.includes("l") ? 10 : 12;
    const freq = new Uint8Array(17);
    for (const c of h) freq[G.rank(c)]++;
    const a = G.choices(v)
      .filter(
        (a) =>
          a.cards.length &&
          !a.b &&
          a.p <= limit &&
          !a.as.length &&
          a.cards.every(
            (c) =>
              !G.wild(c, l) &&
              (mode.includes("d")
                ? freq[G.rank(c)] < 4
                : freq[G.rank(c)] ===
                  a.cards.filter((x) => G.rank(x) === G.rank(c)).length),
          ),
      )
      .sort((a, b) => a.p - b.p)[0];
    return a ? { a, reason: "slip" } : d;
  }
  if (mode.startsWith("T")) {
    if (v.phase !== "play" || d.a.cards.length === h.length) return d;
    const friend = (turn + 2) % 4;
    if (
      top?.seat === friend &&
      counts[friend] > 6 &&
      h.length > 4 &&
      d.a.t === "pass" &&
      top.p < 11 &&
      top.t === "one"
    ) {
      const a = G.choices(v)
        .filter(
          (a) =>
            a.t === "one" &&
            a.p <= 12 &&
            h.filter((c) => G.rank(c) === a.r).length === 1,
        )
        .sort((a, b) => a.p - b.p)[0];
      if (
        a &&
        (mode.includes("o") ||
          (mode.includes("u") && h.length < counts[friend]))
      )
        return { a, reason: "slip" };
    }
    if (
      top &&
      top.seat !== friend &&
      d.a.t === "pass" &&
      mode.includes("j") &&
      !top.b
    ) {
      const a = G.choices(v)
        .filter((a) => !a.b && a.as?.length && a.cards.length >= 3)
        .sort((a, b) => a.p - b.p)[0];
      if (
        a &&
        G.inventory(h, l) ===
          G.inventory(
            h.filter((c) => !a.cards.includes(c)),
            l,
          )
      )
        return { a, reason: "wild" };
    }
    if (top && top.seat !== friend && d.a.b && mode.includes("k")) {
      const a = G.choices(v)
        .filter((a) => a.b)
        .sort((a, b) => a.b - b.b || a.p - b.p)[0];
      if (a && a.r !== d.a.r) return { a, reason: "conserve" };
    }
    if (
      top &&
      top.seat !== friend &&
      mode.includes("t") &&
      d.a.t === "one" &&
      d.a.p >= 14 &&
      counts[top.seat] > 4
    ) {
      const a = G.choices(v)
        .filter((a) => a.b && a.b === 4)
        .sort((a, b) => a.p - b.p)[0];
      if (a && G.inventory(h, l) >= 2) return { a, reason: "switch" };
    }
    return d;
  }
  if (mode.startsWith("X")) {
    if (
      v.phase !== "play" ||
      d.a.cards.length === h.length ||
      top?.seat === (turn + 2) % 4
    )
      return d;
    if (mode.includes("e") && h.length <= 14 && h.length >= 4) {
      function out(cards, depth) {
        const a = G.moves(cards, l);
        if (a.some((m) => m.cards.length === cards.length)) return true;
        return (
          depth > 0 &&
          a.some(
            (m) =>
              m.b &&
              out(
                cards.filter((c) => !m.cards.includes(c)),
                depth - 1,
              ),
          )
        );
      }
      const exits = G.choices(v).filter(
        (a) =>
          a.b &&
          out(
            h.filter((c) => !a.cards.includes(c)),
            2,
          ),
      );
      if (exits.length)
        return {
          a: exits.sort((a, b) => a.b - b.b || a.p - b.p)[0],
          reason: "exit",
        };
    }
    if (
      mode.includes("p") &&
      top?.seat !== undefined &&
      d.a.t === "pass" &&
      !top.b &&
      counts[top.seat] > 3
    ) {
      const a = G.choices(v)
        .filter((a) => !a.b && a.cards.length)
        .sort((a, b) => a.p - b.p)[0];
      if (a && !G.wild(a.cards[0], l) && !a.as.length)
        return { a, reason: "press" };
    }
    if (mode.includes("f") && !top && h.length >= 8 && d.reason !== "feed") {
      const a = G.choices(v)
        .filter(
          (a) =>
            a.t === "one" &&
            a.p < 11 &&
            h.filter((c) => G.rank(c) === a.r).length === 1,
        )
        .sort((a, b) => a.p - b.p)[0];
      if (
        a &&
        G.inventory(h, l) ===
          G.inventory(
            h.filter((c) => !a.cards.includes(c)),
            l,
          )
      )
        return { a, reason: "shed" };
    }
    if (
      mode.includes("w") &&
      d.a.cards.length &&
      !d.a.b &&
      h.length > 7 &&
      (top ? counts[top.seat] > 3 : true)
    ) {
      const n = G.inventory(h, l);
      if (
        n >
        G.inventory(
          h.filter((c) => !d.a.cards.includes(c)),
          l,
        )
      ) {
        const a = G.choices(v)
          .filter((a) => !a.b)
          .sort((a, b) => b.cards.length - a.cards.length || a.p - b.p)
          .find(
            (a) =>
              G.inventory(
                h.filter((c) => !a.cards.includes(c)),
                l,
              ) === n,
          );
        if (a) return { a, reason: "preserve" };
      }
    }
    return d;
  }
  if (mode.startsWith("Q")) {
    if (
      v.phase !== "play" ||
      d.a.cards.length === h.length ||
      top?.seat === (turn + 2) % 4 ||
      d.a.b ||
      d.reason === "secureExit" ||
      d.reason === "setup"
    )
      return d;
    if (top && mode.includes("b") && !d.a.cards.length) {
      const a = G.choices(v)
        .filter((a) => a.b)
        .sort((a, b) => a.b - b.b || a.p - b.p)[0];
      if (a) return { a, reason: "rush" };
    }
    if (top && mode.includes("h") && d.a.t === "one") {
      const a = G.choices(v)
        .filter((a) => a.t === "one" && !G.wild(a.cards[0], l))
        .sort((a, b) => b.p - a.p)[0];
      if (a) return { a, reason: "high" };
    }
    if (top && mode.includes("m") && d.a.t === "one") {
      const a = G.choices(v)
        .filter((a) => a.t === "one" && !G.wild(a.cards[0], l) && a.p < d.a.p)
        .sort((a, b) => a.p - b.p)[0];
      if (a) return { a, reason: "low" };
    }
    if (!top && mode.includes("s") && h.length > 5) {
      const a = G.choices(v)
        .filter((a) => a.t === "one")
        .sort((a, b) => a.p - b.p)[0];
      if (a) return { a, reason: "small" };
    }
    return d;
  }
  if (
    v.phase !== "play" ||
    d.a.cards.length === h.length ||
    top?.seat === (turn + 2) % 4 ||
    d.a.b ||
    d.reason === "feed" ||
    d.reason === "secureExit"
  )
    return d;
  if (
    top &&
    (!mode.includes("r") || !d.a.cards.length || counts[top.seat] <= 3)
  )
    return d;
  if (!top && (!mode.includes("l") || d.reason === "setup")) return d;
  const moves = G.moves(h, l),
    bits = new Int32Array(108);
  h.forEach((c, i) => (bits[c] = 1 << i));
  const full = (1 << h.length) - 1,
    groups = h.map(() => []),
    memo = new Map([[0, 0]]);
  const mask = (a) => a.cards.reduce((m, c) => m | bits[c], 0);
  for (const a of moves) {
    const m = mask(a),
      p = a.p;
    const cost = a.b
      ? -0.85
      : p >= 16
        ? -0.25
        : p >= 15
          ? 0.04
          : p >= 14
            ? 0.4
            : p >= 13
              ? 0.72
              : 1;
    groups[31 - Math.clz32(m & -m)].push({ m, cost });
  }
  function solve(x) {
    if (memo.has(x)) return memo.get(x);
    let best = 100;
    for (const { m, cost } of groups[31 - Math.clz32(x & -x)]) {
      if ((x & m) === m) best = Math.min(best, cost + solve(x ^ m));
      if (memo.size > 1500) break;
    }
    memo.set(x, best);
    return best;
  }
  let pick = { t: "pass", cards: [] },
    score = top ? solve(full) + (mode.includes("a") ? 0.65 : 0.17) : Infinity;
  for (const a of moves) {
    if (a.b || !G.beats(a, top)) continue;
    const rest = full ^ mask(a);
    let val = solve(rest) + a.p * 0.025;
    if (!top) val -= a.cards.length * 0.07;
    if (val < score) {
      score = val;
      pick = a;
    }
  }
  return score === Infinity ? d : { a: pick, reason: "tempo" };
};
