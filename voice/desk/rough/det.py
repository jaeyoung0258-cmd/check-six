"""같은 장면이 그리든 안 그리든 똑같이 흘러가는지 본다"""
import sys,os,json,time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from lab2 import *; import mis
SEED="""() => { let s = 1950; window.seed_ = v => { s = v; }; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; window.NR = (window.NR || 0) + 1; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
 const sim = Math.random; let q = 7; window.art_ = v => { q = v; }; const art = () => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, D0 = post.draw.bind(post);
 window.R0 = (...a) => { Math.random = art; try { return D0(...a); } finally { Math.random = sim; } }; window.draw_ = on => { post.draw = on ? R0 : () => { scene.updateMatrixWorld(); camera.updateMatrixWorld(); }; }; draw_(false); performance.now = () => window.__now; Date.now = () => 1.75e12 + window.__now; }"""
def boot(w=640,h=300,dpr=1,gfx='0'):
    L=Lab(8130,'?1950&test',w=w,h=h,dpr=dpr,ios=True,ls={'check-six-1950':{'gfx':gfx}}); L.g.set_default_timeout(900000); L.ready(t=600000); L.hold(); L.ev(SEED); L.ev(mis.BOT,mis.KIND['good']); L.step(2); return L
STATE="""() => { const w = fight, r = v => +v.toFixed(3); return JSON.stringify({ n: NR, me: w.me.pos.map(r), d: w.ds?.pos.map(r), red: w.red?.pos.map(r), cam: [camera.position.x, camera.position.y, camera.position.z].map(r), fov: r(camera.fov), id: COMM.cur?.id || '' }); }"""
if __name__=='__main__':
    how=sys.argv[1]; L=boot(); st=[4,2,1]
    if 'W' in how: L.ev("([m,i,p]) => TOUR.start(m,i,p)",st); L.step(240,120); L.g.wait_for_timeout(4000); L.step(240,120); L.g.wait_for_timeout(1500)
    L.ev("() => { seed_(1950); art_(7); NR = 0; }"); L.ev("([m,i,p]) => TOUR.start(m,i,p)",st)
    for k in range(0,int(os.environ.get('TO','46'))*24):
        if 'D' in how: L.step(4,120); L.ev("() => draw_(true)"); L.step(1,120); L.ev("() => draw_(false)")
        elif k%24==0: L.step(120,120)
        if k%24==23 and (k//24)%5==4: print(k//24+1,L.ev(STATE),flush=True)
    print(L.errs[:3]); L.close()
