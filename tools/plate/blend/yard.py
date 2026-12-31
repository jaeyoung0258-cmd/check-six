"""양양 집과 마당. 겨울(win)과 가을(aut). 바다가 -z, 집 앞이 +z, 왼쪽이 +x. yang.js 와 같은 자리"""
from kit import *
SEAS = os.environ.get('SEAS', 'win'); WIN = SEAS == 'win'; HOUSE = (-2.6, -2.2, -.70, 9.6, 5.2); SHED = (-5.2, 7.6, -2.27, 5.8, 3.8); TREE = (-1.0, 9.7); GATE = (4.45, 7.75, 10.85); LEVEL = 3.2
rng = np.random.default_rng(77)
def place(h): x0, z0, ry = h[:3]; c, s = math.cos(ry), math.sin(ry); return lambda p: np.stack([x0 + np.asarray(p)[..., 0] * c - np.asarray(p)[..., 2] * s, LEVEL + np.asarray(p)[..., 1], z0 + np.asarray(p)[..., 0] * s + np.asarray(p)[..., 2] * c], -1)
# ---------- 재질 ----------
def materials():
    M = {}
    m = Mat('snow', (.80, .825, .865), .62, .25); d = m.attr('dirt'); n = m.noise(9, 5, .62); g = m.noise(140, 3, .6); earth = m.ramp(m.noise(5.5, 6, .68), [(.30, (.052, .036, .024)), (.55, (.115, .082, .055)), (.75, (.20, .150, .105))]); w = m.math('ADD', d, m.math('MULTIPLY', m.math('SUBTRACT', n, .5), .55)); f = m.ramp(w, [(.42, (0, 0, 0)), (.60, (1, 1, 1))]); q = m.n('RGBToBW'); m.link(f, q.inputs[0]); m.color(m.mixc(q.outputs[0], (.80, .825, .865), earth)); h = m.math('ADD', m.math('MULTIPLY', g, .25), m.math('MULTIPLY', m.noise(26, 4, .6), .6)); m.bump(h, .012, .55); M['ground'] = m
    m = Mat('snowcap', (.82, .845, .885), .6, .25); h = m.math('ADD', m.math('MULTIPLY', m.noise(120, 3, .6), .2), m.math('MULTIPLY', m.noise(17, 4, .6), .7)); m.bump(h, .014, .55); M['cap'] = m
    m = Mat('straw', (.4, .3, .18), .75, .22); r = m.attr('rnd'); a = m.attr('age'); fresh_ = m.ramp(r, [(0., (.115, .082, .048)), (.35, (.255, .185, .102)), (.7, (.385, .290, .165)), (1., (.50, .395, .245))]); old = m.ramp(r, [(0., (.055, .045, .036)), (.5, (.150, .125, .098)), (1., (.265, .232, .190))]); m.color(m.mixc(a, fresh_, old)); M['straw'] = m
    m = Mat('thatch', (.2, .15, .09), .9, .1); m.color(m.ramp(m.noise(1, 5, .7, m.pos((3, 40, 3))), [(.3, (.040, .029, .018)), (.7, (.170, .125, .072))])); M['thatch'] = m
    m = Mat('mud', (.33, .25, .17), .92, .1); a = m.noise(1.3, 5, .6); b = m.noise(11, 6, .7); c = m.mixc(a, (.235, .172, .112), (.400, .312, .215)); c = m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', b, .42), 1.3, True), c, (.455, .372, .275)); lo = m.attr('low'); c = m.mixc(m.math('MULTIPLY', lo, .55), c, (.105, .078, .055)); m.color(c); v = m.n('TexVoronoi', _feature='DISTANCE_TO_EDGE', Scale=3.4); m.link(m.pos(), v.inputs['Vector']); cr = m.math('MULTIPLY', m.math('SMOOTH_MIN', v.outputs['Distance'], .012), 12); m.bump(m.math('ADD', m.math('MULTIPLY', b, .5), cr), .012, .8); M['mud'] = m
    m = Mat('wood', (.12, .085, .06), .82, .2); g = m.noise(1, 5, .65, m.pos((26, 26, 1.6)), .3); m.color(m.ramp(g, [(.25, (.036, .026, .020)), (.52, (.120, .088, .064)), (.8, (.235, .185, .145))])); m.bump(g, .006, .7); M['wood'] = m
    m = Mat('bark', (.1, .08, .065), .92, .1); g = m.noise(24, 6, .7); m.color(m.ramp(g, [(.3, (.030, .024, .020)), (.7, (.135, .110, .092))])); m.bump(g, .012, .9); M['bark'] = m
    m = Mat('cut', (.45, .33, .2), .8, .15); w_ = m.n('TexWave', _wave_type='RINGS', _rings_direction='Z', Scale=14, Distortion=2.2); m.link(m.pos(), w_.inputs['Vector']); m.color(m.mixc(w_.outputs['Fac'], (.295, .195, .110), (.520, .390, .250))); M['cut'] = m
    m = Mat('jar', (.040, .021, .013), .22, .5); m.color(m.ramp(m.noise(5, 4, .6), [(.35, (.022, .011, .007)), (.7, (.082, .042, .024))])); M['jar'] = m
    m = Mat('stone', (.24, .225, .21), .85, .2); g = m.noise(7, 6, .65); m.color(m.ramp(g, [(.3, (.105, .098, .092)), (.7, (.335, .315, .295))])); m.bump(g, .02, .8); M['stone'] = m
    m = Mat('paper', (.68, .63, .52), .8, .1); m.color(m.ramp(m.noise(6, 4, .6), [(.35, (.52, .45, .34)), (.7, (.74, .69, .58))])); M['paper'] = m
    m = Mat('twig', (.12, .09, .07), .85, .15); m.color(m.ramp(m.attr('rnd'), [(0, (.045, .032, .024)), (.5, (.125, .090, .064)), (1, (.235, .180, .130))])); M['twig'] = m
    m = Mat('leafy', (.12, .13, .06), .85, .15); m.color(m.ramp(m.attr('rnd'), [(0, (.060, .066, .030)), (.6, (.130, .125, .058)), (1, (.215, .178, .085))])); M['leafy'] = m
    m = Mat('corn', (.55, .33, .07), .6, .3); m.color(m.ramp(m.noise(70, 2, .5), [(.4, (.34, .19, .04)), (.6, (.62, .40, .09))])); M['corn'] = m
    m = Mat('gam', (.62, .17, .025), .35, .45); m.color(m.ramp(m.noise(4, 3, .5), [(.35, (.50, .105, .014)), (.7, (.72, .235, .030))])); M['gam'] = m
    m = Mat('ice', (.86, .91, .96), .12, .5, trans=.75); M['ice'] = m; m = Mat('soot', (.022, .019, .017), .95, .05); M['soot'] = m
    m = Mat('cloth', (.72, .70, .65), .85, .1); M['cloth'] = m; return M
# ---------- 땅 ----------
def seg(x, z, P):      # 꺾은선까지 거리와 따라간 길이
    best = np.full(x.shape, 1e9); at = np.zeros(x.shape); run = 0.
    for a, b in zip(P[:-1], P[1:]):
        dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz); t = np.clip(((x - a[0]) * dx + (z - a[1]) * dz) / L ** 2, 0, 1); d = np.hypot(x - a[0] - dx * t, z - a[1] - dz * t); m = d < best; best = np.where(m, d, best); at = np.where(m, run + t * L, at); run += L
    return best, at
