"""집 장면에서 두 비행기의 화면 자리를 숫자로. python3 hbn.py '<ships JS>' """
import sys, os, json; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.step(2); L.ev("() => { renderer.render = () => {}; }"); L.ev("async () => { await CODA.ready(['home_b']); }")
for js in sys.argv[1:]:
    L.ev("js => { MIG52.go(fight, 'part'); fight.play.k = 1; CODA.SHOTS.home_b.in = () => { YANG.enter({ T: 23, ships: eval(js) }); }; CODA.begin(['home_b'], () => { CODA.S.on = false; }); }", js); t = 0; print(js)
    for i in range(34):
        L.step(15, 30); t += .5
        if t < 3: continue
        r = L.ev("() => YANG.S.q.ships.map(s => { const p = spot(s.o.pos), E = YANG.eye(), d = sub(s.o.pos, E); return [Math.round(p.x), Math.round(p.y), Math.round(p.z), +d[1].toFixed(1)]; })")
        print(f'{t:5.1f}', '  '.join('x%5d y%5d z%4d h%6.1f' % tuple(q) for q in r))
    L.ev("() => { CODA.stop(); }")
print(L.errs[:3]); L.close()
