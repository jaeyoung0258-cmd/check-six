"""다시 받은 줄을 다듬는다"""
import sys,json,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import warmix as Z,cutlines as K,ear
V='/home/claude/work/vox/voice/live/'; BY={r['n']:r for r in json.load(open('/home/claude/work/rough/fix1.json'))}
def shape(n,kind,sp=1.12,gap=.035,lv=.5):
    r=BY[f'x1{kind}_'+n]; f=V+r['n']+'.flac'; Q=[list(r['B'][0])]
    for p in r['B'][1:]:
        if p[0]-Q[-1][1]<.10: Q[-1][1]=p[1]
        else: Q.append(list(p))
    y=Z.cut(f,[(max(0,a-.02),b+(.03 if i+1<len(Q) else .14),gap if i+1<len(Q) else 0,sp,0) for i,(a,b) in enumerate(Q)],1.0); return Z.line(y,lv,sh=.10,dirt=-12,seed=5)
def raww(n,deep=1.04): r=BY['x1w_'+n]; a,b=r['B'][0][0],r['B'][-1][1]; return Z.cut(V+r['n']+'.flac',[(max(0,a-.03),b+.14,0,1.0,0)],deep)
def pause(n):      # 가장 긴 쉼의 앞뒤(자른 소리의 시각)
    B=BY['x1w_'+n]['B']; a=B[0][0]-.03; g=max(zip(B,B[1:]),key=lambda q:q[1][0]-q[0][1]); return g[0][1]-a,g[1][0]-a
def rawo(n): f=V+f'x2o_{n}.flac'; x=ear.load(f,24000).astype('f8'); B=K.blocks(x); return Z.cut(f,[(max(0,B[0][0]-.03),B[-1][1]+.12,0,1.0,0)],1.02)

def part(n,ks,sp,gap=0.0,lv=1.5,dirt=-11):      # 덩어리를 골라서
    r=BY['x1d_'+n]; B=r['B']; Q=[B[k] for k in ks]; y=Z.cut(V+r['n']+'.flac',[(max(0,a-.02),b+(.02 if i+1<len(Q) else .12),gap if i+1<len(Q) else 0,sp,0) for i,(a,b) in enumerate(Q)],1.0); return Z.line(y,lv,sh=.10,dirt=dirt,seed=5+len(ks))
