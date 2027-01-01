import sys,json,numpy as np; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import ear,book,post,pack,soundfile as sf,abl2
from post import *
from scipy.signal import resample_poly
from concurrent.futures import ProcessPoolExecutor
from abl import K
T0=post.tighten
V={'A dirt-12 hi6500':{'dirt':-12,'hi':6500},'B dirt-14 hi6500 eng-33':{'dirt':-14,'hi':6500,'eng':-33},'C dirt-10 hi6500 ratio2':{'dirt':-10,'hi':6500,'ratio':2.0},'D gap.14 dirt-12':{'dirt':-12,'hi':6500,'gap':.14},'E 안 줄임 dirt-12':{'dirt':-12,'hi':6500,'tight':0},'F E+hiss-46 eng-35':{'dirt':-12,'hi':6500,'tight':0,'hiss':-46,'eng':-35},'G E 잡음 없음':{'dirt':-12,'hi':6500,'tight':0,'hiss':-60,'eng':-60,'crack':0},'H 지금것 안 줄임':None}
D='/home/claude/work/final/'
def one(k):
    y,r=sf.read(D+k+'.flac'); h,p=pack.dress(k); o={}
    for n,q in V.items():
        post.rng=np.random.default_rng(1950); abl2.rng=post.rng
        if q is None: ti=post.tighten; post.tighten=lambda y,*a,**b:y; x=post.radio(y,p,1.5,hot=1,k=1.0); post.tighten=ti
        else:
            q=dict(q); g=q.pop('gap',.10); abl2.tighten=lambda y,gap=g,th=-25:T0(y,gap,th); x=abl2.radio3(y,p,1.5,hot=1,k=1.0,**q)
        o[n]=x
    return k,{n:round(float(ear.match(book.say(k),ear.hear(resample_poly(x,1,2).astype('f4')))),2) for n,x in o.items()}
if __name__=='__main__':
    with ProcessPoolExecutor(2) as x: R_=dict(x.map(one,K))
    print({n:round(float(np.mean([R_[k][n] for k in K])),3) for n in V}); [print(k,list(R_[k].values())) for k in K]
