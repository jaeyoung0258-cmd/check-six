"""勲章の面を作る道具。高さと法線を広い板の上で組み立てて、最後に縮める"""
import glob, io, os
import numpy as np
from scipy import ndimage as ND
from PIL import Image, ImageDraw, ImageFont
NM = os.environ.get('CS_LIB', '/home/claude/type/node_modules'); REL = os.environ.get('CS_MINT', '/tmp/check-six-mint')      # 書体のある所と、relief.py の置いた浮き彫りの所
N = 1536                                       # 作業する大きさ。最後に 512 へ縮める
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); X = (xx + .5) / N * 2 - 1; Y = 1 - (yy + .5) / N * 2; R = np.hypot(X, Y); A = np.arctan2(Y, X); PX = 2 / N
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
lerp = lambda a, b, k: a + (b - a) * k
G = lambda a, s: ND.gaussian_filter(a, s, mode='nearest')
def grad(H): gy, gx = np.gradient(H); return gx / PX, -gy / PX          # 上が +y
def dist(M): return ND.distance_transform_edt(M) * PX                 # 縁からどれだけ内側か
class Die:
    """型1つ。gx, gy は高さの傾き、ao は陰、en は七宝、mo は2つ目の金属、ro は粗さ"""
    def __init__(s, rough=.16): z = np.zeros((N, N), np.float32); s.gx, s.gy, s.en, s.mo = z.copy(), z.copy(), z.copy(), z.copy(); s.ao = np.ones((N, N), np.float32); s.ro = np.full((N, N), rough, np.float32); s.H = z.copy()
    def add(s, H, where=None):                  # 高さを足す
        s.H += H if where is None else H * where
    def bake(s): gx, gy = grad(s.H); s.gx += gx; s.gy += gy; s.ao *= np.clip(1 - (G(s.H, N * .012) - s.H) * 16, .30, 1) * np.clip(1 - (G(s.H, N * .004) - s.H) * 22, .45, 1); s.H[:] = 0
    def raise_(s, M, h=.02, bevel=.008, rough=None, metal=None, enamel=None, shade=.55, dome=0):
        """形 M(0〜1)を h だけ盛り上げて載せる"""
        d = dist(M > .5); k = np.clip(d / bevel, 0, 1); prof = np.sqrt(1 - (1 - k) ** 2) * h + (dome * np.sqrt(np.clip(d / max(d.max(), 1e-6), 0, 1)) if dome else 0); gx, gy = grad(G(prof, 1.2)); m = G((M > .5).astype(np.float32), .8); s.ao *= 1 - shade * G(m, N * .006) * (1 - m); s.ao = lerp(s.ao, 1, m); s.gx = s.gx * (1 - m) + gx; s.gy = s.gy * (1 - m) + gy
        for a, v in ((s.ro, rough), (s.mo, metal), (s.en, enamel)):
            if v is not None: a[:] = lerp(a, v, m)
        return m
    def stamp(s, name, at=(0, 0), size=1., turn=0, tilt=.82, rough=.34, metal=1, edge=.010, shade=.75, flip=False, crop=None, lift=.55):
        """機体の浮き彫り。size は、絵の半分の幅が勲章の半径の何倍か"""
        q = np.load(f'{REL}/{name}.npz'); a = q['a'].astype(np.float32); S = a.shape[0]; t = np.radians(turn); c, n = np.cos(t), np.sin(t); dx, dy = X - at[0], Y - at[1]; u = (dx * c + dy * n) / size; v = (-dx * n + dy * c) / size; u = -u if flip else u; col = (u + 1) / 2 * S - .5; row = (1 - v) / 2 * S - .5; f = lambda k, o=1: ND.map_coordinates(a[..., k], [row, col], order=o, cval=0)
        M = f(3) / 32000; nx, ny, dz = f(0) / 32000, f(1) / 32000, f(2) / 16000; safe = np.maximum(M, .05); nx, ny, dz = nx / safe, ny / safe, dz / safe; nx = -nx if flip else nx; nx, ny = nx * c - ny * n, nx * n + ny * c
        if crop is not None: M = M * crop
        m = np.clip(M, 0, 1); hard = m > .5; nz = np.sqrt(np.clip(1 - nx * nx - ny * ny, .05, 1)); gx, gy = -nx / nz * tilt, -ny / nz * tilt; L = np.hypot(gx, gy); lim = 1.5; k = np.where(L > lim, lim / np.maximum(L, 1e-6), 1); gx, gy = gx * k, gy * k
        # 奥行きが急に落ちる所(翼と胴の間)は、陰として彫る
        z = np.where(hard, dz, -1) * size; zf = G(np.where(hard, dz * size, 0), N * .006) / np.maximum(G(hard.astype(np.float32), N * .006), .02); occ = np.clip((zf - dz * size) * 14, 0, .62) * hard
        d = dist(hard); b = np.clip(1 - d / edge, 0, 1) ** 1.6; ex, ey = grad(G(np.minimum(d, edge), 1.4)); gx = lerp(gx, ex * 1.5, b); gy = lerp(gy, ey * 1.5, b)
        s.ao *= 1 - shade * np.clip(G(m, N * .010) * 1.3, 0, 1) * (1 - m); mm = G(m, .7); s.gx = lerp(s.gx, gx, mm); s.gy = lerp(s.gy, gy, mm); s.ao = lerp(s.ao, 1 - occ, mm); s.ro = lerp(s.ro, rough, mm); s.mo = lerp(s.mo, metal, mm); s.en = s.en * (1 - mm); return m
    def maps(s, n=512, k=.62):
        """法線(傾きに k を掛ける)と陰、七宝・2つ目の金属・粗さ"""
        f = N // n; dn = lambda a: a.reshape(n, f, n, f).mean((1, 3)); gx, gy = dn(s.gx) * k, dn(s.gy) * k; z = 1 / np.sqrt(1 + gx * gx + gy * gy); nx, ny = -gx * z, -gy * z; return np.stack([nx, ny, z], -1), dn(s.ao), dn(s.en), dn(s.mo), dn(s.ro)
