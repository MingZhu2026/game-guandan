import csv, math,sys
from pathlib import Path
from collections import defaultdict
results=defaultdict(dict)
shards=sorted(Path('data').glob('*'))
if shards:
 Path('local-evidence.csv').write_text(''.join(f.read_text() for f in shards))
for f in shards or [Path('evidence.csv')]:
 for prefix,id,i,x,d,y,e in csv.reader(f.open()):
  k=prefix,id
  assert i not in results[k] and (not shards or int(i)%2==int(f.name[-1]))
  results[k][i]=int(x)+int(y)
out={}
for k,vals in results.items():
 n=len(vals)
 assert sorted(map(int,vals))==list(range(n))
 a,b=[list(vals.values()).count(i) for i in [2,0]]
 p=min(1,2*sum(math.comb(a+b,i) for i in range(min(a,b)+1))/2**(a+b))
 rate=sum(vals.values())/(n*2)
 ci=1.96*(sum((j/2-rate)**2 for j in vals.values())/(n*(n-1)))**.5
 out[k]=(p,n,a,b,rate,ci)
checks=sorted((k for k in out if k[0].startswith('verify')),key=lambda k:out[k][0])
print('# Guandan coordination experiments\n')
print(f'{len(results)} evaluations, {sum(len(r)*2 for r in results.values()):,} full matches. Intervals use independent seed pairs.\n')
for title,keys in [('Confirmation',checks),('Exploration',sorted(set(out)-set(checks)))]:
 print('## '+title+'\n')
 print('| Set | Policy | Seeds | Wins | 95% interval | Sweeps W–L | Decisive | Exact p | Holm p |')
 print('|---|---|---:|---:|---:|---:|---:|---:|---:|')
 adj=0
 for j,k in enumerate(keys):
  p,n,a,b,rate,ci=out[k]
  adj=min(1,max(adj,p*(len(keys)-j)))
  q=f'{adj:.5g}' if keys==checks else '–'
  share=f'{a/(a+b):.2%}' if a+b else '–'
  print(f'| {k[0]} | {k[1]} | {n} | {rate:.2%} | {rate-ci:.2%}–{rate+ci:.2%} | {a}–{b} | {share} | {p:.5g} | {q} |')
 print()
