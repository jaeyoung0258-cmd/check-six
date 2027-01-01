"""내리는 장면의 움직임을 잘라 이어 본다. python3 dkseq.py 시작 끝 간격 기체번호 출력 [배율] [폭 m]"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *; from PIL import Image; import io
a = sys.argv; t0, t1, dt, k = float(a[1]), float(a[2]), float(a[3]), int(a[4]); dpr = float(a[6]) if len(a) > 6 else 2; wm = float(a[7]) if len(a) > 7 else 15
L = Lab(8130, '?1950', w=844, h=390, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.step(2); L.ev("() => TOUR.start(1, 0, 2)"); L.step(20, 30)
L.ev("async () => { await CODA.ready(['dusk']); WAR.S.state = 'hold'; CODA.begin(['dusk'], () => {}); draw_(false); }"); t = 0; P = []; step = 1 / 60
while t < t0 - 1e-6: L.step(1, 60); t += step
n = 0
while t <= t1 + 1e-6:
    L.ev("() => draw_(true)"); L.step(1, 60); t += step; b = L.g.screenshot(type='png'); L.ev("() => draw_(false)"); q = L.ev("k => { const o = [fight.foe, fight.ds, fight.me][k], p = spot(o.pos); return [p.x, p.y, focal() / p.z, APRON.S.t]; }", k); im = Image.open(io.BytesIO(b)).convert('RGB'); s = im.width / 844; r = max(24, q[2] * wm / 2); x, y = q[0], q[1]; c = im.crop((int((x - r) * s), int((y - r * .62) * s), int((x + r) * s), int((y + r * .62) * s))).resize((480, 298), 3); P.append(c); n += 1
    while (n * dt + t0) - t > 1e-6: L.step(1, 60); t += step
cols = 4; rows = -(-len(P) // cols); S = Image.new('RGB', (480 * cols, 298 * rows))
for i, c in enumerate(P): S.paste(c, (i % cols * 480, i // cols * 298))
S.save(L.out + a[5] + '.jpg', quality=88); print(len(P), L.errs[:3]); L.close()
