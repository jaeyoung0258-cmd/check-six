"""두 번째 녹음. 젊은 조종사들을 더 걸걸한 목소리로, 관제는 요를 붙여서, 약했던 줄은 다시"""
import sys; sys.path.insert(0,'/home/claude/work/rough'); import imp
K='ko-kr-'; L=imp.book.LINES
C={'won':'Algenib','tell':'Algenib','deok':'Puck','choi':'Schedar','seop':'Algieba','tower':K+'storyteller-5','oh':'Orus','bomb':K+'csagent-2','yun':'Fenrir','kang':'Iapetus','cho':'Umbriel','n1':'Rasalgethi','n2':'Sadachbia','n3':'Enceladus'}
whole={k for k in L if L[k][0]['role'] in ('oh','yun','kang','cho','n1','n2','n3','tower')}
weak=set('p2 b21 b35 b41 b47 b55 n61 n64 n72 r107 r110 r109 r114 r118 r120 r123 r204 r213 r214 r303 r315 r316 r317 r402 r410 r411 r412 r502 r505 r612 r614 r615 r616 r702 r713 r716 r722 r727 r809 r810 b71 b75 g01 g02 g03 g04 g06 g07 g08 g31 g32 g33 g34'.split()); imp.TIDY=1; J=[]
imp.STYLE='c'; J+=imp.jobs('mA',C,only=whole|weak,sess=1,reps=3,first=0); imp.STYLE='b'; J+=imp.jobs('mA',C,only=whole|weak,sess=1,reps=3,first=3)
imp.write(J,together=5)
