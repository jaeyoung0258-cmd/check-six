"""277줄 전부. 고함은 9번, 말은 6번. 형, 오기택, 강문식은 다른 목소리로도 3번씩"""
import sys; sys.path.insert(0,'/home/claude/work/rough'); import imp
K='ko-kr-'
A={'won':'Algenib','tell':'Algenib','deok':'Puck','choi':'Schedar','seop':'Algieba','tower':K+'storyteller-5','oh':'Iapetus','bomb':K+'csagent-2','yun':K+'commercial-4','kang':'Orus','cho':'Sadaltager','n1':'Achird','n2':K+'podcaster-10','n3':K+'storyteller-10'}
B={**A,'seop':'Umbriel','oh':'Orus','kang':'Iapetus'}
L=imp.book.LINES; hot={k for k in L if L[k][0]['loud']}; cool=set(L)-hot; alt={k for k in L if L[k][0]['role'] in ('seop','oh','kang')}; J=[]
imp.STYLE='c'; J+=imp.jobs('kA',A,only=hot,sess=2,reps=3,first=0); J+=imp.jobs('kA',A,only=cool,sess=1,reps=3,first=0); J+=imp.jobs('kB',B,only=alt,sess=1,reps=3,first=0)
imp.STYLE='b'; J+=imp.jobs('kA',A,only=hot,sess=1,reps=3,first=6); J+=imp.jobs('kA',A,only=cool,sess=1,reps=3,first=3)
imp.write(J)
