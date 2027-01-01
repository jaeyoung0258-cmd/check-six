"""기체를 가까이서 본다. python3 kitv.py 임무,줄,구간 '앞,위,오른;…(카메라 자리, 기체에서 m)' 출력 [보는 곳 앞,위,오른] [화각] [배율]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; m = [int(v) for v in a[1].split(',')]; look = [float(v) for v in a[4].split(',')] if len(a) > 4 else [0, 0, 0]; fov = float(a[5]) if len(a) > 5 else 40; dpr = float(a[6]) if len(a) > 6 else 1
L = Lab(8130, '?1950', w=844, h=480, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': '3'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); post.draw = () => {}; window.drawHud0 = drawHud; }")
L.ev("([n, i, p]) => TOUR.start(n, i, p)", m); L.step(int(float(os.environ.get('T', 2)) * 60), 60); P = []
if os.environ.get('JS'): L.ev(os.environ['JS'])
for q in a[2].split(';'):
    c = [float(v) for v in q.split(',')]
    L.ev("([c, l, fov]) => { const P_ = (o, [x, y, z]) => local(vis(o), [x, y, z]); post.draw = (...q) => { const v = vis(fight.me), p = P_(fight.me, c), t = P_(fight.me, l); view.pos = p.slice(); view.f = norm(sub(t, p)); camera.position.fromArray(p); camera.up.fromArray(v.u || UP); camera.lookAt(...t); camera.fov = fov; camera.near = .3; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); g.clearRect(0, 0, W, H); return R0(...q); }; }", [c, look, fov]); L.step(3, 60); P.append(L.shot(f'{a[3]}_{len(P)}', 92))
sheet(P, L.out + a[3] + '.jpg', cols=2, w=844) if len(P) > 1 else None; print(P, L.errs[:2]); L.close()
