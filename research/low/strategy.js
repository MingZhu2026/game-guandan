function makeLow(G) {
  function low(h, l) {
    const freq = new Uint8Array(17);
    for (const c of h) freq[G.rank(c)]++;
    return h.filter(
      (c) => G.rank(c) <= 7 && G.rank(c) !== l && freq[G.rank(c)] === 1,
    );
  }
  function choose(v, base, mode) {
    if (
      !mode ||
      v.phase !== "play" ||
      v.top ||
      base.a.b ||
      base.a.cards.length === v.hand.length ||
      ["secureExit", "setup", "feed"].includes(base.reason) ||
      v.counts.some((n, s) => s % 2 !== v.turn % 2 && n > 0 && n <= 2)
    )
      return base;
    const small = low(v.hand, v.l);
    if (!small.length) return base;
    const leads = G.choices(v),
      runs = leads.filter(
        (a) => a.t === "run" && !a.cards.some((c) => G.wild(c, v.l)),
      );
    const covered = (a) => a.cards.filter((c) => small.includes(c)).length;
    const safe = (a) =>
      G.inventory(
        v.hand.filter((c) => !a.cards.includes(c)),
        v.l,
      ) === G.inventory(v.hand, v.l);
    function replace(a, reason) {
      if (a.cards.join() === base.a.cards.join()) return base;
      return { a, reason, alt: base.a, other: base.reason };
    }
    if (mode & 1) {
      const run = runs
        .filter((a) => covered(a) >= 2)
        .sort((a, b) => covered(b) - covered(a) || a.p - b.p)
        .find(safe);
      if (run) return replace(run, "lowRun");
    }
    if (mode & 2 && v.hand.length >= 7) {
      const single = leads
        .filter(
          (a) =>
            a.t === "one" &&
            covered(a) &&
            !runs.some((r) => r.cards.includes(a.cards[0])),
        )
        .sort((a, b) => a.p - b.p)
        .find(safe);
      if (single) return replace(single, "lowSingle");
    }
    return base;
  }
  return { low, choose };
}
if (typeof module !== "undefined") module.exports = makeLow;
