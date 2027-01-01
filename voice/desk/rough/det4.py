"""앞서 얼마나 돌렸든 다시 시작하면 똑같이 흘러가는지 한 창에서 본다"""
import json,os,sys; GAME='/home/claude/check-six'; sys.path.insert(0,GAME+'/tools/test/fifty')
from lab2 import *; import mis
src=open('/home/claude/work/rough/film.py',encoding='utf8').read(); q=dict(stage=[4,2,1])
L=Lab(8130,'?1950&test',w=640,h=300,dpr=1,ios=True,ls={'check-six-1950':{'gfx':'0'}}); g=L.g; g.set_default_timeout(900000); L.ready(t=600000); L.hold()
i=src.index('L.ev("""() => { const roll'); j=src.index('go(); L.ev("() => { CK = 0;'); exec(src[i:j])
RESET=os.environ.get('RESET',''); R=[]
L.ev("() => { window.LG = []; const st = COMM.step; COMM.step = dt => { st(dt); const w = fight, m = w?.me; LG.push([NR_, ...(m?.pos || []), m?.u && JSON.stringify(m.u), m?.thr, '', camera.position.x]); }; }")
for warm in (0,333,777):
    print(warm,L.errs[:2],flush=True); go(); L.step(warm,120) if warm else 0
    if RESET: L.ev(RESET)
    go(); L.ev("() => { LG.length = 0; }"); L.step(240,120); R.append(L.ev("() => LG"))
for r in R[1:]:
    for c,n in enumerate(['난수','x','y','z','u','thr','GRIP','cam']):
        k=next((i for i,(a,b) in enumerate(zip(R[0],r)) if a[c]!=b[c]),None); print(n,k, (str(R[0][k][c])[:300],str(r[k][c])[:300]) if k is not None else '')
    print('--')
print(L.errs[:2]); L.close()
