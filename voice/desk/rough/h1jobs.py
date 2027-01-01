"""원호와 덕수는 전부 여섯 번씩. 최 소령과 형은 후보를 견주고, 나머지는 세 번씩"""
import sys; sys.path.insert(0,'/home/claude/work/rough'); import emo,sol
X='ko-kr-'; J=emo.jobs('hA',{'won':'Algenib','tell':'Algenib','deok':'Puck'},sess=2)
C=set('b28 b42 b44 b53'.split()); S=set('r101 r108 r115 r124 r604 r607 r610 n62 n66 n72 b63'.split())
for i,v in enumerate(['Algieba','Charon','Sadaltager','Iapetus','Enceladus','Schedar']): J+=emo.jobs(f'c{i+1}',{'choi':v},only=C)
for i,v in enumerate(['Algieba','Charon',X+'csagent-8','Iapetus','Alnilam',X+'podcaster-10']): J+=emo.jobs(f's{i+1}',{'seop':v},only=S)
J+=emo.jobs('hB',{'oh':'Orus','tower':X+'csagent-2','bomb':'Enceladus','yun':'Fenrir','kang':'Sadaltager','cho':'Iapetus','n1':'Umbriel','n2':X+'podcaster-10','n3':X+'techagent-9'})
sol.write(J)
