from pathlib import Path
from collections import Counter
import json, sys, math
import numpy as np
d = Path(sys.argv[1])
rows = sorted([json.loads(s) for name in ['even','odd']
               for s in (d/(name+'.jsonl')).read_text().splitlines()],
              key=lambda r:(r['i'],r['side']))
assert [(r['i'],r['side']) for r in rows] == [(i,s) for i in range(300) for s in range(2)]
w = np.array([r['win'] for r in rows]).reshape(-1,2)
pairs = w.sum(1)
loss, split, win = np.bincount(pairs,minlength=3).tolist()
n = win + loss
p = min(1,2*sum(math.comb(n,k) for k in range(min(loss,win)+1))/2**n)
ci = np.percentile(np.random.default_rng(467).choice(pairs/2,(10000,300)).mean(1),[2.5,97.5])
print('Wins, seats, 95% paired interval',w.sum(),w.sum(0),ci)
print('Sweeps, splits, losses, exact sign test',win,split,loss,p)
print('Deals, matches with changes, sizes',sum(r['deals'] for r in rows),
      sum(bool(r['changes']) for r in rows),Counter(c[2] for r in rows for c in r['changes']))
