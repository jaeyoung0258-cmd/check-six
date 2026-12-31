"""옛 연습기 모형을 만드는 부품. 형태는 수치로 쌓고(동체는 단면, 날개는 익형), 무늬는 그림판의 점마다 기체 위의 자리를 찾아 칠한다
좌표는 게임과 같다: x 앞, y 위, z 오른쪽(m)"""
import numpy as np, json, base64
from scipy.ndimage import distance_transform_edt, gaussian_filter
S = 2048
class Craft:
    def __init__(s): s.parts = []
    def add(s, node, P, N, UV, F, isl): s.parts.append(dict(node=node, P=np.asarray(P, float), N=np.asarray(N, float), UV=np.asarray(UV, float), F=np.asarray(F, int), isl=isl))
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def gridfaces(m, n, flip=False):
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n - 1), indexing='ij'); a = (i * n + j).ravel(); b = a + 1; c = a + n; d = c + 1; F = np.r_[np.c_[a, c, b], np.c_[b, c, d]]; return F[:, ::-1] if flip else F
def gridnormal(G, wrap=False):
    du = np.gradient(G, axis=0); dv = (np.roll(G, -1, 1) - np.roll(G, 1, 1)) / 2 if wrap else np.gradient(G, axis=1); return unit(np.cross(du, dv))
def rect(st, r): return np.stack([(r[0] + st[..., 0] * (r[2] - r[0])) / S, (r[1] + st[..., 1] * (r[3] - r[1])) / S], -1)
def sheet(C, node, G, st, r, isl, N=None, out=None):
    """격자 G[m,n,3] 한 장. st 는 그림판 안의 자리(0~1). out 은 바깥쪽을 가리키는 함수"""
    m, n = G.shape[:2]; N = gridnormal(G) if N is None else N; o = out(G) if out is not None else None
    if o is not None and (N * o).sum(-1).mean() < 0: N = -N
    F = gridfaces(m, n); P = G.reshape(-1, 3); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); a = (fn * N.reshape(-1, 3)[F].mean(1)).sum(-1); F = np.where((a < 0)[:, None], F[:, ::-1], F); ok = np.linalg.norm(fn, axis=-1) > 1e-9; C.add(node, P, N.reshape(-1, 3), rect(st, r).reshape(-1, 2), F[ok], isl)
def naca(x, t, m=.02, p=.4):
    yt = 5 * t * (.2969 * np.sqrt(np.maximum(x, 0)) - .1260 * x - .3516 * x ** 2 + .2843 * x ** 3 - .1036 * x ** 4); yc = np.where(x < p, m / p ** 2 * (2 * p * x - x * x), m / (1 - p) ** 2 * (1 - 2 * p + 2 * p * x - x * x)) if m else 0 * x; return yc + yt, yc - yt
