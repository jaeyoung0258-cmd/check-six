import sys,json,glob,re,numpy as np; sys.path.insert(0,'/home/claude/work/ear'); from read import parse
P=sys.argv[1]; S={}; M={}
for f in sorted(glob.glob(f'/home/claude/work/vox/voice/heard/{P}_*.json')):
    d=json.load(open(f)); M[d['model']]=M.get(d['model'],0)+1
    try: a=parse(d['said'])
    except Exception: continue
    v={r['id']:r.get('acting',0)+r.get('fit',0)*.5-r.get('synthetic',0)*.5-r.get('reading',0)*.5 for r in a}; x=np.array(list(v.values())); z=(x-x.mean())/(x.std()+1e-6); w=3 if 'lite' not in d['model'] else 1
    for (i,_),q in zip(v.items(),z):
        if i in d['clips']: S.setdefault(d['clips'][i]['src'][len(P)+1:],[]).append((q,w,d['model']))
print(P,M)
for n,L in sorted(S.items(),key=lambda t:-sum(q*w for q,w,_ in t[1])/sum(w for _,w,_ in t[1])): print('  ',n.ljust(20),round(sum(q*w for q,w,_ in L)/sum(w for _,w,_ in L),2),'가벼운 귀',np.round([q for q,w,_ in L if w==1],1).tolist(),'센 귀',np.round([q for q,w,_ in L if w>1],1).tolist())
