"""장면 하나를 몇 초로 돌려 놓고 한 장. python3 one.py 장면 초 출력 [배율]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; L = Lab(8130, '?1950', w=844, h=390, dpr=float(a[4]) if len(a) > 4 else 1.5, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.step(2); L.ev("async l => { await CODA.ready(l); TOUR.S.on = true; document.documentElement.classList.remove('quiet'); for (const k of ['ffGo', 'ffLast', 'ffMid', 'ffList']) { const e = document.getElementById(k); if (e) e.hidden = true; } CODA.begin(l, () => {}); }", [a[1]]); t = 0
for x in a[2].split(','):
    while t < float(x): L.step(15, 30); t += .5
    L.shot(f'{a[3]}_{x}', 90)
print(L.errs[:3]); L.close()
