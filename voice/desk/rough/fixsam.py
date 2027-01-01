"""두 줄의 견본. 앞 줄 둘, 마지막 줄 셋"""
import sys,json,os; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import film8 as F,film9 as N,warmix as Z,fixmix as X,fix1ask_shape as S,vid,numpy as np; R=Z.R
I0,hit,end=N.plan(N.G2); T={k:t for t,*_,k in I0}; E={k:t+len(z)/R for t,z,_,_,k in I0}
def scene_a(tag,L):      # [(늦추는 초, 소리, 자막)]
    I=[q for q in I0 if q[4]!='a3']+[(T['a3']+d,z,txt,'D','a3') for d,z,txt in L]; I.sort(key=lambda q:q[0]); X.clip(tag,I,hit,end,2.2,10.25,(.2,.5)); print(tag,[(round(T['a3']+d,2),round(len(z)/R,2),t) for d,z,t in L],'다음 말',round(T['a4'],2))
def scene_d(tag,n,who=None,gap=3.4,lv=-1.0):
    y=S.raww(n); z=Z.seat(y,lv,sh=.06,seed=3,roar=-29); I=[q for q in I0 if q[4]!='d4']; t=E['d3']+gap
    if who: o=Z.line(S.rawo(who),-2.5,sh=.04,dirt=-12,seed=8,pre=.12,post_=.35); I.append((E['d3']+2.3,o,'대위님.','O','o')); t=E['d3']+2.3+len(o)/R+1.7
    p=S.pause(n); a=int((p[0]/1.0)*R) if p else None      # 쉼을 사이에 두고 자막을 나눈다
    if p and p[1]-p[0]>.9: I.append((t,z,'전원, 남쪽으로.','W','d4')); split=(t+p[1]-.05,'돌아간다.')
    else: I.append((t,z,'전원, 남쪽으로. 돌아간다.','W','d4')); split=None
    e=t+len(z)/R; X.clip(tag,I,hit,e+.6,T['d3']-.9,e+2.0,(.3,1.6)); 
    if split:
        f=f'/home/claude/work/ear/sample_{tag}.json'; K=json.load(open(f)); a,d,q=K[-1]; s=split[0]-(T['d3']-.9); K[-1]=[a,round(min(d,p[0]+.5),2),q]; import book; q2=q+'b'; book.T[q2]=['W',split[1]]; K.append([round(s,2),round(a+d-s,2),q2]); json.dump(K,open(f,'w'))
    print(tag,n,'길이',round(len(z)/R,2),'쉼',p)
if __name__=='__main__':
    scene_a('y1',[(-.12,S.part('a01/r433a_2',[1,2],1.25),'더 꺾어! 안 떨어져!'),(1.95,S.part('b01/r433b_0',[0,1],1.25,lv=2),'더! 더!')]); scene_a('y2',[(-.12,S.part('c01/r433c_0',[0,1,2],1.22),'더 꺾어! 안 떨어져! 더!')])
    scene_d('z1','a10/r451a_1'); scene_d('z2','b01/r451b_3'); scene_d('z3','a10/r451a_0','r1/or_0')
    os.chdir('/home/claude/work/ear'); vid.make('/home/claude/work/out/승호리 두 줄 견본.mp4',[('y1','앞 줄 가','소리만 먼저 만든 시안'),('y2','앞 줄 나','소리만 먼저 만든 시안'),('z1','마지막 1번','한참 말을 못 하다가'),('z2','마지막 2번','이를 악물고'),('z3','마지막 3번','기택이 부르고 나서')])
