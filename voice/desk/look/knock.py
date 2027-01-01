"""불붙은 미그가 옆으로 와서 꿀밤을 준다. python3 knock.py poses | preview | full"""
from pose import *
import glob, time
mode = sys.argv[1] if len(sys.argv) > 1 else 'poses'
A, B, END, FPS = 2.5, 7.3, 9.6, 30
cfg = dict(V=118, T=[1.2, 2.9, 4.1, 5.8], x0=-70, xt=-3.4, x1=-46, y0=1.5, lift=8.0, rad=9, z0=5, dir=1, bob=.05, beat='one', pos=[-7640, 1500, -3888], f=[-.574, 0, .819], cam=dict(p=[-15, 9, 7], q=[4, -.5, 5], fov=46))
PILOT = r"""() => {
  const c = craft[fight.foe.slot], g = c.main.geometry, p = g.attributes.position.array, U_ = g.attributes.uv.array, ix = g.index.array, L = [], [ex, ey] = LOOK.mig15.eye, U = [.391, .922, .797, .203, .328, .359, .234]; let cut = 0;
  for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], d = ix[i + 2], x = (p[a * 3] + p[b * 3] + p[d * 3]) / 3 - ex, y = (p[a * 3 + 1] + p[b * 3 + 1] + p[d * 3 + 1]) / 3 - ey, z = Math.abs(p[a * 3 + 2]), u = U_[a * 2] / 65535, v = U_[a * 2 + 1] / 65535; if (v > .98 && U.some(q => Math.abs(q - u) < .006) && z < .40 && x > -.6 && x < .82 && y > -.80 && y < .3) { cut++; continue; } L.push(a, b, d); }
  const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(new Uint32Array(L), 1)); c.main.geometry = h;
  const M = CUTS.crew('red'); M.G.visible = true; M.hands[1].g.visible = false; let mat = null; M.body.traverse(o => { if (o.isMesh && !mat) mat = o.material; });
  const seg = r => { const G = new THREE.CapsuleGeometry(r, 1, 4, 12), n = G.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([.088, .050, .028], i * 3); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); const m = new THREE.Mesh(G, mat); m.castShadow = m.receiveShadow = true; M.G.add(m); return m; }; window.UPPER = seg(.056);
  const lump = (g, col, x, y, z, rx, ry, rz, sx, sy, sz) => { const n = g.attributes.position.count, C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; M.head.add(m); }, gum = [.030, .034, .030], gum2 = [.016, .018, .017], Sp = () => new THREE.SphereGeometry(1, 20, 14);
  lump(Sp(), gum, .080, -.062, 0, 0, 0, .22, .056, .058, .050); lump(Sp(), gum, .112, -.050, 0, 0, 0, .10, .030, .034, .030); lump(new THREE.CylinderGeometry(.017, .017, .03, 14), gum2, .140, -.060, 0, 0, 0, PI / 2 - .3, 1, 1, 1); lump(new THREE.CapsuleGeometry(.0155, .13, 4, 12), gum2, .112, -.150, .018, .20, 0, -.35, 1, 1, 1);
  for (const q of [-1, 1]) lump(new THREE.BoxGeometry(.105, .013, .006), gum2, .030, -.040, q * .083, 0, q * .22, -.16, 1, 1, 1);
  const q0 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), s = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  /* 왼손의 자리와 돌림. down 무릎 / high 머리 위 / hit 머리에 닿음 / aim 이쪽을 가리킴 */
  const P = { down: { p: [.10, -.55, .16], r: [-.35, PI, 0] }, high: { p: [-.012, .158, .222], r: [-.74, PI, -.05] }, hit: { p: [-.016, .098, .150], r: [-.90, PI, -.05] }, aim: { p: [.130, -.135, -.075], r: [-PI / 2 + .10, PI, .30] } };
  const Q = e => new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2]));
  window.gesture = t => {      // t: 이 장면이 시작되고 나서의 초
    const v = vis(fight.foe), E = LOOK.mig15.eye, turn = s(.2, .75, t) * (1 - s(5.0, 5.5, t)), K_ = [[1.30, 1.44], [1.86, 2.00]], beat = K_.reduce((a, [x, y]) => a + s(x, y, t) * (1 - s(y + .03, y + .26, t)), 0), up1 = s(.78, 1.22, t), aim = s(2.42, 2.86, t), off = s(4.55, 5.0, t);
    M.G.visible = true; M.head.visible = true; M.G.position.fromArray(local(v, [E[0], E[1], 0])); orient(M.G, v.n, v.u, v.r); M.head.rotation.order = 'YZX'; const dip = -.13 * beat; M.head.rotation.set(-.10 * beat, 1.12 * turn, -.05 * turn + dip + .015 * Math.sin(t * 2.2)); M.body.rotation.set(0, .30 * turn, 0);
    let p = mix(P.down.p, P.high.p, up1), q = Q(P.down.r).slerp(Q(P.high.r), up1); p = mix(p, P.hit.p, beat); q.slerp(Q(P.hit.r), beat); p = mix(p, P.aim.p, aim); q.slerp(Q(P.aim.r), aim); const jab = .035 * Math.exp(-(((t - 2.95) / .10) ** 2)); p[2] -= jab; p = mix(p, P.down.p, off); q.slerp(Q(P.down.r), off);
    const h = M.hands[0]; h.g.visible = true; h.g.position.set(...p); h.g.quaternion.copy(q); const f = [aim > .5 && off < .5 ? .25 : 0, aim > .4 && off < .6 ? 1 : 0, 0, 0, 0]; h.F.forEach((q_, j) => { q_.k += (f[j] - q_.k) * .35; const k = q_.k, w = 1 - k; if (q_.thumb) { q_.A.rotation.set(w * .55, 0, q_.a + q_.s * w * 1.15); q_.B.rotation.set(w * .8, 0, q_.s * w * .5); } else { q_.A.rotation.set(w * 1.62, 0, q_.a * k); q_.B.rotation.set(w * 1.70, 0, 0); } });
    v3.set(0, -.33, 0).applyQuaternion(q); const el = [p[0] + v3.x, p[1] + v3.y, p[2] + v3.z], sh = [-.07, -.27, .17], d = [el[0] - sh[0], el[1] - sh[1], el[2] - sh[2]], l = Math.hypot(...d) || 1; UPPER.position.set((el[0] + sh[0]) / 2, (el[1] + sh[1]) / 2, (el[2] + sh[2]) / 2); UPPER.quaternion.setFromUnitVectors(up, v3.set(d[0] / l, d[1] / l, d[2] / l)); UPPER.scale.set(1, Math.max(.05, (l) / 1.1), 1); UPPER.visible = aim < .5;
  };
  return cut; }"""
