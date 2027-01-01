"""숨은 끝을 처음부터 끝까지 찍는다. python3 hid.py 출력 [배율] [간격 초] [cap] [구간: air|all]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
from coda import BOT
a = sys.argv; out = a[1]; dpr = float(a[2]) if len(a) > 2 else .8; ev = float(a[3]) if len(a) > 3 else 1.0; cap = float(a[4]) if len(a) > 4 else 40; part = a[5] if len(a) > 5 else 'air'
L = Lab(8130, '?1950', w=844, h=390, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': '1'}, 'check-six-1950-end': 1}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(BOT, {}); L.ev("() => { const r = SCENE.keys; SCENE.keys = () => { const k = r(); if (fight.play.beat === 'sign') k.fire = false; return k; }; }"); L.step(2)
L.ev("async l => { await CODA.ready(l); }", ['home_b', 'board_b', 'let52b']); L.ev("() => { SCENE.start(); SCENE.again('last'); }")
t = 0; last = ''; P = []; T = None; pressed = 0; NAMES = []
while t < cap + 40:
    st = L.ev("() => { const P = fight?.play, b = WAR.S.btn.rock; return [P?.beat, +(P?.t || 0).toFixed(1), !!(b && !b.hidden), CODA.id, SCENE.S.state, CODA.S.ready, P?.spare]; }"); key = (st[0], st[3], st[2])
    if key != last: print(f'{t:.1f}', *st, flush=True); last = key
    if st[2] and not pressed:
        L.ev("() => draw_(true)"); L.step(1, 30); P.append(L.shot(f'{out}_btn', 88)); NAMES.append('btn'); L.ev("() => { draw_(false); }"); L.step(18, 30); L.ev("() => WAR.press('rock')"); pressed = 1; T = t; continue
    if T is None: L.step(3, 30); t += .1; continue
    if part == 'air' and st[3]: break
    n = max(3, round(ev * 30)); L.ev("() => draw_(false)"); L.step(n - 2, 30); L.ev("() => draw_(true)"); L.step(2, 30); t += n / 30
    P.append(L.shot(f'{out}_{len(P):02d}', 88))
    if st[4] == 'cover' or t - T > cap or L.errs: break
print(len(P), t, L.errs[:4]); sheet(P, L.out + out + '.jpg', cols=3, w=640); L.close()
