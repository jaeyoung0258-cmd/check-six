import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from pads import *
L = Lab(8130, '?1950', w=844, h=390, dpr=1, touch=True, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(BOT, KIND['good']); L.step(2); L.ev("() => { SCENE.start(); }")
L.ev("() => { SCENE.again('gorge'); const P = fight.play, q = PEAKS.at(7150); P.sp = 7150; P.sm = 7380; P.rev = { st: 3 }; P.slid = 1; P.armor = 44; fight.me.pos = add(q.p, [0, 92, 0]); fight.me.f = fight.me.nose = q.f; fight.me.V = 165; const m = PEAKS.at(7380); fight.foe.pos = add(m.p, [0, 95, 0]); fight.foe.f = m.f; fight.foe.rail = { k: 'road', j: 0, jt: 0, v: 175 }; SCENE.S.white = 0; }")
t = 0; seen = 0
while t < 16:
    L.step(1, 30); t += 1/30
    s = L.ev("() => { const H = SCENE.S.hang; return [fight.play.beat, fight.play.k, H && H.T.length, H && H.T.map(q => [+q.t.toFixed(1), Math.round(q.p[0]), Math.round(q.p[1]), Math.round(q.p[2]), q.cut || 0])]; }")
    if s[2] and not seen: seen = 1; print(round(t, 1), s[0], s[1], s[2]); print(s[3][::12]); print(s[3][-3:])
print(round(t, 1), s[0], s[1], s[2]); print(s[3][::12]); print(s[3][-3:]); print(L.errs[:3]); L.close()
