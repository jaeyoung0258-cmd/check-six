"""장면을 촘촘히. python3 shotseq.py 임무 줄 구간 시작 끝 간격 출력 [배율] [JS 시작할 때]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *
a = sys.argv; m, i, p = map(int, a[1:4]); t0, t1, dt = map(float, a[4:7]); dpr = float(a[8]) if len(a) > 8 else 1
L = Lab(8130, '?1950', w=874, h=402, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': os.environ.get('GFX', '3')}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT, mis.KIND[os.environ.get('BOT', 'good')]); L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [m, i, p])
if len(a) > 9: L.ev(a[9])
t = 0; P = []; x = t0
if os.environ.get('KILLT'):      # 상대를 모두 떨어뜨리고, 뒤의 장면이 시작된 때부터 센다
    L.step(int(float(os.environ['KILLT']) * 30), 30)
    for k in range(1200):
        L.ev("() => { const P = fight.play; if (WAR.S.on && P.prowl) for (const o of fight.them) if (o.alive && !o.sunk) { o.guard = 1; o.hp = 0; o.why = 'fire'; } }"); L.step(3, 30)
        if L.ev("() => !!WAR.S.shot"): print('장면 시작', k); break
while x <= t1 + 1e-6:
    while t < x - .1: L.step(2, 30); t += 2 / 30
    L.ev("() => draw_(true)"); L.step(2, 30); t += 2 / 30; P.append(L.shot(f'{a[7]}_{len(P):02d}', 88)); L.ev("() => draw_(false)"); print(round(t, 2), L.ev("() => [WAR.S.shot ? 'shot' : '', WAR.S.n, +(fight.play.t || 0).toFixed(1), fight.me.pos.map(Math.round)]"), L.errs[:1], flush=True); x += dt
sheet(P, L.out + a[7] + '.jpg', cols=3, w=600); L.close()
