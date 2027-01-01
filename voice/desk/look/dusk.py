"""어두운 하늘 고르기. python3 dusk.py 출력 "해방위,해고도,노출;..." "x,y,z,방위,위아래,화각" """
import sys, time, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; out = a[1]; K = [[float(v) for v in c.split(',')] for c in a[2].split(';')]; C = [float(v) for v in a[3].split(',')]
L = Lab(8130, '?1950', w=844, h=390, dpr=1, touch=True, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(500000); L.ready(t=500000); L.hold(); L.step(2)
L.ev("async () => { SCENE.start(); await REALM.on('dark12'); fight.me.sunk = true; fight.foe.sunk = true; window.CAM = [0,1000,0,0,0,58]; moveCamera = () => { const [x, y, z, az, el, fov] = CAM, A = az * PI / 180, E = el * PI / 180; view.f = [Math.sin(A) * Math.cos(E), Math.sin(E), -Math.cos(A) * Math.cos(E)]; view.u = UP; view.shake = 0; aimCamera([x, y, z], view.f, UP, fov, true); }; drawHud = () => {}; document.getElementById('ff').hidden = true; document.body.classList.add('bare'); }")
P = []
for az, el, ex in K:
    L.ev("([c, az, el, ex]) => { CAM = c; const Q = REALM.S.now.Q; post.hue(Q.hue); HOURS['r_' + Q.lit] = [az, el, '']; EXPO['r_' + Q.lit] = ex; aimSun('r_' + Q.lit); tuneAir(); post.cut(); }", [C, az, el, ex]); L.step(7, 30); P.append(L.shot(f'{out}_{len(P)}', 90)); print(az, el, ex, L.ev("() => [airU.uSunE.value.toArray(), airU.uSkyE.value.toArray()].flat().map(v => +v.toPrecision(3))"), flush=True)
sheet(P, L.out + out + '.jpg', cols=2, w=1000); print(L.errs[:5]); L.close()