# ---------- 字 ----------
from fontTools.ttLib import TTFont as _T
_fc = {}
def font(w, px):
    if w not in _fc: f = _T(glob.glob(f'{NM}/@fontsource/saira-condensed/files/saira-condensed-latin-{w}-normal.woff2')[0]); f.flavor = None; b = io.BytesIO(); f.save(b); _fc[w] = b.getvalue()
    return ImageFont.truetype(io.BytesIO(_fc[w]), px)
def strip(text, track=.12, w=700, cap=220):
    """字を1行に。返すのは (絵, 大文字の高さ px, 上の余白)"""
    f = font(w, int(cap / .70)); boxes = [f.getlength(c) for c in text]; W = int(sum(boxes) + track * cap * (len(text) - 1)) + 8; im = Image.new('L', (W, int(cap * 1.5)), 0); d = ImageDraw.Draw(im); x = 4; b = f.getbbox('H'); 
    for c, l in zip(text, boxes): d.text((x, cap * .25 - b[1]), c, font=f, fill=255); x += l + track * cap
    return np.asarray(im, np.float32) / 255, b[3] - b[1], cap * .25
def ring_text(text, r, h, bottom=False, track=.14, w=700, at=0):
    """半径 r の円に沿って書く。h は字の高さ。下の字は、正しく読めるように裏返す"""
    im, cap, top = strip(text, track, w); k = cap / h; W = im.shape[1]; th = np.arctan2(X, Y) if not bottom else np.arctan2(X, -Y); th = (th - np.radians(at) + np.pi) % (2 * np.pi) - np.pi; u = th * r * k + W / 2; v = (r + h / 2 - R) * k + top if not bottom else (R - (r - h / 2)) * k + top
    return ND.map_coordinates(im, [v, u], order=1, cval=0), W / k / r      # 字が占めた角度
