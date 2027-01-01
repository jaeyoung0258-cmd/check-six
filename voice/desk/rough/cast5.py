"""낮은 군인 목소리 후보를 번호로. 브리핑, 무전, 이야기를 같은 말로"""
import sys,json,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/oldvoice','/home/claude/work/rough','/home/claude/work/ear']
import post,ear,low,vid,book; from scipy.signal import resample_poly
V='/home/claude/work/vox/voice/live/'; R=32000
C=[('1번','Algieba',1.0,'b1_0 b2_1 f1_0 f3_0 n2_0'),('2번','Charon',1.07,'b1_0 b2_1 f1_1 f3_1 n2_0'),('3번','ko-kr-csagent-8',1.07,'b1_1 b2_0 f1_1 f3_1 n2_1'),('4번','ko-kr-podcaster-10',1.07,'b1_1 b2_1 f1_0 f3_0 n2_0'),('5번','Algenib',1.06,'b1_1 b2_1 f1_1 f3_0 n2_1')]
T={'b1':'전선 가는 탄약이 전부 이 다리로 건너간다. 미군이 오백 번을 넘게 쳤는데, 아직도 멀쩡해.','b2':'그래서, 우리가 간다.','f1':'원호야, 뒤! 뒤에 빨간 코다!','f2':'내가 막는다! 넌 빠져!','f3':'뛰어내려! 뛰어내리란 말이야!','n1':'여덟이 나갔어. 덕수만 못 왔지.','n2':'그 미그에, 우리 형이 타고 있었어.'}
WHO={'b':'C','f':'D','n':'w'}; parts=[]
for nm,v,k,P in C:
    out=[np.zeros(int(.25*R))]; ev=[]; L=P.split(); Y={p:sf.read(f'{V}sa_{v}/{p}.flac')[0] for p in L}; cu=post.curve([Y[p] for p in L if p[0]!='f'],24000)
    for p in L:
        i=p[:2]; g=i[0]; y=post.close(Y[p],.10 if g=='f' else .30); d=low.one(y,T[i]); real=d.get('rate') or 6; fast=float(np.clip((7.2 if g=='f' else 6.6)/real,1,1.2)); y=post.quick(post.deep(y,k),fast); y=post.paint(y,cu,24000); z=post.room(y,'tent') if g=='b' else post.radio(y,'merlin',1.5,hot=1) if g=='f' else post.talk(y)
        at=sum(len(a) for a in out)/R; ev.append((at,len(z)/R,i+nm[0])); out+=[z*.9,np.zeros(int({'b1':.35,'b2':.8,'f1':.05,'f2':.05,'f3':.8,'n1':.45,'n2':.5}[i]*R))]; e=low.one(resample_poly(z,3,4)[:len(z)],T[i]); print(nm,v,i,'높이',d.get('f0'),'→',e.get('f0'),'맞음',e.get('ok'),e.get('heard'))
    t='c'+nm[0]; sf.write(f'/home/claude/work/ear/sample_{t}.wav',np.concatenate(out),R); json.dump(ev,open(f'/home/claude/work/ear/sample_{t}.json','w')); parts.append((t,nm,'브리핑, 무전, 이야기'))
import os; os.chdir('/home/claude/work/ear'); book.T.update({i+nm[0]:[WHO[i[0]],{'n23':'그 미그 타고 있던 게, 우리 형이었어.'}.get(i+nm[0],s)] for i,s in T.items() for nm,*_ in C}); vid.make('/home/claude/work/out/군인 목소리 후보.mp4',parts)
