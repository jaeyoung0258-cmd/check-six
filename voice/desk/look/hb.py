"""집 장면(home_b)을 정한 시각마다. python3 hb.py 초,… 출력 [배율] [누를 때] [장면]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; TT = [float(x) for x in a[1].split(',')]; out = a[2]; dpr = float(a[3]) if len(a) > 3 else 1; pr = float(a[4]) if len(a) > 4 else 2.4; shot = a[5] if len(a) > 5 else 'home_b'
L = Lab(8130, '?1950', w=844, h=390, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.step(2); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev("async l => { await CODA.ready(l); document.documentElement.classList.remove('quiet'); for (const k of ['ffGo', 'ffLast', 'ffMid', 'ffList']) { const e = document.getElementById(k); if (e) e.hidden = true; } window.OVER = 0; if (l[0] === 'yardmig') { const E = YANG.enter; YANG.enter = o => E({ ...o, ships: o.ships.map(s => ({ ...s, o: fight.foe })) }); } MIG52.go(fight, 'part'); fight.play.k = 1; CODA.begin(l, () => { window.OVER = 1; CODA.S.on = false; }); }", [shot])
P = []; t = 0; done = 0
for T in TT:
    while t < T - .07:
        L.step(1, 30); t += 1 / 30
        if not done and t > pr: done = 1; L.ev("() => { const b = document.getElementById('ffRock'); b.hidden = false; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); }")
    L.ev("() => draw_(true)"); L.step(2, 30); t += 2 / 30; P.append(L.shot(f'{out}_{len(P):02d}', 90)); L.ev("() => draw_(false)")
    print(round(t, 2), L.ev("() => YANG.S.q.ships.map(s => { const p = spot(s.o.pos); return [Math.round(p.x), Math.round(p.y), Math.round(p.z)]; })"), flush=True)
sheet(P, L.out + out + '.jpg', cols=3, w=640); print(L.errs[:3]); L.close()
