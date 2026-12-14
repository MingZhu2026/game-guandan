from pathlib import Path
from collections import Counter
import sys,json,numpy as np

d=Path(sys.argv[1])
def load(key):
    return [json.loads(line) for line in (d/(key+'.jsonl')).open()]
runs=load('even')+load('odd')
assert len(runs)==3000
assert len({(r['i'],r['a'],r['b']) for r in runs})==3000
wins=np.zeros((100,6,6))
totals=[Counter() for i in range(6)]
seat=np.zeros((6,2),int)
for r in runs:
    i,a,b,w=[r[k] for k in ('i','a','b','winner')]
    assert a!=b and w in (a,b)
    wins[i,w,a+b-w]+=1
    seat[w,int(w==b)]+=1
    for s in r['stats']:
        totals[s['id']].update(s)
mask=~np.eye(6,dtype=bool)
assert np.all((wins+wins.transpose(0,2,1))[:,mask]==2)
rng=np.random.default_rng(462)
boot=rng.multinomial(100,np.ones(100)/100,10000)
def interval(values):
    return np.percentile(boot@values,[2.5,97.5]).tolist()
names=['Always bomb','4F','Selective','Balanced','Patient','Always pass']
out={'deals':sum(r['deals'] for r in runs),'late':sum(r['late'] for r in runs),'rows':[]}
for j,s in enumerate(totals):
    rates=wins[:,j].sum(1)/10
    row=dict(name=names[j],wins=int(wins[:,j].sum()),ci=interval(rates),seat=seat[j].tolist(),use=s['use']/s['eligible'],held=s['held']/s['hands'],armed=s['armed']/s['teams'],raw={k:v for k,v in s.items() if k!='id'},versus=[])
    for k in range(6):
        p=wins[:,j,k]
        row['versus'].append(None if k==j else dict(wins=int(p.sum()),ci=interval(p/2),lost=int(sum(p==0)),split=int(sum(p==1)),swept=int(sum(p==2))))
    out['rows'].append(row)
    print(names[j],row['wins'],row['ci'],*[round(row[k]*100,2) for k in ['use','held','armed']],wins[:,j].sum(0)/2)
print(out['deals'],out['late'])
cases=load('seed13')
assert len(cases)==1001
score=np.array([r['scores'] for r in cases[1:]])
w=(score>0).astype(int)
sample=rng.integers(0,1000,(10000,1000),dtype=np.int32)
scenario=dict(actual=cases[0]['scores'],trials=cases[-1]['trials'],win=w.sum(0).tolist(),steps=score.mean(0).tolist())
for k in [0,2]:
    scenario[str(k)+'minus4']=np.percentile((w[:,k]-w[:,1])[sample].mean(1)*100,[2.5,97.5]).tolist()
out['seed13']=scenario
print(scenario)
(d/'results.json').write_text(json.dumps(out,indent=2)+'\n')
