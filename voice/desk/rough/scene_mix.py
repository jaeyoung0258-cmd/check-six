"""한 장면을 영화처럼 섞는다. 게임에서 딴 엔진, 총, 음악 위에 말을 시각에 맞춰 얹는다. 말마다 크기를 다르게 두고, 겹칠 데는 겹친다"""
import sys,json,subprocess,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/oldvoice','/home/claude/work/rough','/home/claude/work/ear']
import post,chop,gm3,ear
from scipy.signal import butter,sosfilt,sosfiltfilt,resample_poly
R=32000; lin=post.lin
def dec(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,'f4').astype('f8')
def voice(path,who,deep=1.0,fast=1.0,gap=None,lv=0,said=None,keep=None,bad=0,lift=0):
    """lv 크기 dB. gap 말 안의 쉼을 이만큼까지 줄인다. bad 무전이 끊기는 정도"""
    if keep: y,h=chop.cut(path,gm3.tidy(said),keep)
    else: y,_=sf.read(path)
    if gap is not None: y=post.close(y,gap)
    y=post.quick(post.deep(y,deep),fast)
    if who=='W': z=post.mask(y,'merlin',0,hot=0)
    elif who in 'nw': z=post.talk(y)
    else:
        z=post.radio(y,'merlin',0,far=.3+.6*bad,hot=0)
        if bad>0:      # 기체가 망가지면서 무전도 끊긴다
            g=np.random.default_rng(len(z)); n=len(z); e=np.ones(n); t=0
            while t<n:
                t+=int(R*g.uniform(.12,.55)/max(.15,bad)); d=int(R*g.uniform(.02,.07)*(.5+bad)); e[t:t+d]*=g.uniform(.05,.35)
            e=sosfiltfilt(butter(1,160,fs=R,output='sos'),e); h=post.bp(g.normal(size=n),900,4200,1); z=z*e+h/h.std()*lin(-30+9*bad)*(1.2-e)
    return z*lin(lv)
def breath(T,rate=1.15,amp=.02,seed=1):
    """산소마스크 안의 가쁜 숨. 들이쉬는 소리는 높고 짧게, 내쉬는 소리는 낮고 길게"""
    g=np.random.default_rng(seed); n=int(T*R); y=np.zeros(n); t=.1
    while t<T-.9:
        p=1/rate*g.uniform(.82,1.2); a,b=.40*p,.46*p
        for s,d,lo,hi,k in ((t,a,700,3000,.8),(t+a+.05*p,b,260,1500,1.0)):
            m=int(d*R); i=int(s*R); 
            if i+m>=n: break
            x=post.bp(g.normal(size=m),lo*g.uniform(.9,1.1),hi*g.uniform(.9,1.1),2); u=np.linspace(0,1,m); y[i:i+m]+=x/x.std()*np.sin(np.pi*u**.7)**1.4*k*g.uniform(.7,1.15)
        t+=p
    return y*amp
def mix(bed,items,T,t0=0,duck=.50,breaths=()):
    x=dec(bed) if isinstance(bed,str) else bed; x=x[int(t0*R):int((t0+T)*R)].copy(); x=np.pad(x,(0,max(0,int(T*R)-len(x)))); v=np.zeros(len(x)+R*6); ev=[]
    for at,z,sub,who in items: i=int((at-t0)*R); v[i:i+len(z)]+=z; ev.append((at-t0,len(z)/R,sub,who))
    for at,d,rate,amp in breaths: i=int((at-t0)*R); b=breath(d,rate,amp); v[i:i+len(b)]+=b
    v=v[:len(x)]; e=np.sqrt(sosfilt(butter(1,9,fs=R,output='sos'),v**2).clip(0)); k=np.clip(e/.06,0,1); x=x*(1-duck*k); y=x+v; p=np.abs(y).max(); y=post.limit(y/p*1.25,.92); return y,ev
if __name__=='__main__':
    b=breath(4); sf.write('/tmp/breath.wav',b/np.abs(b).max()*.5,R); print('ok')
