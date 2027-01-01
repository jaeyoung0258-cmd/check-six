"""골짜기 끝부터 마지막까지, 들쭉날쭉한 프레임에서 두 비행기와 먼 봉우리가 화면에서 튀는지. 빠르게 휘는 것과 떨리는 것을 나누려고, 앞뒤 두 점을 잇는 선에서 벗어난 양의 방향이 프레임마다 뒤집히는 몫만 센다"""
import sys, random; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); sys.path.insert(0,'/home/claude/work/look')
from pads import *
from num_start import START
import numpy as np
for hz, jit in ((60, 1.5), (120, .3), (45, 5)):
    L = Lab(8130, '?1950', w=844, h=390, dpr=1, touch=True, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { renderer.render = () => {}; window.go_ = ms => { __now += ms; tick(__now); }; }"); L.ev(BOT, KIND['hold']); L.step(2); L.ev("() => { SCENE.start(); }"); L.ev(START); rnd = random.Random(5)
    P = L.ev("""ms => { const P = [], N = ['chase', 'cloud', 'soar', 'duel', 'wheel', 'free', 'hunt', 'last', 'over', 'sign']; let t = 0; for (const m of ms) { go_(m); t += m; const p = fight.play, b = p.beat, me = fight.me; if (CODA.S.on || b === 'fall') break; const n = b === 'gorge' || b === 'rise' && !p.k ? 0 : b === 'rise' ? 2 : b === 'joust' ? p.k === 1 ? 3 : me.rail ? 4 : p.spent ? 6 : 5 : b === 'last' ? p.k ? 8 : 7 : b === 'sign' ? 9 : 1; const a = spot(vis(me).pos), e = spot(vis(fight.foe).pos), r = spot([14000, 1500, 7000]), r2 = spot([-14000, 1500, 7000]), q = r.on ? r : r2; P.push([t, a.x, a.y, e.on ? e.x : 0, e.on ? e.y : 0, q.x, q.y, n, e.on && e.x > 0 && e.x < W && e.y > 0 && e.y < H ? 1 : 0, view.shake]); } return P; }""", [1000 / hz + rnd.uniform(-jit, jit) for _ in range(int(48 * hz))]); P = np.array(P, float); N = ['추격', '구름', '떠나 돌기', '정면', '돌기', '돈 뒤', '뒤로 붙기', '한 합', '앞지름', '신호']
    for i, n in enumerate(N):
        q = P[P[:, 7] == i]
        if len(q) < 30: continue
        t = q[:, 0]; w = (t[1:-1] - t[:-2]) / (t[2:] - t[:-2]); R = []
        for c1, c2 in ((1, 2), (3, 4), (5, 6)):
            e = np.stack([q[1:-1, c] - (q[:-2, c] * (1 - w) + q[2:, c] * w) for c in (c1, c2)], 1); ok = np.ones(len(e) - 1, bool)
            if c1 == 3: v = q[1:-1, 8] > 0; ok = v[1:] & v[:-1]
            flip = np.minimum(np.linalg.norm(e[1:], axis=1), np.linalg.norm(e[:-1], axis=1)) * (np.sum(e[1:] * e[:-1], 1) < 0); flip = flip[ok]; R.append(f'{np.percentile(flip, 95):5.2f}/{flip.max():5.2f}' if len(flip) > 10 else '  -')
        print(f'{hz}Hz {n:6s} 떨림 95%/최대 px  내 비행기 {R[0]}  미그 {R[1]}  산 {R[2]}  흔들림값 {q[:, 9].max():.2f}', len(q), flush=True)
    print(L.errs[:2]); L.close()
