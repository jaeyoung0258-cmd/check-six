"""다시 받은 두 줄을 재고 추린다.  fix1read.py"""
import sys,glob,os,json,numpy as np; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
import ear,low,cutlines as K
V='/home/claude/work/vox/voice/live/'; TX={'r451':'전원, 남쪽으로. 돌아간다.','r433a':'더! 더 꺾어! 안 떨어져!','r433b':'더! 더! 안 떨어져! 더 꺾어!','r433c':'더 꺾어! 안 떨어져! 더!'}; R=[]
for f in sorted(glob.glob(V+'x1*/*.flac')):
    n='/'.join(f.split('/')[-2:])[:-5]; i=os.path.basename(f).split('_')[0]; t=TX['r451'] if i[:4]=='r451' else TX[i]; x=ear.load(f,24000).astype('f8'); y=ear.load(f,16000).astype('f4'); B=K.blocks(x); 
    if not B: continue
    h=ear.hear(y); ok=ear.match(t,h); a,b=B[0][0],B[-1][1]; d=low.one(x[int(a*24000):int(b*24000)]); gap=max([q[0]-p[1] for p,q in zip(B,B[1:])] or [0]); R.append(dict(n=n,ok=round(float(ok),2),sec=round(b-a,2),gap=round(gap,2),f0=d.get('f0'),top=d.get('top'),hnr=d.get('hnr'),eff=d.get('eff'),heard=h,B=[[round(u,2),round(v,2)] for u,v in B]))
json.dump(R,open('/home/claude/work/rough/fix1.json','w'),ensure_ascii=False)
for k in ('r451','r433'):
    L=[r for r in R if '/'+k in r['n']]; print(k,len(L)); [print('  ',r['n'],r['ok'],r['sec'],'초 쉼',r['gap'],'높이',r['f0'],r['top'],'맑기',r['hnr'],'힘',r['eff'],'|',r['heard'][:40]) for r in sorted(L,key=lambda r:(-(r['ok']>.75),r['sec'] if k=='r433' else -r['ok']))]
