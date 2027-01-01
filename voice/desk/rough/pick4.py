"""감정을 실은 녹음 고르기. 고함은 높이 치솟고 거칠고 빠른 것, 이야기는 낮고 흔들리는 것. 알아들을 수 있어야 하고, 쓸데없이 길면 뺀다"""
import sys,json,re,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/script','/home/claude/work/oldvoice']
import importlib,sol,emo,gm,ear,chop
L=sol.book.LINES; N=sol.N; HIT={'r420','g31','g32','g33','g34'}
SCREAM=re.compile(r'(으+아+악|크아+악?|커+[억헉흑]|끄+[아으윽]+|으+윽|아아+악|꺄+|크흑|크으+|컥|흡|허+억|으+억|악!|윽)'); SWEAR=re.compile(r'새끼|자식|미친|제기랄|빌어먹|젠장|놈아')
def load(names):
    R={}
    for n in names: R.update(json.load(open(f'/home/claude/work/rough/g3_{n}.json')))
    return R
def rank(R,ok=lambda p,k:True):
    G={}
    for p,d in R.items():
        k=re.split(r'[_.]',p.split('/')[1])[0]
        if k in L and 'emb' in d and d.get('real') and d.get('f0') and ok(p,k): G.setdefault(k,[]).append((p,d))
    grp=lambda p,k:(p.split('_')[0],sol.role(L[k][0])); Q={}
    for k,v in G.items():
        for p,d in v: Q.setdefault(grp(p,k),[]).append((k,d))
    C={}; B={}
    for g,q in Q.items():
        good=[d for k,d in q if d['ok']>.85] or [d for k,d in q]; E=np.array([d['emb'] for d in good]); m=E.mean(0); m/=np.linalg.norm(m); w=E@m/np.linalg.norm(E,axis=1); m=E[w>np.median(w)-.1].mean(0); C[g]=m/np.linalg.norm(m); f=[d['f0'] for k,d in q if not L[k][0]['loud']]; B[g]=np.median(f) if f else np.median([d['f0'] for k,d in q])*.62
    O={}
    for k,v in G.items():
        loud=bool(L[k][0]['loud']); m=emo.mood(L[k][0]); n0=len(gm.syl(sol.bone(k))); best=max(d['ok'] for _,d in v); rows=[]
        for p,d in v:
            g=grp(p,k); s=0; why=[]; w=d['said']; n=len(gm.syl(w)); s-=3.0*max(0,(.9 if loud else .95)-d['ok'])
            if d['ok']<max(.62 if loud else .72,best-.25): s-=1.2; why.append('안 들림')
            miss=[c for c in re.findall(r'[가-힣0-9]{2,}',N[k][1]) if 0]; same=ear.match(sol.bone(k),w); s-=.35*max(0,.8-same) if n>=n0 else .9*max(0,.9-same)
            if n>n0*1.6+4: s-=.05*(n-n0*1.6-4)+.3; why.append('김')
            if loud: s-=.35*max(0,d['span']-3.4)
            z=SWEAR.findall(w); z0=SWEAR.findall(N[k][1]); s-=.28*max(0,len(z)-len(z0))
            if SCREAM.search(w) and k not in HIT: s-=.25; why.append('비명')
            e=np.array(d['emb']); sim=float(e@C[g]/np.linalg.norm(e)); lo=.36 if loud else .55
            if sim<lo: s-=4*(lo-sim)+.3; why.append('딴 사람')
            r=d['real']; s+=.16*float(np.clip(r-5,-2.5,2)); h=d['hnr']; s+=.06*(9-float(np.clip(h,3.5,14))); mv=d.get('f0sd') or 3; st=12*np.log2(d['top']/B[g]); md=12*np.log2(d['f0']/B[g])
            if loud: s-=.5*max(0,d['gap']-1.0); s+=.065*float(np.clip(st,0,20))+.05*float(np.clip(md,0,14))+.06*(float(np.clip(d['eff'],-14,0))+7)+.05*float(np.clip(mv,2,8)-4)
            else: s-=(.25 if m=='tell' else .5)*max(0,d['gap']-(1.6 if m=='tell' else .7)); s+=.08*float(np.clip(mv,1.5,6.5)-3); s-=.06*max(0,md-3)
            if d['peak']>=.995: s-=.1
            rows.append([round(float(s),2),p,w,d['ok'],r,d['span'],d['gap'],d['f0'],d['top'],d['hnr'],round(sim,2),' '.join(why)])
        rows.sort(key=lambda q:-q[0]); O[k]=rows
    return O
def show(O,pre,n=3,only=()):
    for k in L:
        if not any(re.fullmatch(a.replace('*','.*'),k) for a in pre) or k not in O: continue
        print(f'{k} {N[k][0]}| {N[k][1]}'); seen=set(); c=0
        for r in O[k]:
            if only and not r[1].startswith(tuple(only)): continue
            t=(r[1].split('_')[0],re.sub('[^가-힣0-9]','',r[2]))
            if t in seen: continue
            seen.add(t); c+=1; print(f"  {r[0]:5.2f} {r[1].split('_')[0]}·{r[1].split('_')[-1][:-5]} {r[2]} ·{r[3]} 빠{r[4]} {r[5]}초 틈{r[6]} {r[7]}/{r[8]} 쉼{r[9]}{' ·'+r[11] if r[11] else ''}")
            if c>=n: break
if __name__=='__main__':
    O=rank(load(sys.argv[1].split(','))); json.dump(O,open('/home/claude/work/rough/rank4.json','w'),ensure_ascii=False); show(O,sys.argv[2].split(','),int(sys.argv[3]) if len(sys.argv)>3 else 3,sys.argv[4].split(',') if len(sys.argv)>4 else ())
