"""마지막 한 합부터 보내는 장면까지, 들쭉날쭉한 프레임에서 두 비행기와 능선이 화면에서 튀는지"""
import sys, random; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
import numpy as np
for hz, jit in ((60, 1.5), (120, .3)):
    L = Lab(8130, '?1950', w=844, h=390, dpr=1, touch=True, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { renderer.render = () => {}; window.go_ = ms => { __now += ms; tick(__now); }; }"); L.ev(BOT, {}); L.step(2); L.ev("() => { SCENE.start(); SCENE.again('last'); }"); rnd = random.Random(5)
    P = L.ev("""ms => { const P = []; let t = 0; const K = [7200, 1500, -2600]; for (const m of ms) { go_(m); t += m; const b = fight.play.beat; if (CODA.S.on) break; const a = spot(vis(fight.me).pos), e = spot(vis(fight.foe).pos), r = spot(MIG52.LAST.over ? [5000, 0, -2500].map((v, i) => v + (i === 1 ? 900 : 0)) : K); P.push([t, a.x, a.y, e.x, e.y, r.x, r.y, ['last', 'sign', 'fall'].indexOf(b), fight.foe.sunk ? 1 : 0]); } return P; }""", [1000 / hz + rnd.uniform(-jit, jit) for _ in range(int(20 * hz))]); P = np.array(P, float)
    for i, n in enumerate(('last', 'sign', 'fall')):
        q = P[P[:, 7] == i]
        if len(q) < 30: continue
        t = q[:, 0]; w = (t[1:-1] - t[:-2]) / (t[2:] - t[:-2]); R = []
        for k in ((1, 2), (3, 4), (5, 6)): e = [q[1:-1, c] - (q[:-2, c] * (1 - w) + q[2:, c] * w) for c in k]; d = np.hypot(*e); R.append(f'{np.percentile(d, 95):5.2f}/{np.percentile(d, 50):5.2f}')
        print(f'{hz}Hz {n:5s} 95%/중간값 px  내 비행기 {R[0]}  미그 {R[1]}  능선 {R[2]}', len(q), flush=True)
    print(L.errs[:2]); L.close()
