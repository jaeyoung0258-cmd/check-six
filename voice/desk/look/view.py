"""양양을 아무 자리에서나 본다. python3 view.py 이름 'x,y,z,보는x,보는y,보는z,화각' ..."""
import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
name = sys.argv[1]; V = [[float(q) for q in a.split(',')] for a in sys.argv[2:]]
L = Lab(8130, '?1950', w=844, h=390, dpr=2, touch=True, ios=True, ls={'check-six-1950': {'gfx': '2'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.ev("() => { const ME = makeEnvironment; makeEnvironment = r => { const q = renderer.render; renderer.render = R0; try { return ME(r); } finally { renderer.render = q; } }; }"); L.step(2); L.ev("() => { draw_(false); SCENE.start(); SCENE.again('last'); }"); L.ev("async () => { await PLATE.fill(); await YANG.load(); }"); L.step(3); L.ev("() => { SCENE.S.state = 'coda'; CODA.begin(['home']); }"); L.step(int(sys.argv[2] == 'x') or 30 * 8, 30)
P = []
for v in V:
    L.ev("v => { YANG.S.t = 8; const c = CODA.SHOTS.home; c.cam = () => { cam.pit = 0; CX = W / 2; CY = H / 2; view.shake = 0; const p = v.slice(0, 3), f = norm(sub(v.slice(3, 6), p)); view.f = f; view.u = UP; view.fov = v[6]; aimCamera(p, f, UP, v[6], true); craft.me.root.visible = false; return true; }; draw_(true); }", v); L.step(3, 30); P.append(L.shot(f'{name}_{len(P):02d}', 90)); L.ev("() => draw_(false)")
sheet(P, L.out + name + '.jpg', cols=2, w=1000); print(L.errs[:3]); L.close()
