from pose import *
L = lab(); L.ev(HIDE); L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5 * 60), 60)
base = dict(V=118, T=[1.2, 2.9, 4.1, 5.8], x0=-70, xt=-3.4, x1=-46, y0=1.5, lift=8.0, rad=9, z0=5, dir=1, bob=.05, beat='one')
cams = [dict(p=[17, 3.5, 17], q=[-1, 5, 0], fov=42), dict(p=[20, 1.5, -13], q=[-2, 5, 0], fov=40), dict(p=[-22, 7, 12], q=[2, 5, 0], fov=46), dict(p=[1, 4.6, 24], q=[-1.5, 5, 0], fov=44)]
P = []
def go(name, cfg):
    L.ev(JS, cfg); n = int(3.5 * 60); L.ev("() => draw_(false)"); L.step(n - 3, 60); L.ev("() => draw_(true)"); L.step(1, 60)
    for k, c in enumerate(cams):
        L.ev("c => { K.cam = c; }", c); L.step(3, 240); P.append(L.shot(f'{name}_{k}', 92))
    print(name, L.ev("() => [K.t, fight.me.pos.map(Math.round), fight.foe.pos.map(Math.round), fight.play.beat]"), L.errs[:3])
go('sky', {**base, 'pos': [-7640, 1500, -3888], 'f': [.88, 0, .47], 'cam': cams[0]})
go('gorge', {**base, 'pos': [-1900, 830, -1640], 'f': [.80, 0, .60], 'cam': cams[0], 'beat': 'gorge'})
print(L.logs[-3:]); sheet(P, L.out + 'try2.jpg', cols=4, w=640); L.close()
