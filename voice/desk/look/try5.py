from moon import *
L = lab(); L.ev(HIDE); L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5 * 60), 60)
L.ev(MOON, dict(slot='me', moons=[[.95, 3.7, .95, 1], [.95, -3.7, .95, 1]], col='#c0141c'))
L.ev("([f, c]) => (0, eval)('(' + f + ')')({ ...c, slot: fight.foe.slot })", [MOON.strip(), dict(moons=[[-.6, 3.3, .9, 1], [-.6, -3.3, .9, 1]], col='#c0141c')])
base = dict(V=118, T=[1.2, 2.9, 4.1, 5.8], x0=-70, xt=-3.4, x1=-46, y0=1.5, lift=8.0, rad=9, z0=5, dir=1, bob=.05, beat='gorge', pos=[-1900, 830, -1640], f=[.80, 0, .60], cam=dict(p=[-15, 9, 7], q=[4, -.5, 5], fov=46))
L.ev(JS, base)
# 정해 둔 자리에 세운다: 무스탕은 살짝 왼쪽으로, 미그는 앞질러 가며 오른쪽으로 기울인다
L.ev("""() => { const P = fight.play, me = fight.me, o = fight.foe; P.ride = (q, w, dt) => { if (q === me) { K.t += dt; q.pos = add(K.base, mul(K.F, K.V * K.t)); q.f = K.F; q.nose = norm(add(K.F, [0, .03, 0])); q.u = q.cu = norm(add(UP, mul(K.R, -.10))); q.V = K.V; } else { const s = K.off; q.pos = add(add(K.base, mul(K.F, K.V * K.t + s[0])), add([0, s[1], 0], mul(K.R, s[2]))); q.f = norm(add(K.F, mul(K.R, .06))); q.nose = norm(add(q.f, [0, .05, 0])); q.u = q.cu = norm(add(UP, mul(K.R, s[3]))); q.V = K.V + 30; } q.n = 1; q.w = 0; q.stall = 0; q.shake = 0; q.ground = groundAt(q.pos[0], q.pos[2]); }; K.off = [9, 2.2, 13, .28]; }""")
L.step(150, 60); L.ev("() => draw_(true)"); L.step(1, 60); P = []
cams = [dict(p=[-15, 9, 7], q=[4, .2, 5.5], fov=46), dict(p=[-13, 10.5, -4], q=[4, 0, 5.5], fov=48), dict(p=[4, 13, 24], q=[3, .5, 5], fov=44), dict(p=[22, 8, -8], q=[3, .4, 6], fov=44)]
for k, c in enumerate(cams):
    L.ev("c => { K.cam = c; }", c); L.step(3, 240); P.append(L.shot(f'moon_{k}', 93))
print(L.errs[:3]); sheet(P, L.out + 'moon.jpg', cols=2, w=960); L.close()