def line_text(text, x, y, h, track=.06, w=700): im, cap, top = strip(text, track, w); k = cap / h; return ND.map_coordinates(im, [(y + h / 2 - Y) * k + top, (X - x) * k + im.shape[1] / 2], order=1, cval=0)
# ---------- 形 ----------
def poly(P, ss_=1):
    im = Image.new('L', (N, N), 0); ImageDraw.Draw(im).polygon([((x + 1) / 2 * N, (1 - y) / 2 * N) for x, y in P], fill=255); return np.asarray(im, np.float32) / 255
def star_pts(n, ro, ri, turn=90, at=(0, 0)): return [(at[0] + (ro if i % 2 == 0 else ri) * np.cos(np.radians(turn) + i * np.pi / n), at[1] + (ro if i % 2 == 0 else ri) * np.sin(np.radians(turn) + i * np.pi / n)) for i in range(2 * n)]
def disc(r, at=(0, 0)): return ss(r + PX, r - PX, np.hypot(X - at[0], Y - at[1]))
def band(a, b): return ss(a - PX, a + PX, R) * ss(b + PX, b - PX, R)
def beads(d, r, n, s, h=.8):
    """珠の帯"""
    t = (A + np.pi / n) % (2 * np.pi / n) - np.pi / n; u, v = t * R, R - r; q = np.hypot(u, v) / s; H = np.sqrt(np.clip(1 - q * q, 0, 1)) * s * h; d.add(H); d.ao *= 1 - .45 * ss(1.7, 1.0, q) * (q > 1)
def torus(d, r, w, h, k=2.): d.add(h * np.sqrt(np.clip(1 - np.abs((R - r) / w) ** k, 0, 1)))
def rays(d, n, amp, a=0., b=1., turn=0., sharp=1.):
    """真ん中から広がる光条。面ごとに傾きが逆になる"""
    t = ((A + np.radians(turn)) * n / (2 * np.pi)) % 1; f = np.clip((np.abs(t - .5) * 4 - 1) * 6 * sharp, -1, 1) * 0 + np.where(t < .5, 1, -1); m = band(a, b) * ss(a, a + .12, R); f = G(f.astype(np.float32), 1.0); d.gx += -np.sin(A) * f * amp * m; d.gy += np.cos(A) * f * amp * m
def star_facets(d, n, ro, ri, amp, turn=90, at=(0, 0), M=None):
    """星の腕を、真ん中の稜線で2つの面に削る"""
    x, y = X - at[0], Y - at[1]; a = np.arctan2(y, x) - np.radians(turn); w = 2 * np.pi / n; t = (a + w / 2) % w - w / 2; base = a - t; s = np.sign(t); ph = np.arctan2(ri * np.sin(np.pi / n), ro - ri * np.cos(np.pi / n)); nd = base + np.radians(turn) + s * (np.pi / 2 - ph); m = poly(star_pts(n, ro, ri, turn, at)) if M is None else M; m = G(m, .8); d.gx = lerp(d.gx, -np.cos(nd) * amp, m); d.gy = lerp(d.gy, -np.sin(nd) * amp, m); return m
def stipple(d, m, amp=.10, s=2.2, seed=3): g = np.random.default_rng(seed).normal(size=(N, N)).astype(np.float32); g = G(g, s); g /= g.std(); a, b = grad(g * PX * 1.2); d.gx += a * amp * m; d.gy += b * amp * m
C, Sn = np.cos, np.sin; rad = np.radians
# ---------- 地 ----------
def letters(d, top, low, r, h=.080, w=700):
    for t, b in ((top, False), (low, True)):
        if t: M, _ = ring_text(t, r, h, b, track=.16, w=w); m = ss(.35, .65, G(M, 1.2)); e = dist(M > .5); H = np.sqrt(1 - (1 - np.clip(e / .009, 0, 1)) ** 2) * .010; gx, gy = grad(G(H, 2.2)); d.ao *= 1 - .4 * G(m, 7) * (1 - m); d.ao = lerp(d.ao, 1, m); d.gx = d.gx * (1 - m) + gx; d.gy = d.gy * (1 - m) + gy; d.en *= 1 - m; d.mo = lerp(d.mo, 1, m); d.ro = lerp(d.ro, .24, m)
