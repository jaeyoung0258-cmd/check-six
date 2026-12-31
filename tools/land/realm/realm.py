"""실제 높이와 위성 사진으로 임무의 땅을 굽는다. python3 realm.py 지역 계절 시각
 지역: 가운데 위도 경도, 가로 축척 S(작을수록 산이 붙는다), 세로 VZ. 계절: 위성 사진 한 장. 시각: 해의 방위와 높이
 내보내는 것(war/): <지역>_h.png 가까운 높이 1024²(20m)  <지역>_f.png 먼 높이 1024²(120m)   <계절>_a.webp 가까운 땅빛 2048²(10m)  <계절>_b.webp 먼 땅빛 1024²(120m)  <계절>_m.webp 나무, 물, 논밭   <시각>_l.webp, <시각>_k.webp 해가 드는 곳, 하늘이 보이는 만큼, 되비친 빛"""
import numpy as np, math, os, sys, time, json, numba as nb
from scipy.ndimage import gaussian_filter, map_coordinates, zoom, distance_transform_edt, binary_opening, binary_closing, median_filter
from PIL import Image
sys.path.insert(0, '/home/claude/work/realm'); from s2 import *
W = '/home/claude/work/realm/'; OUT = '/home/claude/check-six/war/'
LAND = {'east': dict(at=(38.720, 128.262), S=.80, VZ=1.30, ref='east_oct'), 'dae': dict(at=(39.375, 125.965), S=.80, VZ=1.9, ref='dae_jul'), 'sun': dict(at=(39.000, 126.115), S=.80, VZ=1.8, ref='sun_win')}
SEASON = {'dae_apr': dict(land='dae', id='S2B_51SYD_20250429_0_L2A', kind='spring', az=149, el=62), 'dae_jul': dict(land='dae', id='S2A_51SYD_20220907_0_L2A', kind='green', az=153, el=54), 'sun_win': dict(land='sun', id='S2A_51SYD_20230105_0_L2A', kind='snow', az=163, el=26), 'east_win': dict(land='east', id='S2A_52SDH_20211228_0_L2A', kind='snow'), 'east_jun': dict(land='east', id='S2A_52SDH_20190602_1_L2A', kind='green'), 'east_oct': dict(land='east', id='S2B_52SDH_20211024_0_L2A', kind='red'), 'east_aug': dict(land='east', id='S2B_52SDH_20230616_0_L2A', kind='green')}
CN, CP, FN_, FP = 1024, 20., 1024, 120.      # 가까운 높이, 먼 높이. 게임 m
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, k: a + (b - a) * k
def grids(L): return {'c': Grid(*L['at'], CN * CP / 2 / L['S'], CP / L['S']), 'a': Grid(*L['at'], CN * CP / 2 / L['S'], CP / 2 / L['S']), 'f': Grid(*L['at'], FN_ * FP / 2 / L['S'], FP / L['S'])}
def cache(name, f):
    p = W + 'cache/' + name + '.npy'; os.makedirs(W + 'cache', exist_ok=True)
    if os.path.exists(p): return np.load(p)
    t = time.time(); a = f(); np.save(p, a.astype(np.float32) if a.dtype == np.float64 else a); print(name, a.shape, round(time.time() - t), 's', flush=True); return a
def heights(land):
    L = LAND[land]; G = grids(L); h = cache(land + '_dem', lambda: dem(G['c'], Resampling.cubic)); f = cache(land + '_demf', lambda: dem(G['f'], Resampling.average)); return G, np.maximum(h, 0) * L['VZ'], np.maximum(f, 0) * L['VZ']
def pictures(sea):
    q = SEASON[sea]; G = grids(LAND[q['land']]); A = {n: cache(f'{sea}_{n}', lambda n=n: bands(q['id'], G['a'], (n,), Resampling.average)[n]) for n in ('red', 'green', 'blue', 'nir', 'swir')}; F = {n: cache(f'{sea}_f_{n}', lambda n=n: bands(q['id'], G['f'], (n,), Resampling.average)[n]) for n in ('red', 'green', 'blue', 'nir', 'swir')}; return A, F
# ---------- 빛 ----------
@nb.njit(cache=True)
def samp(H, x, y):
    n, m = H.shape
    if x < 0 or y < 0 or x > m - 1.001 or y > n - 1.001: return -1e9
    j = int(x); i = int(y); u = x - j; v = y - i; return (H[i, j] * (1 - u) + H[i, j + 1] * u) * (1 - v) + (H[i + 1, j] * (1 - u) + H[i + 1, j + 1] * u) * v
