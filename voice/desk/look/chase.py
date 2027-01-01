"""쫓아가는 동안 표적이 얼마나 앞에 오는지 숫자로. python3 chase.py 임무 줄 구간 시작초 끝초 [솜씨]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *
no, line, part, t0, t1 = [int(v) for v in sys.argv[1:6]]; kind = sys.argv[6] if len(sys.argv) > 6 else 'good'
L = Lab(8130, '?1950', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(mis.BOT, mis.KIND[kind]); L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [no, line, part]); t = 0; n = 0; good = 0
while t < t1:
    L.step(10, 60); t += 1 / 6; n += 1
    if t < t0: continue
    r = L.ev("() => { const w = fight, me = w.me, o = w.foe, P = w.play; if (!WAR.S.on || P.off(o)) return null; const s = aimAt(me, o, 0), q = WAR.rel(me, o).map(Math.round), g8 = me.p.sight.gate / s.r + .003; return { q, off: +(s.off * 57.3).toFixed(1), err: +(s.err / g8).toFixed(1), V: Math.round(me.V), oV: Math.round(o.V), n: +me.n.toFixed(1), on: +o.n.toFixed(1), y: Math.round(me.pos[1]), k: P.kills, mv: me.move ? me.move.id : '', rail: o.rail ? o.rail.k : 'ai', slot: o.slot, hp: Math.round(o.hp), fol: GRIP.following ? !!GRIP.following() : null, sh: !!WAR.S.shot }; }")
    if r and r['err'] < 1: good += 1
    if n % 6 == 0: print(f'{t:6.1f}', r, flush=True)
print('맞힐 수 있던 때', round(good / 6, 1), '초', L.errs[:2]); L.close()
