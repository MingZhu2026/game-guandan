import sys,json
from pathlib import Path
import numpy as np
d=Path(sys.argv[1])
def load(f):
    return [json.loads(line) for line in (d/(f+'.jsonl')).open()]
rows=load('even')+load('odd')
pred=np.array(json.loads((d/'predictions.json').read_text()))
ix=np.array([r['i']>=700 for r in rows])
rows=[r for r in rows if r['i']>=700]
seed=np.array([r['i']-700 for r in rows])
weights=np.random.default_rng(46).multinomial(300,np.ones(300)/300,10000)
def interval(z):
    values=(weights@np.bincount(seed,z))/(weights@np.bincount(seed))
    return np.round(np.percentile(values,[2.5,97.5]),5)
a,b=np.array([(r['pass'],r['use']) for r in rows]).T
base=np.array([bool(r['x']['counting']) for r in rows])
use=np.where(pred[ix]==0,base,pred[ix]>0)
old=np.where(base,b,a)
new=np.where(use,b,a)
print('held out',len(a),'bomb better, tie, pass better',sum(b>a),sum(b==a),sum(a>b))
for key,mask in [('pass',np.zeros_like(base)),('bomb',np.ones_like(base)),('Counting',base),('4F',use)]:
    y=np.where(mask,b,a)
    print(key,'bombs',sum(mask),'mean',y.mean(),'wins',sum(y>0),(y>0).mean())
print('step diff',(new-old).mean(),interval(new-old))
w=(new>0).astype(int)-(old>0)
print('win diff',w.mean(),interval(w))
for key,mask in [('more',use&~base),('less',base&~use)]:
    z=(new-old)[mask]
    print(key,len(z),'better, tie, worse',sum(z>0),sum(z==0),sum(z<0),'net',z.sum(),'wins',w[mask].sum())
for name in ['owner','partner','oneLead','remainingBomb','finished']:
    x=np.array([r['x'][name] for r in rows])
    for low,high in [(0,0),(1,2),(3,5),(6,10),(11,27)]:
        m=(x>=low)&(x<=high)
        if m.sum():print(name,low,high,m.sum(),base[m].mean().round(3),use[m].mean().round(3),(b-a)[m].mean().round(3))
for opponent in ['counting','forecast','always']:
    if not (d/(opponent+'.jsonl')).exists():continue
    r=load(opponent)
    assert [(v['i'],v['side']) for v in r]==[(i,s) for i in range(500) for s in range(2)]
    wins=np.array([v['win'] for v in r]).reshape(500,2)
    p=wins.sum(1)
    print(opponent,wins.sum(0),wins.mean(),np.bincount(p),(p==2).sum()/(p!=1).sum(),
          np.percentile(np.random.default_rng(46).choice(p,(10000,500)).mean(1)/2,[2.5,97.5]))
    print({k:sum(v[k] for v in r) for k in ['deals','opps','more','less','ms']})
print('One-step timing minus always', (new-b).mean(),interval(new-b))
print('One-step win difference vs always',interval((new>0).astype(int)-(b>0)))
if all((d/(k+'.jsonl')).exists() for k in ('counting','always')):
    diff=np.array([int(y['win'])-int(z['win']) for y,z in zip(load('counting'),load('always'))])
    print('Against Counting, timing minus always',diff.mean(),
          np.percentile(np.random.default_rng(46).choice(diff.reshape(500,2).mean(1),(10000,500)).mean(1),[2.5,97.5]))
