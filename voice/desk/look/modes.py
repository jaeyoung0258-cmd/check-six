import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from pads import *
kind, cap = sys.argv[1], float(sys.argv[2])
L = Lab(8130, '?1950', w=844, h=390, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(BOT, KIND[kind]); L.step(2); L.ev("() => { SCENE.start(); }")
t = 0; last = None
while t < cap:
    L.step(15, 60); t += .25; s = L.ev("() => { const P = fight.play, o = fight.foe, me = fight.me, r = MIG52.rel(me, o).map(Math.round); return [P.beat, P.mode, Math.round(P.armor), P.hits, r, Math.round(me.pos[1]), Math.round(o.pos[1]), P.n, me.fired, SCENE.S.state]; }")
    if (s[0], s[1]) != last: print(f'{t:6.1f}', *s, flush=True); last = (s[0], s[1])
    if s[-1] in ('end', 'coda'): break
print(t, L.errs[:2]); L.close()
