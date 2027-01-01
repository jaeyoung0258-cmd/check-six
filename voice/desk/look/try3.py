from pose import *
L = lab(); L.ev(HIDE); L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5 * 60), 60)
base = dict(V=118, T=[1.2, 2.9, 4.1, 5.8], x0=-70, xt=-3.2, x1=-46, y0=.9, lift=6.3, rad=8.5, z0=5, dir=1, bob=.05, beat='gorge', pos=[-1900, 830, -1640], f=[.80, 0, .60])
cams = [dict(p=[11.5, 2.4, 10.5], q=[-1.2, 3.7, 0], fov=42), dict(p=[9.5, 1.6, -9.5], q=[-1.4, 3.8, 0], fov=46), dict(p=[-15, 5.4, 8.5], q=[1.5, 3.6, 0], fov=46),
        dict(p=[-1.6, 1.55, 0], q=[-1.0, 9, 0], fov=62, up=[.8, 0, .6]), dict(p=[-3.4, 1.7, 1.6], q=[-.3, 6.8, -.1], fov=60, up=[.8, 0, .6]), dict(p=[-4.6, 2.35, .15], q=[1.6, 4.4, 0], fov=70)]
P = []
L.ev(JS, {**base, 'cam': cams[0]}); n = int(3.5 * 60); L.ev("() => draw_(false)"); L.step(n - 3, 60); L.ev("() => draw_(true)"); L.step(1, 60)
for k, c in enumerate(cams):
    L.ev("c => { K.cam = c; }", c); L.step(3, 240); P.append(L.shot(f'close_{k}', 92))
print(L.ev("() => [K.t, relOf(K.t)]"), L.errs[:3]); sheet(P, L.out + 'try3.jpg', cols=3, w=860); L.close()
