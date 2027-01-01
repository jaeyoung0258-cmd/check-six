"""마지막 한 번의 자리 고르기: 능선 옆을 나는 길을 몇 군데 찍어 본다"""
from pose import *
import time, math
L = lab(w=844, h=390); t0 = time.time()
L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(4.5 * 60), 60)
az = lambda a: [math.sin(math.radians(a)), 0, -math.cos(math.radians(a))]
RIDE = open('/home/claude/work/look/still.py', encoding='utf-8').read().split('RIDE = r"""')[1].split('"""')[0]
CAM = r"""c => { K.cam = t => ({ p: c.p, q: c.q, fov: c.fov }); }"""
f = az(225); base = [5000, 1490, -2500]
cfg = dict(V=115, T=[90, 91, 92, 93], x0=0, xt=0, x1=0, y0=0, lift=0, rad=0, z0=0, dir=1, bob=0, beat='one', pos=base, f=f, cam=dict(p=[0, 1, 0], q=[100, 1, 0], fov=20))
L.ev(JS, cfg); L.ev(RIDE)
L.ev("() => { document.getElementById('hud') && 0; const s = document.createElement('style'); s.textContent = '#hud,#ff,#pad,#top,#hold{visibility:hidden!important}'; document.head.append(s); }")
def shot(name, pos, a, foe=[120, 6, 4], bf=0, cam=dict(p=[-17, 4.6, .6], q=[60, 2.2, 0], fov=57), warm=26):
    L.ev("([p, f, foe, bf]) => { K.base = p; K.F = norm(f); K.R = cross(K.F, UP); K.t = 0; Object.assign(Q, { me: [0, 0, 0], foe, bf, bm: 0 }); trails.me = []; trails[fight.foe.slot] = []; }", [pos, az(a), foe, bf]); L.ev(CAM, cam); L.ev("() => draw_(false)"); L.step(warm, 30); L.ev("() => { post.cut(); draw_(true); }"); L.step(1, 30); L.step(1, 240); L.step(1, 240); p = L.shot(name, 90); print(name, round(time.time() - t0), L.ev("() => [fight.me.pos.map(Math.round), Math.round(fight.me.ground)]"), flush=True); return p
P = []
exec(sys.stdin.read())
sheet(P, L.out + 'stage.jpg', cols=2, w=1700); print(L.errs[:3]); L.close()
