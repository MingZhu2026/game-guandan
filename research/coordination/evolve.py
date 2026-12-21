import json,random,subprocess
rng=random.Random(947)
pool=[[0]*15]
for g in range(5):
    pop=pool+[ [round(a+rng.gauss(0,.23/(1+.35*g)),3) if rng.random()<.45 else a for a in rng.choice(pool)] for _ in range(7)]
    n=90+40*g
    procs=[subprocess.Popen(['node','evolve.js',str(s),str(g),str(n),json.dumps(pop)],stdout=subprocess.PIPE,text=True) for s in [0,1]]
    scores=[0]*len(pop)
    for p in procs:
        lines=p.communicate()[0].splitlines()
        assert p.returncode==0 and len(lines)==n//2*len(pop)
        for line in lines:
            i,j,r=map(int,line.split());scores[j]+=r
    print(g,scores,flush=True)
    pool=[pop[j] for j in sorted(range(len(pop)),key=lambda j:-scores[j])[:2]]
    json.dump(dict(scores=scores,candidates=pop,best=pool),open(f'gen{g}.json','w'))
