import collections, json, sys
from pathlib import Path
import numpy as np

folder = Path(sys.argv[1])
runs = [json.loads(line) for f in ['even','odd'] for line in (folder/(f+'.jsonl')).open()]
assert len(runs)==1000 and sorted((r['i'],r['side']) for r in runs)==[(i,j) for i in range(500) for j in range(2)]
pairs=np.zeros(500)
reasons=collections.Counter()
for r in runs:
    pairs[r['i']]+=r['win']
    reasons.update(r['changes'])
scores=np.sum([r['scores'] for r in runs],axis=0)
swept=(pairs==2).sum()
lost=(pairs==0).sum()
print('Wins, sweeps, splits, double losses, decisive fraction',pairs.sum(),swept,500-swept-lost,lost,swept/(swept+lost))
print('Paired interval',np.percentile(np.random.default_rng(424).choice(pairs,(10000,500)).mean(1)/2,[2.5,97.5]))
print('Deals, median match p95 ms',sum(r['deals'] for r in runs),np.median([r['p95'] for r in runs]))
print('Forecast calls by returned reason',reasons)
for event,(n,p,y,e) in zip(['bomb','finish','clear'],scores):
    print(event,n,p/n,y/n,e/n)
