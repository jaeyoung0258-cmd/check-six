"""마지막 한 합부터 끝까지 흉내 내며 찍는다. python3 coda.py [시작 초] [끝 초] [간격] [gfx] [가로 세로 배율]
 bot: 추력을 cut 초에 내리고, 앞에 나오면 조준이 맞을 때 쏜다"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *
BOT = """o => { window.BOT = Object.assign({ cut: 2.2, wait: 0, press: .6 }, o); const real = SCENE.keys, B = BOT; SCENE.keys = () => { const k = real(), w = fight, P = w.play, me = w.me, e = w.foe; if (!w.play || SCENE.S.state !== 'fly') return k; k.quick = 10; k.x = k.y = 0; k.fire = false; k.thr = P.beat === 'last' ? (P.t > B.cut ? 0 : 1) : P.beat === 'sign' ? .45 : 1; if ((P.beat === 'sign' || P.beat === 'last' && P.k) && MIG52.rel(me, e)[0] > 25) { if (!GRIP.S.chase) GRIP.follow(2); const s = aimAt(me, e, 0); k.help = GRIP.following() ? 1 : 0; k.fire = P.beat === 'sign' && P.t > B.wait && s.err < (me.p.sight.gate / s.r + .003) * 1.1; } return k; }; }"""
def main(t0=0., t1=24., gap=1., gfx='2', w=844, h=390, dpr=1, name='coda', bot=None, ios=True, at='last', cols=3, hook=None, fps=30, touch=True):
    L = Lab(8130, '?1950', w=w, h=h, dpr=dpr, touch=touch, ios=ios, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; }"); L.ev(BOT, bot or {}); L.step(2); L.ev("() => { draw_(false); SCENE.start(); }"); L.ev(f"() => SCENE.again('{at}')")
    if hook: hook(L)
    P = []; t = 0.; T = time.time(); nxt = t0
    while t < t1 + 1e-6:
        if t >= nxt - 1e-6:
            L.ev("() => draw_(true)"); L.step(3, fps); t += 3 / fps; P.append(L.shot(f'{name}_{len(P):02d}', 88)); print(f'{t:5.1f}', L.ev("() => { const P = fight.play, o = fight.foe, me = fight.me, r = MIG52.rel(me, o).map(Math.round), q = MIG52.sd(me.pos).map(Math.round); return [P.beat, +P.t.toFixed(1), P.mode, 'arm', +P.armor.toFixed(1), 'hp', Math.round(me.hp), 'rel', r.join('/'), 's,d', q.join('/'), 'y', Math.round(me.pos[1]), 'V', Math.round(me.V), Math.round(o.V), SCENE.S.state, o.sunk ? 'sunk' : '']; }"), flush=True); L.ev("() => draw_(false)"); nxt += gap; continue
        L.step(1, fps); t += 1 / fps
    sheet(P, L.out + name + '.jpg', cols=cols, w=700); print('errs', L.errs[:4], round(time.time() - T)); L.close(); return P
if __name__ == '__main__':
    a = sys.argv[1:]; main(*(float(x) for x in a[:3]), *(a[3:4]))
