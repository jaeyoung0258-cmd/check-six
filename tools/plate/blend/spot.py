"""강릉 주기장의 빈자리. 밤새 눈이 오는 동안 무스탕이 서 있던 자리만 눈이 없다. 바퀴 자국은 앞으로 나가 있고, 돌아온 자국은 없다
   <bpy 가 든 python> spot.py [low|mid|final]   -> /home/claude/work/out/spot_c.npy, war/p_spot.webp"""
from kit import *
from scipy.ndimage import gaussian_filter, map_coordinates
q = (sys.argv[1:] or ['low'])[0]; R_ = np.random.default_rng(112)
W2, Z0, Z1 = 15., -10., 46.
# ---------- 눈이 가려진 모양 ----------
C_ = .02; X_ = np.arange(-9, 9, C_); Z_ = np.arange(-9, 9, C_)
def shade():
    from PIL import Image, ImageDraw
    k = 4; w, h = len(X_), len(Z_); im = Image.new('L', (w * k // 2, h * k // 2), 0); d = ImageDraw.Draw(im); s = k / 2 / C_; P = lambda L: [((x + 9) * s, (z + 9) * s) for x, z in L]; both = lambda L: L + [(-x, z) for x, z in L[::-1]]
    d.polygon(P(both([(.16, 4.35), (.36, 3.9), (.46, 2.9), (.50, 1.), (.46, -1.6), (.30, -3.6), (.14, -5.45)])), 255); d.polygon(P(both([(.45, 2.62), (1.25, 2.10), (5.45, 1.32), (5.66, 1.02), (5.62, .02), (.45, -.42)])), 255); d.polygon(P(both([(.18, -3.92), (1.86, -4.30), (2.02, -4.55), (1.96, -5.02), (.16, -5.06)])), 255)
    m = np.asarray(im.resize((w, h), Image.BOX), np.float32) / 255; a = gaussian_filter(m, .085 / C_); b = gaussian_filter(m, .30 / C_); X, Z = np.meshgrid(X_, Z_); far = sm(1.0, 5.6, np.abs(X)); m = a * (1 - far) + b * far; return np.roll(m, (int(.10 / C_), int(-.14 / C_)), (0, 1))      # 바람에 조금 밀린다
SH = shade()
def pick(A, x, z): return map_coordinates(A, [(np.asarray(z) + 9) / C_, (np.asarray(x) + 9) / C_], order=1, mode='constant')
# ---------- 바퀴 자국과 발자국 ----------
TR = [];
for sx in (-1.80, 1.80): t = np.linspace(0, 1, 240); TR.append(np.stack([sx + 5.2 * sm(.35, 1., t) ** 2 * 3.2, 1.62 + 44 * t], -1))
t = np.linspace(0, 1, 240); TAIL = np.stack([5.2 * sm(.42, 1.05, t) ** 2 * 3.2, -4.55 + 48 * t], -1)
STEP = []
def walk(P, side=.13, L=.68):
    P = np.array(P, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; k = 0
    for d in np.arange(.2, s[-1], L): x, z = np.interp(d, s, P[:, 0]), np.interp(d, s, P[:, 1]); e = np.interp(d + .1, s, P[:, 0]) - x, np.interp(d + .1, s, P[:, 1]) - z; a = math.atan2(e[0], e[1]); sg = 1 if k % 2 else -1; STEP.append((x + math.cos(a) * side * sg + R_.normal(0, .02), z - math.sin(a) * side * sg + R_.normal(0, .03), a + R_.normal(0, .10) + .10 * sg)); k += 1
walk([(-6.4, -8.5), (-4.6, -3.2), (-2.9, .2), (-2.5, 1.6)]); walk([(-2.3, 2.2), (-1.2, 4.9), (.9, 5.2), (2.5, 3.2), (2.7, 1.9)]); walk([(3.0, 1.4), (4.2, -2.4), (6.2, -8.8)]); walk([(-2.1, 1.2), (-1.35, -.2), (-1.2, -.9)], L=.5)
def pressed(x, z):      # 눌린 깊이 0~1, 가장자리에 밀려 올라온 눈
    d = np.zeros_like(x); e = np.zeros_like(x)
    for P, w, k in [(TR[0], .145, 1.), (TR[1], .145, 1.), (TAIL, .055, .85)]:
        zz = np.clip(z, P[0, 1], P[-1, 1]); c = np.interp(zz, P[:, 1], P[:, 0]); r = np.abs(x - c); on = sm(P[0, 1] - .1, P[0, 1] + .1, z); d = np.maximum(d, k * on * sm(w + .035, w - .03, r)); e = np.maximum(e, on * np.exp(-((r - w - .07) / .045) ** 2) * .8)
    for sx, sz, a in STEP:
        dx, dz = x - sx, z - sz; m = (np.abs(dx) < .4) & (np.abs(dz) < .4)
        if not m.any(): continue
        u = dx[m] * math.cos(a) - dz[m] * math.sin(a); v = dx[m] * math.sin(a) + dz[m] * math.cos(a); f = np.hypot(u / (.052 - .012 * (np.abs(v + .02) < .035)), v / .148); d[m] = np.maximum(d[m], .92 * sm(1.18, .86, f)); e[m] = np.maximum(e[m], .5 * np.exp(-((f - 1.35) / .22) ** 2))
    return d, e
def snow(x, z):      # 눈의 두께. 음수면 맨바닥
    n = fbm(x, z, 1.9, 5, 4, .55); f = fbm(x, z, .22, 9, 3, .6); D = .064 + .012 * n + .0035 * f; s = pick(SH, x, z); keep = 1 - sm(.22, .80, s + .10 * f + .05 * n); d, e = pressed(x, z); h = D * keep - .010 * (1 - keep); h = h * (1 - .86 * d) + .026 * e * keep * (1 - d); h -= .004 * d; return h + .0016 * fbm(x, z, .06, 21, 2) * (keep > .02)
# ---------- 구멍 뚫린 철판 ----------
def psp():      # 3.05m 짜리 판 두 줄, 1.6mm 눈금
    p = .0016; w, h = int(3.05 / p), int(.76 / p); x, z = np.meshgrid((np.arange(w) + .5) * p, (np.arange(h) + .5) * p); H = np.zeros((h, w), np.float32); hole = np.zeros((h, w), np.float32); row = (z // .38).astype(int); u = (x + row * 1.525) % 3.05; v = z % .38
    for c in (.083, .190, .297):
        k = (u - .052) % .105 - .0525; r = np.hypot(k, v - c); hole = np.maximum(hole, sm(.0355, .0325, r)); H += .55 * np.exp(-((r - .040) / .006) ** 2)
    for c in (.029, .1365, .2435, .351): H -= .9 * np.exp(-((v - c) / .013) ** 2)
    seam = np.minimum(v, .38 - v); H -= 1.4 * np.exp(-(seam / .005) ** 2); end = np.minimum(u, 3.05 - u); H -= 1.2 * np.exp(-(end / .006) ** 2); H -= 5. * hole; return H, hole, u, v
def image(name, A, data=True): h, w = A.shape[:2]; im = bpy.data.images.new(name, w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; px = np.ones((h, w, 4), np.float32); px[..., :3] = A if A.ndim == 3 else A[..., None]; im.pixels.foreach_set(px.ravel()); im.update(); return im
def build():
    H, hole, u, v = psp(); M = {}
    m = Mat('psp', (.1, .1, .1), .55, .5); tc = m.n('TexCoord'); mp = m.n('Mapping'); mp.inputs['Scale'].default_value = (1 / 3.05, 1 / .76, 1); mp.inputs['Rotation'].default_value = (0, 0, .0); m.link(tc.outputs['Object'], mp.inputs['Vector']); th = m.n('TexImage'); th.image = image('pspH', (H + 6) / 7); m.link(mp.outputs[0], th.inputs[0]); tl = m.n('TexImage'); tl.image = image('pspO', hole); m.link(mp.outputs[0], tl.inputs[0])
    g = m.noise(2.6, 6, .62); f = m.noise(22, 5, .7); steel = m.ramp(g, [(.30, (.040, .037, .035)), (.52, (.088, .076, .066)), (.72, (.135, .088, .054))]); steel = m.mixc(m.ramp(f, [(.52, (0, 0, 0)), (.74, (1, 1, 1))]), steel, (.115, .060, .034)); mud = m.ramp(f, [(.3, (.010, .008, .007)), (.7, (.028, .022, .017))]); c = m.mixc(tl.outputs[0], steel, mud); fr = m.attr('frost'); c = m.mixc(m.math('MULTIPLY', fr, m.ramp(m.noise(46, 6, .75), [(.42, (0, 0, 0)), (.62, (1, 1, 1))])), c, (.62, .66, .72)); oil = m.attr('oil'); c = m.mixc(oil, c, (.010, .010, .012)); m.color(c); rg = m.mixc(oil, m.ramp(g, [(.35, (.30, .30, .30)), (.65, (.62, .62, .62))]), (.16, .16, .16)); m.link(rg, m.b.inputs['Roughness']); m.set('Metallic', .25); m.bump(m.math('ADD', th.outputs[0], m.math('MULTIPLY', f, .05)), .012, 1.); M['psp'] = m
    m = Mat('snow', (.80, .83, .88), .82, .22, sss=.10); m.set('Subsurface Scale', .02); n = m.noise(9, 5, .6); m.color(m.ramp(n, [(.3, (.76, .795, .85)), (.7, (.86, .88, .915))])); m.bump(m.math('ADD', m.noise(150, 4, .75), m.math('MULTIPLY', m.noise(34, 4, .6), .8)), .006, .55); M['snow'] = m
    m = Mat('wood', (.3, .2, .1), .85, .15); g = m.noise(7, 6, .7, m.pos((1, 9, 9))); m.color(m.mixc(m.ramp(m.noise(5, 5, .7), [(.50, (0, 0, 0)), (.60, (1, 1, 1))]), m.ramp(g, [(.3, (.085, .056, .036)), (.7, (.21, .148, .094))]), (.23, .165, .050))); m.bump(g, .004, .7); M['chock'] = m
    m = Mat('rope', (.33, .27, .18), .95, .05); m.bump(m.n('TexWave', Scale=90., Distortion=.4).outputs[1], .003, 1.); M['rope'] = m
    m = Mat('canvas', (.1, .11, .07), .92, .08); g = m.noise(3, 5, .6); m.color(m.ramp(g, [(.3, (.052, .054, .034)), (.7, (.108, .108, .068))])); m.bump(m.noise(320, 2, .6), .0015, .8); M['canvas'] = m
    m = Mat('drum', (.05, .06, .035), .55, .35); g = m.noise(4, 6, .7); m.color(m.ramp(g, [(.35, (.036, .044, .026)), (.62, (.060, .068, .040)), (.74, (.14, .062, .030))])); M['drum'] = m
    m = Mat('bag', (.3, .25, .17), .95, .05); g = m.noise(5, 5, .6); m.color(m.ramp(g, [(.3, (.175, .140, .092)), (.7, (.33, .27, .185))])); m.bump(m.noise(260, 2, .6), .002, .9); M['bag'] = m
    m = Mat('pine', (.060, .076, .088), .95, .05); M['pine'] = m
    # 바닥
    d = .05; x = np.arange(-W2, W2 + d, d); z = np.arange(Z0, 14, d); X, Z = np.meshgrid(x, z); s = pick(SH, X, Z); D, _ = pressed(X, Z); oil = np.zeros_like(X)
    for a, b, r, k in [(.05, 3.05, .20, .9), (.24, 2.6, .10, .7), (-.18, 3.4, .07, .8), (.02, 1.9, .13, .55), (1.78, 1.62, .11, .4), (-1.82, 1.60, .10, .4)]: oil = np.maximum(oil, k * sm(1.25, .55, np.hypot(X - a, Z - b) / r + .35 * fbm(X, Z, .16, 31, 3)))
    mesh('ground', np.stack([X, np.full_like(X, 0.), Z], -1).reshape(-1, 3), grid_faces(len(x), len(z)), M['psp'], attrs={'frost': np.clip(.16 + .9 * (1 - sm(.55, .98, s)) + .25 * D, 0, 1), 'oil': oil})
    # 눈. 가까이는 촘촘하게
    def sheet(x, z, name): X, Z = np.meshgrid(x, z); H = snow(X, Z); F = grid_faces(len(x), len(z)); keep = (H.ravel()[F] > -.006).any(1); mesh(name, np.stack([X, H, Z], -1).reshape(-1, 3), F[keep], M['snow'])
    e = .030 if q == 'low' else .017; sheet(np.arange(-9, 9 + e, e), np.arange(-9.2, 8.6 + e, e), 's0'); sheet(np.arange(-W2, -9 + .06, .06), np.arange(Z0, 14, .06), 's1'); sheet(np.arange(9, W2 + .06, .06), np.arange(Z0, 14, .06), 's2'); sheet(np.arange(-9.03, 9.1, .07), np.arange(8.57, 46.1, .07), 's3'); sheet(np.arange(-70, -8.9, .5), np.arange(13.9, 46.1, .5), 's4'); sheet(np.arange(9, 70.5, .5), np.arange(13.9, 46.1, .5), 's5'); sheet(np.arange(-70, 70.5, .5), np.arange(46, 140, .5), 's6')
    # 받침목 둘. 한 짝은 밧줄로 이어져 있다
    def wedge(x, z, a, L=.34): P = np.array([[-L / 2, 0, -.10], [L / 2, 0, -.10], [L / 2, 0, .10], [-L / 2, 0, .10], [-L / 2, .165, -.075], [L / 2, .165, -.075], [L / 2, .150, .030], [-L / 2, .150, .030]]) + R_.normal(0, .004, (8, 3)); c, s = math.cos(a), math.sin(a); V = np.stack([x + P[:, 0] * c - P[:, 2] * s, P[:, 1] + .004, z + P[:, 0] * s + P[:, 2] * c], -1); o = mesh('chock', V, np.array([[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]), M['chock'], smooth=False); b = o.modifiers.new('b', 'BEVEL'); b.width = .010; b.segments = 2; return V
    A = wedge(-1.78, 2.06, .06); B = wedge(-1.62, 1.12, 3.34); C = wedge(1.92, 2.20, -.34); D_ = wedge(2.30, 1.42, 1.10)
    def rope(a, b, sag, seed): t = np.linspace(0, 1, 60); r = np.random.default_rng(seed); w = r.uniform(-1, 1, 3); P = np.stack([a[0] + (b[0] - a[0]) * t + sag * np.sin(t * math.pi) * (1 + .4 * np.sin(t * 9 + w[0])), .012 + .030 * np.exp(-t / .05) + .030 * np.exp(-(1 - t) / .05), a[1] + (b[1] - a[1]) * t + .10 * np.sin(t * 7 + w[1]) * np.sin(t * math.pi)], -1); v, F = tube(P, .0085, 8); mesh('rope', v, F, M['rope'])
    rope((-1.92, 2.05), (-1.76, 1.10), -.34, 1); rope((2.04, 2.26), (2.36, 1.30), .30, 2)
    # 접어 둔 방수포, 드럼통, 모래주머니
    x = np.linspace(-.75, .75, 70); z = np.linspace(-.42, .42, 44); X, Z = np.meshgrid(x, z); r = np.maximum(np.abs(X) / .75, np.abs(Z) / .42); T_ = .15 * (1 - sm(.80, 1., r) * .9) + .016 * fbm(X, Z, .30, 41, 3) + .010 * np.sin(Z * 34 + 1.5 * np.sin(X * 3)); a = .42; mesh('tarp', np.stack([-5.7 + X * math.cos(a) - Z * math.sin(a), np.maximum(T_, 0) + .02, 3.0 + X * math.sin(a) + Z * math.cos(a)], -1).reshape(-1, 3), grid_faces(70, 44), M['canvas']); H = T_ + .055 * sm(1., .72, r + .16 * fbm(X, Z, .35, 43, 3)); k = H > T_ + .004; F = grid_faces(70, 44); mesh('tarps', np.stack([-5.7 + X * math.cos(a) - Z * math.sin(a), H + .02, 3.0 + X * math.sin(a) + Z * math.cos(a)], -1).reshape(-1, 3), F[k.ravel()[F].all(1)], M['snow'])
    for x, z, y in [(7.6, 9.2, 0), (8.35, 9.5, 0), (7.95, 10.1, 0), (9.1, 10.2, 0)]:
        v, F = lathe([(.0, .0), (.285, .0), (.292, .02), (.286, .05), (.286, .28), (.297, .295), (.286, .31), (.286, .57), (.297, .585), (.286, .60), (.286, .84), (.294, .87), (.280, .878), (.272, .862), (.0, .862)], 40); mesh('drum', v + [x, y, z], F, M['drum']); v, F = blob([x, .87, z], .27, .36, 26, int(x * 7), .10); mesh('cap', v, F, M['snow'])
    L = []; S_ = []
    for k in range(5):
        for i in range(56):
            u = i * .52 + (.26 if k % 2 else 0) + R_.normal(0, .02); left = i < 24; x, z = (-15.5 + u, 13.2 + k * .10) if left else (8.2 + (u - 12.48), 13.6 + k * .10)
            if k > 2 and (i in (23, 24, 25) or i == 22 and k == 4): continue
            v, F = blob([0, 0, 0], .30, .44, 14, int(R_.integers(999)), .10); v = v * [1., 1., .66]; L.append((v + [x, .11 + k * .20, z], F)); (k == 4) and S_.append((v * [1.02, .8, 1.05] + [x, .11 + k * .20 + .085, z], F))
    v, F = join(L); mesh('bags', v, F, M['bag']); v, F = join(S_); mesh('bagsnow', v, F, M['snow'])
    # 멀리 솔밭과 낮은 산. 흐리게만 보인다
    P = []; 
    for i in range(900): x = R_.uniform(-68, 68); z = R_.uniform(74, 104); h = R_.uniform(5, 9); v, F = lathe([(.02, h), (h * .16, h * .62), (h * .10, h * .60), (h * .24, h * .22), (.12, h * .20), (.12, 0)], 7, .2); P.append((v + [x, 0, z], F))
    v, F = join(P); mesh('pines', v, F, M['pine'], smooth=False); m = Mat('hill', (.50, .55, .62), 1., 0); x = np.linspace(-190, 190, 160); y = 17 + 7 * fbm(x, x * 0, 60, 3, 4); mesh('hill', np.concatenate([np.stack([x, x * 0 - 1, x * 0 + 139], -1), np.stack([x, y, x * 0 + 139], -1)]), grid_faces(160, 2), m); return M
if __name__ == '__main__':
    k = {'low': .42, 'mid': .6, 'final': 1.}[q]; S = fresh({'low': 40, 'mid': 64, 'final': 72}[q], round(2304 * k), round(1152 * k), 100, 5); build(); sky([(-1, (.20, .22, .27)), (-.02, (.34, .39, .50)), (.10, (.42, .49, .62)), (1, (.27, .34, .48))], .62, ((-.9, .16, .55), (1., .62, .36), .55, 5)); sun((-.9, .55), 9.5, 1.15, 9, (1., .74, .50)); c = camera((-1.25, 5.5, -12.6), .088, -.338, 36, 2.0); c.data.dof.use_dof = True; c.data.dof.focus_distance = 14.2; c.data.dof.aperture_fstop = 1.1
    v = bpy.context.scene; o = '/home/claude/work/out/spot.exr'; shoot(o); im = bpy.data.images.load(o); a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], -1)[::-1, :, :3]; np.save('/home/claude/work/out/spot_c.npy', a.astype(np.float16))
    from PIL import Image
    a = a * [1.0, 1., 1.02] * 1.55; a = a * (2.51 * a + .03) / (a * (2.43 * a + .59) + .14); a = np.clip(a, 0, 1); a = np.where(a < .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055); Image.fromarray((a * 255 + .5).astype(np.uint8)).save('/home/claude/work/out/spot.png')
    if q == 'final': Image.open('/home/claude/work/out/spot.png').save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'war', 'p_spot.webp'), quality=86, method=6)
