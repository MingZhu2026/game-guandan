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
  function create(seed, bots = [2, 2, 2, 2]) {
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
      played: seen(g.events),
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
  function baseline(v, d = 2) {
    let all = choices(v),
      { turn, hand, top, counts, l } = v,
      partner = (turn + 2) % 4;
    // Partnership is a shared convention, even for the random player.
    // Respond to the current winning seat, not the original leader.
    if (v.phase === "play" && top?.seat === partner) {
      const finish = all.find((a) => a.cards.length === hand.length);
      const alternative = all.find((a) => a.cards.length);
      if (finish)
        return {
          a: finish,
          reason: "finishPartner",
          alt: pass(),
          other: "yield",
        };
      if (!alternative) return { a: pass(), reason: "forced" };
      return {
        a: pass(),
        reason: counts[partner] === 0 ? "relay" : "yield",
        alt: alternative,
        other: "overtake",
      };
    }
    const random = rng(hand.join(".") + "/" + turn + "/" + (top?.r || 0));
    let threat = counts.some((n, i) => i % 2 !== turn % 2 && n > 0 && n <= 2);
    const freq = range(17).map(() => 0);
    hand.forEach((c) => freq[rank(c)]++);
    const lastTry = v.levels[v.active] === 16;
    // Value physical wild hearts, including when played at face value.
    const wilds = hand.filter((c) => wild(c, l)).length;
    const hasReserve = d === 2 && v.phase === "play" && wilds > 0;
    const natural = freq.slice();
    natural[l] -= wilds;
    const ordinary = all.some(
      (a) => a.cards.length && !a.b && !a.cards.some((c) => wild(c, l)),
    );
    const emergency = threat && top;
    const holdWild =
      hasReserve && !emergency && (top || ordinary || all.some((a) => a.b));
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
      if (!n) return [0, "save"];
      if (d === 1) return [25 + n * 3 - a.p - (a.b ? 15 : 0), "simple"];
      const used = a.cards.filter((c) => wild(c, l)).length;
      // Keep a wild for bombs unless going out, blocking an imminent finish
      // or left with no alternative on lead. A pass is a legal alternative.
      if (used && !a.b && holdWild) return [-300, "wildCost"];
      const rest = hand.length - n;
      if (
        rest <= 6 &&
        (a.b || !top) &&
        moves(
          hand.filter((c) => !a.cards.includes(c)),
          l,
          null,
          true,
        ).length
      )
        return [220 + (a.b ? 30 : 0) + a.p, "setup"];
      let damage = 0;
      for (const c of a.cards) {
        if (wild(c, l)) continue;
        const r = rank(c);
        const size = natural[r];
        if (a.t === "bomb" && r === a.r) continue;
        if (size >= 4) damage += 28;
        else if (size === 3 && wilds && r <= 14) damage += 14;
        else if (size === 2 && wilds === 2 && r <= 14) damage += 5;
        else if (size > 1 && a.t === "one") damage += 6;
      }
      if (emergency) {
        return [
          125 +
            (lastTry ? 3 : 1) * a.p -
            damage * 0.5 -
            (a.b ? 14 : 0) -
            (a.b ? 0 : used * 55),
          used && !a.b ? "wildStop" : "block",
        ];
      }
      if (a.b) {
        const take = top && top.seat % 2 !== turn % 2 && counts[top.seat] <= 5;
        return [
          (take ? 52 : top ? -12 : 8) -
            damage -
            a.b * 0.85 -
            a.p * 0.25 -
            used * 2,
          take ? "bombStop" : "bomb",
        ];
      }
      if (!v.eightCard && !top && counts[partner] === n && n <= 3)
        return [90 - a.p - damage * 2, "feed"];
      return [
        22 + 5 * n - a.p - damage,
        damage ? "split" : n > 1 ? "group" : "low",
      ];
    }
    let scored = all
      .map((a) => ({ a, rate: rate(a) }))
      .sort((x, y) => y.rate[0] - x.rate[0]);
    let [best, alt] = scored;
    if (
      holdWild &&
      !best.a.b &&
      !best.a.cards.some((c) => wild(c, l)) &&
      scored.some((x) => x.rate[1] === "wildCost") &&
      ["low", "group", "save"].includes(best.rate[1])
    )
      best.rate[1] = "reserve";
    // Record the actual rejected substitute and a concrete remaining bomb
    // for review without disclosing another seat's cards during play.
    let reserve;
    if (best.rate[1] === "reserve") {
      const left = hand.filter((c) => !best.a.cards.includes(c));
      const bomb = moves(left, l)
        .filter((a) => a.b && a.as.length)
        .sort((a, b) => b.b - a.b || b.p - a.p)[0];
      reserve = { wilds, bomb };
      alt = scored
        .filter((x) => x.rate[1] === "wildCost")
        .sort((x, y) => y.a.cards.length - x.a.cards.length)[0];
    }
    return {
      reserve,
      a: best.a,
      reason: scored.length === 1 ? "forced" : best.rate[1],
      alt: alt?.a,
      other: alt?.rate[1],
    };
  }
  // Cost of shedding the hand assuming repeated access to the lead.
  // Strong groups can often recover control, so charge less for them.
  function cost(a) {
    if (a.b) return -0.45;
    if (a.p >= 15) return 0.18;
    if (a.p >= 13) return 0.65;
    return 1;
  }

  function plan(v, leads) {
    const bits = new Int32Array(108);
    v.hand.forEach((c, i) => (bits[c] = 1 << i));
    const mask = (a) => a.cards.reduce((m, c) => m | bits[c], 0);
    const groups = v.hand.map(() => []);
    const full = (1 << v.hand.length) - 1;
    for (const a of leads) {
      const m = mask(a);
      const penalty = !v.groupPlan ? 0 : a.t === "three" ? 0.164 :
        (a.t === "pairs" || a.t === "plates") ? 0.225 : 0;
      groups[31 - Math.clz32(m & -m)].push({ m, value: cost(a) + penalty });
    }
    // Every partition has exactly one group holding its first remaining card.
    // Bound search on dense hands. Singles provide a feasible fallback.
    const memo = new Map([[0, 0]]);
    function solve(m) {
      const cached = memo.get(m);
      if (cached !== undefined) return cached;
      let best = Infinity;
      for (const g of groups[31 - Math.clz32(m & -m)]) {
        if ((m & g.m) !== g.m) continue;
        best = Math.min(best, g.value + solve(m ^ g.m));
        if (memo.size >= 2500) break;
      }
      memo.set(m, best);
      return best;
    }
    return (a) => solve(full ^ mask(a));
  }

  function planner(v, d = 2) {
    const base = baseline(v, d);
    if (
      d !== 2 ||
      v.phase !== "play" ||
      !base.a.cards.length ||
      base.a.cards.length === v.hand.length ||
      [
        "finishPartner",
        "setup",
        "block",
        "wildStop",
        "feed",
        "bombStop",
        "forced",
      ].includes(base.reason)
    )
      return base;
    const candidates = choices(v).filter(
      (a) => a.cards.length && (a.b || !a.cards.some((c) => wild(c, v.l))),
    );
    if (candidates.length < 2) return base;
    const remaining = plan(v, v.top ? moves(v.hand, v.l) : choices(v));
    function score(a) {
      return remaining(a) - (v.favorRuns && !v.top && a.t === "run" ? 0.52 : 0) + (a.b ? 1.8 + a.b * 0.04 : a.p * 0.036);
    }
    let best = base.a,
      value = score(best);
    for (const a of candidates) {
      const x = score(a);
      if (x < value - 1e-8) {
        value = x;
        best = a;
      }
    }
    if (best === base.a) return base;
    return {
      a: best,
      reason: "plan",
      alt: base.a,
      other: base.reason,
      remaining: remaining(best),
      alternative: remaining(base.a),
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
  const deck = Array.from({ length: 108 }, (_, c) => c);
  const weights = { control: 0.42, threats: 0.025, bomb: 0.3, wild: 0.16 };
  // Only expose physical cards that left hands through public plays.
  function seen(events) {
    const played = [];
    for (const e of events)
      if (e.phase === "play") for (const c of e.a.cards) played.push(c);
    return played;
  }
  function count(v, played) {
    const used = new Uint8Array(108);
    for (const c of [...played, ...v.hand]) {
      if (used[c] || !Number.isInteger(c) || c < 0 || c >= 108)
        throw Error("invalid card history");
      used[c] = 1;
    }
    const pool = deck.filter((c) => !used[c]);
    if (pool.length + v.hand.length !== v.counts.reduce((x, y) => x + y))
      throw Error("incomplete history");
    const faces = new Uint8Array(54),
      ranks = new Uint8Array(17);
    for (const c of pool) {
      faces[c % 54]++;
      ranks[G.rank(c)]++;
    }
    return {
      pool,
      faces,
      ranks,
      wilds: pool.filter((c) => G.wild(c, v.l)).length,
    };
  }
  function threats(v, m) {
    // Pool includes partner. An impossible pooled reply is impossible for any seat.
    const max = Math.max(...v.counts.map((n, i) => (i === v.turn ? 0 : n)));
    const bombs = [],
      powers = {};
    for (const a of G.moves(m.pool, v.l)) {
      if (a.cards.length > max) continue;
      if (a.b) bombs.push(a);
      else (powers[a.t] ??= new Set()).add(a.p);
    }
    return (a) => ({
      higher: [...(powers[a.t] || [])].filter((p) => p > a.p).length,
      bombPossible: bombs.some((b) => G.beats(b, a)),
      unseenWilds: m.wilds,
      unseen: m.pool.length,
    });
  }
  function counting(v, played) {
    const base = planner(v);
    if (
      v.phase !== "play" ||
      v.top?.seat === (v.turn + 2) % 4 ||
      base.a.cards.length === v.hand.length ||
      v.hand.length > 12
    )
      return base;
    const m = count(v, played);
    const moves = G.choices(v).filter((a) => a.cards.length);
    if (!moves.length) return base;
    const info = threats(v, m);
    // Reopen wildcard choices and passes only for a provable two-play exit.
    for (const a of moves) {
      const t = info(a);
      if (t.higher || t.bombPossible) continue;
      const left = v.hand.filter((c) => !a.cards.includes(c));
      if (G.moves(left, v.l, null, true).length) {
        if (same(a, base.a)) return base;
        return {
          a,
          reason: "secureExit",
          alt: base.a,
          other: base.reason,
          evidence: t,
        };
      }
    }
    if (
      !base.a.cards.length ||
      ["setup", "feed", "block", "bombStop", "wildStop", "forced"].includes(
        base.reason,
      )
    )
      return base;
    const candidates = moves.filter(
      (a) => a.b || !a.cards.some((c) => G.wild(c, v.l)),
    );
    if (candidates.length < 2) return base;
    const remaining = plan(v, v.top ? G.moves(v.hand, v.l) : G.choices(v));
    function score(a) {
      const t = info(a);
      const price = remaining(a) - (v.favorRuns && !v.top && a.t === "run" ? 0.52 : 0) + (a.b ? 1.8 + a.b * 0.04 : a.p * 0.036);
      const scarcity =
        a.cards.some((c) => G.wild(c, v.l)) && !m.wilds ? weights.wild : 0;
      return (
        price +
        scarcity +
        weights.threats * t.higher -
        (t.higher === 0 ? weights.control : 0) -
        (a.b && !t.bombPossible ? weights.bomb : 0)
      );
    }
    let best = base.a,
      value = score(best);
    for (const a of candidates) {
      const x = score(a);
      if (x < value - 1e-8) {
        best = a;
        value = x;
      }
    }
    if (same(best, base.a)) return base;
    return {
      a: best,
      reason: "count",
      alt: base.a,
      other: base.reason,
      evidence: info(best),
      alternative: info(base.a),
    };
  }
  function same(a, b) {
    return (
      a.t === b.t &&
      a.r === b.r &&
      a.extra === b.extra &&
      a.s === b.s &&
      a.cards.join() === b.cards.join()
    );
  }

  // An opponent acts immediately after us. Consider taking partner's
  // trick only for a provable two-play exit against a possible finish.
  function cover(v, base) {
    const next = v.counts[(v.turn + 1) % 4];
    if (base.reason !== "yield" || !v.played || v.hand.length > 12 ||
        next < 1 || next > 3 || next !== v.top.cards.length) return base;
    const memory = count(v, v.played);
    if (!G.moves(memory.pool, v.l).some(a =>
      a.cards.length === next && G.beats(a, v.top))) return base;
    const info = threats(v, memory);
    for (const a of G.choices(v)) {
      if (!a.cards.length) continue;
      const t = info(a);
      if (t.higher || t.bombPossible) continue;
      const left = v.hand.filter(c => !a.cards.includes(c));
      if (G.moves(left, v.l, null, true).length)
        return {a, reason: "coverExit", alt: base.a, other: base.reason, evidence: t};
    }
    return base;
  }

  // If the lead is lost, the higher single has more ways to finish in reply.
  function saveHigh(v, d) {
    if (v.top || v.hand.length !== 2 || d.reason !== "setup" ||
        d.a.t !== "one" || !v.played ||
        v.counts.some((n,i) => n === 1 && i%2 !== v.turn%2)) return d;
    const low = G.choices(v).find(a => a.t === "one" && a.p < d.a.p);
    if (!low) return d;
    const risk = threats(v, count(v, v.played))(d.a);
    if (!risk.higher && !risk.bombPossible) return d;
    return {a:low, reason:"saveHigh", alt:d.a, other:d.reason};
  }

  function policy(v, d = 2) {
    // Legacy test fixtures without public history can still use the planner.
    return d === 2 && v.played ? counting(v, v.played) : planner(v, d);
  }
  function step(g) {
    const level = g.bots[g.turn];
    const d = level >= 4 ? G.timing(view(g), g.events, level)
      : level === 3 ? Learned.policy(g) : policy(view(g), level);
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
    cover,
    saveHigh,
    seen,
    step,
    act,
    advance,
    view,
    create,
    next,
    simulate,
    exchange,
    makeLeadPolicy: factory => factory(G,plan),
    exchangeCards,
    beats,
  };
})();
if (typeof module !== "undefined") module.exports = G;
const Learned = typeof module !== 'undefined'
  ? require('./learned')(G,require('./research/4e1/infer.cjs'),require('./sampling'),require('./models'))
  : makeLearned(G,makeInference(G),sampling,learnedTrees);
