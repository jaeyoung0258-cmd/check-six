"""이름 장면의 뒷부분만. python3 late.py 초,… 출력"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a=sys.argv; L = Lab(8130, '?1950', w=844, h=390, dpr=1.5, ios=True, ls={'check-six-1950': {'gfx': '1'}}); g=L.g; g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.step(2); L.ev("async () => { await CODA.ready(['roll']); TOUR.S.on = true; document.documentElement.classList.remove('quiet'); for (const k of ['ffGo', 'ffLast', 'ffMid', 'ffList']) { const e = document.getElementById(k); if (e) e.hidden = true; } CODA.begin(['roll'], () => {}); }"); t=0
for x in a[1].split(','):
    x=float(x)
    if x-t>4: L.ev("d => { CODA.S.t += d; }", x-t-3); t=x-3; L.step(6,30); t+=.2; g.wait_for_timeout(900)
    while t<x: L.step(6,30); t+=.2
    L.shot(f'{a[2]}_{x:g}',90)
print(L.errs[:3]); L.close()
