"""안둥(지금의 랑터우 비행장)에서 북쪽을 본 하늘금. 표고(Copernicus DEM GLO-30)로 산을, 그 앞에 포플러 줄과 지붕을 그린다
   python3 make_andong.py <DEM 폴더> <출력 폴더>
   카메라는 활주로 남쪽 끝, 높이 1.2m. 결과는 회색 그림 한 장에 네 칸을 세로로 쌓은 것: 해가 닿은 밝기 / 하늘빛 밝기 / 거리(300m × 2^(8v)) / 덮은 정도
     an_b.webp  망원.  방위 -2〜28도,  고도 -0.12〜1.78도, 1도에 90점
     an_a.webp  앞모습. 방위 -52〜36도, 고도 -0.4〜2.8도,  1도에 16점(초점 밖이라 거칠어도 된다)"""
import sys, math, numpy as np, rasterio
from PIL import Image, ImageDraw
D, OUT = sys.argv[1], sys.argv[2]; LA, LO, Y0 = 40.022, 124.286, 9.0; rng = np.random.default_rng(51)
def tile(la, lo):
    with rasterio.open(f'{D}/N{la}_00_E{lo}.tif') as r: return r.read(1).astype(np.float32)
P = 3600; T = np.vstack([tile(40, 124), tile(39, 124)]); KX = 111320 * math.cos(math.radians(LA)); KY = 111190.
def bil(A, y, x): i = np.clip(np.floor(y).astype(int), 0, A.shape[0] - 2); j = np.clip(np.floor(x).astype(int), 0, A.shape[1] - 2); a = np.clip(y - i, 0, 1); b = np.clip(x - j, 0, 1); return (A[i, j] * (1 - b) + A[i, j + 1] * b) * (1 - a) + (A[i + 1, j] * (1 - b) + A[i + 1, j + 1] * b) * a
gy, gx = np.gradient(T); GX, GY = gx / (KX / P), -gy / (KY / P)            # 동쪽, 북쪽으로 오르는 기울기
N = 1024; base = rng.random((N, N)).astype(np.float32)
def noise(x, y, s):                                                         # 값 잡음. s 는 한 칸(m)
    u, v = x / s, y / s; i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); q = lambda p, r: base[np.mod(r, N), np.mod(p, N)]
    return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b
fbm = lambda x, y, s, n=4: sum(noise(x + 91 * k, y - 57 * k, s / 2 ** k) * .5 ** k for k in range(n)) / sum(.5 ** k for k in range(n)); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
SA, SE = math.radians(128), math.radians(9.0); L = (math.sin(SA) * math.cos(SE), math.cos(SA) * math.cos(SE), math.sin(SE))
def world(E, Nn):                                                           # 땅의 높이와 색. E 동쪽, Nn 북쪽(m)
    y, x = (41 - (LA + Nn / KY)) * P, (LO + E / KX - 124) * P; h = bil(T, y, x) - Y0; sx, sy = bil(GX, y, x), bil(GY, y, x); slope = np.hypot(sx, sy)
    f = sm(.40, .60, fbm(E, Nn, 420) + .55 * np.clip(slope - .10, 0, .5) - .10 * sm(30, 0, h) + .12 * np.where(sy > 0, 1, -.4) * np.clip(slope * 3, 0, 1)) * sm(8, 34, h); d = noise(E, Nn, 17) * .6 + noise(E, Nn, 7) * .4
    h = h + f * (4 + 11 * d); nx, ny = -sx - f * (noise(E + 6, Nn, 13) - noise(E - 6, Nn, 13)) * 1.0, -sy - f * (noise(E, Nn + 6, 13) - noise(E, Nn - 6, 13)) * 1.0; k = 1 / np.sqrt(nx * nx + ny * ny + 1)
    south = np.clip(-(-sy) * 0 + np.clip(-sy, -1, 1) * 1.2, 0, 1); bare = (.74 - .30 * sm(.10, .45, slope) - .22 * south) * (.86 + .28 * fbm(E, Nn, 60, 3)); wood = .055 + .055 * d + .10 * noise(E, Nn, 60) ** 2
    al = bare * (1 - f) + wood * f; lit = np.clip((nx * L[0] + ny * L[1] + L[2]) * k, 0, 1); return h, al * lit / .5, al * (.62 + .38 * k) * (1 - .35 * f * (1 - d))
