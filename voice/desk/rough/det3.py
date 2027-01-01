import json,os,sys; GAME='/home/claude/check-six'; sys.path.insert(0,GAME+'/tools/test/fifty')
from lab2 import *; import mis
src=open('/home/claude/work/rough/film.py',encoding='utf8').read(); q=dict(stage=[4,2,1]); no=sys.argv[1]
L=Lab(8130,'?1950&test',w=640,h=300,dpr=1,ios=True,ls={'check-six-1950':{'gfx':'0'}}); g=L.g; g.set_default_timeout(900000); L.ready(t=600000); L.hold()
i=src.index('L.ev("""() => { const roll'); j=src.index('L.ev("""() => { window.EV'); exec(src[i:j])
L.ev("""() => { window.LOG = []; const st = COMM.step; COMM.step = dt => { st(dt); const w = fight; LOG.push([NR_, w?.me?.pos[0], w?.red?.pos[0], w?.ds?.pos[0], w?.me?.thr, w?.me?.trigger ? 1 : 0, COMM.cur?.id || '', camera.position.x, w?.all?.filter(o => o.alive).length, w?.t]); }; }""")
go(); L.ev("() => { LOG.length = 0; }"); n=int(float(os.environ.get('TO','11'))*24)
for k in range(0,n,24): L.step(120,120)
json.dump(L.ev("() => LOG"),open(f'/tmp/d3_{no}.json','w')); print(no,L.errs[:2],flush=True); L.close()
