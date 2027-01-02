"""5월의 숲 여덟 가지。한 장에 나무 너덧 그루가 어깨를 맞대고 선다。잎의 덩어리를 공으로 놓고, 앞에 있는 것부터 그린다。活葉樹5(0-4)、소나무가 섞인 것2(5,6)、잣나무1(7)
   出来上がりは、灰色の4枚を上から下へ並べた webp(tree.webp と同じ並び): 形、明るさ(中と下は暗く、上と外は明るい)、새잎의 색(1 이면 밝은 연두)、横の向き(.5 が正面)
   1枚の横は、木の高さの WIDE 倍。描く側(grove.js)の板の幅と合わせる
     python tools/land/make_leaf.py [出す先]"""
import numpy as np, math, os, sys
from PIL import Image
W, H, K, WIDE = 256, 256, 3, 1.3; OUT = sys.argv[1] if len(sys.argv) > 1 else 'war/'
class Tree:
    def __init__(s, seed):
        s.r = np.random.default_rng(seed); w, h = W * K, H * K; s.z = np.full((h, w), -9.); s.a = np.zeros((h, w), bool); s.c = np.zeros((h, w, 3)); s.c[...] = (.35, .2, .5)
    def px(s, p): return (W * K * (.5 + p[0] / WIDE), H * K * (.992 - p[1] * .972))
    def ball(s, p, R, ao, tip, nx, sq=.86):      # 잎 한 덩어리
        cx, cy = s.px(p); rx, ry = R * W * K / WIDE, R * sq * H * K * .972; x0, x1, y0, y1 = max(0, int(cx - rx - 1)), min(W * K, int(cx + rx + 2)), max(0, int(cy - ry - 1)), min(H * K, int(cy + ry + 2))
        if x1 <= x0 or y1 <= y0: return
        Y, X = np.mgrid[y0:y1, x0:x1]; u, v = (X + .5 - cx) / rx, (cy - Y - .5) / ry; a = np.arctan2(v, u); ph = s.r.uniform(0, 6.28, 3); rim = 1 + .13 * np.sin(a * 5 + ph[0]) + .11 * np.sin(a * 9 + ph[1]) + .08 * np.sin(a * 15 + ph[2]); q = (u * u + v * v) / rim ** 2; m = q < 1; n = np.sqrt(np.clip(1 - q, 0, 1)); z = p[2] + R * n; m &= z > s.z[y0:y1, x0:x1]
        sh = ao * (.60 + .46 * np.clip(.25 + .75 * v + .25 * n, 0, 1.2)) * (.90 + .2 * s.r.random(u.shape)); C = np.stack([np.clip(sh, 0, 1), np.clip(tip * (.55 + .6 * np.clip(v + .3, 0, 1)), 0, 1), np.clip(.5 + .5 * (nx * .62 + u * .46), 0, 1)], -1)
        s.z[y0:y1, x0:x1][m] = z[m]; s.a[y0:y1, x0:x1] |= m; s.c[y0:y1, x0:x1][m] = C[m]
    def stem(s, a, b, r0, r1, ao=.30):
        a, b = np.array(a, float), np.array(b, float); n = max(2, int(np.linalg.norm(b - a) / .006))
        for i in range(n + 1): t = i / n; p = a + (b - a) * t; s.ball(p, r0 + (r1 - r0) * t, ao, 0, 0, 1)
    def done(s):
        al = s.a.astype(float).reshape(H, K, W, K).mean((1, 3)); pm = (s.c * s.a[..., None]).reshape(H, K, W, K, 3).mean((1, 3)); col = pm / np.maximum(al, 1e-3)[..., None]; m = al > .02
        for _ in range(12):                      # 形の外へ色をにじませる
            P = np.pad(col * m[..., None], ((1, 1), (1, 1), (0, 0))); M = np.pad(m.astype(float), 1); S = sum(np.roll(P, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1))[1:-1, 1:-1]; n = sum(np.roll(M, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1))[1:-1, 1:-1]; g = (~m) & (n > 0); col[g] = S[g] / n[g][:, None]; m = m | g
        return al, col