def hills(az0, az1, e0, e1, ppd, ss, r0=1500., r1=46000.):
    W, H = int(round((az1 - az0) * ppd)) * ss, int(round((e1 - e0) * ppd)) * ss; az = np.radians(az0 + (np.arange(W) + .5) / W * (az1 - az0)); sn, cs = np.sin(az), np.cos(az); top = np.full(W, 0, int); im = np.zeros((4, H, W), np.float32); r = r0; q = ppd * ss
    while r < r1:
        h, a, b = world(r * sn, r * cs); el = np.degrees(np.arctan2(h - r * r / (2 * 6371000 * 1.16) - 1.2, r)); n = np.clip(np.ceil((el - e0) * q).astype(int), 0, H); m = n > top
        if m.any():
            c = np.nonzero(m)[0]; g = max(0, math.log2(r / 300) / 8)
            for t in range(int((n[c] - top[c]).max())): k = c[top[c] + t < n[c]]; y = top[k] + t; im[0, y, k] = a[k]; im[1, y, k] = b[k]; im[2, y, k] = g; im[3, y, k] = 1
            top[c] = n[c]
        r *= 1 + .55 / q * .9 if r < 9000 else 1.0016
    return im                                                               # 행 0 이 아래
"""나무와 지붕. 이미 있는 겨울나무 그림(yy_t.webp)을 좁혀서 포플러로 쓴다"""
AT = np.asarray(Image.open(sys.argv[3] if len(sys.argv) > 3 else 'war/yy_t.webp').convert('L'), np.float32) / 255
def tree(k, w, h, flip): c = [AT[256 * i:256 * i + 256, 128 * k:128 * k + 128] for i in (0, 1)]; f = lambda a: np.asarray(Image.fromarray((a[:, ::-1] if flip else a).astype(np.float32)).resize((max(2, w), max(3, h)), Image.BOX if h < 256 else Image.BILINEAR)); a = f(c[0]); return np.clip(a * 1.05, 0, .86), f(c[0] * c[1]) / np.maximum(a, .02)
def put(im, x, y, a, s, amb, g):                                            # x 왼쪽, y 밑(행, 아래가 0)
    h, w = a.shape; x, y = int(x), int(y); X0, X1, Y0_, Y1 = max(0, x), min(im.shape[2], x + w), max(0, y), min(im.shape[1], y + h)
    if X1 <= X0 or Y1 <= Y0_: return
    q = lambda v: v[::-1][Y0_ - y:Y1 - y, X0 - x:X1 - x] if isinstance(v, np.ndarray) else v; A = q(a); R = im[:, Y0_:Y1, X0:X1]; c = R[3]
    for i, v in ((0, s), (1, amb)): R[i] = R[i] * (1 - A) + q(v) * A
    R[2] = np.where(A > .35, g, np.where(c > .02, R[2], g)); R[3] = c + (1 - c) * A
