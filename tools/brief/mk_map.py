"""브리핑의 입체 지도(war/mt_*.webp 그림, war/mh_*.webp 높이). 실제 높이 자료(Copernicus DEM 90m)로 1950년대 군용 지도처럼 그린다
  python3 mk_map.py 자료폴더 출력폴더 [이름 …]
지도 폭을 10으로 보고, 왼쪽 위 등불 하나로 비춘 빛과 그늘까지 구워 둔다. 자료: Copernicus DEM GLO-90, Natural Earth 10m(철도, 도로)"""
import json, math, os, sys
import cv2, numba as nb, numpy as np, rasterio
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter, label
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
SERIF = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'; SANS = '/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'; KR = 1
F = lambda f, z: ImageFont.truetype(f, z, index=KR)
# 이름: (서, 동, 남, 북, 높이를 늘리는 배, 등고선 간격, 굵은 선 간격, 땅에 물길을 그리는 넓이 km2, 제목)
REG = {'dae': (127.96, 129.12, 35.47, 36.33, 3.9, 100, 500, 18, '대구'), 'east': (127.72, 129.56, 37.55, 38.93, 3.7, 100, 500, 28, '강릉'), 'mid': (125.30, 129.20, 37.42, 39.62, 5.9, 200, 1000, 90, '평양'), 'north': (123.95, 127.25, 38.88, 40.72, 5.4, 200, 1000, 70, '안주')}
TOWN = [(128.601, 35.871, '대구', 2), (128.40, 35.995, '왜관', 1), (128.94, 35.973, '영천', 1), (128.344, 36.128, '김천', 0), (128.336, 36.12, '', 0), (128.36, 36.20, '구미', 0), (128.27, 35.57, '합천', 0), (128.735, 35.505, '밀양', 0), (128.49, 35.54, '창녕', 0), (128.265, 35.727, '고령', 0), (128.29, 35.92, '성주', 0), (128.735, 35.823, '경산', 0), (128.63, 35.65, '청도', 0),
  (128.896, 37.752, '강릉', 2), (128.619, 38.075, '양양', 1), (128.591, 38.207, '속초', 1), (128.47, 38.38, '간성', 0), (128.317, 38.52, '거진', 0), (128.16, 38.67, '고성', 0), (127.73, 37.881, '춘천', 1), (128.17, 38.069, '인제', 0), (127.99, 38.106, '양구', 0), (128.83, 37.90, '주문진', 0), (129.165, 37.52, '삼척', 0), (127.89, 38.75, '통천', 0), (127.443, 39.153, '원산', 2),
  (125.754, 39.03, '평양', 2), (125.98, 38.985, '승호리', 1), (126.978, 37.566, '서울', 2), (126.555, 37.97, '개성', 1), (125.715, 38.507, '사리원', 1), (125.395, 38.735, '남포', 1), (125.71, 38.04, '해주', 1), (126.40, 39.24, '성천', 0), (126.65, 39.17, '양덕', 0), (127.55, 39.83, '함흥', 1), (127.62, 39.83, '', 0), (127.25, 38.25, '철원', 0), (127.94, 37.34, '원주', 1), (126.705, 37.456, '인천', 1),
  (124.398, 40.10, '신의주', 1), (124.385, 40.13, '', 0), (124.37, 40.165, '안둥', 2), (125.66, 39.62, '안주', 1), (125.21, 39.69, '정주', 0), (125.92, 39.71, '개천', 1), (125.585, 39.605, '', 0), (124.92, 39.80, '선천', 0), (126.28, 40.16, '희천', 1), (125.24, 39.98, '구성', 0), (125.79, 40.10, '운산', 0), (126.59, 40.97, '강계', 1), (125.88, 39.42, '순천', 0), (124.53, 40.20, '의주', 0)]
W, PAD = 2048, 74

