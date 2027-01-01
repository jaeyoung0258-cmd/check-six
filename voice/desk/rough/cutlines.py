"""한 번에 읽힌 대화에서 줄마다의 자리를 찾는다. 덩어리를 차례대로 줄에 나누어 준다.  cutlines.py 이름 …"""
import sys,json,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import ear,low,gm
T='/home/claude/work/vox/voice/talk/'
def blocks(x,r=24000,gap=14):
    m=int(r*.01); e=np.sqrt((x[:len(x)//m*m].reshape(-1,m)**2).mean(1)+1e-12); f=np.array([e[max(0,i-150):i+150].max() for i in range(len(e))]); on=(e>f*.07)&(e>e.max()*.006); i=np.where(on)[0]; G=np.split(i,np.where(np.diff(i)>gap)[0]+1); return [(g[0]*.01,(g[-1]+1)*.01) for g in G if len(g)>=4]
def find(path,texts):
    x=ear.load(path,24000).astype('f8'); y=ear.load(path,16000).astype('f4'); B=blocks(x); n=len(B); m=len(texts); S={}
    def score(i,j,t):
        a,b=B[i][0],B[j][1]; k=(i,j)
        if k not in S: S[k]=ear.hear(y[max(0,int((a-.05)*16000)):int((b+.08)*16000)])
        syl=len(gm.syl(t)); d=b-a; want=syl*.17+.1; return ear.match(t,S[k])*2-abs(np.log(max(.1,d)/want))*.8
    F=np.full((m+1,n+1),-1e9); F[0,:]=[-.15*k for k in range(n+1)]; P={}
    for q in range(1,m+1):
        for e in range(1,n+1):
            best=F[q,e-1]-.15; arg=('skip',)
            for w in range(1,6):
                if e-w<0: break
                if B[e-1][1]-B[e-w][0]>6: break
                v=F[q-1,e-w]+score(e-w,e-1,texts[q-1])
                if v>best: best=v; arg=('take',w)
            F[q,e]=best; P[q,e]=arg
    R=[None]*m; q,e=m,n
    while q>0 and e>0:
        a=P[q,e]
        if a[0]=='skip': e-=1
        else: R[q-1]=(e-a[1],e-1); e-=a[1]; q-=1
    out=[]
    for t,r in zip(texts,R):
        if r is None: out.append(None); continue
        i,j=r; out.append({'a':round(B[i][0],2),'b':round(B[j][1],2),'parts':[[round(u,2),round(v,2)] for u,v in B[i:j+1]],'heard':S[(i,j)],'ok':round(float(ear.match(t,S[(i,j)])),2)})
    return out,len(x)/24000
def table(names,mod):
    import importlib; N=importlib.import_module(mod).N; out=[]
    for n in names:
        p=T+n+'.flac'
        try: L,D=find(p,[q[3] for q in N])
        except Exception as e: print(n,'못 자름',repr(e)[:80]); continue
        json.dump(L,open(f'/home/claude/work/rough/cut_{n}.json','w'),ensure_ascii=False); x=ear.load(p,24000).astype('f8'); M={}
        for q,l in zip(N,L):
            if l: d=low.one(x[int(l['a']*24000):int(l['b']*24000)]); M[q[1]]={**d,'ok':l['ok'],'len':round(float(l['b']-l['a']),2),'heard':l['heard']}
        a=lambda K,f: round(float(np.mean([M[k][f] for k in K if k in M and M[k].get(f) is not None] or [0])),2)
        WH=('a2','a4','a5','b2','b4','c2','c4'); DH=('a1','a3','b1','b3','b5','c1','c3'); CA=('c5','c6','d1','d2','d4'); miss=[q[1] for q,l in zip(N,L) if not l]
        out.append((n,M)); print(n,round(D,1),'초 맞음',a(M,'ok'),'원호 고함',a(WH,'f0'),'쉼',a(WH,'hnr'),'힘',a(WH,'eff'),'| 덕수 고함',a(DH,'f0'),'쉼',a(DH,'hnr'),'힘',a(DH,'eff'),'| 이름',M.get('b6',{}).get('f0'),M.get('b6',{}).get('ok'),'| 낮은 말',a(CA,'f0'),'말 길이',round(sum(v['len'] for v in M.values()),1),'빠짐',miss)
    return out
if __name__=='__main__':
    import war3
    for n in sys.argv[1:]:
        L,T_=find(T+n+'.flac',[q[3] for q in war3.N]); print('##',n,round(T_,1),'초'); json.dump(L,open(f'/home/claude/work/rough/cut_{n}.json','w'),ensure_ascii=False); x=ear.load(T+n+'.flac',24000).astype('f8')
        for q,l in zip(war3.N,L):
            if not l: print('  ',q[1],q[3],'없음'); continue
            d=low.one(x[int(l['a']*24000):int(l['b']*24000)]); print('  ',q[1],q[0],f"{l['a']:.2f}~{l['b']:.2f}",round(l['b']-l['a'],2),'f0',d.get('f0'),d.get('top'),'쉼',d.get('hnr'),'힘',d.get('eff'),l['ok'],'|',q[3],'|',l['heard'],l['parts'] if len(l['parts'])>1 else '')
