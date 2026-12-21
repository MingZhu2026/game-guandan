import json,numpy as np
from sklearn.ensemble import HistGradientBoostingRegressor
rows=[json.loads(line) for i in [0,1] for line in open('/tmp/v13train'+str(i))]
assert len(set(r[0] for r in rows))==1800
keys=list(rows[0][1])
x=np.array([[r[1][k] for k in keys] for r in rows])
y=np.array([r[2] for r in rows])
train=np.array([r[0]<1500 for r in rows])
model=HistGradientBoostingRegressor(max_iter=110,max_leaf_nodes=12,min_samples_leaf=60,learning_rate=.075,l2_regularization=3,early_stopping=False,random_state=19)
model.fit(x[train],y[train])
print(train.sum(),len(y),model.score(x[~train],y[~train]))
trees=[]
for tree, in model._predictors:
 trees.append([[float(n['value'])] if n['is_leaf'] else [keys[n['feature_idx']],float(n['num_threshold']),int(n['left']),int(n['right'])] for n in tree.nodes])
json.dump(trees,open('value.json','w'))
