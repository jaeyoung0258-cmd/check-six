"""무전으로 처리한 뒤에도 알아들을 수 있는 녹음을 앞으로. 줄마다 위의 몇 개를 실제로 처리해서 받아 적어 본다 → survive.json {파일: 맞음}"""
import sys,json,os,numpy as np; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import ear,book,post,pack,choose,re,soundfile as sf
from scipy.signal import resample_poly
from concurrent.futures import ProcessPoolExecutor
V='/home/claude/work/vox/voice/live/'; O='/home/claude/work/ear/survive.json'
def one(a):
    k,p,c=a; y,r=sf.read(V+p); y=post.paint(y,np.array(c),r); h,pl=pack.dress(k); s=pack.shout(k); post.rng=np.random.default_rng(1950+sum(map(ord,p)))
    x=post.talk(y) if h=='talk' else post.room(y,pl) if h=='room' else post.mask(y,pl,1.5 if s else 0,hot=s) if h=='mask' else post.radio(y,pl,1.5 if s else 0,hot=s)
    t=ear.hear(resample_poly(x,1,2).astype('f4')); return p,choose.fixok(k,{'ok':0,'heard':t}),t,round(len(x)/post.R,2)
if __name__=='__main__':
    F=json.load(open('final.json')); S=json.load(open(O)) if os.path.exists(O) and 'new' not in sys.argv else {}; C={}
    for w in set(book.ROLE.values()):
        K=[k for k in F['use'] if book.ROLE[book.T[k][0]]==w and not F['use'][k][0].startswith('splice')]; q=[k for k in K if not pack.shout(k)] or K; C[w]=post.curve([sf.read(V+F['use'][k][0])[0] for k in q],24000).tolist()
    J=[(k,r[1],C[book.ROLE[book.T[k][0]]]) for k,L in F['top'].items() for r in L[:8 if pack.shout(k) else 4] if r[1] not in S]; print(len(J),'개')
    with ProcessPoolExecutor(2) as x:
        for p,o,t,d in x.map(one,J,chunksize=4): S[p]=(float(o),t,d)
    json.dump(S,open(O,'w'),ensure_ascii=False,indent=0); v=[s[0] for s in S.values()]; print('평균',round(float(np.mean(v)),3))