@nb.njit(parallel=True, cache=True)
def horizon(Hn, cn, Hf, cf, ax, ay, reach):      # 해 쪽으로 가장 높은 각의 탄젠트
    n, m = Hn.shape; nf = Hf.shape[0]; O = np.zeros((n, m), np.float32)
    for i in nb.prange(n):
        for j in range(m):
            h0 = Hn[i, j] + 2.; b = -1.; s = 1.
            while s * cn < reach:
                x = j + ax * s; y = i + ay * s; h = samp(Hn, x, y); D = s * cn
                if h < -1e8: h = samp(Hf, (x + .5 - m / 2) * cn / cf + nf / 2 - .5, (y + .5 - n / 2) * cn / cf + nf / 2 - .5)
                if h > -1e8:
                    g = (h - h0 - D * D / 12742000.) / D
                    if g > b: b = g
                s += max(1., s * .02)
            O[i, j] = b
    return O
@nb.njit(parallel=True, cache=True)
def skyview(H, c, nd, reach):
    n, m = H.shape; O = np.zeros((n, m), np.float32)
    for i in nb.prange(n):
        for j in range(m):
            t = 0.
            for d in range(nd):
                a = 2 * math.pi * (d + .5) / nd; ax = math.cos(a); ay = math.sin(a); b = 0.; s = 1.
                while s * c < reach:
                    h = samp(H, j + ax * s, i + ay * s)
                    if h < -1e8: break
                    g = (h - H[i, j] - 1.) / (s * c)
                    if g > b: b = g
                    s += max(1., s * .12)
                t += 1. / (1. + b * b)
            O[i, j] = t / nd
    return O
def normals(H, c): gz, gx = np.gradient(H, c); k = 1 / np.sqrt(1 + gx * gx + gz * gz); return -gx * k, k, -gz * k
def bake(H, c, Hf, cf, az, el, soft):
    a, e = math.radians(az), math.radians(el); S = (math.sin(a) * math.cos(e), math.sin(e), -math.cos(a) * math.cos(e)); ch = math.hypot(S[0], S[2]); T = horizon(H, c, Hf, cf, S[0] / ch, S[2] / ch, 40000.); sun = np.clip((math.tan(e) - T) / soft + .5, 0, 1); sv = skyview(H, c, 16, 6000.); nx, ny, nz = normals(H, c); nl = np.clip(nx * S[0] + ny * S[1] + nz * S[2], 0, 1); return sun, sv, nl * sun
def light(land, name, az, el, soft=.03):
    G, h, f = heights(land); f2 = f.copy(); sun, sv, l = bake(h, CP, f, FP, az, el, soft); r = gaussian_filter(l, 260 / CP) * (1.35 - sv) * 1.6; save3(np.stack([sun, sv, np.clip(r, 0, 1)], -1), name + '_l', 88); sun, sv, l = bake(f, FP, f, FP, az, el, soft); r = gaussian_filter(l, 260 / FP) * (1.35 - sv) * 1.6; save3(np.stack([sun, sv, np.clip(r, 0, 1)], -1), name + '_k', 88)
def save3(a, name, q): p = OUT + name + '.webp'; Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(p, 'WEBP', quality=q, method=6); print(name, a.shape, os.path.getsize(p) // 1024, 'KB', flush=True)
def save16(a, name, step): p = OUT + name + '.png'; import cv2; cv2.imwrite(p, np.clip(a / step + .5, 0, 65535).astype(np.uint16), [cv2.IMWRITE_PNG_COMPRESSION, 9]); print(name, a.shape, os.path.getsize(p) // 1024, 'KB', flush=True)
if __name__ == '__main__':
    t = time.time(); G, h, f = heights('east'); print('높이', h.min(), h.max(), f.max(), round(time.time() - t)); A, F = pictures('east_win'); print({k: (round(float(np.nanpercentile(v, 5)), 3), round(float(np.nanpercentile(v, 50)), 3), round(float(np.nanpercentile(v, 95)), 3)) for k, v in A.items()}, round(time.time() - t))
    im = np.stack([A['red'], A['green'], A['blue']], -1); Image.fromarray((np.clip(im / .9, 0, 1) ** (1 / 1.8) * 255).astype(np.uint8)).resize((1400, 1400)).save('/home/claude/work/out/r_raw.jpg', quality=88)
