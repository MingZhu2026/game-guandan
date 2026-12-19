"""Produce a compact scorecard and audited raw data from paired result shards."""
from pathlib import Path
import csv,sys,math,collections
confirm='verify confirm final high relative reserve close pressure finish'.split()
root=Path(sys.argv[1])
data=collections.defaultdict(dict)
if root.is_dir():
    for path in sorted(root.glob('*-*-?')):
        prefix,mode,s=path.name.split('-')
        for row in path.read_text().splitlines():
            i,w,d=map(int,row.split())
            assert i%2==int(s) and i not in data[prefix,mode]
            data[prefix,mode][i]=(w,d)
    with open('evidence.csv','w') as f:
        writer=csv.writer(f,lineterminator='\n')
        writer.writerow(('prefix','mode','seed_index','wins','deals'))
        for (p,m),rows in data.items():
            for i,(w,d) in sorted(rows.items()):
                writer.writerow((p,m,i,w,d))
else:
    with root.open() as f:
        for row in list(csv.reader(f))[1:]:
            p,m,i,w,d=row
            assert int(i) not in data[p,m]
            data[p,m][int(i)]=(int(w),int(d))
stats={}
for (p,m),rows in data.items():
    n=len(rows)
    assert sorted(rows)==list(range(n)) and all(w in range(3) and d>0 for w,d in rows.values())
    a,b=[sum(w==k for w,d in rows.values()) for k in (2,0)]
    prob=min(1,2*sum(math.comb(a+b,k) for k in range(min(a,b)+1))/2**(a+b))
    rate=sum(w for w,d in rows.values())/(2*n)
    error=1.96*(sum((w/2-rate)**2 for w,d in rows.values())/(n*(n-1)))**.5
    stats[p,m]=(prob,n,rate,error,a,b)
hold=sorted([k for k in stats if k[0] in confirm],key=lambda k:stats[k][0])
print('# Guandan paired results\n')
print(f'{len(data)} experiments, {sum(len(r) for r in data.values())*2:,} full matches. Each seed plays twice. Intervals use the seed pair as the sampling unit.\n')
for title,keys in [('Independent checks',hold),('Exploration',sorted(set(stats)-set(hold)))]:
    print('## '+title+'\n')
    print('| Set | Variant | Seeds | Match wins | Approx. 95% CI | Sweeps W–L | Decisive | Exact p | Holm p |')
    print('|---|---|---:|---:|---:|---:|---:|---:|---:|')
    adj=0
    for j,key in enumerate(keys):
        p,m=key
        prob,n,rate,error,a,b=stats[key]
        adj=min(1,max(adj,prob*(len(keys)-j)))
        q=f'{adj:.4g}' if keys==hold else '–'
        dec=f'{a/(a+b):.2%}' if a+b else '–'
        print(f'| {p} | {m} | {n} | {rate:.2%} | {rate-error:.2%}–{rate+error:.2%} | {a}–{b} | {dec} | {prob:.4g} | {q} |')
    print()
