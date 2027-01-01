import sys; sys.path.insert(0,'/home/claude/work/rough'); import imp
V={'x':{'won':'Algenib','tell':'Algenib','deok':'Puck','choi':'Schedar','seop':'Umbriel'},'y':{'won':'Enceladus','tell':'Enceladus','deok':'Fenrir','choi':'Algieba','seop':'Algieba'},'z':{'won':'Schedar','tell':'Schedar','deok':'Rasalgethi','choi':'ko-kr-csagent-2','seop':'Enceladus'}}
O=set('b42 b43 b46 r415 r416 r417 r418 r419 r420 r421 r220 r221 n11 n12 n41 n42 n43 n77 n61 n62 n63'.split()); J=[]
for v,c in V.items(): J+=imp.jobs('q'+v,c,only=O,sess=1,reps=3)
imp.write(J)
