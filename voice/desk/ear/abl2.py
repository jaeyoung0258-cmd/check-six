import sys,json,numpy as np; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import ear,book,post,pack,soundfile as sf
from post import *
from scipy.signal import resample_poly
from concurrent.futures import ProcessPoolExecutor
from abl import K
def radio3(y,plane='merlin',gain=0,far=.3,hot=0,k=1.0,hi=6000,lo=180,dirt=-10,eng=-31,hiss=-42,ratio=3.0,tight=1,crack=1):
    y=edge(up(y),.02,.06); y=pace(tighten(y) if tight else y,k) if hot else y; y=hp(y,140); y=y*lin(-20-loud(y)); y=even(y,-20,.5,7); a,b=int(R*.075),int(R*.11); y=np.concatenate([np.zeros(a),y,np.zeros(b)])
    c=bpz(y,lo,hi,1); c=lp(c,hi*1.1,3); c=bell(c,350,1.0,-2); c=bell(c,1700,.9,2.5); c=bell(c,3000,1.0,3); c=c*lin(-20-loud(c))      # 또렷한 쪽
    d=int(R*.00055); z=y.copy(); z[d:]+=.35*y[:-d]; z=bpz(z,380,3300); z=press(z,-27,5.5,.6,.05); z=warm(z*lin(-8-loud(z)),2.4); z=bpz(z,320,4200,1); z=z*lin(-20-loud(z)+dirt)      # 찌그러진 쪽
    y=c+z; y=press(y,-22,ratio,.5,.08); y=y*lin(-18-loud(y)); e=bpz(bed(len(y),plane),240,3400); e=e/e.std()*lin(-18+(eng if plane!='desk' else eng-10)); n=bp(rng.normal(size=len(y)),500,4600,1); n=n/n.std(); fl=lp(rng.normal(size=len(y)),5,1); fl=np.clip(1+.5*fl/fl.std(),.3,2.2); y=y+e+n*fl*lin(-18+hiss+9*far)
    if crack: q=(rng.random(len(y))<2.4*(.4+far)/R)*rng.normal(size=len(y))*.16; y=y+bp(q,500,3600,1)*2
    p=int(R*.012); y[:p]*=np.linspace(0,1,p); t=int(R*.05); s=bp(rng.normal(size=t),700,3800,1); s=s/s.std()*np.linspace(1,.15,t)*lin(-25); y=np.concatenate([y,s]); y[-int(R*.006):]*=np.linspace(1,0,int(R*.006)); return finish(y,-16.6+gain,.66)
V={'기본':{},'찌그러짐 -7':{'dirt':-7},'찌그러짐 -14':{'dirt':-14},'띠 5000':{'hi':5000},'띠 7000':{'hi':7000},'빈틈 그대로, 1.0':{'tight':0,'k':1.0},'빈틈만 줄임':{'k':1.0},'엔진 -36':{'eng':-36},'누름 2':{'ratio':2.0}}
D='/home/claude/work/final/'
def one(k):
    y,r=sf.read(D+k+'.flac'); h,p=pack.dress(k); o={}
    for n,q in V.items(): post.rng=np.random.default_rng(1950); globals()['rng']=post.rng; o[n]=radio3(y,p,1.5,hot=1,**{'k':1.06,**q})
    return k,{n:round(float(ear.match(book.say(k),ear.hear(resample_poly(x,1,2).astype('f4')))),2) for n,x in o.items()}
if __name__=='__main__':
    with ProcessPoolExecutor(2) as x: R_=dict(x.map(one,K))
    print({n:round(float(np.mean([R_[k][n] for k in K])),3) for n in V}); [print(k,list(R_[k].values())) for k in K]
