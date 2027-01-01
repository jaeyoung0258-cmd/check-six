"""군인 녹음 가운데 줄마다 좋은 것을 앞으로. 낮고 굵고, 알아들을 수 있고, 늘어지지 않고, 밋밋하지 않은 것"""
import sys,json,re,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/script','/home/claude/work/oldvoice']
import sol,gm,ear
L=sol.book.LINES; N=sol.N
def load(names):
    R={}
    for n in names: R.update(json.load(open(f'/home/claude/work/rough/g3_{n}.json')))
    return R
def rank(R,ok=lambda p,k:True):
    G={}
    for p,d in R.items():
        k=re.split(r'[_.]',p.split('/')[1])[0]
        if k in L and 'emb' in d and d.get('real') and d.get('f0') and ok(p,k): G.setdefault(k,[]).append((p,d))
    grp=lambda p,k:(p.split('_')[0],sol.role(L[k][0]))      # 목소리마다, 배역마다 따로 견준다
    Q={}
    for k,v in G.items():
        for p,d in v: Q.setdefault(grp(p,k),[]).append((k,d))
    C={}; B={}
    for g,q in Q.items():
        good=[d for k,d in q if d['ok']>.85] or [d for k,d in q]; E=np.array([d['emb'] for d in good]); m=E.mean(0); m/=np.linalg.norm(m); w=E@m/np.linalg.norm(E,axis=1); m=E[w>np.median(w)-.1].mean(0); C[g]=m/np.linalg.norm(m); f=[d['f0'] for k,d in q if not L[k][0]['loud']]; B[g]=np.median(f) if f else np.median([d['f0'] for k,d in q])*.68
    O={}
    for k,v in G.items():
        loud=bool(L[k][0]['loud']); best=max(d['ok'] for _,d in v); rows=[]
        for p,d in v:
            g=grp(p,k); s=0; why=[]; w=d['said']; same=ear.match(sol.bone(k),w); s-=.9*max(0,1-same); s-=3.4*max(0,.95-d['ok'])
            if d['ok']<max(.7,best-.22): s-=1; why.append('안 들림')
            e=np.array(d['emb']); sim=float(e@C[g]/np.linalg.norm(e)); lo=.42 if loud else .6
            if sim<lo: s-=5*(lo-sim)+.3; why.append('딴 사람')
            s+=.5*min(sim,.85); r=d['real']; s+=.2*float(np.clip(r-5.6,-2.5,1.8))-.12*max(0,r-8.6); s-=(.6 if loud else .45)*max(0,d['gap']-(.35 if loud else .7)); h=d['hnr']; s+=.05*(9-float(np.clip(h,4,14))); mv=d.get('f0sd') or 3; s+=.09*float(np.clip(mv,1.2,5)-3)-.07*max(0,mv-7.5); st=12*np.log2(d['top']/B[g]); m=12*np.log2(d['f0']/B[g])
            if loud: s+=.05*float(np.clip(st,0,14))-.07*max(0,st-17)+.06*(float(np.clip(d['eff'],-14,-1))+7)
            else: s-=.07*max(0,m-1)+.04*max(0,st-9)
            if d['peak']>=.995: s-=.1
            rows.append([round(float(s),2),p,w,d['ok'],r,d['span'],d['gap'],d['f0'],d['top'],d['hnr'],round(sim,2),' '.join(why)])
        rows.sort(key=lambda q:-q[0]); O[k]=rows
    return O
if __name__=='__main__':
    O=rank(load(sys.argv[1].split(','))); pre=sys.argv[2].split(','); n=int(sys.argv[3]) if len(sys.argv)>3 else 3; only=sys.argv[4] if len(sys.argv)>4 else ''
    for k in L:
        if not any(re.fullmatch(a.replace('*','.*'),k) for a in pre) or k not in O: continue
        print(f'{k} {N[k][0]}| {N[k][1]}')
        for r in [r for r in O[k] if r[1].startswith(only)][:n]: print(f"  {r[0]:5.2f} {r[1].split('_')[0]}·{r[1].split('_')[-1][:-5]} {r[2]} ·{r[3]} 빠{r[4]} {r[5]}초 틈{r[6]} {r[7]}/{r[8]} 쉼{r[9]} {r[11]}")
