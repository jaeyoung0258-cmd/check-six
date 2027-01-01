"""바다를 위에서 내려다본다. python3 sea.py 곳 x,y,z 방향도 내림도 출력 [JS]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; L = Lab(8130, '?1950', w=874, h=402, dpr=float(os.environ.get('DPR', 1.5)), ios=True, ls={'check-six-1950': {'gfx': os.environ.get('GFX', '3')}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold()
M = {'autumn55': (8, 0, 1), 'june50': (2, 1, 0), 'winter51': (3, 0, 0), 'july53': (7, 2, 0), 'home52': (6, 2, 0), 'dark12': (4, 0, 0), 'july50': (2, 3, 0), 'high51': (6, 1, 0)}
L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev("([n, i, p]) => TOUR.start(n, i, p)", list(M[a[1]])); L.step(30, 60)
L.ev("([p, az, dn]) => { window.LOOK_ = [p, az, dn]; const C = aimCamera; window.aimCamera_ = C; const f = norm([Math.sin(az), -Math.tan(dn), -Math.cos(az)]); const d0 = post.draw; window.fix_ = () => { view.pos = p.slice(); view.f = f; camera.position.fromArray(p); camera.up.set(0, 1, 0); camera.lookAt(p[0] + f[0] * 100, p[1] + f[1] * 100, p[2] + f[2] * 100); camera.fov = 58; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); for (const s in craft) craft[s].root.visible = false; }; const R = R0; R0 = (...q) => { fix_(); return R(...q); }; draw_(true); }", [[float(v) for v in a[2].split(',')], float(a[3]) * 3.14159 / 180, float(a[4]) * 3.14159 / 180])
if len(a) > 6: L.ev(a[6])
L.step(4, 30); print(L.shot(a[5], 92), L.errs[:2]); L.close()
