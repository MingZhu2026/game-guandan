import json,sys
from pathlib import Path
import numpy as np
from sklearn.ensemble import HistGradientBoostingRegressor
name=sys.argv[1]
rows=[json.loads(line) for k in range(2) for line in Path('/tmp/init-'+name+'-'+str(k)).read_text().splitlines()]
keys=list(rows[0]['x'])
x=np.array([[r['x'][k] for k in keys] for r in rows])
y=np.array([r['gain'] for r in rows])
assert np.isfinite(x).all()
seed=np.array([r['i'] for r in rows])
train=seed<2560
print(len(rows),train.sum(),seed.max())
model=HistGradientBoostingRegressor(max_iter=100,learning_rate=.055,max_leaf_nodes=10,min_samples_leaf=75,l2_regularization=5,early_stopping=False,random_state=18)
model.fit(x[train],y[train])
trees=[]
for tree, in model._predictors:
 trees.append([[float(n['value'])] if n['is_leaf'] else [keys[n['feature_idx']],float(n['num_threshold']),int(n['left']),int(n['right'])] for n in tree.nodes])
Path(name+'.json').write_text(json.dumps(dict(bias=model._baseline_prediction.item(),trees=trees),separators=(',',':'))+'\n')
pred=model.predict(x)
for kind in (0,1):
 test=(~train)&(x[:,keys.index('regular')]==kind)
 print('regular',kind,'mean gain',y[test].mean())
 for threshold in [-.2,-.1,0,.1,.2,.3]:
  take=pred>threshold
  print(threshold,take[test].mean().round(3),((take-x[:,keys.index('counting')])*y)[test].mean().round(4))
