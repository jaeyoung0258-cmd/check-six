import sys,json,numpy as np; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import ear,book,post,pack,soundfile as sf
from post import *
from scipy.signal import resample_poly
from concurrent.futures import ProcessPoolExecutor
K='r217 r313 r413 r416 r419 r421 r505 r507 r704 r707 r710 r713 r718 r804 g31 g32 r604 r607 r610 g33 r512 r513 r514 r722 r205 r220'.split(); D='/home/claude/work/final/'
def mask3(y,plane='merlin',gain=0,hot=0,comb=.42,lp_=6200,dr=1.4,th=-22,ra=3.2,bd=-25,b1=3.0,gap=.12):
    y=edge(up(y),.03,.10); y=tighten(y,gap) if hot else y; y=hp(y,120); y=y*lin(-20-loud(y)); y=even(y,-20,.5,7); d=int(R*.00062); z=y.copy(); z[d:]+=comb*y[:-d]; d=int(R*.0019); z[d:]+=comb*.38*y[:-d]; z=bell(z,880,1.0,b1); z=bell(z,2600,1.0,3.5); z=lp(z,lp_,2); z=press(z,th,ra,.5,.10); z=warm(z*lin(-14-loud(z)),dr); b=bpz(bed(len(z),plane),140,3200,1); z=z+b/b.std()*lin(loud(z)+bd); return finish(z,-16.2+gain,.66)
V={'지금':None,'새 기본':{},'comb.25':{'comb':.25},'comb.25 lp8000':{'comb':.25,'lp_':8000},'comb.25 lp8000 dr1.1 bd-30':{'comb':.25,'lp_':8000,'dr':1.1,'bd':-30},'그 위에 ratio2 b1 1.5':{'comb':.25,'lp_':8000,'dr':1.1,'bd':-30,'ra':2.0,'b1':1.5}}
def one(k):
    y,r=sf.read(D+k+'.flac'); h,p=pack.dress(k); hot=pack.shout(k); o={}
    for n,q in V.items():
        post.rng=np.random.default_rng(1950); globals()['rng']=post.rng
        x=post.mask(y,p,1.5 if hot else 0,hot=hot,k=1.06 if hot else 1) if q is None else mask3(y,p,1.5 if hot else 0,hot=hot,**q)
        o[n]=x
    o['원음']=post.up(y); return k,{n:round(float(ear.match(book.say(k),ear.hear(resample_poly(x,1,2).astype('f4')))),2) for n,x in o.items()}
if __name__=='__main__':
    with ProcessPoolExecutor(2) as x: R_=dict(x.map(one,K))
    print({n:round(float(np.mean([R_[k][n] for k in K])),3) for n in R_[K[0]]}); [print(k,list(R_[k].values())) for k in K]
