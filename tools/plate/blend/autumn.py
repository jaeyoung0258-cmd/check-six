"""1955년 10월, 양양 집 마당. 이 편에서 카메라가 처음으로 땅에 선다. 어머니가 서 있던 자리에서 서쪽 하늘을 올려다본다
   빨래는 게임에서 진짜로 흔들리게 그린다(gam.js). 여기서는 나머지를 두 장으로 굽는다
     base  마당, 울타리, 사립문, 헛간, 들, 뒷산(감나무는 그늘만)      tree  감나무만(비치는 판). 게임에서 바람에 조금씩 흔든다
   python3 autumn.py low|mid|final [base|tree|look|z]"""
import os, sys; os.environ['SEAS'] = 'oct'
from yard import *
import yard, village as vil
from lit import world
CAM = ((4.8, LEVEL + 1.45, 1.2), -.06, .150, 40.); SIZE = (2400, 1130); NAME = 'yard55'; LINE = [np.array(p) for p in ((7.35, LEVEL + 2.42, 2.15), (3.55, LEVEL + 2.86, 5.75), (-.86, LEVEL + 2.30, 9.62))]
R_ = np.random.default_rng(1955)
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
# ---------- 재질 ----------
def through(m, col, k=.5, gain=1.25):      # 잎처럼 뒤에서 온 빛이 비치는 재질
    t = m.t; a = t.nodes.new('ShaderNodeBsdfTranslucent'); x = t.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = k; g = m.mixc(1., col, (gain, gain * 1.02, gain * .92), 'MULTIPLY'); m.link(g, a.inputs[0]); m.color(col); m.link(m.b.outputs[0], x.inputs[1]); m.link(a.outputs[0], x.inputs[2]); m.link(x.outputs[0], t.nodes['Material Output'].inputs[0]); return m
def own(m): q = m.n('ObjectInfo'); c = m.n('SeparateColor'); m.link(q.outputs['Color'], c.inputs[0]); return c.outputs[0]
def put(O, L, name):      # 지어 둔 것을 자리마다 하나씩. 여섯째 수가 단풍 빛깔(0 푸른 노랑, .35 노랑, .55 주황, .78 빨강, 1 갈색)
    out = []
    for x, y, z, a, k, *h in L:
        q = vil.put(O, [(x, y, z, a, k)], name); h = h[0] if h else float(np.clip(R_.normal(.52, .24), 0, 1))
        for o in q: o.color = (h, h, h, 1)
        out += q
    return out
