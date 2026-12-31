"""양양 바닷가 마을의 땅. 눈 덮인 논, 길, 개울, 솔숲 그늘, 모래밭을 위에서 본 그림으로 굽는다
   좌표: 바다가 -z 쪽, +x 가 비행기가 가는 쪽(남), 집은 (0, 0). 흐린 날의 빛이라 그림자는 방향이 없고, 가까운 것일수록 어둡다
   python3 make_yang.py [내보낼 곳]    war/yy_a.webp 가까운 땅 800×400m   war/yy_b.webp 먼 땅 3.2×1.6km   war/yy_c.webp 우리 집 둘레 80×80m   war/yy.json 집과 나무 자리"""
import numpy as np, json, sys, math, os
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom, map_coordinates, distance_transform_edt
from scipy.spatial import cKDTree
OUT = sys.argv[1] if len(sys.argv) > 1 else 'war/'; rng = np.random.default_rng(1952)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, k: a + (b - a) * k
_G = {}
def noise(x, z, f, seed):                       # 주기 f(m) 인 부드러운 잡음 0~1
    if seed not in _G: _G[seed] = np.random.default_rng(seed).random((512, 512)).astype(np.float32)
    g = _G[seed]; u = (x / f) % 512; v = (z / f) % 512; i = np.floor(u).astype(int); j = np.floor(v).astype(int); a = u - i; b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); i1 = (i + 1) % 512; j1 = (j + 1) % 512; i %= 512; j %= 512
    return ((g[j, i] * (1 - a) + g[j, i1] * a) * (1 - b) + (g[j1, i] * (1 - a) + g[j1, i1] * a) * b).astype(np.float32)
def fbm(x, z, f, seed, o=4, k=.5):
    s = 0; a = 1; t = 0
    for i in range(o): s = s + a * noise(x + 31.7 * i, z - 17.3 * i, f / 2 ** i, seed + i); t += a; a *= k
    return s / t
coast = lambda x: -132 + 11 * np.sin(x / 171 + .7) + 5 * np.sin(x / 63) + 16 * np.sin(x / 640 + 1.1)      # 물가의 z
creek = lambda z: 246 + 17 * np.sin(z / 58 + .4) + 9 * np.sin(z / 27) + z * .10                             # 개울의 x
# ---------- 집 ----------  (x, z, 방향, 가로, 세로, 종류) 종류: h 우리 집, a 이웃, s 헛간, b 탄 자리
HOUSES = [(-2.6, -2.2, -.70, 9.6, 5.2, 'h'), (-5.2, 7.6, -2.27, 5.8, 3.8, 's'),      # 우리 집은 비스듬히. 카메라(집 뒤 하늘)에서 마당이 지붕에 가리지 않는다
  (-41, -12, .22, 9.0, 5.0, 'b'), (30, -20, -.30, 8.6, 4.8, 'b'), (-20, -35, .52, 8.2, 4.6, 'b'),
  (57, -8, -.12, 9.0, 5.0, 'a'), (66, -1.5, 1.4, 5.2, 3.6, 's'), (52, -36, .34, 8.4, 4.8, 'a'), (81, -27, -.42, 9.2, 5.1, 'a'), (92, -20, 1.1, 5.0, 3.4, 's'), (-66, -30, .12, 9.4, 5.2, 'a'), (-76, -23, 1.7, 5.4, 3.6, 's'), (-88, -6, -.26, 8.6, 4.8, 'a'), (-59, 6, .10, 8.0, 4.6, 'a'), (104, 4, .42, 8.8, 5.0, 'a'), (-113, -27, .36, 8.8, 5.0, 'a'), (128, -26, -.18, 8.2, 4.7, 'a')]
