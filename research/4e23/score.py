import json, sys
from pathlib import Path
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier

folder = Path(sys.argv[1])
data = [json.loads(line) for line in (folder/'data.jsonl').open()]
assert {d['i'] for d in data} == set(range(1,601))
archive = folder.parent/'07-inference/positions.jsonl'
if archive.exists():
    for old,d in zip(archive.open(),(r for r in data if r['i']<=300),strict=True):
        r=json.loads(old)
        assert all(r[k]==d[k] for k in ['i','deal','stage','turn','seats','sizes','actual','joint'])
        assert all(r['samples'][2][k]==d['u'][k] for k in ['p','joint'])

weights=np.random.default_rng(423).multinomial(300,np.ones(300)/300,2000)
def report(seed,y,p):
    loss=(p-y[:,None])**2
    counts=np.bincount(seed%300,minlength=300)
    scores=weights@np.array([np.bincount(seed%300,x,minlength=300) for x in loss.T]).T
    scores/= (weights@counts)[:,None]
    diffs=[scores[:,j]-scores[:,i] for i,j in [(0,1),(1,2),(2,3),(1,3)] if j<p.shape[1]]
    return dict(n=len(y),actual=y.mean(),means=p.mean(0).tolist(),brier=loss.mean(0).tolist(),
                intervals=np.percentile(diffs,[2.5,97.5],axis=1).T.tolist())

def examples(k):
    for d in data:
        sizes=d['sizes']
        opp=sorted([j for j,s in enumerate(d['seats']) if (s-d['turn'])%2],key=sizes.__getitem__)
        for j in ([None] if k==6 else range(len(sizes))):
            ids=opp if j is None else [j]
            x=[d['stage'],len(sizes),sum(sizes),min(sizes),max(sizes),d['o']['joint']]
            h=[]
            for a in ids:
                x.extend([sizes[a],d['fixed'][a],*d['o']['p'][a]])
                h.extend(d['hist'][a])
            if len(ids)==1 and j is None:
                x.extend([-1]*8)
                h.extend([-1]*14)
            if j is None:
                y=d['joint']
                p=[d[m]['joint'] for m in ['u','o']]
                hard=0 if any(d['certain'][a][1] for a in ids) else (1 if max(sizes[a] for a in ids)<2 else None)
            else:
                y=d['actual'][j][k]
                p=[d[m]['p'][j][k] for m in ['u','o']]
                hard=None
                if k==4:
                    hard=0 if sizes[j]<4 else (1 if d['certain'][j][0] else None)
                if k==5 and sizes[j]==1:
                    hard=1
                if sizes[j]==d['fixed'][j]:
                    hard=p[1]
            if hard is not None:
                assert hard==y
            yield d['i'],d['deal'],d['stage'],y,p,x,h,hard

out={}
for k,name in enumerate(['Joker','Wild','Single','Pair','Bomb','Finish','Clear']):
    seed,deal,stage,y,p,x,h,hard=map(lambda a:np.array(a,float),zip(*examples(k)))
    seed=seed.astype(int)
    train=(seed<=300)&(stage>0)
    test=(seed>300)&(stage>0)
    result=out[name]={}
    for label,m in [('original',seed<=300),('fresh',seed>300)]:
        for tag,mask in [('deal2',deal==2),('opening2',(deal==2)&(stage==0))]:
            ix=m&mask
            result[label+tag]=report(seed[ix],y[ix],p[ix])
    if k<4:
        continue
    preds=[p]
    for features in [x,np.column_stack([x,h])]:
        model=HistGradientBoostingClassifier(max_iter=80,learning_rate=.06,max_leaf_nodes=7,
            min_samples_leaf=30,l2_regularization=2,early_stopping=False,random_state=423)
        model.fit(features[train],y[train])
        pred=model.predict_proba(features)[:,1]
        preds.append(np.where(np.isnan(hard),pred,hard)[:,None])
    for tag,mask in [('both',test),('middle',test&(stage==1)),('late',test&(stage==2))]:
        result[tag]=report(seed[mask],y[mask],np.column_stack(preds)[mask])
(folder/'scores.json').write_text(json.dumps(out,indent=2)+'\n')
