from moon import *
L = lab(gfx='3', w=1280, h=720, dpr=1.5); L.ev(HIDE); L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5 * 60), 60)
INK = '#14161a'
L.ev(MOON, dict(slot='me', moons=[[.92, 2.02, .86, 1], [.92, -2.02, .86, 1]], col=INK))
L.ev("([f, c]) => (0, eval)('(' + f + ')')({ ...c, slot: fight.foe.slot })", [MOON.strip(), dict(moons=[[-.55, 3.05, .86, 1], [-.55, -3.05, .86, 1]], col=INK)])
base = dict(V=118, T=[1.2, 2.9, 4.1, 5.8], x0=-70, xt=-3.4, x1=-46, y0=1.5, lift=8.0, rad=9, z0=5, dir=1, bob=.05, beat='one', pos=[-7640, 1500, -3888], f=[-.574, 0, .819], cam=dict(p=[-15, 9, 7], q=[4, -.5, 5], fov=46))
L.ev(JS, base)
L.ev("""() => { const P = fight.play, me = fight.me, o = fight.foe; P.ride = (q, w, dt) => { if (q === me) { K.t += dt; q.pos = add(K.base, mul(K.F, K.V * K.t)); q.f = K.F; q.nose = norm(add(K.F, [0, .03, 0])); q.u = q.cu = norm(add(UP, mul(K.R, K.bm))); q.V = K.V; } else { const s = K.off; q.pos = add(add(K.base, mul(K.F, K.V * K.t + s[0])), add([0, s[1], 0], mul(K.R, s[2]))); q.f = norm(add(K.F, mul(K.R, K.yaw))); q.nose = norm(add(q.f, [0, .05, 0])); q.u = q.cu = norm(add(UP, mul(K.R, s[3]))); q.V = K.V + 30; } q.n = 1; q.w = 0; q.stall = 0; q.shake = 0; q.ground = groundAt(q.pos[0], q.pos[2]); }; K.off = [9, 2.6, 11.5, -.62]; K.bm = -.34; K.yaw = -.05; }""")
L.step(150, 60); L.ev("() => draw_(true)"); L.step(1, 60); P = []
cams = [dict(p=[-13.5, 6.6, -5.2], q=[4.4, 1.0, 5.0], fov=40), dict(p=[-12.5, 7.6, -7.4], q=[4.0, 1.1, 5.2], fov=41), dict(p=[-15, 6.0, -1.5], q=[5, 1.3, 5.2], fov=38)]
for k, c in enumerate(cams):
    L.ev("c => { K.cam = c; }", c); L.step(3, 240); P.append(L.shot(f'fin_{k}', 95))
print(L.errs[:3]); sheet(P, L.out + 'fin.jpg', cols=1, w=1280); L.close()
