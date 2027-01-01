"""한 구간을 촘촘히. python3 seqs.py 단계 시작초 간격 장수 이름 [종류] [gfx] [배율] [열]"""
import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from pads import *
a = sys.argv; at, t0, gap, n, name = a[1], float(a[2]), float(a[3]), int(a[4]), a[5]; kind = a[6] if len(a) > 6 else 'good'; gfx = a[7] if len(a) > 7 else '1'; dpr = float(a[8]) if len(a) > 8 else 1; cols = int(a[9]) if len(a) > 9 else 4
L = Lab(8130, '?1950', w=844, h=390, dpr=dpr, touch=True, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.ev("() => { const ME = makeEnvironment; makeEnvironment = r => { const q = renderer.render; renderer.render = R0; try { return ME(r); } finally { renderer.render = q; } }; }"); L.ev(BOT, KIND[kind]); L.step(2); L.ev("() => { draw_(false); SCENE.start(); }")
if at != 'in': L.ev(f"() => SCENE.again('{at}')")
t = 0; P = []
while t < t0 - 1e-6: L.step(1, 30); t += 1 / 30
for i in range(n):
    L.ev("() => draw_(true)"); L.step(2, 60); t += 2 / 60; P.append(L.shot(f'{name}_{i:02d}', 88)); s = L.ev("() => { const P = fight.play, o = fight.foe, me = fight.me; return [P.beat, P.mode, 'k' + P.k, P.rev ? 'rev' + P.rev.st : '', 'D ' + Math.round(len(sub(o.pos, me.pos))), 'V ' + Math.round(me.V) + '/' + Math.round(o.V), 'n ' + o.n.toFixed(1)]; }"); print(i, round(t, 2), *s, flush=True); L.ev("() => draw_(false)"); u = 0
    while u < gap - 2 / 60 - 1e-6: L.step(1, 60); u += 1 / 60; t += 1 / 60
sheet(P, L.out + name + '.jpg', cols=cols, w=int(2560 / cols)); print(L.errs[:3]); L.close()
