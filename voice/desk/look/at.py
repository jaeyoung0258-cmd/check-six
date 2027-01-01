"""임무의 한 때를 크게 한 장. python3 at.py 임무 줄 구간 초,… 출력 [배율] [gfx] [w] [h] [JS]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *
a = sys.argv; m, i, p = map(int, a[1:4]); out = a[5]; dpr = float(a[6]) if len(a) > 6 else 1.5; gfx = a[7] if len(a) > 7 else '1'; w = int(a[8]) if len(a) > 8 else 844; h = int(a[9]) if len(a) > 9 else 390
L = Lab(8130, '?1950', w=w, h=h, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT, mis.KIND[os.environ.get('BOT', 'good')]); L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [m, i, p]); t = 0
for x in map(float, a[4].split(',')):
    while t < x - .1: L.step(10, 60); t += 1 / 6
    if len(a) > 10: L.ev(a[10])
    L.ev("() => draw_(true)"); L.step(3, 30); t += .1; print(L.shot(f'{out}_{x:g}', 90)); L.ev("() => draw_(false)")
print(L.errs[:2]); L.close()
