"use strict";
const G = (() => {
  const range = (n) => Array.from({ length: n }, (_, i) => i),
    seats = range(4),
    ranks = range(13).map((i) => i + 2);
  const suit = (c) => Math.floor((c % 54) / 13),
    rank = (c) => (suit(c) == 4 ? 15 + (c % 54) - 52 : 2 + ((c % 54) % 13));
  const wild = (c, l) => suit(c) == 3 && rank(c) == l;
  const power = (r, l) => (r > 14 ? r + 1 : r === l ? 15 : r);
  const order = (c, l) => power(rank(c), l) * 10 + suit(c);
  const sorted = (h, l) =>
    h.slice().sort((a, b) => order(b, l) - order(a, l) || a - b);
  function rng(seed) {
    let x = 2166136261;
    for (let c of String(seed)) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
    return () => {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return (x >>> 0) / 4294967296;
    };
  }
  function beats(a, b) {
    if (!b) return true;
    if (a.b !== b.b) return a.b > b.b;
    return a.t === b.t && a.p > b.p;
  }
  // Match natural cards to required ranks, then fill deficits with wild hearts.
  // For a selected hand, consuming every card makes this an exact matcher.
  function moves(hand, l, target = null, exact = false) {
    const out = [],
      w = [],
      groups = range(17).map(() => []),
      flush = seats.map(() => []);
    for (let c of hand)
      if (wild(c, l)) w.push(c);
      else {
        groups[rank(c)].push(c);
        if (suit(c) < 4) flush[suit(c)][rank(c)] = c;
      }
    const allowed = (t, n) =>
      hand.length >= n &&
      (!exact || hand.length === n) &&
      (!target || target.t === t || ["bomb", "flush", "crown"].includes(t));
    function add(t, r, cards, as = [], extra = 0, s = -1) {
      const b =
        t === "crown"
          ? 20
          : t === "flush"
            ? 5.5
            : t === "bomb"
              ? cards.length
              : 0;
      const p = ["run", "pairs", "plates", "flush"].includes(t)
        ? r
        : power(r, l);
      const a = { t, r, cards, as, extra, s, b, p };
      if (beats(a, target)) out.push(a);
    }
    if (allowed("one", 1)) for (const c of hand) add("one", rank(c), [c]);
    if (allowed("crown", 4) && groups[15].length + groups[16].length === 4)
      add("crown", 16, [...groups[15], ...groups[16]]);
    function set(t, r, n, q = 0) {
      const need = Math.max(0, n - groups[r].length),
        more = q ? Math.max(0, 2 - groups[q].length) : 0;
      if (need + more > w.length || (r > 14 && need) || (q > 14 && more))
        return;
      const as = Array(need).fill(r).concat(Array(more).fill(q));
      add(
        t,
        r,
        groups[r]
          .slice(0, n)
          .concat(q ? groups[q].slice(0, 2) : [], w.slice(0, as.length)),
        as,
        q,
      );
    }
    for (let r = 2; r <= 16; r++) {
      if (allowed("pair", 2) && (groups[r].length || r === l))
        set("pair", r, 2);
      if (r > 14 || !groups[r].length) continue;
      if (allowed("three", 3)) set("three", r, 3);
      if (allowed("house", 5) && groups[r].length + w.length >= 3)
        for (let q = 2; q <= 16; q++) if (q !== r) set("house", r, 3, q);
      for (let n = 4; n <= groups[r].length + w.length; n++)
        if (allowed("bomb", n)) set("bomb", r, n);
    }
    for (const [t, len, n] of [
      ["run", 5, 1],
      ["pairs", 3, 2],
      ["plates", 2, 3],
      ["flush", 5, 1],
    ]) {
      if (!allowed(t, len * n)) continue;
      for (let high = len; high <= 14; high++)
        for (let s = -1; s < (t === "flush" ? 4 : 0); s++) {
          if (t === "flush" && s < 0) continue;
          const cards = [],
            as = [];
          for (let i = high - len + 1; i <= high; i++) {
            const r = i === 1 ? 14 : i;
            if (s >= 0) {
              let c = flush[s][r];
              if (c === undefined) as.push(r);
              else cards.push(c);
            } else {
              let a = groups[r];
              for (let j = 0; j < n; j++)
                if (j < a.length) cards.push(a[j]);
                else as.push(r);
            }
            if (as.length > w.length) break;
          }
          if (as.length > w.length) continue;
          if (
            t === "run" &&
            !as.length &&
            cards.every((c) => suit(c) === suit(cards[0]))
          ) {
            const j = cards.findIndex((c) =>
              groups[rank(c)].some((d) => suit(d) !== suit(c)),
            );
            if (j < 0) continue;
            cards[j] = groups[rank(cards[j])].find(
              (d) => suit(d) !== suit(cards[j]),
            );
          }
          add(t, high, cards.concat(w.slice(0, as.length)), as, 0, s);
        }
    }
    return out;
  }
  function advance(levels, active, finish) {
    const next = levels.slice(),
      side = finish[0] % 2,
      place = finish.indexOf((finish[0] + 2) % 4) + 1;
    let win = null,
      failed = false;
    if (levels[active] >= 14) {
      if (side === active && place < 4) win = active;
      else {
        failed = true;
        next[active] = levels[active] === 16 ? 2 : levels[active] + 1;
      }
    }
    if (levels[side] < 14) next[side] = Math.min(14, levels[side] + 5 - place);
    return { next, side, place, win, failed };
  }
  function create(seed, bots = [2, 1, 2, 1]) {
    return {
      version: 1,
      seed: String(seed),
      bots,
      levels: [2, 2],
      active: 0,
      history: [],
      ...deal(seed, 1, [2, 2], 0),
    };
  }
  function exchange(hands, finish) {
    const pay = finish[1] % 2 === finish[0] % 2 ? finish.slice(2) : [finish[3]];
    const exempt =
      pay.flatMap((i) => hands[i]).filter((c) => rank(c) === 16).length === 2;
    return { pay, exempt };
  }
  function deal(seed, num, levels, active, finish) {
    const rand = rng(seed + "/" + num),
      deck = range(108);
    for (let i = 107; i; i--) {
      let j = Math.floor(rand() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const l = Math.min(14, levels[active]),
      hands = seats.map((i) => sorted(deck.slice(27 * i, 27 * i + 27), l));
    let turn = finish ? finish[0] : Math.floor(rand() * 4),
      phase = "play",
      pay = [],
      exempt = false;
    if (finish) {
      ({ pay, exempt } = exchange(hands, finish));
      if (!exempt) {
        phase = "give";
        turn = pay[0];
      }
    }
    return {
      num,
      l,
      hands,
      phase,
      turn,
      pay,
      exempt,
      prior: finish || [],
      gifts: [],
      finish: [],
      top: null,
      passes: 0,
      events: [],
      deck,
      leader: turn,
    };
  }
  function next(g) {
    if (g.phase !== "end" || g.result.win !== null) throw Error("Match closed");
    g.levels = g.result.next;
    g.active = g.result.side;
    Object.assign(g, deal(g.seed, g.num + 1, g.levels, g.active, g.finish), {
      result: null,
    });
  }
  function view(g) {
    const { turn, phase, l, top, active, levels, finish } = g;
    return {
      turn,
      phase,
      l,
      top,
      active,
      levels,
      finish,
      hand: g.hands[turn],
      counts: g.hands.map((h) => h.length),
    };
  }
  function exchangeCards(v) {
    const h = v.hand,
      l = v.l;
    if (v.phase === "give") {
      const pool = h.filter((c) => !wild(c, l)),
        best = Math.max(...pool.map((c) => power(rank(c), l)));
      return pool.filter((c) => power(rank(c), l) === best);
    }
    const low = h.filter((c) => rank(c) <= 10 && rank(c) !== l);
    const min = Math.min(...h.map((c) => power(rank(c), l)));
    return low.length ? low : h.filter((c) => power(rank(c), l) === min);
  }
  const pass = () => ({ t: "pass", cards: [] });
  function choices(v, cards) {
    if (
      cards &&
      (new Set(cards).size !== cards.length ||
        cards.some((c) => !v.hand.includes(c)))
    )
      return [];
    if (v.phase !== "play")
      return exchangeCards(v)
        .filter((c) => !cards || (cards.length === 1 && cards[0] === c))
        .map((c) => ({ t: v.phase, cards: [c] }));
    let a = moves(cards || v.hand, v.l, v.top, !!cards);
    if (v.top && (!cards || !cards.length)) a.push(pass());
    return a;
  }
  function policy(v, d = 2) {
    let all = choices(v),
      { turn, hand, top, counts, l } = v,
      partner = (turn + 2) % 4;
    const random = rng(hand.join(".") + "/" + turn + "/" + (top?.r || 0));
    let threat = counts.some((n, i) => i % 2 !== turn % 2 && n > 0 && n <= 2);
    const freq = range(17).map(() => 0);
    hand.forEach((c) => freq[rank(c)]++);
    const ally = top && top.seat === partner;
    const lastTry = v.levels[v.active] === 16;
    function rate(a) {
      const n = a.cards.length;
      if (d === 0) return [random(), "random"];
      if (v.phase !== "play")
        return [
          -power(rank(a.cards[0]), l) -
            (d === 2 ? freq[rank(a.cards[0])] * 5 : 0),
          v.phase,
        ];
      if (n === hand.length) return [1000, "finish"];
      if (!n) return [d === 2 && ally ? 500 : 0, ally ? "yield" : "save"];
      if (d === 1) return [25 + n * 3 - a.p - (a.b ? 15 : 0), "simple"];
      const broken = a.cards.filter(
        (c) =>
          freq[rank(c)] >= 4 &&
          a.cards.filter((k) => rank(k) === rank(c)).length < 4,
      ).length;
      const cost = broken * 18 + a.as.length * 7 + (a.b ? 48 : 0);
      if (ally) return [-100, "overtake"];
      if (threat && top) return [100 + (lastTry ? 3 : 1) * a.p - cost, "block"];
      if (!top && counts[partner] === n && n <= 3)
        return [90 - a.p - cost, "feed"];
      return [
        22 + 5 * n - a.p - cost,
        cost ? "spend" : n > 1 ? "group" : "low",
      ];
    }
    let scored = all
      .map((a) => ({ a, rate: rate(a) }))
      .sort((x, y) => y.rate[0] - x.rate[0]);
    let [best, alt] = scored;
    return {
      a: best.a,
      reason: scored.length === 1 ? "forced" : best.rate[1],
      alt: alt?.a,
      other: alt?.rate[1],
    };
  }
  function act(g, a, why = null) {
    const i = g.turn,
      v = view(g);
    const legal = choices(v, a.cards).find(
      (x) => x.t === a.t && x.r === a.r && x.extra === a.extra && x.s === a.s,
    );
    if (!legal || g.phase === "end") throw Error("Illegal move");
    const e = {
      seat: i,
      phase: g.phase,
      a: legal,
      why,
      hand: v.hand,
      counts: v.counts,
      top: v.top,
      finish: g.finish.slice(),
    };
    g.events.push(e);
    const give = (from, to, c) => {
      g.hands[from] = g.hands[from].filter((k) => k !== c);
      g.hands[to] = sorted([...g.hands[to], c], g.l);
    };
    if (g.phase === "give") {
      g.gifts.push({ from: i, c: a.cards[0], e });
      if (g.gifts.length < g.pay.length) {
        g.turn = g.pay[g.gifts.length];
        return;
      }
      const dist = (x) => (x.from - g.prior[0] + 4) % 4;
      g.gifts.sort(
        (a, b) =>
          power(rank(b.c), g.l) - power(rank(a.c), g.l) || dist(a) - dist(b),
      );
      g.gifts.forEach((x, j) => {
        x.to = g.prior[j];
        x.e.to = x.to;
        give(x.from, x.to, x.c);
      });
      g.leader = g.gifts[0].from;
      g.turn = g.gifts[0].to;
      g.phase = "return";
      return;
    }
    if (g.phase === "return") {
      const x = g.gifts.find((x) => x.to === i);
      give(i, x.from, a.cards[0]);
      e.to = x.from;
      if (g.gifts[1] && g.gifts[0] === x) g.turn = g.gifts[1].to;
      else {
        g.turn = g.leader;
        g.phase = "play";
      }
      return;
    }
    if (a.t === "pass") g.passes++;
    else {
      g.hands[i] = v.hand.filter((c) => !a.cards.includes(c));
      g.top = { ...legal, seat: i };
      g.passes = 0;
      if (!g.hands[i].length) g.finish.push(i);
      if (
        g.finish.length === 3 ||
        (g.finish.length === 2 && g.finish[0] % 2 === g.finish[1] % 2)
      ) {
        g.finish.push(...seats.filter((k) => !g.finish.includes(k)));
        g.result = advance(g.levels, g.active, g.finish);
        g.phase = "end";
        g.history.push({
          num: g.num,
          deck: g.deck,
          l: g.l,
          active: g.active,
          levels: g.levels,
          events: g.events,
          finish: g.finish,
          result: g.result,
          exempt: g.exempt,
        });
        return;
      }
    }
    if (
      g.passes ===
      4 - g.finish.length - Number(g.hands[g.top.seat].length > 0)
    ) {
      g.turn = g.hands[g.top.seat].length ? g.top.seat : (g.top.seat + 2) % 4;
      e.relay = g.turn;
      g.top = null;
      g.passes = 0;
    } else
      do {
        g.turn = (g.turn + 1) % 4;
      } while (!g.hands[g.turn].length);
  }
  function step(g) {
    let d = policy(view(g), g.bots[g.turn]);
    act(g, d.a, d);
  }
  function simulate(seed, bots) {
    let g = create(seed, bots);
    for (let i = 0; i < 50000; i++) {
      if (g.phase === "end") {
        if (g.result.win !== null) return g;
        next(g);
      } else step(g);
    }
    throw Error("simulation limit");
  }
  return {
    rank,
    suit,
    sorted,
    wild,
    moves,
    choices,
    policy,
    step,
    act,
    advance,
    view,
    create,
    next,
    simulate,
    exchange,
    exchangeCards,
    beats,
  };
})();
if (typeof module !== "undefined") module.exports = G;
