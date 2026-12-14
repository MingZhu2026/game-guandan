function makeLearned(G, I, sampling, models) {
  const { visible, claims, forecast, history } = sampling(G, I);
  function probability([bias, trees], x) {
    for (const tree of trees) {
      let n = tree[0];
      while (n.length > 1) n = tree[x[n[0]] <= n[1] ? n[2] : n[3]];
      bias += n[0];
    }
    return 1 / (1 + Math.exp(-bias));
  }
  function predict(v, events, nonce) {
    const seats = [0, 1, 2, 3].filter((s) => s !== v.turn && v.counts[s]);
    const known = claims(events),
      sizes = seats.map((s) => v.counts[s]);
    const opp = seats
      .filter((s) => s % 2 !== v.turn % 2)
      .sort((a, b) => v.counts[a] - v.counts[b]);
    const o = forecast(
      v,
      seats,
      known,
      nonce ?? v.played.length * 101 + v.turn,
    );
    const total = 108 - v.played.length;
    const state = [
      total <= 30 ? 2 : 1,
      seats.length,
      total - v.hand.length,
      Math.min(...sizes),
      Math.max(...sizes),
      o.joint,
    ];
    const row = (s) => [v.counts[s], known[s].length, ...o.p[seats.indexOf(s)]];
    const risks = opp.map((s) => {
      const x = state.concat(row(s), history(events, s));
      const fixed = I.flags(known[s], v.l),
        n = v.counts[s];
      const full = known[s].length === n;
      return {
        seat: s,
        bomb:
          n < 4 ? 0 : full || fixed[4] ? fixed[4] : probability(models[0], x),
        finish: n === 1 ? 1 : full ? fixed[5] : probability(models[1], x),
        canBeat: fixed[3] || fixed[4],
      };
    });
    const joint = state.concat(
      row(opp[0]),
      opp.length === 1 ? Array(8).fill(-1) : row(opp[1]),
    );
    const clear = risks.some((r) => r.canBeat)
      ? 0
      : opp.every((s) => v.counts[s] < 2)
        ? 1
        : probability(models[2], joint);
    return { risks, clear };
  }
  function policy(g, raw = g.events) {
    const v = G.view(g),
      base = G.policy(v, 2);
    return decide(v, base, raw);
  }
  function decide(v, base, raw) {
    if (
      v.phase !== "play" ||
      v.played.length < 60 ||
      v.top?.seat === (v.turn + 2) % 4 ||
      base.a.cards.length === v.hand.length ||
      ["secureExit", "feed", "setup", "relay"].includes(base.reason)
    )
      return base;
    const moves = G.choices(v).filter((a) => a.cards.length);
    const bombs = moves
      .filter((a) => a.b)
      .sort((a, b) => a.b - b.b || a.p - b.p);
    const kings = moves.find(
      (a) =>
        a.t === "pair" && a.r === 13 && !a.cards.some((c) => G.wild(c, v.l)),
    );
    const owner = v.top?.seat;
    const defend =
      v.top &&
      v.counts[owner] > 0 &&
      v.counts[owner] <= 10 &&
      bombs.length &&
      !base.a.cards.length;
    const control =
      kings && base.a.t === "pair" && base.a.p < kings.p && v.hand.length <= 10;
    const conserve = base.a.b && v.top && v.counts[owner] >= 3;
    if (!defend && !control && !conserve) return base;
    const f = predict(v, visible(raw, v.l));
    const change = (a, reason) => ({
      a,
      reason,
      alt: base.a,
      other: base.reason,
      forecast: f,
    });
    const leader = f.risks.find((r) => r.seat === owner);
    if (defend && leader.finish >= 0.54 && leader.bomb < 0.55)
      return change(bombs[0], "intercept");
    if (
      control &&
      f.clear > 0.58 &&
      v.hand.filter((c) => G.rank(c) === 13).length === 2
    )
      return change(kings, "holdLead");
    if (
      conserve &&
      leader.finish < 0.16 &&
      leader.bomb < 0.3 &&
      base.reason === "bombStop"
    )
      return change({ t: "pass", cards: [] }, "saveBomb");
    return { ...base, forecast: f };
  }
  return { policy, decide, predict, visible, probability };
}
if (typeof module !== "undefined") module.exports = makeLearned;
