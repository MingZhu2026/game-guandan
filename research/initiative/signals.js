// A pass on an opponent's move suggests a ceiling, not proof of missing cards.
module.exports = function signals(v, events, kind) {
  const limits = Array.from({ length: 4 }, () => ({}));
  for (const { seat, phase, a, top } of events) {
    if (
      phase !== "play" ||
      !top ||
      top.b ||
      a.cards.length ||
      seat % 2 === top.seat % 2
    )
      continue;
    limits[seat][top.t] = Math.min(limits[seat][top.t] ?? 99, top.p);
  }
  return (a) => {
    let out = 0;
    for (let i = 0; i < 4; i++) {
      if (i % 2 === v.turn % 2 || !v.counts[i]) continue;
      if (kind !== "pass" && v.counts[i] < a.cards.length) out++;
      else if (kind !== "size" && limits[i][a.t] <= a.p) out++;
    }
    return kind === "all" ? +(out === 2) : out;
  };
};
