import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(mis.BOT, mis.KIND['good']); L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [2, 3, 0]); t = 0
while t < 72:
    L.step(10, 60); t += 1 / 6
    if t < 59: continue
    r = L.ev("() => { const w = fight, me = w.me, o = w.foe, P = w.play; const s = aimAt(me, o, 0), f = horiz(me.f), rt = cross(f, UP), h = horiz(sub(o.pos, me.pos)); const a = Math.atan2(dot(h, rt), dot(h, f)) * 57.3; return { 표적각: +a.toFixed(1), 방위: +(Math.atan2(me.f[0], -me.f[2]) * 57.3).toFixed(0), 표적방위: +(Math.atan2(o.f[0], -o.f[2]) * 57.3).toFixed(0), n: +me.n.toFixed(1), u: me.u.map(v => +v.toFixed(2)), away: AMMO.away(w, me), help: SCENE.keys ? 1 : 0, sx: +me.sx.toFixed(2), sy: +me.sy.toFixed(2), save: me.save, w: me.guide?.w, t: P.T, run: WAR.S.n, foe: o.slot, keep: P.keep, prowl: P.prowl }; }")
    print(f'{t:6.1f}', r, flush=True)
print(L.errs[:2]); L.close()
