# 콧노래 다섯째 판. 사람은 "음, 음, 음" 하고 음마다 입을 닫으며 흥얼거린다. 녹음에서 모음이 콧소리로 닫히는 앞머리(으음)를 차례 그대로 떼어 음의 머리에 놓는다
import sys, json, numpy as np, soundfile as sf, parselmouth, warnings; warnings.filterwarnings('ignore')
from parselmouth.praat import call
sys.path.insert(0,'/tmp/w'); sys.dont_write_bytecode=True
import hum as H, hum4 as Q, post as P, pyworld as pw
from scipy.ndimage import gaussian_filter1d
R=32000; FP=.005; F=Q.F; NF=Q.NF
def heads(who,lo,hi,q,top=40):      # [(떨림들, 떨림마다의 크기, 높이, 밝기)]
    out=[]
    for x in sorted([x for x in H.RES[who] if x[5]>=q and lo<=x[4]<=hi],key=lambda x:-x[0])[:top]:
        k,i,j,f=x[1],x[2],x[3],x[4]; y=H.clip(k); a0=i*FP-.13
        if a0<.03: continue
        a=int((a0-.03)*R); s=P.hp(y[a:int((i*FP+.09)*R)],70); s2=P.lp(s,2300,2); S=parselmouth.Sound(s,R); pp=call(S,'To PointProcess (periodic, cc)',max(70,f*.6),f*1.8); n=call(pp,'Get number of points'); T=[call(pp,'Get time from index',m+1) for m in range(n)]; G=[]; A=[]; M=[]
        for p,c,r in zip(T[:-2],T[1:-1],T[2:]):
            if not(.7<(c-p)/(r-c)<1.43): G=[] if c<.10 else G; A=A[:len(G)]; M=M[:len(G)]; continue
            w=int(round((r-p)/2*R)); m=int(round(c*R))
            if m-w<0 or m+w+1>len(s): continue
            g=s2[m-w:m+w+1]*np.hanning(2*w+1); e=np.sqrt((g**2).mean()+1e-12); G.append(g/e); A.append(e); M.append(c)
        if len(G)<10 or M[0]>.085 or max(np.diff(M))>.03: continue
        V=np.array([np.abs(np.fft.rfft(g,NF))**2 for g in G[:max(3,len(G)//3)]]).mean(0); b=lambda a,b_:10*np.log10(V[(F>=a)&(F<b_)].sum()+1e-12); out.append((G,np.array(A)/np.median(A[-3:]),f,round(b(650,1100)-b(200,500),1),round(b(1100,2600)-b(200,500),1),k))
    return out
def sing(song,B,HD,bpm=88,key=-6,swing=.56,seed=5,off=None,vib=.7,stiff=0,lead=.45,air=.7,hm=.9,var=2.2,open_=.8,glide=.055):
    rng=np.random.default_rng(seed); b=60/bpm; ev=[]; t=lead; beat=0
    for p,d in song:
        e=d*b
        if abs(d-.5)<1e-6: e=b*(swing if round(beat*2)%2==0 else 1-swing)
        ev.append([p,t,e]); t+=e; beat+=d
    N=int((t+.35)*R); y=np.zeros(N+6000); nz=np.zeros(N+6000); ga=np.zeros(N+6000); prev=None; lm=None; C=None; n_=int(t*300)+10; W=Q.slow(n_,45,.011*var,rng); DR=Q.slow(n_,70,.075,rng); SH=Q.slow(n_,18,.06,rng); u=0; wp=1.0
    for i,(p,a,d) in enumerate(ev):
        if p=='-': prev=None; lm=None; C=None; continue
        m=H.N[p]+key+(off[i%len(off)]/100 if off is not None else rng.normal(0,.06)); first=prev is None; last=i+1>=len(ev) or ev[i+1][0]=='-'; same=(not first) and ev[i-1][0]==p; a_=a+(0 if stiff else rng.normal(0,.011)); z=a+d-(.09 if last else 0); hz=440*2**((m-69)/12)
        if C is None: C=sorted(B,key=lambda g:abs(np.log2(g[1]/hz))*1.2-len(g[0])*.006+rng.random()*.2)[0]; pos=int(rng.integers(0,len(C[0])))
        h=sorted(HD,key=lambda g:abs(np.log2(g[2]/hz))+max(0,g[3]+6)*.05+max(0,g[4]+10)*.03+rng.random()*.45)[0]; HG,HA=h[0],h[1]; hl=.15 if first or d>=1 else .11; op=open_*(1.0 if first else .8 if same else .65)*rng.uniform(.75,1.15)
        G=C[0]; T=lm if lm is not None else a_; rate=5.0+.3*rng.normal(); ph=rng.random(); lv0=.94+.13*(m-52)/10+rng.normal(0,.05); w1=1+rng.normal(0,.02)+(m-52)*.0022
        while T<z:
            x=T-a_+.02
            if first: q=m-1.5*np.exp(-max(x,0)/.05)
            else: s=np.clip(x/glide,0,1); s=s*s*(3-2*s); q=prev+(m-prev)*s+np.sign(m-prev)*.16*np.exp(-((x-.10)/.05)**2)-(.7 if same else .25)*np.exp(-((x-.02)/.028)**2)
            if d>.9 and vib: q+=vib*.18*np.clip((x-.42)/.35,0,1)*np.sin(2*np.pi*(rate*x+ph))
            if last: q-=.9*np.clip((T-(z-.13))/.13,0,1)**2
            per=1/(440*2**((q+DR[u]-69)/12))*(1+rng.normal(0,.006)); e=np.clip(x/(.06 if first else .045),0,1)**.8; dip=0 if first else (.10 if same else .34); e=dip+(1-dip)*e; body=1.04-.26*np.clip((x-.25)/max(.35,d),0,1)+.06*np.sin(np.pi*np.clip(x/max(d,.1),0,1)); dn=np.clip((z-T)/(.18 if last else .03),0,1)**.9 if last else np.clip(.35+.65*(z-T)/.05,.35,1) if i+1<len(ev) and ev[i+1][0]==p else np.clip(.62+.38*(z-T)/.04,.62,1); g=e*body*dn*lv0*(1.05 if d>=1 else .94)*(1+SH[u])*(1+rng.normal(0,.04))
            wp+=(w1*(1+W[u])-wp)*.06; c=int(T*R); fr=T*R-c; hx=np.clip(x/hl,0,1); mix=op*(1-np.clip((hx-.45)/.55,0,1)); L=[(G[pos],1-mix,wp,C[1])]
            if mix>.01: hi=min(len(HG)-1,int(hx*(len(HG)-1))); L.append((HG[hi],mix*np.clip(HA[hi],.5,1.35),1.0,h[2]))
            for w,am,ww,f0 in L:
                k=int((len(w)//2)/ww)+1; v=np.interp((np.arange(-k,k+1)-fr)*ww+(len(w)-1)/2,np.arange(len(w)),w,left=0,right=0)
                if c-k>=0 and c+k+1<len(y): y[c-k:c+k+1]+=v*g*am/np.sqrt(hz/f0)
            hh=int(per*R); ga[c:c+hh]=g; pos=int(np.clip(pos+rng.integers(-3,4),0,len(G)-1)); T+=per; lm=T; u+=1
        if first or (same and hm): n=int((.085 if first else .05)*R); x=rng.normal(size=n); q=P.bp(x,500,2300,1); q=q/q.std()*np.hanning(n); c=max(0,int((a_-.045)*R)); nz[c:c+n]+=q*(.09 if first else .045)*hm
        prev=m
        if first:
            dd=float(rng.uniform(.30,.42)); q=Q.breath(dd,rng)*.18*air; c=int((a_-.07-dd)*R)
            if c>=0: nz[c:c+len(q)]+=q
    k=np.sqrt((y[np.abs(y)>np.abs(y).max()*.02]**2).mean()); x=P.bp(rng.normal(size=len(y)),700,2800,1); nz+=x/x.std()*ga*.03; y=(y/k+nz)[:N]; return y/np.abs(y).max()*.7,[(p,a,d) for p,a,d in ev]
if __name__=='__main__':
    import hear as Y; hm=Y.NM.index('Humming'); out=[]
    for who in ('s','w','C','W'):
        HD=heads(who,85,240,18); print(who,len(HD),[h[3:] for h in HD[:6]])
        if not HD: continue
        for tilt in (-12,-6):
            B=Q.bank(who,85,240,20,tilt=tilt)
            for op in (.5,.9):
                for key in (-7,-4):
                    y,ev=sing(H.SONG[:18],B,HD,key=key,open_=op,seed=3); p=Y.hear(y,R); m=p.mean(0); t=np.argsort(-m)[:5]; out.append((float(m[hm]),who,tilt,op,key,round(float(p[:,hm].max()),2),[(Y.NM[q][:18],round(float(m[q]),2)) for q in t]))
    for o in sorted(out,key=lambda o:-o[0]): print(round(o[0],3),*o[1:])
