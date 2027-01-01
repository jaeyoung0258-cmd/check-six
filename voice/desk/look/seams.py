"""이음새: 넘기기 단추, 있었던 일 카드, 표지로 돌아가기, 다음 임무로 넘어가기"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=.9, ios=True, ls={'check-six-1950': {'gfx': '0'}}); g = L.g; g.set_default_timeout(400000); L.ready(t=300000); P = []; ST = "() => [SCENE.S.state, SCENE.S.dark || 0, CODA.S.on ? CODA.id : '', TOUR.S.id, TOUR.S.i, WAR.S.on ? WAR.S.n : '-', !document.getElementById('ffFact').hidden, !document.getElementById('ffSkip').hidden, !document.getElementById('ffWait').hidden, localStorage.getItem('check-six-1950-end')]"
def shot(n): P.append(L.shot('seam_' + n, 88)); print(n, L.ev(ST), flush=True)
def until(js, T=60):
    for _ in range(int(T * 5)):
        if L.ev(js): return True
        g.wait_for_timeout(200)
    print('기다리다 지침', js, L.ev(ST)); return False
def skip():
    id = L.ev("() => CODA.id")
    for _ in range(6):
        g.touchscreen.tap(420, 200); g.wait_for_timeout(120); r = L.ev("() => { const e = document.getElementById('ffSkip'), b = e.getBoundingClientRect(); return e.hidden ? null : [b.x + b.width / 2, b.y + b.height / 2]; }")
        if r: g.touchscreen.tap(*r); g.wait_for_timeout(500)
        if L.ev("() => CODA.id") != id: return print('넘김', id)
    print('못 넘김', id)
shot('cover0'); L.ev("() => { TOUR.start(8, 1); }"); until("() => CODA.id === 'gam' && CODA.S.t > 2.5", 200); L.ev("() => { document.getElementById('ffSkip').hidden = false; }"); shot('skip'); skip(); until("() => CODA.id === 'roll' && CODA.S.t > 6", 120); shot('roll'); skip(); g.wait_for_timeout(1500); g.wait_for_timeout(1500); shot('fact8'); g.touchscreen.tap(300, 200); until("() => SCENE.S.state === 'cover'", 60); g.wait_for_timeout(2600); shot('cover1')
L.ev("() => { TOUR.start(1, 1); }"); until("() => CODA.id === 'd44' && CODA.S.t > 2.5", 200); shot('d44')
for k in ('d44', 'd45', 'map'): until(f"() => CODA.id === '{k}' && CODA.S.t > .4", 60); skip()
g.wait_for_timeout(1500); shot('fact1'); until("() => CODA.id === 'file' && CODA.S.t > 2", 160); shot('file')
print(L.errs[:4]); sheet(P, L.out + 'seams.jpg', cols=2, w=844); L.close()
