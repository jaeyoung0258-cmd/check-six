"""임무마다 한 장씩. python3 tourlook.py 출력 [배율] '임무,줄,구간,초;…'"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *
a = sys.argv; dpr = float(a[2]) if len(a) > 2 else 1; Q = a[3] if len(a) > 3 else '1,0,0,8;2,1,0,6;2,3,0,34;3,0,0,14;4,0,0,8;4,1,0,8;5,0,0,10;6,1,0,8;6,5,0,8;7,2,0,12;8,0,0,10;8,0,2,10'
L = Lab(8130, '?1950', w=int(os.environ.get('VW', 844)), h=int(os.environ.get('VH', 390)), dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': os.environ.get('GFX', '1')}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT, mis.KIND['good']); L.step(2); P = []
for q in Q.split(';'):
    m, i, p, t = q.split(','); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [int(m), int(i), int(p)]); L.step(int(float(t) * 60), 60); L.ev("() => draw_(true)"); L.step(3, 30); P.append(L.shot(f'{a[1]}_{m}_{i}_{p}', 90)); L.ev("() => draw_(false)"); print(q, L.errs[:1], flush=True)
print(sheet(P, L.out + a[1] + '.jpg', cols=3, w=640)); L.close()
