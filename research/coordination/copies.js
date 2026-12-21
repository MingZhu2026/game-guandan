// Canonical remaining counts per rank. Wild hearts have a separate bucket.
// Revert to physical masks whenever a flush is possible.
function copies(v, leads, cost, rank, wild, mode) {
  if (leads.some((a) => a.t === "flush") && mode !== "all") return null;
  const key = (c) => (wild(c, v.l) ? 17 : rank(c));
  const counts = new Int8Array(18),
    unit = [];
  for (const c of v.hand) counts[key(c)]++;
  let radix = 1;
  for (let i = 2; i <= 17; i++) {
    unit[i] = radix;
    radix *= counts[i] + 1;
  }
  const groups = Array.from(counts, () => []);
  const index = (a) => a.cards.reduce((s, c) => s + unit[key(c)], 0);
  for (const a of leads) {
    const need = new Int8Array(18),
      r = [];
    for (const c of a.cards) {
      const i = key(c);
      if (!need[i]++) r.push(i);
    }
    const value =
      cost(a) +
      (a.t === "three"
        ? 0.164
        : a.t === "pairs" || a.t === "plates"
          ? 0.225
          : 0);
    groups[Math.min(...r)].push({ need, r, value, d: index(a) });
  }
  const memo = new Map([[0, 0]]);
  function solve(m) {
    const val = memo.get(m);
    if (val !== undefined) return val;
    let i = 2;
    while (!counts[i]) i++;
    let best = Infinity;
    outer: for (const g of groups[i]) {
      for (const j of g.r) if (counts[j] < g.need[j]) continue outer;
      for (const j of g.r) counts[j] -= g.need[j];
      best = Math.min(best, g.value + solve(m - g.d));
      for (const j of g.r) counts[j] += g.need[j];
      if (memo.size >= 2500) break;
    }
    memo.set(m, best);
    return best;
  }
  return (a) => {
    for (const c of a.cards) counts[key(c)]--;
    const x = solve(radix - 1 - index(a));
    for (const c of a.cards) counts[key(c)]++;
    return x;
  };
}
module.exports = copies;
