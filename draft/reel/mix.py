"""견본의 소리. 영사기, 잡음, 옛날 해설, 엔진. 색이 들 때 소리도 같이 트인다.  python mix.py <해설 wav 없으면 -> <나올 wav>"""
import sys,subprocess,numpy as np
from scipy.signal import butter,sosfilt
SR=48000; sys.path.insert(0,'/home/claude/reel'); from cut import N,FPS,START
T=N/FPS; n=int(T*SR); t=np.arange(n)/SR; rng=np.random.default_rng(3); S='/home/claude/tobe/snd/'; X=START['rc']
def load(f,ch=2): r=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True,check=True).stdout; return np.frombuffer(r,np.float32).reshape(-1,ch)
def band(x,a,b,o=3): return sosfilt(butter(o,[a,b],'bandpass',fs=SR,output='sos'),x,axis=0)
def low(x,a,o=2): return sosfilt(butter(o,a,'lowpass',fs=SR,output='sos'),x,axis=0)
ramp=lambda a,b: np.clip((t-a)/(b-a),0,1)**1.0; soft=lambda a,b: (lambda x:x*x*(3-2*x))(ramp(a,b))
def loop(x):
    """이음매를 겹쳐서 길게"""
    k=int(.25*SR); f=np.linspace(0,1,k)[:,None]; y=x.copy(); out=np.zeros((n+len(x),2),np.float32); p=0
    while p<n: q=y.copy(); q[:k]*=np.sqrt(f); q[-k:]*=np.sqrt(1-f); out[p:p+len(q)]+=q; p+=len(q)-k
    return out[:n]
def rms(x): return np.sqrt((x**2).mean())+1e-9
eng=loop(load(S+'eng_prop.mp3')); wind=loop(load(S+'wind.mp3')); eng/=rms(eng); wind/=rms(wind)
wob=1+.05*np.sin(t*2*np.pi*.7)+.04*np.sin(t*2*np.pi*1.9+1)
old=1-soft(X+1.35,X+2.7); new=soft(X+1.5,X+3.0)
# 영사기: 1초에 24번 딸깍거리는 소리와 모터
h=rng.normal(0,1,n); clk=np.zeros(n); 
for i in range(int(T*24)): 
    a=int((i/24+rng.uniform(-.0012,.0012))*SR); m=int(.012*SR); e=np.exp(-np.arange(m)/(.0024*SR))*(1 if i%2 else .62); b=min(n,a+m); a=max(a,0); clk[a:b]+=(rng.normal(0,1,m)*e)[:b-a]
proj=band(clk,700,5200)*.9+band(h,160,900)*.10+np.sin(2*np.pi*120*t)*.02; proj/=rms(proj)
hiss=band(h,1800,7000); hiss/=rms(hiss); pop=np.zeros(n)
for _ in range(int(T*9)): a=rng.integers(0,n-400); pop[a:a+rng.integers(4,40)]+=rng.choice([-1,1])*rng.uniform(.2,1)**3
pop=band(pop,300,6000)
db=lambda v:10**(v/20)
o=np.zeros((n,2)); mono=(proj*db(-37)+hiss*db(-46)+pop*db(-9))*np.clip(t/.08,0,1)*old
e_old=band(eng.mean(1),260,2600); e_old/=rms(e_old); mono+=np.tanh(e_old*.8)*db(-31)*soft(START['ra']-.05,START['ra']+.5)*old*wob
if sys.argv[1]!='-':
    w=load(sys.argv[1],1)[:,0].astype(np.float64); at=float(sys.argv[3]) if len(sys.argv)>3 else 2.05
    w/=rms(w[np.abs(w)>.02]); a=int(at*SR); w=w[:n-a]; mono[a:a+len(w)]+=w*db(-19)
o+=mono[:,None]
o+=eng*db(-20)*new[:,None]*wob[:,None]+low(wind,5200)*db(-25)*new[:,None]
o*=(1-ramp(T-.35,T))[:,None]; o=np.tanh(o*1.05); p=np.abs(o).max(); o=o/max(1,p/.89)
r=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-c:a','pcm_s16le',sys.argv[2]],stdin=subprocess.PIPE); r.communicate(o.astype(np.float32).tobytes()); print('길이',round(T,2),'최고',round(float(p),2))