def dem(a, b, c, d):
    la0, la1, lo0, lo1 = math.floor(c), math.floor(d - 1e-9), math.floor(a), math.floor(b - 1e-9); R = []
    for la in range(la1, la0 - 1, -1):
        row = []
        for lo in range(lo0, lo1 + 1):
            f = f'{SRC}/N{la}_E{lo}.tif'
            if os.path.exists(f):
                with rasterio.open(f) as r: row.append(r.read(1).astype(np.float32))
            else: row.append(np.zeros((1200, 1200), np.float32))
        R.append(np.hstack(row))
    H = np.vstack(R); i0, i1, j0, j1 = [int(round(v * 1200)) for v in (la1 + 1 - d, la1 + 1 - c, a - lo0, b - lo0)]; return H[i0:i1, j0:j1]

@nb.njit(cache=True)
def flow(H):
    n, m = H.shape; N = n * m; G = np.full(N, 1e9); done = np.zeros(N, np.uint8); order = np.empty(N, np.int64); down = np.full(N, -1, np.int64); hk = np.empty(N * 2); hv = np.empty(N * 2, np.int64); c = 0
    def push(hk, hv, c, k, v):
        i = c; hk[i] = k; hv[i] = v
        while i > 0:
            p = (i - 1) // 2
            if hk[p] <= hk[i]: break
            hk[p], hk[i] = hk[i], hk[p]; hv[p], hv[i] = hv[i], hv[p]; i = p
        return c + 1
    def pop(hk, hv, c):
        v = hv[0]; c -= 1; hk[0] = hk[c]; hv[0] = hv[c]; i = 0
        while True:
            l = 2 * i + 1; r = l + 1; b = i
            if l < c and hk[l] < hk[b]: b = l
            if r < c and hk[r] < hk[b]: b = r
            if b == i: break
            hk[b], hk[i] = hk[i], hk[b]; hv[b], hv[i] = hv[i], hv[b]; i = b
        return v, c
    for i in range(n):
        for j in range(m):
            if i == 0 or j == 0 or i == n - 1 or j == m - 1 or H[i, j] <= 0.5: q = i * m + j; G[q] = H[i, j]; done[q] = 1; c = push(hk, hv, c, G[q], q)
    t = 0
    while c > 0:
        q, c = pop(hk, hv, c); order[t] = q; t += 1; i = q // m; j = q % m
        for di in range(-1, 2):
            for dj in range(-1, 2):
                a = i + di; b = j + dj
                if a < 0 or b < 0 or a >= n or b >= m: continue
                p = a * m + b
                if done[p]: continue
                done[p] = 1; G[p] = max(H[a, b], G[q] + 1e-4); down[p] = q; c = push(hk, hv, c, G[p], p)
    acc = np.ones(N)
    for k in range(t - 1, -1, -1):
        q = order[k]
        if down[q] >= 0: acc[down[q]] += acc[q]
    return down, acc

