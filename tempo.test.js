const assert=require('node:assert/strict');
const G=require('./engine'), variant=require('./research/tempo/variants');
const frozen=variant('V'), candidate=variant('VU丙');
let turns=0;
const sizes=new Set();
for(let i=0;i<12;i++){
  const g=G.create('tempo-finish-'+i,[17,16,4,2]);
  while(g.result?.win==null){
    if(g.phase==='end'){G.next(g);continue;}
    const v=G.view(g),id=g.bots[g.turn];
    const next=G.timing(v,g.events,17);
    assert.deepEqual(next.a,candidate.timing(v,g.events,16).a);
    if(next.style===17)sizes.add(v.counts[v.top.seat]);
    if(id!==17)assert.deepEqual(id===2?G.policy(v,2).a:G.timing(v,g.events,id).a,
      id===2?frozen.policy(v,2).a:frozen.timing(v,g.events,id).a);
    G.step(g);
    turns++;
  }
}
assert(sizes.has(8)&&sizes.has(9));
console.log('Matched reference decisions',turns);
