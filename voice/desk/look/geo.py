import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
L = Lab(8130, '?1950', w=844, h=390, dpr=1, touch=True, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.step(2)
print(L.ev("""() => { const o = {}; for (const s of [260, 2000, 4000, 6000, 7180, 7440, 8000, 8650]) { const q = PEAKS.at(s); o['s' + s] = [q.p.map(Math.round), q.f.map(v => +v.toFixed(2)), Math.round(Math.atan2(q.f[0], -q.f[2]) * 180 / Math.PI)]; } o.sea = [PEAKS.SEA.base, PEAKS.SEA.amp]; const A = MIG52.LAST; o.last0 = MIG52.spotOf(A.from, 0, A.y).map(Math.round); o.lastWait = MIG52.spotOf(A.wait, 0, A.y).map(Math.round); o.lastEnd = MIG52.spotOf(A.end, 0, A.y).map(Math.round); o.over = MIG52.spotOf(...A.over).map(Math.round); o.sun = [SUN.x, SUN.y, SUN.z]; return o; }"""))
# 산 높이 지도: 구름바다 위로 나온 곳
import json
g = L.ev("() => { const o = []; for (let z = -9000; z <= 9000; z += 500) { const r = []; for (let x = -9000; x <= 12000; x += 500) r.push(Math.round(groundAt(x, z) / 100)); o.push(r); } return o; }")
print('x: -9000 .. 12000 step 500 (100m 단위)')
for i, r in enumerate(g): print(f'{-9000+500*i:6d}', ' '.join(f'{v:2d}' for v in r))
L.close()
