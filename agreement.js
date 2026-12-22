function makeAgreement(G,plan,context,pooled){
function options(v, d, events) {
  const passes = [{}, {}, {}, {}];
  for (const { phase, seat, top, a } of events) {
    if (phase !== "play" || !top || a.cards.length || top.seat % 2 === seat % 2)
      continue;
    passes[seat][top.t] = Math.min(top.p, passes[seat][top.t] || 18);
  }
  if (
    v.phase !== "play" ||
    v.top ||
    v.hand.length <= 3 ||
    d.a.b ||
    d.a.cards.length === v.hand.length ||
    ["setup", "secureExit"].includes(d.reason)
  )
    return [];
  const moves = G.choices(v),
    cost = plan({ ...v, groupPlan: true }, moves);
  const initial = cost({ cards: [] }),
    own = v.hand.length,
    friend = v.counts[(v.turn + 2) % 4],
    next = v.counts[(v.turn + 1) % 4],
    prev = v.counts[(v.turn + 3) % 4];
  const bombs = G.inventory(v.hand, v.l);
  const row = (a) => {
    const n = a.cards.length,
      p = a.p;
    return [
      n,
      p,
      cost(a) - initial,
      +!!a.as.length,
      +a.b,
      +("pairs" === a.t),
      +("plates" === a.t),
      +("run" === a.t),
      +("house" === a.t),
      +(friend === n),
      +(next === n),
      +(prev === n),
      +(p >= 13),
      +(p >= 15),
      +(p <= 7),
    ];
  };
  function details(a) {
    const left = v.hand.filter((c) => !a.cards.includes(c));
    const freq = new Uint8Array(17);
    for (const c of left) freq[G.rank(c)]++;
    const soft = left.filter((c) => G.rank(c) < 13 && G.rank(c) !== v.l);
    const loose = soft.filter((c) => freq[G.rank(c)] === 1);
    const high = left.length - soft.length;
    return [
      G.inventory(left, v.l),
      loose.length,
      loose.filter((c) => G.rank(c) < 8).length,
      high,
      left.length,
      a.extra,
      ...[1, 2, 3].map((i) => passes[(v.turn + i) % 4][a.t] || 18),
      ...[1, 2, 3].map((i) => +(a.p >= (passes[(v.turn + i) % 4][a.t] || 18))),
      +left.some((c) => G.wild(c, v.l)),
      +!!G.moves(left, v.l, null, true).length,
    ];
  }
  const old = row(d.a),
    seen = new Set(),
    state = details(d.a);
  const list = [];
  for (const a of moves) {
    if (a.b || (a.p >= 15 && a.cards.length === 1)) continue;
    const x = row(a);
    if (x[2] > 0.26 || x[2] > old[2] + 0.75) continue;
    if (a.t === d.a.t && a.p === d.a.p && a.extra === d.a.extra) continue;
    const key = [a.t, a.p, x[2].toFixed(3)].join();
    if (seen.has(key)) continue;
    seen.add(key);
    const after = details(a);
    list.push({
      a,
      x: [
        own,
        friend,
        next,
        prev,
        initial,
        bombs,
        ...old,
        ...x,
        ...x.map((e, i) => e - old[i]),
        ...state,
        ...after,
        ...after.map((e, i) => e - state[i]),
        +(d.reason === "lowSingle"),
        +(d.reason === "lowRun"),
        +(a.cards.length > d.a.cards.length),
        +(a.p > d.a.p),
        +(x[2] < old[2]),
        +!!v.finish.length,
      ],
    });
  }
  return list;
}

function trees(m,x){
 let sum=m.bias;
 for(let node of m.trees){
 while(typeof node!=="number")node=node[Math.fround(x[node[0]])<=node[1]?2:3];
 sum+=node;
 }
 return sum;
}
return function choose(v,events,base){
 const stock=a=>G.inventory(v.hand.filter(c=>!a.cards.includes(c)),v.l);
 let best=base,high=0;
 for(const {a,x} of options(v,base,events)){
 const linear=context.b.reduce((s,b,i)=>s+x[i]*b,context.c);
 const gain=Math.min((linear+trees(context,x))/2,trees(pooled,x));
 if(gain>high && stock(a)>=stock(base.a)){
 high=gain;
 best={a,reason:"learnedLead"};
 }
 }
 return best;
};
}
if(typeof module!=="undefined")module.exports=makeAgreement;
