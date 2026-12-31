"""T-6 연습기. 은빛 외판, 온실처럼 긴 덮개. python3 t6.py  (bpy 가 있는 파이썬으로)"""
import numpy as np, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from PIL import Image, ImageDraw, ImageFont
C = Craft(); R = dict(fR=(0, 0, 2048, 330), fL=(0, 334, 2048, 664), TR=(0, 670, 440, 2040), TL=(444, 670, 884, 2040), BB=(888, 670, 1328, 2040), hT=(1332, 670, 1640, 1080), hB=(1332, 1084, 1640, 1494), vR=(1332, 1498, 1800, 1766), vL=(1332, 1770, 1800, 2040), cowl=(1644, 670, 1930, 1494), lip=(1804, 1500, 1930, 1760), eng=(1804, 1766, 1930, 2040)); SW = {}
def sw(n): i = len(SW); SW.setdefault(n, (1936 + (i % 2) * 56, 672 + (i // 2) * 56, 1936 + (i % 2) * 56 + 50, 672 + (i // 2) * 56 + 50)); return SW[n]
K = np.array([[1.14, .615, .605, -.625, 0, 2.0, 2.0], [.90, .590, .590, -.660, -.02, 2.1, 2.2], [.45, .545, .575, -.700, -.04, 2.3, 2.5], [0, .520, .560, -.715, -.06, 2.6, 2.8], [-.8, .510, .545, -.700, -.07, 2.7, 2.9], [-1.7, .495, .530, -.610, -.05, 2.6, 2.9], [-2.6, .435, .520, -.480, 0, 2.4, 2.8], [-3.3, .360, .505, -.375, .04, 2.2, 2.6], [-4.2, .250, .455, -.225, .08, 2.1, 2.4], [-5.0, .140, .405, -.085, .13, 2.1, 2.3], [-5.6, .055, .350, .030, .18, 2.0, 2.1], [-5.80, .025, .310, .090, .20, 2.0, 2.0]])[::-1]
prof = lambda x: [np.interp(x, K[:, 0], K[:, j]) for j in range(1, 7)]
X = np.r_[np.linspace(1.14, -5.80, 50)]; body(C, 'main', X, prof, 25, R['fR'], R['fL'], 'fus')
# 엔진 덮개: 앞 테두리가 둥글고, 안에 실린더 아홉
spin_(C, 'main', [(1.98, .455), (2.045, .478), (2.085, .520), (2.090, .565), (2.060, .612), (1.98, .652), (1.82, .672), (1.60, .676), (1.40, .672), (1.18, .655)], 48, R['cowl'], 'cowl'); spin_(C, 'main', [(1.98, .455), (1.90, .470), (1.60, .52), (1.18, .60)], 40, sw('dark'), 'dark', sgn=-1); spin_(C, 'main', [(1.18, .655), (1.175, .60)], 40, sw('dark'), 'dark'); spin_(C, 'main', [(1.42, .60), (1.42, .02)], 30, sw('dark'), 'dark')
spin_(C, 'main', [(1.55, .27), (1.78, .265), (1.95, .235), (2.08, .17), (2.16, .10), (2.18, .02)], 26, R['eng'], 'eng')
for i in range(9):
    a = i * 2 * np.pi / 9 + np.pi / 2; u = np.array([0, np.sin(a), np.cos(a)]); w = np.array([0, np.cos(a), -np.sin(a)]); c = np.array([1.74, 0, 0]); rod(C, 'main', c + u * .22, c + u * .53, .090, .096, 12, sw('fin'), 'fin'); rod(C, 'main', c + u * .53, c + u * .585, .085, .06, 12, sw('fin'), 'fin')
    for q in (-1, 1): rod(C, 'main', c + u * .20 + [.20, 0, 0] + w * .035 * q, c + u * .55 + [.08, 0, 0] + w * .045 * q, .013, .013, 6, sw('steel'), 'steel', cap_=False)
rod(C, 'main', (1.30, -.36, .60), (.62, -.47, .60), .075, .085, 14, sw('rust'), 'rust', cap_=False); rod(C, 'main', (.63, -.468, .60), (.60, -.472, .60), .078, .02, 14, sw('dark'), 'dark')
spin_(C, 'main', [(1.62, .11), (1.60, .135), (1.30, .13), (.95, .06)], 14, sw('alu'), 'alu', axis=(-.70, 0)); spin_(C, 'main', [(1.61, .112), (1.45, .09)], 14, sw('dark'), 'dark', axis=(-.70, 0), sgn=-1)
# 날개: 가운데 토막은 평평하고, 바깥은 5.2도 올라가며 앞전만 뒤로 젖혀졌다
half = 6.40; D = np.tan(np.radians(5.2)); zs = np.r_[.30, .70, 1.10, 1.42, np.linspace(1.9, 5.75, 12), 5.95, 6.12, 6.26, 6.35, 6.40]
le = np.where(zs <= 1.42, .66, .66 - (zs - 1.42) * .262); te = np.where(zs <= 1.42, -1.60, -1.60 + (zs - 1.42) * .004); e = np.clip((zs - 5.75) / .65, 0, 1); q = 1 - np.sqrt(np.maximum(1 - e ** 2.6, 0)); le = le - q * .40; te = te + q * .30; yy = -.500 + np.maximum(zs - 1.42, 0) * D; th = np.interp(zs, [0, 1.42, 6.4], [.150, .150, .095]); box = (.70, -1.64, .28, half + .02)
for s in (1, -1):
    sec = lambda Z: [((np.interp(z, zs, le), np.interp(z, zs, yy), s * z), np.interp(z, zs, le) - np.interp(z, zs, te), np.interp(z, zs, th)) for z in Z]; a0, a1 = 3.55, 5.72; Z0 = np.r_[zs[zs < a0 - .01], a0]; Z1 = np.r_[a0, zs[(zs > a0 + .01) & (zs < a1 - .01)], a1]; Z2 = np.r_[a1, zs[zs > a1 + .01]]; rT, rB = R['TR' if s > 0 else 'TL'], R['BB']; nm_ = 'wR' if s > 0 else 'wL'
    foil(C, 'main', sec(Z0), 0, 1, rT, rB, nm_, box=box, n=17); M = foil(C, 'main', sec(Z1), 0, .775, rT, rB, nm_, box=box, n=17); foil(C, 'main', sec(Z2), 0, 1, rT, rB, nm_, box=box, n=17); nd = 'ailR' if s > 0 else 'ailL'; Q = foil(C, nd, sec(Z1), .785, 1, rT, rB, nm_, box=box, nose=.05, n=11)
    for i, nz in ((0, -s), (-1, s)): cap(C, nd, Q[0], Q[1], i, sw('alu'), 'alu', (0, 0, nz))
    G = np.stack([M[0][:, -1], M[1][:, -1]], 1); sheet(C, 'main', G, np.zeros(G.shape[:2] + (2,)) + .5, sw('alu'), 'alu', np.broadcast_to(np.array([-1., 0, 0]), G.shape).copy())
    # 접은 바퀴의 아랫부분
    h = np.array([.18, -.655, s * .72]); a_ = np.linspace(0, 2 * np.pi, 27); w_ = np.array([(-.012, .02), (-.050, .20), (-.075, .27), (-.045, .345), (.03, .355)]); G = np.stack([h[0] + w_[:, 1:] * np.cos(a_), h[1] + np.repeat(w_[:, :1], 27, 1), h[2] + w_[:, 1:] * np.sin(a_)], -1); sheet(C, 'main', G, np.zeros(G.shape[:2] + (2,)) + .5, sw('tire'), 'tire', out=lambda g: np.broadcast_to(np.array([0, -1., 0]), g.shape))
# 꼬리
hz = np.r_[np.linspace(.0, 1.50, 7), 1.70, 1.84, 1.93, 1.975, 1.985]; q = np.clip((hz - 1.5) / .485, 0, 1); r_ = 1 - np.sqrt(np.maximum(1 - q ** 2.4, 0)); hl = -4.66 - .155 * hz - .34 * r_; ht = -5.80 + .02 * hz + .30 * r_; box = (-4.62, -5.84, 0, 2.0)
for s in (1, -1): sec = [((a, .325, s * z), max(a - b, .06), .085) for a, b, z in zip(hl, ht, hz)]; foil(C, 'main', sec, 0, .54, R['hT'], R['hB'], 'hor', box=box, sym=True, n=11); foil(C, 'elev', sec, .553, 1, R['hT'], R['hB'], 'hor', box=box, sym=True, nose=.08, n=9)
hinge = -5.52; vy = np.r_[.30, .50, .75, 1.0, 1.25, 1.45, 1.60, 1.70, 1.765, 1.79]; vl = np.array([-4.38, -4.52, -4.72, -4.93, -5.14, -5.31, -5.46, -5.60, -5.72, -5.80]); vt = np.array([-6.24, -6.29, -6.32, -6.33, -6.32, -6.29, -6.24, -6.18, -6.10, -6.00]); box = (-4.34, -6.36, -.06, 1.82)
m = [i for i in range(len(vy)) if vl[i] > hinge + .03]; foil(C, 'main', [((vl[i], vy[i], 0), vl[i] - hinge, .11) for i in m], 0, 1, R['vR'], R['vL'], 'ver', up=(0, 0, 1), box=box, sym=True, n=11)
ry = np.r_[-.03, .10, vy]; rl = np.r_[-5.84, -5.70, np.minimum(vl, hinge - .012)]; rt = np.r_[-6.02, -6.14, vt]; foil(C, 'rudder', [((a, y, 0), a - b, .075) for a, b, y in zip(rl, rt, ry)], 0, 1, R['vR'], R['vL'], 'ver', up=(0, 0, 1), box=box, sym=True, n=11)
# 긴 덮개. 단면은 옆이 곧고 위가 둥글다
CX = np.array([.24, -.10, -.42, -1.10, -1.95, -2.60, -3.05, -3.38]); CH = np.array([.02, .37, .50, .53, .53, .505, .33, .02]); CW = np.array([.30, .345, .375, .385, .385, .375, .33, .24])
def ring(x, g=0.):
    h_, w_ = np.interp(x, CX[::-1], CH[::-1]), np.interp(x, CX[::-1], CW[::-1]); yb = np.interp(x, K[:, 0], K[:, 2]) - .055; t = np.linspace(0, np.pi, 19); c, s = np.cos(t), np.sin(t); n = 2.9; return np.stack([np.full(19, x), yb + (h_ + .055 + g) * np.abs(s) ** (2 / n), (w_ + g) * np.sign(c) * np.abs(c) ** (2 / n)], -1)
XS = np.r_[np.linspace(.24, -.42, 7), np.linspace(-.60, -2.60, 11), np.linspace(-2.75, -3.38, 6)]; G = np.stack([ring(x) for x in XS]); sheet(C, 'glass', G, np.zeros(G.shape[:2] + (2,)) + .5, sw('glass'), 'glass', out=lambda g: g - g.mean(1, keepdims=True) + [0, .2, 0])
def band(xa, xb, g=.008, n=2):
    G = np.stack([ring(x, g) for x in np.linspace(xa, xb, n)]); sheet(C, 'main', G, np.zeros(G.shape[:2] + (2,)) + .5, sw('frm'), 'frm', out=lambda g_: g_ - g_.mean(1, keepdims=True) + [0, .2, 0])
for a, b in ((-.40, -.46), (-.80, -.83), (-1.18, -1.24), (-1.60, -1.63), (-1.98, -2.04), (-2.34, -2.37), (-2.60, -2.66), (-3.03, -3.07)): band(a, b)
for j in (3, 9, 15):
    G = np.stack([np.stack([ring(x, .008)[max(j - 0, 0)] + [0, 0, 0] for x in XS]), np.stack([ring(x, .008)[j] * .80 + ring(x, .008)[min(j + 1, 18)] * .20 if j != 9 else ring(x, .008)[j] * .82 + ring(x, .008)[j + 1] * .18 for x in XS])], 1); sheet(C, 'main', G, np.zeros(G.shape[:2] + (2,)) + .5, sw('frm'), 'frm', out=lambda g_: np.stack([0 * g_[..., 0], np.ones(g_.shape[:2]), g_[..., 2] * 3], -1))
rod(C, 'main', (.70, .58, -.12), (.62, 1.06, -.12), .020, .010, 8, sw('frm'), 'frm', .5); rod(C, 'main', (.62, 1.04, -.12), (-5.62, 1.60, 0), .0045, .0045, 4, sw('steel'), 'steel', cap_=False); yp = float(np.interp(5.1, zs, yy)); rod(C, 'main', (-.62, yp - .02, 5.1), (-.50, yp - .16, 5.1), .016, .014, 6, sw('steel'), 'steel', .5); rod(C, 'main', (-.60, yp - .16, 5.1), (.02, yp - .16, 5.1), .012, .010, 6, sw('steel'), 'steel')
# 프로펠러
spin_(C, 'prop', [(2.18, .02), (2.19, .10), (2.30, .10), (2.36, .085), (2.46, .055), (2.54, .045), (2.56, .005)], 20, sw('steel'), 'steel')
for s in (1, -1):
    rr = np.linspace(.09, 1.37, 14); ch = np.interp(rr / 1.37, [0, .2, .45, .75, .93, 1], [.10, .13, .215, .20, .15, .06]); an = np.arctan2(2.6 / (2 * np.pi), rr); L = []
    for r1, c1, a1_ in zip(rr, ch, an): t = np.linspace(0, 2 * np.pi, 13); u = .5 * c1 * np.cos(t); v = np.interp(r1 / 1.37, [0, .3, 1], [.075, .035, .010]) * .5 * np.sin(t) * 1.3; L.append(np.stack([2.42 + u * np.sin(a1_) + v * np.cos(a1_), np.full(13, s * r1), s * (u * np.cos(a1_) - v * np.sin(a1_))], -1))
    G = np.array(L); cc = G.mean(1, keepdims=True); st = np.stack(np.meshgrid(np.linspace(0, 1, 14), np.linspace(0, 1, 13), indexing='ij'), -1); sheet(C, 'blades', G, st, sw('blk'), 'blk', out=lambda g: g - cc)
occlude(C); P, N, A, I, nm = raster(C); T = lambda k: np.isin(I, [i for i, n in enumerate(nm) if n.startswith(k)]); x, y, z = P[..., 0], P[..., 1], P[..., 2]; az = np.abs(z)
# ---------- 칠 ----------
ALU = np.array([.560, .565, .570]); col = np.zeros((S, S, 3), np.float32) + ALU; rough = np.full((S, S), .40, np.float32); met = np.full((S, S), .72, np.float32); h = np.full((S, S), .80, np.float32); n1 = noise(P, 1.1, 1); n2 = noise(P, 6., 2); n3 = noise(P, 26., 3, 2); W = T('w'); H = T('hor'); V = T('ver'); FU = T('fus'); CO = T('cowl'); m0 = W | H | V | FU | CO
def cell(a, L): return np.searchsorted(np.sort(np.array(L)), a)
def seam(m, a, L, w=.0045, dark=.42):
    f = np.min(np.stack([np.abs(a - b) for b in L]), 0); k = np.clip(1.4 - f / w, 0, 1) * m; h[:] = h - k * .34; col[:] = col * (1 - k[..., None] * dark); rough[:] = rough + k * .2
def rivet(m, a, L, b, d, off=.022, r=.0042):
    f = np.min(np.stack([np.minimum(np.abs(a - q - off), np.abs(a - q + off)) for q in L]), 0); g = np.abs((b / d) % 1 - .5) * d; k = np.clip(1.5 - np.hypot(f, g) / r, 0, 1) * m; h[:] = h + k * .10; col[:] = col * (1 - .16 * k[..., None])
fx = [.86, .30, -.42, -1.10, -1.95, -2.66, -3.30, -3.95, -4.55, -5.10]; wz = [.62, 1.42, 1.98, 2.60, 3.30, 3.92, 4.55, 5.15, 5.75]; wc = [.38, -.10, -.62, -1.12]; hs = [.42, .86, 1.28, 1.62]; vs = [.55, .92, 1.30]
rng = np.random.default_rng(4); tone = rng.uniform(-1, 1, 97); tid = np.zeros((S, S), int); tid[W] = (cell(z, [-q for q in wz] + [0] + wz) * 7 + cell(x, wc) * 3 + 11)[W]; tid[FU] = (cell(x, fx) * 5 + cell(y, [-.36, .02, .32]) * 2 + (z > 0) * 31 + 40)[FU]; tid[H | V] = (cell(az, hs) * 3 + cell(y, vs) * 5 + 70)[H | V]; q = tone[tid % 97]; col[m0] *= (1 + .055 * q + .035 * n1 + .022 * n2)[m0][:, None]; rough[m0] = (.40 + .055 * q + .05 * n2 + .03 * n3)[m0]
# 결: 닦인 방향(앞뒤)으로 길게
g = noise(P * [.6, 14, 14], 1.3, 8, 3); rough[m0] += .035 * g[m0]; col[m0] *= (1 + .018 * g)[m0][:, None]
seam(FU, x, fx); seam(FU, y, [-.36, .02, .32]); rivet(FU, x, fx, np.where(np.abs(N[..., 2]) > .6, y, z), .032); rivet(FU, y, [-.36, .02, .32], x, .034)
seam(W, az, wz); seam(W, x, wc); rivet(W, az, wz, x, .034); rivet(W, x, wc, az, .036); seam(W, az, [1.40, 1.44], .006, .5); seam(H, az, hs); rivet(H, az, hs, x, .034); seam(V, y, vs); rivet(V, y, vs, x, .034)
seam(CO, x, [1.86, 1.26]); ang = np.arctan2(z, y); seam(CO & (x < 1.86) & (x > 1.26), np.abs(ang), [.62, 2.2], .008); rivet(CO, x, [1.86, 1.26], ang * .67, .05)
for (xa, xb), (ya, yb) in (((.72, .46), (-.22, -.02)), ((-2.80, -3.12), (-.26, .16)), ((-3.60, -3.82), (-.02, .16))): b_ = np.minimum(np.minimum(np.abs(x - xa), np.abs(x - xb)) + 9 * ((y < ya) | (y > yb)), np.minimum(np.abs(y - ya), np.abs(y - yb)) + 9 * ((x > xa) | (x < xb))); k = np.clip(1.4 - b_ / .004, 0, 1) * FU * (z < 0); h -= k * .3; col *= 1 - .35 * k[..., None]
fab = (T('hor') & (x < hl[0] - .62)) | (V & (x < hinge)); col[fab] = col[fab] * .5 + np.array([.42, .425, .43]) * .5; met[fab] = .25; rough[fab] = .55      # 조종면은 은칠한 천
ail = W & (az > 3.55) & (az < 5.72) & (x < np.interp(az, zs, le) - .78 * (np.interp(az, zs, le) - np.interp(az, zs, te))); met[ail] = .30; rough[ail] = .52
# 눈부심 막는 검정, 발판
AG = (FU & (y > .30) & (x > .10) & (az < .40)) | (CO & (y > .52) & (x < 1.98)); col[AG] = (.024, .025, .026); rough[AG] = .85; met[AG] = 0; wk = (T('wLT') | T('wRT')) & (az < .98) & (x > -1.45) & (x < .20); col[wk] = (.030, .030, .031); rough[wk] = .95; met[wk] = 0
FLAT = dict(dark=(.010, .010, .011), fin=(.045, .043, .040), steel=(.30, .30, .31), rust=(.115, .060, .034), blk=(.018, .018, .019), tire=(.022, .021, .020), glass=(.5, .55, .58), frm=(.50, .505, .51), alu=tuple(ALU)); RGH = dict(fin=.5, steel=.35, rust=.75, tire=.9, blk=.5, dark=.85, glass=.1, frm=.42, alu=.42); MET = dict(fin=.6, steel=.9, rust=.5, frm=.7, alu=.72)
for k, c in FLAT.items(): m = T(k); col[m] = c; rough[m] = RGH.get(k, .6); met[m] = MET.get(k, 0)
m = T('eng'); col[m] = (.16, .165, .17); met[m] = .5; rough[m] = .45
# 태극 표지. 흰 테, 양옆의 흰 막대에 남색 테두리
RD, BL, WH = np.array([.560, .012, .020]), np.array([.012, .045, .235]), np.array([.80, .80, .78])
def put(m, k, c): k = np.clip(k, 0, 1) * m; col[:] = col * (1 - k[..., None]) + c * k[..., None]; met[:] = met * (1 - k); rough[:] = rough * (1 - k) + .48 * k
def mark(m, u, v, r):
    a = .0035; e = lambda d: np.clip(.5 - d / a, 0, 1); bx = lambda hw, hh: np.maximum(np.abs(u) - hw, np.abs(v) - hh); put(m, e(bx(r * 2.12, r * .36)), BL); put(m, e(bx(r * 2.02, r * .26)), WH); d = np.hypot(u, v); put(m, e(d - r * 1.09), WH); put(m, e(d - r), BL); s = np.where(u < 0, np.hypot(u + r / 2, v) - r / 2, 1e9); s2 = np.hypot(u - r / 2, v) - r / 2; top = np.where(u < 0, np.where(s < 0, 1, v > 0), np.where(s2 < 0, 0, v > 0)); put(m & (top > 0), e(d - r), RD)
mark(FU & (z > 0), x + 3.62, y - .10, .235); mark(FU & (z < 0), -(x + 3.62), y - .10, .235); mark(T('wLT'), az - 4.55, x + .82, .42); mark(T('wRB') & (z > 0), az * 0 + (az - 4.55), x + .46, .46) if False else None
def text(m, s, u, v, hgt, c=(.012, .012, .013)):
    f = ImageFont.truetype('/home/claude/work/board/text-ko.ttf', 200); w = int(f.getlength(s)) + 20; im = Image.new('L', (w, 240)); ImageDraw.Draw(im).text((10, 5), s, 255, font=f); a = np.asarray(im) / 255.; ys = np.nonzero(a.max(1) > .5)[0]; a = a[ys[0]:ys[-1] + 1]; H_, W_ = a.shape; k = hgt / H_; i = np.floor((u / k) + W_ / 2).astype(int); j = np.floor(H_ / 2 - v / k).astype(int); ok = m & (i >= 0) & (i < W_) & (j >= 0) & (j < H_); g_ = np.zeros((S, S)); g_[ok] = a[j[ok], i[ok]]; put(m, g_, np.array(c))
text(V & T('verT'), '50-08', x + 5.68, y - .98, .17); text(V & T('verB'), '50-08', -(x + 5.68), y - .98, .17)
# 때: 배기 그을음(오른쪽), 기름, 흙
st = np.clip(1 - (x - .62) / -3.6, 0, 1) * (x < .66) * np.exp(-((y + .44 + .035 * n1) / .13) ** 2) * (FU & (z > 0)); col *= 1 - .70 * (st * (.7 + .3 * n2))[..., None]; met *= 1 - .7 * st; oil = np.clip((-y - .42) / .25, 0, 1) * FU * np.clip(.35 + .8 * n1 + .3 * n3, 0, 1); col *= 1 - .42 * oil[..., None]; met *= 1 - .3 * oil; b = np.clip(.5 - A, 0, 1); col *= 1 - .25 * b[..., None]; rough = np.clip(rough, .06, 1)
ao = np.clip(.10 + .95 * A, 0, 1); I2 = I.copy(); col, rough, met, ao, h = [fill(v, I2) for v in (col, rough, met, ao, h)]
PIV = dict(ailR=[[-.98, -.30, 3.55], [.0, D, 1]], ailL=[[-.98, -.30, -3.55], [.0, D, -1]], rudder=[[hinge, 0, 0], [0, 1, 0]], elev=[[-5.30, .325, 0], [0, 0, 1]])
save(C, 't6', col, rough, met, ao, h, PIV, 4900)
