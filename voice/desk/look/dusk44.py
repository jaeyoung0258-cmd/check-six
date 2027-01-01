"""내리는 장면. python3 dusk44.py 초,… 출력 [배율] [단추 누를 때] [gfx] [w h]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; dpr = float(a[3]) if len(a) > 3 else 1; pr = float(a[4]) if len(a) > 4 else 24.5; gfx = a[5] if len(a) > 5 else '1'; w, h = (int(a[6]), int(a[7])) if len(a) > 7 else (844, 390)
L = Lab(8130, '?1950', w=w, h=h, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.step(2)
L.ev("() => TOUR.start(1, 0, 2)"); L.step(20, 30); print('비행', L.ev("() => [fight.me.type, fight.foe.type, fight.ds?.type, WAR.S.on]"))
L.ev("async () => { await CODA.ready(['dusk']); WAR.S.state = 'hold'; window.OVER = 0; CODA.begin(['dusk'], () => { window.OVER = 1; }); }"); t = 0; P = []
for x in map(float, a[1].split(',')):
    L.ev("() => draw_(false)")
    while t < x - .12:
        L.step(3, 30); t += .1
        if pr and t >= pr: L.ev("() => { const b = WAR.S.btn.cut; if (b && !b.hidden) WAR.press('cut'); }"); pr = 0
    L.ev("() => draw_(true)"); L.step(4, 30); t += 4 / 30; P.append(L.shot(f'{a[2]}_{x:g}', 90)); print(x, L.ev("() => [APRON.S.t.toFixed(2), OVER, ...[0,1,2].map(i => { const q = APRON.poseAt(i, APRON.S.t); return [q.p.map(v => +v.toFixed(1)).join(','), +q.v.toFixed(1), +q.h.toFixed(2)].join(' | '); })]") if not L.errs else L.errs[:3], flush=True)
    if L.errs: break
if len(P) > 2: print(sheet(P, L.out + a[2] + '.jpg', cols=3, w=600))
print(L.errs[:4]); L.close()