def foil(C, node, secs, f0, f1, rT, rB, isl, up=(0, 1, 0), n=15, box=None, sym=False, nose=0.):
    """날개꼴 한 토막. secs: [(앞전 점, 시위, 두께비)]. f0~f1 시위의 어느 만큼. up 두께 방향. box=(x0,x1,s0,s1) 그림판에서 이 판이 맡는 범위
       nose>0 이면 조종면처럼 앞을 둥글게"""
    up = np.array(up, float); lo = np.array([s[0] for s in secs], float); ch = np.array([s[1] for s in secs]); th = np.array([s[2] for s in secs]); m = len(secs)
    k = (1 - np.cos(np.linspace(0, np.pi, n))) / 2 if f0 <= 0 else np.linspace(0, 1, max(5, n // 2)) ** 1.; x = f0 + (f1 - f0) * (k if f1 >= 1 or f0 > 0 else (1 - np.cos(np.linspace(0, np.pi / 2, n))));
    T, B = [], []
    for i in range(m):
        a, b = naca(x, th[i], 0 if sym else .02)
        if f0 > 0: e = np.clip((x - f0) / max(nose, 1e-6), 0, 1) if nose else np.ones_like(x); q = np.sqrt(np.clip(1 - (1 - e) ** 2, 0, 1)); mid = (a + b) / 2; a, b = mid + (a - mid) * q, mid + (b - mid) * q
        base = lo[i] + np.outer(-x * ch[i], [1, 0, 0]); T.append(base + np.outer(a * ch[i], up)); B.append(base + np.outer(b * ch[i], up))
    T, B = np.array(T), np.array(B); loop = np.concatenate([T[:, ::-1], B[:, 1:]], 1); N = gridnormal(loop); c = loop.mean(1, keepdims=True); N = np.where(((N * (loop - c)).sum(-1).mean() < 0), -N, N); q = T.shape[1]; Nt, Nb = N[:, :q][:, ::-1], N[:, q - 1:]
    sp = np.array([np.linalg.norm(l - lo[0]) for l in lo]); x0, x1, s0, s1 = box; st = lambda G: np.stack([(x1 - G[..., 0]) / (x1 - x0), np.repeat(((np.abs(G[..., 2]) if abs(up[1]) > .5 else G[..., 1]) - s0)[..., None] / (s1 - s0), 1, -1)[..., 0]], -1)
    sheet(C, node, T, st(T), rT, isl + 'T', Nt); sheet(C, node, B, st(B), rB, isl + 'B', Nb); void = sp
    return T, B
def cap(C, node, T, B, i, r, isl, nrm):
    """토막의 옆 마개"""
    G = np.stack([T[i], (T[i] + B[i]) / 2, B[i]]); st = np.stack(np.meshgrid(np.linspace(0, 1, 3), np.linspace(0, 1, G.shape[1]), indexing='ij'), -1); sheet(C, node, G, st, r, isl, np.broadcast_to(np.array(nrm, float), G.shape).copy())
def body(C, node, X, prof, nseg, rR, rL, isl):
    """동체. prof(x) -> (반폭, 위, 아래, 가운데 높이, 위 지수, 아래 지수)"""
    th = np.linspace(-np.pi / 2, np.pi / 2, nseg); Gs = []
    for x in X:
        w, yt, yb, ym, nt, nb = prof(x); c, s = np.cos(th), np.sin(th); n = np.where(s >= 0, nt, nb); z = w * np.sign(c) * np.abs(c) ** (2 / n); y = np.where(s >= 0, ym + (yt - ym) * np.abs(s) ** (2 / n), ym - (ym - yb) * np.abs(s) ** (2 / n)); Gs.append(np.stack([np.full(nseg, x), y, z], -1))
    G = np.array(Gs); full = np.concatenate([G, (G * [1, 1, -1])[:, ::-1][:, 1:-1]], 1); N = gridnormal(full, True); c = full.mean(1, keepdims=True); N = -N if (N * (full - c)).sum(-1).mean() < 0 else N
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G[len(X) // 3], axis=0), axis=-1))]; t = L / L[-1]; s_ = (X.max() - X) / (X.max() - X.min()); st = np.stack(np.meshgrid(s_, 1 - t, indexing='ij'), -1); sheet(C, node, G, st, rR, isl + 'R', N[:, :nseg]); GL = G * [1, 1, -1]; NL = N[:, :nseg] * [1, 1, -1]; sheet(C, node, GL, st, rL, isl + 'L', NL); return G
def spin_(C, node, prof, n, r, isl, axis=(0, 0), sgn=1):
    """x 축 둘레로 돌린 면. prof: [(x, 반지름)]"""
    a = np.linspace(0, 2 * np.pi, n + 1); X = np.array(prof, float); G = np.stack([np.repeat(X[:, :1], n + 1, 1), axis[0] + X[:, 1:] * np.cos(a), axis[1] + X[:, 1:] * np.sin(a)], -1); d = np.gradient(X, axis=0); nr = np.stack([-d[:, 1], d[:, 0]], -1); nr = unit(nr); nr = (-nr if nr[:, 1].mean() < -.05 else nr) * sgn; N = np.stack([np.repeat(nr[:, :1], n + 1, 1), nr[:, 1:] * np.cos(a), nr[:, 1:] * np.sin(a)], -1); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=-1))]; st = np.stack(np.meshgrid(L / L[-1], a / (2 * np.pi), indexing='ij'), -1); sheet(C, node, G, st, r, isl, N)
