"""승호리 마지막 장면, 토막마다 제일 나은 녹음으로. 마지막 말은 숨소리 없이 담담하게.  film9.py 이름 [영상 이름]   G2 가 지금 것"""
import sys; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import film8 as F, warmix as Z, json, os, numpy as np, soundfile as sf; R=Z.R; TXT=F.TXT; WHO=F.WHO
G2={**F.G1,**{k:'g23' for k in ('a1','a2','a3','a4','a5')},'c3':'g21','c5':'f22','c6':'f22'}
SP=dict(a2=1.08,a3=1.05,a5=1.10)
LV=dict(F.LV,a3=0,c5=-1.5,c6=-.5)
PRE=lambda k: 0 if WHO[k]=='W' else 1.35 if k=='c5' else .25 if k=='c6' else .3 if k[0]=='c' else .1
def voice(k,y):
    sd=sum(map(ord,k))
    if k=='c5': return Z.line(y,LV[k],.06,back='fire',under=-17,dirt=-13,pre=1.35,post_=1.25,sh=.08,seed=sd,clk=(1,0))      # 무전이 먼저 열리고, 불붙은 엔진 소리만 들리다가 말한다
    if k=='c6': return Z.line(y,LV[k],.10,back='fire',under=-18,dirt=-13,pre=.25,post_=.15,snap=.8,sh=.08,seed=sd,clk=(0,1.5))
    F.LV=LV; return F.voice(k,y)
def plan(P,dw=1.04,dd=1.0):
    I=[]; Y={k:voice(k,F.part(k,P[k],dw,dd,SP.get(k,1.0))) for k in TXT}; t=2.6
    def put(k,at): I.append((at-PRE(k),Y[k],TXT[k],WHO[k],k)); return at-PRE(k)+len(Y[k])/R-(0 if WHO[k]=='W' else 1.25 if k=='c5' else .05 if k[0] in 'ab' else .2)
    for k in ('a1','a2','a3'): t=put(k,t)-.05
    t=put('a4',max(t+.3,8.1)); t=max(t+.05,10.3)
    for k in ('a5','b1','b2','b3','b4','b5','b6'): t=put(k,t)-(.10 if k in('b3','b4') else .08 if k=='a5' else .05)
    hit=t-.05; t=hit+1.75
    for k in ('c1','c2','c3','c4'): t=put(k,t)-.04
    t=put('c5',t+.55+1.35); t=put('c6',t+1.25); t=max(t+1.9,hit+18.0)
    for k,g in (('d1',1.25),('d2',1.25),('d3',3.6),('d4',0)): t=put(k,t)+g
    return I,hit,t
def talk4(I,hit,cut=2.5):      # 게임에 넣을 박자
    T={k:t for t,*_,k in I}; no={k:f'r{431+i}' for i,k in enumerate(TXT)}; L=lambda ks,z: '['+', '.join(f"[{round(T[k]-z,2):g}, '{no[k]}']" for k in ks)+']'
    return f"const TALK4 = {{ a: {L(('a1','a2','a3'),T['a1'])}, b: [[.2, '{no['a4']}']], c: {L(('a5','b1','b2','b3','b4','b5','b6'),T['a5'])}, cut: {cut}, hit: {round(hit-T['a5']-cut,2)}, d: {L(('c1','c2','c3','c4','c5','c6'),hit+.5)} }};"
if __name__=='__main__':
    P=globals()[sys.argv[1]]; I,hit,end=plan(P); print('맞는 때',round(hit,2),'끝',round(end,2)); print([(k,round(t,2),round(len(z)/R,2)) for t,z,_,_,k in I]); print(talk4(I,hit))
