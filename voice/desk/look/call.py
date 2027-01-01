"""'요기 부르기' 단추 시안. 실제 게임 화면과 단추 모양에 얹어 찍는다. 저장소에는 넣지 않는다"""
from pose import *
import time
L = lab(w=844, h=390, dpr=2); t0 = time.time()
L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(4.5 * 60), 60)
L.ev("async () => { await board(fight.foe.slot, 'yak9p'); await board('m2', 'p51'); window.board = async () => {}; }")
cfg = dict(V=128, T=[90, 91, 92, 93], x0=0, xt=0, x1=0, y0=0, lift=0, rad=0, z0=0, dir=1, bob=0, beat='one', pos=[-7640, 1500, -3888], f=[-.574, 0, .819], cam=dict(p=[0, 1, 0], q=[100, 1, 0], fov=20))
L.ev(JS, cfg)
exec(open('/home/claude/work/look/still.py', encoding='utf-8').read().split('RIDE = r"""')[0].split('which =')[0]) if False else None
RIDE = open('/home/claude/work/look/still.py', encoding='utf-8').read().split('RIDE = r"""')[1].split('"""')[0]
CAM = r"""c => { K.cam = t => ({ p: c.p, q: c.q, fov: c.fov }); }"""
L.ev(RIDE)
print(L.ev("""() => { const c = craft.m2; c.root.visible = true; window.M2 = [-4, .6, -17, 10]; const go = SCENE.after; const S0 = SCENE.S.shot.cam; SCENE.S.shot.cam = dt => { const v = vis(fight.me), P0 = v.pos || fight.me.pos, F = K.F, R = K.R, n = norm(add(F, [0, .02, 0])), b = M2[3] * PI / 180, u = flat(add(mul(UP, Math.cos(b)), mul(R, Math.sin(b))), n), r = cross(n, u), p = add(P0, add(mul(F, M2[0]), add([0, M2[1], 0], mul(R, M2[2])))); c.root.visible = true; c.root.position.fromArray(p); orient(c.root, n, u, r); window.M2P = p; return S0(dt); }; return [Object.keys(craft).join(), craft.foe.id, c.id, !!c.disc]; }"""))
L.ev("""() => { const st = document.createElement('style'); st.textContent = `.fifty #pad>#order{display:grid!important}.fifty #pad>#order .ic{display:block}#pad>#order{--d:66;left:78px;font-size:12px!important}#ply{position:fixed;font:700 13px/1 var(--kr);color:#bfe0ff;text-shadow:0 0 4px rgba(4,12,30,.95);translate:-50% -100%;z-index:3}`; document.head.append(st); const o = $('order'); o.hidden = false; o.querySelector('span').innerHTML = '요기<br>부르기'; o.querySelector('small').textContent = ''; const t = document.createElement('div'); t.id = 'ply'; t.textContent = '덕수'; document.body.append(t); }""")
def shot(name, q, m2, cam, cls, k=0, warm=40):
    L.ev("([q, m, c, k]) => { Object.assign(Q, q); window.M2 = m; const o = $('order'); o.className = c; o.style.setProperty('--k', k); }", [q, m2, cls, k]); L.ev(CAM, cam); L.ev("() => draw_(false)"); L.step(warm, 30); L.ev("() => { post.cut(); draw_(true); }"); L.step(1, 30); L.step(1, 240)
    L.ev("() => { const q = toScreen_(M2P); const e = $('ply'); if (q) { e.style.left = q[0] + 'px'; e.style.top = (q[1] - 26) + 'px'; } }"); p = L.shot(name, 92); print(name, round(time.time() - t0), flush=True); return p
L.ev("() => { window.toScreen_ = p => { const v = new THREE.Vector3(...p).project(camera); return [(v.x * .5 + .5) * innerWidth, (-v.y * .5 + .5) * innerHeight]; }; }")
from nose import NOSE
print(L.ev(NOSE, ['me', 2.6, [34, 66, 132]]), L.ev(NOSE, ['m2', 2.6, [34, 66, 132]]))
L.ev("() => { touch = true; $('pad').hidden = false; }")
P = []
CAMF = dict(p=[-17, 4.6, .6], q=[60, 2.2, 0], fov=52)
F_ = dict(me=[0, 0, 0], foe=[50, 3.2, 6], bf=-26, bm=4, pf=.05)
print(L.ev("() => [fight.foe.slot, Object.entries(craft).map(([k, c]) => k + ':' + (c && c.id)).join()]"))
F_ = dict(me=[0, 0, 0], foe=[30, 3.9, 1.6], bf=-32, bm=4, pf=.05)
P.append(shot('call_0', F_, [11, 2.6, -16.5, 20], CAMF, 'run', 38))
P.append(shot('call_1', F_, [6, 1.6, -13.5, 10], CAMF, 'now', 0))
sheet(P, L.out + 'call.jpg', cols=1, w=1300); print(L.errs[:3]); L.close()
