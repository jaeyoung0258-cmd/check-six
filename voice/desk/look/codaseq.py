"""이야기 장면 하나를 촘촘히. python3 codaseq.py 장면[,장면] 시작 끝 간격 출력 [배율] [임무 줄 구간: 먼저 켜 둘 임무]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *
a = sys.argv; S = a[1].split(','); t0, t1, dt = map(float, a[2:5]); dpr = float(a[6]) if len(a) > 6 else 1
L = Lab(8130, '?1950', w=874, h=402, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': os.environ.get('GFX', '3')}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.step(2)
if len(a) > 9: L.ev("([n, i, p]) => TOUR.start(n, i, p)", [int(v) for v in a[7:10]]); L.step(60, 30); L.ev("() => { WAR.S.state = 'hold'; }")
L.ev("async S => { await CODA.ready(S); if (S.includes('strip') || S.includes('andong')) await CODA.prep(); window.OVER = 0; document.getElementById('ff').style.display = 'none'; CODA.begin(S, () => { window.OVER = 1; }); }", S); t = 0; P = []; x = t0
while x <= t1 + 1e-6 and not L.ev("() => OVER"):
    while t < x - .1: L.step(2, 30); t += 2 / 30
    L.ev("() => draw_(true)"); L.step(2, 30); t += 2 / 30; P.append(L.shot(f'{a[5]}_{len(P):02d}', 90)); L.ev("() => draw_(false)"); print(round(t, 2), L.ev("() => [CODA.id, +(CODA.S.t || 0).toFixed(2)]"), L.errs[:1], flush=True); x += dt
print(sheet(P, L.out + a[5] + '.jpg', cols=3, w=600)); L.close()