G.learned=Learned;

let agreement;
let timingModel, dynamic, lowPolicy;
function dynamicTiming() {
  return dynamic ??= typeof module !== "undefined"
    ? require("./research/4f2b/dynamic")(G, require("./research/4f2b/inventory.cjs"))
    : makeDynamic(G,makeInventory(G));
}
G.inventory = (hand, level) => dynamicTiming().inventory(hand, level);
// Combined decides when to bomb first. Avoid stranding a natural singleton.
function intactBomb(v, d) {
  const a = d.a;
  if (a.t !== "bomb" || a.as.length) return d;
  const left = v.hand.filter(c => !a.cards.includes(c));
  const extra = left.filter(c => G.rank(c) === a.r && !G.wild(c, v.l));
  if (extra.length !== 1) return d;
  const rest = left.filter(c => c !== extra[0]);
  if (rest.length && G.moves(left, v.l, null, true).length) return d;
  if (G.inventory(rest, v.l) < G.inventory(left, v.l)) return d;
  const full = G.choices(v).find(m => m.t === "bomb" && m.r === a.r &&
    m.b === a.b + 1 && !m.as.length);
  if (!full) return d;
  return {a: full, reason: "intactBomb", alt: a, other: "splitBomb"};
}
G.timing = (v, events, level = 4) => {
  if (level === 20) return G.timing({...v, agreedLead:true}, events, 19);
  if (level === 19) return G.timing({...v, groupPlan:true}, events, 18);
  if (level === 18) {
    let base = G.timing({...v, favorRuns:true}, events, 17);
    if (v.phase !== "play") return base;
    if (v.agreedLead && !v.top) {
      agreement ??= G.makeLeadPolicy((game, plan) => typeof module === "undefined"
        ? makeAgreement(game, plan, contextModel, pooledModel)
        : require("./agreement")(game, plan, require("./research/coordination/context.json"), require("./research/coordination/pooled.json")));
      base = agreement(v, events, base);
    }
    const sample = typeof module === "undefined" ? searchSample : require("./research/initiative/sample");
    const duel = typeof module === "undefined" ? searchDuel : require("./research/initiative/duel");
    const searchView = v.agreedLead ? {...v, groupPlan:false, agreedLead:false} : v;
    return duel(searchView, sample(searchView, base, events, "Mteamfit"));
  }
  // Reuse Combined's planner and safeguards with the two VU丙 changes.
  if (level === 17) return G.timing({...v, eightCard:true}, events, 16);
  if (level >= 14 && level <= 16) {
    lowPolicy ??= (typeof module !== "undefined" ? require("./research/low/strategy") : makeLow)(G);
    const base = G.timing(v, events, 11);
    const choice = lowPolicy.choose(v, level === 16 ? G.cover(v, base) : base, level - 13);
    return level === 16 ? G.saveHigh(v, intactBomb(v, choice)) : choice;
  }
  timingModel ??= typeof module !== "undefined"
    ? require("./research/4f/timing.cjs") : makeTiming(G);
  const d = timingModel.decide(v, G.policy(v, 2), () => Learned.visible(events, v.l));
  if (d.delta == null || level === 4) return d;
  if (level >= 10 && level <= 13) {
    const id = ["15/0","15/10","15/-10","last"][level-10];
    // Only adjust bomb vs pass. Immediate threats and exit plays still override.
    const margin = v.eightCard ? (v.counts[v.top.seat] > 8 ? -0.28 : 0.15) : 0;
    const decision = margin ? {...d, delta:d.delta + margin} : d;
    const {use,threat,exit} = dynamicTiming().choose(v,decision,id);
    const choice = use === !!d.a.b ? d : { ...d, a:d.alt, alt:d.a, changed:!d.changed };
    return {...choice, style:v.eightCard ? 17 : level, threat, exit};
  }
  const threshold = [ -Infinity, 0.15, 0.27, 0.45, Infinity ][level - 5];
  if (threshold === undefined) throw Error("Unknown timing strategy");
  if ((d.delta > threshold) === !!d.a.b) return d;
  return { ...d, a: d.alt, alt: d.a, changed: !d.changed };
};