def pips(d, r, n=5, s=.042, at=(180, 0)):
    for a in at: d.raise_(poly(star_pts(5, s, s * .42, 90, (r * C(rad(a)), r * Sn(rad(a))))), .012, .02, rough=.15, metal=1, enamel=0, shade=.3)
def coin(top='', low='', field='rays', en=1, bead=True, n=48, edge=.96, pip=True, amp=.16):
    """丸い勲章。縁、字の回る七宝の帯、珠の帯、真ん中の地"""
    d = Die(.13); d.add(-.045 * np.clip(1 - R / .70, 0, 1) ** 2); torus(d, .925, .038, .040, 2.4); torus(d, .876, .011, .012); torus(d, .722, .011, .013); d.add(-.012 * band(.735, .865)); bead and beads(d, .694, 92, .0125); d.bake()
    if field == 'rays': rays(d, n, amp, .05, .675)
    if field == 'stipple': m = disc(.675); stipple(d, m, .30); d.ro = lerp(d.ro, .5, m)
    if field == 'rings': [torus(d, r, .008, .010) for r in (.17, .34, .51)]; d.bake()
    r = band(.735, .865); d.en = np.maximum(d.en, r * en); d.ro = lerp(d.ro, .05, r); letters(d, top, low, .800); pip and pips(d, .800); return d
def medallion(d, r, field='rays', n=36, metal=0, bead=60, at=0):
    """星の真ん中に載せる丸い板"""
    M = disc(r); d.raise_(M, .03, .014, rough=.12, metal=metal, enamel=0, shade=.7); torus(d, r - .028, .024, .030); bead and beads(d, r - .070, bead, .0115); d.bake(); field == 'rays' and rays(d, n, .15, .04, r - .09)
def facets(d, V, T, at=(0, 0), size=1., metal=1, rough=.22, k=1.35, mirror=True, edge=.004):
    """頂点と面で削った顔"""
    U = np.zeros((N, N), np.float32); sides_ = (1, -1) if mirror else (1,)
    for s in sides_:
        for t in T:
            P = [(at[0] + s * V[q][0] * size, at[1] + V[q][1] * size, V[q][2] * size) for q in t[:3]]; (x0, y0, z0), (x1, y1, z1), (x2, y2, z2) = P; D = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
            if abs(D) < 1e-9: continue
            gx = ((z1 - z0) * (y2 - y0) - (z2 - z0) * (y1 - y0)) / D * k; gy = ((x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0)) / D * k; m = poly([p[:2] for p in P]); m = m > .5; d.gx[m] = gx; d.gy[m] = gy; U[m] = 1
            if len(t) > 3: d.en[m] = t[3]; 
            else: d.en[m] = 0
            d.mo[m] = metal; d.ro[m] = rough; d.ao[m] = 1
    out = G(U, 14) * (1 - U); d.ao *= 1 - .7 * out; return U
def leafs(d, r, a0, a1, n=11, size=.085, metal=1):
    """月桂樹の枝の片方。a0 から a1 まで"""
    for i in range(n):
        a = rad(a0 + (a1 - a0) * (i + .5) / n); sgn = np.sign(a1 - a0); taper = 1 - .35 * i / n
        for side in (-1, 1):
            t = a + sgn * np.pi / 2 - side * sgn * .52; cx, cy = r * C(a) + side * .034 * C(a) * taper, r * Sn(a) + side * .034 * Sn(a) * taper; u = (X - cx) * C(t) + (Y - cy) * Sn(t); v = -(X - cx) * Sn(t) + (Y - cy) * C(t); L, W = size * taper, size * .30 * taper; u -= L * .55; q = np.clip(1 - np.abs(u / L) ** 1.8, 0, 1); M = (np.abs(v) < W * q) & (np.abs(u) < L); d.raise_(M.astype(np.float32), .018, .014, rough=.24, metal=metal, enamel=0, shade=.5); vein = np.exp(-(v / .0035) ** 2) * M; d.gx += Sn(t) * np.sign(v) * vein * .5; d.gy += -C(t) * np.sign(v) * vein * .5
