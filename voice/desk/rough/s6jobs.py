import sys; sys.path.insert(0,'/home/claude/work/rough'); import imp
c={'won':'Algenib','tell':'Algenib','deok':'Puck','choi':'Schedar','seop':'Algieba'}; F=set('r415 r416 r417 r418 r419 r420 r421'.split()); C=set('b42 b43 b46 n11 n12 n41 n43 n61 n62 n63 r220 r221'.split()); J=[]
for v in 'abc': imp.STYLE=v; J+=imp.jobs('v'+v,c,only=F|C,sess=1,reps=3,first=0,most=4)
imp.write(J)
