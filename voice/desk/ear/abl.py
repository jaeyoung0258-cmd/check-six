"""무전 처리의 무엇이 말을 흐리는지 하나씩 빼 보며 잰다"""
import sys,json,numpy as np; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import ear,book,post,pack,soundfile as sf
from scipy.signal import resample_poly
from concurrent.futures import ProcessPoolExecutor
K='r415 r416 r409 r506 r706 r709 r504 r411 r803 r607 r713 r211 r304 r311 r406 r601 r609 r712 r715 r801 r806 g04 g13 g23 r314 r417 r418 r420 r508 r605'.split()
V={'지금':{},'그대로(원음)':None,'누름 약하게':{'drive':1.15,'nohot':1},'빈틈 그대로':{'k':1.0,'notight':1},'넓은 띠':{'lo':180,'hi':5200},'엔진 작게':{'eng':-34},'마른 소리 더':{'clear':-3},'섞어서':{'drive':1.3,'lo':200,'hi':5200,'eng':-31,'clear':-4}}
D='/home/claude/work/final/'
def one(k):
    y,r=sf.read(D+k+'.flac'); h,p=pack.dress(k); o={}
    for n,q in V.items():
        post.rng=np.random.default_rng(1950)
        if q is None: x=post.up(y)
        else:
            q=dict(q); hot=1; ti=post.tighten
            if q.pop('notight',0): post.tighten=lambda y,*a,**b: y
            if q.pop('nohot',0): z=post.pace(post.tighten(post.edge(post.up(y),.02,.06)),1.06); x=post.radio(resample_poly(z,3,4),p,1.5,hot=0,**q); o[n]=x; post.tighten=ti; continue
            kw={'k':1.06}; kw.update(q); dr=kw.pop('drive',None)
            if dr: src=post.radio; x=radio2(y,p,dr,kw)
            else: x=post.radio(y,p,1.5,hot=1,**kw)
            post.tighten=ti
        o[n]=x
    return k,{n:round(ear.match(book.say(k),ear.hear(resample_poly(x,1,2).astype('f4'))),2) for n,x in o.items()}
def radio2(y,p,dr,kw):
    k=kw.pop('k',1.06); z=post.pace(post.tighten(post.edge(post.up(y),.02,.06)),k); return post.radio(resample_poly(z,3,4),p,1.5,hot=0,drive=dr,**kw)
if __name__=='__main__':
    with ProcessPoolExecutor(2) as x: R=dict(x.map(one,K))
    print('평균',{n:round(float(np.mean([R[k][n] for k in K])),3) for n in V}); [print(k,R[k]) for k in K]