def near(im, az0, e0, ppd):
    code = lambda r: math.log2(r / 300) / 8; X = lambda az: (az - az0) * ppd; Yb = lambda r, h=0: (math.degrees(math.atan2(h - 1.2, r)) - e0) * ppd; m2 = lambda r, m: math.degrees(m / r) * ppd
    def row(r, a, b, step, h0, h1, kinds, thin, gap=.0, slope=0.):          # 거리 r 의 나무 줄
        az = a
        while az < b:
            rr = r * (1 + slope * (az - a)) * (1 + .01 * rng.normal()); az += math.degrees(step / rr) * (1 + .35 * rng.normal())
            if rng.random() < gap: continue
            h = rng.uniform(h0, h1); k = int(rng.choice(kinds)); H = int(m2(rr, h)); W = int(H * .5 * thin * rng.uniform(.85, 1.2)); A, s = tree(k, W, H, rng.random() < .5); put(im, X(az) - W / 2, Yb(rr, 0), A * .96, (.045 + .13 * s) * (1.1), .055 + .075 * s, code(rr))
    def roof(r, az, w, h, ridge):                                           # 눈 덮인 낮은 지붕
        W, HW, HR = max(2, int(m2(r, w))), max(1, int(m2(r, h))), max(1, int(m2(r, ridge))); a = np.ones((HW + HR, W), np.float32); s = np.zeros_like(a); b = np.zeros_like(a); yy = np.arange(HR)[:, None]; xx = np.abs(np.arange(W)[None] - (W - 1) / 2) / (W / 2); a[:HR] = (xx < .90 + .10 * yy / HR); s[:HR] = 1.05; b[:HR] = .70; s[HR:] = .11; b[HR:] = .10; put(im, X(az), Yb(r, 0), a, s, b, code(r))
    def pole(r, az, h): H, W = max(2, int(m2(r, h))), max(1, int(round(m2(r, .22)))); a = np.ones((H, W), np.float32) * min(1, m2(r, .22) / W); put(im, X(az), Yb(r, 0), a, .10, .06, code(r)); w = max(3, int(m2(r, 1.8))); t = max(1, int(round(m2(r, .12)))); put(im, X(az) - w / 2, Yb(r, h - .7), np.ones((t, w), np.float32) * .8, .10, .06, code(r))
    row(3300, -60, 40, 9, 8, 14, [6, 7, 6, 5], 1.0, .25); row(2350, -60, 40, 6.5, 11, 17, [5], .62, .12, .004)
    for az, r, w in ((-31, 2050, 34), (-22.5, 1900, 26), (-9, 2000, 30), (3.1, 1850, 30), (4.35, 1900, 22), (14.8, 1980, 38), (17.2, 1900, 24), (20.6, 1800, 34), (27, 1900, 30)): roof(r, az, w, 3.4, 2.4)
    for a in np.arange(-50, 36, 2.05): pole(1650 + 90 * math.sin(a), a + .2 * math.sin(a * 7), 8.5)
    row(1500, -50, -16, 5.6, 13, 18, [5], .52, .10, .004); row(1480, 5.6, 9.2, 5.4, 13, 18, [5], .50, .08); row(1420, 15.4, 36, 5.6, 13, 19, [5], .52, .10, -.003); row(1300, -14, 2.0, 24, 7, 10, [6, 7], 1.0, .3)
def make(name, az0, az1, e0, e1, ppd, ss, quality):
    im = hills(az0, az1, e0, e1, ppd, ss); near(im, az0, e0, ppd * ss); c = im[3].copy(); im[0] *= c; im[1] *= c; im[2] *= c; H, W = im.shape[1] // ss, im.shape[2] // ss; im = im.reshape(4, H, ss, W, ss).mean((2, 4)); a = np.maximum(im[3], 1e-3)
    for i in range(3):                                                      # 덮이지 않은 곳에는 바로 아래 값을 늘려서, 가장자리의 색이 새지 않게
        v = im[i] / a; e = im[3] < .02; last = np.zeros(W)
        for y in range(H): last = np.where(e[y], last, v[y]); v[y] = np.where(e[y], last, v[y])
        im[i] = v
    im[0] = np.sqrt(np.clip(im[0] / 1.5, 0, 1)); im[1] = np.sqrt(np.clip(im[1], 0, 1)); A = np.vstack([im[i][::-1] for i in range(4)]); Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype(np.uint8)).convert('RGB').save(f'{OUT}/{name}.webp', quality=quality, method=6); print(name, W, H); return im
if __name__ == '__main__':
    make('an_b', -2, 28, -.12, 1.78, 90, 2, 88); make('an_a', -52, 36, -.4, 2.8, 16, 4, 90)