def dome(T, c, R, n, r0, r1, ao, tip, low=-.55, sq=(1, .8, 1), sx=0.):       # 덩어리 하나의 겉에 작은 잎 뭉치를 붙인다。위쪽일수록 밝다
    r = T.r
    for _ in range(n):
        v = r.normal(size=3); v /= np.linalg.norm(v)
        if v[1] < low: continue
        p = np.array(c) + v * np.array(sq) * R * r.uniform(.80, 1.04); T.ball(p, r.uniform(r0, r1), ao * (.50 + .36 * (v[1] * .5 + .5) ** .8 + .22 * max(0, p[1] - .55)), tip * r.uniform(.35, 1) * (.5 + .5 * v[1]), ((c[0] - sx) * 4.2 + v[0]) / 1.5)
def broad(T, x, z, h, w, tip, low=.04):          # 참나무、신갈나무 같은 둥근 나무 하나。높이 h、반지름 w
    r = T.r; L = []; m = int(9 + 26 * w); T.stem([x, 0, z - .02], [x, h * .6, z - .02], .012, .008)
    for i in range(m):
        t = (i + .5) / m; a = i * 2.4 + r.uniform(-.5, .5); y = h * (low + (.90 - low) * t ** .85); q = (y / h - .42) / .62; R_ = w * math.sqrt(max(.03, 1 - q * q)); d = R_ * r.uniform(.40, .82); rr = r.uniform(.060, .092) * (.7 + 1.1 * w); L.append(([x + math.sin(a) * d, y, z + math.cos(a) * d * .8], rr))
    L.append(([x, h * .46, z - .05], w * .66))
    for c, rr in sorted(L, key=lambda q: q[0][2]): dome(T, c, rr, int(120 * (rr / .08) ** 1.6), .012, .023, .50 + .52 * (c[1] / .95), tip, sx=x)
def pine(T, x, z, h, lean):                      # 소나무。붉은 줄기와、층이 진 솔잎 덩어리
    r = T.r; pts = [np.array([x, 0., z])]; dx = lean
    for i in range(14): dx += r.normal(0, .05) - (pts[-1][0] - x) * .20; pts.append(pts[-1] + np.array([dx * .05, h / 15, 0]))
    for i in range(14): T.stem(pts[i], pts[i + 1], .011 * (1 - i / 20), .011 * (1 - (i + 1) / 20), .46)
    for j in range(15):
        q = r.uniform(.40, 1) ** .8; c = pts[min(13, int(q * 14))]; a = j * 2.4 + r.uniform(-.5, .5); L = (.06 + .16 * r.random()) * (1.25 - q * .72); e = c + np.array([math.sin(a) * L, .02 + .03 * r.random(), math.cos(a) * L * .8]); T.stem(c, e, .005, .003, .34); dome(T, e, r.uniform(.060, .095), 80, .010, .019, .70, .10, -.15, (1.15, .50, 1), sx=x)
def cone(T, x, z, h, w):                         # 잣나무。위로 좁아진다
    r = T.r; T.stem([x, 0, z], [x, h * .9, z], .010, .003, .30); y = .03; a = 0
    while y < .96:
        t = 1 - y / .97; R = w * t ** .8
        for _ in range(int(5 + 9 * t)): a += 2.4 + r.normal(0, .2); d = R * r.uniform(.55, 1); T.ball([x + math.sin(a) * d, h * (y - .22 * d), z + math.cos(a) * d * .8], r.uniform(.013, .023), (.26 + .44 * d / max(R, .01)) * (.55 + .5 * y), .08, math.sin(a), .8)
        y += .020
