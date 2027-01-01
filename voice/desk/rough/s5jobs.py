import sys; sys.path.insert(0,'/home/claude/work/rough'); import imp
V={'1':{'won':'Schedar','tell':'Schedar','deok':'Rasalgethi','choi':'Algieba','seop':'Algenib'},'2':{'won':'Algenib','tell':'Algenib','deok':'Puck','choi':'Schedar','seop':'Umbriel'},'3':{'won':'Orus','tell':'Orus','deok':'Fenrir','choi':'Algieba','seop':'Enceladus'}}
F=set('r415 r416 r417 r418 r419 r420 r421'.split()); C=set('b42 b43 b46 n11 n12 n41 n42 n43 n61 n62 n63 r220 r221'.split()); J=[]
for v,c in V.items(): J+=imp.jobs('u'+v,c,only=F,sess=2,reps=3)+imp.jobs('u'+v,c,only=C,sess=1,reps=3,first=6)
imp.write(J)
