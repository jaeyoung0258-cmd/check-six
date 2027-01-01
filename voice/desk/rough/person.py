"""한 사람의 말이 임무마다 같은 사람으로 들리는지 잰다. 승호리(3.8 모델)의 원호와 덕수가 기준"""
import sys,json,os,collections,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
sys.path.append('/home/claude/check-six/tools/voice')
import who,ear,scenes as Sc; from scipy.signal import resample_poly
T='/home/claude/work/takes/'; P=json.load(open(T+'pick.json')); S=Sc.S
SRC=collections.OrderedDict()      # 사람의 목소리 이름 → 장면 → 줄
for s,(vo,rows) in S.items():
    for r in rows:
        if r=='---': continue
        SRC.setdefault(vo[r[0]]+'/'+r[0],collections.OrderedDict()).setdefault(s,[]).append(r[1])
def raw(i,s):
    q=P.get(i); 
    if q is None: q=P.get(s); q={'from':q} if isinstance(q,str) else q
    if q is None: return None,None
    f=q['from']; parts=q.get('parts')
    if not parts:
        try: L=json.load(open(T+f.replace('.flac','.json')))
        except FileNotFoundError: return None,f
        l=[x for x in L if x['id']==i]
        if not l: return None,f
        parts=l[0]['parts']
    x=ear.load(T+f,24000).astype('f4'); return np.concatenate([x[int(max(0,a-.02)*24000):int((b+.05)*24000)] for a,b in parts]),f
def em(Y): y=np.concatenate(Y); return who.emb(resample_poly(y,2,3).astype('f4'))
sim=lambda a,b: float(a@b/np.linalg.norm(a)/np.linalg.norm(b))
if __name__=='__main__':
    E={}
    for p,Sx in SRC.items():
        for s,ids in Sx.items():
            G=collections.defaultdict(list)
            for i in ids:
                y,f=raw(i,s)
                if y is not None and len(y)>2400: G[f].append(y)
            for f,Y in G.items(): E[(p,s,f)]=(em(Y),sum(map(len,Y))/24000)
    V=collections.defaultdict(list)
    for (p,s,f),(e,t) in E.items(): V[p.split('/')[0]].append((s,f,p.split('/')[1],e,t))
    import pickle; pickle.dump(E,open('/tmp/person.pkl','wb'))
    for v,L in V.items():
        L=[l for l in L if l[4]>1.2]
        if len(L)<1: continue
        print('##',v); names=[f'{s}:{f[:-5]}({w},{t:.0f}초)' for s,f,w,e,t in L]
        for a,(s,f,w,e,t) in enumerate(L): print('  ',names[a].ljust(22),' '.join(f'{sim(e,l[3]):.2f}' for l in L))
