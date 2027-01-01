import json,re,sys,numpy as np
src=open('/home/claude/check-six/lines.js',encoding='utf8').read(); T=dict(re.findall(r"(\w+): '((?:[^'\\]|\\.)*\|(?:[^'\\]|\\.)*)'",src))
R={}
for l in open(sys.argv[1]):
    if ' {' not in l: continue
    p,j=l.split(' {',1); k=re.split(r'[_.]',p.split('/')[-1])[0]; R[k]=json.loads('{'+j)
G={}
for k,d in R.items(): G.setdefault('내레이션' if k[0]=='n' else '브리핑' if k[0]=='b' else '무전',[]).append(d)
for g,L in G.items():
    f=lambda q:[d[q] for d in L if d.get(q) is not None]
    print(g,len(L),'빠르기',np.median(f('rate')),np.percentile(f('rate'),[10,90]).round(1),'높낮이폭',round(float(np.median(f('f0sd'))),1),'ovrl',round(float(np.median(f('ovrl'))),2),'p808',round(float(np.median(f('p808'))),2),'eff',round(float(np.median(f('eff'))),1),'ok',round(float(np.mean(f('ok'))),2))