def rod(C, node, a, b, ra, rb, n, r, isl, flat=1., cap_=True):
    """a 에서 b 까지의 막대. flat<1 이면 앞뒤로 긴 유선형"""
    a, b = np.array(a, float), np.array(b, float); d = unit(b - a); u = np.array([1., 0, 0]) - d * d[0]; u = unit(u) if np.linalg.norm(u) > .1 else unit(np.cross(d, [0, 1, 0])); v = np.cross(d, u); t = np.linspace(0, 2 * np.pi, n + 1); ring = np.outer(np.cos(t), u) + np.outer(np.sin(t), v) * flat; nn = unit(np.outer(np.cos(t), u) * flat + np.outer(np.sin(t), v)); G = np.stack([a + ring * ra, b + ring * rb]); st = np.stack(np.meshgrid([0, 1], t / t[-1], indexing='ij'), -1); sheet(C, node, G, st, r, isl, np.stack([nn, nn]))
    if cap_:
        for p, q, s in ((a, ra, -1), (b, rb, 1)): R = p + ring * q; G = np.stack([np.repeat(p[None], n + 1, 0), R]); sheet(C, node, G, np.stack(np.meshgrid([0, .1], t / t[-1], indexing='ij'), -1), r, isl, np.broadcast_to(d * s, G.shape).copy())
def ball(C, node, c, rad, r, isl, n=14, m=9, sq=(1, 1, 1), lo=0., hi=1.):
    a = np.linspace(0, 2 * np.pi, n + 1); e = np.linspace(-np.pi / 2 + np.pi * lo, -np.pi / 2 + np.pi * hi, m); N = np.stack([np.outer(np.cos(e), np.cos(a)), np.outer(np.sin(e), np.ones_like(a)), np.outer(np.cos(e), np.sin(a))], -1); G = np.array(c) + N * rad * np.array(sq); st = np.stack(np.meshgrid(np.linspace(0, 1, m), a / a[-1], indexing='ij'), -1); sheet(C, node, G, st, r, isl, unit(N / np.array(sq)))
def poly(C, node, L, r, isl, two=False):
    """평평한 조각(바람막이 유리 등)"""
    L = np.array(L, float); n = unit(np.cross(L[1] - L[0], L[2] - L[0])); F = [[0, i, i + 1] for i in range(1, len(L) - 1)]; st = np.linspace(0, 1, len(L))[:, None] * [1, 1]; C.add(node, L, np.repeat(n[None], len(L), 0), rect(st, r), F, isl)

# ---------- 그림판 ----------
def raster(C):
    P = np.zeros((S, S, 3), np.float32); N = np.zeros((S, S, 3), np.float32); A = np.ones((S, S), np.float32); I = np.zeros((S, S), np.int16); names = ['']; idx = {}
    for q in C.parts:
        if q['isl'] not in idx: idx[q['isl']] = len(names); names.append(q['isl'])
        k = idx[q['isl']]; U = q['UV'] * S; F = q['F']; ao = q.get('ao', np.ones(len(U)))
        for f in F:
            a, b, c = U[f]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, S - 1), min(y1, S - 1); d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(d) < 1e-9: continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); w0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; w1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; w2 = 1 - w0 - w1; m = (w0 >= -.02) & (w1 >= -.02) & (w2 >= -.02)
            if not m.any(): continue
            yy, xx = np.nonzero(m); w = np.stack([w0[m], w1[m], w2[m]], -1); yy += y0; xx += x0; P[yy, xx] = w @ q['P'][f]; N[yy, xx] = w @ q['N'][f]; A[yy, xx] = w @ ao[f]; I[yy, xx] = k
    return P, unit(N), A, I, names
