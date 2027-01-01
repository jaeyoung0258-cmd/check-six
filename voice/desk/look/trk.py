"""임무 한 구간에서 기체들이 자기 기준으로 어디 있는지 적는다. python3 trk.py 번호 구간 줄 초 간격 [솜씨]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *
a = sys.argv; no, part, line, cap, ev = int(a[1]), int(a[2]), int(a[3]), float(a[4]), float(a[5]); kind = a[6] if len(a) > 6 else 'good'
L = Lab(8130, '?1950', w=844, h=390, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(mis.BOT, mis.KIND[kind]); L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [no, line, part])
t = 0; nx = 0
while t < cap:
    L.step(12, 60); t += .2
    if t >= nx: nx = t + ev; print(f"{t:5.1f}", L.ev("() => { const w = fight, me = w.me, R = o => { const [x, y, z] = WAR.rel(me, o); return `${o.slot} ${x | 0},${y | 0},${z | 0} V${o.V | 0} ${o.alive ? '' : 'X'}${o.rail ? o.rail.k : '-'}`; }; return `n${WAR.S.n} P.t ${w.play.t.toFixed(1)} me V${me.V | 0} y${me.pos[1] | 0} g${me.ground | 0} az${(Math.atan2(me.f[0], -me.f[2]) * 57.3 | 0)} ` + w.all.filter(o => o !== me && (o.alive || !o.crashed)).map(R).join(' | '); }"), flush=True)
    if L.errs: print(L.errs[:3]); break
L.close()
