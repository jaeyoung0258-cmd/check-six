# 콧노래 둘째 판. 음색이 마디마다 튀던 것을, 평균 음색 하나에 잔결만 얹는 것으로 바꿨다. 숨소리와 조종석 소리까지
import sys, json, numpy as np, soundfile as sf, warnings; warnings.filterwarnings('ignore')
sys.path.insert(0,'/tmp/w'); sys.path.insert(0,'/home/user/check-six/tools/voice'); sys.dont_write_bytecode=True
import hum as H, pyworld as pw, post as P
from scipy.signal import fftconvolve
from scipy.ndimage import gaussian_filter1d
R=32000; FP=5.0
def timbre(pick,scale=1.0,keep=.45):
    T=H.tone(pick,scale); w=np.array([len(s) for s,_ in T],float); L=[np.log(s+1e-12) for s,_ in T]; m=sum(l.mean(0)*k for l,k in zip(L,w))/w.sum(); a=sum(x.mean(0)*k for (_,x),k in zip(T,w))/w.sum()
    m=gaussian_filter1d(m,2.0); D=[gaussian_filter1d(l-l.mean(0),2.5,axis=0)*keep for l in L if len(l)>=20]; return m,a,D
def frames(n,tb,rng):
    m,a,D=tb; S=np.tile(m,(n,1)); i=0
    while i<n:      # 잔결은 앞뒤로 오가며 창을 씌워 겹친다
        d=D[int(rng.integers(len(D)))]; k=len(d); L=int(rng.integers(80,160)); x=np.abs((np.arange(L)*.6+rng.integers(0,k))%(2*k-2)-(k-1)); lo=np.floor(x).astype(int); hi=np.minimum(lo+1,k-1); w=(x-lo)[:,None]; e=(d[lo]*(1-w)+d[hi]*w)*np.hanning(L)[:,None]; j=min(L,n-i); S[i:i+j]+=e[:j]; i+=L//2
    F=np.linspace(0,R/2,S.shape[1]); A=np.tile(a,(n,1)); A=np.clip(A+np.clip((F-1400)/5000,0,.35),.0008,.995); return np.exp(S),A
def breath(d,rng,hard=1.0):      # 코로 들이쉬는 숨
    n=int(d*R); x=rng.normal(size=n); y=P.bp(x,420,2600,1)+.55*P.bp(x,1500,2300,2)+.18*P.bp(x,3000,5200,1); t=np.linspace(0,1,n); e=np.clip(t/.55,0,1)**1.3*np.clip((1-t)/.16,0,1)**.8; y=y*e*(1+.25*P.lp(rng.normal(size=n),14,1)/.02*.02); return y/np.abs(y).max()*hard
def sing(song,tb,bpm=92,key=-2,swing=.56,seed=5,off=None,vib=1,stiff=0,lead=.45,air=.9):
    rng=np.random.default_rng(seed); b=60/bpm; ev=[]; t=lead; beat=0
    for p,d in song:
        e=d*b
        if abs(d-.5)<1e-6: e=b*(swing if round(beat*2)%2==0 else 1-swing)
        ev.append([p,t,e]); t+=e; beat+=d
    n=int((t+.35)*1000/FP); tm=np.arange(n)*FP/1000; f=np.zeros(n); g=np.zeros(n); prev=None; br=[]
    for i,(p,a,d) in enumerate(ev):
        if p=='-': prev=None; continue
        m=H.N[p]+key+(off[i%len(off)]/100 if off is not None else rng.normal(0,.045)); first=prev is None; last=i+1>=len(ev) or ev[i+1][0]=='-'; same=(not first) and ev[i-1][0]==p; a_=a+(0 if stiff else rng.normal(0,.009)); z=a+d-(.09 if last else 0); k=(tm>=a_-.03)&(tm<z); x=tm[k]-a_+.03
        if first: q=m-1.0*np.exp(-x/.05)
        else: s=np.clip(x/.075,0,1); s=s*s*(3-2*s); q=prev+(m-prev)*s+np.sign(m-prev)*.12*np.exp(-((x-.11)/.05)**2)-(.45*np.exp(-((x-.02)/.028)**2) if same else 0)
        if d>.9 and vib: q=q+vib*.20*np.clip((x-.40)/.35,0,1)*np.sin(2*np.pi*((5.0+.25*rng.normal())*x+rng.random()))
        if last: q=q-.7*np.clip((tm[k]-(z-.12))/.12,0,1)**2
        f[k]=q; e=np.clip(x/(.07 if first else .05),0,1)**.8; dip=0 if first else (.16 if same else .55); e=dip+(1-dip)*e; body=1.02-.20*np.clip((x-.3)/max(.35,d),0,1)+.07*np.sin(np.pi*np.clip(x/max(d,.1),0,1)); dn=np.clip((z-tm[k])/(.18 if last else .03),0,1)**.9 if last else (np.clip(.45+.55*(z-tm[k])/.04,.45,1) if i+1<len(ev) and ev[i+1][0]==p else 1); g[k]=e*body*dn*(.94+.13*(m-56)/10)*(1.05 if d>=1 else .94); prev=m
        if first: br.append(a_)
    dr=np.zeros(n); s=u=0
    for i in range(n): s+=-s*FP/300+rng.normal(0,.0150); u+=-u*FP/22+rng.normal(0,.0105); dr[i]=s+u
    sh=np.ones(n); s=0
    for i in range(n): s+=-s*FP/80+rng.normal(0,.013); sh[i]=1+s
    v=g>1e-4; hz=np.where(v,440*2**((f+dr-69)/12),0.); S,A=frames(n,tb,rng); S/=S.sum(1,keepdims=True); lv=gaussian_filter1d(g*sh,1.2).clip(0,1.2); F=np.linspace(0,1,S.shape[1]); S=S*(lv[:,None]**2+1e-9)*2e-4*10**(-(1-np.clip(lv,0,1))[:,None]*np.clip(F*16,0,2.2)*.45)
    y=pw.synthesize(hz,S,A,R,FP); y=y/np.abs(y).max()*.7
    for a in br:
        d=float(rng.uniform(.30,.40)); q=breath(d,rng)*.085*air; i=int((a-.05-d)*R)
        if i>=0: y[i:i+len(q)]+=q[:max(0,len(y)-i)]
    return y,[(p,a,d) for p,a,d in ev]
