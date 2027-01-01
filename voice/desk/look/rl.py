"""땅을 아무 데서나 본다. python3 rl.py 이름 출력 "x,y,z,방위,위아래,화각[;...]" [gfx] [배율] [가로 세로]"""
import sys, time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
import os; os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; id, out, cams = a[1], a[2], [[float(v) for v in c.split(',')] for c in a[3].split(';')]; gfx = a[4] if len(a) > 4 else '1'; dpr = float(a[5]) if len(a) > 5 else 1.5; w, h = (int(a[6]), int(a[7])) if len(a) > 7 else (844, 390)
L = Lab(8130, '?1950', w=w, h=h, dpr=dpr, touch=True, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(500000); L.ready(t=500000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); t = time.time(); L.step(2); L.ev("async id => { SCENE.start(); await REALM.on(id); fight.me.sunk = true; fight.foe.sunk = true; window.CAM = [0,1000,0,0,0,58]; moveCamera = () => { const [x, y, z, az, el, fov] = CAM, A = az * PI / 180, E = el * PI / 180; view.f = [Math.sin(A) * Math.cos(E), Math.sin(E), -Math.cos(A) * Math.cos(E)]; view.u = UP; view.shake = 0; aimCamera([x, y, z], view.f, UP, fov, true); }; drawHud = () => {}; document.getElementById('ff').hidden = true; document.body.classList.add('bare'); }", id); print('세움', round(time.time() - t), 's', L.errs[:3], flush=True)
P = []
for c in cams: L.ev("c => { CAM = c; post.cut(); }", c); L.step(7, 30); P.append(L.shot(f'{out}_{len(P)}', 90)); print(c, L.ev("() => [REALM.ground(CAM[0], CAM[2]) | 0, renderer.info.render.triangles]"), flush=True)
sheet(P, L.out + out + '.jpg', cols=2 if len(P) > 1 else 1, w=1280); print(L.errs[:5]); print([l for l in L.logs if 'rror' in l][:3]); L.close()
