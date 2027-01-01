import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
L = Lab(8130, '?1950', w=844, h=390, dpr=1, touch=True, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.step(2)
for r in L.ev("""() => { const o = []; for (let s = 7000; s <= PEAKS.len; s += 150) { const q = PEAKS.at(s), g = airU.uGap.value, a = [g.x, g.y], b = [g.z - g.x, g.w - g.y], t = clamp(((q.p[0] - a[0]) * b[0] + (q.p[2] - a[1]) * b[1]) / (b[0] * b[0] + b[1] * b[1]), 0, 1), d = Math.hypot(q.p[0] - a[0] - b[0] * t, q.p[2] - a[1] - b[1] * t), top = 1070 - smooth((820 + 1100 - d) / 1100) * 560; o.push([s, q.p.map(Math.round), 'ground', Math.round(groundAt(q.p[0], q.p[2])), 'max+-120', Math.round(Math.max(...[-120,-60,60,120].map(e => groundAt(q.p[0] + q.r[0] * e, q.p[2] + q.r[2] * e)))), 'd', Math.round(d), 'top', Math.round(top)]); } return o; }"""): print(*r)
print(L.ev("() => PEAKS.len")); L.close()
