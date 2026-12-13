import json, pathlib, random, sys
out=pathlib.Path(sys.argv[1])
runs=[json.loads(s) for s in (out/'runs.jsonl').read_text().splitlines()]
assert len(runs)==16
for run,(phase,n) in zip(runs,[('train1',12)]*6+[('train2',16)]*6+[('select',50)]*3+[('test',500)]):
    assert run['phase']==phase
    rows=run['rows']
    assert len(rows)==n*2 and not any(x['bad'] for x in rows)
    assert sum(x['win'] for x in rows)==run['wins']
    assert [(x['seed'],x['side']) for x in rows]==[(f'gd4c-v1-{phase}-{i}',s) for s in range(2) for i in range(1,n+1)]
    print(phase,run['wins'],n*2,run['w'])
assert run['w']==max(runs[-4:-1],key=lambda x:x['wins'])['w']==json.loads((out/'frozen.json').read_text())['weights']
pairs=[a['win']+b['win'] for a,b in zip(rows[:n],rows[n:])]
rng=random.Random(411)
ci=sorted(sum(rng.choices(pairs,k=n))/(2*n) for _ in range(10000))
print('95%',ci[249],ci[9749],'wins by seat',[sum(x['win'] for x in rows if x['side']==s) for s in range(2)])
print('pairs with 0/1/2 wins',[pairs.count(i) for i in range(3)])
print('test deals',sum(x['deals'] for x in rows),'overtakes',sum(x['over'] for x in rows))
print('all deals',sum(x['deals'] for r in runs for x in r['rows']))
print('test timing by worker, control then candidate',run['timing'])
