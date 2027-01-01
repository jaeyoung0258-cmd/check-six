"""폰처럼 들쭉날쭉한 프레임으로 돌리며, 화면 속 비행기 자리가 매 프레임 얼마나 튀는지 잰다"""
import sys, json, random, math; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
import numpy as np
L = Lab(8130, '?1950', w=844, h=390, dpr=1, touch=True, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = renderer.render.bind(renderer); renderer.render = () => {}; window.go_ = ms => { __now += ms; tick(__now); }; }"); L.ev(BOT, {}); L.step(2); L.ev("() => { SCENE.start(); SCENE.again('last'); }"); L.ev("async () => { await PLATE.fill(); await YANG.load(); await STRIP.load(); }"); L.step(3)
rnd = random.Random(3)
def seq(hz, n, jit): return [1000 / hz + rnd.uniform(-jit, jit) for _ in range(n)]
JS = """([id, ms, who, rock]) => { const P = []; if (CODA.id !== id) { CODA.stop(); SCENE.S.state = 'coda'; CODA.begin([id]); } let t = 0; for (const m of ms) { go_(m); t += m; if (CODA.id !== id) break; const o = who === 'me' ? fight.me : fight.foe, v = vis(o), p = spot(v.pos), q = spot(who === 'me' ? [0, 2, 0] : STRIP.at(-300, 0, 1)); P.push([t, p.x, p.y, v.pos[0], v.pos[1], v.pos[2], q.x, q.y, view.pos[0], view.pos[1], view.pos[2], lag]); if (rock && CODA.S.t > 3 && !YANG.S.press) document.getElementById('ffRock')?.dispatchEvent(new PointerEvent('pointerdown')); } return P; }"""
def rough(P, a, b, skip=20):          # 매끈한 선에서 벗어난 크기(픽셀). 앞뒤 두 점을 잇는 선과의 차이
    P = np.array(P)[skip:]; t = P[:, 0]; out = []
    for k in (a, b):
        x = P[:, k]; w = (t[1:-1] - t[:-2]) / (t[2:] - t[:-2]); out.append(x[1:-1] - (x[:-2] * (1 - w) + x[2:] * w))
    e = np.hypot(*out); return e.max(), np.percentile(e, 95), e.mean()
for tag, hz, jit in (('60Hz 고름', 60, .02), ('60Hz 들쭉날쭉', 60, 1.5), ('45fps쯤', 45, 5)):
    L.ev("async () => { await PLATE.fill(); }"); P = L.ev(JS, ['home', seq(hz, int(17 * hz), jit), 'me', 1]); a = rough(P, 1, 2); b = rough(P, 6, 7); print(f'home  {tag:12s} 비행기 튐 최대 {a[0]:5.2f}px  95% {a[1]:5.2f}  평균 {a[2]:5.2f} | 집 튐 최대 {b[0]:5.2f}px 평균 {b[2]:5.2f}', len(P), flush=True)
    P = L.ev(JS, ['strip', seq(hz, int(9 * hz), jit), 'foe', 0]); q = [p for p in P if p[0] > 3500]; a = rough(P[:int(3 * hz)], 1, 2, 5); c = rough(q, 1, 2, 5) if len(q) > 20 else (0, 0, 0); print(f'strip {tag:12s} 앞모습 최대 {a[0]:5.2f}px 평균 {a[2]:5.2f} | 멀리 최대 {c[0]:5.2f} 95% {c[1]:5.2f} 평균 {c[2]:5.2f}', len(P), flush=True)
print(L.errs[:3]); L.close()
