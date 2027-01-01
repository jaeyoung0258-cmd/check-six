import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.step(30, 30); print('표지', L.ev("() => +airU.uDusk.value.toFixed(3)"))
for m, i, p in ((1, 0, 0), (2, 1, 0), (2, 3, 0), (3, 0, 0), (4, 1, 0), (5, 0, 0), (6, 1, 0), (7, 2, 0), (8, 0, 0)):
    L.ev("([n, i, p]) => TOUR.start(n, i, p)", [m, i, p]); L.step(40, 30); print(m, i, L.ev("() => [+airU.uDusk.value.toFixed(3), REALM.S.on]"), flush=True)
print(L.errs[:2]); L.close()
