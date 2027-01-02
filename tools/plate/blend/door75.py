"""2편의 바퀴 덮개 안쪽. 보고서에서 지워진 격추 수만큼 정비사가 붉은 별을 그린다
   <bpy 가 든 python> door75.py low|mid|final <나갈 곳> [a,b]          door_a.exr(별 없음) door_b.exr(별 48개) stars.npz
                                                                     [c]   door_c.exr(오징어 48마리. 배를 가라앉힌 표시) squids.npz
                                                                     [d]   door_d.exr(두더지 48마리. 그 미그를 떨어뜨린 표시) moles.npz
   <bpy 가 든 python> door75.py low|mid|final <나갈 곳> pack:<war 폴더> [a,b,c,d]   구운 것을 p_door_a.webp p_door_b.webp p_door_t.png p_door_c.webp p_door_s.png p_door_d.webp p_door_m.png 로
   좌표는 미터. x 오른쪽(꼬리 쪽), y 위, z 보는 쪽. 덮개 면이 z=0. 별의 자리는 door.js 의 spotOf 와 같은 식이라, 고치면 둘 다 고친다"""
from kit import *
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt, zoom
from PIL import Image, ImageDraw, ImageFont
q = (sys.argv[1:] or ['low'])[0]; OUT = (sys.argv[2:] or ['/tmp/door'])[0]; only = sys.argv[3].split(',') if len(sys.argv) > 3 else ['a', 'b']; SPP, WD = {'low': (24, 900), 'mid': (64, 1400), 'final': (112, 2240)}[q]; HT = WD // 2
X0, X1, Y0, Y1 = -.64, .50, -.24, .30; PX = {'low': 2200, 'mid': 3400, 'final': 5200}[q]; NX, NY = int((X1 - X0) * PX), int((Y1 - Y0) * PX); N = 48
CAM = np.array([.045, .036, .96]); AIM = np.array([.040, .030, 0.]); FOVY = 2 * math.degrees(math.atan(.212 / .96))
h_ = lambda i, k: (lambda v: v - math.floor(v))(math.sin(i * 12.9898 + k * 78.233 + 1.7) * 43758.5453)
def star(i): return -.135 + .0435 * (i % 12) + (h_(i, 1) - .5) * .004, .130 - .047 * (i // 12) + (h_(i, 2) - .5) * .004, .0172 * (.94 + .12 * h_(i, 4)), (h_(i, 3) - .5) * .22
gx = (np.arange(NX) + .5) / PX + X0; gy = (np.arange(NY) + .5) / PX + Y0; X, Y = np.meshgrid(gx.astype(np.float32), gy.astype(np.float32))      # 행 0 이 아래
R_ = np.random.default_rng(1975)
# ---------- 덮개의 모양 ----------
def edge_pts(n=14):
    """바깥선. 왼쪽은 화면 밖까지, 오른쪽 아래는 비스듬히 잘린다"""
    C = [(-.62, -.178), (.300, -.172), (.424, -.050), (.436, .285), (-.62, .285)]; r = [.01, .05, .045, .03, .01]; P = []
    for i, c in enumerate(C):
        a = np.array(C[i - 1]) - c; b = np.array(C[(i + 1) % len(C)]) - c; a /= np.linalg.norm(a); b /= np.linalg.norm(b); th = math.acos(a @ b); t = r[i] / math.tan(th / 2); m = (a + b) / np.linalg.norm(a + b); o = np.array(c) + m * r[i] / math.sin(th / 2); p0, p1 = np.array(c) + a * t - o, np.array(c) + b * t - o; w = math.acos(np.clip(p0 @ p1 / r[i] ** 2, -1, 1))
        for k in range(n + 1): u = k / n; P.append(o + (p0 * math.sin((1 - u) * w) + p1 * math.sin(u * w)) / math.sin(w))
    return np.array(P)
EDGE = edge_pts()
def inside():
    """바깥선에서 안쪽으로 들어온 거리"""
    k = 4; w, h = NX // k, NY // k; im = Image.new('L', (w, h), 0); ImageDraw.Draw(im).polygon([((x - X0) * PX / k, (y - Y0) * PX / k) for x, y in EDGE], fill=255); d = distance_transform_edt(np.asarray(im) > 127) * k / PX; return zoom(d.astype(np.float32), (NY / h, NX / w), order=1)[:NY, :NX]
RIBS = [(.206, .030), (-.064, .030)]      # 가로로 덧댄 보강재의 높이와 폭
def rivets():
    L = []
    for y, w in RIBS:
        for s in (-1, 1): L += [(x, y + s * (w / 2 + .009)) for x in np.arange(-.62, .42, .0235)]
    for x in (-.190, .1042, .392): L += [(x, y) for y in np.arange(-.030, .178, .0232)]
    L += [(x, -.100 - .001 * 0) for x in np.arange(-.60, .33, .047)] + [(x, -.148) for x in np.arange(-.60, .30, .0235)]
    return L
def bake():
    """색(선형), 거칠기, 높이(mm)"""
    D = inside(); red = sm(.0205, .0200, D + .0009 * noise(X, Y, .012, 3)) * (X > -.60); base = np.array([.640, .632, .590], np.float32); f1 = fbm(X, Y, .22, 11, 4).astype(np.float32); f2 = fbm(X, Y, .035, 21, 4).astype(np.float32); f3 = fbm(X, Y, .0045, 31, 3).astype(np.float32); A = base * (1 + .030 * f1 + .016 * f2)[..., None]; A = A * (1 - .05 * np.clip(f1 + .3, 0, 1)[..., None] * np.array([.2, .5, 1.3]))
    A = A * (1 - red[..., None]) + np.array([.43, .026, .020]) * (1 + .06 * f2)[..., None] * red[..., None]; H = .16 * f1 + .010 * f2 + .006 * f3; rough = .34 + .05 * f2 + .02 * f3
    # 칠이 두껍게 흐른 자국(롤러와 붓)
    H += .012 * noise(X, Y * 7, .010, 41) * sm(.1, .5, f1)
    # 리벳
    G_ = np.zeros_like(X)
    for (x, y) in rivets():
        r0 = .0058; i0, i1 = int((x - r0 - X0) * PX), int((x + r0 - X0) * PX) + 1; j0, j1 = int((y - r0 - Y0) * PX), int((y + r0 - Y0) * PX) + 1
        if i0 < 0 or j0 < 0 or i1 > NX or j1 > NY: continue
        x += R_.normal(0, .0003); y += R_.normal(0, .0003); s = (slice(j0, j1), slice(i0, i1)); r = np.hypot(X[s] - x, Y[s] - y); H[s] += 1.05 * np.sqrt(np.clip(1 - (r / .0034) ** 2, 0, 1)) ** .8 - .10 * np.exp(-((r - .0037) / .0005) ** 2); G_[s] = np.maximum(G_[s], .55 * np.exp(-((r - .0037) / .0008) ** 2) * R_.uniform(.5, 1.1)); k = R_.random()
        if k < .10: c = (r < .0030 * R_.uniform(.5, 1)) & (f3[s] > -.2); A[s][c] = [.42, .42, .40]; rough[s][c] = .3
    # 때. 보강재 둘레와 아래쪽, 흘러내린 자국
    for y, w in RIBS: G_ = np.maximum(G_, .42 * np.exp(-np.clip(np.abs(Y - y) - w / 2, 0, 1) / .006) * (.6 + .4 * sm(-.6, .9, f2)))
    G_ = np.maximum(G_, .30 * sm(.030, .0, D) * sm(-.5, 1., f2)); drip = np.zeros_like(X)
    for k in range(34):
        x = R_.uniform(-.6, .42); y = R_.choice([.190, .188, -.082, .17]); L = R_.uniform(.02, .15); w = R_.uniform(.0008, .0030); xx = X - x - .0016 * noise(Y, Y * 0 + k, .03, 51 + k % 7); drip = np.maximum(drip, R_.uniform(.10, .42) * np.exp(-(xx / w) ** 2) * sm(0, .004, y - Y) * (1 - sm(.3, 1., (y - Y) / L)))
    hyd = np.zeros_like(X)
    for x, y, L, w, k in [(.268, .186, .30, .0065, .75), (.2745, .186, .17, .0030, .8), (-.226, .186, .24, .005, .7)]: xx = X - x - .004 * noise(Y, Y * 0 + 3, .06, 61) - .0010 * noise(Y, Y * 0, .012, 62); hyd = np.maximum(hyd, k * np.exp(-(xx / (w * (1 + .5 * noise(Y, Y * 0, .04, 63)))) ** 2) * sm(0, .004, y - Y) * (1 - sm(.2, 1., (y - Y) / L)))
    soil = (.34 * sm(-.3, 1.3, f1 + .35 * f2) + .30 * sm(.16, -.02, np.abs(Y - .07)) * 0 + .42 * sm(-.02, -.17, Y) + .30 * sm(.02, -.30, X + .16)) * (.75 + .25 * f2); A = A * (1 - np.clip(soil, 0, .7)[..., None] * np.array([.42, .46, .54])) * (1 - G_[..., None] * np.array([.66, .72, .80])) * (1 - drip[..., None] * np.array([.42, .48, .58])) * (1 - hyd[..., None] * np.array([.16, .44, .62])); rough = rough * (1 - .45 * hyd) + .16 * G_
    # 긁힌 자국과 벗겨진 칠
    im = Image.new('L', (NX // 2, NY // 2), 0); d = ImageDraw.Draw(im)
    for k in range(150):
        x, y = R_.uniform(X0, X1), R_.uniform(Y0, Y1); a = R_.normal(.1, .5) if R_.random() < .7 else R_.uniform(0, 3.1); L = R_.gamma(1.6, .016); P = [((x + math.cos(a) * L * t - X0) * PX / 2, (y + math.sin(a) * L * t + .002 * math.sin(t * 3 + k) - Y0) * PX / 2) for t in np.linspace(0, 1, 9)]; d.line(P, fill=int(R_.uniform(50, 190)), width=1 if R_.random() < .8 else 2)
    S = zoom(gaussian_filter(np.asarray(im, np.float32) / 255, .5), 2, order=1); S = np.pad(S, ((0, max(0, NY - S.shape[0])), (0, max(0, NX - S.shape[1]))))[:NY, :NX]; H -= .035 * S; A = A * (1 - .30 * S[..., None])
    chip = sm(.55, .72, f3 * .55 + fbm(X, Y, .012, 71, 3) * .75 + 1.5 * sm(.010, .0, D) + .55 * G_ - .95); A = A * (1 - chip[..., None]) + np.array([.30, .33, .10]) * (.9 + .2 * f3)[..., None] * chip[..., None]; H -= .07 * chip; rough = rough * (1 - chip) + .62 * chip; core = sm(.80, .95, f3 * .55 + fbm(X, Y, .012, 71, 3) * .75 + 1.5 * sm(.007, .0, D) + .55 * G_ - .95); A = A * (1 - core[..., None]) + np.array([.46, .46, .45]) * core[..., None]
    # 스텐실
    def text(s, x, y, size, c, k=.86):
        f = ImageFont.truetype(FONT, int(size * PX)); w, h = [int(v) for v in f.getbbox(s)[2:]]; t = Image.new('L', (w + 8, h + 8), 0); ImageDraw.Draw(t).text((4, 4), s, 255, f); t = np.asarray(t.resize((int((w + 8) * .78), h + 8), Image.LANCZOS), np.float32)[::-1] / 255; i, j = int((x - X0) * PX), int((y - Y0) * PX); t = t[:max(0, NY - j), :max(0, NX - i)]; s_ = (slice(j, j + t.shape[0]), slice(i, i + t.shape[1])); m = gaussian_filter(t, .8) * k * sm(1.5, .6, f3[s_] + .5 * f2[s_]); A[s_] = A[s_] * (1 - m[..., None]) + np.array(c) * m[..., None]; H[s_] += .02 * m
    text('KEEP CLEAR', .158, -.120, .0175, [.36, .020, .016]); text('DOOR CLOSES WITH HYD PRESS', .158, -.1365, .0074, [.03, .03, .03])
    return np.clip(A, .004, .9).astype(np.float32), np.clip(rough, .12, .9).astype(np.float32), H.astype(np.float32)
FONT = next(p for p in ['/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf', '/tmp/door/font.ttf'] if os.path.exists(p))
def stars():
    """별 마흔여덟. 덮은 정도, 높이(mm), 몇째 별인지, 별 안에서 칠해지는 때. 한 별은 가운데에서 끝으로 다섯 번 긋는다"""
    M = np.zeros_like(X); H = np.zeros_like(X); I = np.zeros(X.shape, np.uint8); T = np.zeros_like(X); K = np.zeros_like(X)
    for i in range(N):
        x, y, R, a = star(i); r = R * 1.5; i0, i1 = int((x - r - X0) * PX), int((x + r - X0) * PX); j0, j1 = int((y - r - Y0) * PX), int((y + r - Y0) * PX); s = (slice(j0, j1), slice(i0, i1)); u = (X[s] - x) / R; v = (Y[s] - y) / R; wob = 7.3 * i; u1 = u + .050 * noise(u + wob, v, .8, 81) + .012 * noise(u + wob, v, .12, 82); v1 = v + .050 * noise(u, v + wob, .8, 83) + .012 * noise(u, v + wob, .12, 84)
        g = np.arctan2(u1, v1) - a; rr = np.hypot(u1, v1); j = np.round(g / (2 * math.pi / 5)).astype(int); da = g - j * 2 * math.pi / 5; s_ = rr * np.cos(da); c = rr * np.sin(da); j = j % 5      # s_ 팔의 축을 따라, c 가로로
        e = np.array([0.382 * math.cos(math.pi / 5), .382 * math.sin(math.pi / 5)]); k = e[1] / (1 - e[0]); d = (k * (1 - s_) - np.abs(c)) / math.sqrt(1 + k * k); d = np.minimum(d, .5)      # 가장자리까지의 거리
        bris = sm(.35, 1., s_) * np.clip(noise(c * 26 + j * 9 + wob, s_ * .8 + i, 1., 85), 0, 1) * .05; d = d - bris; aa = 1.2 / PX / R; m = sm(-aa, aa, d); st = noise(c * 17 + j * 5.1 + wob, s_ * 1.1 + i * 1.7, 1., 86) * .6 + noise(c * 41 + j * 3.3, s_ * 2 + i, 1., 87) * .4; bead = np.exp(-((d - .035) / .028) ** 2); seam_ = np.exp(-(np.abs(da) * rr - math.pi / 5 * 0) ** 2 * 0)
        h = m * (.085 + .050 * st + .075 * bead + .03 * np.exp(-(s_ - .96) ** 2 / .012)); order = np.array([0, 3, 1, 4, 2])[j]; t = (order + .80 * np.clip(s_, 0, 1)) / 5
        for w in range(1 + int(h_(i, 7) * 3)): an = h_(i, 20 + w) * 6.3; rd = 1.05 + .35 * h_(i, 30 + w); qd = np.hypot(u - math.cos(an) * rd, v - math.sin(an) * rd); rs = .022 + .034 * h_(i, 40 + w); mm = sm(rs + aa, rs - aa, qd); m = np.maximum(m, mm); h = np.maximum(h, .10 * np.sqrt(np.clip(1 - (qd / rs) ** 2, 0, 1))); t = np.where(mm > .01, (w + .9) / 5, t)
        b = m > M[s]; M[s] = np.where(b, m, M[s]); H[s] = np.where(b, h, H[s]); I[s] = np.where(m > .002, i, I[s]); T[s] = np.where(m > .002, t, T[s]); K[s] = np.where(b, np.clip(.5 + .5 * st, 0, 1), K[s])
    return M, H, I, T, K
def squids():
    """먹으로 그린 오징어 마흔여덟. 자리는 별과 같다. 몸통, 지느러미, 머리, 다리 차례로 긋는다"""
    M = np.zeros_like(X); H = np.zeros_like(X); I = np.zeros(X.shape, np.uint8); T = np.zeros_like(X); K = np.zeros_like(X)
    for i in range(N):
        x, y, R, a = star(i); a = a * .8 + (h_(i, 51) - .5) * .30; R *= 1.06; r = R * 1.5; i0, i1 = int((x - r - X0) * PX), int((x + r - X0) * PX); j0, j1 = int((y - r - Y0) * PX), int((y + r - Y0) * PX); s = (slice(j0, j1), slice(i0, i1)); u0 = (X[s] - x) / R; v0 = (Y[s] - y) / R; wob = 5.1 * i + 2; u = u0 * math.cos(a) + v0 * math.sin(a); v = -u0 * math.sin(a) + v0 * math.cos(a)
        u = u + .034 * noise(u + wob, v, .7, 81) + .012 * noise(u + wob, v, .12, 82); v = v + .034 * noise(u, v + wob, .7, 83) + .012 * noise(u, v + wob, .12, 84); aa = 1.2 / PX / R; L = []      # [가장자리까지의 거리, 그리기 시작하는 때, 끝나는 때, 그 안의 차례(0~1)]
        q = np.clip((1.04 - v) / 1.06, 0, 1); wd = .310 * (1 - (1 - q) ** 1.7) ** .9 * (1 - .24 * sm(.62, 1., q)); L.append([np.where((v < 1.04) & (v > -.06), wd - np.abs(u), -.2), 0, .42, q])
        w1 = .64 * np.clip(1 - np.abs(v - .64) / np.where(v > .64, .40, .22), 0, 1) ** .82 - .02; L.append([np.where(w1 > 0, (w1 - np.abs(u)) * .62, -.2), .42, .60, np.clip(np.abs(u) / .66, 0, 1)])
        L.append([.155 - np.hypot(u * .78, v + .135), .60, .66, np.clip(u + .5, 0, 1)])
        for k in range(8):
            z = k - 3.5; lg = (.96 + .10 * h_(i, 60 + k)) if k in (0, 7) else .58 + .16 * h_(i, 60 + k); t = np.clip((-.22 - v) / lg, 0, 1); cx = z * (.042 + .088 * t) + .045 * np.sin(t * 5.2 + k * 1.9 + i) * t; th = (.034 if k in (0, 7) else .043) * (1 - .42 * t); d = np.where((v < -.20) & (v > -.22 - lg), th - np.abs(u - cx), -.2)
            if k in (0, 7): d = np.maximum(d, .060 - np.hypot((u - (z * .130 + .045 * math.sin(5.2 + k * 1.9 + i))), (v + .22 + lg) * .62))
            L.append([d, .66 + .042 * k, .70 + .042 * k, t])
        st = noise(u * 15 + wob, v * 1.4, 1., 86) * .6 + noise(u * 38 + wob, v * 2.2 + i, 1., 87) * .4; m = np.zeros_like(u); t = np.zeros_like(u); D_ = np.full_like(u, -1.)
        for d, a0, a1, p in L: d = d - np.clip(noise(u * 24 + wob, v * .9 + i, 1., 85), 0, 1) * .016; mm = sm(-aa, aa, d); t = np.where(mm > m, a0 + (a1 - a0) * p, t); m = np.maximum(m, mm); D_ = np.maximum(D_, d)
        for z in (-1, 1): eye = sm(.040 + aa, .040 - aa, np.hypot(u - .070 * z, v + .135)); m = m * (1 - eye * .96)
        h = m * (.050 + .030 * st + .05 * np.exp(-((D_ - .03) / .025) ** 2))
        for w in range(2 + int(h_(i, 7) * 4)): an = h_(i, 20 + w) * 6.3; rd = 1.0 + .42 * h_(i, 30 + w); qd = np.hypot(u0 - math.cos(an) * rd, v0 - math.sin(an) * rd); rs = .018 + .040 * h_(i, 40 + w) ** 2; mm = sm(rs + aa, rs - aa, qd); m = np.maximum(m, mm); t = np.where(mm > .01, (w + 1) / 7, t)
        b = m > M[s]; M[s] = np.where(b, m, M[s]); H[s] = np.where(b, h, H[s]); I[s] = np.where(m > .002, i, I[s]); T[s] = np.where(m > .002, np.clip(t, 0, 1), T[s]); K[s] = np.where(b, np.clip(.5 + .5 * st, 0, 1), K[s])
    return M, H, I, T, K
def moles():
    """두더지 마흔여덟. 몸은 오징어를 그리던 먹, 코와 앞발은 별을 그리던 붉은 칠. 몸통, 앞발, 눈, 코, 흙더미 차례로 긋고 수염은 맨 끝(.86 부터)에 긋는다. K 가 2 보다 크면 붉은 칠"""
    M = np.zeros_like(X); H = np.zeros_like(X); I = np.zeros(X.shape, np.uint8); T = np.zeros_like(X); K = np.zeros_like(X)
    for i in range(N):
        x, y, R, a = star(i); a = a * .5; R *= 1.10; r = R * 1.5; i0, i1 = int((x - r - X0) * PX), int((x + r - X0) * PX); j0, j1 = int((y - r - Y0) * PX), int((y + r - Y0) * PX); s = (slice(j0, j1), slice(i0, i1)); u0 = (X[s] - x) / R; v0 = (Y[s] - y) / R; wob = 6.7 * i + 4; u = u0 * math.cos(a) + v0 * math.sin(a); v = -u0 * math.sin(a) + v0 * math.cos(a)
        u = u + .026 * noise(u + wob, v, .7, 81) + .010 * noise(u + wob, v, .12, 82); v = v + .026 * noise(u, v + wob, .7, 83) + .010 * noise(u, v + wob, .12, 84); aa = 1.2 / PX / R; L = []      # [가장자리까지의 거리, 시작, 끝, 그 안의 차례, 붉은가]
        seg = lambda ax, ay, bx, by, w: (lambda t: (w - np.hypot(u - (ax + (bx - ax) * t), v - (ay + (by - ay) * t)), t))(np.clip(((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1))
        # 몸통. 땅에서 쑥 나온 종 모양
        q = np.clip((.94 - v) / 1.50, 0, 1); wd = .60 * np.sqrt(np.clip(1 - (1 - q) ** 2.3, 0, 1)) * (1 + .10 * sm(.5, 1., q)); L.append([np.where((v < .94) & (v > -.56), np.minimum(wd - np.abs(u), v + .56), -.2), 0, .36, q, 0])
        # 흙더미. 짧게 튀긴 붓 자국
        for k in range(9): z = (k - 4) / 4; d, t = seg(z * .92 - .10, -.66 - .05 * abs(z) + .05 * h_(i, 70 + k), z * .92 + .10, -.70 - .05 * abs(z) + .05 * h_(i, 80 + k), .062 - .02 * abs(z)); L.append([d, .74 + .012 * k, .76 + .012 * k, t, 0])
        m = np.zeros_like(u); t = np.zeros_like(u); red = np.zeros_like(u); D_ = np.full_like(u, -1.)
        def lay(d, a0, a1, p, c):
            nonlocal m, t, red, D_
            d = d - np.clip(noise(u * 22 + wob, v * 1.2 + i, 1., 85), 0, 1) * .014; mm = sm(-aa, aa, d); t = np.where(mm > .02, a0 + (a1 - a0) * p, t); red = np.where(mm > .5, c, red); m = np.maximum(m, mm); D_ = np.where(mm > .02, d, D_)
        def cut(d): nonlocal m; m = m * (1 - sm(-aa, aa, d) * .97)
        for q_ in L: lay(*q_)
        # 얼굴. 눈과 주둥이 둘레는 덮개 바탕을 남긴다
        for z in (-1, 1): cut(.092 - np.hypot(u - z * .215, v - .52)); lay(.046 - np.hypot(u - z * .200, v - .505), .56, .58, np.zeros_like(u), 0)
        cut(.235 - np.hypot(u * .88, v - .20)); lay(.165 - np.hypot(u * .84, (v - .215) * 1.06), .58, .68, np.clip(u * 2 + .5, 0, 1), 1)
        # 앞발. 넓적한 손바닥과 발톱 넷
        for z in (-1, 1):
            cx, cy = z * .67, -.20; cut(.235 - np.hypot((u - cx) * .92, v - cy)); lay(.180 - np.hypot((u - cx) * .90, v - cy), .38 if z < 0 else .47, .43 if z < 0 else .52, np.clip((v + .4) * 1.6, 0, 1), 1)
            for k in range(4): an = math.radians(90 - z * (-14 + 31 * k)); d, tt = seg(cx + .15 * math.cos(an), cy + .15 * math.sin(an), cx + .35 * math.cos(an), cy + .35 * math.sin(an), .056); lay(d - .024 * tt, (.43 if z < 0 else .52) + .008 * k, (.44 if z < 0 else .53) + .008 * k, tt, 1)
        # 수염. 볼 옆에서 밖으로 세 가닥씩
        wh = np.zeros_like(u); tw = np.zeros_like(u)
        for z in (-1, 1):
            for k in range(3): d, tt = seg(z * (.545 - .035 * k), .27 + .115 * k, z * (1.06 + .06 * h_(i, 90 + k + 3 * (z > 0)) - .05 * k), .27 + .20 * k + .05 * h_(i, 95 + k), .034); d = d - .014 * tt - .05 * np.clip(noise(tt * 3 + k, v * 0 + i, 1., 88), 0, 1) ** 2 * tt; mm = sm(-aa, aa, d); j = 2 - k + (3 if z > 0 else 0); wh = np.maximum(wh, mm); tw = np.where(mm > .01, .865 + .0225 * (j + tt * .9), tw)
        st = noise(u * 15 + wob, v * 1.4, 1., 86) * .6 + noise(u * 38 + wob, v * 2.2 + i, 1., 87) * .4; h = m * (.055 + .030 * st + .05 * np.exp(-((D_ - .03) / .025) ** 2)); c = np.clip(.5 + .5 * st, 0, 1) + 4 * (red > .5)
        on = wh > m; c = np.where(on, np.clip(.5 + .5 * st, 0, 1), c); t = np.where(on, tw, t); m = np.maximum(m, wh); h = np.maximum(h, wh * .07)
        for w in range(1 + int(h_(i, 7) * 3)): an = h_(i, 20 + w) * 6.3; rd = 1.06 + .36 * h_(i, 30 + w); qd = np.hypot(u0 - math.cos(an) * rd, v0 - math.sin(an) * rd); rs = .016 + .034 * h_(i, 40 + w) ** 2; mm = sm(rs + aa, rs - aa, qd); m = np.maximum(m, mm); t = np.where(mm > .01, (w + 1) / 7, t)
        b = m > M[s]; M[s] = np.where(b, m, M[s]); H[s] = np.where(b, h, H[s]); I[s] = np.where(m > .002, i, I[s]); T[s] = np.where(m > .002, np.clip(t, 0, 1), T[s]); K[s] = np.where(b, c, K[s])
    return M, H, I, T, K
# ---------- 장면 ----------
def image(name, A):      # 행 0 이 아래
    h, w = A.shape[:2]; im = bpy.data.images.new(name, w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; px = np.ones((h, w, 4), np.float32); px[..., :3] = A if A.ndim == 3 else A[..., None]; im.pixels.foreach_set(px.ravel()); im.update(); return im
def plain(name, c, rough=.5, metal=0., spec=.5, bump=None, grime=0.):
    m = Mat(name, c, rough, spec); m.set('Metallic', metal)
    if grime: g = m.noise(38, 6, .62); m.color(m.mixc(m.ramp(g, [(.38, (0, 0, 0)), (.72, (grime, grime, grime))]), c, tuple(v * .25 for v in c)))
    if bump: m.bump(m.noise(bump[0], 4, .6), bump[1], 1.)
    return m
def face(tag, A, rough, H):
    """덮개의 재질. 구운 그림을 (x, y) 그대로 붙인다"""
    m = Mat(tag, (.7, .7, .65), .35, .5); tc = m.n('TexCoord'); mp = m.n('Mapping'); mp.inputs['Scale'].default_value = (1 / (X1 - X0), 1, 1 / (Y1 - Y0)); mp.inputs['Location'].default_value = (-X0 / (X1 - X0), 0, -Y0 / (Y1 - Y0)); m.link(tc.outputs['Object'], mp.inputs['Vector']); sp = m.n('SeparateXYZ'); m.link(mp.outputs[0], sp.inputs[0]); cb = m.n('CombineXYZ'); m.link(sp.outputs[0], cb.inputs[0]); m.link(sp.outputs[2], cb.inputs[1]); T = {}
    for k, v in (('A', A), ('R', rough), ('H', (H + 2) / 4)): t = m.n('TexImage', _interpolation='Cubic' if k == 'H' else 'Linear', _extension='EXTEND'); t.image = image(tag + k, v); m.link(cb.outputs[0], t.inputs[0]); T[k] = t.outputs[0]
    m.color(T['A']); m.link(T['R'], m.b.inputs['Roughness']); m.set('Coat Weight', .35); m.set('Coat Roughness', .22); m.bump(T['H'], .004 * 1.0, 1.); return m
def slab(mat):
    """덮개. 앞면은 잘게 나눈 판, 옆은 얇은 띠"""
    from skimage import measure; n = 360; x = np.linspace(X0, X1, n); y = np.linspace(Y0, Y1, int(n * (Y1 - Y0) / (X1 - X0))); P = EDGE; k = len(P); rim = []
    c = bpy.data.curves.new('door', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; s = c.splines.new('POLY'); s.points.add(k - 1)
    for i, (a, b) in enumerate(P): s.points[i].co = (a, b, 0, 1)
    s.use_cyclic_u = True; c.extrude = .007; c.bevel_depth = .0016; c.bevel_resolution = 3; c.materials.append(mat.m); o = bpy.data.objects.new('door', c); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, .0086, 0); bpy.context.scene.collection.objects.link(o)
    # 그림을 세계 좌표로 붙이려고 모양을 굳힌다
    bpy.context.view_layer.update(); d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); me.transform(o.matrix_world); bpy.data.objects.remove(o); o = bpy.data.objects.new('door', me); bpy.context.scene.collection.objects.link(o); return o
def rib(y, w, mat, x0=-.62, x1=.405):
    """누른 보강재. 가운데가 1cm 솟고 양 끝은 낮아진다"""
    t = np.linspace(-1, 1, 40); u = np.linspace(x0, x1, 300); U, T = np.meshgrid(u, t); e = np.minimum(U - x0, x1 - U); h = .0105 * sm(1., .62, np.abs(T)) * sm(.0, .022, e); return mesh('rib', np.stack([U, y + T * w / 2, h + .0002], -1).reshape(-1, 3), grid_faces(len(u), len(t)), mat)
def scene(M):
    S = {}; white = plain('white', (.70, .69, .64), .30, grime=.5); steel = plain('steel', (.50, .50, .50), .28, 1., grime=.5); chrome = plain('chrome', (.72, .72, .74), .10, 1.); rubber = plain('rubber', (.022, .021, .020), .72, grime=.3, bump=(160, .0012)); dark = plain('dark', (.030, .030, .032), .6); hose = plain('hose', (.020, .020, .021), .45); brass = plain('brass', (.42, .30, .12), .35, 1.); red = plain('redp', (.42, .025, .02), .4)
    for y, w in RIBS: rib(y, w, M)
    # 유압관 둘과 죔쇠
    for y, z, r, m, k in [(.1775, .0125, .0042, steel, 0), (.1655, .0105, .0030, white, 1)]:
        x = np.linspace(-.62, .262 - k * .03, 90); yy = y + .0016 * np.sin(x * 21 + k) + (.0); P = np.stack([x, yy, z + .0012 * np.sin(x * 34)], -1); end = np.array([[.276 - k * .03, y + .012, z], [.281 - k * .03, y + .032, z - .002], [.283 - k * .03, y + .060, z - .004]]); v, F = tube(np.r_[P, end], r, 14); mesh('pipe', v, F, m)
    for x in (-.40, -.118, .060, .228):
        t = np.linspace(-.3, math.pi + .3, 18); a = np.stack([np.full(18, x), .1715 + .0105 * np.cos(t) * 1.15, .0012 + .0150 * np.clip(np.sin(t), 0, 1)], -1); b = a + [.011, 0, 0]; mesh('clamp', np.r_[a, b], np.stack([np.arange(17), np.arange(1, 18), np.arange(19, 36), np.arange(18, 35)], -1), steel); v, F = lathe([(0, .0), (.0042, .0), (.0042, .0034), (.0, .0040)], 6); mesh('bolt', np.stack([v[:, 0] + x + .0055, v[:, 2] + .1560, v[:, 1] + .0015], -1), F, steel)
    # 받침쇠와 덮개를 당기는 막대
    for s in (-1, 1): v, F = box([-.243, .050, .018 + 0], [.005, .040, .036]); mesh('lug', v + [s * .011, 0, 0], F, white, smooth=False)
    v, F = box([-.243, .038, .003], [.058, .064, .006]); mesh('plate', v, F, white, smooth=False); v, F = tube(np.array([[-.243, .070, .030], [-.236, .084, .17], [-.222, .100, .36]]), .0085, 18); mesh('link', v, F, steel); v, F = tube(np.array([[-.262, .070, .030], [-.224, .070, .030]]), .0062, 14); mesh('pin', v, F, chrome)
    # 다리. 위는 흰 통, 아래는 반들거리는 대, 접히는 팔, 브레이크 호스
    L = lambda y: -.232 + .03 * (y + .1); v, F = tube(np.array([[L(y), y, .335] for y in (.60, .05, -.030, -.034)]), np.array([.060, .060, .060, .066]), 48); mesh('leg', v, F, white); v, F = tube(np.array([[L(-.034), -.034, .335], [L(-.052), -.052, .335]]), .067, 48); mesh('ring', v, F, steel); v, F = tube(np.array([[L(-.05), -.05, .335], [L(-.40), -.40, .335]]), .040, 48); mesh('oleo', v, F, chrome)
    for s in (-1, 1): v, F = box([0, 0, 0], [.014, .20, .05]); k = v.copy(); v = np.stack([-.155 + k[:, 0] * .8 + .10 * (k[:, 1] - .1) ** 2, -.24 + k[:, 1], .345 + s * .022 + k[:, 2] * .3], -1); mesh('scissor', v, F, white, smooth=False)
    t = np.linspace(0, 1, 50); v, F = tube(np.stack([-.155 + .035 * np.sin(t * 3.1) , .30 - .62 * t, .375 + .03 * np.sin(t * 5)], -1), .0078, 14); mesh('brake', v, F, hose)
    for y in (.16, .02): v, F = tube(np.array([[L(y), y - .008, .335], [L(y), y + .008, .335]]), .0635, 40); mesh('band', v, F, steel)
    # 바퀴. 축은 z
    prof = [(.0, -.070), (.10, -.072), (.165, -.060), (.172, -.085), (.20, -.100), (.30, -.100), (.345, -.086), (.368, -.060), (.3745, -.030), (.3750, .0), (.3745, .030), (.368, .060), (.345, .086), (.30, .100), (.20, .100), (.172, .085), (.165, .060), (.10, .072), (.0, .070)]; v, F = lathe(prof, 120); W = np.stack([v[:, 0] - .205, v[:, 2] - .425, v[:, 1] + .315], -1); mesh('tire', W, F, rubber)
    for z in (-.045, -.015, .015, .045): a = np.linspace(0, 2 * math.pi, 160); v, F = tube(np.stack([-.205 + .3752 * np.cos(a), -.425 + .3752 * np.sin(a), np.full(160, .315 + z)], -1), .0024, 6, False); mesh('groove', v, F, dark)
    # 날개의 배. 위쪽 그늘을 만든다
    v, F = box([-.2, .44, -.40], [3.2, .05, 1.62]); mesh('wing', v, F, plain('belly', (.33, .34, .34), .45, grime=.4), smooth=False)
    # 주기장 바닥과 먼 것들
    m = Mat('ramp', (.3, .3, .28), .9, .2); g = m.noise(1.3, 7, .6); c = m.ramp(g, [(.3, (.215, .205, .185)), (.7, (.325, .312, .285))]); w = m.n('TexBrick', Scale=1., Mortar__Size=.012, Brick__Width=5., Row__Height=5., Color1=(1, 1, 1, 1), Color2=(.94, .94, .94, 1), Mortar=(.25, .25, .25, 1)); w.offset = 0; m.link(m.pos(), w.inputs['Vector']); m.color(m.mixc(1., c, w.outputs[0], 'MULTIPLY')); mesh('ramp', np.array([[-90, -.80, -160], [90, -.80, -160], [90, -.80, 30], [-90, -.80, 30]], float), np.array([[3, 2, 1, 0]]), m)
    for x, z, a, b, h, c in [(16, -46, 16, 14, 7.5, (.22, .24, .20)), (38, -52, 18, 14, 8.2, (.20, .22, .19)), (60, -58, 18, 14, 8, (.23, .24, .2)), (5.2, -15, 2.2, 5.2, 2.3, (.055, .070, .035)), (10.5, -19, 2.0, 4.0, 1.6, (.30, .24, .05)), (-20, -50, 20, 12, 7, (.2, .22, .19))]: v, F = box([x, -.8, z], [a, h, b]); mesh('far', v, F, plain('far', c, .8), smooth=False)
    x = np.linspace(-220, 220, 200); hh = 15 + 9 * fbm(x, x * 0, 60, 91, 4) + 4 * fbm(x, x * 0, 14, 92, 3); mesh('hill', np.r_[np.stack([x, np.full(200, -2.), np.full(200, -158.)], -1), np.stack([x, hh, np.full(200, -159.)], -1)], np.stack([np.arange(199), np.arange(1, 200), np.arange(201, 400), np.arange(200, 399)], -1), plain('hill', (.10, .12, .13), 1.))
    sun((.885, .465), 16., 7.0, .9, (1., .80, .57)); sky([(-1, (.16, .14, .12)), (-.02, (.34, .30, .26)), (.0, (.92, .74, .56)), (.10, (.70, .70, .72)), (.45, (.33, .44, .62)), (1, (.16, .26, .46))], .85, ((.885, .22, .465), (1., .72, .42), 1.5, 24))
    f = (AIM - CAM) / np.linalg.norm(AIM - CAM); cam = camera(CAM, math.atan2(f[0], f[2]), math.asin(f[1]), FOVY, 2.); c = cam.data; c.clip_start = .02; c.dof.use_dof = True; c.dof.focus_distance = float(np.linalg.norm(CAM - AIM)); c.dof.aperture_fstop = c.lens / 1000 / .030; return S
def main():
    A, rough, H = bake(); np.save(f'{OUT}/albedo.npy', A[::4, ::4]); fresh(SPP, WD, HT, 100, 6); bpy.context.scene.render.image_settings.file_format = 'OPEN_EXR'; M = face('door', A, rough, H); o = slab(M); scene(M)
    if 'a' in only: shoot(f'{OUT}/door_a.exr')
    for tag in [q_ for q_ in 'bcd' if q_ in only]:
        m, h, I, T, K = {'b': stars, 'c': squids, 'd': moles}[tag](); np.savez_compressed(f'{OUT}/{dict(b="stars", c="squids", d="moles")[tag]}.npz', m=m, I=I, T=T); k = m[..., None] * (1. if tag == 'b' else .97); hot = K > 2; K = np.where(hot, K - 4, K); red = np.where((hot | (tag == 'b'))[..., None], np.array([.40, .016, .018]), np.array([.016, .018, .026])) * (.80 + .42 * K)[..., None]; A2 = A * (1 - k) + red * k; r2 = rough * (1 - m) + (.20 + .10 * (1 - K)) * m; H2 = H * (1 - .55 * m) + h * 1.35
        for k_, v in (('A', A2), ('R', r2), ('H', (H2 + 2) / 4)): im = bpy.data.images['door' + k_]; px = np.ones((NY, NX, 4), np.float32); px[..., :3] = v if v.ndim == 3 else v[..., None]; im.pixels.foreach_set(px.ravel()); im.update()
        shoot(f'{OUT}/door_{tag}.exr')
# ---------- 게임에 넣을 그림 ----------
BOX = (.262, .190, .894, .668)      # 별이 들어가는 네모(왼쪽 위에서 0~1). door.js 의 BOX 와 같다
def axes_(): f = (AIM - CAM) / np.linalg.norm(AIM - CAM); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); return f, r, np.cross(r, f), math.tan(math.radians(FOVY / 2))
def to_image(x, y):
    """덮개 위의 점이 그림의 어디에 오는지. 왼쪽 위에서 0~1"""
    f, r, u, t = axes_(); d = np.stack([x - CAM[0], y - CAM[1], np.zeros_like(x) - CAM[2]], -1); z = d @ f; return .5 + (d @ r) / z / t / 4, .5 - (d @ u) / z / t / 2
def to_door(u, v): f, r, q, t = axes_(); d = f + (u - .5)[..., None] * 4 * t * r + (.5 - v)[..., None] * 2 * t * q; k = -CAM[2] / d[..., 2]; return CAM[0] + d[..., 0] * k, CAM[1] + d[..., 1] * k
def read_exr(p): im = bpy.data.images.load(p); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1]
def grade(c, ev=1.): c = np.maximum(c[..., :3] * ev, 0) * .62; o = np.clip((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0, 1); return np.where(o < .0031308, o * 12.92, 1.055 * np.maximum(o, 1e-6) ** (1 / 2.4) - .055)
def pack(war, q=86):
    """a 는 통째로, b 와 c 는 표시가 있는 네모만. t 와 s 는 그 네모의 몇째 표시인지(R)와, 그 안에서 칠해지는 때(G). 구운 것만 넣는다"""
    to8 = lambda c: Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)); w, h = WD, HT; x0, y0, x1, y1 = [int(round(v * k)) for v, k in zip(BOX, (w, h, w, h))]
    if os.path.exists(f'{OUT}/door_a.exr') and 'a' in only: to8(grade(read_exr(f'{OUT}/door_a.exr'))).save(f'{war}/p_door_a.webp', quality=q, method=6)
    for e, f, g_ in (('b', 'stars', 't'), ('c', 'squids', 's'), ('d', 'moles', 'm')):
        if not os.path.exists(f'{OUT}/door_{e}.exr') or e not in only: continue
        to8(grade(read_exr(f'{OUT}/door_{e}.exr'))[y0:y1, x0:x1]).save(f'{war}/p_door_{e}.webp', quality=q + 2, method=6); Z = np.load(f'{OUT}/{f}.npz'); m, I, T = Z['m'], Z['I'], Z['T']; u, v = np.meshgrid((np.arange(x0, x1) + .5) / w, (np.arange(y0, y1) + .5) / h); X_, Y_ = to_door(u, v); i = np.clip(((X_ - X0) * PX).astype(int), 0, NX - 1); j = np.clip(((Y_ - Y0) * PX).astype(int), 0, NY - 1); on = m[j, i] > .002; d, k = distance_transform_edt(~on, return_indices=True); near = d < 5; idx = np.where(near, I[j, i][k[0], k[1]] + 1, 0).astype(np.uint8); tm = np.where(near, np.clip(T[j, i][k[0], k[1]], 0, 1) * 255, 0).astype(np.uint8); Image.fromarray(np.dstack([idx, tm, np.zeros_like(idx)])).save(f'{war}/p_door_{g_}.png', optimize=True)
    for n in ('a.webp', 'b.webp', 't.png', 'c.webp', 's.png', 'd.webp', 'm.png'): print(n, os.path.getsize(f'{war}/p_door_{n}') // 1024 if os.path.exists(f'{war}/p_door_{n}') else '-', 'KB')
    print([tuple(round(float(c), 4) for c in to_image(np.array(star(i)[0]), np.array(star(i)[1]))) for i in (0, 11, 36, 47)])
if __name__ == '__main__': (globals().update(only=(sys.argv[4:] or ['a,b,c,d'])[0].split(',')), pack(sys.argv[3].split(':')[1])) if len(sys.argv) > 3 and sys.argv[3].startswith('pack:') else main()
