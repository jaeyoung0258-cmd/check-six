import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); g = L.g; g.set_default_timeout(60000); L.ready(t=300000)
L.ev("() => { window.EV = []; for (const k of ['pointerdown', 'touchstart']) addEventListener(k, e => EV.push([k, e.target.id || e.target.tagName, CODA.S.on, SCENE.S.dark, !!CODA.now()?.hidden, performance.now() | 0]), true); addEventListener('pointerdown', e => EV.push(['bubble', e.target.id || e.target.tagName]), false); TOUR.start(8, 1); }")
for _ in range(600):
    if L.ev("() => CODA.id === 'gam' && CODA.S.t > 1.5"): break
    g.wait_for_timeout(200)
print('at gam', L.ev("() => [CODA.id, CODA.S.t]")); g.touchscreen.tap(420, 200)
for i in range(12): print(L.ev("() => [document.getElementById('ffSkip').hidden, EV.length, performance.now() | 0, CODA.S.t.toFixed(1)]")); g.wait_for_timeout(250)
print(L.ev("() => EV")); print(L.errs[:3]); L.close()
