from collections import Counter
from pathlib import Path
import sys, json, math
import numpy as np

d = Path(sys.argv[1])
def read(name):
    return list(map(json.loads, (d / (name + '.jsonl')).read_text().splitlines()))

rows = sorted(read('even') + read('odd'), key=lambda r:(r['i'], r['side']))
assert [(r['i'],r['side']) for r in rows] == [(i,s) for i in range(300) for s in range(2)]
refs = {r['i']:r['winner'] for r in read('audit')}
assert set(refs) == {r['i'] for r in rows if r['changes']}
wins = np.array([r['win'] for r in rows]).reshape(-1, 2)
pairs = wins.sum(1)
lo, split, hi = np.bincount(pairs, minlength=3).tolist()
ci = np.percentile(np.random.default_rng(466).choice(pairs/2,(10000,len(pairs))).mean(1), [2.5,97.5])
n = lo+hi
p = min(1,2*sum(math.comb(n,k) for k in range(min(lo,hi)+1))/2**n)
print('Wins',wins.sum(),'per side',wins.sum(0),'paired bootstrap', ci)
print('Sweeps, splits, losses',hi,split,lo,'exact two-sided sign test',p)
print('Deals, candidate decisions',sum(r['deals'] for r in rows),sum(r['checks'] for r in rows))
changes=[c for r in rows for c in r['changes']]
print('Triggers by opponent count',Counter(c['n'] for c in changes))
print('Deal outcomes (pass,cover)',Counter((c['pass'],c['cover']) for c in changes))
print('Deal improves, unchanged, worse',Counter(int(c['cover']>c['pass'])-int(c['cover']<c['pass']) for c in changes))
for r in rows:
    if r['i'] not in refs:
        assert pairs[r['i']] == 1
        continue
    delta = int(r['win'])-int(refs[r['i']]==r['side'])
    if not r['changes']:
        assert delta == 0
    else:
        print('Seed, side, match outcome change',r['i'],r['side'],delta)