# ---------- 길 ----------
def smooth_line(P, n=14):
    P = np.array(P, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; q = np.linspace(0, t[-1], max(8, int(t[-1] / 2.5))); x = np.interp(q, t, P[:, 0]); z = np.interp(q, t, P[:, 1]); k = np.ones(n) / n; pad = lambda a: np.convolve(np.pad(a, (n // 2, n - 1 - n // 2), 'edge'), k, 'valid'); return np.c_[pad(x), pad(z)]
ROAD = smooth_line([(-420, 40), (-300, 26), (-190, 24), (-120, 13), (-60, 15), (-12, 13.5), (40, 12), (90, 17), (150, 13), (215, 21), (246, 22), (300, 30), (420, 24)])
PATHS = [(ROAD, 1.7, .8)] + [(smooth_line(p, 8), w, a) for p, w, a in [([(6.0, 10.4), (6.8, 14)], 1.1, .8), ([(-41, -3), (-38, 14)], .8, .55), ([(57, -2), (54, 13)], .9, .7), ([(52, -30), (42, -14), (40, 12)], .8, .6), ([(81, -20), (84, -4), (86, 16)], .9, .7), ([(-66, -24), (-64, -8), (-70, 14)], .8, .65), ([(-88, 0), (-90, 14)], .8, .7), ([(104, 10), (106, 16)], .8, .7), ([(-113, -20), (-112, 12)], .8, .6), ([(128, -20), (124, 12)], .8, .6), ([(6, -9), (14, -40), (8, -74), (4, -112)], .7, .5), ([(14, 14), (30, 40), (34, 78), (52, 120), (60, 230)], .8, .55), ([(-120, 14), (-140, 60), (-128, 120), (-150, 230)], .8, .5), ([(-20, -30), (-16, -14), (-4, -9)], .6, .35), ([(150, 13), (170, -30), (176, -80), (170, -118)], .7, .45)]]
def dist_line(x, z, P):
    """점마다 꺾은선까지의 거리"""
    t = cKDTree(np.concatenate([np.linspace(P[i], P[i + 1], 6, endpoint=False) for i in range(len(P) - 1)])); d, _ = t.query(np.c_[x.ravel(), z.ravel()], workers=-1); return d.reshape(x.shape).astype(np.float32)
# ---------- 나무 ----------  (x, z, 높이, 종류 0~7, 난수)
TREES = []
def plant(x, z, h, k): TREES.append((round(float(x), 1), round(float(z), 1), round(float(h), 1), int(k), round(float(rng.random()), 3)))
def belt(x0, x1, dens):                          # 바닷가 솔숲. 띠 모양으로 빽빽하게
    n = int((x1 - x0) * dens)
    for _ in range(n):
        x = rng.uniform(x0, x1); u = rng.beta(2.0, 2.0); z = coast(x) + 36 + u * 40; g = noise(np.array([x]), np.array([z]), 34., 71)[0]
        if g < .30 or abs(x - creek(z)) < 13 or abs(x - 172) < 4 or abs(x - 7) < 3 and z < -60 or abs(x - 6) < 26 and z > -54: continue      # 마지막은 카메라가 내려와 서는 자리
        plant(x, z, rng.uniform(7.5, 13.5) * (.8 + .4 * g), rng.integers(0, 5))
belt(-420, 420, 1.55); belt(-1600, -420, .62); belt(420, 1600, .62)
for x, z, h, k in [(-1.0, 9.7, 5.6, 6), (-17, -9, 7.5, 6), (20, 8, 8.6, 0), (24.6, 9.2, 7.9, 2), (-52, -17, 8, 6), (45, -4, 7, 7), (70, -14, 8.5, 5), (-80, -16, 9, 7), (96, -8, 8, 6), (-104, -14, 8.5, 5), (116, -8, 7.5, 7), (-31, -24, 7, 6), (38, 20, 9.5, 7), (-97, 20, 10.5, 6), (66, -44, 9, 1), (71, -46, 10, 3), (-83, -40, 9.5, 2), (-88, -43, 8.5, 4), (24, -36, 8, 7), (-6, -30, 7.5, 5)]: plant(x, z, h, k)
for z in np.arange(-70, 330, 5.2):               # 개울가의 오리나무와 버들
    if rng.random() < .72: s = rng.choice([-1, 1]); plant(creek(z) + s * rng.uniform(4, 7.5), z + rng.normal(0, 2), rng.uniform(4.5, 8.5), rng.integers(5, 8))
for _ in range(120):                              # 논둑과 길가에 드문드문
    x = rng.uniform(-900, 900); z = rng.uniform(24, 520)
    if noise(np.array([x]), np.array([z]), 90., 73)[0] > .62: plant(x, z, rng.uniform(4, 8), rng.integers(5, 8))
hill = lambda x, z: 74 * np.exp(-(((x - 1120) / 330) ** 2 + ((z + 40) / 190) ** 2)) + 52 * np.exp(-(((x + 1050) / 300) ** 2 + ((z - 20) / 170) ** 2)) + 46 * sm(430, 1050, z + 90 * np.sin(x / 310) + 60 * np.sin(x / 133 + 1)) * (.55 + .45 * np.sin(x / 270 + z / 390)) + 30 * np.exp(-(((x - 420) / 150) ** 2 + ((z - 420) / 120) ** 2))
def relief(x, z): x = np.asarray(x, float); z = np.asarray(z, float); return hill(x, z) * (1 + .35 * (fbm(x, z, 160., 91) - .5)) * sm(-10, 60, z - coast(x)) + .5 * (fbm(x, z, 60., 95, 3) - .5) + 3.2 * sm(0, 30, z - coast(x)) - 1.6 * np.exp(-(((x - creek(z)) / 4.2) ** 2)) - 5 * sm(8, -26, z - coast(x)) + 1.6 * np.exp(-(((z - coast(x) - 40) / 13) ** 2)) * (.4 + noise(x.astype(np.float32), z.astype(np.float32), 40., 97))
for _ in range(9000):                              # 언덕의 다복솔
    x = rng.uniform(-1600, 1600); z = rng.uniform(-150, 1200); h = float(hill(x, z))
    if h < 7 or z < coast(x) + 40 or rng.random() > .25 + .75 * noise(np.array([x]), np.array([z]), 70., 75)[0]: continue
    if len(TREES) < 5200: plant(x, z, rng.uniform(3.2, 8.5), rng.integers(0, 5))
# ---------- 땅 ----------
def ground(x0, x1, z0, z1, W, H, fine):
    px = (x1 - x0) / W; X, Z = np.meshgrid(x0 + (np.arange(W) + .5) * px, z0 + (np.arange(H) + .5) * (z1 - z0) / H); X = X.astype(np.float32); Z = Z.astype(np.float32); cz = coast(X).astype(np.float32); land = Z - cz
    big = fbm(X, Z, 120., 11); mid = fbm(X, Z, 17., 21); lo = fbm(X + 4 * mid, Z * 2.2, 9., 31, 4)       # lo: 바람에 밀린 눈결
    A = np.stack([np.full_like(X, v) for v in (.845, .865, .895)], -1) * (1 + .085 * (big - .5) + .06 * (mid - .5) + (.075 if fine else .03) * (lo - .5))[..., None]; dark = np.zeros_like(X)      # dark: 풀, 흙, 그루터기
    # 논: 비스듬한 작은 배미들
    wx = X + 13 * (fbm(X, Z, 46., 41, 3) - .5) * 2; wz = Z + 9 * (fbm(X, Z, 52., 45, 3) - .5) * 2; ang = .10 + .16 * np.sin(X / 260.); u = wx * np.cos(ang) + wz * np.sin(ang); v = -wx * np.sin(ang) + wz * np.cos(ang); sx, sz = 37., 18.5
    r2 = np.random.default_rng(7); I, J = np.meshgrid(np.arange(-90, 90), np.arange(-60, 120)); S = np.c_[((I + (J % 2) * .5 + (r2.random(I.shape) - .5) * .62) * sx).ravel() / sx, ((J + (r2.random(I.shape) - .5) * .46) * sz).ravel() / sz]; d, n = cKDTree(S * [1.0, 1.0]).query(np.c_[(u / sx).ravel(), (v / sz).ravel()], k=2, workers=-1); d = d.reshape(H, W, 2).astype(np.float32); n = n.reshape(H, W, 2)
    e = (d[..., 1] - d[..., 0]) * sz * .62; key = (n.min(-1).astype(np.int64) * 7919 + n.max(-1) * 104729) % 65536; hsh = np.random.default_rng(3).random(65536).astype(np.float32); hk = hsh[key]; cell = hsh[(n[..., 0] * 3571) % 65536]
    fields = sm(20, 34, Z + 5 * np.sin(X / 23.) - 4) * sm(9, 17, np.abs(X - creek(Z))) * sm(26, 10, hill(X, Z)) * (1 - .0 * X); w = max(.42, px * .62); ln = np.exp(-(e / w) ** 2); gap = sm(.36, .70, fbm(X, Z, 7., 51, 3) * .7 + hk * .55)
    A *= (1 - fields * .11 * (cell - .35))[..., None]; bank = np.exp(-((e - w * 1.1) / (w * 1.5)) ** 2); A *= (1 + fields * (.030 * bank - .105 * np.exp(-((e - w * 3.0) / (w * 2.2)) ** 2) * (.4 + .6 * hk)))[..., None]; dark = np.maximum(dark, fields * ln * gap * (.22 + .38 * hk) * (1 if fine else .60))
    if fine:                                      # 벼 그루터기 줄
        th = cell * 3.14; q = X * np.cos(th) + Z * np.sin(th); s = .5 + .5 * np.cos(q * 6.283 / (1.02 + .3 * cell)); show = sm(.46, .74, fbm(X, Z, 15., 61, 3) * .75 + cell * .36) * fields * sm(1.2, 3.2, e); dark = np.maximum(dark, show * (.07 + .20 * sm(.62, .95, s) * (.4 + 1.1 * noise(X, Z, .55, 63))))
    else: show = sm(.46, .74, fbm(X, Z, 15., 61, 3) * .75 + cell * .36) * fields; dark = np.maximum(dark, show * .10)
    soil = np.stack([mix(.235, .345, mid), mix(.190, .285, mid), mix(.130, .205, mid)], -1)
    # 개울: 가운데만 녹은 검은 물, 언 가장자리, 갈대
    dc = np.abs(X - creek(Z) - 1.5 * (noise(X, Z, 11., 81) - .5) * 2); up = land > -4; ice = sm(3.6, 2.6, dc) * up; wet = sm(1.9, 1.0, dc + 1.6 * (noise(X, Z, 5., 83) - .5)) * up; A = mix(A, np.array([.55, .60, .66]) * (.9 + .2 * mid[..., None]), (ice * .8)[..., None]); A = mix(A, np.array([.050, .064, .076]), wet[..., None]); dark = np.maximum(dark * (1 - ice), sm(7.5, 3.8, dc) * sm(2.6, 3.8, dc) * sm(.42, .75, fbm(X, Z, 3.2, 85, 3)) * .85 * up)
    # 길: 다져진 눈과 바퀴 자국
    for P, wd, al in PATHS:
        b = (P[:, 0].min() - 9, P[:, 0].max() + 9, P[:, 1].min() - 9, P[:, 1].max() + 9); j0, j1 = [int(np.clip((q - x0) / px, 0, W)) for q in b[:2]]; i0, i1 = [int(np.clip((q - z0) / ((z1 - z0) / H), 0, H)) for q in b[2:]]
        if j1 - j0 < 2 or i1 - i0 < 2: continue
        c = (slice(i0, i1), slice(j0, j1)); D = dist_line(X[c], Z[c], P) + .55 * (noise(X[c], Z[c], 2.6, 87) - .5); ww = max(wd, px * 1.1)
        if fine > 1:                                  # 가까이서는 관처럼 매끈해 보이지 않게, 가장자리를 흐트러뜨리고 끝을 풀어 준다
            D = D + 1.15 * (fbm(X[c], Z[c], 1.5, 211, 4, .6) - .5) + .35 * (noise(X[c], Z[c], .3, 213) - .5); e_ = np.minimum(np.hypot(X[c] - P[0, 0], Z[c] - P[0, 1]), np.hypot(X[c] - P[-1, 0], Z[c] - P[-1, 1])); al_ = al * sm(.4, 3.5, e_) * (.45 + .75 * fbm(X[c], Z[c], 2.4, 215, 3)) * (1 if wd > 1 else .72); k = sm(ww * 1.25, ww * .15, D) * al_; A[c] = mix(A[c], A[c] * np.array([.80, .785, .755]), (k * .85)[..., None]); rut = np.exp(-((np.abs(D) - ww * .46) / (ww * .16)) ** 2) * sm(.42, .70, fbm(X[c], Z[c], 1.9, 217, 4, .6)) * (wd > 1); dark[c] = np.maximum(dark[c] * (1 - k), rut * al_ * .52); continue
        k = sm(ww * 1.0, ww * .45, D) * al * min(1, wd / (px * 1.1)); A[c] = mix(A[c], A[c] * np.array([.80, .775, .735]), (k * .85)[..., None]); rut = np.exp(-((D - ww * .46) / (ww * .20)) ** 2) * sm(.30, .62, fbm(X[c], Z[c], 4.4, 89, 3)); dark[c] = np.maximum(dark[c] * (1 - k), rut * al * (.62 if wd > 1 else .42)); A[c] *= (1 + .018 * np.exp(-((D - ww * 1.35) / (ww * .4)) ** 2))[..., None]
    # 풀숲: 둑과 솔숲 가장자리. 잔 포기로
    t = fbm(X, Z, 1.15, 101, 3, .7) * .62 + fbm(X, Z, 26., 103, 3) * .62; dune = np.exp(-((land - 34) / 11) ** 2); near_ = fields * np.exp(-(e / 2.6) ** 2); dark = np.maximum(dark, sm(.735, .86, t + .15 * dune + .16 * near_ - .085 * fields) * (.42 + .30 * noise(X, Z, .7, 105)) * (land > 12) * (1 - wet) * (1 if fine else .6))
    # 언덕: 다복솔이 점점이 박힌 눈
    hh = hill(X, Z); sc = sm(9, 26, hh) * sm(.50, .66, fbm(X, Z, 7.5 if fine else 15., 107, 3) * .62 + fbm(X, Z, 64., 109, 2) * .40); A = mix(A, np.array([.135, .150, .125]) * (.7 + .6 * mid[..., None]), (sc * .80)[..., None])
    # 마을 안: 밟은 눈
    vil = np.zeros_like(X)
    for (x, z, a, w_, d_, k) in HOUSES: vil = np.maximum(vil, np.exp(-(((X - x) / (w_ * 1.05)) ** 2 + ((Z - z - 3.4) / (d_ * 1.5)) ** 2)) * (1 if k != 'b' else .3))
    tr = vil * sm(.28, .62, fbm(X, Z, 3.0, 111, 3)); A = mix(A, A * np.array([.80, .785, .755]), (tr * .75)[..., None])
    for (x, z, a, w_, d_, k) in HOUSES:
        c = (slice(max(0, int((z - 11 - z0) / px)), max(0, int((z + 11 - z0) / px))), slice(max(0, int((x - 13 - x0) / px)), max(0, int((x + 13 - x0) / px))));
        if A[c].size == 0: continue
        ca, sa = math.cos(a), math.sin(a); lx = (X[c] - x) * ca + (Z[c] - z) * sa; lz = -(X[c] - x) * sa + (Z[c] - z) * ca; q = np.maximum(np.abs(lx) - w_ / 2, np.abs(lz) - d_ / 2); out = np.maximum(q, 0)
        if k == 'b':                              # 탄 자리: 그을린 흙과 숯, 녹았다 다시 덮인 눈
            r_ = np.hypot(lx / w_, lz / d_) * 2 + .5 * (fbm(X[c], Z[c], 3., 113, 3) - .5) * 2; k_ = sm(1.35, .75, r_); A[c] = mix(A[c], np.array([.090, .080, .074]) * (.6 + 1.0 * fbm(X[c], Z[c], 1.0, 115, 2)[..., None]), (k_ * .80 * sm(.28, .56, fbm(X[c], Z[c], 1.9, 117, 3) + .16))[..., None]); A[c] = mix(A[c], A[c] * .74, (sm(2.3, 1.0, r_) * .55)[..., None]); continue
        A[c] *= (1 - .50 * np.exp(-(out / .55) ** 2) - .20 * np.exp(-(out / 2.2) ** 2) - .07 * np.exp(-(out / 6.) ** 2))[..., None]
    # 우리 집 마당: 눈을 쓸어 흙이 드러났다. 비질 자국이 남아 있다
    ca, sa = math.cos(-.70), math.sin(-.70); lx = (X - 2.3) * ca + (Z - 3.3) * sa; lz = -(X - 2.3) * sa + (Z - 3.3) * ca; r_ = np.maximum(np.abs(lx) / 5.6, np.abs(lz) / 4.4); r_ = r_ * .55 + np.hypot(lx / 6.3, lz / 5.0) * .45 + .16 * (fbm(X, Z, 1.6, 119, 3) - .5) * 2; k_ = sm(1.05, .86, r_)
    if k_.max() > 0: br = .5 + .5 * np.sin(np.hypot(X - 6.5, Z - 9.5) * 15 + 5 * noise(X, Z, 1.3, 121)); A = mix(A, np.stack([np.full_like(X, .315), np.full_like(X, .245), np.full_like(X, .172)], -1) * (.82 + (.16 if fine < 2 else .075) * br + .22 * (mid - .5))[..., None], (k_ * .95)[..., None]); A *= (1 + .07 * np.exp(-((r_ - 1.14) / .07) ** 2))[..., None]; dark *= 1 - k_
    # 모래밭: 눈 → 젖은 모래
    A = mix(A, np.stack([.46 + .06 * mid, .43 + .06 * mid, .385 + .05 * mid], -1), (sm(20, 11, land + 5 * (fbm(X, Z, 13., 123, 3) - .5) * 2) * (land > -6))[..., None]); A = mix(A, np.array([.205, .200, .190]), (sm(9.5, 4, land + 2.4 * (noise(X, Z, 9., 125) - .5) * 2))[..., None])
    A = mix(A, soil, np.clip(dark, 0, 1)[..., None])
    # 솔숲 그늘. 나무 밑은 하늘이 가려 어둡고, 눈이 덜 쌓였다
    im = np.zeros((H, W), np.float32)
    for x, z, h, k, r in TREES:
        j = int((x - x0) / px); i = int((z - z0) / ((z1 - z0) / H))
        if 0 <= i < H and 0 <= j < W: im[i, j] += (h * .30) ** 2 * 3.14 * (1 if k < 5 else .28)
    a1 = gaussian_filter(im, 1.7 / px) / px ** 2; a2 = gaussian_filter(im, 5.5 / px) / px ** 2; oc = np.exp(-a1 * .62 - a2 * .55); A *= mix(1, oc, .80)[..., None]; A = mix(A, A * np.array([.72, .68, .60]), (np.clip(1 - oc, 0, 1) * sm(.40, .62, fbm(X, Z, 2.6, 127, 3)) * .85)[..., None])
    h_ = relief(X, Z).astype(np.float32); s_ = 2.2 / px; cur = gaussian_filter(h_, s_) - h_; A *= np.clip(1 - .22 * np.clip(cur, -.4, 1.2), .72, 1.06)[..., None]
    gx = np.gradient(h_, px, axis=1); gz = np.gradient(h_, (z1 - z0) / H, axis=0); A *= np.clip(1 / np.sqrt(1 + gx ** 2 + gz ** 2) * (1 + .10 * np.clip(gz - .4 * gx, -1, 1)), .62, 1.06)[..., None]
    if fine > 1:                                      # 우리 집 둘레는 가까이서 보인다. 눈의 결, 살림하며 다닌 발자국, 볏짚 부스러기, 처마 밑 낙숫물 자국
        yard = sm(1.02, .84, r_); g = noise(X, Z, .34, 201) * .55 + noise(X, Z, .13, 202) * .45; A *= (1 + (.085 * (g - .5) + .05 * (noise(X, Z, .9, 203) - .5)) * (1 - .4 * yard))[..., None]
        A = mix(A, A * np.array([.60, .56, .50]), (yard * sm(.66, .84, noise(X, Z, .21, 204)) * .5)[..., None]); A = mix(A, np.array([.62, .62, .63]), (yard * sm(.60, .78, fbm(X, Z, 1.9, 205, 3)) * .42)[..., None])
        for (x, z, r) in [(-14.6, 5.2, 3.0), (-17.8, 3.4, 2.7), (-4.0, 6.6, 3.4)]: q = np.hypot(X - x, Z - z); A = mix(A, np.array([.47, .40, .27]) * (.7 + .6 * noise(X, Z, .10, 206))[..., None], (np.exp(-(q / r) ** 2) * sm(.62, .80, noise(X, Z, .16, 207) * .7 + noise(X, Z, .8, 208) * .3) * .75)[..., None])
        rg = np.random.default_rng(15); W_ = [([(1.4, .4), (4.6, -2.4), (6.6, -3.6)], .7), ([(-1.4, 1.6), (-3.2, 5.2)], .6), ([(.6, 1.6), (3.4, 5.6), (6.0, 10.4), (6.8, 13.6)], .9), ([(6.2, -4.6), (3.0, -8.4), (-3.4, -7.0)], .6), ([(-6.6, 9.6), (-10.6, 9.0), (-13.4, 6.8)], .5), ([(-8.6, -2.6), (-9.6, -7.2), (-7.6, -13)], .5), ([(5, -8), (9.0, -17), (12, -25)], .8), ([(-6, -8), (-12, -13), (-17, -22)], .6), ([(15, 14.5), (24, 30), (31, 48)], .75), ([(6.8, 13.8), (-4, 14), (-22, 14.3)], .5), ([(6.8, 13.8), (16, 12.9), (30, 12.4)], .5)]
        for P, dens in W_:
            L = smooth_line(P, 4); t = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]
            for s in np.arange(.3, t[-1], .34 / dens):
                x = np.interp(s, t, L[:, 0]) + rg.normal(0, .22); z = np.interp(s, t, L[:, 1]) + rg.normal(0, .22); i = int(np.searchsorted(t, s)); i = min(max(i, 1), len(L) - 1); a = math.atan2(L[i, 1] - L[i - 1, 1], L[i, 0] - L[i - 1, 0]) + rg.normal(0, .3); j = int((x - x0) / px); k = int((z - z0) / px); w = 5; c = (slice(max(0, k - w), k + w + 1), slice(max(0, j - w), j + w + 1))
                if A[c].size == 0: continue
                u = (X[c] - x) * math.cos(a) + (Z[c] - z) * math.sin(a); v = -(X[c] - x) * math.sin(a) + (Z[c] - z) * math.cos(a); e = (u / .15) ** 2 + (v / .065) ** 2; A[c] *= (1 - (.30 * (1 - yard[c]) + .05) * np.exp(-e ** 2))[..., None]
    return np.clip(A, 0, 1)
def save(A, name, q): im = Image.fromarray((np.clip(A, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)); im.save(OUT + name, 'WEBP', quality=q, method=6); print(name, im.size, os.path.getsize(OUT + name) // 1024, 'KB'); return im
if __name__ == '__main__':
    a = save(ground(-400, 400, -170, 230, 3072, 1536, 1), 'yy_a.webp', 82); b = save(ground(-1600, 1600, -300, 1300, 1536, 768, 0), 'yy_b.webp', 82); save(ground(-40, 40, -26, 54, 1280, 1280, 2), 'yy_c.webp', 86)
    X, Z = np.meshgrid(np.linspace(-1600, 1600, 161), np.linspace(-300, 1300, 81)); h = relief(X, Z); json.dump({'houses': HOUSES, 'trees': TREES, 'h': [round(float(v), 1) for v in h.ravel()]}, open(OUT + 'yy.json', 'w'), separators=(',', ':')); print('trees', len(TREES), 'h', round(h.min(), 1), round(h.max(), 1), os.path.getsize(OUT + 'yy.json') // 1024, 'KB')
