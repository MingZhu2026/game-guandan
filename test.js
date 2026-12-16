const G = require("./engine"),
  assert = require("node:assert/strict");
const wild = 39,
  card = (r, s = 0) => 13 * s + r - 2;
const pair = (r) => [card(r), card(r, 1)];
const exact = (h, l = 2) => G.moves(h, l, null, true);
let houses = exact([...pair(7), ...pair(9), wild]).filter(
  (a) => a.t === "house",
);
assert.deepEqual(
  houses.map((a) => [a.r, a.extra]),
  [
    [7, 9],
    [9, 7],
  ],
);
assert(G.beats(houses[1], houses[0]));
assert.equal(exact([wild, 52]).length, 0);
assert.equal(exact([wild, 93, 52, 106]).length, 0);
const run = (rs) => rs.map((r, i) => card(r, i % 2));
assert.equal(exact(run([14, 2, 3, 4, 5]))[0].p, 5);
assert.equal(exact(run([12, 13, 14, 2, 3])).length, 0);
assert.equal(exact([...pair(14), ...pair(2), ...pair(3)])[0].t, "pairs");
assert.equal(
  exact([...pair(3), ...pair(4), card(3, 2), card(4, 2)])[0].t,
  "plates",
);
const same = [
  ...pair(7),
  card(7, 2),
  card(7, 3),
  card(7) + 54,
  card(7, 1) + 54,
];
const bombs = [
  same.slice(0, 4),
  same.slice(0, 5),
  [3, 4, 5, 6, wild],
  same,
  [52, 53, 106, 107],
].map((h) => exact(h).find((a) => a.b));
for (let i = 1; i < bombs.length; i++) {
  assert(G.beats(bombs[i], bombs[i - 1]));
  assert(!G.beats(bombs[i], bombs[i]));
}
assert.equal(bombs[2].s, 0);
const adv = G.advance;
assert.deepEqual(adv([13, 8], 0, [0, 2, 1, 3]).next, [14, 8]);
for (let n = 14; n <= 16; n++) {
  assert.equal(adv([n, 14], 0, [2, 1, 0, 3]).win, 0);
  assert.deepEqual(adv([n, 14], 0, [0, 1, 3, 2]).next, [
    n === 16 ? 2 : n + 1,
    14,
  ]);
  assert.deepEqual(adv([n, 14], 1, [0, 2, 1, 3]).next, [n, 15]);
}
assert.deepEqual(adv([16, 5], 0, [1, 3, 0, 2]).next, [2, 8]);
assert(G.exchange([[], [], [], [53, 107]], [0, 1, 2, 3]).exempt);
assert(G.exchange([[], [53], [], [107]], [0, 2, 1, 3]).exempt);
assert.deepEqual(
  G.exchangeCards({ hand: [wild, 12, 11], l: 2, phase: "give" }),
  [12],
);
assert.deepEqual(
  G.exchangeCards({ hand: [wild, 12, 8], l: 2, phase: "return" }),
  [8],
);
const x = G.create("relay");
Object.assign(x, { hands: [[3], [5], [6], [7]], turn: 0 });
const play = (g, h) => G.act(g, G.choices(G.view(g), h)[0]);
play(x, [3]);
play(x, []);
play(x, []);
play(x, []);
assert.equal(x.turn, 2);
assert.equal(x.top, null);
play(x, [6]);
assert.equal(x.phase, "end");
assert.equal(x.result.next[0], 5);
let count = 0,
  deals = 0;
for (let seed = 0; seed < 12; seed++) {
  const g = G.create(seed, [0, 1, 2, 2]);
  while (true) {
    if (g.phase === "end") {
      deals++;
      if (g.result.win !== null) break;
      G.next(g);
    }
    const v = G.view(g);
    assert(!("hands" in v || "seed" in v || "deck" in v));
    const d = G.policy(v, g.bots[g.turn]);
    if (d.alt)
      assert(
        G.choices(v, d.alt.cards).some(
          (a) => a.t === d.alt.t && a.r === d.alt.r,
        ),
      );
    G.act(g, d.a, d);
    const all = g.hands
      .flat()
      .concat(
        g.events.filter((e) => e.phase === "play").flatMap((e) => e.a.cards),
      );
    assert.equal(all.length, 108);
    assert.equal(new Set(all).size, 108);
    if (++count > 100000) throw Error("runaway");
  }
  const replay = G.create(seed, g.bots);
  for (const r of JSON.parse(JSON.stringify(g.history))) {
    if (replay.phase === "end") G.next(replay);
    for (const e of r.events) G.act(replay, e.a, e.why);
    assert.deepEqual(replay.result, r.result);
    assert.deepEqual(replay.finish, r.finish);
  }
}
console.log({ deals, count });
// Tied double tribute goes to the payer nearest first counterclockwise.
{
  const g = G.create("tribute");
  Object.assign(g, {
    phase: "give",
    turn: 3,
    prior: [0, 2, 3, 1],
    pay: [3, 1],
    hands: [[2], [12], [3], [25]],
  });
  play(g, [25]);
  play(g, [12]);
  assert.equal(g.gifts[0].from, 1);
  assert.deepEqual(g.hands[0], [12, 2]);
  play(g, [2]);
  play(g, [3]);
  assert.equal(g.turn, 1);
  assert.equal(g.phase, "play");
}