SWEPT = [([(-.6, .5), (1.2, 2.2), (3.4, 5.4), (5.3, 8.4), (6.1, 10.9), (6.3, 13.2)], .46), ([(1.2, 2.2), (4.3, .2), (6.2, -3.0), (6.9, -4.2)], .34), ([(-.6, .5), (-2.6, 2.6), (-3.6, 5.0)], .34), ([(4.3, .2), (2.6, -3.9), (-.2, -6.6), (-3.4, -5.6)], .28)]
TRACK = [([(6.3, 13.0), (6.5, 17), (6.9, 20.4), (7.7, 23.8)], 0), ([(5.6, -5.0), (8.5, -13), (11.5, -26), (12.6, -60)], .9), ([(-6.4, -5.8), (-10.5, -10), (-15, -20)], .5), ([(-8.3, 9.4), (-12.4, 8.4), (-14.6, 7.4)], .7), ([(14, 13.8), (24, 30), (31, 52), (46, 120)], .8), ([(6.2, 13.4), (-12, 13.2), (-40, 14.6)], .8), ([(6.2, 13.4), (22, 12.6), (52, 12.2)], .8)]
ROADZ = lambda x: 13.4 + 1.3 * np.sin(x / 31 + .4) + .8 * np.sin(x / 13)
def paddies(x, z):      # 논두렁까지의 거리와 논마다의 난수
    from numpy.random import default_rng as R; u = x * .985 + z * .17 + 7 * noise(x, z, 60, 40); v = -x * .17 + z * .985 + 5 * noise(x, z, 70, 41); sx, sz = 34., 17.; I = np.floor(v / sz); q = R(4).random((512, 512)); off = q[(I.astype(int)) % 512, 7]; U = u / sx + off; J = np.floor(U); a = U - J; b = v / sz - I; wob = .06 * noise(u, v, 9, 42); d = np.minimum(np.minimum(a, 1 - a) * sx, np.minimum(b + wob, 1 - b - wob) * sz); return d, q[(I.astype(int) * 7 + 3) % 512, (J.astype(int) * 13 + 5) % 512]
