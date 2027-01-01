"""이야기 장면을 촘촘히 찍는다. python3 shots.py 장면[,장면…] 간격 출력 [배율] [칸] [번호로 먼저 띄울 임무]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
a = sys.argv; L_ = a[1].split(','); ev = float(a[2]); out = a[3]; dpr = float(a[4]) if len(a) > 4 else .8; cols = int(a[5]) if len(a) > 5 else 4; cap = float(a[6]) if len(a) > 6 else 90
L = Lab(8130, '?1950', w=844, h=390, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.step(2); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.ev("async l => { await CODA.ready(l); TOUR.S.on = true; document.documentElement.classList.remove('quiet'); for (const k of ['ffGo', 'ffLast', 'ffMid', 'ffList']) { const e = document.getElementById(k); if (e) e.hidden = true; } window.OVER = 0; CODA.begin(l, () => { window.OVER = 1; CODA.S.on = false; }); }", L_)
P = []; t = 0; last = ''
while t < cap and not L.ev("() => OVER"):
    n = max(3, round(ev * 30)); L.ev("() => draw_(false)"); L.step(n - 2, 30); L.ev("() => draw_(true)"); L.step(2, 30); t += n / 30; id = L.ev("() => CODA.id"); 
    if L.ev("() => { const b = WAR.S.btn.reel; return !!(b && !b.hidden); }") and int(t * 10) % 3 == 0: L.ev("() => WAR.press('reel')")
    if id != last: print(f'{t:.1f}', id, flush=True); last = id
    if id: P.append(L.shot(f'{out}_{len(P):02d}', 88))
    if L.errs: print(L.errs[:3]); break
sheet(P, L.out + out + '.jpg', cols=cols, w=560); print(len(P), t, L.errs[:3]); L.close()
