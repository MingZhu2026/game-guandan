import json
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler
a=np.vstack([np.loadtxt('/tmp/context'+str(i),delimiter=',') for i in range(2)])
assert set(a[:,0])==set(range(5000))
x,y=a[:,2:],a[:,1]
def tree(t,i):
 if t.children_left[i]<0:return float(t.value[i,0,0])*.05
 return [int(t.feature[i]),float(t.threshold[i]),tree(t,t.children_left[i]),tree(t,t.children_right[i])]
def fit(x,y):
 scaler=StandardScaler().fit(x)
 lin=Ridge(alpha=400).fit(scaler.transform(x),y)
 beta=lin.coef_/scaler.scale_
 reg=GradientBoostingRegressor(n_estimators=160,max_depth=4,min_samples_leaf=120,learning_rate=.05,random_state=13).fit(x,y)
 data=dict(b=beta.tolist(),c=lin.intercept_-beta@scaler.mean_,bias=float(reg.init_.constant_[0,0]),trees=[tree(m.tree_,0) for m in reg.estimators_[:,0]])
 return data,lambda x:(x@beta+data['c'],reg.predict(x))
k=a[:,0]<4000
_,predict=fit(x[k],y[k])
print(len(x),y.mean())
for z in predict(x[~k]):
 print([(v,sum(z>v),np.mean(y[~k][z>v])) for v in [-1,0,.05,.1,.2]])
json.dump(fit(x,y)[0],open('context.json','w'))
