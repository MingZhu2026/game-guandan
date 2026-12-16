from pathlib import Path
from collections import defaultdict
import numpy as np
import sys, json, math
d = Path(sys.argv[1])
for stage in sys.argv[2:]:
    pairs = defaultdict(list)
    n = 60 if stage == "pilot" else 100 if stage == "mixed" else 300
    for shard in [0,1]:
        for line in (d/f"{stage}{shard}.jsonl").read_text().splitlines():
            row = json.loads(line)
            pairs[row['a'],row['b']].append(row)
    assert len(pairs)==(5 if stage=='pilot' else 3)
    idx = np.random.default_rng(469).integers(n,size=(10000,n))
    for key, rows in pairs.items():
        rows.sort(key=lambda r:(r['i'],r['side']))
        assert [(r['i'],r['side']) for r in rows]==[(i,s) for i in range(n) for s in [0,1]]
        w = np.array([r['win'] for r in rows]).reshape(-1,2)
        scores = w.sum(1)
        loss,split,win=np.bincount(scores,minlength=3).tolist()
        k=win+loss
        p=min(1,2*sum(math.comb(k,i) for i in range(min(win,loss)+1))/2**k)
        ci=np.percentile(scores[idx].mean(1)*50,[2.5,97.5])
        print(stage,key,'wins',w.sum(),'rate',round(100*w.mean(),2),'interval',ci.round(2),'sweep/split/loss',win,split,loss,'decisive',round(100*win/k,2) if k else None,'p',p,'deals',sum(r['deals'] for r in rows))
