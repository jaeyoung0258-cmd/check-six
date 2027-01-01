import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from pads import *
L = Lab(8130, '?1950', w=844, h=390, dpr=2, touch=True, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.ev("() => { const ME = makeEnvironment; makeEnvironment = r => { const q = renderer.render; renderer.render = R0; try { return ME(r); } finally { renderer.render = q; } }; }"); L.ev(BOT, KIND['good']); L.step(2); L.ev("() => { draw_(false); SCENE.start(); }")
L.ev("() => { SCENE.again('gorge'); const P = fight.play, q = PEAKS.at(7150); P.sp = 7150; P.sm = 7380; P.rev = { st: 3 }; P.slid = 1; P.armor = 44; fight.me.pos = add(q.p, [0, 92, 0]); fight.me.f = fight.me.nose = q.f; fight.me.V = 165; const m = PEAKS.at(7380); fight.foe.pos = add(m.p, [0, 95, 0]); fight.foe.f = m.f; fight.foe.rail = { k: 'road', j: 0, jt: 0, v: 175 }; SCENE.S.white = 0; }")
t = 0; shots = [float(x) for x in sys.argv[1].split(',')]; P = []
for T in shots:
    while t < T - 1e-6: L.step(1, 30); t += 1/30
    L.ev("() => draw_(true)"); L.step(1, 30); t += 1/30; P.append(L.shot(f'ar_{len(P)}', 90)); print(T, L.ev("() => { const H = SCENE.S.hang, P = fight.play; return [P.beat, P.k, H && H.T.length, H && H.T.slice(0, 1).map(q => [q.t, q.p.map(Math.round)]), H && H.T.slice(-1).map(q => [q.t, q.p.map(Math.round)]), fight.foe.pos.map(Math.round), fight.me.pos.map(Math.round), PEAKS.top(fight.me.pos[0], fight.me.pos[2]) | 0]; }"), flush=True); L.ev("() => draw_(false)")
sheet(P, L.out + 'arch.jpg', cols=2, w=1280); print(L.errs[:3]); L.close()