def cockpit(y,bed=-21,tail=0,gain=0,lo=0):      # 1편의 mask 와 같은 차례. 콧노래는 낮은 소리라서 폰 스피커에서 들리게 400~900Hz 의 배음을 더 세운다
    y=P.hp(y,95); y=y*P.lin(-20-P.loud(y)); z=y.copy()
    for d,a in ((.00062,.34),(.0019,.13)): k=int(R*d); z[k:]+=a*y[:-k]
    z=P.bell(z,620,.9,5.0+lo); z=P.bell(z,1150,1.0,3.0); z=P.bell(z,2500,1.0,3.0); z=P.lp(z,6500,2); z=P.press(z,-22,2.6,.4,.08); z=P.warm(z*P.lin(-12-P.loud(z)),1.9); z=z*P.lin(-18-P.loud(z)); z=np.concatenate([z,np.zeros(int(tail*R))]); return z
def jet(n,rng):      # 팬텀 뒷자리. 낮은 울림 위에 바람과 가는 압축기 소리
    t=np.arange(n)/R; x=rng.normal(size=n); w=1+.0025*np.cumsum(rng.normal(size=n))/np.sqrt(R); y=P.bp(x,160,1900,1); y=y/y.std(); l=P.bp(rng.normal(size=n),45,170,1); ph=2*np.pi*np.cumsum(1460*w)/R; am=1+.16*P.lp(rng.normal(size=n),.7,1)/P.lp(rng.normal(size=n),.7,1).std(); return (y+.9*l/l.std()+.045*np.sin(ph)+.022*np.sin(ph*1.5))*am/1.5
if __name__=='__main__':
    cw=[x for x in H.RES['w'] if x[5]>=22 and 105<=x[4]<=230 and x[6]<170]; cw=sorted(cw,key=lambda x:-x[0])[:12]; print('마디',[(x[1],x[0]*5,round(x[4]),round(x[5])) for x in cw]); tb=timbre([('w',x[1],x[2],x[3]) for x in cw],1.06); y,ev=sing(H.SONG,tb); sf.write('/tmp/w/h2_heorak.wav',y,R); json.dump(ev,open('/tmp/w/h2_ev.json','w'))
    cc=sorted([x for x in H.RES['C'] if x[5]>=22 and 85<=x[4]<=190 and x[6]<170],key=lambda x:-x[0])[:12]; tc=timbre([('C',x[1],x[2],x[3]) for x in cc],.98); o=[0,-35,-120,-60,90,-150,0,40,-70,110,-90,-160,-60,70,120,-80,-130,0]; g,e2=sing(H.SONG[:18],tc,bpm=84,key=-6,swing=.5,seed=9,off=o,vib=0,stiff=1); sf.write('/tmp/w/h2_gyu.wav',g,R); json.dump(e2,open('/tmp/w/h2_ev2.json','w')); print(len(y)/R,len(g)/R)
