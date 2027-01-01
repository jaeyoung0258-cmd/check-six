import sys, os, time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.step(2); L.ev("() => TOUR.start(1, 0, 2)"); L.step(20, 30)
L.ev("async () => { await CODA.ready(['dusk']); WAR.S.state = 'hold'; window.OVER = 0; CODA.begin(['dusk'], () => { window.OVER = 1; }); }"); t = 0; t0 = time.time(); last = None
while t < 24:
    L.step(3, 30); t += .1; r = L.ev("() => { const o = fight.foe, q = APRON.poseAt(0, APRON.S.t), d = a => +(a * 57.3).toFixed(1); return [d(Math.asin(q.n[1])), d(Math.asin(o.nose[1])), +fight.play.T.toFixed(1), +fight.play.t.toFixed(1), WAR.S.state, SCENE.S.state, o.rail ? String(o.rail.fly).slice(0, 40) : 'null', o.pin]; }")
    if r[2:] != last or abs(r[0] - r[1]) > .3: print(round(t, 1), round(time.time() - t0, 1), r, flush=True)
    last = r[2:]
    if abs(r[0] - r[1]) > .3 and t > 1: break
print(L.errs[:2]); L.close()
