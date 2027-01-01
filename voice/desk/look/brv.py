"""다리 둘레를 정한 자리에서 본다. python3 brv.py 4|5 'u,h,v>u,h,v:화각;…' 출력 [배율]  (u 다리를 따라, h 상판에서 위, v 옆) R 로 시작하면 공격해 들어가는 길: 'R거리,높이,옆'"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; dpr = float(a[4]) if len(a) > 4 else 1; m = [4, 1, 0] if a[1] == '4' else [5, 0, 0]
L = Lab(8130, '?1950', w=874, h=402, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': os.environ.get('GFX', '3')}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); post.draw = () => {}; }"); L.ev("([n, i, p]) => TOUR.start(n, i, p)", m); L.step(40, 60); P = []
if os.environ.get('JS'): L.ev(os.environ['JS'])
for q in a[2].split(';'):
    if q[0] == 'R': d, h, s = map(float, q[1:].split(',')); js = "([d, h, s]) => { const F = [Math.sin(144*Math.PI/180), 0, -Math.cos(144*Math.PI/180)], R = cross(F, UP), B = BRIDGE.S.p; const p = add(add([B[0], BRIDGE.S.y, B[2]], mul(F, -d)), add(mul(R, s), [0, h, 0])); return [p, add([B[0], BRIDGE.S.y + 8, B[2]], [0, 0, 0]), 58]; }"; c = L.ev(js, [d, h, s])
    else: u, r = q.split('>'); t, f = r.split(':'); c = L.ev("([a, b, f]) => [BRIDGE.at(...a), BRIDGE.at(...b), wideFov(f)]", [[float(v) for v in u.split(',')], [float(v) for v in t.split(',')], float(f)])
    print(q, [round(v) for v in c[0]], 'ground', L.ev("p => groundAt(p[0], p[2])", c[0]), flush=True)
    L.ev("([p, t, f]) => { post.draw = (...q) => { view.pos = p.slice(); view.f = norm(sub(t, p)); view.shake = 0; camera.position.fromArray(p); camera.up.set(0, 1, 0); camera.lookAt(...t); camera.fov = f; camera.near = .5; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); REALM.S.now.world.shared.uEye.value.copy(camera.position); for (const s in craft) craft[s].root.visible = false; g.clearRect(0, 0, W, H); return R0(...q); }; }", c); L.step(4, 30); L.ev("() => { g.clearRect(0, 0, W, H); }"); P.append(L.shot(f'{a[3]}_{len(P)}', 92))
if len(P) > 1: print(sheet(P, L.out + a[3] + '.jpg', cols=2, w=874))
print(L.errs[:2]); L.close()
