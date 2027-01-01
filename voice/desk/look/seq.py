"""한 구간을 처음부터 촘촘히 찍는다(그리기를 늘 켜 둔다). python3 seq.py 번호 줄 구간 시작초 끝초 간격 출력 [솜씨] [배율] [칸] [gfx]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *
a = sys.argv; no, line, part, t0, t1, ev, out = int(a[1]), int(a[2]), int(a[3]), float(a[4]), float(a[5]), float(a[6]), a[7]; kind = a[8] if len(a) > 8 else 'good'; dpr = float(a[9]) if len(a) > 9 else .7; cols = int(a[10]) if len(a) > 10 else 4; gfx = a[11] if len(a) > 11 else '1'
L = Lab(8130, '?1950', w=844, h=390, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT, mis.KIND[kind]); L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [no, line, part])
t = 0; P = []; nx = t0
while t < t1:
    gap = nx - t - .07
    while gap > 1/60: n = max(1, round(min(.25, gap) * 60)); L.step(n, 60); t += n / 60; gap = nx - t - .07
    L.ev("() => draw_(true)"); L.step(2, 30); t += 2 / 30; P.append(L.shot(f'{out}_{len(P):02d}', 88)); L.ev("() => draw_(false)"); nx += ev
    if L.errs: print(L.errs[:3]); break
sheet(P, L.out + out + '.jpg', cols=cols, w=560); print(len(P), L.errs[:3]); L.close()
