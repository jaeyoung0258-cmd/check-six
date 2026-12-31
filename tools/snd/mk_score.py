"""1950年代の山場の音楽。曲は自作。楽器は Sonatina Symphonic Orchestra(CC Sampling Plus 1.0)の録音
   雲の上はハ短調、谷の終わりからニ短調、爆発を抜けると同じ主題がニ長調になる。区切りごとに作り、つなぐのはゲーム(score.js)が拍に合わせてする
     python3 mk_score.py 出す所            区切りごとの wav と目次(json)。sso/ に録音を置いてから"""
import numpy as np, sys, os, json, math
from pysfizz.synth import _sfizz, suppress_stderr
from scipy.signal import fftconvolve, butter, sosfilt, sosfiltfilt
SR=44100; BL=128; LIB='work/snd/sso/Sonatina Symphonic Orchestra/'; OUT=sys.argv[1] if len(sys.argv)>1 else 'work/snd/out/'; rnd=np.random.default_rng(1952)
BPM=152.; B=60/BPM; BAR=4*B; TAIL=3.2; LEAD=.2      # LEAD: 最初の拍より先に鳴り始める音の入る所
EARLY={'chl':.10,'ch':.11,'hn':.07,'hnm':.035,'vn1':.15,'vn2':.10,'va':.13,'vc':.10,'cb':.09,'vn1m':.05,'vn2m':.06,'vam':.06,'vcm':.07,'cbm':.08,'tb':.08,'tbm':.03,'tbs':.03,'tp':.02,'tu':.05,'tum':.02,'vcst':.045,'vast':.035,'cbst':.055,'vn1st':.04,'vn2st':.04}
P={'vn1st':'Strings - Notation/1st Violins Staccato','vn2st':'Strings - Notation/2nd Violins Staccato','vast':'Strings - Notation/Violas Staccato','vcst':'Strings - Notation/Celli Staccato','cbst':'Strings - Notation/Basses Staccato',
   'vn1':'Strings - Notation/1st Violins Sustain','vn2':'Strings - Notation/2nd Violins Sustain','va':'Strings - Notation/Violas Sustain','vc':'Strings - Notation/Celli Sustain','cb':'Strings - Notation/Basses Sustain','vn1m':'Strings - Notation/1st Violins Marcato','vn2m':'Strings - Notation/2nd Violins Marcato','vcm':'Strings - Notation/Celli Marcato','vam':'Strings - Notation/Violas Marcato','cbm':'Strings - Notation/Basses Marcato',
   'vn1t':'Strings - Notation/1st Violins Tremolo','vn2t':'Strings - Notation/2nd Violins Tremolo','vat':'Strings - Notation/Violas Tremolo','vct':'Strings - Notation/Celli Tremolo','cbt':'Strings - Notation/Basses Tremolo',
   'hn':'Brass - Notation/Horns Sustain','hnm':'Brass - Notation/Horns Marcato','tb':'Brass - Notation/Trombones Sustain (looped)','tbm':'Brass - Notation/Trombones Marcato (looped)','tbs':'Brass - Notation/Trombones Staccato','tp':'Brass - Notation/Trumpets Sustain (looped)','tpm':'Brass - Notation/Trumpets Marcato (looped)','tps':'Brass - Notation/Trumpets Staccato','tu':'Brass - Notation/Tuba Sustain (looped)','tum':'Brass - Notation/Tuba Marcato (looped)',
   'ch':'Chorus - Notation/Mixed quick','chl':'Chorus - Notation/Large quick','timp':'Percussion/Timpani','drum':'Percussion/Bass Drum & Snare','cym':'Percussion/Cymbals & Tamtam','bell':'Percussion/Chimes'}
PAN={'vn1':-.38,'vn1st':-.42,'vn1m':-.38,'vn1t':-.42,'vn2':-.12,'vn2st':-.18,'vn2m':-.12,'vn2t':-.18,'va':.16,'vast':.20,'vam':.18,'vat':.2,'vc':.30,'vcst':.34,'vcm':.32,'vct':.3,'cb':.36,'cbst':.38,'cbm':.36,'cbt':.36,'hn':-.24,'hnm':-.24,'tb':.22,'tbm':.24,'tbs':.24,'tp':.05,'tpm':.05,'tps':.05,'tu':.26,'tum':.26}
SY={}
def synth(k):
    if k not in SY:
        s=_sfizz.Synth(SR,BL); s.enable_freewheeling()
        with suppress_stderr(): ok=s.load_sfz_file(LIB+P[k]+'.sfz')
        assert ok,k; SY[k]=s
    return SY[k]