def autumn_mats(M):
    m = Mat('earth', (.3, .22, .15), .95, .08); y, p, f, g, w = (m.attr(k) for k in ('yard', 'road', 'paddy', 'grassy', 'wild')); a = m.noise(.9, 6, .62); b = m.noise(9, 6, .7); c = m.noise(70, 4, .7); streak = m.noise(1, 5, .7, m.pos((34, 2.6, 1)), .8)
    soil = m.mixc(a, (.245, .172, .108), (.405, .302, .198)); soil = m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', b, .42), 1.4, True), soil, (.480, .372, .252)); soil = m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', c, .56), 3.2, True), soil, (.215, .150, .098)); soil = m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', streak, .52), 2.2, True), soil, (.36, .27, .18))
    turf = m.mixc(b, (.105, .088, .034), (.265, .205, .085)); gold = m.mixc(m.noise(2.4, 5, .6), (.345, .240, .070), (.560, .420, .150)); hill = m.mixc(m.noise(.035, 6, .66), (.265, .172, .066), (.450, .315, .128)); hill = m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', m.noise(.16, 5, .7), .52), 2.6, True), hill, (.175, .132, .050)); hill = m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', m.noise(.07, 6, .72), .55), 4., True), hill, (.340, .120, .040)); hill = m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', m.noise(.011, 4, .6), .58), 3.2, True), hill, (.47, .36, .22))
    c_ = m.mixc(g, soil, turf); c_ = m.mixc(f, c_, gold); c_ = m.mixc(w, c_, hill); v = m.n('TexVoronoi', Scale=.62, Randomness=.9); m.link(m.pos(), v.inputs['Vector']); sb = m.t.nodes.new('ShaderNodeVectorMath'); sb.operation = 'DISTANCE'; sb.inputs[1].default_value = (0, 0, 0); ps = m.pos(); m.link(ps, sb.inputs[0]); m.link(v.outputs['Position'], sb.inputs[1]); rg = m.math('SINE', m.math('ADD', m.math('MULTIPLY', sb.outputs['Value'], 205.), m.math('MULTIPLY', m.noise(1.1, 3, .6), 30.))); swept = m.math('MULTIPLY', m.math('MULTIPLY', rg, y), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(.55, 4, .6), .38), 3., True)); c_ = m.mixc(m.math('MULTIPLY', m.math('ADD', swept, .0), .16, True), c_, (.24, .172, .112)); m.color(c_); h = m.math('ADD', m.math('MULTIPLY', c, .42), m.math('ADD', m.math('MULTIPLY', b, .75), m.math('ADD', m.math('MULTIPLY', streak, .35), m.math('MULTIPLY', swept, .20)))); m.bump(h, .021, 1.); M['ground'] = m; void = (y, p); void
    dots = lambda m, col, k=.60: m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', m.noise(46, 3, .6), k), 6, True), col, (.085, .030, .014))
    m = Mat('gamleaf', (.5, .2, .03), .42, .45); c = m.ramp(m.attr('rnd'), [(0., (.150, .165, .030)), (.22, (.330, .270, .035)), (.46, (.560, .270, .028)), (.70, (.560, .130, .020)), (.90, (.400, .055, .016)), (1., (.215, .070, .025))]); c = m.mixc(m.math('MULTIPLY', m.attr('rib'), .32), c, (.62, .45, .16)); through(m, dots(m, c), .55, 1.45); M['gamleaf'] = m
    m = Mat('fallen', (.4, .15, .04), .7, .2); through(m, dots(m, m.ramp(m.attr('rnd'), [(0., (.42, .22, .040)), (.4, (.46, .125, .026)), (.75, (.27, .075, .026)), (1., (.150, .078, .038))]), .56), .30, 1.2); M['fallen'] = m
    m = Mat('gam', (.72, .21, .022), .30, .5, sss=.22); m.set('Subsurface Radius', (.022, .008, .002)); c = m.ramp(m.attr('rnd'), [(0., (.76, .340, .030)), (.5, (.82, .245, .018)), (1., (.74, .130, .012))]); m.color(m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', m.noise(60, 3, .6), .60), 4, True), c, (.30, .055, .012))); M['gam'] = m
    m = Mat('calyx', (.12, .11, .05), .8, .15); m.color(m.ramp(m.noise(40, 3, .6), [(.35, (.070, .058, .028)), (.7, (.200, .165, .080))])); M['calyx'] = m
    m = Mat('autleaf', (.4, .2, .04), .6, .25); o = own(m); c = m.ramp(o, [(0., (.150, .165, .036)), (.14, (.290, .250, .045)), (.32, (.560, .400, .055)), (.52, (.620, .255, .034)), (.72, (.540, .110, .024)), (.88, (.330, .064, .024)), (1., (.240, .135, .052))]); c = m.mixc(m.math('MULTIPLY', m.attr('rnd'), .55), c, m.mixc(1., c, (.50, .42, .40), 'MULTIPLY')); through(m, c, .45, 1.3); M['autleaf'] = m
    m = Mat('poplar', (.5, .4, .06), .55, .3); c = m.ramp(m.attr('rnd'), [(0., (.230, .220, .040)), (.4, (.520, .390, .050)), (1., (.600, .430, .085))]); through(m, c, .50, 1.35); M['poplar'] = m
    m = Mat('rice', (.5, .38, .12), .6, .3); c = m.ramp(m.attr('rnd'), [(0., (.200, .185, .045)), (.35, (.440, .325, .080)), (.7, (.600, .430, .115)), (1., (.700, .530, .180))]); through(m, c, .35, 1.2); M['rice'] = m
    m = Mat('hay', (.3, .22, .1), .75, .2); c = m.ramp(m.attr('rnd'), [(0., (.095, .098, .028)), (.4, (.205, .180, .055)), (.75, (.355, .275, .105)), (1., (.460, .360, .165))]); through(m, c, .30, 1.15); M['hay'] = m
    m = Mat('chili', (.42, .03, .012), .22, .5); m.color(m.ramp(m.attr('rnd'), [(0., (.200, .012, .008)), (.5, (.400, .022, .010)), (1., (.520, .060, .014))])); M['chili'] = m
    m = Mat('weave', (.44, .33, .17), .8, .2); wv = m.noise(1, 3, .6, m.pos((90, 9, 1))); m.color(m.ramp(wv, [(.3, (.235, .165, .080)), (.7, (.520, .400, .215))])); m.bump(wv, .006, .9); M['weave'] = m
    m = Mat('gourd', (.55, .55, .38), .45, .35, sss=.1); m.color(m.mixc(m.noise(3, 4, .6), (.42, .46, .27), (.66, .64, .48))); M['gourd'] = m
    m = Mat('pumpkin', (.5, .25, .08), .5, .35); m.color(m.mixc(m.noise(5, 5, .6), (.40, .185, .055), (.56, .33, .14))); M['pumpkin'] = m; return M
# ---------- 잎 ----------
def leaves(name, P, D, Nn, L, W, mat, rnd, fold=.35, curl=.35, col=None, seg=4):      # 잎 n 장. 붙은 점 P, 뻗는 쪽 D, 겉면 Nn, 길이 L, 너비 W
    n = len(P); r = R_; D = unit(D); S = unit(np.cross(D, Nn)); N_ = np.cross(S, D); u = np.linspace(0, 1, seg + 1); wd = np.sin(np.pi * np.clip(u, 0, 1) ** .82) ** .85; wd[0] = .06; wd[-1] = .015; cu = np.broadcast_to(np.asarray(curl, float), n) * r.uniform(.3, 1.5, n); fo = fold * r.uniform(.4, 1.5, n); tw = r.normal(0, .35, n); V = []; rib = []
    for i, (q, w) in enumerate(zip(u, wd)):
        an = cu * q * 1.6; de = np.where(np.abs(cu) < 1e-3, 1e-3, cu * 1.6); c = P + D * (L * (np.sin(an) / de))[:, None] - N_ * (L * (1 - np.cos(an)) / de)[:, None]; s = S * np.cos(tw * q)[:, None] + N_ * np.sin(tw * q)[:, None]; k = (W * w / 2)[:, None]; up = N_ * (W * w / 2 * fo)[:, None]; V += [c - s * k + up, c, c + s * k + up]; rib += [0, 1, 0]
    V = np.stack(V, 1).reshape(-1, 3); m = 3 * (seg + 1); f = []
    for i in range(seg): a = i * 3; f += [[a, a + 1, a + 4, a + 3], [a + 1, a + 2, a + 5, a + 4]]
    F = (np.array(f)[None] + (np.arange(n) * m)[:, None, None]).reshape(-1, 4); return mesh(name, V, F, mat, attrs={'rnd': np.repeat(rnd, m), 'rib': np.tile(rib, n)}, col=col)
def cards(name, P, size, mat, rnd, up=.3):      # 멀리 있는 나무의 잎. 네모 한 장이 잎 하나
    n = len(P); a = unit(R_.normal(0, 1, (n, 3)) + [0, up, 0]); b = unit(np.cross(a, R_.normal(0, 1, (n, 3)))); c = np.cross(a, b); s = (size * R_.uniform(.6, 1.3, n))[:, None]; V = np.stack([P - b * s - c * s * .6, P + b * s * .2 - c * s * .75, P + b * s + c * s * .2, P - b * s * .2 + c * s * .75], 1).reshape(-1, 3); return mesh(name, V, np.arange(n * 4).reshape(-1, 4), mat, False, attrs={'rnd': np.repeat(rnd, 4)})
# ---------- 감나무 ----------
def persimmon(M, seed=12, H=7.2, nl=3300, nf=270):
    r = np.random.default_rng(seed + 5); L = branchy(TREE, H, seed, trunk=.19, zig=.40, spread=(.5, 1.05), levels=7); O = []; big = [tube(P, R, 14, False) for P, R, lv in L if lv < 3]; mid = [tube(P, R, 7, False) for P, R, lv in L if lv in (3, 4)]; v, F = join(big + mid); O.append(mesh('gamtree', v, F, M['bark'])); tw = [(P, R) for P, R, lv in L if lv >= 5]; O.append(strands('gamtwig', np.array([p for p, _ in tw]), np.array([q for _, q in tw]), M['twig'], {'rnd': r.uniform(.05, .45, len(tw))}))
    y0 = hat(*TREE); ends = [(P, lv) for P, R, lv in L if lv >= 4 and P[-1][1] > y0 + 1.7]; r.shuffle(ends)
    # 열매. 잔가지 끝에 매달려 가지를 조금 누른다
    G_ = []; rn = []; C = []; Q = []; k_ = 0
    for P, lv in ends:
        if k_ >= nf: break
        p = P[-1] + r.normal(0, .02, 3)
        if any(np.linalg.norm(p - q) < .12 for q in Q): continue
        Q.append(p); k_ += 1; s = r.uniform(.038, .049); t = r.uniform(0, 6.28); prof = [(.001, -.80), (.30, -.795), (.66, -.70), (.92, -.42), (1.0, -.05), (.93, .34), (.70, .60), (.38, .68), (.10, .60)]; v, F = lathe([(a * s, b * s) for a, b in prof], 20); an = np.arctan2(v[:, 2], v[:, 0]) + t; v[:, [0, 2]] *= (1 + .035 * np.cos(4 * an))[:, None]; tilt = r.normal(0, .22, 2); v = v + np.stack([v[:, 1] * tilt[0], 0 * v[:, 1], v[:, 1] * tilt[1]], -1); c = p + [0, -.060, 0]; G_.append((v + c, F[:, ::-1])); rn.append(np.full(len(v), np.clip(r.normal(.55, .25), 0, 1)))
        for j in range(4): a = t + j * math.pi / 2; d = np.array([math.cos(a), 0, math.sin(a)]); w = np.array([-math.sin(a), 0, math.cos(a)]); y = .64 * s; C.append((np.array([c + [0, y, 0], c + d * s * .42 + w * s * .30 + [0, y + .06 * s, 0], c + d * s * .86 + [0, y - .02 * s + .10 * s * r.random(), 0], c + d * s * .42 - w * s * .30 + [0, y + .06 * s, 0]]), np.array([[0, 1, 2, 3]])))
        C.append(tube(np.array([c + [0, .62 * s, 0], p + [0, .006, 0]]), .0032, 6))
    v, F = join(G_); O.append(mesh('gams', v, F, M['gam'], attrs={'rnd': np.concatenate(rn)})); v, F = join(C); O.append(mesh('calyx', v, F, M['calyx'], False))
    # 잎. 반쯤 졌다. 남은 잎은 가지 바깥쪽에 처져 달린다
    P_ = []; D_ = []; cl = []
    tips = [(P, lv) for P, R, lv in L if lv >= 4 and P[-1][1] > y0 + 1.4]; keep = r.random(len(tips)) < .62
    for (P, lv), k in zip(tips, keep):
        if not k: continue
        m = r.integers(3, 9); h = r.normal(0, .20)
        for _ in range(m): q = r.uniform(.15, 1.) ** .7 * (len(P) - 1); i = min(len(P) - 2, int(q)); b = P[i] + (P[i + 1] - P[i]) * (q - i); e = unit(P[i + 1] - P[i]); d = e * .55 + r.normal(0, .55, 3) + [0, -.75, 0]; P_.append(b); D_.append(d); cl.append(h)
    P_ = np.array(P_); D_ = np.array(D_); cl = np.array(cl); j = r.permutation(len(P_))[:nl]; P_, D_, cl = P_[j], D_[j], cl[j]; n = len(P_); N_ = unit(np.stack([r.normal(0, .8, n), np.full(n, .55), r.normal(0, .8, n)], -1)); big_ = r.uniform(.075, .135, n); O.append(leaves('gamleaves', P_, D_, N_, big_, big_ * r.uniform(.55, .70, n), M['gamleaf'], np.clip(.52 + cl + r.normal(0, .17, n) + .05 * (P_[:, 1] - y0 - 4), 0, 1))); print('감', len(G_), '잎', n, flush=True); return O
def litter(M):      # 떨어진 잎
    r = np.random.default_rng(91); a = r.uniform(0, 6.28, 520); q = np.abs(r.normal(0, 2.5, 520)) + .1; x = TREE[0] + np.cos(a) * q + .5; z = TREE[1] + np.sin(a) * q * .9 - .3; x = np.r_[x, r.uniform(-6, 12, 150)]; z = np.r_[z, 10.55 - np.abs(r.normal(0, .35, 150)) + .0]; x = np.r_[x, r.uniform(-7, 12, 130)]; z = np.r_[z, r.uniform(2, 19, 130)]; n = len(x); y = relief(x, z)[0] + .012; b = r.uniform(0, 6.28, n); D = np.stack([np.cos(b), r.uniform(-.05, .25, n), np.sin(b)], -1); N_ = unit(np.stack([r.normal(0, .35, n), np.ones(n) * np.where(r.random(n) < .5, 1, -1), r.normal(0, .35, n)], -1)); s = r.uniform(.07, .125, n); return [leaves('litter', np.stack([x, y, z], -1) - D * s[:, None] * .5 + [0, .01, 0], D, N_, s, s * .62, M['fallen'], r.beta(1.6, 1.4, n), .55, -.9)]
# ---------- 땅 ----------
def field(M, fine=.05):
    xs = axis(-1300, -9, 15, 1300, fine); zs = axis(-30, 1., 21, 1700, fine); X, Z = np.meshgrid(xs, zs); H, _ = relief(X, Z); d, q = paddies(X, Z); e = np.abs(Z - ROADZ(X)); wob = .5 * noise(X, Z, 1.7, 201) + .25 * noise(X, Z, .5, 202); inn = sm(10.9, 10.1, Z + .25 * wob) * sm(12.2, 11.3, X + .3 * wob) * sm(-11.5, -10.4, X); gate_ = sm(2.6, 1.3, np.abs(X - 6.1) + .4 * wob) * sm(9.5, 10.5, Z) * sm(14.5, 13.2, Z); road = np.maximum(sm(2.1, 1.3, e + .35 * wob), gate_); path = max_(X, Z, wob); pad = sm(20.6, 21.4, Z + 3 * noise(X, Z, 20, 44)) * sm(.35, .8, d); R = np.hypot(X, (Z - 8) * .9); D = dem(X, Z); slope = np.clip(np.abs(D - dem(X + 14, Z)) / 14 + np.abs(D - dem(X, Z + 14)) / 14, 0, 1); wild = np.clip(sm(.03, .10, slope) * sm(80, 180, R) + sm(620, 900, R), 0, 1); bare_ = np.clip(np.maximum(np.maximum(inn, road), path), 0, 1); grassy = np.clip(1 - bare_, 0, 1) * (1 - pad); pad = pad * (1 - bare_); H = mix(H, LEVEL + (H - LEVEL) * .16 + .006 * noise(X, Z, .33, 204), np.clip(np.maximum(bare_, sm(12.5, 11, Z)), 0, 1)); H += .10 * grassy * sm(11, 12, Z) * (.4 + .6 * noise(X, Z, .8, 203)) * sm(60, 30, Z)
    cart = np.interp(Z, [5, 9, 11, 14, 17, 20.4, 23.8, 60], [5.6, 6.0, 6.15, 6.25, 6.5, 6.9, 7.7, 12.]); rut = np.exp(-((np.abs(X - cart - .12 * noise(X * 0, Z, 2.2, 205)) - .62) / .085) ** 2) * sm(8.4, 10.6, Z) * sm(60, 30, Z); H -= .034 * rut * (.7 + .5 * noise(X, Z, .6, 206)); H += .007 * noise(X, Z, .62, 207) + .006 * noise(X, Z, .24, 208) + .005 * noise(X, Z, .11, 209)
    e2 = Z - ROADZ(X); H -= .030 * np.exp(-((np.abs(e2) - .66) / .095) ** 2) * (.6 + .6 * noise(X, Z, .9, 210)) * sm(60, 30, np.abs(X))
    V = np.stack([X, H, Z], -1).reshape(-1, 3); o = mesh('ground', V, grid_faces(len(xs), len(zs)), M['ground'], attrs={'yard': inn, 'road': road, 'paddy': pad, 'grassy': grassy, 'wild': wild}); print('땅', len(V), flush=True); return [o]
def max_(X, Z, wob): dd, _ = seg(X, Z, TRACK[0][0]); return sm(1.5, .7, dd + .4 * wob)
def crumbs(M):      # 마당의 잔돌과 지푸라기
    r = np.random.default_rng(92); O = []; v, F = join([blob([x, hat(x, z) + .004, z], s, .7, 8, int(r.integers(99)), .25) for x, z, s in zip(r.uniform(-5, 11, 260), r.uniform(4, 13.5, 260), r.gamma(2., .006, 260) + .006)]); O.append(mesh('pebble', v, F, M['stone'])); n = 2600; x = r.uniform(-6, 11, n); z = r.uniform(4, 14, n); y = relief(x, z)[0] + .006; a = r.uniform(0, 6.28, n); l = r.uniform(.03, .16, n); b = np.stack([x, y, z], -1); d = np.stack([np.cos(a), r.uniform(-.02, .12, n), np.sin(a)], -1); O.append(strands('bits', b[:, None] + d[:, None] * l[:, None, None] * np.linspace(0, 1, 3)[None, :, None], .0016, M['straw'], {'rnd': r.uniform(.4, 1, n), 'age': r.uniform(0, .5, n)})); return O
def tufts(M):      # 울 밑과 길가의 풀, 억새
    r = np.random.default_rng(93); X = []; Z = []; H = []
    for P, _ in FENCES + [([(GATE[1], 10.8), (8.3, 9.1)], 0)]:
        P = np.array(P, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = int(t[-1] * 26); s = r.uniform(0, t[-1], n); X.append(np.interp(s, t, P[:, 0]) + r.normal(0, .16, n)); Z.append(np.interp(s, t, P[:, 1]) + r.normal(0, .16, n)); H.append(r.uniform(.10, .46, n))
    n = 9000; x = r.uniform(-34, 40, n); z = r.uniform(11.4, 22, n); e = np.abs(z - ROADZ(x)); ok = (e > 1.9) & (noise(x, z, 1.9, 94) > -.35) & ~((np.abs(x - 6.1) < 1.9) & (z < 14.4)); dd, _ = seg(x, z, TRACK[0][0]); ok &= dd > .9; X.append(x[ok]); Z.append(z[ok]); H.append(r.uniform(.16, .62, ok.sum())); X, Z, H = np.concatenate(X), np.concatenate(Z), np.concatenate(H); Y = relief(X, Z)[0]; k = 15; m = len(X); a = r.uniform(0, 6.28, (m, k)); l = H[:, None] * r.uniform(.5, 1.15, (m, k)); b = np.stack([X[:, None] + r.normal(0, .045, (m, k)), np.repeat(Y[:, None] - .02, k, 1), Z[:, None] + r.normal(0, .045, (m, k))], -1); t = np.linspace(0, 1, 5)[None, None, :, None]; C = b[:, :, None] + (np.stack([np.cos(a) * .42, np.ones((m, k)), np.sin(a) * .42], -1) * l[..., None])[:, :, None] * t + (np.stack([np.cos(a) * .42, -np.ones((m, k)) * .38, np.sin(a) * .42], -1) * l[..., None])[:, :, None] * t ** 2.2; O = [strands('tuft', C.reshape(-1, 5, 3), (np.linspace(1, .25, 5)[None] * r.uniform(.0014, .0028, m * k)[:, None]), M['hay'], {'rnd': np.clip(np.repeat(r.uniform(.1, .9, m), k) + r.normal(0, .16, m * k), 0, 1)})]
    S = []; Pl = []      # 억새. 길가에 몇 포기, 이삭이 빛을 받는다
    for x, z in ((9.4, 12.0), (10.6, 11.7), (3.1, 12.2), (-.4, 12.6), (12.6, 12.4), (8.7, 17.6), (4.2, 17.9), (10.9, 18.4), (1.4, 18.2), (-3.2, 12.4)):
        for _ in range(r.integers(16, 30)): a = r.uniform(0, 6.28); h = r.uniform(1.15, 1.75); l = r.uniform(.05, .26); t = np.linspace(0, 1, 7)[:, None]; q = np.array([x + r.normal(0, .12), 0, z + r.normal(0, .12)]); q[1] = hat(q[0], q[2]); c = q + np.array([math.cos(a) * l * h, h, math.sin(a) * l * h]) * t + np.array([math.cos(a), -.2, math.sin(a)]) * .12 * h * t ** 3; S.append(c); m_ = 46; k_ = r.uniform(0, 1, m_); e_ = c[-2] + (c[-1] - c[-2]) * (k_[:, None] * 1.25 - .1); dv = unit(c[-1] - c[-2]) * .6 + r.normal(0, .34, (m_, 3)) + [math.cos(a) * .4, -.1, math.sin(a) * .4]; Pl.append(e_[:, None] + dv[:, None] * r.uniform(.05, .13, m_)[:, None, None] * np.linspace(0, 1, 3)[None, :, None])
    O.append(strands('reed', np.array(S), .0024, M['hay'], {'rnd': r.uniform(.5, 1, len(S))})); Pl = np.concatenate(Pl); m = Mat('plume', (.70, .62, .50), .7, .2); through(m, m.mixc(.0, (.72, .64, .52), (.7, .6, .5)), .5, 1.1); M['plume'] = m; O.append(strands('plume', Pl, .0011, m, {'rnd': r.random(len(Pl))})); return O
def rice(M):      # 문밖의 논. 누렇게 익은 데와, 베고 볏단을 세워 둔 데
    r = np.random.default_rng(94); O = []; view = lambda x, z: np.abs(x - CAM[0][0] - (z - CAM[0][2]) * .06) < (z - CAM[0][2]) * .95 + 2
    for z0, z1, sx, sz, k, rad, tag in ((20.5, 34, .24, .20, 16, .0021, 'a'), (34, 64, .42, .36, 9, .0052, 'b'), (64, 130, .95, .80, 7, .0125, 'c')):
        gx, gz = np.meshgrid(np.arange(-60 if z0 < 60 else -110, 62 if z0 < 60 else 118, sx), np.arange(z0, z1, sz)); x = (gx + r.normal(0, sx * .16, gx.shape)).ravel(); z = (gz + r.normal(0, sz * .16, gz.shape)).ravel(); d, q = paddies(x, z); f = sm(20.6, 21.4, z + 3 * noise(x, z, 20, 44)); dd, _ = seg(x, z, TRACK[0][0]); ok = (d > .75) & (f > .8) & (q < .72) & (dd > 1.) & view(x, z); x, z, q = x[ok], z[ok], q[ok]; y = relief(x, z)[0]; n = len(x)
        if not n: continue
        lean = .30 + .25 * noise(x, z, 6, 95); wa = 1.1 + .8 * noise(x, z, 9, 96); a = r.uniform(0, 6.28, (n, k)); h = r.uniform(.70, .96, (n, k)); b = np.stack([x[:, None] + r.normal(0, .035, (n, k)), np.repeat(y[:, None], k, 1), z[:, None] + r.normal(0, .035, (n, k))], -1); t = np.linspace(0, 1, 6)[None, None, :, None]; dr = np.stack([np.cos(a) * .22 + (np.cos(wa) * lean)[:, None], np.ones((n, k)), np.sin(a) * .22 + (np.sin(wa) * lean)[:, None]], -1); be = np.stack([np.cos(a) * .28 + (np.cos(wa) * .36)[:, None], -np.ones((n, k)) * r.uniform(.2, .62, (n, k)), np.sin(a) * .28 + (np.sin(wa) * .36)[:, None]], -1); C = b[:, :, None] + (dr * h[..., None])[:, :, None] * t + (be * h[..., None])[:, :, None] * t ** 3.; ear = np.repeat((np.arange(k) % 3 == 0)[None], n, 0).reshape(-1); w = np.where(ear[:, None], np.array([.9, .8, .8, 1.6, 2.1, .9]), np.array([1.2, 1.1, .9, .7, .5, .2])) * rad; O.append(strands('rice' + tag, C.reshape(-1, 6, 3), w, M['rice'], {'rnd': np.clip(np.where(ear, r.uniform(.6, 1., n * k), r.uniform(.05, .7, n * k)) + .25 * np.repeat(noise(x, z, 14, 97), k), 0, 1)})); print('벼', tag, n * k, flush=True)
    S = []; rn = []      # 볏단
    gx, gz = np.meshgrid(np.arange(-70, 80, 2.3), np.arange(22, 118, 3.4)); x = (gx + r.normal(0, .25, gx.shape)).ravel(); z = (gz + r.normal(0, .3, gz.shape)).ravel(); d, q = paddies(x, z); ok = (d > 1.2) & (q >= .72) & view(x, z); x, z = x[ok], z[ok]; y = relief(x, z)[0]
    for X, Y, Z in zip(x, y, z): k = 130 if Z < 60 else 60; a = r.uniform(0, 6.28, k); q = np.sqrt(r.uniform(0, 1, k)); t = np.linspace(0, 1, 5)[None, :, None]; f = np.stack([np.cos(a) * q, 0 * a, np.sin(a) * q], -1)[:, None]; w = np.interp(np.linspace(0, 1, 5), [0, .55, 1.], [.34, .085, .30])[None, :, None]; S.append(np.array([X, Y, Z]) + f * w + np.array([0, 1., 0]) * t * r.uniform(.72, .98, k)[:, None, None]); rn.append(r.uniform(.3, 1, k))
    if S: O.append(strands('sheaf', np.concatenate(S), .0052, M['rice'], {'rnd': np.concatenate(rn)}))
    return O
# ---------- 살림 ----------
def peppers(M, at=(2.45, 9.35), turn=.16, w=2.5, d=1.45):      # 멍석에 널어 말리는 고추
    r = np.random.default_rng(95); c, s = math.cos(turn), math.sin(turn); W = lambda u, v: (at[0] + u * c - v * s, at[1] + u * s + v * c); nu, nv = 60, 36; U, V = np.meshgrid(np.linspace(-w / 2, w / 2, nu), np.linspace(-d / 2, d / 2, nv)); X, Z = W(U, V); Y = relief(X, Z)[0] + .018 + .012 * noise(U, V, .5, 98) + .05 * sm(w / 2 - .22, w / 2, np.abs(U)) ** 2; P = np.stack([X, Y, Z], -1).reshape(-1, 3); O = [mesh('mat2', P, grid_faces(nu, nv), M['weave'])]; T = []; rn = []; Cx = []
    for _ in range(980): u, v = r.uniform(-w / 2 + .18, w / 2 - .18), r.uniform(-d / 2 + .12, d / 2 - .12); a = r.uniform(0, 6.28); l = r.uniform(.065, .115); x, z = W(u, v); y = hat(x, z) + .034 + r.uniform(0, .035); t = np.linspace(-.5, .5, 7); b = r.normal(0, .25); p = np.stack([x + np.cos(a) * t * l - np.sin(a) * b * l * t ** 2, y + .012 * np.cos(t * 3) + r.normal(0, .15) * t * l, z + np.sin(a) * t * l + np.cos(a) * b * l * t ** 2], -1); v_, F = tube(p, np.array([.004, .0095, .0105, .0098, .0082, .0055, .0014]), 7); T.append((v_, F)); rn.append(np.full(len(v_), r.random())); Cx.append(tube(np.array([p[0], p[0] - (p[1] - p[0]) * 1.4]), [.0032, .0018], 5))
    v, F = join(T); O.append(mesh('chili', v, F, M['chili'], attrs={'rnd': np.concatenate(rn)})); v, F = join(Cx); O.append(mesh('stem', v, F, M['calyx'])); return O
def gourds(M):      # 헛간 지붕의 박과 덩굴, 울타리 밑의 늙은 호박
    r = np.random.default_rng(96); O = []; W = place(SHED); f = roof_f(SHED[3], SHED[4], 1.18, 1.72, 4); L = []
    for u, v, s in ((-1.4, .85, .17), (.3, 1.05, .20), (1.35, .55, .15), (-.4, .45, .13)): p = W(np.array([u, f(np.array([u]), np.array([v]))[0] + s * .72, v])); q, F = lathe([(a * s, b * s) for a, b in ((.01, -.86), (.5, -.80), (.92, -.40), (1., .02), (.86, .46), (.52, .74), (.18, .84), (.05, .98))], 24, .01); L.append((q + p, F[:, ::-1]))
    v, F = join(L); O.append(mesh('gourds', v, F, M['gourd'])); n = 190; k = r.integers(0, 5, n); u = np.array([-1.7, -.5, .5, 1.3, .0])[k] + r.normal(0, .42, n); w = r.uniform(-.1, 1.75, n); ok = np.abs(u) < 2.6; u, w = u[ok], w[ok]; P = W(np.stack([u, f(u, w) + .05, w], -1)); a = r.uniform(0, 6.28, len(u)); s = r.uniform(.11, .20, len(u)); O.append(leaves('vine', P, np.stack([np.cos(a), np.full(len(u), .1), np.sin(a)], -1), np.stack([r.normal(0, .3, len(u)), np.ones(len(u)), r.normal(0, .3, len(u))], -1), s, s * .95, M['fallen'], r.uniform(.0, .75, len(u)), .4, .5)); L = []
    for x, z, s in ((9.05, 10.05, .20), (9.55, 10.12, .16), (1.05, 10.72, .18)):
        q, F = lathe([(a * s, b * s) for a, b in ((.02, -.58), (.55, -.60), (.92, -.34), (1., .02), (.90, .36), (.58, .56), (.22, .48), (.05, .42))], 40); an = np.arctan2(q[:, 2], q[:, 0]); q[:, [0, 2]] *= (1 - .07 * np.abs(np.sin(an * 5.)) ** .5)[:, None] * 1.05; L.append((q + [x, hat(x, z) + .56 * s, z], F[:, ::-1])); L.append(tube(np.array([[x, hat(x, z) + .98 * s, z], [x + .03, hat(x, z) + 1.35 * s, z + .01]]), [.022, .015], 7))
    v, F = join(L); O.append(mesh('pumpkins', v, F, M['pumpkin'])); return O
def creeper(M):      # 울타리를 타고 오른 덩굴. 잎이 붉고 누렇다
    r = np.random.default_rng(97); P = [];
    for (Q, _), n in zip(FENCES, (210, 0, 420)):
        if not n: continue
        Q = np.array(Q, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; s = r.uniform(0, t[-1], n * 3); k = noise(s, 0 * s, 1.1, 99) > .05; s = s[k][:n]; x = np.interp(s, t, Q[:, 0]) + r.normal(0, .05, len(s)); z = np.interp(s, t, Q[:, 1]) + r.normal(0, .06, len(s)) - .04; P.append(np.stack([x, relief(x, z)[0] + r.uniform(.35, 1.5, len(s)) ** .8, z], -1))
    P = np.concatenate(P); n = len(P); a = r.uniform(0, 6.28, n); s = r.uniform(.06, .12, n); return [leaves('creeper', P, np.stack([np.cos(a), np.full(n, -.5), np.sin(a)], -1), np.stack([r.normal(0, .4, n), np.full(n, .5), r.normal(-.6, .4, n)], -1), s, s * .8, M['gamleaf'], r.uniform(.05, 1, n), .3, .4)]
def poles(M):      # 바지랑대. 가운데서 줄을 받친다
    q = LINE[1]; y = hat(q[0] + .34, q[2] - .22); v, F = tube(np.array([[q[0] + .34, y - .02, q[2] - .22], [q[0] + .19, (y + q[1]) / 2, q[2] - .12], [q[0], q[1] - .02, q[2]]]), [.022, .019, .015], 10); L = [(v, F)]; L.append(tube(np.array([q + [0, -.05, 0], q + [.035, .05, .02]]), [.012, .008], 7)); L.append(tube(np.array([q + [0, -.05, 0], q + [-.035, .05, -.02]]), [.012, .008], 7)); v, F = join(L); return [mesh('prop', v, F, M['wood'])]
# ---------- 마을과 산 ----------
def far_plants(M):      # 단풍 든 나무 다섯 가지와 떨기나무. 원점에 짓고 숨겨 둔다
    keep = yard.hat; yard.hat = lambda x, z: 0.; T = []; r = np.random.default_rng(98)
    for i, (H, k) in enumerate(((7.5, 1.), (9.5, .85), (6., 1.2), (8.5, 1.))):
        L = branchy((0., 0.), H, 300 + i, trunk=.15, zig=.28, spread=(.4, .9), levels=5); v, F = join([tube(P, R, 6, False) for P, R, lv in L if lv < 4]); O = [mesh(f'mt{i}', v, F, M['bark'])]; E = np.array([P[j] for P, R, lv in L if lv >= 3 for j in (2, 3, 5)]); n = 2600; q = E[r.integers(0, len(E), n)] + r.normal(0, .24 * k, (n, 3)); O.append(cards(f'ml{i}', q, np.full(n, .105 * k), M['autleaf'], r.random(n))); T.append(vil.hide(O))
    U = []
    for i, k in enumerate((1., 1.4, .8, 1.15)): n = 420; a = r.uniform(0, 6.28, n); q = np.sqrt(r.random(n)); h = r.uniform(.1, 1., n) * k * (1 - .5 * q ** 2); U.append(vil.hide([cards(f'us{i}', np.stack([np.cos(a) * q * .72 * k, h, np.sin(a) * q * .72 * k], -1), np.full(n, .10), M['autleaf'], r.random(n))]))
    B = []
    for i, H in enumerate((10.5, 12.5, 9.)): L = branchy((0., 0.), H, 330 + i, trunk=.14, zig=.12, spread=(.22, .5), levels=5, up=1.5); v, F = join([tube(P, R, 6, False) for P, R, lv in L if lv < 4]); O = [mesh(f'pt_{i}', v, F, M['bark'])]; E = np.array([P[j] for P, R, lv in L if lv >= 2 for j in (2, 3, 5)]); n = 7200; q = E[r.integers(0, len(E), n)] + r.normal(0, .20, (n, 3)); O.append(cards(f'pl{i}', q, np.full(n, .078), M['poplar'], r.random(n))); B.append(vil.hide(O))
    yard.hat = keep; return T, U, B
def land(M, far=1500, pines=2600, seed=6):
    r = np.random.default_rng(seed); O = []; m = Mat('redbark', (.16, .08, .05), .9, .1); g = m.noise(16, 5, .7); m.color(m.ramp(g, [(.3, (.050, .030, .022)), (.7, (.215, .112, .068))])); M['redbark'] = m; m = Mat('needle', (.03, .05, .025), .7, .25); a = m.attr('rnd'); m.color(m.ramp(a, [(0., (.014, .024, .010)), (.5, (.036, .058, .022)), (1., (.088, .115, .042))])); M['needle'] = m; hide = vil.hide
    V = [hide(house(M, (0, 0, 0, l, d), True if i == 0 else False, 60 + i)) for i, (l, d) in enumerate([(9.2, 5.0), (7.4, 4.6), (5.6, 3.8)])]; P = [hide(vil.pine(M, 20 + i, h, n)) for i, (h, n) in enumerate([(9.4, 104), (7.6, 84), (10.8, 120), (6.2, 70), (8.4, 92)])]; T, U, B = far_plants(M); keep = yard.hat; yard.hat = lambda x, z: 0.; ST = hide(stack(M, (0., 0.), 1.25, 2.3, 400)); yard.hat = keep; gy = lambda x, z: hat(x, z)
    for i, (x, z, a, k) in enumerate(vil.NEAR):
        y = gy(x, z) - LEVEL; c, s = math.cos(a), math.sin(a); O += put(V[0 if i % 3 == 0 else 1], [(x, y, z, a, k)], 'nb'); p = (x + 7.5 * c - 3.5 * s, z + 7.5 * s + 3.5 * c); O += put(V[2], [(p[0], gy(*p) - LEVEL, p[1], a + 1.4, k)], 'nb'); w = 7.5 * k; W = lambda u, v: (x + u * c - v * s, z + u * s + v * c); O += fence(M, [W(-w, -4.5), W(-w, 7.5), W(-1.2, 8.)], 1.3, 300 + i, 34); p = W(-w + 1.5, 6); O += put(T[i % 4], [(p[0], gy(*p), p[1], r.uniform(0, 6), r.uniform(.6, .85))], 'nt')
        if i % 2 == 0: p = W(w + 1, 4.5); O += put(ST, [(p[0], gy(*p), p[1], r.uniform(0, 6), 1.)], 'st')
    L = [[] for _ in P]; A = [[] for _ in T]; u = [[] for _ in U]; b = [[] for _ in B]; seat = lambda x, z, k: L[int(r.integers(5))].append((x, gy(x, z) - .1, z, r.uniform(0, 6.28), k)); slope = lambda x, z: float(np.abs(dem(x + 12, z) - dem(x - 12, z)) / 24 + np.abs(dem(x, z + 12) - dem(x, z - 12)) / 24)
    for _ in range(46): i = int(r.integers(len(vil.NEAR))); x, z, a, k = vil.NEAR[i]; seat(x + r.normal(0, 13) + 15 * np.sign(r.normal()), z + r.uniform(8, 24), r.uniform(.62, 1.05))
    n = 0; wide = lambda x, z: abs(x - 4.8) < z * .92 + 40
    while n < pines:
        x = r.uniform(-1200, 1200); z = r.uniform(70, far)
        if not wide(x, z): continue
        t = float(vil.trees_at(x, z)); s = slope(x, z)
        k = noise(np.array([x]), np.array([z]), 52, 301)[0] + .55 * noise(np.array([x]), np.array([z]), 19, 302)[0]      # 소나무는 무리를 지어 선다
        if r.random() < (sm(.12, .55, t) + .42 * sm(.08, .30, s)) * sm(.05, .75, k) * (1 if math.hypot(x, z) > 300 else .45) + .0006: seat(x, z, r.uniform(.62, 1.35)); n += 1
    n = 0
    while n < pines * 1.25:      # 산기슭의 단풍나무. 골을 따라 모인다
        x = r.uniform(-1200, 1200); z = r.uniform(110, far)
        if not wide(x, z): continue
        s = slope(x, z); v = float(noise(np.array([x]), np.array([z]), 85, 97)[0])
        if r.random() < .85 * sm(.035, .16, s) * sm(-.05, .7, v + .5 * float(noise(np.array([x]), np.array([z]), 24, 303)[0])) * (1.6 if z < 520 else 1.) + .05 * sm(.12, .5, float(vil.trees_at(x, z))): A[int(r.integers(4))].append((x, gy(x, z) - .1, z, r.uniform(0, 6.28), r.uniform(.55, 1.30))); n += 1
    n = 0
    while n < pines * 5.0:
        x = r.uniform(-1100, 1100); z = r.uniform(45, far)
        if not wide(x, z): continue
        s = slope(x, z)
        if r.random() < .9 * sm(.04, .22, s) * (.25 + .75 * sm(-.25, .5, noise(np.array([x]), np.array([z]), 38, 304)[0] + .4 * noise(np.array([x]), np.array([z]), 13, 305)[0])) + .003: u[int(r.integers(4))].append((x, gy(x, z), z, r.uniform(0, 6.28), r.uniform(1.0, 2.9))); n += 1
    for x in np.arange(-210, 240, 8.):      # 길가의 미루나무
        if r.random() < .5 or -14 < x < 26: continue
        z = 13.4 + 1.3 * math.sin(x / 31 + .4) + .8 * math.sin(x / 13) + r.choice([-3.4, 3.4]); b[int(r.integers(3))].append((x + r.normal(0, 1), gy(x, z), z, r.uniform(0, 6), r.uniform(.8, 1.15)))
    for x, z, k in ((27, 74, 1.05), (31.5, 75, .95), (35, 73.4, 1.1), (-17, 96, 1.), (-21, 97, 1.12), (-24.6, 95, .9), (52, 118, 1.1), (57, 117, 1.)): b[int(r.integers(3))].append((x, gy(x, z), z, r.uniform(0, 6), k))
    for x, z, k, h in ((5.6, 60.5, .60, .80), (25.5, 62, .85, .62), (29, 69, .95, .80), (17.5, 90, 1.05, .36), (3.2, 92, 1.0, .78), (-3.5, 84, .75, .74), (-11, 72, .8, .84), (-14.5, 78, 1.0, .40), (-31, 66, .9, .80), (-38, 74, 1.05, .60), (-46, 69, .85, .34), (41, 88, 1., .76), (46.5, 92, .85, .82), (17, 122, 1.1, .82), (11, 126, .9, .58), (-6, 131, 1.05, .36), (-12, 128, .85, .82), (-27, 122, 1.1, .56), (30, 138, 1., .84), (58, 141, 1.1, .5), (-52, 118, 1., .78)): A[int(r.integers(4))].append((x, gy(x, z) - .08, z, r.uniform(0, 6.28), k, h))
    for _ in range(420):      # 산기슭을 두르는 단풍 띠
        x = r.uniform(-300, 380); z = r.uniform(150, 420); A[int(r.integers(4))].append((x, gy(x, z) - .1, z, r.uniform(0, 6.28), r.uniform(.55, 1.15))) if wide(x, z) and slope(x, z) > .03 and noise(np.array([x]), np.array([z]), 60, 211)[0] > -.1 else None
    for i, (x, z, a, k) in enumerate(((12.6, 57, .30, 1.), (20.4, 60.5, 1.30, .85), (-24, 70, -.5, .95))):      # 다시 지은 이웃집
        y = gy(x, z) - LEVEL; O += put(V[(0, 2, 1)[i]], [(x, y, z, a, k)], 'nb')
    for G_, Q in ((P, L), (T, A), (U, u), (B, b)):
        for i, p in enumerate(Q): O += put(G_[i], p, 'pn')
    print('나무', sum(map(len, L)), sum(map(len, A)), sum(map(len, u)), sum(map(len, b)), flush=True); return O
# ---------- 굽기 ----------
def build(fine=.05, all_=True):
    M = autumn_mats(materials()); O = {}; t = time.time(); O['base'] = field(M, fine) + house(M, SHED, False, 4) + sum((fence(M, P, 1.42, s, 125) for P, s in FENCES if s != 32), []) + gate(M) + crumbs(M) + tufts(M) + rice(M) + peppers(M) + gourds(M) + creeper(M) + poles(M) + litter(M); O['tree'] = persimmon(M); print('마당', round(time.time() - t), flush=True)
    if all_: O['base'] += land(M); print('마을', round(time.time() - t), flush=True)
    return M, O
def view(O, k):      # k 만 카메라에 보인다. 나머지는 빛과 그늘만
    for q in ('base', 'tree'):
        for o in O[q]: o.visible_camera = q in k
if __name__ == '__main__':
    a = sys.argv[1:]; q = a[0] if a else 'low'; what = a[1] if len(a) > 1 else 'both'; fresh(); M, O = build(.07 if q == 'low' else .045, what != 'near'); world('autumn55'); S = bpy.context.scene; S.cycles.adaptive_threshold = .03; S.cycles.transparent_max_bounces = 8; tail = '' if q == 'final' else '_' + q
    if what in ('near', 'look'):      # 구도 보기. 빨래 자리에 흰 판
        c = Mat('sheet', (.78, .77, .74), .8, .1); through(c, c.mixc(0., (.80, .79, .76), (.8, .8, .8)), .45, 1.); L = []
        for g_, s0, s1, h in ((0, -.02, .40, 1.72), (1, .10, .27, .95), (1, .40, .47, .55), (1, .56, .72, .70)): p = LINE[g_] + (LINE[g_ + 1] - LINE[g_]) * s0; e = LINE[g_] + (LINE[g_ + 1] - LINE[g_]) * s1; L.append((np.array([p, e, e - [0, h, 0], p - [0, h, 0]]), np.array([[0, 1, 2, 3]])))
        v, F = join(L); mesh('sheets', v, F, c, False); W_, H_, n = {'low': (1000, 470, 14), 'mid': (1600, 754, 40)}.get(q, (1600, 754, 40)); S.render.resolution_x, S.render.resolution_y = W_, H_; S.cycles.samples = n; camera(*CAM, SIZE[0] / SIZE[1]); S.render.image_settings.file_format = 'OPEN_EXR'; shoot('/home/claude/work/out/aut_look.exr', transparent=False); x = vil.pixels('/home/claude/work/out/aut_look.exr')[..., :3] * .52; x = x / (1 + x * .33); from PIL import Image; Image.fromarray((np.clip(x, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save('/home/claude/work/out/aut_look.jpg', quality=92); sys.exit()
    KS = ('base', 'tree') if what in ('both', 'z') else (what,)
    if what != 'z':
        for k in KS: view(O, k); vil.plate(f'{NAME}_{k}{tail}', CAM, q, SIZE, 56 if k == 'base' else 72)
    if q != 'low' or what == 'z':
        for k in KS: view(O, k); vil.deep(f'{NAME}_{k}{tail}', CAM, SIZE, {'low': .5, 'mid': .67, 'final': 1.}[q])
    if 'tree' in KS:      # 굵은 가지만. 게임에서 흔들 때 줄기는 안 움직이게
        view(O, 'none'); O['tree'][0].visible_camera = True; S.render.resolution_x, S.render.resolution_y = 1200, 565; S.cycles.samples = 4; S.render.image_settings.file_format = 'OPEN_EXR'; camera(*CAM, SIZE[0] / SIZE[1]); shoot('/home/claude/work/out/limb.exr', transparent=True); np.save('/home/claude/work/out/limb.npy', vil.pixels('/home/claude/work/out/limb.exr')[..., 3])
