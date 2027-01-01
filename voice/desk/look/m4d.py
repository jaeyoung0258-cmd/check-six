import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *; import mis
for k in range(int(sys.argv[1]) if len(sys.argv) > 1 else 1):
    L = Lab(8130, '?1950', w=844, h=390, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(mis.BOT, mis.KIND['good']); L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [4, 1, 1]); t = 0; seen = 0
    while t < 60:
        L.step(15, 60); t += .25; q = L.ev("() => { const d = WAR.S.dbg, D = fight.us[1], me = fight.me; if (!d) return null; const v = spot(D.pos); return [d.sd_.q, d.sd_.none || 0, d.sd_.d | 0, +d.sd_.a.toFixed(2), d.h | 0, d.leg, D.alive && !D.sunk ? 1 : 0, (D.pos[1] - groundAt(D.pos[0], D.pos[2])) | 0, len(sub(D.pos, me.pos)) | 0, D.pos.map(v => v | 0), d.sd_.C.map(v => v | 0), d.sd_.X.map(v => v | 0), WAR.S.on]; }")
        if q and (int(t * 4) % 8 == 0 or q[6] == 0): print(round(t, 2), q)
        if q and q[6] == 0: break
    print(L.errs[:2]); L.close()
