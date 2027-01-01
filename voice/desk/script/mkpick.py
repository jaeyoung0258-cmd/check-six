"""고른 것을 pick.json 으로 적는다. 장면 전체는 통째 녹음 하나, 승호리 마지막 장면은 토막마다"""
import json,os,sys; sys.path[:0]=['/home/claude/work/rough']
sys.path.append('/home/claude/check-six/tools/voice'); import scenes,war4; V='/home/claude/work/vox/voice/talk/'; T='/home/claude/work/takes/'; CUT='/home/claude/work/script/cut/'
def link(n,ids=None):      # 녹음과 줄 자리를 한 폴더에
    for a,b in ((V+n+'.flac',T+n+'.flac'),):
        if not os.path.exists(b): os.symlink(a,b)
    if ids: C=json.load(open(f'/home/claude/work/rough/cut_{n}.json')); L=[{'id':i,**{k:l[k] for k in ('parts','heard','ok')}} for i,l in zip(ids,C) if l]
    else: L=[{k:l[k] for k in ('id','parts','heard','ok')} for l in json.load(open(CUT+n+'.json'))]
    json.dump(L,open(T+n+'.json','w'),ensure_ascii=False,indent=0); return n+'.flac'
SCENE={'C':'b31','NN':'a32','HD':'a33','TB':'b35','SR':'a34','OW':'a35','KJ':'a36','DW1':'a41','DW2':'a42','HW':'b43'}
P={k:link(n) for k,n in SCENE.items()}
A=[q[1] for q in war4.N]; ID={k:f'r{431+i}' for i,k in enumerate(A)}
import film9 as N
for n in set(N.G2.values()): link(n,[ID[k] for k in A])
for k in A:
    q={'from':N.G2[k]+'.flac','lv':N.LV.get(k,0)}; w=N.WHO[k]
    if k in N.SP: q['fast']=N.SP[k]
    if w=='W': q.update(sh=.15 if k[0] in 'ab' else .08,roar=-25 if k[0] in 'ab' else -29)
    elif k[0] in 'ab': q.update(sh=.08,pre=.10,post=.10,key=[1,1.5])
    elif k=='c5': q.update(plane='fire',under=-17,dirt=-13,pre=1.35,post=1.25,sh=.08,key=[1,0])
    elif k=='c6': q.update(plane='fire',under=-18,dirt=-13,pre=.25,post=.15,snap=.8,sh=.08,key=[0,1.5])
    else: q.update(plane='fire',under=-16,pre=.30,post=.18,sh=.12)
    q['most']=.50 if k in ('c5','c6','d1','d2','d4') else .16; P[ID[k]]=q
LV_='/home/claude/work/vox/voice/live/'
def live(n,f,parts,**k): b=T+n+'.flac'; os.path.exists(b) or os.symlink(LV_+f+'.flac',b); return {'from':n+'.flac','parts':parts,**k}
import sys as _s
A_,Z_=(_s.argv[1:3]+['가','3'])[:2] if len(_s.argv)>2 else ('가','3')
if A_=='가': P['r433']=live('d1','x1d_a01/r433a_2',[[.9,1.53],[1.97,2.75]],fast=1.25,gap=0,lv=1.5,sh=.10,dirt=-11,pre=.10,post=.10); P['r458']=live('d2','x1d_b01/r433b_0',[[.04,.41],[.78,1.09]],fast=1.25,gap=0,lv=2,sh=.10,dirt=-11,pre=.06,post=.08)
else: P['r433']=live('d3','x1d_c01/r433c_0',[[.03,.73],[1.12,1.91],[2.23,2.6]],fast=1.22,gap=0,lv=1.5,sh=.10,dirt=-11,pre=.10,post=.10)
# 마지막 명령도 앞에서 부르던 것과 같은 모델의 녹음에서 쓴다. 다른 모델의 목소리는 이름이 같아도 다른 사람으로 들린다
ORD={'1':('f17',[[53.22,55.30]],[[56.43,56.86]],.92),'3':('f17',[[53.22,55.30]],[[56.43,56.86]],.92),'2':('f22',None,None,1.0)}[Z_]
n,p1,p2,sl=ORD; link(n,[ID[k] for k in A]); LEN={'1':4.35,'3':4.11,'2':2.6}[Z_]
if p1 is None: L=[l for l in json.load(open(T+n+'.json')) if l['id']==ID['d4']][0]['parts']; p1,p2=[[L[0][0],L[-2][1]]],[L[-1]]
say=sum(b-a for a,b in p1)+.255; P['r451']={'from':n+'.flac','parts':p1,'most':1.2,'lv':-1,'sh':.06,'roar':-29,'post':round(max(.1,LEN-say),2)}; P['r457']={'from':n+'.flac','parts':p2,'fast':sl,'lv':-2,'sh':.06,'roar':-29,'post':.3}; print('돌아간다 까지',LEN)
if Z_=='3': P['r456']=live('o2','x2o_p0/op_2',[[.03,.77]],lv=-1.5,sh=.04,dirt=-12,pre=.12,post=.30)
json.dump(P,open(T+'pick.json','w'),ensure_ascii=False,indent=1); print(len(P))
