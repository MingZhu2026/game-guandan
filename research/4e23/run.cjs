const G=require('../../engine'), I=require('../4e1/infer.cjs'), truth=require('../4e1/run.cjs'), assert=require('node:assert/strict')
function claims(events){
 const held=[[],[],[],[]]
 for(const {seat,to,cards} of events) for(const face of cards){
  const j=held[seat].indexOf(face)
  if(j>=0)held[seat].splice(j,1)
  if(to!=null)held[to].push(face)
 }
 return held
}
function forecast(v,seats,known,nonce){
 const pool=I.unseen(v), rand=I.stream(nonce)
 const fixed=seats.map(s=>known[s].map(f=>{
  const j=pool.findIndex(c=>c%54===f)
  assert(j>=0)
  return pool.splice(j,1)[0]
 }))
 const p=seats.map(()=>Array(6).fill(0))
 let joint=0
 for(let t=0;t<512;t++){
  for(let i=pool.length-1;i>0;i--){
   const j=Math.floor(rand()*(i+1))
   ;[pool[i],pool[j]]=[pool[j],pool[i]]
  }
  let k=0,clear=true
  seats.forEach((s,i)=>{
   const h=fixed[i].concat(pool.slice(k,k+=v.counts[s]-fixed[i].length))
   const a=I.flags(h,v.l)
   if(s%2!==v.turn%2&&(a[3]||a[4]))clear=false
   a.forEach((x,j)=>p[i][j]+=x/512)
  })
  assert.equal(k,pool.length)
  joint+=+clear/512
 }
 return {p,joint}
}
function history(events,s){
 const a=events.filter(e=>e.seat===s&&e.play)
 const count=f=>a.filter(f).length
 return [a.length,count(e=>!e.cards.length),count(e=>e.lead),count(e=>e.bomb),count(e=>e.wild),
 ...[1,2,3,5].map(n=>count(e=>e.cards.length===n)),count(e=>e.high),count(e=>e.threat&&!e.cards.length),
 ...a.slice(-3).map(e=>e.cards.length).reverse().concat([-1,-1,-1]).slice(0,3)]
}
function measure(g,i,stage){
 const v=G.view(g), seats=[0,1,2,3].filter(s=>s!==v.turn&&v.counts[s])
 const events=g.events.map(({seat,to,phase,a,top})=>({seat,to,cards:a.cards.map(c=>c%54),play:phase==='play',
 lead:!top,bomb:!!a.b,wild:a.cards.some(c=>G.wild(c,v.l)),high:a.p>=13,threat:top&&top.seat%2!==seat%2}))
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
