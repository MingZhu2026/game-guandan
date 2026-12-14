function sampling(G, I) {
  const assert = (ok) => {
    if (!ok) throw Error("Invalid public evidence");
  };
  assert.equal = (a, b) => assert(a === b);
  function claims(events) {
    const held = [[], [], [], []];
    for (const { seat, to, cards } of events)
      for (const face of cards) {
        const j = held[seat].indexOf(face);
        if (j >= 0) held[seat].splice(j, 1);
        if (to != null) held[to].push(face);
      }
    return held;
  }
  function forecast(v, seats, known, nonce) {
    const pool = I.unseen(v),
      rand = I.stream(nonce);
    const fixed = seats.map((s) =>
      known[s].map((f) => {
        const j = pool.findIndex((c) => c % 54 === f);
        assert(j >= 0);
        return pool.splice(j, 1)[0];
      }),
    );
    const p = seats.map(() => Array(6).fill(0));
    let joint = 0;
    for (let t = 0; t < 512; t++) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      let k = 0,
        clear = true;
      seats.forEach((s, i) => {
        const h = fixed[i].concat(
          pool.slice(k, (k += v.counts[s] - fixed[i].length)),
        );
        const a = I.flags(h, v.l);
        if (s % 2 !== v.turn % 2 && (a[3] || a[4])) clear = false;
        a.forEach((x, j) => (p[i][j] += x / 512));
      });
      assert.equal(k, pool.length);
      joint += +clear / 512;
    }
    return { p, joint };
  }
  function history(events, s) {
    const a = events.filter((e) => e.seat === s && e.play);
    const count = (f) => a.filter(f).length;
    return [
      a.length,
      count((e) => !e.cards.length),
      count((e) => e.lead),
      count((e) => e.bomb),
      count((e) => e.wild),
      ...[1, 2, 3, 5].map((n) => count((e) => e.cards.length === n)),
      count((e) => e.high),
      count((e) => e.threat && !e.cards.length),
      ...a
        .slice(-3)
        .map((e) => e.cards.length)
        .reverse()
        .concat([-1, -1, -1])
        .slice(0, 3),
    ];
  }
  function visible(raw, level) {
    return raw.map(({ seat, to, phase, a, top }) => ({
      seat,
      to,
      cards: a.cards.map((c) => c % 54),
      play: phase === "play",
      lead: !top,
      bomb: !!a.b,
      wild: a.cards.some((c) => G.wild(c, level)),
      high: a.p >= 13,
      threat: top && top.seat % 2 !== seat % 2,
    }));
  }
  return { claims, forecast, history, visible };
}
if (typeof module !== "undefined") module.exports = sampling;
