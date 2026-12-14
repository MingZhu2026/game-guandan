const G=require('../../engine'), I=require('../4e1/infer.cjs'), truth=require('../4e1/run.cjs'), assert=require('node:assert/strict')
const {claims,forecast,history,visible}=require("../../sampling")(G,I)
function measure(g,i,stage){
 const v=G.view(g), seats=[0,1,2,3].filter(s=>s!==v.turn&&v.counts[s])
 const events=visible(g.events,v.l)
 const known=claims(events),nonce=100*i+10*g.num+stage
 const u=forecast(v,seats,[[],[],[],[]],nonce)
 const o=forecast(v,seats,known,nonce)
 if(g.num===1)assert.deepEqual(o,u)
 const hist=seats.map(s=>history(events,s))
 const sizes=seats.map(s=>v.counts[s])
 const fixed=seats.map(s=>known[s].length)
 const certain=seats.map(s=>{const a=I.flags(known[s],v.l);return [+!!a[4],+(a[3]||a[4])]})
 for(const s of [0,1,2,3]){
  const h=g.hands[s].map(c=>c%54)
  for(const f of known[s]){assert(h.includes(f));h.splice(h.indexOf(f),1)}
 }
 const actual=seats.map(s=>truth(g.hands[s],v.l))
 const joint=+seats.every((s,j)=>s%2===v.turn%2||!(actual[j][3]||actual[j][4]))
 return {i,deal:g.num,stage,turn:v.turn,seats,sizes,fixed,certain,hist,u,o,actual,joint}
}
assert.deepEqual(claims([{seat:1,to:2,cards:[4]},{seat:3,cards:[4]}])[2],[4])
assert.deepEqual(claims([{seat:1,to:2,cards:[4]},{seat:2,cards:[4]}])[2],[])
for(let i=1;i<=600;i++){
 const g=G.create('gd4e1-v1-'+i,[2,2,2,2])
 for(let deal=1;deal<=2;deal++){
  if(deal===2)G.next(g)
  let stage=0
  while(g.phase!=='end'){
   if(g.phase==='play'&&g.hands.flat().length<=[108,48,18][stage])console.log(JSON.stringify(measure(g,i,stage++)))
   G.step(g)
  }
 }
}
