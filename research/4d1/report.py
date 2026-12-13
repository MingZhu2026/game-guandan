import json,sys,random,pathlib
root=pathlib.Path(sys.argv[1])
games=[]
for side in range(2):
    rows=[json.loads(x) for x in (root/f'seat{side}.jsonl').read_text().splitlines()]
    assert len(rows)==500
    for i,r in enumerate(rows,1):
        assert r['side']==side and r['seed']==f'gd4d1-v1-test-{i}' and not r['bad']
    games.append(rows)
    print(side,sum(x['win'] for x in rows), (root/f'time{side}.json').read_text())
pairs=[a['win']+b['win'] for a,b in zip(*games)]
rng=random.Random(411)
boot=sorted(sum(rng.choices(pairs,k=500))/1000 for i in range(10000))
print(sum(pairs),boot[249],boot[9749],[pairs.count(j) for j in range(3)])
for field in ['deals','over','count','secureExit']:
    print(field,sum(r[field] for rows in games for r in rows))
