import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); g = L.g; g.set_default_timeout(60000); L.ready(t=300000)
L.ev("""() => { window.LOG = []; const R = document.documentElement.classList; for (const k of ['add', 'remove', 'toggle']) { const f = R[k].bind(R); R[k] = (...a) => { if (a.includes('quiet')) LOG.push([k, a.join(), +(performance.now() / 1000).toFixed(2), new Error().stack.split('\\n').slice(2, 5).map(s => s.trim().replace(/http.*\\//, '')).join(' < ')]); return f(...a); }; } TOUR.start(8, 1); }""")
def until(js, T=90):
    for _ in range(int(T * 5)):
        if L.ev(js): return
        g.wait_for_timeout(200)
def skip():
    id = L.ev("() => CODA.id")
    for _ in range(6):
        g.touchscreen.tap(420, 200); g.wait_for_timeout(120); r = L.ev("() => { const e = document.getElementById('ffSkip'), b = e.getBoundingClientRect(); return e.hidden ? null : [b.x + b.width / 2, b.y + b.height / 2]; }")
        if r: g.touchscreen.tap(*r); g.wait_for_timeout(300)
        if L.ev("() => CODA.id") != id: return print('넘김', id)
until("() => CODA.id === 'gam' && CODA.S.t > 1"); skip(); until("() => CODA.id === 'roll' && CODA.S.t > 1"); skip()
for i in range(6):
    g.wait_for_timeout(300); print(L.ev("() => [document.documentElement.className, getComputedStyle(document.getElementById('pad')).display, getComputedStyle(document.getElementById('pad')).opacity, SCENE.S.state, SCENE.S.dark, document.body.className, TOUR.S.on, document.getElementById('ffFact').hidden]"))
L.shot('cls2', 85)
for q in L.ev("() => LOG"): print(q)
print(L.errs[:3]); L.close()
