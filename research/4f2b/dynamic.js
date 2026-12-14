function makeDynamic(G, inventory) {
  function allBombs(h, l) {
    if (!h.length) return true;
    if (h.length < 4) return false;
    return G.moves(h, l).some(
      (m) =>
        m.b &&
        allBombs(
          h.filter((c) => !m.cards.includes(c)),
          l,
        ),
    );
  }
  function choose(v, d, id) {
    const bomb = d.a.b ? d.a : d.alt;
    const n = inventory(v.hand, v.l),
      owner = v.counts[v.top.seat];
    if (n < 1) throw Error("No available bomb");
    const left = v.hand.filter((c) => !bomb.cards.includes(c));
    const threat = owner > 0 && owner <= 3;
    const exit = !!G.moves(left, v.l, null, true).length;
    const stage =
      v.played.length < 48 ? "early" : v.played.length < 90 ? "middle" : "late";
    let use = !!d.a.b;
    if (id !== "4F") {
      if (threat || exit) use = true;
      else if (id === "last") use = allBombs(left, v.l);
      else {
        const [e, k] = id.split("/").map(Number);
        const bar =
          (stage === "early" ? e : stage === "middle" ? e / 2 : -15) +
          k * (2 - Math.min(4, n));
        use = d.delta > bar / 100;
      }
    }
    return {
      move: use ? bomb : { t: "pass", cards: [] },
      use,
      n,
      stage,
      threat,
      exit,
    };
  }
  return { choose, inventory };
}
if (typeof module !== "undefined") module.exports = makeDynamic;