KINDS = [  # [b 활엽 / p 소나무 / c 잣나무, x, z, 높이, 굵기, 새잎]
    [('b', -.40, -.20, .78, .20, .5), ('b', .02, -.28, .97, .23, .9), ('b', .42, -.16, .84, .19, .6), ('b', -.20, .10, .62, .19, .8), ('b', .24, .14, .58, .20, .4)],
    [('b', -.44, -.12, .90, .17, .9), ('b', -.10, -.26, .80, .22, .4), ('b', .30, -.20, .95, .24, .7), ('b', .08, .12, .55, .20, 1.), ('b', .50, .10, .52, .13, .6), ('b', -.36, .16, .48, .17, .5)],
    [('b', -.30, -.22, .96, .26, .6), ('b', .22, -.16, .76, .22, 1.), ('b', .50, -.24, .90, .14, .5), ('b', -.50, .08, .54, .13, .9), ('b', .02, .14, .50, .21, .6)],
    [('b', -.46, -.20, .70, .17, .7), ('b', -.06, -.16, .88, .25, .6), ('b', .36, -.24, .97, .20, .9), ('b', .44, .10, .56, .18, .5), ('b', -.26, .14, .50, .20, 1.)],
    [('b', -.38, -.18, .86, .23, .8), ('b', .14, -.24, .92, .19, .5), ('b', .46, -.14, .72, .17, .9), ('b', -.04, .12, .60, .22, .7), ('b', .34, .18, .44, .17, .5)],
    [('p', -.34, -.10, .92, .08), ('p', .08, -.16, .97, -.06), ('p', .40, -.06, .84, .07), ('b', -.12, .10, .40, .20, .6), ('b', .30, .14, .36, .18, .8), ('b', -.48, .08, .34, .14, .4)],
    [('b', -.40, -.20, .74, .21, .6), ('p', -.02, -.06, .96, .10), ('p', .30, -.14, .88, -.09), ('b', .46, .04, .46, .16, .9), ('b', .06, .14, .38, .20, .5), ('b', -.22, .16, .34, .17, .7)],
    [('c', -.36, -.10, .88, .17), ('c', -.02, -.18, .97, .18), ('c', .32, -.08, .82, .16), ('c', .52, .02, .60, .11), ('b', -.16, .12, .36, .18, .6), ('b', .18, .14, .34, .17, .4)]]
def stand(seed, Q):
    T = Tree(seed)
    for q in sorted(Q, key=lambda q: q[2]): {'b': broad, 'p': pine, 'c': cone}[q[0]](T, *q[1:])
    return T.done()
if __name__ == '__main__':
    L = [stand(3 + i, q) for i, q in enumerate(KINDS)]; im = np.zeros((H * 4, W * 8))
    for i, (a, c) in enumerate(L): x = i * W; im[:H, x:x + W] = a; im[H:2 * H, x:x + W] = c[..., 0]; im[2 * H:3 * H, x:x + W] = c[..., 1]; im[3 * H:, x:x + W] = c[..., 2]
    Image.fromarray((im * 255).astype(np.uint8)).save(OUT + 'leaf.webp', quality=80, method=6); print(os.path.getsize(OUT + 'leaf.webp') // 1024, 'KB', [round(float(a.mean()), 3) for a, _ in L])
    a, ao, tip, nx = [im[i * H:(i + 1) * H, :, None] for i in range(4)]; al = np.array([.070, .125, .030]) * (.10 + 1.3 * ao * ao) * (1 + tip * np.array([.3, .25, -.1])); c = al * (np.array([1., .93, .80]) * np.clip((nx - .5) * 1.5 + .62, 0, 1.3) * 2.6 + np.array([.5, .62, .85]) * .9); bg = np.array([.16, .25, .08]); pv = np.clip(bg * (1 - a) + c * a, 0, 1) ** .45
    S = Image.fromarray((pv * 255).astype(np.uint8)); S.resize((int(W * 8 * .75 * WIDE), int(H * .75))).save(sys.argv[2] if len(sys.argv) > 2 else '/tmp/leaf_view.png')