STAGE = r"""([A, B]) => { const P = fight.play, me = fight.me, o = fight.foe, s = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  window.rel = t => { const k = s(-1.2, 2.5, t), w = s(1.2, 2.6, t), q = Math.max(0, t - B), x = lerp(-46, 1.2, k) + w * .22 * Math.sin(t * .9) - 3.0 * q * q, y = lerp(-6, .35, k) + w * .16 * Math.sin(t * 1.3) - 4.6 * q * q - 1.2 * q, z = lerp(20, 12.6, k) + w * .20 * Math.sin(t * .7) + 1.6 * q * q; return [x, y, z]; };
  P.ride = (q, w, dt) => { if (q === me) { K.t += dt; q.pos = add(K.base, mul(K.F, K.V * K.t)); q.f = K.F; q.nose = norm(add(K.F, [0, .03, 0])); q.u = q.cu = norm(add(UP, mul(K.R, -.05 + .03 * Math.sin(K.t * .8)))); q.V = K.V; q.thr = .6; } else { const t = K.t, a = rel(t), b = rel(t + .03), at = v => add(K.base, add(mul(K.F, K.V * t + v[0]), add([0, v[1], 0], mul(K.R, v[2])))); q.pos = at(a); const v = add(mul(K.F, K.V), add(mul(K.F, (b[0] - a[0]) / .03), add([0, (b[1] - a[1]) / .03, 0], mul(K.R, (b[2] - a[2]) / .03)))), fall = Math.max(0, t - B); q.f = norm(v); q.nose = norm(add(q.f, [0, .06 - .10 * fall, 0])); const roll = .05 * Math.sin(t * 1.1) + .10 * (1 - s(.4, 2.4, t)) - .62 * fall * fall; q.u = q.cu = flat(add(mul(UP, Math.cos(roll)), mul(K.R, -Math.sin(roll))), q.nose); q.V = len(v); q.thr = .35; } q.n = 1; q.w = 0; q.stall = 0; q.shake = 0; q.ground = groundAt(q.pos[0], q.pos[2]); };
  const near = v => { const m = fight.me, p = vis(m).pos || m.pos; return add(p, add(mul(K.F, v[0]), add([0, v[1], 0], mul(K.R, v[2])))); };
  SCENE.S.shot = { in: 0, st: 2, t1: 99, cam(dt) { const t = K.t, wob = [Math.sin(t * 1.7) * .02, Math.sin(t * 2.3 + 1) * .018, 0]; cam.pit = 0; CX = W / 2; CY = H / 2; view.shake = 0; view.look = 0; let p, q, fov; const v = vis(o), E = LOOK.mig15.eye; if (window.KV) { const u = KV; p = local(v, u.p); q = local(v, u.q); fov = u.fov; }
      else if (t < A) { const e = s(0, A, t); p = near([-1.3 + e * .7, 1.95 - e * .12, .75]); const a = near([-13 + e * 14, .1, 10.5]); q = a; fov = 46 - e * 4; }
      else if (t < B) { const e = s(A, B, t); p = add(local(v, [E[0] + 1.75 - e * .35, E[1] + .46 - e * .06, -(6.2 - e * .6)]), mul(wob, .3)); q = local(v, [E[0] + .0, E[1] - .055, -.02]); fov = 12.6 - e * 1.6; }
      else { const e = s(B, B + 2.4, t); p = near([-9.5 - e * 1.5, 3.4 + e * .6, -4.6]); q = add(mul(near([4, -.6, 10]), 1 - e * .8), mul(v.pos, e * .8)); fov = 46; }
      const f = norm(sub(q, p)); view.f = f; view.u = UP; view.fov = fov; aimCamera(p, f, UP, fov, true); gesture(t - A); return true; } };
  o.hp = 14; o.fire = 6; P.count = () => {}; }"""
