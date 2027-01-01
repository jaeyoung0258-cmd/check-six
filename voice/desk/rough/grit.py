"""목을 긁는 소리. 성대가 두 번, 세 번에 한 번씩 덜 붙는 것처럼 높이의 1/2, 1/3 로 흔들고(윗소리만), 숨소리를 섞는다.  low 는 통째로 낮춘다(높이와 목통이 같이 굵어진다)"""
import sys,numpy as np,parselmouth; sys.path.insert(0,'/home/claude/work/oldvoice')
from scipy.signal import butter,sosfiltfilt,resample_poly,lfilter
from fractions import Fraction
def bp(x,a,b,r,n=2): return sosfiltfilt(butter(n,[a,b],'band',fs=r,output='sos'),x)
def hp(x,a,r,n=2): return sosfiltfilt(butter(n,a,'high',fs=r,output='sos'),x)
def lp(x,a,r,n=2): return sosfiltfilt(butter(n,a,'low',fs=r,output='sos'),x)
def lower(x,k):      # k 만큼 느리게 틀어서 낮춘다. 1.06 이면 반음쯤 낮고 6% 느려진다
    f=Fraction(k).limit_denominator(60); return resample_poly(x,f.numerator,f.denominator)
def growl(x,r,amt=.5,breath=.12,seed=3,wild=1):
    g=np.random.default_rng(seed); s=parselmouth.Sound(x.astype('f8'),r); pt=s.to_pitch_ac(time_step=.005,pitch_floor=60,pitch_ceiling=480); f=pt.selected_array['frequency']; t=pt.xs(); T=np.arange(len(x))/r; v=f>0
    if v.sum()<5: return x
    f0=np.interp(T,t[v],f[v]); on=np.interp(T,t,v.astype(float)); on=lp(on,18,r).clip(0,1); env=np.sqrt(lp(x**2,22,r).clip(1e-12)); lv=(env/np.percentile(env,92)).clip(0,1.3)
    j=lp(g.normal(size=len(x)),45,r); j=j/j.std()*.5*wild; ph=2*np.pi*np.cumsum(f0)/r; m=np.cos(ph/2+j)+.55*np.cos(ph/3+1.1+j*.7)+.35*np.cos(2*ph/3+.4); w=lp(g.normal(size=len(x)),4.5,r); w=(1+.55*w/w.std()).clip(.1,1.9)
    up=hp(x,260,r); y=x+amt*on*w*(.35+.75*lv)*hp(up*m,180,r)
    n=bp(g.normal(size=len(x)),900,7000,r); n=n/n.std(); pulse=(.55+.45*np.cos(ph+2.2)); y=y+breath*n*env*on*pulse
    y=y*np.sqrt((x**2).mean()/(y**2).mean()); p=np.abs(x).max(); return np.tanh(y/p*1.15)*p*.9
if __name__=='__main__':
    import soundfile as sf,rough,json
    sys.path.insert(0,'/home/claude/work/ear'); import ear
    for p in sys.argv[1:]:
        x,r=sf.read(p); print(p.split('/')[-1],'원래',{k:v for k,v in rough.grit(p).items() if k!='len'})
        for a,b,k in ((.3,.06,1.0),(.5,.1,1.0),(.8,.14,1.0),(.5,.1,1.06),(.8,.14,1.06)): y=growl(lower(x,k) if k!=1 else x,r,a,b); sf.write('/tmp/g.wav',y,r); print('   ',a,b,k,{q:v for q,v in rough.grit('/tmp/g.wav').items() if q!='len'})