@nb.njit(parallel=True, cache=True)
def light(Z, dx, lamp, rad, ns, na):
    """Z 높이(지도 폭 10), dx 한 칸. 등불의 직접 빛(그림자 포함)과, 하늘이 보이는 정도"""
    n, m = Z.shape; D = np.zeros((n, m), np.float32); A = np.zeros((n, m), np.float32); zt = Z.max()
    for i in nb.prange(n):
        for j in range(m):
            x, y, z = j * dx, i * dx, Z[i, j]; gx = (Z[i, min(m - 1, j + 1)] - Z[i, max(0, j - 1)]) / (2 * dx); gy = (Z[min(n - 1, i + 1), j] - Z[max(0, i - 1), j]) / (2 * dx); L = 1 / math.sqrt(gx * gx + gy * gy + 1); s = 0.0
            for k in range(ns):
                a = k * 2.39996 + (i * 7 + j * 13) % 11 * .57; r = rad * math.sqrt((k + .5) / ns); lx = lamp[0] + r * math.cos(a) - x; ly = lamp[1] + r * math.sin(a) - y; lz = lamp[2] - z; d = math.sqrt(lx * lx + ly * ly + lz * lz); c = (-gx * lx - gy * ly + lz) * L / d
                if c <= 0: continue
                h = math.sqrt(lx * lx + ly * ly); ux, uy, uz = lx / h, ly / h, lz / h; t = dx * 1.5; hit = 0
                while z + uz * t < zt:
                    px, py = (x + ux * t) / dx, (y + uy * t) / dx; a0, b0 = int(py), int(px)
                    if a0 < 0 or b0 < 0 or a0 >= n - 1 or b0 >= m - 1: break
                    fy, fx = py - a0, px - b0; q = (Z[a0, b0] * (1 - fx) + Z[a0, b0 + 1] * fx) * (1 - fy) + (Z[a0 + 1, b0] * (1 - fx) + Z[a0 + 1, b0 + 1] * fx) * fy
                    if q > z + uz * t + .0012: hit = 1; break
                    t += dx * (1.0 + t * 1.2)
                if not hit: s += c * lamp[2] * lamp[2] / (d * d)
            D[i, j] = s / ns; v = 0.0
            for k in range(na):
                a = (k + .5) * 2 * math.pi / na + (i * 5 + j * 3) % 7 * .11; ux, uy = math.cos(a), math.sin(a); hz = 0.0; t = dx * 1.5
                for _ in range(26):
                    px, py = (x + ux * t) / dx, (y + uy * t) / dx; a0, b0 = int(py), int(px)
                    if a0 < 0 or b0 < 0 or a0 >= n or b0 >= m: break
                    e = (Z[a0, b0] - z) / t
                    if e > hz: hz = e
                    t *= 1.17
                v += 1 - hz / math.sqrt(1 + hz * hz)
            A[i, j] = v / na
    return D, A

def noise(n, m, cell, seed, o=4):
    r = np.random.default_rng(seed); S = np.zeros((n, m), np.float32); a = 1; t = 0
    for k in range(o):
        c = max(2, cell / 2 ** k); g = r.random((int(n / c) + 3, int(m / c) + 3)).astype(np.float32); S += a * cv2.resize(g, (int((g.shape[1]) * c), int(g.shape[0] * c)), interpolation=cv2.INTER_CUBIC)[:n, :m]; t += a; a *= .55
    return S / t
lerp = lambda a, b, k: a + (b - a) * k[..., None] if isinstance(k, np.ndarray) else a + (b - a) * k
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rgb = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32) ** 2.2

