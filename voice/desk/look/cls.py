import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); g = L.g; g.set_default_timeout(60000); L.ready(t=300000)
L.ev("""() => { window.LOG = []; const R = document.documentElement.classList; for (const k of ['add', 'remove', 'toggle']) { const f = R[k].bind(R); R[k] = (...a) => { if (a[0] === 'quiet') LOG.push([k, a[1], +(performance.now() / 1000).toFixed(2), new Error().stack.split('\\n').slice(2, 5).map(s => s.trim().replace(/http.*\\//, '')).join(' < ')]); return f(...a); }; } TOUR.start(8, 1); }""")
def until(js, T=90):
    for _ in range(int(T * 5)):
        if L.ev(js): return
        g.wait_for_timeout(200)
until("() => CODA.id === 'gam' && CODA.S.t > 1"); L.ev("() => CODA.skip()"); until("() => CODA.id === 'roll' && CODA.S.t > 1"); L.ev("() => CODA.skip()"); g.wait_for_timeout(1500)
print(L.ev("() => [document.documentElement.className, getComputedStyle(document.getElementById('pad')).display, SCENE.S.state, document.body.className]"))
for q in L.ev("() => LOG"): print(q)
print(L.errs[:3]); L.close()
