"""집 장면만 띄워서 시각마다 찍는다. python3 hm.py 이름 "t1,t2,..." [누르는 시각 또는 -1] [gfx] [배율] [가로 세로]"""
import sys, time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
import os; os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; name = a[1]; Tm = [float(v) for v in a[2].split(',')]; press = float(a[3]) if len(a) > 3 else 3.5; gfx = a[4] if len(a) > 4 else '1'; dpr = float(a[5]) if len(a) > 5 else 1.5; w, h = (int(a[6]), int(a[7])) if len(a) > 7 else (844, 390)
L = Lab(8130, '?1950', w=w, h=h, dpr=dpr, touch=True, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(500000); L.ready(t=500000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); t0 = time.time(); L.step(2)
L.ev("async () => { SCENE.start(); await YANG.ready(); CODA.S.ready = CODA.S.built = true; CODA.begin(['home']); }"); print('세움', round(time.time() - t0), 's', L.errs[:3], flush=True); P = []; pressed = press < 0
for T in Tm:
    while True:
        t = L.ev('() => YANG.S.t')
        if t >= T - .001: break
        if not pressed and t >= press: L.ev("() => document.getElementById('ffRock').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))"); pressed = True
        n = max(1, min(6, round((T - t) * 30))); L.ev("() => draw_(false)") if T - t > .4 else L.ev("() => draw_(true)"); L.step(n if T - t > .4 else 1, 30)
    L.ev("() => draw_(true)"); L.step(3, 240); P.append(L.shot(f'hm_{name}_{len(P)}', 92)); print(T, L.ev("() => [YANG.S.out.toFixed(2), YANG.S.mom && [YANG.S.mom.x, YANG.S.mom.z, YANG.S.mom.L, YANG.S.mom.stop].map(v => +(+v).toFixed(2)), renderer.info.render.triangles]"), flush=True)
sheet(P, L.out + f'hm_{name}.jpg', cols=2 if len(P) > 1 else 1, w=int(w * min(dpr, 1.6) if len(P) == 1 else 1000)); print(L.errs[:5]); print([l for l in L.logs if 'rror' in l][:4]); L.close()