def make(name):
    lo0, lo1, la0, la1, ex, ci, cb, amin, title = REG[name]; kx = math.cos(math.radians((la0 + la1) / 2)); w = W - 2 * PAD; h = int(round(w * (la1 - la0) / ((lo1 - lo0) * kx))); km = (lo1 - lo0) * kx * 111.32 / w      # km/화소
    H0 = dem(lo0, lo1, la0, la1); Q = 2; HH = cv2.resize(H0, (w * Q, h * Q), interpolation=cv2.INTER_AREA if H0.shape[1] > w * Q else cv2.INTER_CUBIC); XY = lambda lo, la: ((lo - lo0) / (lo1 - lo0) * w * Q, (la1 - la) / (la1 - la0) * h * Q)
    sea = cv2.resize((H0 <= .01).astype(np.float32), (w * Q, h * Q), interpolation=cv2.INTER_AREA) > .5; L, n = label(sea); 
    if n: S = np.bincount(L.ravel()); S[0] = 0; big = S > (30 / km / km * Q * Q); sea = big[L]
    hs = gaussian_filter(HH, 1.6 * Q); t = hs; r = np.random.default_rng(len(name) * 7)
    # 땅의 색. 낮은 곳은 풀빛, 높을수록 흙빛
    K = [0, 60, 200, 420, 760, 1150, 1700]; C = [rgb(c) for c in ('cfd3ac', 'dcd8b0', 'e6d8ae', 'dfc897', 'cfae7d', 'bd9468', 'ab7f5a')]; A = np.zeros((h * Q, w * Q, 3), np.float32); idx = np.clip(np.searchsorted(K, t) - 1, 0, len(K) - 2)
    kk = np.clip((t - np.take(K, idx)) / (np.take(K, idx + 1) - np.take(K, idx)), 0, 1); CC = np.array(C); A = CC[idx] * (1 - kk[..., None]) + CC[idx + 1] * kk[..., None]
    A *= (.965 + .07 * noise(h * Q, w * Q, 90, 3))[..., None]
    # 등고선
    gy, gx = np.gradient(hs); g = np.hypot(gx, gy) + 1e-4
    for step, wd, al in ((ci, .80 * Q, .55), (cb, 1.35 * Q, .82)):
        d = np.abs((hs / step + .5) % 1 - .5) * step / g; m = np.clip(wd / 2 + .5 - d, 0, 1) * al * ss(.02, .10, g) * (hs > step * .5); A = lerp(A, rgb('5f3a1c'), m)
    # 바다. 물가에서 멀수록 짙고, 물가를 따라 가는 선
    d = distance_transform_edt(sea) / Q; B = lerp(np.broadcast_to(rgb('b9cfca'), A.shape), rgb('86adb4'), ss(0, 150, d)); 
    for i, e in enumerate((3.2, 7.4, 13, 20.5)): B = lerp(B, rgb('55808c'), np.clip(1.0 - np.abs(d - e) * 1.25, 0, 1) * (.42 - .085 * i))
    A = np.where(sea[..., None], B, A); inn = distance_transform_edt(~sea) / Q; A = lerp(A, rgb('3f6672'), np.clip(1.25 - np.abs(np.where(sea, d, inn) - .2), 0, 1) * .8)
    # 물길
    q = max(1, int(round(.18 / (H0.shape[1] and (lo1 - lo0) * kx * 111.32 / H0.shape[1])))); Hm = H0[:H0.shape[0] // q * q, :H0.shape[1] // q * q].reshape(H0.shape[0] // q, q, H0.shape[1] // q, q).min((1, 3)).astype(np.float64); dn, ac = flow(Hm); a_ = q * q * (111.32 / 1200) ** 2 * kx; ac *= a_; mm = Hm.shape[1]; sx, sy = w * Q / mm, h * Q / Hm.shape[0]; R = np.zeros((h * Q, w * Q), np.uint8); I = np.nonzero((ac > amin) & (dn >= 0))[0]; I = I[np.argsort(ac[I])]; Pm = lambda k: (int(((k % mm) + .5) * sx * 16), int(((k // mm) + .5) * sy * 16))
    for k in I:
        if Hm.flat[k] <= .5: continue
        cv2.line(R, Pm(k), Pm(dn[k]), 255, max(1, int(round(Q * min(7.5, .55 + .034 * math.sqrt(ac[k]) * (.22 / km) ** .5)))), cv2.LINE_AA, 4)
    R = cv2.GaussianBlur(R, (0, 0), .7 * Q).astype(np.float32) / 255; R = ss(.25, .75, R); A = lerp(A, rgb('6f9aa3'), np.where(sea, 0, R) * .95)
    # 철도, 도로
    IM = np.zeros((h * Q, w * Q, 2), np.uint8); LN = {}
    for f, ch in (('ne_10m_roads', 0), ('ne_10m_railroads', 1)):
        for e in json.load(open(f'{SRC}/{f}.geojson'))['features']:
            ge = e['geometry']
            if not ge: continue
            for ln in ge['coordinates'] if ge['type'] == 'MultiLineString' else [ge['coordinates']]:
                P = np.array(ln)[:, :2]
                if P[:, 0].max() < lo0 or P[:, 0].min() > lo1 or P[:, 1].max() < la0 or P[:, 1].min() > la1: continue
                q_ = np.array([XY(*p) for p in P]); c_ = IM[..., ch].copy(); cv2.polylines(c_, [np.int32(q_ * 16)], False, 255, int(2.1 * Q if ch else 2.0 * Q), cv2.LINE_AA, 4); IM[..., ch] = c_
                if ch: LN.setdefault('rail', []).append(q_)
    M = np.where(sea, 0, 1).astype(np.float32); A = lerp(A, rgb('a5432f'), IM[..., 0].astype(np.float32) / 255 * M * .80); A = lerp(A, rgb('241f1c'), IM[..., 1].astype(np.float32) / 255 * M * .82)
    tk = np.zeros((h * Q, w * Q), np.uint8)
    for q_ in LN.get('rail', []):
        s = np.r_[0, np.cumsum(np.hypot(*np.diff(q_, axis=0).T))]; 
        for u in np.arange(6 * Q, s[-1], 9 * Q):
            i = min(len(s) - 2, np.searchsorted(s, u) - 1); v = (q_[i + 1] - q_[i]) / max(1e-6, s[i + 1] - s[i]); p = q_[i] + v * (u - s[i]); o = np.array([-v[1], v[0]]) * 2.6 * Q; cv2.line(tk, tuple(np.int32((p - o) * 16)), tuple(np.int32((p + o) * 16)), 255, Q, cv2.LINE_AA, 4)
    A = lerp(A, rgb('241f1c'), tk.astype(np.float32) / 255 * M * .8)
    A = cv2.resize(A, (w, h), interpolation=cv2.INTER_AREA); hs = cv2.resize(hs, (w, h), interpolation=cv2.INTER_AREA); hs = np.where(cv2.resize(sea.astype(np.uint8), (w, h), interpolation=cv2.INTER_AREA) > 0, 0, np.maximum(hs, 4))
    # 종이 전체. 흰 가, 겹선, 눈금, 도시 이름
    HT = h + 2 * PAD; P = np.empty((HT, W, 3), np.float32); P[:] = rgb('e9e2cd'); P[PAD:PAD + h, PAD:PAD + w] = A; T = Image.new('L', (W * 2, HT * 2), 0); D = ImageDraw.Draw(T); X = lambda lo, la: (2 * (PAD + (lo - lo0) / (lo1 - lo0) * w), 2 * (PAD + (la1 - la) / (la1 - la0) * h))
    for a, wd in ((0, 3), (-14, 6)): D.rectangle([2 * PAD + a, 2 * PAD + a, 2 * (PAD + w) - a, 2 * (PAD + h) - a], outline=235, width=wd)
    GR = Image.new('L', T.size, 0); G = ImageDraw.Draw(GR); st = .25 if lo1 - lo0 < 2.5 else .5
    for v in np.arange(math.ceil(lo0 / st) * st, lo1, st):
        x = X(v, la0)[0]; G.line([x, 2 * PAD, x, 2 * (PAD + h)], fill=110, width=2); D.line([x, 2 * PAD - 14, x, 2 * PAD - 26], fill=235, width=3); D.line([x, 2 * (PAD + h) + 14, x, 2 * (PAD + h) + 26], fill=235, width=3); s = f"{int(v)}°{int(round(v % 1 * 60)):02d}′"
        for y, an in ((2 * PAD - 30, 'mb'), (2 * (PAD + h) + 30, 'mt')): D.text((x, y), s, font=F(SERIF, 34), fill=225, anchor=an)
    for v in np.arange(math.ceil(la0 / st) * st, la1, st):
        y = X(lo0, v)[1]; G.line([2 * PAD, y, 2 * (PAD + w), y], fill=110, width=2); s = f"{int(v)}°{int(round(v % 1 * 60)):02d}′"
        for x, an in ((2 * PAD - 26, 'rm'), (2 * (PAD + w) + 26, 'lm')): D.text((x, y), s, font=F(SERIF, 28), fill=225, anchor=an)
    P = lerp(P, rgb('274d63'), np.asarray(GR.resize((W, HT), Image.LANCZOS), np.float32) / 255 * .85)
    HA = Image.new('L', T.size, 0); Z = ImageDraw.Draw(HA)
    for lo, la, s, k in TOWN:
        if not (lo0 + .03 < lo < lo1 - .03 and la0 + .02 < la < la1 - .02): continue
        x, y = X(lo, la); r_ = (8, 11, 16)[k]; D.rectangle([x - r_, y - r_, x + r_, y + r_], fill=255) if k else D.ellipse([x - r_, y - r_, x + r_, y + r_], outline=255, width=4)
        if not s: continue
        z = (50, 62, 86)[k]; an, tx = ('rm', x - r_ - 12) if s in ('안둥', '양양', '속초', '승호리') and 0 else ('lm', x + r_ + 12); f = F(SERIF, z); Z.text((tx, y - 2), s, font=f, fill=255, anchor=an, stroke_width=7); D.text((tx, y - 2), s, font=f, fill=255, anchor=an)
    P = lerp(P, rgb('efe6cc'), cv2.GaussianBlur(np.asarray(HA.resize((W, HT), Image.LANCZOS), np.float32) / 255, (0, 0), 1.0) * .80); P = lerp(P, rgb('1c1814'), np.asarray(T.resize((W, HT), Image.LANCZOS), np.float32) / 255 * .90)
    # 높이. 지도 폭 10
    u = 10 / w; zz = np.zeros((HT, W), np.float32); zz[PAD:PAD + h, PAD:PAD + w] = gaussian_filter(hs, 2.1) / 1000 / km * u * ex; zz = np.where(zz > 0, zz + .010, 0); zz = gaussian_filter(zz, .8)
    # 닳은 자국. 솟은 데는 칠이 벗겨지고, 골에는 때가 낀다
    cv_ = gaussian_filter(zz, 2.2) - gaussian_filter(zz, 7); s_ = cv_.std() + 1e-6; nz = noise(HT, W, 60, 11); wear = ss(1.5, 3.6, cv_ / s_ + 2.2 * (nz - .5) * 2) * .42; P = lerp(P, rgb('efe9da'), wear); P *= (1 - .20 * ss(.8, 3.0, -cv_ / s_))[..., None]; P *= (.90 + .20 * noise(HT, W, 260, 5))[..., None]; st_ = ss(.70, .80, noise(HT, W, 330, 21)) * .10; P = P * (1 - st_[..., None] * np.array([.5, .8, 1.3], np.float32))
    D_, AO = light(zz.astype(np.float64), u, np.array([-1.2, -1.6, 6.2]), .55, 14, 14); AO = np.clip(AO, 0, 1) ** 1.35
    Y = P * (D_[..., None] * np.array([1.42, 1.22, .93], np.float32) * 1.28 + AO[..., None] * np.array([.115, .135, .18], np.float32)); Y = np.clip(Y * 1.02, 0, None); Y = Y / (1 + np.maximum(Y - .62, 0) * .55); E = np.clip(Y, 0, 1) ** (1 / 2.2)
    Image.fromarray((E * 255 + .5).astype(np.uint8)).save(f'{OUT}/mt_{name}.webp', quality=84, method=6); gw = 512; gh = int(round(gw * HT / W)); z8 = cv2.resize(zz, (gw, gh), interpolation=cv2.INTER_AREA); top = float(z8.max()); v = np.round(z8 / top * 4095).astype(np.int32); im = np.zeros((gh, gw, 3), np.uint8); im[..., 0] = v >> 4; im[..., 1] = (v & 15) * 16; Image.fromarray(im).save(f'{OUT}/mh_{name}.webp', lossless=True, method=6)
    J = {'w': W, 'h': HT, 'pad': PAD, 'lo': [lo0, lo1], 'la': [la0, la1], 'top': round(top, 4), 'km': round(km * w / 10, 3), 'gw': gw, 'gh': gh}; print(name, J, os.path.getsize(f'{OUT}/mt_{name}.webp') // 1024, 'KB', os.path.getsize(f'{OUT}/mh_{name}.webp') // 1024, 'KB', flush=True); return J
if __name__ == '__main__':
    f = f'{OUT}/maps.json'; J = json.load(open(f)) if os.path.exists(f) else {}
    for n in sys.argv[3:] or REG: J[n] = make(n)
    json.dump(J, open(f, 'w'))
