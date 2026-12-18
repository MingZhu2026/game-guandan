// A display partition only. Never change the deal, legal plays or bot views.
function organizeHand(G, hand, level, pins = []) {
  let left = hand.slice();
  const groups = [];
  function take(move, pinned = false) {
    groups.push({ ...move, pinned });
    left = left.filter((c) => !move.cards.includes(c));
  }
  for (const pin of pins) {
    if (!pin.cards.every((c) => left.includes(c))) continue;
    const match = G.moves(pin.cards, level, null, true).find((a) =>
      ["t", "r", "s", "extra"].every((k) => pin[k] === a[k]),
    );
    if (match) take(match, true);
  }
  // Reserve wild hearts for manual assignments. Prefer intact natural bombs,
  // then sequences, favoring ones that leave other sets intact.
  const priority = {
    plates: 60,
    pairs: 60,
    run: 50,
    house: 40,
    three: 30,
    pair: 20,
  };
  while (left.length) {
    let best,
      high = -Infinity;
    const counts = new Map();
    for (const c of left)
      counts.set(G.rank(c), (counts.get(G.rank(c)) || 0) + 1);
    for (const a of G.moves(left, level)) {
      if (a.t === "one" || a.as.length) continue;
      const ranks = a.cards.map(G.rank);
      let score = a.b ? 100 + a.b : priority[a.t];
      for (const r of new Set(ranks))
        if (counts.get(r) > ranks.filter((x) => x === r).length)
          score -= counts.get(r) >= 4 ? 12 : 1;
      if (score > high) {
        high = score;
        best = a;
      }
    }
    if (!best) break;
    take(best);
  }
  while (left.length) groups.push({ t: "loose", cards: left.splice(0, 9) });
  return groups;
}
if (typeof module !== "undefined") module.exports = organizeHand;
