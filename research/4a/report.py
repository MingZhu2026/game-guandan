"""Summarize the frozen 4A JSONL using only the standard library."""
import json, random, sys
from collections import Counter

rows = [json.loads(line) for line in open(sys.argv[1])]
assert len(rows) == 2450 and not any('error' in x for x in rows)
for code, n in [('MM',500), ('OLD',500), ('MIX',100), ('SAME',250)]:
    games = [x for x in rows if x['code'] == code]
    sides = range(1 if code == 'SAME' else 2)
    index = {(x['seed'], x['side']): x for x in games}
    assert len(index) == len(games) == n * len(sides)
    totals = Counter()
    wins = [0 for _ in sides]
    scores = []
    for j in range(1,n+1):
        pair = [index[(f'gd-4a-01-{code}-{j}',s)] for s in sides]
        assert len({x['starter'] for x in pair}) == 1
        scores.append(sum(x['side']==x['winner'] for x in pair)/len(pair))
        for x in pair:
            wins[x['side']] += x['side']==x['winner']
            totals['openingWins'] += x['opening']==x['side']
            totals.update({k:v for k,v in x.items() if k not in ('seed','code','starter','winner','side','opening')})
    rng = random.Random(411)
    vals = sorted(sum(rng.choices(scores,k=n))/n for _ in range(10000))
    print(code,wins,sum(scores)/n,vals[249],vals[9749],dict(totals))