// Two independent player-perspective positions from deal 2 of 6663900.
{
  const first = {
    phase: "play",
    turn: 2,
    active: 0,
    levels: [3, 2],
    l: 3,
    counts: [20, 20, 17, 9],
    hand: [40, 94, 51, 104, 37, 65, 63, 62, 87, 20, 74, 7, 45, 99, 32, 19, 84],
    top: {
      t: "pair",
      r: 13,
      cards: [50, 91],
      as: [],
      extra: 0,
      s: -1,
      b: 0,
      p: 13,
      seat: 1,
    },
  };
  const second = {
    ...first,
    hand: first.hand.filter((c) => c !== 40 && c !== 51),
    counts: [20, 20, 15, 9],
    top: null,
  };
  const pass = G.policy(first),
    lead = G.policy(second);
  assert.equal(pass.a.t, "pass");
  assert.equal(pass.reserve.bomb.b, 6);
  assert.deepEqual(lead.a.cards, [84]);
  assert.equal(lead.reason, "reserve");
  for (const cards of [
    [45, 99, 32, 19],
    [87, 20, 74, 7],
    [104, 37, 65, 94],
  ]) {
    assert(
      G.moves(
        second.hand.filter((c) => !lead.a.cards.includes(c)),
        3,
      ).some(
        (a) =>
          a.b &&
          a.cards.length === 4 &&
          cards.every((c) => a.cards.includes(c)),
      ),
    );
  }
  const out = G.policy({ ...first, hand: [40, 51] });
  assert.equal(out.reason, "finish");
  assert.equal(out.a.r, 14);
  assert.equal(
    G.policy({ ...first, hand: [40, 51, 84], counts: [20, 1, 3, 9] }).reason,
    "wildStop",
  );
  assert.equal(
    G.policy({ ...first, top: { ...first.top, seat: 0 } }).a.t,
    "pass",
  );
}

// The current top play, not the original lead, controls partner etiquette.
for (const difficulty of [0, 1, 2])
  for (let turn = 0; turn < 4; turn++) {
    const partner = (turn + 2) % 4;
    const top = { ...exact([1])[0], seat: partner };
    const v = {
      turn,
      phase: "play",
      l: 2,
      top,
      counts: [5, 5, 5, 5],
      hand: [2, 15, 28, 41, 9],
      active: 0,
      levels: [16, 2],
    };
    v.counts[(turn + 1) % 4] = 1;
    const pick = G.policy(v, difficulty);
    assert.equal(pick.a.t, "pass");
    assert.equal(pick.reason, "yield");
    assert(G.choices(v).some((a) => a.b));
    assert.equal(
      G.policy({ ...v, hand: [9] }, difficulty).reason,
      "finishPartner",
    );
    assert.equal(
      G.policy({ ...v, hand: [2, 15, 28, 41] }, difficulty).a.t,
      "bomb",
    );
    assert.equal(
      G.policy(
        { ...v, top: { ...top, p: 17, r: 16 }, hand: [2, 9] },
        difficulty,
      ).reason,
      "forced",
    );
    v.counts[partner] = 0;
    assert.equal(G.policy(v, difficulty).reason, "relay");
    const rival = { ...v, top: { ...top, seat: (turn + 1) % 4 } };
    assert(
      !["yield", "relay", "finishPartner"].includes(
        G.policy(rival, difficulty).reason,
      ),
    );
  }

// The 4A control split this straight flush. The planner keeps it.
{
  const v = {
    phase: "play", turn: 3, active: 0, levels: [6, 2], l: 6,
    counts: [27, 27, 21, 9], top: null,
    hand: G.sorted([55, 2, 3, 4, 5, 74, 10, 24, 50], 6),
  };
  const d = G.policy(v);
  assert.equal(d.reason, "plan");
  assert.equal(d.a.r, 9);
  assert.equal(d.alt.r, 3);
  assert(d.remaining < d.alternative);
}

