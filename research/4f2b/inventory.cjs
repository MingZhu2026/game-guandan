const G = require("../../engine");
const runs = Array.from({ length: 40 }, (_, i) =>
  Array.from(
    { length: 5 },
    (_, j) => 13 * Math.floor(i / 10) + (((i % 10) + j + 12) % 13),
  ),
);
function inventory(hand, l) {
  const faces = new Uint8Array(52),
    ranks = new Uint8Array(13);
  let wild = 0,
    jokers = 0;
  for (const c of hand) {
    const f = c % 54;
    if (G.wild(c, l)) wild++;
    else if (f >= 52) jokers++;
    else {
      faces[f]++;
      ranks[f % 13]++;
    }
  }
  // Allocate straight flushes first. A wild spent in place of an available
  // face could instead replace that face in its other group.
  const possible = runs.filter((run) => {
    let missing = 0;
    for (const f of run) if (!faces[f] && ++missing > wild) return false;
    return true;
  });
  function best(start, w) {
    let count = 0,
      three = 0,
      two = 0;
    for (const n of ranks) {
      count += n >> 2;
      if (n % 4 === 3) three++;
      if (n % 4 === 2) two++;
    }
    const extra = Math.min(w, three);
    count += extra + (w - extra >= 2 && two ? 1 : 0);
    for (let i = start; i < possible.length; i++) {
      const cards = possible[i].filter((f) => faces[f]);
      const cost = 5 - cards.length;
      if (cost > w) continue;
      for (const f of cards) {
        faces[f]--;
        ranks[f % 13]--;
      }
      count = Math.max(count, 1 + best(i, w - cost));
      for (const f of cards) {
        faces[f]++;
        ranks[f % 13]++;
      }
    }
    return count;
  }
  return best(0, wild) + Number(jokers === 4);
}
module.exports = inventory;
if (require.main === module) {
  const hist = Array(7).fill(0);
  for (let i = 0; i < 10000; i++) {
    const g = G.create("gd4f2b-open-" + i);
    for (const h of g.hands) hist[inventory(h, g.l)]++;
  }
  console.log(JSON.stringify(hist));
}
