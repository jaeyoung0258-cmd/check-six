"""95식 1형 연습기(Ki-9). 복엽, 천을 씌운 날개, 고정된 바퀴. python3 ki9.py  (bpy 가 있는 파이썬으로)"""
import numpy as np, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
C = Craft(); R = dict(fR=(0, 0, 2048, 330), fL=(0, 334, 2048, 664), uT=(0, 670, 400, 2040), uB=(404, 670, 804, 2040), lT=(808, 670, 1176, 1840), lB=(1180, 670, 1548, 1840), hT=(1552, 670, 1930, 1080), hB=(1552, 1084, 1930, 1494), vR=(1552, 1498, 2040, 1760), vL=(1552, 1764, 2040, 2040), ring=(808, 1846, 1176, 2040), eng=(1180, 1846, 1548, 2040)); SW = {}
def sw(n): i = len(SW); SW.setdefault(n, (1936 + (i % 2) * 56, 672 + (i // 2) * 56, 1936 + (i % 2) * 56 + 50, 672 + (i // 2) * 56 + 50)); return SW[n]
# 동체. 앞은 둥글고, 조종석 뒤는 등이 둥글며 꼬리로 갈수록 얇다
K = np.array([[1.42, .455, .455, -.470, -.01, 2.0, 2.0], [1.20, .455, .465, -.500, -.02, 2.1, 2.2], [.85, .440, .470, -.545, -.04, 2.3, 2.7], [.30, .425, .480, -.570, -.05, 2.5, 3.0], [-.30, .415, .490, -.565, -.05, 2.5, 3.0], [-1.0, .400, .500, -.535, -.05, 2.5, 3.0], [-1.7, .375, .510, -.485, -.05, 2.4, 3.0], [-2.4, .325, .470, -.415, -.03, 2.2, 2.8], [-3.2, .245, .415, -.320, .01, 2.1, 2.6], [-4.0, .155, .355, -.205, .05, 2.1, 2.4], [-4.7, .070, .300, -.095, .09, 2.0, 2.2], [-4.98, .030, .270, -.040, .11, 2.0, 2.0]])[::-1]
prof = lambda x: [np.interp(x, K[:, 0], K[:, j]) for j in range(1, 7)]
X = np.linspace(1.42, -4.98, 46); body(C, 'main', X, prof, 23, R['fR'], R['fL'], 'fus')
spin_(C, 'main', [(1.42, .455), (1.425, .30), (1.42, .02)], 28, sw('dark'), 'dark')
# 엔진: 크랭크실, 실린더 아홉, 좁은 고리 덮개
spin_(C, 'main', [(1.42, .235), (1.70, .230), (1.86, .20), (1.98, .145), (2.06, .085), (2.08, .02)], 24, R['eng'], 'eng')
for i in range(9):
    a = i * 2 * np.pi / 9 + np.pi / 2; u = np.array([0, np.sin(a), np.cos(a)]); c = np.array([1.70, 0, 0]); rod(C, 'main', c + u * .19, c + u * .43, .078, .083, 12, sw('fin'), 'fin'); rod(C, 'main', c + u * .43, c + u * .475, .070, .055, 12, sw('fin'), 'fin'); w = np.array([0, np.cos(a), -np.sin(a)]); rod(C, 'main', c + u * .16 + [.17, 0, 0] + w * .03, c + u * .45 + [.06, 0, 0] + w * .035, .012, .012, 6, sw('steel'), 'steel', cap_=False); rod(C, 'main', c + u * .16 + [.17, 0, 0] - w * .03, c + u * .45 + [.06, 0, 0] - w * .035, .012, .012, 6, sw('steel'), 'steel', cap_=False)
t_ = np.linspace(0, np.pi, 11); cs = [(1.80 + .15 * np.cos(q) * (1 if q < np.pi / 2 else 1.3), .525 + .034 * np.sin(q)) for q in t_] ; spin_(C, 'main', [(1.95, .525), (1.965, .538), (1.945, .556), (1.86, .567), (1.74, .568), (1.62, .558)], 40, R['ring'], 'ring'); spin_(C, 'main', [(1.95, .525), (1.90, .513), (1.78, .517), (1.62, .548)], 40, sw('ri'), 'dark', sgn=-1)
for s in (1, -1): rod(C, 'main', (1.50, -.36, s * .30), (.95, -.62, s * .30), .040, .036, 10, sw('rust'), 'rust')
# 날개. 끝은 둥글다
def wing(half, le, y, ch, dih, th, rT, rB, isl, ail, sweep=0.):
    zs = np.r_[np.linspace(0, half * .80, 11), half * (.80 + .20 * np.sin(np.linspace(0, np.pi / 2, 10)[1:]))]; e = np.clip((zs / half - .80) / .20, 0, 1); f = np.sqrt(np.maximum(1 - e ** 2.3, 0)); f[-1] = .10; ca = ch * (.10 + .90 * f) if False else ch * np.maximum(f, .12); lea = le - sweep * zs - (ch - ca) * .42; box = (le + .02, le - ch - .02 - sweep * half, 0, half + .01)
    for s in (1, -1):
        sec = lambda Z: [((np.interp(z, zs, lea), y + z * dih, s * z), np.interp(z, zs, ca), th) for z in Z]; a0, a1 = ail; Z0 = np.r_[zs[zs < a0 - .01], a0]; Z1 = np.r_[a0, zs[(zs > a0 + .01) & (zs < a1 - .01)], a1]; Z2 = np.r_[a1, zs[zs > a1 + .01]]
        A = foil(C, 'main', sec(Z0), 0, 1, rT, rB, isl, box=box); M = foil(C, 'main', sec(Z1), 0, .775, rT, rB, isl, box=box); foil(C, 'main', sec(Z2), 0, 1, rT, rB, isl, box=box); nd = 'ailR' if s > 0 else 'ailL'; Q = foil(C, nd, sec(Z1), .785, 1, rT, rB, isl, box=box, nose=.05, n=11)
        for i, nz in ((0, -s), (-1, s)): cap(C, nd, Q[0], Q[1], i, sw('org'), 'org', (0, 0, nz))
        G = np.stack([M[0][:, -1], M[1][:, -1]], 1); sheet(C, 'main', G, np.zeros(G.shape[:2] + (2,)) + .5, sw('org'), 'org', np.broadcast_to(np.array([-1., 0, 0]), G.shape).copy())
wing(5.16, 1.12, 1.36, 1.38, np.tan(np.radians(1.0)), .115, R['uT'], R['uB'], 'up', (2.75, 4.35)); wing(4.42, .52, -.545, 1.26, np.tan(np.radians(2.6)), .115, R['lT'], R['lB'], 'lo', (2.30, 3.70))
# 꼬리
hz = np.r_[np.linspace(0, 1.05, 6), 1.05 + .50 * np.sin(np.linspace(0, np.pi / 2, 9)[1:])]; q = np.clip((hz - 1.05) / .50, 0, 1); hl = -4.02 - .10 * hz - .62 * (1 - np.sqrt(np.maximum(1 - q ** 2.2, 0))); ht = -5.02 - .02 * hz + .42 * (1 - np.sqrt(np.maximum(1 - q ** 2.4, 0))); box = (-3.98, -5.10, 0, 1.56)
for s in (1, -1):
    sec = [((a, .245, s * z), max(a - b, .06), .075) for a, b, z in zip(hl, ht, hz)]; foil(C, 'main', sec, 0, .50, R['hT'], R['hB'], 'hor', box=box, sym=True, n=11); foil(C, 'elev', sec, .515, 1, R['hT'], R['hB'], 'hor', box=box, sym=True, nose=.08, n=9)
vy = np.r_[.18, .34, .55, .78, .98, 1.10, 1.19, 1.25, 1.285]; vl = np.array([-4.05, -4.16, -4.28, -4.44, -4.64, -4.80, -4.95, -5.10, -5.24]); vt = np.array([-5.34, -5.48, -5.60, -5.66, -5.63, -5.58, -5.50, -5.42, -5.34]); box = (-4.02, -5.70, -.12, 1.30); sec = [((a, y, 0), a - b, .06) for a, b, y in zip(vl, vt, vy)]
hinge = -4.93; m = [i for i in range(len(vy)) if vl[i] > hinge + .02]; foil(C, 'main', [(s_[0], s_[1], s_[2]) for s_ in [((vl[i], vy[i], 0), vl[i] - hinge, .075) for i in m]], 0, 1, R['vR'], R['vL'], 'ver', up=(0, 0, 1), box=box, sym=True, n=11)
ry = np.r_[-.10, .02, vy]; rl = np.r_[-4.99, -4.985, np.minimum(vl, hinge - .012)]; rt = np.r_[-5.16, -5.28, vt]; foil(C, 'rudder', [((a, y, 0), a - b, .055) for a, b, y in zip(rl, rt, ry)], 0, 1, R['vR'], R['vL'], 'ver', up=(0, 0, 1), box=box, sym=True, n=11)
# 버팀목과 줄. 앞뒤로 긴 유선형 나무
def yu(z): return 1.36 + z * np.tan(np.radians(1.0))
def yl(z): return -.545 + z * np.tan(np.radians(2.6))
for s in (1, -1):
    z = 3.02; A, B = (.82, yu(z) - .05, s * z), (.03, yu(z) - .035, s * z); a, b = (.22, yl(z) + .06, s * z), (-.50, yl(z) + .05, s * z); W = sw('blk')
    rod(C, 'main', a, A, .042, .042, 10, W, 'blk', .42); rod(C, 'main', b, B, .042, .042, 10, W, 'blk', .42); rod(C, 'main', a, B, .034, .034, 10, W, 'blk', .42)
    k = .52; rod(C, 'main', (.98, .40, s * .33), (.86, yu(k) - .05, s * k), .034, .034, 10, W, 'blk', .42); rod(C, 'main', (.16, .43, s * .35), (.05, yu(k) - .035, s * k), .034, .034, 10, W, 'blk', .42); rod(C, 'main', (.98, .40, s * .33), (.05, yu(k) - .035, s * k), .026, .026, 8, W, 'blk', .42)
    wr = lambda p, r: rod(C, 'main', p, r, .0065, .0065, 4, sw('steel'), 'steel', cap_=False); wr((.55, -.42, s * .40), (.80, yu(z) - .06, s * (z - .05))); wr((-.35, -.42, s * .40), (.05, yu(z) - .05, s * (z - .05))); wr((.84, yu(k) - .06, s * k), (.20, yl(z) + .07, s * (z - .05))); wr((.05, yu(k) - .05, s * k), (-.48, yl(z) + .06, s * (z - .05)))
    wr((-4.55, .27, s * 1.10), (-4.62, .92, s * .01)); wr((-4.55, .23, s * 1.10), (-4.62, -.10, s * .02))
    # 바퀴와 다리
    h = np.array([.78, -1.46, s * .86]); spin = [(0, .36)]; a_ = np.linspace(0, 2 * np.pi, 29); w_ = np.array([(-.062, .20), (-.070, .27), (-.056, .335), (-.026, .366), (0, .372), (.026, .366), (.056, .335), (.070, .27), (.062, .20)]); G = np.stack([h[0] + w_[:, 1:] * np.cos(a_), h[1] + w_[:, 1:] * np.sin(a_), h[2] + np.repeat(w_[:, :1], 29, 1)], -1); sheet(C, 'main', G, np.zeros(G.shape[:2] + (2,)) + .5, sw('tire'), 'tire', out=lambda g: g - h)
    for zz in (-.062, .062): G = np.stack([np.repeat((h + [0, 0, zz * 1.05])[None], 29, 0), np.stack([h[0] + .205 * np.cos(a_), h[1] + .205 * np.sin(a_), np.full(29, h[2] + zz)], -1)]); sheet(C, 'main', G, np.zeros(G.shape[:2] + (2,)) + .5, sw('org'), 'org', np.broadcast_to(np.array([0, 0, np.sign(zz)]), G.shape).copy())
    rod(C, 'main', (.98, -.50, s * .34), h - [0, 0, s * .09], .046, .040, 10, sw('org'), 'org', .5); rod(C, 'main', (.10, -.53, s * .34), h - [.02, 0, s * .09], .038, .034, 10, sw('org'), 'org', .5); rod(C, 'main', h - [0, 0, s * .09], (.78, -1.02, 0), .030, .030, 10, sw('blk'), 'blk', .6)
rod(C, 'main', (-4.55, -.10, 0), (-5.02, -.36, 0), .030, .022, 8, sw('steel'), 'steel')
# 조종석 둘. 가죽 테두리와 바람막이. 혼자 나는 날이라 앞자리는 천을 씌워 묶고, 뒷자리에만 사람이 있다
def ringof(x):
    a_ = np.linspace(0, 2 * np.pi, 33); Z = .275 * np.sin(a_); Xc = x + .345 * np.cos(a_); top = lambda X_, Z_: np.array([prof(p)[3] + (prof(p)[1] - prof(p)[3]) * np.maximum(1 - (abs(q_) / prof(p)[0]) ** prof(p)[4], 0) ** (1 / prof(p)[4]) for p, q_ in zip(X_, Z_)]); return a_, Xc, top(Xc, Z), Z, top
def loft(rows, r, isl, n=26, pw=2.3):
    """옆으로 자른 단면을 아래에서 위로 쌓는다. rows: (높이, 가운데 x, 앞뒤 반지름, 옆 반지름)"""
    t = np.linspace(0, 2 * np.pi, n + 1); c, q = np.cos(t), np.sin(t); G = np.stack([np.stack([cx + rx * np.sign(c) * np.abs(c) ** (2 / pw), np.full(n + 1, y), rz * np.sign(q) * np.abs(q) ** (2 / pw)], -1) for y, cx, rx, rz in rows]); cc = np.array([rows[0][1], rows[0][0] - .12, 0]); st = np.stack(np.meshgrid(np.linspace(0, 1, len(rows)), t / t[-1], indexing='ij'), -1); sheet(C, 'main', G, st, r, isl, out=lambda g: g - cc)
def roll(cx, cy, Rx, Rz, tx, ty, r, isl, tilt=0., rough_=0., seed=1, n=34, m=13):
    """목을 두른 고리. tilt 뒤를 얼마나 올리는지, rough_ 털이나 주름의 들쑥날쑥"""
    a = np.linspace(0, 2 * np.pi, n + 1); b = np.linspace(0, 2 * np.pi, m); g = np.random.default_rng(seed); w = sum(g.normal() * np.cos(k * a[:, None] + l * b[None] + g.uniform(0, 6.28)) / (k + l) ** .5 for k in range(3, 11) for l in range(0, 4)); w = w / np.abs(w).max() * rough_; e = 1 + w; ca, sa = np.cos(a)[:, None], np.sin(a)[:, None]; cb, sb = np.cos(b)[None], np.sin(b)[None]
    G = np.stack([cx + (Rx + tx * cb * e) * ca, cy - tilt * ca * Rx + ty * sb * e, (Rz + tx * cb * e) * sa], -1); cc = np.stack([cx + Rx * ca, cy - tilt * ca * Rx, Rz * sa], -1); sheet(C, 'main', G, np.stack(np.meshgrid(a / a[-1], b / b[-1], indexing='ij'), -1), r, isl, out=lambda g_: g_ - cc)
def pilot(x0, yt):
    px = x0 - .075; hx, hy = px + .014, yt + .222
    loft([(yt - .04, px, .148, .216), (yt - .005, px, .147, .215), (yt + .022, px - .002, .139, .205), (yt + .046, px - .004, .123, .182), (yt + .066, px - .007, .102, .148), (yt + .080, px - .010, .082, .112), (yt + .088, px - .011, .066, .080)], sw('suit'), 'suit')
    for s in (1, -1):
        rod(C, 'main', (px + .02, yt + .004, s * .176), (px + .19, yt - .085, s * .166), .056, .046, 14, sw('suit'), 'suit')
        path = np.array([(-.150, -.030, .058), (-.128, .034, .059), (-.080, .080, .062), (-.015, .098, .068), (.050, .083, .075), (.104, .040, .083), (.146, -.030, .090)]); u = np.linspace(0, 6, 19); q = np.stack([np.interp(u, np.arange(7), path[:, k]) for k in range(3)], -1); w_ = np.array([-.021, -.019, .019, .021]); up_ = np.array([.004, .011, .011, .004]); G = np.stack([np.stack([px + q[:, 0], yt + q[:, 1] + up_[k], s * (q[:, 2] + w_[k])], -1) for k in range(4)], 1); cc = np.array([px, yt - .10, 0]); sheet(C, 'main', G, np.stack(np.meshgrid(u / 6, np.linspace(0, 1, 4), indexing='ij'), -1), sw('belt'), 'belt', out=lambda g: g - cc)
    roll(px - .002, yt + .104, .080, .090, .031, .029, sw('fur'), 'fur', .22, .24, 5); roll(px + .004, yt + .126, .060, .064, .020, .021, sw('scarf'), 'scarf', .16, .12, 8, 28, 10)
    rod(C, 'main', (px - .002, yt + .09, 0), (px + .004, yt + .185, 0), .060, .066, 18, sw('nape'), 'nape', cap_=False)
    # 가죽 비행모. 뒤통수가 불룩하고 목덜미로 갈수록 좁다
    a = np.linspace(0, 2 * np.pi, 31); e = np.linspace(-np.pi / 2, np.pi / 2, 19); D = np.stack([np.outer(np.cos(e), np.cos(a)), np.outer(np.sin(e), np.ones_like(a)), np.outer(np.cos(e), np.sin(a))], -1); dx, dy, dz = D[..., 0], D[..., 1], D[..., 2]; back = np.clip(-dx, 0, 1); low = np.clip(-dy - .15, 0, 1); G = np.stack([hx + dx * (.106 + .007 * back * np.clip(dy + .5, 0, 1) - .030 * low * back), hy + dy * (.121 - .010 * low), dz * (.087 - .016 * low + .003 * np.clip(dy, 0, 1))], -1); st = np.stack(np.meshgrid(np.linspace(0, 1, 19), a / a[-1], indexing='ij'), -1); o_ = np.array([hx, hy, 0]); sheet(C, 'main', G, st, sw('cap'), 'cap', out=lambda g: g - o_)
    ball(C, 'main', (hx - .001, hy + .001, 0), 1., sw('seam'), 'seam', 40, 25, (.1115, .1235, .0050))
    for s in (1, -1): ball(C, 'main', (hx - .001, hy + .012, s * .040), 1., sw('seam'), 'seam', 36, 21, (.0985, .1080, .0045)); rod(C, 'main', (hx - .010, hy - .030, s * .074), (hx - .010, hy - .031, s * .0985), .036, .029, 18, sw('ear'), 'ear')
    ball(C, 'main', (hx + .024, hy - .022, 0), 1., sw('skin'), 'skin', 20, 13, (.086, .096, .066))
    t_ = np.linspace(0, 2 * np.pi, 41); k_ = np.array([-.012, -.011, .011, .012]); r_ = np.array([.0, .0045, .0045, .0]); G = np.stack([np.stack([hx + (.110 + r_[k] + .004 * np.clip(-np.cos(t_), 0, 1)) * np.cos(t_), hy + .016 + k_[k] + .010 * np.cos(t_), (.0885 + r_[k]) * np.sin(t_)], -1) for k in range(4)], 1); sheet(C, 'main', G, np.stack(np.meshgrid(t_ / t_[-1], np.linspace(0, 1, 4), indexing='ij'), -1), sw('gog'), 'gog', out=lambda g: g - o_)
    for s in (1, -1): rod(C, 'main', (hx + .088, hy + .024, s * .035), (hx + .121, hy + .022, s * .037), .033, .030, 18, sw('gog'), 'gog'); rod(C, 'main', (hx + .1205, hy + .022, s * .037), (hx + .1215, hy + .022, s * .037), .025, .025, 16, sw('lens'), 'lens')
for i, x in enumerate((-.34, -1.42)):
    a_, Xc, Y, Z, top = ringof(x); yt = prof(x)[1]; b_ = np.linspace(0, 2 * np.pi, 9)
    G = np.stack([np.stack([Xc + .030 * np.cos(a_) * np.cos(q), Y + .012 + .030 * np.sin(q), Z + .030 * np.sin(a_) * np.cos(q)], -1) for q in b_]); cc = np.stack([Xc, Y + .012, Z], -1); sheet(C, 'main', G, np.zeros(G.shape[:2] + (2,)) + .5, sw('lea'), 'lea', out=lambda g: g - cc[None])
    if i == 0:      # 앞자리를 덮은 천. 가운데가 조금 처지고, 묶은 자리마다 주름이 진다
        kk = np.linspace(.02, 1.0, 12); f_ = 1 + .0; G = np.stack([np.stack([x + (Xc - x) * k_, top(x + (Xc - x) * k_, Z * k_) + .020 + .008 * k_ ** 3 + .0075 * np.sin(11 * a_ + .6) * k_ ** 2 * (1 - k_) * 4 + .004 * k_ ** 8 * np.sin(22 * a_), Z * k_], -1) for k_ in kk]); sheet(C, 'main', G, np.stack(np.meshgrid(kk, a_ / a_[-1], indexing='ij'), -1), sw('canv'), 'canv', out=lambda g: np.broadcast_to(np.array([0, 1., 0]), g.shape))
        for w in a_[::2]: k = int(round(w / (2 * np.pi) * 32)) % 32; rod(C, 'main', (x + (Xc[k] - x) * .86, Y[k] + .026, Z[k] * .86), (x + (Xc[k] - x) * 1.06, Y[k] + .046, Z[k] * 1.06), .0065, .0065, 6, sw('cord'), 'cord')
    else:
        G = np.stack([np.stack([x + (Xc - x) * k_, top(x + (Xc - x) * k_, Z * k_) + .011, Z * k_], -1) for k_ in np.linspace(.02, .98, 7)]); sheet(C, 'main', G, np.zeros(G.shape[:2] + (2,)) + .5, sw('hole'), 'hole', np.broadcast_to(np.array([0, 1., 0]), G.shape).copy()); pilot(x, yt)
    g = x + .40; yg = prof(g)[1]; P0 = [(g + .05, yg - .01, 0), (g - .13, yg + .235, 0)]; W = [(g - .06, yg - .055, .22), (g - .21, yg + .185, .185)]
    for s in (1, -1): q = [P0[0], (W[0][0], W[0][1], s * W[0][2]), (W[1][0], W[1][1], s * W[1][2]), P0[1]]; poly(C, 'glass', q, sw('glass'), 'glass'); rod(C, 'main', q[1], q[2], .010, .010, 6, sw('blk'), 'blk'); rod(C, 'main', q[2], q[3], .010, .010, 6, sw('blk'), 'blk')
    rod(C, 'main', P0[0], P0[1], .010, .010, 6, sw('blk'), 'blk')
# 나무 프로펠러 둘
spin_(C, 'prop', [(2.08, .02), (2.085, .105), (2.17, .105), (2.20, .085), (2.24, .045), (2.25, .005)], 20, sw('steel'), 'steel')
for s in (1, -1):
    rr = np.linspace(.09, 1.24, 14); ch = np.interp(rr / 1.24, [0, .2, .45, .75, .93, 1], [.11, .15, .205, .175, .12, .05]); an = np.arctan2(1.55 / (2 * np.pi), rr); L = []
    for r_, c_, a__ in zip(rr, ch, an): t = np.linspace(0, 2 * np.pi, 13); u = .5 * c_ * np.cos(t); v = np.interp(r_ / 1.24, [0, .3, 1], [.055, .035, .010]) * .5 * np.sin(t) * 1.3; L.append(np.stack([2.13 + u * np.sin(a__) + v * np.cos(a__), np.full(13, s * r_), s * (u * np.cos(a__) - v * np.sin(a__))], -1))
    G = np.array(L); cc = G.mean(1, keepdims=True); st = np.stack(np.meshgrid(np.linspace(0, 1, 14), np.linspace(0, 1, 13), indexing='ij'), -1); sheet(C, 'blades', G, st, sw('wood'), 'wood', out=lambda g: g - cc)
occlude(C); P, N, A, I, nm = raster(C); T = lambda k: np.isin(I, [i for i, n in enumerate(nm) if n.startswith(k)]); x, y, z = P[..., 0], P[..., 1], P[..., 2]; az = np.abs(z)
# ---------- 칠 ----------
ORG = np.array([.640, .185, .016]); RED = np.array([.420, .014, .013]); col = np.zeros((S, S, 3), np.float32) + ORG; rough = np.full((S, S), .62, np.float32); met = np.zeros((S, S), np.float32); h = np.full((S, S), .80, np.float32); n1 = noise(P, 1.3, 1); n2 = noise(P, 7., 2); n3 = noise(P, 30., 3, 2)
FLAT = dict(dark=(.012, .012, .013), fin=(.060, .058, .055), steel=(.23, .23, .235), rust=(.10, .052, .030), org=tuple(ORG), blk=(.020, .020, .022), tire=(.022, .021, .020), lea=(.095, .042, .018), hole=(.010, .009, .008), suit=(.092, .064, .034), cap=(.052, .025, .013), nape=(.046, .022, .012), ear=(.040, .020, .011), seam=(.075, .038, .020), fur=(.058, .034, .019), belt=(.235, .195, .120), canv=(.150, .132, .078), cord=(.30, .27, .20), skin=(.36, .20, .125), lens=(.030, .036, .042), gog=(.030, .028, .026), scarf=(.52, .50, .455), glass=(.5, .55, .58), wood=(.165, .072, .026)); RGH = dict(fin=.55, steel=.38, lea=.55, tire=.9, blk=.45, wood=.32, cap=.46, nape=.55, ear=.42, seam=.45, fur=.98, belt=.85, canv=.90, cord=.8, skin=.6, lens=.06, gog=.35, suit=.90, scarf=.70, dark=.8, hole=.95, rust=.8, glass=.1); MET = dict(fin=.55, steel=.9, rust=.4)
for k, c in FLAT.items(): m = T(k) & ~T('blkx'); col[m] = c; rough[m] = RGH.get(k, .6); met[m] = MET.get(k, 0)
W = T('up') | T('lo'); H = T('hor') | T('ver'); FU = T('fus')
for k, f, w in (('fur', 90., .55), ('suit', 22., .16), ('canv', 14., .10), ('cap', 30., .14), ('scarf', 26., .10), ('ear', 30., .10)): m = T(k); q = noise(P, f, 21, 3); col[m] *= (1 + w * q)[m][:, None]; h[m] = np.clip(.72 + (.22 if k == 'fur' else .10) * q, 0, 1)[m]
# 갈빗대: 천 아래로 살짝 도드라지고, 사이는 우묵하다
for M, d, o, ax in ((W, .305, .152, az), (T('hor'), .26, .10, az), (T('ver'), .24, .12, y)):
    f = np.abs(((ax - o) / d + .5) % 1 - .5) * d; h[M] = (.70 + .10 * np.exp(-(f / .011) ** 2) + .055 * np.cos((f / d) * 2 * np.pi) * .5)[M]; tape = np.exp(-(f / .017) ** 4); col[M] *= (1 + .070 * tape[..., None])[M]
col[W] *= 1 - .10 * np.exp(-((x - np.where(T('up'), .96, .36)) / .05) ** 2)[W][:, None] * .6
# 동체: 앞은 쇠판, 뒤는 천. 이음매와 세로 뼈대
for a in (1.02, .52): m = FU & (np.abs(x - a) < .006); h[m] = .45; col[m] *= .55
for a in np.arange(-1.9, -4.8, -.48): f = np.abs(x - a); h[FU] += (.030 * np.exp(-(f / .012) ** 2))[FU]
for b in (-.30, .02, .28): m = FU & (x < .5); h[m] += (.045 * np.exp(-((y - (b * np.clip((x + 5.2) / 5, .1, 1) + .06)) / .010) ** 2))[m]
riv = FU & (x > .5) & (np.abs(((np.arctan2(y, az) * 9) % 1) - .5) < .10) & ((np.abs(x - 1.045) < .006) | (np.abs(x - .545) < .006)); h[riv] = .92
panel = FU & (x > .56) & (x < .98) & (np.abs(np.abs(y + .12) - .17) < .005); h[panel] = .45; col[panel] *= .6
AG = FU & (y > .235) & (x > -.02); col[AG] = (.020, .021, .024); rough[AG] = .85; m = T('ring'); col[m] = ORG * .95; rough[m] = .45; m = T('eng'); col[m] = (.105, .108, .112); met[m] = .6; rough[m] = .45
m = T('fin'); s_ = np.sqrt(y * y + z * z); col[m] *= (.65 + .7 * (np.abs((s_ / .016) % 1 - .5) < .25))[m][:, None]
# 일장기
def disc(m, u, v, r): d = np.hypot(u, v) - r; k = np.clip(.5 - d / .004, 0, 1) * m; col[:] = col * (1 - k[..., None]) + RED * k[..., None]
disc(T('upT'), x - .44, az - 4.02 + .0, .44) if False else None; disc(T('upT'), x - .46, az - 3.62, .47); disc(T('loB'), x + .10, az - 3.10, .43); disc(FU, x + 2.55, y - .02, .235)
# 때: 배기, 기름, 바랜 데, 흙
st = np.clip(1 - (x - .9) / -3.4, 0, 1) * (x < .95) * np.exp(-((y + .42 + .02 * n1) / .15) ** 2) * FU; col *= 1 - .72 * (st * (.75 + .25 * n2))[..., None]; m = FU | W | H; f = np.clip(.5 + .5 * n1, 0, 1); col[m] *= (.90 + .16 * f + .035 * n2 + .025 * n3)[m][:, None]; col[m] = (col * [1.0, 1.02, 1.10])[m] * .96 + .012 * f[m][:, None]
mud = np.clip((-y - .30) / .30, 0, 1) * FU * np.clip(.55 + .8 * n2, 0, 1) * (x < .9); col = col * (1 - .40 * mud[..., None]) + np.array([.12, .082, .050]) * (.40 * mud)[..., None]; rough = np.clip(rough + .10 * n2 * m + .12 * mud, .05, 1)
wk = T('upT') | T('loT'); walk = T('loT') & (az < .72) & (az > .40) & (x > -.60) & (x < .25); col[walk] = col[walk] * .16 + .010; rough[walk] = .95
g = noise(P * [.35, 1, 6], 1.6, 9); col[W] *= (1 + .055 * g)[W][:, None]
ao = np.clip(.10 + .95 * A, 0, 1); I2 = I.copy(); col, rough, met, ao, h = [fill(v, I2) for v in (col, rough, met, ao, h)]
PIV = dict(ailR=[[.06, 1.40, 2.75], [0, .0175, 1]], ailL=[[.06, 1.40, -2.75], [0, .0175, -1]], rudder=[[hinge, 0, 0], [0, 1, 0]], elev=[[-4.60, .245, 0], [0, 0, 1]])
save(C, 'ki9', col, rough, met, ao, h, PIV, 5600)
