"""생소리에 옷을 입힌다. 이야기는 가까운 마이크, 브리핑은 방, 내 조종석과 무전은 게임의 진짜 엔진 소리를 깔고.  dress5.py 생소리폴더 낼폴더"""
import sys,os,glob; sys.path[:0]=['/home/claude/work/script','/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import numpy as np,soundfile as sf,chap5 as C,post,warmix as Z; from concurrent.futures import ProcessPoolExecutor
Q={q[1]:q for k in C.S for q in C.rows(k)}; CALM=('low','quiet')
def loud(i): st=Q[i][3]; return i[0]=='g' or any(k in st for k in ('shout','scream','bark','roar','very fast','loud','furious','panicked','alarm','sharp'))
def plane(i):
    if i[0]=='g': return 'mig' if i[:3] in('g33','g34') else 'run'
    if i[0]=='p': return 'run'
    m=i[1]; return 't6' if m=='1' or m=='2' and int(i[2:4])<10 else 'mig' if m=='6' else 'f86' if m=='8' else 'run'
def one(a):
    f,out=a; i=os.path.basename(f)[:-4]; who=Q[i][0]; y,r=sf.read(f); assert r==24000; sd=sum(map(ord,i)); post.rng=np.random.default_rng(1950+sd); lo=loud(i)
    if i[0]=='n' or i in('p4','p5','p6'): z=post.talk(y); lead=0
    elif i[0]=='b': z=post.room(y,'hangar' if i[1]=='1' else 'tent' if i[1]=='2' else 'hut'); lead=0
    elif who==('S' if plane(i)=='mig' else 'W'): z=Z.seat(y,.5 if lo else -1.5,sh=.15 if lo else .08,seed=sd,back=plane(i),roar=-25 if lo else -28); lead=0
    elif who=='T': z=Z.line(y,.5 if lo else -1,sh=0,dirt=-12,seed=sd,back='desk',under=-24,pre=.07,post_=.09); lead=.07
    else: z=Z.line(y,.5 if lo else -1.5,sh=.08 if lo else .05,dirt=-12,seed=sd,back=plane(i),under=-22,pre=.07,post_=.09); lead=.07
    sf.write(f'{out}/{i}.wav',z,Z.R); return i,lead
if __name__=='__main__':
    d,out=sys.argv[1:3]; os.makedirs(out,exist_ok=True); [os.remove(f) for f in glob.glob(out+'/*.wav')]
    with ProcessPoolExecutor(2) as x: R=list(x.map(one,[(f,out) for f in sorted(glob.glob(d+'/*.wav'))],chunksize=8))
    print(len(R),'줄')
