import random, subprocess, sys, json, time, resource, pathlib
out=pathlib.Path(sys.argv[1])
rng=random.Random(431)
base=[.45,.18,.65,1.8,.04,.036]
bounds=[(0,1.6),(0,1),(0,1),(0,4),(0,.2),(0,.16)]
def child(parent=None):
    return [round(rng.uniform(a,b) if parent is None else min(b,max(a,rng.gauss(parent[j],(b-a)*.14))),4) for j,(a,b) in enumerate(bounds)]
def run(phase,n,w):
    start=time.monotonic()
    jobs=[subprocess.Popen(['node',str(pathlib.Path(__file__).with_name('play.cjs')),phase,str(s),str(n),*map(str,w)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True) for s in range(2)]
    rows=[]; times=[]
    for job in jobs:
        data,err=job.communicate()
        if job.returncode: raise RuntimeError(err)
        rows.extend(map(json.loads,data.splitlines()))
        if err: times.append(json.loads(err))
    assert len(rows)==2*n
    record=dict(phase=phase,w=w,wins=sum(r['win'] for r in rows),seconds=time.monotonic()-start,timing=times)
    print(record,flush=True)
    with open(out/'runs.jsonl','a') as f: print(json.dumps(dict(**record,rows=rows)),file=f)
    return record['wins']
start=time.monotonic()
pool=[child() for _ in range(6)]
for phase,n in [('train1',12),('train2',16),('select',50)]:
    ranked=sorted([(run(phase,n,w),w) for w in pool],key=lambda x:-x[0])
    pool=[w for _,w in ranked[:2]]
    if phase=='train1': pool += [child(pool[i%2]) for i in range(4)]
    if phase=='train2': pool.append(ranked[2][1])
def usage():
    u=resource.getrusage(resource.RUSAGE_CHILDREN)
    return [time.monotonic()-start,u.ru_utime+u.ru_stime]
train=usage()
(out/'frozen.json').write_text(json.dumps(dict(weights=pool[0],training=train)))
run('test',500,pool[0])
print('wall, cpu',usage())