def shell(d, x, y, t, s, metal=1):
    """弾1発。t は先の向く角度"""
    u = ((X - x) * C(t) + (Y - y) * Sn(t)) / s; v = (-(X - x) * Sn(t) + (Y - y) * C(t)) / s; case, neck, tip = .52, .62, 1.0; w = np.where(u < 0, 0, np.where(u < .04, .125, np.where(u < .07, .10, np.where(u < case, .125 - .012 * u, np.where(u < neck, lerp(.119, .088, np.clip((u - case) / (neck - case), 0, 1)), np.where(u < tip, .086 * np.sqrt(np.clip(1 - ((u - neck) / (tip - neck)) ** 2.1, 0, 1)), 0)))))); M = (np.abs(v) < w).astype(np.float32); q = np.clip(v / np.maximum(w, 1e-4), -.96, .96); sl = -q / np.sqrt(1 - q * q); m = G(M, .8); out = G(m, 10) * (1 - m); d.ao *= 1 - .7 * out; d.ao = lerp(d.ao, 1 - .5 * np.abs(q) ** 3, m); k = .75; d.gx = lerp(d.gx, -Sn(t) * sl * k, m); d.gy = lerp(d.gy, C(t) * sl * k, m); d.mo = lerp(d.mo, np.where(u > neck, 0, metal), m); d.ro = lerp(d.ro, .2, m); d.en *= 1 - m
def missile(d, x, y, t, s, metal=0):
    L = lambda P: poly([(x + (a * C(t) - b * Sn(t)) * s, y + (a * Sn(t) + b * C(t)) * s) for a, b in P]); d.raise_(np.maximum.reduce([L([(.5, 0), (.44, .035), (-.46, .035), (-.46, -.035), (.44, -.035)]), L([(.30, .035), (.22, .13), (.16, .13), (.20, 0), (.16, -.13), (.22, -.13), (.30, -.035)]), L([(-.30, .035), (-.42, .15), (-.52, .15), (-.46, 0), (-.52, -.15), (-.42, -.15), (-.30, -.035)])]), .016, .010, rough=.25, metal=metal, enamel=0, shade=.6)
def trail(d, P, w=.012, metal=1, h=.010, fade=True):
    """煙や曳光弾の道。P は点の並び"""
    im = Image.new('L', (N, N), 0); ImageDraw.Draw(im).line([((x + 1) / 2 * N, (1 - y) / 2 * N) for x, y in P], fill=255, width=max(1, int(w * N)), joint='curve'); d.raise_(np.asarray(im, np.float32) / 255, h, w * .5, rough=.25, metal=metal, enamel=0, shade=.35)
def curve(p0, p1, p2, n=30): return [((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]) for t in np.linspace(0, 1, n)]
def sight(d, x, y, r, metal=1):
    q = np.hypot(X - x, Y - y); M = (np.abs(q - r) < .010) | (q < .014)
    for k in range(6): a = k * np.pi / 3 + np.pi / 6; u = (X - x) * C(a) + (Y - y) * Sn(a); v = -(X - x) * Sn(a) + (Y - y) * C(a); M |= (np.abs(v) < .010 * (1 + 1.2 * (u - r) / .07)) & (u > r) & (u < r + .070)
    d.raise_(M.astype(np.float32), .012, .006, rough=.14, metal=metal, enamel=0, shade=.5)
