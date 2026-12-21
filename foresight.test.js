const assert=require('node:assert/strict'),G=require('./engine');
const ref=require("./research/foresight/shape")("Sextra");const reference=(v,e)=>ref.timing(v,e,18);
const vm=require('node:vm'),html=require('fs').readFileSync('index.html','utf8');
const browser=vm.runInNewContext(html.split('<script>')[1].split('const $ = (s) => document.querySelector')[0]+'\nG');
let n=0;
for(let i=0;i<5;i++){
 const g=G.create('release14-'+i,[19,19,19,19]);
 while(g.result?.win==null){
 if(g.phase==='end'){G.next(g);continue;}
 const v=G.view(g),d=G.timing(v,g.events,19);
 assert.deepEqual(d.a,reference(v,g.events).a);
 assert.equal(JSON.stringify(d.a),JSON.stringify(browser.timing(v,g.events,19).a));
 G.act(g,d.a,d);n++;
 }
}
console.log(n,'matching decisions');
