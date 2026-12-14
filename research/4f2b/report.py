from pathlib import Path
import sys,json,numpy as np,itertools
from collections import Counter

d=Path(sys.argv[1])
def read(name):
    return [json.loads(x) for x in (d/(name+'.jsonl')).open()]
def summary(rows,id):
    totals=Counter()
    for r in rows:
        for s in r['stats']:
            if s['id']!=id:continue
            totals.update({k:s[k] for k in ['armed','played']})
            totals.update({k:r[k] for k in ['deals','checks']})
            for key,(n,u) in s['by'].items():
                totals[key]+=n
                totals[key+'_use']+=u
    return dict(totals)
def rate(t,k):
    return t.get(k+'_use',0)/t[k] if t.get(k) else None
ids=['4F','15/0','15/10','15/-10','last']
rows=read('test0')+read('test1')+read('positive')
assert len(rows)==3000
lookup={(r['seed'],r['a'],r['b']):r for r in rows}
assert len(lookup)==3000
rng=np.random.default_rng(4621)
draws=rng.multinomial(150,np.ones(150)/150,10000)
def ci(z):
    return np.percentile(draws@z/150,[2.5,97.5]).tolist()
results={'deals':sum(r['deals'] for r in rows),'styles':{}}
for a in ids:
    opponents={}
    league=[]
    for b in ids:
        if a==b:continue
        games=[lookup['gd4f2b-test-'+str(i),x,y] for i in range(150) for x,y in [(a,b),(b,a)]]
        win=np.array([r['winner']==a for r in games]).reshape(-1,2)
        pair=win.mean(1)
        league.append(pair)
        opponents[b]=dict(wins=int(win.sum()),seats=win.sum(0).tolist(),ci=ci(pair),
            swept=int(sum(pair==1)),split=int(sum(pair==.5)),lost=int(sum(pair==0)),behavior=summary(games,a))
    league=np.mean(league,axis=0)
    t=summary(rows,a)
    results['styles'][a]=dict(wins=round(league.mean()*1200),ci=ci(league),opponents=opponents,behavior=t)
    print(a,round(league.mean()*100,1),[r['wins'] for r in opponents.values()],*[round(100*rate(t,k),1) for k in ['early','middle','late','threat','actual','n1','n4']],round(100*t['armed']/t['checks'],1))
    print('early excluding overrides',*[round(100*rate(t,'freeearly'+str(n)),1) for n in range(1,5)])
    for b in ['4F','15/0']:
        if a!=b:print('vs',b,opponents[b]['ci'],opponents[b]['swept'],opponents[b]['lost'])
strength=read('strength')
assert len(strength)==2000
hist=json.load(open(d/'opening.json'))
results['opening']=hist
results['power']=[]
for n in range(5):
    cases=[(s,r) for r in strength for s,k in enumerate(r['counts']) if min(k,4)==n]
    results['power'].append(dict(count=len(cases),team=sum(s%2==r['winner'] for s,r in cases),first=sum(s==r['first'] for s,r in cases)))
(d/'results.json').write_text(json.dumps(results,indent=2)+'\n')
