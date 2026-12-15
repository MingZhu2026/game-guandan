import json,sys
from pathlib import Path
import numpy as np
from collections import Counter
d=Path(sys.argv[1])
def read(k):
    return [json.loads(x) for x in (d/(k+'.jsonl')).open()]
rows=read('even')+read('odd')
assert sorted((r['mode'],r['i'],r['side']) for r in rows)==[(m,i,s) for m in (1,2,3) for i in range(300) for s in range(2)]
out={}
idx=np.random.default_rng(464).integers(300,size=(10000,300))
wins=[]
for m,key in enumerate(['Straight','Single','Combined'],1):
    rg=sorted([r for r in rows if r['mode']==m],key=lambda r:(r['i'],r['side']))
    w=np.array([r['win'] for r in rg]).reshape(300,2)
    p=w.sum(1)
    wins.append(p/2)
    counts=[sum([Counter(r['stats'][s]) for r in rg],Counter()) for s in (0,1)]
    result=dict(deals=sum(r['deals'] for r in rg),wins=int(w.sum()),bySeat=w.sum(0).tolist(),lossSplitSweep=np.bincount(p,minlength=3).tolist(),ci=np.percentile((p[idx]/2).mean(1),[2.5,97.5]).tolist(),stats=counts)
    out[key]=result
    print(key,result)
    for c in counts:print('low, multiple, last low per deal',c['low']/c['cross'],c['multi']/c['cross'],c['lastLow']/result['deals'])
for j in [0,1]:
    diff=wins[2]-wins[j]
    print('Combined minus',j,diff.mean(),np.percentile(diff[idx].mean(1),[2.5,97.5]))
cases=read('replay')
assert len(cases)==1001
s=np.array([r['results'] for r in cases[1:]])
print('actual simulated',cases[0])
print('first, last, team win, steps')
for k in range(3):
    a=s[:,k]
    print((a[:,0]==1).sum(),(a[:,0]==4).sum(),(a[:,1]>0).sum(),a[:,1].mean())
idx=np.random.default_rng(464).integers(1000,size=(10000,1000),dtype=np.int32)
for k in [1,2]:
    diff=(s[:,k,1]>0).astype(int)-(s[:,0,1]>0)
    print('vs pair',k,diff.mean(),np.percentile(diff[idx].mean(1),[2.5,97.5]))
(d/'results.json').write_text(json.dumps(out,indent=2)+'\n')
