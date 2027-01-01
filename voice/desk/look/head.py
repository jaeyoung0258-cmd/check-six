from pose import *
L = lab(dpr=1); L.ev(HIDE); L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5 * 60), 60)
L.ev(JS, dict(V=112, T=[1.0,2.8,5.4,7.1], x0=-78, xt=-3.2, x1=-27, y0=1.0, lift=6.3, rad=9.5, z0=6, dir=1, bob=.05, beat='gorge', pos=[-2290, 850, -1795], f=[.912, 0, .41], cam=dict(p=[13, 2.6, 9], q=[-10, 2, 0], fov=44)))
L.step(int(3.8 * 60), 60); print(L.ev("() => { const o = fight.foe, c = craft[o.slot], G = c.main.geometry, b = c.kit; return { eye: LOOK[o.type].eye, look: Object.keys(LOOK[o.type]), kit: Object.keys(b), geo: Object.keys(b.geo), n: G.attributes.position.count, groups: G.groups.length, kids: c.root.children.map(k => [k.type, k.name, k.geometry && k.geometry.attributes.position.count]), crew: typeof CREW }; }"))
L.ev("() => draw_(true)"); P = []
for k, c in enumerate([dict(rel=[3.2, 1.9, .9], fov=26), dict(rel=[1.2, 3.4, 0.01], fov=26), dict(rel=[2.4, 1.5, 1.6], fov=30)]):
    L.ev("""c => { K.cam = t => { const v = vis(fight.foe), e = LOOK[fight.foe.type].eye, at = local(v, [e[0] - .1, e[1], 0]), p = local(v, [e[0] + c.rel[0] - .1, e[1] + c.rel[1] - .9, c.rel[2]]); const m = fight.me, vm = vis(m).pos || m.pos, inv = q => { const d = sub(q, vm); return [dot(d, K.F), d[1], dot(d, K.R)]; }; return { p: inv(p), q: inv(at), fov: c.fov, up: mul(v.u, 1) }; }; }""", c); L.step(3, 240); P.append(L.shot(f'head_{k}', 93))
print(L.errs[:3]); sheet(P, L.out + 'head.jpg', cols=3, w=800); L.close()
