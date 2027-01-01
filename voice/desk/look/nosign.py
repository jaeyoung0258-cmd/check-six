"""날개를 흔들 때 쏘지 않으면 어떻게 이어지는지"""
import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from pops import *
L = Lab(8130, '?1950', w=844, h=390, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(BOT, KIND['good']); L.ev("() => { const r = SCENE.keys; SCENE.keys = () => { const k = r(); if (fight.play.beat === 'sign') k.fire = false; return k; }; }"); L.ev(WATCH); L.step(2); L.ev("() => { SCENE.start(); SCENE.again('last'); }")
t = 0; last = None
while t < 75:
    L.step(6, 60); t += .1; s = L.ev("() => { const P = fight.play, o = fight.foe, me = fight.me, q = MIG52.sd(me.pos); return [P.beat, P.mode, P.k, Math.round(q[0]), Math.round(q[1]), Math.round(me.pos[1]), MIG52.rel(me, o).map(Math.round).join('/'), Math.round(P.armor), me.hp | 0]; }"); key = tuple(s[:3])
    if key != last: print(f'{t:5.1f}', *s, flush=True)
    last = key
for p in L.ev("() => POPS"): print('  ', *p)
print(L.errs[:3]); L.close()
