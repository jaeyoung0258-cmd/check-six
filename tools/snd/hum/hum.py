# 〈불을 켜 두세요〉 콧노래. 가락은 새로 지음. 음색은 입 다문 콧소리 마디에서 재고, 높이와 세기는 새로 그린다
import json, sys, numpy as np, soundfile as sf, warnings; warnings.filterwarnings('ignore')
import pyworld as pw
from scipy.signal import butter, sosfiltfilt, sosfilt
R=32000; FP=5.0
TAB=json.load(open('/tmp/w/voxtab.json')); RES=json.load(open('/tmp/w/nasal.json')); W={}
def clip(k):
    g,a,d=TAB[k][:3]
    if g not in W: W[g]=sf.read(f'/tmp/w/{g}.wav')[0]
    return W[g][int(a*R):int((a+d)*R)].astype('f8')
def tone(pick, scale=1.0):      # 콧소리 마디들의 음색을 이어 붙인다. 크기는 1로
    SP,AP=[],[]
    for who,k,i,j in pick:
        y=clip(k); f0,t=pw.harvest(y,R,f0_floor=70,f0_ceil=380,frame_period=FP); sp=pw.cheaptrick(y,f0,t,R); ap=pw.d4c(y,f0,t,R); a,b=i+2,j-2
        SP.append(sp[a:b]); AP.append(ap[a:b])
    out=[]
    for sp,ap in zip(SP,AP):
        F=np.arange(sp.shape[1]); q=np.clip(F/scale,0,sp.shape[1]-1)
        s=np.array([np.exp(np.interp(q,F,np.log(x+1e-16))) for x in sp]); s/= s.sum(1,keepdims=True); a=np.array([np.interp(q,F,x) for x in ap]); out.append((s,a))
    return out
def walk(T,n,rng):      # 마디 안을 앞뒤로 천천히 오가고, 마디가 바뀔 때는 겹쳐 넘긴다
    S=np.zeros((n,T[0][0].shape[1])); A=np.zeros_like(S); k=0; i=0; o=None
    while i<n:
        s,a=T[k%len(T)]; m=len(s); L=int(rng.integers(60,130)); idx=np.abs((np.arange(L+20)*.5+rng.integers(0,m))%(2*m-2)-(m-1)); lo=np.floor(idx).astype(int); hi=np.minimum(lo+1,m-1); w=(idx-lo)[:,None]; ss=np.exp(np.log(s[lo]+1e-16)*(1-w)+np.log(s[hi]+1e-16)*w); aa=a[lo]*(1-w)+a[hi]*w
        for j in range(L+20):
            p=i+j
            if p>=n: break
            if o is not None and j<20: c=j/20; S[p]=S[p]*(1-c)+ss[j]*c; A[p]=A[p]*(1-c)+aa[j]*c
            else: S[p]=ss[j]; A[p]=aa[j]
        i+=L; k+=1; o=1
    return S,A
N=dict(D3=50,E3=52,G3=55,A3=57,B3=59,D4=62,E4=64,G4=67)
# (음, 박). '-' 는 쉼. 불을 켜 두세요 = 짧 짧 길 짧 짧 길
SONG=[('D4',.5),('D4',.5),('B3',2),('A3',.5),('B3',.5),('A3',2),('-',.5),
      ('G3',.5),('A3',.5),('B3',.5),('D4',.5),('E4',1.5),('D4',.5),('B3',1),('A3',.5),('G3',.5),('A3',2),('-',1),
      ('D4',.5),('D4',.5),('B3',2),('A3',.5),('B3',.5),('A3',2),('-',.5),
      ('E3',.5),('G3',.5),('A3',.5),('B3',1.5),('A3',.5),('G3',1),('E3',.5),('A3',.5),('G3',2.5),('-',1)]