def render(k,N,T):            # N: (始まりの秒、長さの秒、音、強さ)
    s=_sfizz.Synth(SR,BL); s.enable_freewheeling()
    with suppress_stderr(): s.load_sfz_file(LIB+P[k]+'.sfz')
    n=int(T*SR)//BL+1; E=[]
    for t,d,p,v in N: a=max(0,int(t*SR)); b=max(a+200,int((t+d)*SR)); E.append((a,1,p,v)); E.append((b,0,p,0))
    E.sort(key=lambda e:(e[0],e[1])); L=np.zeros(n*BL,np.float32); R=L.copy(); j=0
    for i in range(n):
        while j<len(E) and E[j][0]<(i+1)*BL:
            a,on,p,v=E[j]; q=max(0,a-i*BL); s.note_on(q,int(p),int(min(127,max(1,v)))) if on else s.note_off(q,int(p),0); j+=1
        l,r=s.render_block(); L[i*BL:(i+1)*BL]=l; R[i*BL:(i+1)*BL]=r
    return np.stack([L,R])
NAME={'c':0,'d':2,'e':4,'f':5,'g':7,'a':9,'b':11}
def m(s):
    if isinstance(s,(int,np.integer)): return int(s)
    n=NAME[s[0]]; i=1
    while s[i] in '#b': n+=1 if s[i]=='#' else -1; i+=1
    return n+12*(int(s[i:])+1)
class Song:                   # 区切り1つ。時間は拍(beat)
    def __init__(s,bars,beat=B,tail=TAIL): s.bars=bars; s.beat=beat; s.T=bars*4*beat; s.tail=tail; s.N={}; s.auto={}; s.fx=[]
    def note(s,k,t,d,p,v,hum=.007): s.N.setdefault(k,[]).append((max(0,LEAD+t*s.beat-EARLY.get(k,0)+rnd.normal(0,hum)),d*s.beat,m(p),v+rnd.normal(0,2.5)))
    def line(s,k,bar,txt,v=96,leg=1.02,tr=0,hum=.007):      # '音:拍 音:拍 ...'、r は休み
        t=bar*4
        for w in txt.split():
            n,d=w.split(':'); d=float(d); 
            if n!='r':
                for q in n.split('+'): s.note(k,t,d*leg,m(q)+tr,v if not callable(v) else v(t),hum)
            t+=d
    def curve(s,k,pts): s.auto[k]=pts    # [(拍, 大きさ)]
def drums(S,bar,pat,v=100,k='c3',jit=.004):  # 16分音符が16個。数字は強さ(9 がいちばん強い)、. は休み
    for i,c in enumerate(pat):
        if c!='.': S.note('drum',bar*4+i/4,.5,k,v*(.38+.0689*int(c)),jit)
def hall(T=2.4,seed=3,bright=.62,pre=.022):  # 大きなホールの響き。高い音ほど早く消える
    r=np.random.default_rng(seed); n=int((T*1.25+pre)*SR); t=np.arange(n)/SR; o=np.zeros((2,n)); bands=[(40,250,1.12),(250,900,1.0),(900,3000,.80),(3000,7500,.52),(7500,15000,.30)]
    for c in range(2):
        w=r.standard_normal(n)
        for lo,hi,k in bands: q=sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),w); o[c]+=q*np.exp(-6.9*np.maximum(0,t-pre)/(T*k))*(1. if hi<3000 else bright)
        o[c][:int(pre*SR)]=0; ramp=int(.03*SR); o[c][int(pre*SR):int(pre*SR)+ramp]*=np.linspace(.2,1,ramp)
        for d,g in ((.011,.5),(.019,-.42),(.027,.36),(.041,-.3),(.057,.24)): i=int((d*(1+.13*c))*SR); o[c][i]+=g*9
    c_=o.mean(0); o=o*.80+c_*.55
    return o/np.sqrt((o**2).sum()/2)
