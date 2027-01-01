import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.step(2); L.ev("() => TOUR.start(1, 0, 2)"); L.step(20, 30)
L.ev("async () => { await CODA.ready(['dusk']); WAR.S.state = 'hold'; window.OVER = 0; CODA.begin(['dusk'], () => { window.OVER = 1; }); }"); t = 0
while t < 24:
    L.step(15, 30); t += .5
    if t > 11: print(round(t,1), L.ev("() => { const o = fight.foe, v = vis(o), q = APRON.poseAt(0, APRON.S.t), d = a => (a * 57.3).toFixed(2); return ['계산 기울기 ' + d(q.rol), '코 ' + d(Math.asin(q.n[1])), '기체 ' + d(Math.asin(cross(o.nose, o.u)[1])), '화면 ' + d(Math.asin(v.r[1])) + ' ' + d(Math.asin(v.n[1])), o.rock, o.shake, o.stall, o.alive, o.crashed, craft[o.slot].wreck ? 'wreck' : '', o.pos.map(v => +v.toFixed(2)).join(',')]; }"), flush=True)
print(L.errs[:2]); L.close()
