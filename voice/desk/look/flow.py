"""골짜기 끝에서 마지막 한 합까지를 이어서 찍는다. python3 flow.py 시작단계 간격 최대초 [gfx] [이름] [종류] [배율]"""
import sys, time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from pads import *
a = sys.argv; at = a[1]; gap = float(a[2]); cap = float(a[3]); gfx = a[4] if len(a) > 4 else '1'; name = a[5] if len(a) > 5 else 'fl'; kind = a[6] if len(a) > 6 else 'good'; dpr = float(a[7]) if len(a) > 7 else 1
L = Lab(8130, '?1950', w=844, h=390, dpr=dpr, touch=True, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.ev("() => { const ME = makeEnvironment; makeEnvironment = r => { const q = renderer.render; renderer.render = R0; try { return ME(r); } finally { renderer.render = q; } }; }"); L.ev(BOT, KIND[kind]); L.step(2); L.ev("() => { draw_(false); SCENE.start(); }")
if at == 'rise': L.ev("() => { SCENE.again('gorge'); const P = fight.play, q = PEAKS.at(7150); P.sp = 7150; P.sm = 7380; P.rev = { st: 3 }; P.slid = 1; P.armor = 44; fight.me.pos = add(q.p, [0, 92, 0]); fight.me.f = fight.me.nose = q.f; fight.me.V = 165; const m = PEAKS.at(7380); fight.foe.pos = add(m.p, [0, 95, 0]); fight.foe.f = m.f; fight.foe.rail = { k: 'road', j: 0, jt: 0, v: 175 }; SCENE.S.white = 0; }")
else: L.ev(f"() => SCENE.again('{at}')")
P = []; t = 0; nxt = 0; done = 0; T = time.time()
while t < cap:
    if t >= nxt - 1e-6:
        L.ev("() => draw_(true)"); L.step(2, 30); t += 2 / 30; P.append(L.shot(f'{name}_{len(P):02d}', 86)); s = L.ev("() => { const P = fight.play, o = fight.foe, me = fight.me, r = MIG52.rel(me, o).map(Math.round), q = MIG52.sd(me.pos).map(Math.round), p = spot(o.pos), up = Math.round(Math.acos(Math.max(-1, Math.min(1, dot(me.u, UP)))) * 57.3); return [P.beat, 'k' + P.k, +P.t.toFixed(1), o.rail?.k + (o.rail?.faced ? '*' : ''), 'rel ' + r.join('/'), 'D ' + Math.round(len(sub(o.pos, me.pos))), p.on ? 'scr ' + Math.round(p.x) + ',' + Math.round(p.y) : 'scr -', 'y ' + Math.round(me.pos[1]) + ' oy ' + Math.round(o.pos[1]), 'V ' + Math.round(me.V) + '/' + Math.round(o.V), 'bank ' + up, me.rail?.k || '', 'sd ' + q.join('/'), 'arm ' + Math.round(P.armor), P.ring ? 'ring ' + P.shape : '', 'fov ' + Math.round(view.fov), 'bits ' + bits.length]; }"); print(f'{len(P)-1:02d} {t:5.1f}', *s, flush=True); L.ev("() => draw_(false)"); nxt += gap; continue
    L.step(1, 30); t += 1 / 30; b = L.ev("() => fight.play.beat")
    if b == 'fall': done += 1
    if done > 40: break
sheet(P, L.out + name + '.jpg', cols=4, w=640); print('errs', L.errs[:4], round(time.time() - T)); L.close()
