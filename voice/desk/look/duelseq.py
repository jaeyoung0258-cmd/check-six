"""미그와의 결투를 처음부터 끝까지, 뒤에 이어지는 장면까지. python3 duelseq.py 간격 최대초 출력 [gfx] [시작초]"""
import sys, os, time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *; import mis; from run import AUTO
a = sys.argv; gap = float(a[1]); cap = float(a[2]); gfx = a[4] if len(a) > 4 else '3'; frm = float(a[5]) if len(a) > 5 else 0
L = Lab(8130, '?1950', w=874, h=402, dpr=1, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; }"); L.step(2); L.ev("() => TOUR.start(5, 1, 0)")
t = 0; P = []; nxt = frm
while t < cap:
    if L.ev("() => SCENE.S.dark && SCENE.S.state !== 'end'"): L.g.wait_for_timeout(150)
    if t >= nxt - 1e-6:
        L.ev("() => draw_(true)"); L.step(2, 30); t += 2 / 30; P.append(L.shot(f'{a[3]}_{len(P):02d}', 86)); s = L.ev("() => { const P = fight.play; return [P.beat, P.k, +(P.t || 0).toFixed(1), 'arm ' + (P.armor | 0), 'hp ' + (fight.me.hp | 0), CODA.S.on ? CODA.id : '', TOUR.S.id + '-' + TOUR.S.i]; }"); print(f'{len(P)-1:02d} {t:5.1f}', *s, flush=True); L.ev("() => draw_(false)"); nxt = t + gap; continue
    L.step(3, 60); t += .05
    if L.ev("() => TOUR.S.id !== 5"): break
    if L.errs: print(L.errs[:3]); break
sheet(P, L.out + a[3] + '.jpg', cols=4, w=600); print(L.errs[:3]); L.close()