def sea(d, y0, m, amp=.34):
    """波。近いほど太い"""
    k = np.clip((y0 - Y) / .6, 0, 1); ph = 26 * np.sqrt(k + .02) * 1.9 + 1.1 * Sn(X * 9 + k * 7) + .5 * Sn(X * 17 - k * 11); g = C(ph * 2.2) * amp * (k ** .3); w = (Y < y0) * m; d.gy = lerp(d.gy, g, w); d.gx = lerp(d.gx, g * .28 * C(X * 9 + k * 7), w); d.ro = lerp(d.ro, .2, w); d.ao = d.ao * lerp(1, .84 + .16 * Sn(ph * 2.2), w)
def ridge(d, P, base, m, metal=0, rough=.3, seed=1):
    """山並み。P は峰 [(x, y)]。峰ごとに明るい面と暗い面"""
    rng = np.random.default_rng(seed); order = sorted(P, key=lambda p: -p[1])
    for x, y in order:
        h = y - base; wl, wr = h * rng.uniform(1.0, 1.35), h * rng.uniform(1.0, 1.35); mid = x + rng.uniform(-.25, .25) * h; body = poly([(x, y), (x - wl, base - .02), (x + wr, base - .02)]) * m; edge_x = x + (mid - x) * np.clip((y - Y) / h, 0, 1) + .018 * Sn(Y * 40 + x * 9) * np.clip((y - Y) / h * 3, 0, 1); left = X < edge_x; b = body > .5; d.ao *= 1 - .6 * G(body, 9) * (1 - body); d.gx[b] = np.where(left, .62, -.50)[b]; d.gy[b] = np.where(left, -.42, -.55)[b]; d.mo[b] = metal; d.ro[b] = rough; d.en[b] = 0; d.ao[b] = 1; g = np.random.default_rng(seed + 7).normal(size=(N, N)).astype(np.float32); g = G(g, 5); g /= g.std(); a_, b_ = grad(g * PX * 1.6); d.gx[b] += a_[b] * .5; d.gy[b] += b_[b] * .5
def burst(d, x, y, n, ro, ri, metal=1, turn=0, enamel=0): d.raise_(poly(star_pts(n, ro, ri, turn, (x, y))), .02, .03, rough=.25, metal=metal, enamel=enamel, shade=.5)
def field(d, m, enamel=1, rough=.05): d.en = lerp(d.en, enamel, m); d.ro = lerp(d.ro, rough, m)
def inset(P, k): return [(x * k, y * k) for x, y in P]
# ---------- 輪郭 ----------
circle = lambda r=.965, n=96: [(r * C(2 * np.pi * i / n), r * Sn(2 * np.pi * i / n)) for i in range(n)]
def scallop(n=16, r=.955, a=.026, k=12): return [((r + a * abs(C(np.pi * i / k)) ** .6 - a * .4) * C(2 * np.pi * i / (n * k)), (r + a * abs(C(np.pi * i / k)) ** .6 - a * .4) * Sn(2 * np.pi * i / (n * k))) for i in range(n * k)]
hexa = [(.965 * C(rad(90 + 60 * i)), .965 * Sn(rad(90 + 60 * i))) for i in range(6)]
def rounded(P, r, n=6):
    """角を丸める"""
    out = []; L = len(P)
    for i in range(L):
        a, b, c = np.array(P[i - 1]), np.array(P[i]), np.array(P[(i + 1) % L]); p, q = b + (a - b) / np.linalg.norm(a - b) * r, b + (c - b) / np.linalg.norm(c - b) * r
        for t in np.linspace(0, 1, n): out.append(tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * q))
    return out
shield = rounded([(-.80, .80), (-.42, .90), (0, .80), (.42, .90), (.80, .80), (.84, .30), (.72, -.22), (.40, -.66), (0, -.965), (-.40, -.66), (-.72, -.22), (-.84, .30)][::-1], .05, 4)
def rim(d, P, w=.05, h=.04, cx=0, cy=0):
    """輪郭に沿って回る縁"""
    M = poly(P); q = dist(M > .5); d.add(h * np.sqrt(np.clip(1 - np.abs((q - w * .5) / (w * .5)) ** 2.4, 0, 1)) * (q < w)); return M, q
