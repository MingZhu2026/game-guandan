"""Run with the folder containing positions.jsonl. Requires NumPy."""
import sys,json
from pathlib import Path
import numpy as np

root=Path(sys.argv[1])
rows=[json.loads(s) for s in (root/'positions.jsonl').read_text().splitlines()]
assert len(set((r['i'],r['deal'],r['stage']) for r in rows))==len(rows)
assert {(r['i'],r['deal']) for r in rows if not r['stage']}=={(i,d) for i in range(1,301) for d in [1,2]}
names=['Big joker','Wild','Higher single','Higher pair','Any bomb','One-play finish','Neither opponent can beat KK']
obs=[]
errors=[[],[],[],[]]
for r in rows:
    tag=[r['i'],r['deal'],r['stage']]
    for i,y in enumerate(r['actual']):
        ref=r['exact'][i]+(r['extra'][i] or [])
        for k,val in enumerate(y):
            pred=r['exact'][i][k] if k<4 else r['samples'][-1]['p'][i][k]
            obs.append(tag+[k,pred,val])
            if k<len(ref):
                for a,s in enumerate(r['samples']):
                    errors[a].append([k,ref[k],abs(s['p'][i][k]-ref[k])])
    obs.append(tag+[6,r['samples'][-1]['joint'],r['joint']])
seed,deal,stage,question,p,y=np.array(obs).T
assert np.all((p>=0)&(p<=1))
boot=np.random.default_rng(411).multinomial(300,np.full(300,1/300),size=2000)
def scores(mask):
    pred=p[mask]; actual=y[mask]; diff=actual-pred
    ix=seed[mask].astype(int)-1
    totals=boot@np.bincount(ix,weights=diff,minlength=300)
    ns=boot@np.bincount(ix,minlength=300)
    interval=np.quantile(totals[ns>0]/ns[ns>0],[.025,.975])
    q=pred.clip(1e-6,1-1e-6)
    bins=[]
    for b in range(10):
        take=np.minimum(9,(10*pred).astype(int))==b
        if take.any():bins.append([b,int(take.sum()),pred[take].mean(),actual[take].mean()])
    return dict(n=len(pred),forecast=pred.mean(),actual=actual.mean(),gap=diff.mean(),ci=list(interval),brier=(diff**2).mean(),logloss=-np.mean(actual*np.log(q)+(1-actual)*np.log(1-q)),bins=bins)
groups={}
for label,sel in [('All',seed>0),('Opening 1',(stage==0)&(deal==1)),('Opening 2',(stage==0)&(deal==2)),('Middle',stage==1),('Late',stage==2),('Late 1',(stage==2)&(deal==1)),('Late 2',(stage==2)&(deal==2))]:
    groups[label]={name:scores(sel&(question==k)) for k,name in enumerate(names)}
    if label not in ('Late 1','Late 2'):
        print(label,' '.join('%0.1f/%0.1f'%(100*v['forecast'],100*v['actual']) for v in groups[label].values()))
def timing(t):return list(np.quantile(t,[.5,.95]))
perf={'exact':timing([r['ms'] for r in rows])}
for a,n in enumerate([32,128,512,2048]):
    k,q,err=np.array(errors[a]).T
    perf[n]=dict(ms=timing([r['samples'][a]['ms'] for r in rows]),mae=err[k<4].mean(),interior=err[(k<4)&(q>0)&(q<1)].mean(),bomb=err[k==4].mean(),finish=err[k==5].mean(),byEvent=[err[k==i].mean() for i in range(6)])
out=dict(positions=len(rows),hands=int(sum(question==0)),small=int(sum(k==4)),forecasts=len(obs),perf=perf,groups=groups)
(root/'results.json').write_text(json.dumps(out,indent=2)+'\n')
print(len(rows),out['hands'],out['small'],len(obs),perf['exact'])
for n,v in list(perf.items())[1:]:print(n,*[round(x,5) for x in v['ms']+list(v.values())[1:5]])
for name,v in groups['Late'].items():print(name,v['n'],np.round(v['ci'],3),round(v['brier'],4))