L = lab(w=1280, h=720) if mode == 'full' else lab(); L.ev(HIDE); L.ev("() => { window.LEAF = { lim: (t, a, b) => Math.max(a, Math.min(b, t)), soft: t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); } }; }"); L.g.add_script_tag(content=open('/home/claude/check-six/cuts.js', encoding='utf-8').read())
L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5 * 60), 60); L.ev(JS, cfg); print('cut', L.ev(PILOT), flush=True); L.ev(STAGE, [A, B])
L.ev("""() => { SCENE.hurt = (o, v, dt) => { if (o !== fight.foe || !(dt > 0)) return; const r_ = (a, b) => a + (b - a) * Math.random(), n = 6; for (let i = 0; i < n; i++) { const p = local(v, [r_(-5.3, -4.7), r_(.05, .45), r_(-.25, .25)]), g = r_(.030, .060); boom(mad(p, o.f, -o.V * dt * i / n), add(mul(o.f, -o.V * .04), mul([r_(-1, 1), r_(-.2, 1), r_(-1, 1)], 1.8)), r_(.45, .95), { grow: r_(4.5, 8.5), life: r_(1.8, 2.8), f0: r_(20, 27), fire: 0, col: [g, g, g * 1.03], a: r_(.45, .75), drag: 1.2 }); } }; }""")
def warm(t, n=24):
    L.ev("([t, n]) => { K.t = t - n / 30; }", [t, n]); L.ev("() => draw_(false)"); L.step(n - 1, 30); L.ev("() => draw_(true)")
if mode == 'poses':
    P = []
    for name, t in [('look', .85), ('high', 1.24), ('hit', 1.45), ('high2', 1.74), ('aim', 3.3), ('aim2', 4.2)]:
        L.ev("() => { window.KV = null; }"); warm(A + t, 14); L.ev("() => post.cut()"); L.step(1, 30); L.step(1, 240); P.append(L.shot(f'k_{name}', 93))
    print(L.errs[:3], L.ev("() => K.t")); sheet(P, L.out + 'k_poses.jpg', cols=3, w=800)
else:
    full = mode == 'full'; N = int(END * FPS); every = 1 if full else 13; P = []; t0 = time.time()
    for f in glob.glob(L.out + 'n_*.jpg'): os.remove(f)
    warm(0, 40)
    for i in range(N):
        if not full: L.ev(f"() => draw_({'true' if i % every == 0 or (i + 1) % every == 0 else 'false'})")
        L.ev("([t, c]) => { K.t = t; if (c) post.cut(); }", [i / FPS - 1 / FPS, i in (int(A * FPS) + 1, int(B * FPS) + 1)]); L.step(1, FPS)
        if i % every == 0: P.append(L.shot(f'n_{i:04d}', 95))
        if full and i % 60 == 0: print(i, round(time.time() - t0), flush=True)
    print(L.errs[:3], len(P), round(time.time() - t0))
    if not full: sheet(P, L.out + 'knock.jpg', cols=5, w=512)
L.close()