// Public counts reset each deal. Reconstruct the same evidence for review.
{
  const g = G.create("gd4d1-audit-1", [2, 2, 2, 2]);
  const reasons = new Set();
  while (g.result?.win == null) {
    if (g.phase === "end") {
      G.next(g);
      assert.deepEqual(G.view(g).played, []);
      continue;
    }
    const v = G.view(g);
    const d = G.policy(v);
    if (d.evidence) {
      reasons.add(d.reason);
      assert.equal(d.evidence.unseen, 108 - v.played.length - v.hand.length);
      if (d.reason === "secureExit") {
        assert(!d.evidence.bombPossible && !d.evidence.higher);
        for (const [i, h] of g.hands.entries())
          if (i !== v.turn) assert.equal(G.moves(h, v.l, d.a).length, 0);
      }
    }
    G.step(g);
  }
  assert(reasons.has("count") && reasons.has("secureExit"));
  for (const r of g.history)
    r.events.forEach((e, i) => {
      const v = { ...e, l: r.l, levels: r.levels, active: r.active,
        turn: e.seat, played: G.seen(r.events.slice(0, i)) };
      assert.deepEqual(G.policy(v), e.why);
    });
}

// Seed 3, deal 3. Only the pooled unseen cards are available to the Advisor.
{
  const decide = (hand, pool, n = 1, lead = [67]) => {
    const played = Array.from({length:108}, (_,i)=>i)
      .filter(c=>!hand.includes(c) && !pool.includes(c));
    const top = {...G.moves(lead,3,null,true)[0],seat:2};
    const v = {turn:0,phase:"play",l:3,active:1,levels:[5,3],finish:[3],
      counts:[hand.length,n,pool.length-n,0],hand,played,top};
    return G.timing(v,[],16);
  };
  const pool = [1,100,61,59];
  const d = decide([53,51,12],pool);
  assert.equal(d.reason,"coverExit");
  assert.deepEqual(d.a.cards,[53]);
  assert.equal(decide([53,51,12],pool,2).reason,"yield");
  assert.equal(decide([53,51,11],pool).reason,"yield");
  assert.equal(decide([52,51,12],[53,100,61,59]).reason,"yield");
  assert.equal(decide([53,51,12],[6,100,61,59],1,[25]).reason,"yield");
  assert.equal(decide([53,107,12],[1,14,61,59],2,[67,0]).reason,"coverExit");
}

// Seed 3285100, deal 2. Reconstruct only public plays and Lin's own hand.
{
  const hand = [83,3,104,37,11,65,35,89,88,62,87,61,99,32,86,19,6,30,84,17,71,4,14,68];
  const counts = [27,27,27,27], events = [];
  let top = null;
  for (const c of [2,18,null,null,36,16,null,null,52,107,null,null]) {
    const seat = (2+events.length)%4;
    const a = c===null ? {t:"pass",cards:[]} : G.moves([c],5)[0];
    events.push({seat,phase:"play",a,top,counts:counts.slice()});
    if (c!==null) {
      counts[seat]--;
      top = {...a,seat};
    }
  }
  const v = {turn:2,phase:"play",l:5,active:0,levels:[5,2],finish:[],
    hand,played:G.seen(events),counts,top};
  const d = G.timing(v,events,16);
  assert.equal(d.reason,"intactBomb");
  assert.equal(d.a.b,5);
  assert.deepEqual(d.a.cards,hand.filter(c=>G.rank(c)===6));
  assert.equal(G.timing(v,events,11).a.b,4);
  assert.equal(d.alt.b,4);
}

// Seed 5, deal 4. Mei has two singles and the lead.
{
  const v = {
    turn:3,phase:"play",l:4,top:null,active:0,levels:[4,4],finish:[],
    hand:[66,46],counts:[21,23,11,2],
    played:[27,56,96,58,31,47,102,49,91,92,26,13,67,41,85,86,87,88,35,
      55,70,104,82,107,99,19,73,6,1,2,52,39,93,80,0,90,23,77,10,89,
      76,103,36,24,11,28,15,50,37,65,95]
  };
  const d = G.timing(v,[],16);
  assert.equal(d.reason,"saveHigh");
  assert.equal(d.a.r,9);
  assert.equal(d.alt.r,14);
  assert.equal(G.timing({...v,counts:[1,23,11,2],played:v.played.concat(
    Array.from({length:108},(_,i)=>i).filter(c=>!v.played.includes(c)&&!v.hand.includes(c)).slice(0,20)
  )},[],16).a.r,14);
  // No higher cards or bombs possible.
  const safe = {...v,hand:[53,46],counts:[2,2,2,2],
    played:Array.from({length:108},(_,i)=>i).filter(c=>![53,46,0,1,2,3,4,5].includes(c))};
  assert.equal(G.timing(safe,[],16).a.r,16);
}
