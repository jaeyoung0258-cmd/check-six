# 콧노래 넷째 판. 셋째 판은 떨림을 앞뒤로 되풀이해 놓는 바람에 음색이 1초에 대여섯 번 출렁였다. 떨림마다 음색을 평균에 맞춰 놓고, 입안 모양은 음마다 천천히 바꾼다
import sys, json, numpy as np, soundfile as sf, parselmouth, warnings; warnings.filterwarnings('ignore')
from parselmouth.praat import call
sys.path.insert(0,'/tmp/w'); sys.path.insert(0,'/home/user/check-six/tools/voice'); sys.dont_write_bytecode=True
import hum as H, post as P
from scipy.ndimage import gaussian_filter1d
R=32000; FP=.005; NF=4096; F=np.fft.rfftfreq(NF,1/R)
def env(g,f0):
    S=np.log(np.abs(np.fft.rfft(g,NF))**2+1e-10); return gaussian_filter1d(S,max(90,f0*.55)/(F[1]))/2
def pulses(pick):
    out=[]
    for who,k,i,j,f in pick:
        y=H.clip(k); a=max(0,int((i*FP-.02)*R)); s=P.hp(y[a:int((j*FP+.02)*R)],70); S=parselmouth.Sound(s,R); pp=call(S,'To PointProcess (periodic, cc)',max(70,f*.6),f*1.7); n=call(pp,'Get number of points'); T=[call(pp,'Get time from index',m+1) for m in range(n)]; G=[]
        for p,c,q in zip(T[:-2],T[1:-1],T[2:]):
            l,r=c-p,q-c
            if not(.75<l/r<1.33) or c<.03 or c>len(s)/R-.03: continue
            w=int(round((l+r)/2*R)); m=int(round(c*R))
            if m-w<0 or m+w+1>len(s): continue
            g=s[m-w:m+w+1]*np.hanning(2*w+1); G.append(g/np.sqrt((g**2).mean()+1e-12))
        if len(G)>=8: out.append((G,f))
    return out
def bank(who,lo,hi,q,top=12,scale=1.0,tilt=-8):
    B=pulses([(who,x[1],x[2],x[3],x[4]) for x in sorted([x for x in H.RES[who] if x[5]>=q and lo<=x[4]<=hi and x[6]<150],key=lambda x:-x[0])[:top]]); E=[[env(g,f) for g in G] for G,f in B]; M=np.median(np.concatenate([np.array(e) for e in E]),0); M=M+np.interp(F,[0,1200,2600,5000,16000],[0,0,tilt,tilt*1.7,tilt*2])*np.log(10)/20; out=[]
    for (G,f),e in zip(B,E):
        K=[]
        for g,v in zip(G,e):
            if np.abs((v-np.median(e,0))[(F>150)&(F<2500)]).mean()>.45: continue      # 옆 모음이 섞인 떨림은 버린다
            n=len(g); z=np.fft.irfft(np.fft.rfft(g,NF)*np.exp(np.clip((M-v)*.9,-3,3)),NF); z=np.roll(z,200)[:n+400]; z=z[200-40:200+n+40]*np.concatenate([np.hanning(80)[:40],np.ones(n),np.hanning(80)[40:]]); K.append(z/np.sqrt((z**2).mean()+1e-12))
        if len(K)>=8: out.append((K,f))
    return out
def breath(d,rng):
    n=int(d*R); x=rng.normal(size=n); y=P.bp(x,420,2400,1)+.5*P.bp(x,1400,2200,2)+.15*P.bp(x,3000,5000,1); t=np.linspace(0,1,n); y=y*np.clip(t/.55,0,1)**1.3*np.clip((1-t)/.16,0,1)**.8; return y/np.abs(y).max()
def slow(n,tau,amp,rng):      # 천천히 헤매는 값
    o=np.empty(n); s=0; k=1/tau
    for i in range(n): s+=-s*k+rng.normal()*np.sqrt(2*k); o[i]=s
    return o*amp
