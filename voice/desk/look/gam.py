"""끝 장면을 날려 본다. python3 gam.py 초,초,… 출력 [배율] [누를 때]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; T = [float(v) for v in a[1].split(',')]; L = Lab(8130, '?1950', w=844, h=390, dpr=float(a[3]) if len(a) > 3 else 1.5, ios=True, ls={'check-six-1950': {'gfx': '1'}}); g = L.g; g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.step(2)
L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); TOUR.start(8, 0); }"); g.wait_for_function("() => WAR.S.on && fight.all.length > 6 && !SCENE.S.dark", timeout=300000); L.step(4, 30)
L.ev("async () => { await CODA.ready(['gam']); TOUR.S.on = true; for (const k of ['ffGo', 'ffLast', 'ffMid', 'ffList']) { const e = document.getElementById(k); if (e) e.hidden = true; } CODA.begin(['gam'], () => {}); }"); t = 0; hit = float(a[4]) if len(a) > 4 else 8.2; done = 0
for x in T:
    while t < x - .07:
        n = min(4, max(1, round((x - t) * 30))); L.ev("() => draw_(false)"); L.step(n, 30); t += n / 30
        if not done and t > hit: L.ev("() => WAR.press('rock')"); done = 1
    L.ev("() => draw_(true)"); L.step(2, 30); t += 2 / 30; L.shot(f'{a[2]}_{x:g}', 92)
print(L.ev("() => fight.all.map(o => [o.slot, o.type, !!o.sunk, !!o.unseen, craft[o.slot]?.root.visible, craft[o.slot]?.main?.visible, o.pos.map(v => Math.round(v)), (p => [Math.round(p.x), Math.round(p.y), p.on])(spot(vis(o).pos || o.pos))].join(\" \"))"));
print(L.errs[:4], L.ev("() => [GAM.S.t, GAM.S.press, CODA.id]")); L.close()