def sing(song,bpm=90,key=0,swing=.57,T=None,seed=5,off=None,vib=1,stiff=0,lead=.25):
    rng=np.random.default_rng(seed); b=60/bpm; ev=[]; t=lead; beat=0
    for p,d in song:
        e=d*b
        if abs(d-.5)<1e-6: e=b*(swing if (round(beat*2)%2==0) else 1-swing)
        ev.append([p,t,e]); t+=e; beat+=d
    n=int((t+.4)*1000/FP); f=np.zeros(n); g=np.zeros(n); tm=np.arange(n)*FP/1000; prev=None; br=[]
    cents=lambda m:440*2**((m-69)/12)
    for i,(p,a,d) in enumerate(ev):
        if p=='-': prev=None; continue
        m=N[p]+key+(off[i%len(off)]/100 if off is not None else rng.normal(0,.05)); first=prev is None; last=i+1>=len(ev) or ev[i+1][0]=='-'; a_=a+(0 if stiff else rng.normal(0,.010)); z=a+d-(.10 if last else 0)
        k=(tm>=a_-.03)&(tm<z+.0001); x=tm[k]-a_+.03
        if first: q=m-1.15*np.exp(-x/.055)                         # 아래에서 올려 잡는다
        else: s=np.clip(x/.085,0,1); s=s*s*(3-2*s); q=prev+(m-prev)*s+np.sign(m-prev)*.14*np.exp(-((x-.12)/.05)**2)
        if d>.9 and vib: q=q+vib*.21*np.clip((x-.42)/.35,0,1)*np.sin(2*np.pi*(5.1*x+rng.random()))
        if last: q=q-.9*np.clip((tm[k]-(z-.13))/.13,0,1)**2
        f[k]=q; same=prev is not None and abs(prev-m)<.35
        up=.055 if first else .045; e=np.clip(x/up,0,1)**.7; dip=.0 if first else (.22 if same else .62); e=dip+(1-dip)*e
        body=1-.16*np.clip((x-.25)/max(.3,d),0,1)+.07*np.sin(np.pi*np.clip(x/max(d,.1),0,1)); dn=np.clip((z-tm[k])/(.16 if last else .03),0,1)**.8 if last else np.clip(.55+.45*(z-tm[k])/.035,.55,1) if same_next(ev,i) else 1
        g[k]=e*body*dn*(.92+.16*(m-56)/10)*(1.06 if d>=1 else .95); prev=m
        if first: br.append(a_)
    v=g>0; dr=np.zeros(n); s=0; r2=0
    for i in range(n): s+=-s*FP/260+rng.normal(0,.0175); r2+=-r2*FP/25+rng.normal(0,.012); dr[i]=s+r2
    hz=np.where(v,cents(f+dr),0); S,A=walk(T,n,rng); sh=np.ones(n); s=0
    for i in range(n): s+=-s*FP/90+rng.normal(0,.014); sh[i]=1+s
    lv=(g*sh).clip(0,None); S=S*(lv[:,None]**2+1e-10)*2e-4; tilt=np.linspace(0,1,S.shape[1]); S*=10**((-(1-lv[:,None])*16*tilt)/10)      # 작게 부를 때는 높은 배음이 먼저 준다
    y=pw.synthesize(hz,S,np.clip(A,.0005,.9999),R,FP); return y/np.abs(y).max()*.7, [(p,a,d) for p,a,d in ev], br
def same_next(ev,i): return i+1<len(ev) and ev[i+1][0]==ev[i][0]
def pick(who,lo,hi,n=8,keys=None):
    L=[x for x in RES[who] if lo<=x[4]<=hi and x[6]<160 and (not keys or x[1][0] in keys)]; L=sorted(L,key=lambda x:-x[0])[:n]; return [(who,x[1],x[2],x[3]) for x in L]
if __name__=='__main__':
    Tw=tone(pick('w',120,230,9,'np'),1.07); print('허락 음색 마디',len(Tw),[len(s)*5 for s,_ in Tw])
    y,ev,br=sing(SONG,T=Tw,key=0); sf.write('/tmp/w/hum_heorak.wav',y,R); json.dump([ev,br],open('/tmp/w/hum_ev.json','w')); print('길이',len(y)/R)
    Tc=tone(pick('C',90,170,9),.97); o=[0,-35,-120,-60,90,-150,0,40,-70,110,-90,-160,-60,70,120,-80,-130,0]; z,e2,_=sing(SONG[:18],bpm=84,key=-5,swing=.5,T=Tc,seed=9,off=o,vib=0,stiff=1); sf.write('/tmp/w/hum_gyu.wav',z,R); json.dump(e2,open('/tmp/w/hum_ev2.json','w')); print('규정 길이',len(z)/R)
