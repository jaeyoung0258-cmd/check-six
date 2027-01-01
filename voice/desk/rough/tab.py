import json,sys,numpy as np; sys.path.insert(0,'/home/claude/work/rough'); import imp
n,casts=sys.argv[1],json.loads(sys.argv[2]); R=json.load(open(f'/home/claude/work/rough/{n}.json')); G={}
for p,d in R.items():
    v=p.split('/')[0].split('_')[0]; k=p.split('/')[1].split('_')[0]; s=imp.book.LINES[k][0]; r='tell' if imp.who(s) is imp.WHO['tell'] else s['role']; G.setdefault((r,bool(s['loud']),v),[]).append(d)
for (r,l,v),q in sorted(G.items()): print(r,'고함' if l else '말',v,casts[v].get(r),len(q),{f:round(float(np.mean([d[f] for d in q if d.get(f) is not None])),1) for f in ('hnr','cpps','jit','shim','rate','eff','f0','iv')})
