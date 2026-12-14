import json, sys
from pathlib import Path
import numpy as np
from sklearn.ensemble import HistGradientBoostingRegressor

d=Path(sys.argv[1])
rows=[json.loads(line) for key in ['even','odd'] for line in (d/(key+'.jsonl')).open()]
assert {r['i'] for r in rows}==set(range(1000))
names=list(rows[0]['x'])
x=np.array([[r['x'][k] for k in names] for r in rows],float)
assert np.isfinite(x).all()
seed=np.array([r['i'] for r in rows])
a,b=np.array([(r['pass'],r['use']) for r in rows]).T
train=seed<700
model=HistGradientBoostingRegressor(max_iter=100,learning_rate=.06,max_leaf_nodes=9,min_samples_leaf=40,l2_regularization=2,early_stopping=False,random_state=46)
model.fit(x[train],(b-a)[train])
trees=[]
for tree, in model._predictors:
    trees.append([[float(n['value'])] if n['is_leaf'] else
        [names[n['feature_idx']],float(n['num_threshold']),int(n['left']),int(n['right'])]
        for n in tree.nodes])
Path(__file__).with_name('model.json').write_text(json.dumps(dict(bias=model._baseline_prediction.item(),trees=trees))+'\n')
delta=model.predict(x)
(d/'predictions.json').write_text(json.dumps(delta.tolist())+'\n')
print('train, held out',train.sum(),(~train).sum())
