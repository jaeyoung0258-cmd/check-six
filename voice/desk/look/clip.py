"""python3 clip.py preview | full"""
from pose import *
import glob, time
full = len(sys.argv) > 1 and sys.argv[1] == 'full'
T = [1.0, 2.8, 5.7, 7.4]; END = 8.9; FPS = 30; CUT1, CUT2 = 3.6, 5.6
cfg = dict(V=112, T=T, x0=-78, xt=-3.2, x1=-27, y0=1.0, lift=6.3, rad=9.5, z0=6, dir=1, bob=.05, beat='gorge', pos=[-2290, 850, -1795], f=[.912, 0, .41], cam=dict(p=[13, 2.6, 9], q=[-10, 2, 0], fov=44))
CAM = """() => { const s = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const R0 = relOf; window.relOf = t => { const [q, a] = R0(t), h = s(2.6, 3.2, t) * (1 - s(5.5, 6.0, t)); return [[q[0] + h * .30 * Math.sin(t * 1.9), q[1] + h * .14 * Math.sin(t * 2.7), q[2] + h * .20 * Math.sin(t * 1.4)], a + h * .05 * Math.sin(t * 2.1)]; };
  const C1 = %f, C2 = %f;
  K.cam = t => { if (t < C1) { const k = s(.8, 3.1, t); return { p: mix([14.5, 2.5, 8.2], [11.6, 2.3, 10.8], k), q: mix([-12, 2.1, 0], [-1.2, 3.75, 0], k), fov: lerp(40, 42, k) }; }
    if (t < C2) { const k = s(C1 - .3, C2, t), m = fight.me, vm = vis(m).pos || m.pos, e = local(vis(fight.foe), [LOOK.mig15.eye[0] + lerp(1.5, .15, k), LOOK.mig15.eye[1], 0]), d = sub(e, vm); return { p: [-1.62, 1.5, 0], q: [dot(d, K.F), d[1], dot(d, K.R) * .9], fov: lerp(62, 37, k), up: add(mul(K.F, 1), mul(K.R, .06)) }; }
    const k = s(C2, 8.2, t); return { p: mix([11.6, 2.5, -10.8], [14.0, 2.4, -7.4], k), q: mix([-1.4, 3.7, 0], [-11, 2.0, 0], k), fov: lerp(43, 40, k) }; }; }""" % (CUT1, CUT2)
# 미그 조종사 머리를 젖혀서 아래(이쪽)를 보게 한다
HEAD = """deg => { const c = craft[fight.foe.slot], G = c.main.geometry, [ex, ey] = LOOK.mig15.eye, H = G.clone(), P = H.attributes.position, N = H.attributes.normal, A = P.array, a = deg * PI / 180, ca = Math.cos(a), sa = Math.sin(a), nx = ex - .05, ny = ey - .13; let n = 0;
  const B = new Float32Array(P.count * 3), M = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = N.getX(i), v = N.getY(i), w = N.getZ(i); if ((x - ex + .04) ** 2 + (y - ey) ** 2 + z * z < .175 ** 2 && y > ey - .15) { n++; const X = x - nx, Y = y - ny; x = nx + X * ca - Y * sa; y = ny + X * sa + Y * ca; const U = u; u = U * ca - v * sa; v = U * sa + v * ca; } B.set([x, y, z], i * 3); M.set([u, v, w], i * 3); }
  H.setAttribute('position', new THREE.BufferAttribute(B, 3)); H.setAttribute('normal', new THREE.BufferAttribute(M, 3)); c.main.geometry = H; return [n, P.count]; }"""
L = lab(w=1280, h=720) if full else lab(); L.ev(HIDE); L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5 * 60), 60); L.ev(JS, cfg); L.ev(CAM); print('head', L.ev(HEAD, 62))
L.ev("() => { K.t = -1.2; K.base = add(K.base, [0, 0, 0]); trails.me = []; trails[fight.foe.slot] = []; }"); L.ev("() => draw_(false)"); L.step(30, FPS); L.ev("() => draw_(true)"); L.step(6, FPS); L.ev("() => { trails.me = []; trails[fight.foe.slot] = []; }")
N = int(END * FPS); every = 1 if full else 15; P = []; t0 = time.time()
for f in glob.glob(L.out + 'f_*.jpg'): os.remove(f)
for i in range(N):
    if not full: L.ev(f"() => draw_({'true' if i % every == 0 else 'false'})")
    cut = i in (int(CUT1 * FPS), int(CUT2 * FPS))
    L.ev("() => { K.t = %f - 1 / %d; %s }" % (i / FPS, FPS, 'post.cut();' if cut else '')); L.step(1, FPS)
    if i % every == 0: P.append(L.shot(f'f_{i:04d}', 95))
    if full and i % 60 == 0: print(i, round(time.time() - t0), flush=True)
print(L.ev("() => [K.t, fight.me.pos.map(Math.round), fight.me.alive]"), L.errs[:3], len(P), round(time.time() - t0))
if not full: sheet(P, L.out + 'preview.jpg', cols=5, w=512)
L.close()
