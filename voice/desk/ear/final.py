"""재 놓은 녹음을 모아서 줄마다 하나씩 고르고, /home/claude/work/final 에 <번호>.flac 로 모은다. final.py seop=nb,nd kang=nb,nd … (나머지는 na,nc,nd,nf)"""
import sys,json,os,re,shutil; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import book,choose
from spec import tone
V='/home/claude/work/vox/voice/live/'; O='/home/claude/work/final/'; HAND=json.load(open('hand.json')) if os.path.exists('hand.json') else {}
SRC={'*':['na','nc','nd','nf','ng','nh'],'seop':['nb','nd','nf','ng','nh'],'kang':['nb','nd','nf','ng','nh'],'yun':['nb','ng','nh']}
for a in sys.argv[1:]:
    if '=' in a: r,s=a.split('='); SRC[r]=s.split(',')
MANY=set('r408 r409 r410 r314 r102 r103 r104 r105 r106 r109 r110'.split())|{k for k in book.T if k[0]=='g'}
R={}
for n in {x for L in SRC.values() for x in L}:
    f=f'/home/claude/work/ear/{n}.json'
    if not os.path.exists(f): continue
    for p,d in json.load(open(f)).items():
        k=re.split(r'[_.]',p.split('/')[1])[0]
        if k not in book.LINES: continue
        if n in SRC.get(book.LINES[k][0]['role'],SRC['*']): R[p]=d
json.dump(R,open('/home/claude/work/ear/all.json','w')); C=choose.pick('all',most=8)
shutil.rmtree(O,ignore_errors=True); os.makedirs(O); USE={}
from gaps import extra
for k,L in C.items():      # 조용한 말은, 아무 데서나 끊어 읽은 것을 뒤로 돌린다
    if tone(k)!='shout': C[k]=sorted([(round(r[0]-.16*extra(r[1],k)[0],2),*r[1:]) for r in L],reverse=True)
SV=json.load(open('survive.json')) if os.path.exists('survive.json') else {}
for k,L in C.items():      # 무전으로 처리한 뒤에도 들리는 것을 앞으로
    w=2.4 if tone(k)=='shout' else 1.0; C[k]=sorted([(round(r[0]+w*(SV.get(r[1],[.6])[0]-.9),2),*r[1:]) for r in L],reverse=True)
for k in book.T:
    if k not in C: print('없음',k); continue
    L=C[k]; h=HAND.get(k); L=([r for r in L if r[1]==h]+[r for r in L if r[1]!=h]) if h else L; pick=[L[0]]
    if k in MANY:
        for r in L[1:]:
            if len(pick)<3 and SV.get(r[1],[1])[0]>.62 and r[0]>L[0][0]-1.5 and r[4]>=min(.85,L[0][4]-.1) and not r[8]: pick.append(r)
    for s,r in zip(('','_b','_c'),pick): shutil.copy(V+r[1],O+k+s+'.flac')
    USE[k]=[r[1] for r in pick]
for f in sorted(os.listdir('/home/claude/work/splice')): shutil.copy('/home/claude/work/splice/'+f,O+f); USE[f[:-5].split('_')[0]]=['splice/'+f]
json.dump({'use':USE,'top':C},open('/home/claude/work/ear/final.json','w'),ensure_ascii=False,indent=0)
import numpy as np
for t in ('quiet','plain','shout'): q=[C[k][0] for k in C if tone(k)==t]; print(t,len(q),'점수',round(np.mean([r[0] for r in q]),2),'맞음',round(np.mean([r[4] for r in q]),3),'빠르기',round(np.median([r[3] for r in q]),2),'높이',np.median([r[5] or 0 for r in q]),'세기',np.median([r[6] for r in q]))
print('줄',len(USE),'파일',len(os.listdir(O)),'걸리는 줄',[(k,C[k][0][4],C[k][0][8]) for k in C if C[k][0][4]<.75 or C[k][0][8]])
from collections import Counter; print(Counter(v[0].split('_')[0] for v in USE.values()))