X0, Z0 = 6300., 6020.      # 집이 놓일 곳(realm 의 east). 동해가 뒤, 앞은 들과 금강산. x_동 = X0 - z, z_남 = Z0 + x
_D = {}
def dem(x, z):
    if 'h' not in _D: _D['h'] = np.load('/home/claude/work/out/east_h.npy')
    from numpy import floor; h = _D['h']; u = (X0 - np.asarray(z, float)) / 20 + 511.5; v = (Z0 + np.asarray(x, float)) / 20 + 511.5; u = np.clip(u, 1, 1021.9); v = np.clip(v, 1, 1021.9); i = floor(u).astype(int); j = floor(v).astype(int); a = u - i; b = v - j; W4 = lambda t: ((1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6); wa, wb = W4(a), W4(b); o = 0
    for q in range(4):
        for p in range(4): o = o + h[np.clip(j + q - 1, 0, 1023), np.clip(i + p - 1, 0, 1023)] * wa[p] * wb[q]
    return o
def relief(x, z):
    x = np.asarray(x, float); z = np.asarray(z, float); h = .16 * fbm(x, z, 14, 1, 4) + .035 * fbm(x, z, 2.3, 5, 3, .55) + .55 * fbm(x, z, 95, 9, 2)*sm(12, 60, np.hypot(x, z)); dirt = np.zeros_like(h)
    if not WIN: h *= .6
    d, r = paddies(x, z); f = sm(20, 25, z + 3 * noise(x, z, 20, 44)); bund = np.exp(-(d / .52) ** 2); h += f * (.34 * bund + (r - .5) * .22 - .14); dirt += f * .34 * np.exp(-((d - .25) / .5) ** 2) * sm(.1, .9, noise(x, z, 2.1, 45) + .4)
    g = sm(1.2, 2.4, x) * sm(23.5, 22.2, x) * sm(-25.5, -24.2, z) * sm(-8.2, -9.6, z); u_ = (x * .97 + z * .10) / .92; w_ = np.abs((u_ % 1) - .5) * 2; g = g * sm(-.55, .35, noise(x, z, 7.5, 94) + .5 * noise(x, z, 2.4, 93) + .25); h += g * (.085 * sm(.15, .85, 1 - w_) - .03 + .03 * noise(x, z, .7, 95)); dirt += g * .36 * np.exp(-((w_ - .52) / .16) ** 2) * sm(-.35, .75, noise(x, z, 1.7, 96))
    e = np.abs(z - ROADZ(x)); h += .16 * sm(3.2, 1.9, e) - .10 * sm(1.9, 1.2, e) - .07 * np.exp(-((e - .72) / .20) ** 2); dirt += .30 * np.exp(-((e - .72) / .16) ** 2) * sm(-.2, .8, noise(x, z, 5, 46))
    for H, over in ((HOUSE, .74), (SHED, .5)):      # 집 둘레. 처마 밑은 눈이 얕고, 낙숫물 자국이 났다
        c, s = math.cos(H[2]), math.sin(H[2]); lx = (x - H[0]) * c + (z - H[1]) * s; lz = -(x - H[0]) * s + (z - H[1]) * c; q = np.maximum(np.abs(lx) - H[3] / 2, np.abs(lz) - H[4] / 2); h = np.where(q < 3, mix(h, .02 * noise(x, z, 1.1, 47), sm(2.6, 0, q)), h); inn = sm(.12, -.18, q); h -= .10 * inn; dirt += .95 * sm(.05, -.35, q); h += .10 * np.exp(-((q - .62) / .34) ** 2) * (1 + .4 * noise(x, z, .9, 48)); h -= .05 * np.exp(-(q / .07) ** 2) * (.6 + .4 * noise(x, z, .22, 49))
    for P, w in SWEPT: dd, at = seg(x, z, P); k = sm(w * 1.5, w * .6, dd + .16 * noise(x, z, .8, 50) + .07 * noise(x, z, .25, 51)); h = mix(h, .015 * noise(x, z, .5, 52) - .015, k * .95); dirt = np.maximum(dirt, k * (.64 + .24 * noise(x, z, .9, 53))); h += (1 - k) * .10 * np.exp(-((dd - w * 1.75) / (w * .52)) ** 2) * (1 + .5 * noise(x, z, .7, 54))
    r_ = np.hypot(x, (z - 8) * .9); k = sm(60, 210, r_); D_ = dem(x, z); slope = np.clip(np.abs(D_ - dem(x + 14, z)) / 14 + np.abs(D_ - dem(x, z + 14)) / 14, 0, 1); h = h * mix(1, 1 - .75 * sm(.06, .25, slope), k) + k * (np.maximum(D_, 1.2) - LEVEL + sm(.05, .3, slope) * (1.1 * fbm(x, z, 26, 91, 4) + .5 * fbm(x, z, 7, 92, 3))); dirt = np.clip(dirt + k * sm(.12, .5, slope) * .22, 0, 1)
    return LEVEL + h, np.clip(dirt, 0, 1)
def axis(lo, a, b, hi, st, g=1.028):
    L = [a]; s = st
    while L[-1] > lo: s *= g; L.append(L[-1] - s)
    R = [b]; s = st
    while R[-1] < hi: s *= g; R.append(R[-1] + s)
    return np.r_[L[::-1], np.arange(a + st, b - st / 2, st), R]
def prints(X, Z, H, D, xs, zs, L, depth=.10):      # 발자국. [(x, z, 방향, 깊이)]
    for x, z, a, k in L:
        i0, i1 = np.searchsorted(xs, [x - .34, x + .34]); j0, j1 = np.searchsorted(zs, [z - .34, z + .34])
        if i1 - i0 < 3 or j1 - j0 < 3: continue
        c = (slice(j0, j1), slice(i0, i1)); u = (X[c] - x) * math.sin(a) + (Z[c] - z) * math.cos(a); v = (X[c] - x) * math.cos(a) - (Z[c] - z) * math.sin(a); e = np.sqrt((u / .150) ** 2 + (v / (.058 + .012 * sm(-.1, .1, u))) ** 2); H[c] -= depth * k * sm(1.12, .72, e); H[c] += .022 * k * np.exp(-((e - 1.32) / .16) ** 2) * (.6 + .4 * np.sign(u))
def walkway(P, step=.60, dens=1., k=1., seed=1, wide=.10):
    r = np.random.default_rng(seed); P = np.array(P, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; out = []; s = .2; n = 0
    while s < t[-1]: x = np.interp(s, t, P[:, 0]); z = np.interp(s, t, P[:, 1]); i = min(len(P) - 2, max(0, np.searchsorted(t, s) - 1)); a = math.atan2(P[i + 1, 0] - P[i, 0], P[i + 1, 1] - P[i, 1]); g = 1 if n % 2 else -1; out.append((x + math.cos(a) * g * wide + r.normal(0, .03), z - math.sin(a) * g * wide + r.normal(0, .03), a + g * .12 + r.normal(0, .08), k * r.uniform(.75, 1.1))); s += step / dens * r.uniform(.92, 1.08); n += 1
    return out
def ground(M, fine=.05, near=(-16, 17, -23, 18), far=(-1300, 1300, -150, 1700)):
    xs = axis(far[0], near[0], near[1], far[1], fine); zs = axis(far[2], near[2], near[3], far[3], fine); X, Z = np.meshgrid(xs, zs); H, D = relief(X, Z)
    if WIN:
        L = []; 
        for i, (P, w) in enumerate(TRACK[1:]): L += walkway(P, .62, 1, w, 10 + i); L += walkway(P[::-1], .60, 1, w * .7, 40 + i, .16) if i in (0, 2, 4, 5) else []
        for P, w in SWEPT: L += walkway([(p[0] + rng.normal(0, .15), p[1] + rng.normal(0, .15)) for p in P], .55, 1, .22, int(w * 100))
        r = np.random.default_rng(8)
        for _ in range(90): L.append((r.uniform(-7, 9), r.uniform(-8, 10), r.uniform(0, 6.28), r.uniform(.25, .6)))
        prints(X, Z, H, D, xs, zs, L)
        for cx, cz, n in ((-3, -12, 60), (9, 2, 40)):      # 까치와 개 발자국
            a = r.uniform(0, 6); x, z = cx, cz
            for q in range(n): a += r.normal(0, .25); x += math.sin(a) * .22; z += math.cos(a) * .22; prints(X, Z, H, D, xs, zs, [(x, z, a, .22)], .06)
    V = np.stack([X, H, Z], -1).reshape(-1, 3); o = mesh('ground', V, grid_faces(len(xs), len(zs)), M['ground'], attrs={'dirt': D}); print('땅', len(V), flush=True); return o, (xs, zs, H)
def hat(x, z): return relief(np.array([float(x)]), np.array([float(z)]))[0][0]
# ---------- 초가 ----------
def roof_f(L, D, top, hw, seed):      # (u, v) 집 좌표(m) → 높이. 우진각으로 둥글게 넘어가는 지붕
    def f(u, v):
        a = L / 2 - np.abs(u); b = D / 2 - np.abs(v); k = .55; d = -np.log(np.exp(-np.clip(a, -1, 9) / k) + np.exp(-np.clip(b, -1, 9) / k)) * k; m = D / 2 - .12; t = np.clip(d / m, 0, 1.05); y = top * (1 - (1 - np.clip(t, 0, 1)) ** 1.62) ** .92; y = y - .055 * np.cos(u / L * 2.6 + .5) * t + .045 * noise(u, v, 1.7, seed) * t; return hw + y - .20 * np.exp(-np.clip(d, 0, 9) / .16)
    return f
def house(M, spec, own=True, seed=3):
    x0, z0, ry, L, D = spec; W = place(spec); O = []; hw = 2.12 if own else 1.72; top = 1.72 if own else 1.18; f = roof_f(L, D, top, hw, seed); r = np.random.default_rng(seed); wl, wd = L - 1.55, D - 1.50; X, Zw = wl / 2, wd / 2; S = lambda n: f'{n}{seed}'
    def norm_(u, v): e = .05; gu = (f(u + e, v) - f(u - e, v)) / (2 * e); gv = (f(u, v + e) - f(u, v - e)) / (2 * e); k = 1 / np.sqrt(1 + gu ** 2 + gv ** 2); return np.stack([-gu * k, k, -gv * k], -1)
    # 이엉 바탕
    nu, nv = 120, 70; su = np.linspace(-1, 1, nu); sv = np.linspace(-1, 1, nv); U, V = np.meshgrid(np.sign(su) * (1 - (1 - np.abs(su)) ** 1.25) * L / 2, np.sign(sv) * (1 - (1 - np.abs(sv)) ** 1.25) * D / 2); rr = .55; cu = np.maximum(np.abs(U) - (L / 2 - rr), 0); cv = np.maximum(np.abs(V) - (D / 2 - rr), 0); q = np.hypot(cu, cv); k = np.where(q > rr, rr / np.maximum(q, 1e-6), 1); U = np.sign(U) * (np.minimum(np.abs(U), L / 2 - rr) + cu * k); V = np.sign(V) * (np.minimum(np.abs(V), D / 2 - rr) + cv * k); Y = f(U, V)
    O.append(mesh(S('roof'), W(np.stack([U, Y - .02, V], -1)).reshape(-1, 3), grid_faces(nu, nv)[:, ::-1], M['thatch'])); per = lambda n, off=0.: (lambda t: (np.sign(np.cos(t)) * np.minimum((L / 2 + off), np.abs(np.cos(t)) * 99), t))(np.linspace(0, 2 * math.pi, n, endpoint=False))
    def rim(n, off=0.):      # 처마 둘레를 고르게
        A, B, R = L / 2 + off, D / 2 + off, rr + off; ss = [2 * (A - R), math.pi / 2 * R, 2 * (B - R), math.pi / 2 * R] * 2; T = sum(ss); s = np.linspace(0, T, n, endpoint=False); P = np.zeros((n, 2)); N_ = np.zeros((n, 2)); c = np.r_[0, np.cumsum(ss)]
        for i in range(8):
            m = (s >= c[i]) & (s < c[i + 1]); t = s[m] - c[i]; g = i // 2; sx, sz = [(1, 1), (1, -1), (-1, -1), (-1, 1)][g % 4] if False else [(0, 1), (1, 0), (0, -1), (-1, 0)][g]
            if i % 2 == 0: ln = ss[i]; w_ = -ln / 2 + t; p = {0: np.stack([w_, np.full_like(w_, B)], -1), 1: np.stack([np.full_like(w_, A), -w_], -1), 2: np.stack([-w_, np.full_like(w_, -B)], -1), 3: np.stack([np.full_like(w_, -A), w_], -1)}[g]; P[m] = p; N_[m] = [sx, sz]
            else: a = t / R; ctr = {0: (A - R, B - R), 1: (A - R, -B + R), 2: (-A + R, -B + R), 3: (-A + R, B - R)}[g]; a0 = {0: 0, 1: math.pi / 2, 2: math.pi, 3: 1.5 * math.pi}[g]; N_[m] = np.stack([np.sin(a0 + a), np.cos(a0 + a)], -1); P[m] = np.array(ctr) + N_[m] * R
        return P, N_
    # 처마 밑면과 서까래
    P, N_ = rim(160, -.05); P2 = P - N_ * .85; O.append(mesh(S('soffit'), W(np.concatenate([np.stack([P[:, 0], f(P[:, 0], P[:, 1]) - .26, P[:, 1]], -1), np.stack([P2[:, 0], np.full(160, hw + .20), P2[:, 1]], -1)])), np.stack([np.arange(160), (np.arange(160) + 1) % 160, 160 + (np.arange(160) + 1) % 160, 160 + np.arange(160)], -1), M['thatch'])); T_ = []
    P, N_ = rim(int(2 * (L + D) / .40), -.10)
    for p, n in zip(P, N_): T_.append(tube(np.array([[p[0], hw - .20, p[1]], [p[0] - n[0] * 1.15, hw + .12, p[1] - n[1] * 1.15]]), .042 + r.uniform(-.006, .008), 7))
    v, F = join(T_); O.append(mesh(S('rafter'), W(v), F, M['wood']))
    # 짚. 처마 끝의 두툼한 단면, 비탈에 드러난 이엉, 눈이 녹은 자리
    hot = lambda u, v: np.exp(-(((u + L * .30) / 1.05) ** 2 + ((v + .15) / .95) ** 2)) if own else 0 * u
    def lay(n, u, v, ln, lift, age=.35, spread=.16, rad=.0030, down=.0):
        g = norm_(u, v); y = f(u, v); s = np.stack([-g[..., 0] * 0 - g[..., 0], np.zeros(n), -g[..., 2]], -1) * -1.; s = np.stack([g[..., 0], np.zeros(n), g[..., 2]], -1); m = np.linalg.norm(s, axis=1); a = np.where(np.abs(u) / L > np.abs(v) / D, 0, 0); s = np.where(m[:, None] > .02, s / (m[:, None] + 1e-6), np.stack([np.zeros(n), np.zeros(n), np.sign(v) + (v == 0)], -1)); t = s - g * (s * g).sum(1)[:, None]; t /= np.linalg.norm(t, axis=1)[:, None]; b = np.cross(g, t); w = r.normal(0, spread, n)[:, None]; d = t + b * w; d /= np.linalg.norm(d, axis=1)[:, None]; k_ = np.linspace(-.45, .55, 5)[None, :, None]; base = np.stack([u, y, v], -1); li = lift * r.uniform(.2, 1., n); P_ = base[:, None] + d[:, None] * k_ * ln[:, None, None] + g[:, None] * (.004 + li[:, None, None] * (.5 + k_)) + np.array([0, -1., 0]) * (down * ln)[:, None, None] * np.clip(k_ + .1, 0, 1) ** 2 if np.ndim(down) else base[:, None] + d[:, None] * k_ * ln[:, None, None] + g[:, None] * (.004 + li[:, None, None] * (.5 + k_)); return P_, np.clip(r.beta(2, 2, n), 0, 1), np.clip(r.normal(age, .22, n), 0, 1)
    N1 = 52000 if own else 16000; P, N_ = rim(N1, 0.); inn = r.uniform(.02, 1.05, N1) ** 1.25; u = P[:, 0] - N_[:, 0] * inn; v = P[:, 1] - N_[:, 1] * inn; A = lay(N1, u, v, r.uniform(.22, .52, N1), .016, .42); O.append(strands(S('eave'), W(A[0]), .0030, M['straw'], {'rnd': A[1], 'age': A[2]}))
    N2 = 46000 if own else 14000; P, N_ = rim(N2, 0.); dep = r.uniform(0, 1, N2); hh = f(P[:, 0], P[:, 1]); out = r.uniform(-.02, .055, N2) + .02 * noise(np.arange(N2) / N2 * 2 * (L + D), 0 * dep, .23, 60); base = np.stack([P[:, 0] + N_[:, 0] * (out - .10 * dep), hh + .02 - .30 * dep + .03 * noise(P[:, 0], P[:, 1], .35, 61), P[:, 1] + N_[:, 1] * (out - .10 * dep)], -1); dd = np.stack([N_[:, 0], np.full(N2, -.62) + r.normal(0, .14, N2), N_[:, 1]], -1) + r.normal(0, .10, (N2, 3)); dd /= np.linalg.norm(dd, axis=1)[:, None]; ln = r.uniform(.10, .24, N2); k_ = np.linspace(-1, .22, 3)[None, :, None]; O.append(strands(S('butt'), W(base[:, None] + dd[:, None] * k_ * ln[:, None, None]), r.uniform(.0024, .0036, N2), M['straw'], {'rnd': np.clip(r.beta(2.2, 2, N2) - .20 * dep, 0, 1), 'age': np.clip(r.normal(.25, .2, N2), 0, 1)}))
    N3 = 5200 if own else 1500; P, N_ = rim(N3, 0.); b = np.stack([P[:, 0], f(P[:, 0], P[:, 1]) - r.uniform(.12, .30, N3), P[:, 1]], -1); dd = np.stack([N_[:, 0] * r.uniform(.1, .7, N3), -r.uniform(.5, 1.2, N3), N_[:, 1] * r.uniform(.1, .7, N3)], -1) + r.normal(0, .22, (N3, 3)); t = np.linspace(0, 1, 4)[None, :, None]; ln = r.uniform(.06, .30, N3); O.append(strands(S('hang'), W(b[:, None] + dd[:, None] * t * ln[:, None, None] + np.array([0, -.05, 0]) * t ** 2), .0024, M['straw'], {'rnd': r.beta(2, 2, N3), 'age': r.uniform(0, .7, N3)}))
    if own or not WIN:
        N4 = 34000 if WIN else 150000; u = r.normal(-L * .30, 1.25, N4) if WIN else r.uniform(-L / 2, L / 2, N4); v = r.normal(-.15, 1.15, N4) if WIN else r.uniform(-D / 2, D / 2, N4); ok = (np.abs(u) < L / 2 - .2) & (np.abs(v) < D / 2 - .2); u, v = u[ok], v[ok]; A = lay(len(u), u, v, r.uniform(.25, .6, len(u)), .018, .55 if WIN else .12); O.append(strands(S('top'), W(A[0]), .0032, M['straw'], {'rnd': A[1], 'age': A[2]}))
    # 새끼줄 그물
    R_ = []; st = .62
    for s in (1, -1):
        for c in np.arange(-L, L, st):
            t = np.linspace(-D / 2 - .02, D / 2 + .02, 60); u = c + s * t * .92; ok = np.abs(u) < L / 2 + .01
            if ok.sum() < 8: continue
            t, u = t[ok], u[ok]; g = norm_(u, t); p = np.stack([u, f(u, t), t], -1) + g * .020; R_.append(p[np.linspace(0, len(p) - 1, 40).astype(int)])
    O.append(strands(S('rope'), W(np.array(R_)), .0095, M['straw'], {'rnd': r.uniform(.35, .8, len(R_)), 'age': r.uniform(.1, .5, len(R_))}))
    ys = []; t = np.linspace(-L * .33, L * .33, 50); ridge = np.stack([t, f(t, 0 * t) + .06, 0 * t], -1); O.append(mesh(S('ridge'), *(lambda q: (W(q[0]), q[1]))(tube(ridge, .15 + .012 * np.sin(t * 9), 12)), M['thatch'])); n = 9000 if own else 3000; tt = r.uniform(-L * .34, L * .34, n); a = r.uniform(-1.5, 1.5, n); c = np.stack([tt, f(tt, 0 * tt) + .06 + .155 * np.cos(a), .155 * np.sin(a)], -1); dd = np.stack([r.normal(0, .35, n), -np.abs(np.sin(a)) - .1, np.sign(a) * np.cos(a) * 1.], -1); O.append(strands(S('ridges'), W(c[:, None] + dd[:, None] * np.linspace(-.5, .5, 4)[None, :, None] * r.uniform(.12, .30, n)[:, None, None]), .003, M['straw'], {'rnd': r.beta(2, 2, n), 'age': r.uniform(.2, .8, n)}))
    # 지붕의 눈
    if WIN:
        nu, nv = 330, 190; U, V = np.meshgrid(np.linspace(-L / 2 - .04, L / 2 + .04, nu), np.linspace(-D / 2 - .04, D / 2 + .04, nv)); cu = np.maximum(np.abs(U) - (L / 2 - rr), 0); cv = np.maximum(np.abs(V) - (D / 2 - rr), 0); inside = np.where((cu > 0) & (cv > 0), rr - np.hypot(cu, cv), np.minimum(L / 2 - np.abs(U), D / 2 - np.abs(V))); lip = .20 + .15 * noise(U, V, 1.5, 70 + seed) + .07 * noise(U, V, .42, 71 + seed); e = inside - lip; t = .235 * (1 - np.exp(-np.clip(e, 0, 9) / .10)) ** .5 * (.88 + .16 * noise(U, V, 1.9, 72 + seed)) + .06 * sm(.3, 1.4, e); t = t * (1 - np.clip(1.25 * hot(U, V) + .30 * hot(U, V) * noise(U, V, .4, 73), 0, 1)) - .10 * sm(.12, .85, hot(U, V)); t = np.where(e > 0, t, -.10); t += .020 * noise(U, V, .33, 74) * (t > .05); g = norm_(np.clip(U, -L / 2 + .06, L / 2 - .06), np.clip(V, -D / 2 + .06, D / 2 - .06)); base = np.stack([U, f(np.clip(U, -L / 2, L / 2), np.clip(V, -D / 2, D / 2)), V], -1); g = g * .55 + np.array([0, .45, 0]); P_ = base + g * t[..., None]; F = grid_faces(nu, nv)[:, ::-1]; tt = t.reshape(-1); F = F[(tt[F].max(1) > -.03)]; O.append(mesh(S('cap'), W(P_).reshape(-1, 3), F, M['cap']))
        L_ = []; P, N_ = rim(260 if own else 90, .01)
        for p, n in zip(P, N_):
            if r.random() < .62 and own or r.random() < .3: h_ = r.gamma(2., .055) + .03; y = f(np.array([p[0]]), np.array([p[1]]))[0] - r.uniform(.18, .30); L_.append(tube(np.array([[p[0], y + .03, p[1]], [p[0], y - h_ * .5, p[1]], [p[0] + r.normal(0, .004), y - h_, p[1]]]), [.011, .008, .0015], 6))
        if L_: v, F = join(L_); O.append(mesh(S('ice'), W(v), F, M['ice']))
    # 벽
    def wall(a, b, y0, y1, th=.10, mat='mud'):      # 안쪽 면만 있는 벽판. 잔 굴곡
        n = max(2, int(math.hypot(b[0] - a[0], b[1] - a[1]) / .06)); m = max(2, int((y1 - y0) / .06)); s, y = np.meshgrid(np.linspace(0, 1, n), np.linspace(y0, y1, m)); u = a[0] + (b[0] - a[0]) * s; v = a[1] + (b[1] - a[1]) * s; q = math.hypot(b[0] - a[0], b[1] - a[1]); nx, nz = (b[1] - a[1]) / q, -(b[0] - a[0]) / q; d = .012 * noise(s * q, y, .5, 80 + seed) + .006 * noise(s * q, y, .12, 81); P_ = np.stack([u + nx * d, y, v + nz * d], -1); O.append(mesh(S('wall'), W(P_).reshape(-1, 3), grid_faces(n, m)[:, ::-1], M[mat], attrs={'low': sm(.75, .05, y)}))
    C = [(-X, Zw), (X, Zw), (X, -Zw), (-X, -Zw)]
    for a, b in zip(C, C[1:] + C[:1]): wall(b, a, -.05, hw + .25)
    WOOD = []; ST = []; post = lambda u, v, ra=.075: WOOD.append(tube(np.array([[u, .10, v], [u + r.normal(0, .008), 1.0, v + r.normal(0, .008)], [u, hw + .1, v]]), [ra * 1.08, ra, ra * .95], 9)); bar = lambda a, b, ra=.055: WOOD.append(tube(np.array([a, b]), ra, 8)); e = .045
    for side in (-1, 1):
        for u in np.linspace(-X, X, 5 if own else 3): post(u, side * (Zw + e)); ST.append(blob([u, .02, side * (Zw + e)], .17, .7, 12, int(r.integers(99))))
        bar([-X, .92, side * (Zw + e)], [X, .92, side * (Zw + e)], .045); bar([-X - .1, hw - .06, side * (Zw + e)], [X + .1, hw - .06, side * (Zw + e)], .07); bar([-X, .14, side * (Zw + e)], [X, .14, side * (Zw + e)], .06)
    for side in (-1, 1):
        for v in (0,) if own else (): post(side * (X + e), v)
        bar([side * (X + e), .92, -Zw], [side * (X + e), .92, Zw], .045); bar([side * (X + e), .14, -Zw], [side * (X + e), .14, Zw], .06); bar([side * (X + e), hw - .06, -Zw], [side * (X + e), hw - .06, Zw], .065)
    def plank(u0, u1, y0, y1, v, sd, n):      # 널문. 뒤쪽 벽이나 옆 벽에
        for i in range(n): a = u0 + (u1 - u0) * i / n; b = u0 + (u1 - u0) * (i + .96) / n; c = [(a + b) / 2, y0, v] if sd == 0 else [v, y0, (a + b) / 2]; s = [b - a, y1 - y0, .028] if sd == 0 else [.028, y1 - y0, b - a]; WOOD.append(box(c, s, 0, .003))
    def lattice(c, w, h, sd, nx, ny):      # 띠살창. 창호지와 살
        P_ = box([c[0], c[1], c[2]], [w, h, .012] if sd == 0 else [.012, h, w]); O.append(mesh(S('paper'), W(P_[0]), P_[1], M['paper'], False)); o = .014 * (np.sign(c[2]) if sd == 0 else np.sign(c[0])); fr = lambda a, b, q=.012: WOOD.append(box([(a[0] + b[0]) / 2, min(a[1], b[1]), (a[2] + b[2]) / 2], [max(abs(a[0] - b[0]), q), max(abs(a[1] - b[1]), q), max(abs(a[2] - b[2]), q)]))
        for i in range(nx + 1): t = -w / 2 + w * i / nx; q = .035 if i in (0, nx) else .012; fr([c[0] + t, c[1], c[2] + o] if sd == 0 else [c[0] + o, c[1], c[2] + t], [c[0] + t, c[1] + h, c[2] + o] if sd == 0 else [c[0] + o, c[1] + h, c[2] + t], q)
        for j in range(ny + 1): y = c[1] + h * j / ny; q = .035 if j in (0, ny) else .012; fr([c[0] - w / 2, y, c[2] + o] if sd == 0 else [c[0] + o, y, c[2] - w / 2], [c[0] + w / 2, y, c[2] + o] if sd == 0 else [c[0] + o, y, c[2] + w / 2], q)
    if own:
        plank(-X + .55, -X + 1.40, .16, 1.70, -Zw - .10, 0, 5); lattice([X - 1.05, 1.02, -Zw - .09], .62, .46, 0, 7, 4); lattice([X + .09, 1.00, .85], .56, .44, 1, 6, 4)      # 뒷문, 봉창
        for i, u in enumerate((-2.6, -.9, .9, 2.7)): lattice([u, .42, Zw + .09], .78, 1.36, 0, 9, 9)
        fl = box([0, .30, Zw + .52], [wl * .98, .07, .86], 0, .004); WOOD.append(fl); 
        for u in np.linspace(-X + .2, X - .2, 6): WOOD.append(tube(np.array([[u, 0, Zw + .86], [u, .32, Zw + .86]]), .05, 8))
        # 장작
        Lg = []; Ct = []
        for row in range(9):
            for i in range(int(4.1 / .125)):
                if row > 6 + 2 * math.sin(i * .5) + r.uniform(-.8, .8): continue
                u = -1.75 + i * .125 + (row % 2) * .06 + r.normal(0, .012); y = .09 + row * .108 + r.normal(0, .008); ra = r.uniform(.046, .066); v0 = -Zw - .10; ln = .46 + r.uniform(-.03, .05); Lg.append(tube(np.array([[u, y, v0], [u + r.normal(0, .01), y, v0 - ln]]), ra, 9, False)); a = np.arange(9) / 9 * 2 * math.pi; c = np.array([u, y, v0 - ln]); Ct.append((np.r_[np.stack([c[0] + ra * np.cos(a), c[1] + ra * np.sin(a), np.full(9, c[2])], -1), c[None]], np.stack([np.arange(9), (np.arange(9) + 1) % 9, np.full(9, 9), np.full(9, 9)], -1)))
        v, F = join(Lg); O.append(mesh(S('logs'), W(v), F, M['bark'])); v, F = join(Ct); O.append(mesh(S('cuts'), W(v), F, M['cut'], False))
        for u in (-1.95, 2.55): WOOD.append(tube(np.array([[u, 0, -Zw - .36], [u + .02, 1.25, -Zw - .32]]), .035, 7))
        # 처마 밑에 매단 시래기, 옥수수, 메주
        bar([X + .20, 1.78, -1.75], [X + .20, 1.80, -.15], .018); G_ = []; rn = []
        for i in range(8):
            v = -1.68 + i * .20
            if i in (2, 5): 
                for q in range(5): a = r.uniform(0, 6.28); c = lathe([(.001, 0), (.022, .02), (.026, .10), (.018, .17), (.004, .20)], 10); O.append(mesh(S('corn'), W(c[0] * [1, -1, 1] + [X + .20 + .035 * math.cos(a), 1.72, v + .035 * math.sin(a)]), c[1], M['corn']))
                continue
            for q in range(70): a = r.uniform(0, 6.28); l = r.uniform(.30, .62); t = np.linspace(0, 1, 5)[:, None]; G_.append(np.array([X + .20, 1.78, v]) + np.concatenate([.075 * math.cos(a) * np.sin(t * 2.2), -l * t, .075 * math.sin(a) * np.sin(t * 2.2)], 1) + r.normal(0, .006, (5, 3))); rn.append(r.random())
        O.append(strands(S('greens'), W(np.array(G_)), .0075, M['leafy'], {'rnd': rn}))
        # 지게, 싸리비, 키, 멍석
        J = lambda a, b, ra: WOOD.append(tube(np.array([a, b]), ra, 8)); zz = 1.62
        J([X + .62, .02, zz - .26], [X + .14, 1.36, zz - .13], .030); J([X + .62, .02, zz + .26], [X + .14, 1.36, zz + .13], .030)
        for k_ in (.30, .55, .80): J([X + .62 - .48 * k_, .02 + 1.34 * k_, zz - .26 + .13 * k_], [X + .62 - .48 * k_, .02 + 1.34 * k_, zz + .26 - .13 * k_], .020)
        J([X + .46, .46, zz - .20], [X + 1.02, .80, zz - .24], .024); J([X + .46, .46, zz + .20], [X + 1.02, .80, zz + .24], .024)
        J([X + .16, .02, .15], [X + .07, 1.02, .10], .016); b = []; n = 260; a = r.uniform(0, 6.28, n); q = r.uniform(.01, .15, n); t = np.linspace(0, 1, 4)[None, :, None]; b = np.array([X + .10, .55, .12]) + np.stack([np.cos(a) * q * .55 + .06, np.full(n, -.54), np.sin(a) * q], -1)[:, None] * t; O.append(strands(S('broom'), W(b), .0028, M['twig'], {'rnd': r.random(n)}))
        t = np.linspace(0, 7 * math.pi, 170); ra = .03 + .0042 * t; sp = np.stack([ra * np.cos(t), ra * np.sin(t)], -1); V_ = np.array([[X + .30 + .02 * k_ + p[0], .10 + p[1] + .0 * k_, -Zw + .35 + 1.55 * k_] for k_ in (0, .33, .66, 1.) for p in sp]); O.append(mesh(S('mat'), W(V_), grid_faces(170, 4), M['straw'], attrs={'rnd': np.tile(.25 + .45 * (np.sin(t * 60) * .5 + .5), 4), 'age': np.full(680, .45)}))
    for i in range(int(2 * (wl + wd) / .42)):      # 기단의 돌
        s = i * .42; p = (-X + s, Zw + .22) if s < wl else (X + .22, Zw - (s - wl)) if s < wl + wd else (X - (s - wl - wd), -Zw - .22) if s < 2 * wl + wd else (-X - .22, -Zw + (s - 2 * wl - wd)); ST.append(blob([p[0] + r.normal(0, .03), -.03, p[1] + r.normal(0, .03)], r.uniform(.15, .24), .62, 12, int(r.integers(999))))
    v, F = join(WOOD); O.append(mesh(S('wood'), W(v), F, M['wood'])); v, F = join(ST); O.append(mesh(S('stone'), W(v), F, M['stone'])); return O
def flue(M, at=(-8.3, -.8), h=2.35):
    r = np.random.default_rng(5); y = LEVEL; O = []; S = []
    for j in range(13):
        k = j / 12; ra = .42 - .12 * k
        for i in range(9): a = i / 9 * 6.28 + j * .35; S.append(blob([at[0] + math.cos(a) * ra, y + .06 + j * .165, at[1] + math.sin(a) * ra], .155 - .03 * k, .72, 10, int(r.integers(999)), .22))
    v, F = join(S); O.append(mesh('fluestone', v, F, M['stone'])); P = [(.40, -.1), (.40, .5), (.34, 1.4), (.29, h - .05), (.27, h), (.17, h - .02), (.15, h - .7)]; v, F = lathe(P, 24, .03); O.append(mesh('fluemud', v + [at[0], y, at[1]], F[:, ::-1], M['mud'], attrs={'low': np.zeros(len(v))}))
    if WIN: v, F = lathe([(.18, h + .01), (.22, h + .06), (.275, h + .05), (.285, h - .01)], 24, .06); O.append(mesh('fluesnow', v + [at[0], y, at[1]], F[:, ::-1], M['cap']))
    return O
# ---------- 살림 ----------
def jars(M, at=(7.3, -4.9), turn=.35):
    r = np.random.default_rng(21); O = []; c, s = math.cos(turn), math.sin(turn); W = lambda u, v: (at[0] + u * c - v * s, at[1] + u * s + v * c); ST = []; y = LEVEL
    for i in range(44): a = i / 44; p = a * 9.4; u, v = (-1.7 + p, -1.0) if p < 3.4 else (1.7, -1.0 + p - 3.4) if p < 4.7 + .0 else (1.7 - (p - 4.7), 1.0) if p < 8.1 else (-1.7, 1.0 - (p - 8.1)); X, Z = W(u, v); ST.append(blob([X, y + .05, Z], r.uniform(.17, .26), .75, 12, int(r.integers(999)), .24))
    v, F = join(ST); O.append(mesh('deck', v, F, M['stone'])); b = box([at[0], y - .1, at[1]], [3.3, .28, 1.95], turn); O.append(mesh('deckfill', b[0], b[1], M['cap' if WIN else 'stone'], False)); J = []; C = []; y0 = y + .18
    for row, (v_, n, sc) in enumerate(((.55, 4, 1.12), (-.05, 5, .86), (-.62, 6, .60))):
        for i in range(n):
            u = (i - (n - 1) / 2) * (3.0 / n) + r.normal(0, .05); X, Z = W(u, v_ + r.normal(0, .05)); R = .33 * sc * r.uniform(.86, 1.12); H = .86 * sc * r.uniform(.88, 1.12); P = [(.02, 0), (.56, 0), (.70, .08), (.90, .30), (1., .52), (.95, .72), (.78, .88), (.66, .93), (.70, .95), (.72, .985), (.60, .99)]; v, F = lathe([(a * R, b_ * H) for a, b_ in P], 30, .008); J.append((v + [X, y0, Z], F[:, ::-1])); lid = [(.02, 1.10), (.16, 1.10), (.20, 1.085), (.72, 1.03), (.80, 1.0), (.80, .97), (.70, .965)]; v, F = lathe([(a * R, b_ * H) for a, b_ in lid], 30, .008); J.append((v + [X, y0, Z], F))
            if WIN: h = r.uniform(.10, .17); S = [(.01, 1.06 * H + h * 1.0), (.30 * R, 1.06 * H + h * .97), (.55 * R, 1.045 * H + h * .84), (.74 * R, 1.02 * H + h * .58), (.835 * R, 1.0 * H + h * .24), (.83 * R, .985 * H), (.6 * R, .985 * H)]; v, F = lathe(S, 30, .02); v = v + noise(v[:, 0] * 5 + i, v[:, 2] * 5 + row, 1., 90)[:, None] * [.006, .012, .006]; C.append((v + [X, y0, Z], F))
    v, F = join(J); O.append(mesh('jars', v, F, M['jar'])); 
    if C: v, F = join(C); O.append(mesh('jarsnow', v, F, M['cap']))
    return O
def fence(M, P, h=1.42, seed=31, dens=105):      # 싸리울. 잔가지 묶음을 띠로 엮었다
    r = np.random.default_rng(seed); P = np.array(P, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; T = t[-1]; O = []; at = lambda s: np.stack([np.interp(s, t, P[:, 0]), np.interp(s, t, P[:, 1])], -1); n = int(T * dens); s = r.uniform(0, T, n); q = at(s); d = at(np.minimum(s + .05, T)) - at(np.maximum(s - .05, 0)); d /= np.linalg.norm(d, axis=1)[:, None]; nm = np.stack([-d[:, 1], d[:, 0]], -1); off = r.normal(0, .035, n); y0 = relief(q[:, 0], q[:, 1])[0]; H = h * (1 + .07 * noise(s, 0 * s, 1.7, seed)) * r.uniform(.80, 1.08, n); lean = r.normal(0, .075, n) + .05 * noise(s, 0 * s, 2.3, seed + 1); k = np.linspace(0, 1, 5); base = np.stack([q[:, 0] + nm[:, 0] * off, y0 - .06, q[:, 1] + nm[:, 1] * off], -1); sw = r.normal(0, .03, (n, 5, 2)).cumsum(1)
    Pn = base[:, None] + np.stack([d[:, :1] * lean[:, None] * H[:, None] * k + nm[:, :1] * sw[..., 0] * k, H[:, None] * k, d[:, 1:] * lean[:, None] * H[:, None] * k + nm[:, 1:] * sw[..., 0] * k], -1); O.append(strands(f'fence{seed}', Pn, (r.uniform(.0045, .0105, n)[:, None] * np.linspace(1.1, .45, 5)[None]), M['twig'], {'rnd': r.random(n)})); m = n * 3; i = r.integers(0, n, m); kk = r.uniform(.45, 1., m); bp = base[i] + np.stack([d[i, 0] * lean[i] * H[i] * kk, H[i] * kk, d[i, 1] * lean[i] * H[i] * kk], -1); a = r.uniform(-.6, .6, m); l = r.uniform(.10, .30, m); dv = np.stack([d[i, 0] * np.sin(a) + nm[i, 0] * r.normal(0, .2, m), np.cos(a), d[i, 1] * np.sin(a) + nm[i, 1] * r.normal(0, .2, m)], -1); O.append(strands(f'fencet{seed}', bp[:, None] + dv[:, None] * l[:, None, None] * np.linspace(0, 1, 3)[None, :, None], .0028, M['twig'], {'rnd': r.random(m)}))
    W_ = []; sn = []
    for hh in (.34, .82, 1.16):
        for side in (-.05, .05): ss = np.linspace(0, T, max(3, int(T / .25))); qq = at(ss); yy = relief(qq[:, 0], qq[:, 1])[0]; dd = np.gradient(qq, axis=0); dd /= np.linalg.norm(dd, axis=1)[:, None]; W_.append(tube(np.stack([qq[:, 0] - dd[:, 1] * side, yy + hh * h / 1.42 + .02 * noise(ss, 0 * ss, 1.1, 33), qq[:, 1] + dd[:, 0] * side], -1), .016, 6))
    for ss in np.arange(0, T + .1, 1.9): qq = at(min(ss, T)); yy = hat(*qq); W_.append(tube(np.array([[qq[0], yy - .1, qq[1]], [qq[0] + r.normal(0, .03), yy + h * 1.08, qq[1] + r.normal(0, .03)]]), .042, 8))
    v, F = join(W_); O.append(mesh(f'rail{seed}', v, F, M['wood']))
    if WIN:
        for ss in np.arange(.05, T, .075):
            if noise(np.array([ss]), np.array([0.]), .8, 35)[0] > -.9: qq = at(ss); yy = hat(*qq); hh = h * (.86 + .05 * noise(np.array([ss]), np.array([0.]), 1.7, seed)[0]); sn.append(blob([qq[0] + r.normal(0, .02), yy + hh + r.uniform(-.05, .05), qq[1] + r.normal(0, .02)], r.uniform(.035, .085), r.uniform(.5, .9), 8, int(r.integers(999)), .2))
        v, F = join(sn); O.append(mesh(f'fsnow{seed}', v, F, M['cap']))
    return O
def stack(M, at, R=1.5, H=2.8, seed=41):      # 볏가리
    r = np.random.default_rng(seed); O = []; y = hat(*at); prof = lambda k: R * np.interp(k, [0, .12, .35, .55, .72, .88, 1], [.94, 1.0, 1.02, .90, .66, .32, .03]); K = np.linspace(0, 1, 24); v, F = lathe([(prof(k) - .06, k * H) for k in K], 40, .02); O.append(mesh(f'st{seed}', v + [at[0], y - .05, at[1]], F[:, ::-1], M['thatch'])); n = 42000; k = r.beta(1.1, 1.25, n); a = r.uniform(0, 6.283, n); ra = prof(k) + r.uniform(-.03, .02, n); tier = (k * H / .42) % 1.; ra = ra + .045 * (1 - tier); c = np.stack([np.cos(a) * ra, k * H, np.sin(a) * ra], -1); dv = np.stack([np.cos(a) * .55 + r.normal(0, .12, n), -np.ones(n) * .9, np.sin(a) * .55 + r.normal(0, .12, n)], -1); dv /= np.linalg.norm(dv, axis=1)[:, None]; l = r.uniform(.16, .42, n); O.append(strands(f'sts{seed}', c[:, None] + dv[:, None] * np.linspace(-.6, .4, 4)[None, :, None] * l[:, None, None] + [at[0], y - .03, at[1]], .0034, M['straw'], {'rnd': r.beta(2, 2, n), 'age': np.clip(r.normal(.35, .2, n), 0, 1)}))
    if WIN: K = np.linspace(.50, 1.02, 16); v, F = lathe([(max(.01, prof(min(1, k)) + .03 + .13 * min(1, (k - .5) / .12)), k * H + .10 * min(1, (k - .5) / .2) + (.10 if k > 1 else 0)) for k in K], 60, .05); v = v + noise(np.arctan2(v[:, 2], v[:, 0]) * 2, v[:, 1], .5, seed)[:, None] * np.array([0, .06, 0]) * (v[:, 1:2] < H * .60); O.append(mesh(f'stsn{seed}', v + [at[0], y - .03, at[1]], F[:, ::-1], M['cap']))
    return O
def branchy(at, H=6., seed=9, trunk=.17, up=.55, levels=6, zig=.35, kids=(2, 4), spread=(.45, .95)):      # 가지 뻗기. 마디 목록 [(점들, 굵기들, 단계)]
    r = np.random.default_rng(seed); L = []; y = hat(*at)
    def grow(p, d, l, ra, lv):
        n = 5; P = [p]; q = p.copy(); e = d.copy(); R = [ra]
        for i in range(n): e = e + r.normal(0, zig * .35, 3) + np.array([0, up * .06 * (1 if lv else 2), 0]); e /= np.linalg.norm(e); q = q + e * l / n; P.append(q.copy()); R.append(ra * (1 - .34 * (i + 1) / n))
        L.append((np.array(P), np.array(R), lv))
        if lv >= levels or ra < .0024: return
        for _ in range(r.integers(*kids) + (1 if lv == 0 else 0)):
            k = r.uniform(.45, 1.) if lv else r.uniform(.55, 1.); i = min(n, int(k * n) + 1); b = P[i]; a = r.uniform(*spread); ax = np.cross(e, r.normal(0, 1, 3)); ax /= np.linalg.norm(ax) + 1e-9; dn = e * math.cos(a) + np.cross(ax, e) * math.sin(a) + ax * ax.dot(e) * (1 - math.cos(a)); dn = dn + np.array([0, up * .22, 0]); dn /= np.linalg.norm(dn); grow(b, dn, l * r.uniform(.60, .86), R[i] * r.uniform(.52, .74), lv + 1)
        grow(P[-1], e, l * .80, R[-1] * .92, lv + 1)
    grow(np.array([at[0], y - .1, at[1]]), np.array([.05, 1., .03]), H * .30, trunk, 0); return L
def tree(M, at, seed=9, H=6., gam=18, name='tree', **k):
    r = np.random.default_rng(seed + 1); L = branchy(at, H, seed, **k); O = []; big = [tube(P, R, 9, False) for P, R, lv in L if lv < 3]; v, F = join(big); O.append(mesh(name, v, F, M['bark'])); sm_ = [(P, R) for P, R, lv in L if lv >= 3]; O.append(strands(name + 'tw', np.array([p for p, _ in sm_]), np.array([q for _, q in sm_]), M['twig'], {'rnd': r.uniform(.02, .30, len(sm_))}))
    if WIN:      # 가지 위에 얹힌 눈
        S = []; Rr = []
        for P, R, lv in L:
            d = P[-1] - P[0]; flat_ = math.hypot(d[0], d[2]) / (np.linalg.norm(d) + 1e-9)
            if flat_ < .35 or R[0] < .011 or r.random() < .30: continue
            q = np.clip(R * .60, .004, .045) * r.uniform(.6, 1.15); S.append(P + np.array([0, 1, 0]) * (R * .78 + q * .55)[:, None]); Rr.append(q)
        O.append(strands(name + 'sn', np.array(S), np.array(Rr), M['cap']))
    tips = [P[-1] for P, R, lv in L if lv >= 4 and P[-1][1] > hat(*at) + H * .42]; r.shuffle(tips); G_ = []; C = []
    for p in tips[:gam]: v, F = lathe([(.001, -.050), (.036, -.042), (.052, -.006), (.046, .025), (.020, .042), (.003, .039)], 14); G_.append((v + p + [0, -.062, 0], F[:, ::-1])); WIN and C.append((lathe([(.042, .028), (.036, .046), (.017, .057), (.001, .058)], 12)[0] + p + [0, -.062, 0], lathe([(.042, .028), (.036, .046), (.017, .057), (.001, .058)], 12)[1]))
    if G_: v, F = join(G_); O.append(mesh(name + 'gam', v, F, M['gam']))
    if C: v, F = join(C); O.append(mesh(name + 'gsn', v, F, M['cap']))
    return O
def gate(M):      # 사립문 기둥과, 열어 젖힌 문짝
    O = []; r = np.random.default_rng(3); W_ = []
    for x in GATE[:2]: y = hat(x, GATE[2]); W_.append(tube(np.array([[x, y - .1, GATE[2]], [x + .02, y + .9, GATE[2]], [x, y + 1.78, GATE[2] + .02]]), [.075, .068, .060], 9))
    v, F = join(W_); O.append(mesh('gate', v, F, M['wood'])); O += fence(M, [(GATE[1], GATE[2] - .1), (GATE[1] + .55, GATE[2] - 1.75)], 1.24, 37, 80)
    if WIN: v, F = join([blob([x, hat(x, GATE[2]) + 1.80, GATE[2] + .02], .085, .8, 10, 5) for x in GATE[:2]]); O.append(mesh('gatesn', v, F, M['cap']))
    return O
FENCES = [([(4.4, 10.9), (.6, 11.2), (-1.9, 11.7)], 31), ([(-9.8, 7.4), (-12.2, 2.0), (-11.4, -5.2)], 32), ([(7.8, 10.8), (12.0, 10.1), (12.8, 2.2), (10.9, -6.0)], 33)]
def stubble(M, x0=-70, x1=70, z0=21, z1=118, n=26000):      # 벼 그루터기. 줄지어 눈 위로 삐죽
    r = np.random.default_rng(51); gx, gz = np.meshgrid(np.arange(x0, x1, .30), np.arange(z0, z1, .27)); x = (gx + r.normal(0, .035, gx.shape)).ravel(); z = (gz + r.normal(0, .035, gz.shape)).ravel(); d, q = paddies(x, z); show = noise(x, z, 9, 52) + 1.6 * (q - .5) - .15; ok = (d > .9) & (show > .1) & (z > 21 + 3 * noise(x, z, 20, 44)) & (r.random(len(x)) < sm(170, 30, np.hypot(x, z + 30))); x, z = x[ok], z[ok]; y = relief(x, z)[0]; k = 11; n = len(x); a = r.uniform(0, 6.283, (n, k)); l = r.uniform(.035, .11, (n, k)); b = np.stack([x[:, None] + np.cos(a) * r.uniform(0, .035, (n, k)), np.repeat(y[:, None] - .02, k, 1), z[:, None] + np.sin(a) * r.uniform(0, .035, (n, k))], -1).reshape(-1, 3); dv = np.stack([np.cos(a) * .35, np.ones((n, k)), np.sin(a) * .35], -1).reshape(-1, 3) * (l.reshape(-1, 1) + .02); print('그루터기', n, flush=True); return [strands('stub', b[:, None] + dv[:, None] * np.linspace(0, 1, 2)[None, :, None], .0032, M['straw'], {'rnd': r.beta(2, 2, n * k), 'age': np.clip(r.normal(.45, .2, n * k), 0, 1)})]
def grass(M, n=5200):      # 두렁과 울 밑의 마른 풀
    r = np.random.default_rng(61); P = []; rn = []
    X = r.uniform(-60, 60, 60000); Z = r.uniform(-30, 110, 60000); d, q = paddies(X, Z); e = np.abs(Z - ROADZ(X)); w = np.where(Z > 22, np.exp(-(d / .55) ** 2), 0) + .8 * np.exp(-((e - 2.4) / .5) ** 2) + .05 * (Z < 0); ok = r.random(60000) < w * sm(-.1, .9, noise(X, Z, 3.1, 62)) * .5; X, Z = X[ok][:n], Z[ok][:n]; Y = relief(X, Z)[0]; k = 16; m = len(X); a = r.uniform(0, 6.283, (m, k)); l = r.uniform(.12, .42, (m, k)); b = np.stack([X[:, None] + r.normal(0, .06, (m, k)), np.repeat(Y[:, None] - .02, k, 1), Z[:, None] + r.normal(0, .06, (m, k))], -1); t = np.linspace(0, 1, 4)[None, None, :, None]; C = b[:, :, None] + np.stack([np.cos(a) * .45, np.ones((m, k)), np.sin(a) * .45], -1)[:, :, None] * l[..., None, None] * t + np.stack([np.cos(a) * .3, -np.ones((m, k)) * .35, np.sin(a) * .3], -1)[:, :, None] * l[..., None, None] * t ** 2; return [strands('grass', C.reshape(-1, 4, 3), .0020, M['straw'], {'rnd': r.uniform(.2, .95, m * k), 'age': r.uniform(.1, .7, m * k)})]
def garden(M):      # 텃밭에 남은 옥수숫대와 배추 그루
    r = np.random.default_rng(71); P = []; Lf = []; rn = []; O = []
    for row in range(3):
        for i in range(17):
            if r.random() < .22: continue
            x = 9.2 + row * 1.86 + r.normal(0, .06); z = -23.4 + i * .82 + r.normal(0, .07); y = hat(x, z); H = r.uniform(.9, 1.9) * (1 if r.random() < .8 else .35); a = r.uniform(0, 6.28); l = r.uniform(.02, .30); t = np.linspace(0, 1, 6)[:, None]; S = np.array([x, y - .04, z]) + np.array([math.cos(a) * l * H, H, math.sin(a) * l * H]) * t + r.normal(0, .012, (6, 3)) * t; P.append(tube(S, np.linspace(.017, .008, 6), 6))
            for _ in range(r.integers(3, 7)): k = r.uniform(.2, .95); b = r.uniform(0, 6.28); L = r.uniform(.25, .55); q = S[0] + (S[-1] - S[0]) * k; u = np.linspace(0, 1, 7)[:, None]; c = q + np.array([math.cos(b), .5, math.sin(b)]) * L * u + np.array([0, -1.15, 0]) * L * u ** 1.8; w = np.array([-math.sin(b), 0, math.cos(b)]) * .024 * np.sin(np.clip(u * 3.0 + .15, 0, 3.14)); Lf.append((np.concatenate([c - w, c + w]), np.stack([np.arange(6), np.arange(1, 7), np.arange(8, 14), np.arange(7, 13)], -1)))
    m = Mat('husk', (.38, .29, .17), .8, .15); m.color(m.ramp(m.noise(3, 4, .6), [(.3, (.215, .155, .085)), (.7, (.46, .37, .23))])); M['husk'] = m; v, F = join(P); O.append(mesh('stalk', v, F, m)); v, F = join(Lf); O.append(mesh('husk', v, F, m))
    return O
# ---------- 빛 ----------
def light(kind='morn'):
    if kind == 'morn': sun((.62, -.78), 11.5, 9.2, 1.1, (1., .775, .535)); sky([(-1, (.20, .22, .26)), (-.02, (.46, .47, .48)), (.0, (.62, .60, .56)), (.10, (.47, .53, .60)), (.35, (.225, .315, .460)), (1., (.095, .165, .310))], .92, ((.62, .2, -.78), (1., .72, .42), .8, 14.))
    if kind == 'noon': sun((-.60, .72), 15, 5.2, 1.2, (1., .86, .69)); sky([(-1, (.2, .22, .26)), (0, (.60, .62, .64)), (.12, (.42, .51, .62)), (.4, (.215, .315, .480)), (1., (.10, .18, .335))], 1.05)
def build(own=True, near=True, fine=.05):
    M = materials(); O = {}; t = time.time(); O['ground'], hm = ground(M, fine); O['ground'] = [O['ground']]; O['house'] = house(M, HOUSE, True, 3) + flue(M); O['shed'] = house(M, SHED, False, 4); print('집', round(time.time() - t), flush=True); O['jars'] = jars(M); O['fence'] = sum((fence(M, P, 1.42, s) for P, s in FENCES), []) + gate(M); O['stack'] = stack(M, (-14.6, 5.2), 1.55, 2.9, 41) + stack(M, (-17.8, 3.4), 1.35, 2.5, 42); O['tree'] = tree(M, TREE, 12, 7.6, 46, trunk=.20, zig=.42, spread=(.5, 1.05), levels=7); O['field'] = stubble(M) + grass(M) + garden(M); print('지음', round(time.time() - t), 's', flush=True); return M, O
END = dict(p=(6, 9 + LEVEL * 0, -34.4), yaw=-.045, pitch=-.105, fov=29.)
if __name__ == '__main__':
    a = sys.argv[1:]; q = a[0] if a else 'low'; W_, H_, S_ = {'low': (1100, 510, 24), 'mid': (1688, 780, 64), 'crop': (1100, 700, 48)}[q]; fresh(S_, W_, H_); M, O = build(fine=.07 if q == 'low' else .05); light('morn')
    if q == 'crop': camera((5.4, 8.2, -20.), -.22, -.20, 26, W_ / H_)
    else: camera(END['p'], END['yaw'], END['pitch'], END['fov'], W_ / H_)
    S = bpy.context.scene; S.render.image_settings.file_format = 'PNG'; S.view_settings.view_transform = 'AgX'; S.view_settings.exposure = .35; shoot(f'/home/claude/work/out/yard_{q}.png')