def occlude(C, rays=72, far=2.2, seed=3):
    """꼭짓점마다 하늘이 얼마나 보이는지"""
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    V, F, o = [], [], 0
    for q in C.parts:
        if q['node'] in ('glass',): continue
        V += [tuple(p) for p in q['P']]; F += [tuple(int(i) + o for i in f) for f in q['F']]; o += len(q['P'])
    T = BVHTree.FromPolygons(V, F); r = np.random.default_rng(seed); D = unit(r.normal(size=(rays, 3)))
    for q in C.parts:
        ao = np.ones(len(q['P']))
        if q['node'] != 'glass':
            for i, (p, n) in enumerate(zip(q['P'], q['N'])):
                h, w = 0, 0; org = Vector(p + n * .012)
                for d in D:
                    c = d @ n
                    if c < 0: d, c = -d, -c
                    if c < .08: continue
                    w += c; hit = T.ray_cast(org, Vector(d), far)
                    if hit[0] is None: h += c
                    else: h += c * min(1, (hit[3] / far)) ** 1.5 * .8
                ao[i] = h / max(w, 1e-6)
        q['ao'] = ao
def fill(X, I):
    """섬 밖으로 번지게"""
    ix = distance_transform_edt(I == 0, return_distances=False, return_indices=True); return X[tuple(ix)]
def seg(d, w): return np.clip(1 - np.abs(d) / w, 0, 1)
def noise(P, f, seed=0, oct=4):
    """자리에 따른 얼룩(-1~1)"""
    r = np.random.default_rng(seed); out = np.zeros(P.shape[:-1], np.float32); amp, tot = 1., 0.
    for o in range(oct):
        g = r.normal(size=(32, 32, 32)).astype(np.float32); q = P * f * 2 ** o + r.uniform(0, 32, 3); i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); v = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1): v = v + g[(i[..., 0] + a) % 32, (i[..., 1] + b) % 32, (i[..., 2] + c) % 32] * (t[..., 0] if a else 1 - t[..., 0]) * (t[..., 1] if b else 1 - t[..., 1]) * (t[..., 2] if c else 1 - t[..., 2])
        out += v * amp; tot += amp; amp *= .55
    return np.clip(out / tot, -1.6, 1.6)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
def save(C, id, col, rough, metal, ao, hgt, piv, scale=4400, root='/home/claude/check-six/planes/'):
    from PIL import Image
    nodes = {}
    for q in C.parts: nodes.setdefault(q['node'], []).append(q)
    piv = {k: v for k, v in piv.items()}; out = [dict(plane=id, scale=scale, pivots=piv, crew=[])]; b = lambda a: base64.b64encode(a.tobytes()).decode()
    for k in ['main', 'prop', 'blades', 'ailR', 'ailL', 'rudder', 'elev', 'glass']:
        if k not in nodes: continue
        P = np.concatenate([q['P'] for q in nodes[k]]); N = unit(np.concatenate([q['N'] for q in nodes[k]])); U = np.concatenate([q['UV'] for q in nodes[k]]); o = 0; F = []
        for q in nodes[k]: F.append(q['F'] + o); o += len(q['P'])
        F = np.concatenate(F); row = dict(node=k, p=b(np.round(P * scale).astype(np.int16)), n=b(np.round(N * 127).astype(np.int8)), u=b(np.round(np.clip(U, 0, 1) * 65535).astype(np.uint16)), i=b(F.astype(np.uint32 if len(P) > 65535 else np.uint16)))
        if len(P) > 65535: row['w'] = 1
        out.append(row); print(k, len(P), 'v', len(F), 't', P.min(0).round(2), P.max(0).round(2))
    json.dump(out, open(f'{root}{id}.json', 'w'), separators=(',', ':')); Image.fromarray((np.clip(srgb(np.clip(col, 0, 1)), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{root}{id}.webp', quality=88, method=6)
    M = np.stack([ao, rough, metal], -1); Image.fromarray((np.clip(M, 0, 1) * 255 + .5).astype(np.uint8)).resize((S // 2, S // 2), Image.LANCZOS).save(f'{root}{id}_m.webp', quality=86, method=6); h = (np.clip(hgt, 0, 1) * 255 + .5).astype(np.uint8); Image.fromarray(np.stack([h] * 3, -1)).save(f'{root}{id}_h.webp', quality=86, method=6)
