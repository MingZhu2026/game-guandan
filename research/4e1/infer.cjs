const G = require("../../engine");
const budgets = [32, 128, 512, 2048];
const deck = Array.from({ length: 108 }, (_, i) => i);
const rank = deck.map(G.rank),
  suit = deck.map(G.suit);
function choose(n, k) {
  if (k > n || k < 0) return 0;
  let x = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) x = (x * (n + 1 - i)) / i;
  return x;
}
function higher(r, l) {
  return r > 14 || (l !== 13 && (r === 14 || r === l));
}
function exact(pool, n, l) {
  const total = choose(pool.length, n);
  const atLeast = (k) => 1 - choose(pool.length - k, n) / total;
  let w = 0,
    hi = 0;
  const freq = Array(17).fill(0);
  for (const c of pool) {
    if (higher(rank[c], l)) hi++;
    if (G.wild(c, l)) w++;
    else freq[rank[c]]++;
  }
  // Count subsets with no beating pair, conditioned on number of wilds.
  let safe = 0;
  for (let j = 0; j <= Math.min(w, n); j++) {
    if (j === 2 && l !== 13) continue;
    let free = pool.length - w,
      ways = [1];
    for (let r = 2; r <= 16; r++) {
      if (!higher(r, l) || !freq[r]) continue;
      free -= freq[r];
      if (j && r <= 14) continue;
      for (let k = ways.length; k > 0; k--)
        ways[k] = (ways[k] || 0) + freq[r] * ways[k - 1];
    }
    safe +=
      choose(w, j) *
      ways.reduce((s, x, k) => s + x * choose(free, n - j - k), 0);
  }
  return [atLeast(freq[16]), atLeast(w), atLeast(hi), 1 - safe / total];
}
const bits = Array.from(
  { length: 8192 },
  (_, i) => i.toString(2).replaceAll("0", "").length,
);
function flags(hand, l) {
  const f = new Uint8Array(17),
    m = [0, 0, 0, 0];
  let w = 0,
    single = false,
    pair = false,
    bomb = false;
  for (const c of hand) {
    const r = rank[c];
    if (higher(r, l)) single = true;
    if (G.wild(c, l)) w++;
    else {
      f[r]++;
      if (r <= 14) m[suit[c]] |= 1 << (r - 2);
    }
  }
  for (let r = 2; r <= 16; r++) {
    const available = f[r] + (r <= 14 ? w : 0);
    if (available >= 2 && higher(r, l)) pair = true;
    if (available >= 4) bomb = true;
  }
  if (f[15] + f[16] === 4) bomb = true;
  if (!bomb && hand.length >= 5)
    for (const mask of m) {
      if (bits[mask] < 5 - w) continue;
      const seq = (mask << 1) | (mask >> 12);
      for (let i = 0; i < 10; i++)
        if (bits[(seq >> i) & 31] >= 5 - w) {
          bomb = true;
          break;
        }
    }
  const finish =
    hand.length > 0 &&
    hand.length <= 10 &&
    (hand.length <= 6 || bomb) &&
    G.moves(hand, l, null, true).length > 0;
  return [+!!f[16], +!!w, +single, +pair, +bomb, +finish];
}
function enumerate(pool, n, l) {
  const total = choose(pool.length, n);
  if (total > 5000) return null;
  const sums = [0, 0, 0, 0, 0, 0],
    h = [];
  function add(start) {
    if (h.length === n) {
      flags(h, l).forEach((b, j) => (sums[j] += b));
      return;
    }
    for (let i = start; i <= pool.length - n + h.length; i++) {
      h.push(pool[i]);
      add(i + 1);
      h.pop();
    }
  }
  add(0);
  return sums.map((x) => x / total);
}
function unseen(v) {
  const taken = new Set([...v.hand, ...v.played]);
  const pool = deck.filter((c) => !taken.has(c));
  if (pool.length !== v.counts.reduce((a, b) => a + b) - v.hand.length)
    throw Error("pool");
  return pool;
}
// Fixed independent stream for sampling. Never use the game's shuffle seed.
function stream(x) {
  return () => {
    x = (x + 0x6d2b79f5) | 0;
    let z = Math.imul(x ^ (x >>> 15), 1 | x);
    z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
function sample(v, nonce) {
  const start = performance.now(),
    pool = unseen(v),
    rand = stream(nonce);
  const seats = [0, 1, 2, 3].filter((i) => i !== v.turn && v.counts[i]);
  const counts = seats.map(() => Array(6).fill(0)),
    out = [];
  let joint = 0,
    done = 0;
  for (const n of budgets) {
    for (; done < n; done++) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1)),
          x = pool[j];
        pool[j] = pool[i];
        pool[i] = x;
      }
      let k = 0,
        clear = true;
      for (let i = 0; i < seats.length; i++) {
        const seat = seats[i],
          h = pool.slice(k, k + v.counts[seat]);
        k += h.length;
        const row = flags(h, v.l);
        if (seat % 2 !== v.turn % 2 && (row[3] || row[4])) clear = false;
        for (let j = 0; j < 6; j++) counts[i][j] += row[j];
      }
      joint += +clear;
    }
    out.push({
      p: counts.map((a) => a.map((x) => x / n)),
      joint: joint / n,
      ms: performance.now() - start,
    });
  }
  return out;
}
module.exports = {
  choose,
  exact,
  enumerate,
  flags,
  unseen,
  sample,
  stream,
  budgets,
};
