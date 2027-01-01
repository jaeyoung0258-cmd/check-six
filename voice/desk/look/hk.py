import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from pads import *
kind, cap = sys.argv[1], float(sys.argv[2])
L = Lab(8130, '?1950', w=844, h=390, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(BOT, KIND[kind]); L.step(2); L.ev("() => { SCENE.start(); }")
t = 0; n = 0
while t < cap and n < 40:
    L.step(15, 60); t += .25; s = L.ev("() => { const P = fight.play, o = fight.foe, me = fight.me, r = MIG52.rel(me, o).map(Math.round), q = spot(o.pos); return [P.beat, P.mode, +(P.mt || 0).toFixed(1), r, Math.round(len(sub(o.pos, me.pos))), 'V', Math.round(me.V), Math.round(o.V), 'me.f', me.f.map(v => +v.toFixed(2)), 'o.f', o.f.map(v => +v.toFixed(2)), 'scr', q.on ? [Math.round(q.x), Math.round(q.y)] : null, 'n', +o.n.toFixed(1)]; }")
    if s[1] == 'hook': print(f'{t:6.2f}', *s, flush=True); n += 1
print(t, L.errs[:2]); L.close()
