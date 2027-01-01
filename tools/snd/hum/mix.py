import sys, json, numpy as np, soundfile as sf, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0,'/tmp/w'); sys.dont_write_bytecode=True
import hum as H, hum4 as Q4, hum5 as Q5, hum2 as C2, post as P, hear as Y
R=32000; rng=np.random.default_rng(75); I=Y.NM.index('Humming')
def best(f,seeds):
    o=None
    for s in seeds:
        y,ev=f(s); v=float(Y.hear(y,R)[:,I].mean())
        if o is None or v>o[0]: o=(v,y,ev,s)
    return o
HD=Q5.heads('s',85,240,18); B=Q5.Q.bank('s',85,240,20,tilt=-8); slow0=Q4.slow
a,b=sf.read('/tmp/w/f_heorak.wav')[0],None; eva=json.load(open('/tmp/w/f_ev.json'))
v=best(lambda s:Q5.sing(H.SONG,B,HD,key=-5,open_=.55,seed=s,bpm=88),range(3,9)); b,evb=v[1],v[2]; print('B',round(v[0],3),v[3])
g=sf.read('/tmp/w/f_gyu.wav')[0]
def phone(z):      # 폰 스피커에서도 가락이 들리게 400~1300Hz 를 세운다. 헤드폰에서 얇아지지 않게 낮은 쪽은 그대로 둔다
    m=P.bpz(z,430,1350,1); h=P.warm(P.bpz(z,110,420,1)*P.lin(4),3.2); h=P.bpz(h,430,1400,1); q=z+m*P.lin(5)+h*P.lin(3); return q*P.lin(-18-P.loud(q))
def lay(y,bed=-24,pad=.0,tail=0.,cut=None,lo=0):      # 콧노래 + 엔진. 엔진은 끊긴 뒤에도 이어진다
    z=phone(C2.cockpit(y,lo=lo)); 
    if cut: k=int(cut*R); z=z[:k+int(.012*R)].copy(); z[-int(.03*R):]*=np.linspace(1,0,int(.03*R))**.7
    z=np.concatenate([np.zeros(int(pad*R)),z,np.zeros(int(tail*R))]); j=C2.jet(len(z)+R,rng)[R//2:R//2+len(z)]; j=j/j.std()*P.lin(-18+bed); return z,j
def fade(y,a=.25,b=.5): y=y.copy(); n=int(a*R); y[:n]*=np.linspace(0,1,n); n=int(b*R); y[-n:]*=np.linspace(1,0,n); return y
def beats(bpm=88,sw=.5):      # 송신 단추. 누르면 치직, 떼면 짧은 꼬리. 짧 짧 길 짧 짧 길
    L=[.5,.5,2,.5,.5,2]; t=.5; n=int(R*6.6); y=P.bp(rng.normal(size=n),500,4200,1); y=y/y.std()*P.lin(-50); b=60/bpm
    for d in L:
        on=.11 if d<1 else .62; i=int(t*R); m=int(on*R); q=int(.022*R); c=P.bp(rng.normal(size=q),900,4200,1); c=c/c.std()*np.exp(-np.arange(q)/(.006*R)); y[i:i+q]+=c*P.lin(-13); h=P.bpz(C2.jet(m,rng),300,3000,1); y[i:i+m]+=h/h.std()*P.lin(-25); k=int(.055*R); s=P.bp(rng.normal(size=k),700,3900,1); y[i+m:i+m+k]+=s/s.std()*np.linspace(1,.2,k)*P.lin(-17); t+=d*b
    return y
out={}
T2=eva[17][1]+eva[17][2]-.25
for n,y in (('1a',a),('1b',b)): z,j=lay(y[:int(T2*R)]); out[n]=fade(z+j)
ev=evb; i=[k for k,e in enumerate(ev) if e[0]=='E4' or abs(e[2]-1.5*60/88)<.02][0]; c=ev[i][1]+ev[i][2]*.55; z,j=lay(b[:int((c+.6)*R)],cut=c,tail=1.35); y=z+j
# 끊기고 1초 남짓 뒤, 급하게 꺾는 소리: 바람이 확 커지고 낮은 떨림
n=int(2.2*R); t=np.arange(n)/R; w=C2.jet(n,rng); w=w/w.std()*P.lin(-18-24)*(1+11*np.clip(t/.35,0,1)*np.exp(-np.clip(t-1.0,0,9)/.7)); bu=P.bp(rng.normal(size=n),28,90,2); bu=bu/bu.std()*P.lin(-22)*np.clip(t/.3,0,1)*np.exp(-np.clip(t-.9,0,9)/.5)*(1+.6*np.sin(2*np.pi*11*t)); x=int(.05*R); y[-x:]=y[-x:]*np.linspace(1,0,x)+w[:x]*np.linspace(0,1,x); y=np.concatenate([y,(w+bu)[x:]]); out['2']=fade(y,.25,.6); print('끊기는 때',round(c,2),'길이',round(len(y)/R,2))
z,j=lay(g,lo=2); out['3']=fade(z+j); out['4']=fade(beats(),.05,.3)
for n,y in out.items(): y=P.limit(y*P.lin(-16-P.loud(y)) if n!='4' else y*3.0,.8); sf.write(f'/tmp/w/out/hum_{n}.wav',y,R); print(n,round(len(y)/R,2),'초 크기',round(float(P.loud(y)),1),'최고',round(float(np.abs(y).max()),2))
# 폰 스피커(450Hz 아래가 거의 없음)에서 콧노래가 엔진 소리 위로 몇 dB 남는지
for n,y in (('1a',a),('1b',b),('3',g)): z,j=lay(y); h=lambda q:P.hp(P.hp(q,450,2),300,1); print('폰에서',n,round(float(P.loud(h(z))-20*np.log10(h(j).std())),1),'dB')