IR=hall(); IRC=hall(3.1,9,.55,.03)
def eq(x,lo=None,hi=None,shelf=None):
    if lo: x=sosfilt(butter(2,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfilt(butter(2,hi,'low',fs=SR,output='sos'),x)
    if shelf: f,g=shelf; h=sosfilt(butter(1,f,'high',fs=SR,output='sos'),x); x=x+h*(10**(g/20)-1)
    return x
GAIN={}; WET={}; LO={}; SHELF={}
def mix(S,name,gains):
    T=LEAD+S.T+S.tail; n=int(T*SR); dry=np.zeros((2,n)); w1=dry.copy(); w2=dry.copy(); info={}
    for k,N in S.N.items():
        x=render(k,N,T)[:,:n]; x=np.pad(x,((0,0),(0,n-x.shape[1]))) if x.shape[1]<n else x; g=10**(gains.get(k,GAIN.get(k,-6))/20)
        if k in PAN: p=PAN[k]; mid=x.mean(0); sd=(x[0]-x[1])/2; x=np.stack([mid*math.cos((p+1)*math.pi/4)*1.414+sd*.7,mid*math.sin((p+1)*math.pi/4)*1.414-sd*.7])
        if k in S.auto: b=np.array([LEAD+q[0]*S.beat for q in S.auto[k]]); y=np.array([q[1] for q in S.auto[k]]); x=x*np.interp(np.arange(n)/SR,b,y)
        x=eq(x,LO.get(k,60),None,SHELF.get(k)); x*=g; info[k]=round(float(20*np.log10(np.sqrt((x**2).mean())+1e-9)),1); dry+=x; w=WET.get(k,.34); (w2 if k.startswith('ch') else w1).__iadd__(x*w)
    for f,g,w in S.fx: q=np.pad(f(n),((0,0),(int(LEAD*SR),0)))[:,:n]; dry+=q*g; w1+=q*g*w
    out=dry+np.stack([fftconvolve(w1[c],IR[c])[:n] for c in range(2)])+np.stack([fftconvolve(w2[c],IRC[c])[:n] for c in range(2)]); print(f'{name:7s} {S.T:6.2f}s  peak {np.abs(out).max():.2f}',info); return out
# ---------- 合成の音: 低い衝撃、逆にふくらむシンバル、心臓の音 ----------
def boom(t0,f0=62,f1=30,dec=1.5,click=.25,seed=1):
    def f(n):
        r=np.random.default_rng(seed); x=np.zeros((2,n)); i=int(t0*SR); k=min(n-i,int(dec*3*SR)); 
        if k<=0: return x
        t=np.arange(k)/SR; ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*11))/SR; y=np.tanh(1.6*np.sin(ph)*np.exp(-t/dec*2.2))*.9; nz=sosfilt(butter(2,[70,900],'band',fs=SR,output='sos'),r.standard_normal(k))*np.exp(-t*16)*click*2.2; y=(y+nz)*np.minimum(1,t/.002); x[:,i:i+k]=y; return x
    return f
def rise(t0,t1,hi=9000,seed=2):
    def f(n):
        r=np.random.default_rng(seed); x=np.zeros((2,n)); a,b=int(t0*SR),min(n,int(t1*SR)); k=b-a; u=np.linspace(0,1,k)
        for c in range(2): w=r.standard_normal(k); y=sosfilt(butter(1,[900,hi],'band',fs=SR,output='sos'),w); x[c,a:b]=y*u**3.2*.5
        x[:,b-int(.012*SR):b]*=np.linspace(1,0,int(.012*SR)); return x
    return f
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'song1950.py')).read())
# ---------- 仕上げ。区切りごとに大きさを合わせ、同じ圧縮を通して、つないでも手触りが同じになるようにする ----------
def comp(x,th=-15,ratio=2.6,att=.012,rel=.16):
    import numba as nb
    @nb.njit
    def run(e,a,r):
        y=np.empty_like(e); s=0.
        for i in range(len(e)): c=a if e[i]>s else r; s=c*s+(1-c)*e[i]; y[i]=s
        return y
    e=np.sqrt((sosfilt(butter(1,90,'high',fs=SR,output='sos'),x)**2).mean(0)); s=run(e,math.exp(-1/(att*SR)),math.exp(-1/(rel*SR))); d=20*np.log10(s+1e-7); g=np.where(d>th,(th-d)*(1-1/ratio),0); return x*10**(g/20)
def loud(x,T): y=x[:,:int(T*SR)]; y=sosfilt(butter(2,60,'high',fs=SR,output='sos'),y); q=np.sqrt(np.convolve((y**2).mean(0),np.ones(SR//2)/(SR//2),'same')[::2000]+1e-12); return 20*np.log10(np.sort(q)[int(len(q)*.75)])
TARGET={'in':-17,'one':-15.5,'dive':-15.5,'gorge':-13.4,'rise':-13.0,'joust':-20.5,'kill':-13.5,'out':-13.2}; INFO={}
for k,x in R.items():
    S=SONG[k]; x=x*10**((-15-loud(x,S.T))/20); x=eq(x,28,None,(3600,5.0)); x=comp(x); x=x*10**((TARGET[k]-loud(x,S.T))/20); x=np.tanh(x*.92)/.92*.985; e=int(.35*SR); x[:,-e:]*=np.linspace(1,0,e)**1.5; INFO[k]={'lead':LEAD,'T':round(S.T,5),'len':round(x.shape[1]/SR,4),'bar':round(4*S.beat,5)}; print(k,INFO[k],'peak',round(float(np.abs(x).max()),2),'loud',round(loud(x,S.T),1)); R[k]=x
    import wave; w=wave.open(OUT+k+'.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x.T,-1,1)*32767).astype('<i2').tobytes()); w.close()
json.dump(INFO,open(OUT+'info.json','w'))