def sing(song,B,bpm=92,key=-4,swing=.56,seed=5,off=None,vib=1,stiff=0,lead=.45,air=.9,hm=1.0):
    rng=np.random.default_rng(seed); b=60/bpm; ev=[]; t=lead; beat=0
    for p,d in song:
        e=d*b
        if abs(d-.5)<1e-6: e=b*(swing if round(beat*2)%2==0 else 1-swing)
        ev.append([p,t,e]); t+=e; beat+=d
    N=int((t+.35)*R); y=np.zeros(N+6000); nz=np.zeros(N+6000); ga=np.zeros(N+6000); prev=None; last_mark=None; C=None; n_=int(t*300)+10; W=slow(n_,45,.011,rng); DR=slow(n_,70,.07,rng); SH=slow(n_,18,.05,rng); u=0; wp=1.0
    for i,(p,a,d) in enumerate(ev):
        if p=='-': prev=None; last_mark=None; C=None; continue
        m=H.N[p]+key+(off[i%len(off)]/100 if off is not None else rng.normal(0,.06)); first=prev is None; last=i+1>=len(ev) or ev[i+1][0]=='-'; same=(not first) and ev[i-1][0]==p; a_=a+(0 if stiff else rng.normal(0,.011)); z=a+d-(.09 if last else 0); hz=440*2**((m-69)/12)
        if C is None: C=sorted(B,key=lambda g:abs(np.log2(g[1]/hz))*1.2-len(g[0])*.006+rng.random()*.2)[0]; pos=int(rng.integers(0,len(C[0])))
        G=C[0]; T=last_mark if last_mark is not None else a_; rate=5.0+.3*rng.normal(); ph=rng.random(); lv0=.94+.13*(m-52)/10+rng.normal(0,.03); w1=1+rng.normal(0,.018)+(m-52)*.0022
        while T<z:
            x=T-a_+.02
            if first: q=m-1.3*np.exp(-max(x,0)/.055)
            else: s=np.clip(x/.08,0,1); s=s*s*(3-2*s); q=prev+(m-prev)*s+np.sign(m-prev)*.13*np.exp(-((x-.115)/.05)**2)-(.55*np.exp(-((x-.02)/.03)**2) if same else 0)
            if d>.9 and vib: q+=vib*.18*np.clip((x-.42)/.35,0,1)*np.sin(2*np.pi*(rate*x+ph))
            if last: q-=.8*np.clip((T-(z-.13))/.13,0,1)**2
            per=1/(440*2**((q+DR[u]-69)/12))*(1+rng.normal(0,.0045)); e=np.clip(x/(.075 if first else .05),0,1)**.8; dip=0 if first else (.14 if same else .5); e=dip+(1-dip)*e; body=1.02-.22*np.clip((x-.3)/max(.35,d),0,1)+.08*np.sin(np.pi*np.clip(x/max(d,.1),0,1)); dn=np.clip((z-T)/(.18 if last else .03),0,1)**.9 if last else (np.clip(.4+.6*(z-T)/.045,.4,1) if i+1<len(ev) and ev[i+1][0]==p else 1); g=e*body*dn*lv0*(1.05 if d>=1 else .94)*(1+SH[u])*(1+rng.normal(0,.03))
            wp+=(w1*(1+W[u])-wp)*.06; w=G[pos]; k=int((len(w)//2)/wp)+1; c=int(T*R); fr=T*R-c; w=np.interp((np.arange(-k,k+1)-fr)*wp+(len(w)-1)/2,np.arange(len(w)),w,left=0,right=0)
            if c-k>=0 and c+k+1<len(y): y[c-k:c+k+1]+=w*g/np.sqrt(hz/C[1]); h=int(per*R); ga[c:c+h]=g
            pos=int(np.clip(pos+rng.integers(-3,4),0,len(G)-1)); T+=per; last_mark=T; u+=1
        if first or (same and hm):
            n=int((.085 if first else .05)*R); x=rng.normal(size=n); q=P.bp(x,500,2300,1); q=q/q.std()*np.hanning(n); c=max(0,int((a_-.045)*R)); nz[c:c+n]+=q*(.09 if first else .045)*hm
        prev=m
        if first:
            dd=float(rng.uniform(.30,.42)); q=breath(dd,rng)*.18*air; c=int((a_-.07-dd)*R)
            if c>=0: nz[c:c+len(q)]+=q
    k=np.sqrt((y[np.abs(y)>np.abs(y).max()*.02]**2).mean()); x=P.bp(rng.normal(size=len(y)),700,2800,1); nz+=x/x.std()*ga*.022; y=(y/k+nz)[:N]; return y/np.abs(y).max()*.7,[(p,a,d) for p,a,d in ev]
def warble(f):      # 1초에 4~9번 출렁이는 음색의 크기(Hz). 작을수록 고르다
    y,r=sf.read(f); S=np.abs(np.lib.stride_tricks.sliding_window_view(y,1280)[::320]*np.hanning(1280)); S=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(y,1280)[::320]*np.hanning(1280),axis=1))**2; q=np.fft.rfftfreq(1280,1/r); e=S.sum(1); b=(q>350)&(q<3000); c=(S[:,b]*q[b]).sum(1)/S[:,b].sum(1); on=e>e.max()*.02; c=np.where(on,c,np.median(c[on])); X=np.abs(np.fft.rfft((c-c.mean())*np.hanning(len(c))))*2/len(c); w=np.fft.rfftfreq(len(c),.01); return round(float(np.sqrt((X[(w>4)&(w<9)]**2).sum())),1)
if __name__=='__main__':
    bw=bank('w',100,240,21); bc=bank('C',85,200,21); print([(len(g),round(f)) for g,f in bw],[(len(g),round(f)) for g,f in bc])
    y,ev=sing(H.SONG,bw); sf.write('/tmp/w/h4_heorak.wav',y,R); json.dump(ev,open('/tmp/w/h4_ev.json','w'))
    o=[0,-35,-120,-60,90,-150,0,40,-70,110,-90,-160,-60,70,120,-80,-130,0]; g,e2=sing(H.SONG[:18],bc,bpm=84,key=-7,swing=.5,seed=9,off=o,vib=0,stiff=1); sf.write('/tmp/w/h4_gyu.wav',g,R); json.dump(e2,open('/tmp/w/h4_ev2.json','w'))
    for f in ('h2_heorak','h3_heorak','h4_heorak','h2_gyu','h3_gyu','h4_gyu'): print(f,'출렁임',warble(f'/tmp/w/{f}.wav'))
