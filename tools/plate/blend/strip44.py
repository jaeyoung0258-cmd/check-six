"""1944년 4월 해 질 녘, 대구 비행장의 풀밭. 셋이 차례로 내리는 걸, 활주로 끝에 세워 둔 카메라로 본다
   비행기와 그 그림자는 게임에서 그린다(apron.js). 그림자를 제대로 드리우려고 해와 하늘의 빛을 따로 굽는다
     base  풀밭과 들, 마을, 나무      fore  카메라 바로 앞의 풀과 민들레(비치는 판. 초점이 안 맞아 흐리다). 게임에서 바람에 조금씩 흔든다
   python3 strip44.py low|mid|final [look|sun|sky|z|fore|grid]   그다음 python3 pack.py strip44"""
import os, sys; os.environ['SEAS'] = 'oct'
from yard import *
import village as vil
from autumn import through, cards, unit
from lit import world
ORG, AZ, G0 = (810., -5190.), math.radians(262.), 87.4      # 놓일 곳(realm 의 dae). x_동, z_남. 앞이 262도
F_ = np.array([math.sin(AZ), 0, -math.cos(AZ)]); L_ = np.array([-math.cos(AZ), 0, -math.sin(AZ)]); CAM = ((0, .80, 0), 0., .062, 36.); SIZE = (2400, 1130); NAME = 'strip44'; R = np.random.default_rng(1944); FOC = 26.
_H = np.load('/home/claude/work/out/dae_h.npy')
def dem(x, z):      # 실제 지형. 카메라가 선 풀밭을 0 으로
    u = (ORG[0] + L_[0] * np.asarray(x, float) + F_[0] * np.asarray(z, float)) / 20 + 511.5; v = (ORG[1] + L_[2] * np.asarray(x, float) + F_[2] * np.asarray(z, float)) / 20 + 511.5; u = np.clip(u, 1, 1021.9); v = np.clip(v, 1, 1021.9); i = np.floor(u).astype(int); j = np.floor(v).astype(int); a = u - i; b = v - j; W4 = lambda t: ((1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6); wa, wb = W4(a), W4(b); o = 0
    for q in range(4):
        for p in range(4): o = o + _H[np.clip(j + q - 1, 0, 1023), np.clip(i + p - 1, 0, 1023)] * wa[p] * wb[q]
    return o - G0
LANE = lambda z: 1.2 + .9 * np.sin(z / 41.) - .010 * z
def worn(x, z):      # 비행기가 자주 구른 자리. 0 풀 ~ 1 맨땅
    d = np.abs(x - LANE(z)) + 1.7 * noise(x, z, 6.5, 301) + .8 * noise(x, z, 1.9, 302); k = .80 * sm(9.5, 3.5, d) * sm(6, 16, z + 2 * noise(x, z, 3, 303)) * sm(300, 170, z); k = k * (.62 + .55 * sm(-.5, .6, noise(x, z, 3.1, 304))); p = sm(.62, 1.05, noise(x, z, 9, 305) + .35 * noise(x, z, 2.2, 306)) * .55 * sm(5, 14, z); return np.clip(np.maximum(k, p), 0, 1)
SKID = [(-1.9, 0), (.7, 1), (2.6, 2), (4.4, 3), (-3.6, 4)]
def rel(x, z):
    x = np.asarray(x, float); z = np.asarray(z, float); r = np.hypot(x, z); h = .055 * fbm(x, z, 13, 311, 3) + .018 * fbm(x, z, 2.1, 312, 3) + .30 * fbm(x, z, 90, 313, 2) * sm(20, 90, r); w = worn(x, z); h -= .035 * w; k = sm(430, 820, z + .30 * np.abs(x)) if True else 0; k = np.maximum(k, sm(260, 620, np.abs(x))); return mix(h, dem(x, z) + .6 * fbm(x, z, 26, 314, 3), k), w
def at_(x, z): return rel(np.array([float(x)]), np.array([float(z)]))[0][0]
def beds(x, z):      # 들. 밭두렁까지의 거리와 밭마다의 난수
    u = x * .94 + z * .34 + 9 * noise(x, z, 90, 320); v = -x * .34 + z * .94 + 7 * noise(x, z, 80, 321); sx, sz = 74., 26.; I = np.floor(v / sz); q = np.random.default_rng(7).random((512, 512)); U = u / sx + q[I.astype(int) % 512, 9]; J = np.floor(U); a = U - J; b = v / sz - I; return np.minimum(np.minimum(a, 1 - a) * sx, np.minimum(b, 1 - b) * sz), q[I.astype(int) % 512, J.astype(int) % 512]
# ---------- 재질 ----------
def mats():
    M = materials(); m = Mat('turf', (.2, .2, .08), .95, .08); w, f, bd, wild = (m.attr(k) for k in ('worn', 'crop', 'bund', 'wild')); a = m.noise(.8, 6, .62); b = m.noise(11, 6, .7); c = m.noise(75, 4, .7)
    soil = m.mixc(b, (.170, .118, .072), (.330, .245, .160)); soil = m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', c, .55), 3.2, True), soil, (.420, .330, .225)); mat_ = m.mixc(b, (.205, .165, .070), (.330, .270, .125)); green = m.mixc(a, (.058, .088, .020), (.105, .135, .032)); g = m.mixc(m.math('MULTIPLY', m.math('SUBTRACT', m.noise(2.6, 5, .6), .36), 2.2, True), mat_, green)
    col = m.mixc(w, g, soil); crop = m.ramp(f, [(0., (.085, .125, .026)), (.30, (.070, .120, .024)), (.52, (.120, .150, .034)), (.70, (.225, .160, .092)), (.86, (.260, .190, .115)), (1., (.150, .150, .050))]); fr = m.n('TexWave', Scale=.55, Distortion=.6); m.link(m.pos((1, .36, 1)), fr.inputs['Vector']); crop = m.mixc(m.math('MULTIPLY', fr.outputs['Fac'], .30), crop, m.mixc(1., crop, (.45, .45, .45), 'MULTIPLY')); q = m.attr('field'); col = m.mixc(q, col, crop); col = m.mixc(bd, col, (.125, .130, .045)); hill = m.mixc(m.noise(.05, 6, .66), (.060, .074, .022), (.190, .150, .075)); col = m.mixc(wild, col, hill); m.color(col); m.bump(m.math('ADD', m.math('MULTIPLY', b, .6), m.math('MULTIPLY', c, .3)), .02, .7); M['turf'] = m
    m = Mat('blade', (.1, .16, .03), .5, .35); c = m.ramp(m.attr('rnd'), [(0., (.060, .105, .016)), (.30, (.105, .165, .026)), (.55, (.165, .215, .040)), (.68, (.265, .240, .075)), (.84, (.420, .345, .165)), (1., (.540, .455, .250))]); through(m, c, .55, 1.35); M['blade'] = m
    m = Mat('petal', (.80, .50, .015), .5, .3); through(m, m.ramp(m.attr('rnd'), [(0., (.72, .36, .008)), (1., (.86, .60, .020))]), .45, 1.2); M['petal'] = m
    m = Mat('fluff', (.86, .84, .79), .7, .2); through(m, m.mixc(.0, (.90, .88, .83), (.9, .9, .9)), .62, 1.05); M['fluff'] = m; m = Mat('stem', (.16, .20, .07), .5, .35); through(m, m.ramp(m.attr('rnd'), [(0., (.120, .165, .045)), (1., (.240, .190, .100))]), .35, 1.2); M['stem'] = m; m = Mat('seed', (.12, .085, .05), .8, .2); M['seed'] = m
    m = Mat('spring', (.12, .19, .04), .55, .3); c = m.ramp(m.attr('rnd'), [(0., (.070, .115, .022)), (.5, (.135, .195, .038)), (1., (.235, .270, .070))]); through(m, c, .50, 1.3); M['spring'] = m; m = Mat('bloom', (.80, .74, .72), .6, .25); c = m.ramp(m.attr('rnd'), [(0., (.150, .190, .055)), (.16, (.210, .240, .080)), (.20, (.74, .62, .60)), (1., (.86, .82, .80))]); through(m, c, .50, 1.1); M['bloom'] = m
    m = Mat('sock', (.7, .7, .68), .8, .15); s = m.attr('band'); through(m, m.mixc(s, (.74, .72, .66), (.50, .045, .030)), .45, 1.1); M['sock'] = m; m = Mat('plank', (.12, .09, .07), .85, .2); g = m.noise(1, 5, .65, m.pos((9, 2, 30)), .3); m.color(m.ramp(g, [(.25, (.050, .038, .030)), (.55, (.130, .100, .076)), (.85, (.215, .172, .135))])); m.bump(g, .005, .6); M['plank'] = m
    m = Mat('tin', (.17, .12, .10), .62, .35); m.color(m.ramp(m.noise(1.4, 5, .65), [(.35, (.095, .072, .064)), (.65, (.185, .120, .088)), (.9, (.240, .140, .085))])); M['tin'] = m; m = Mat('pane', (.03, .035, .04), .06, .6); M['pane'] = m; m = Mat('drum', (.040, .052, .036), .5, .45); m.color(m.ramp(m.noise(6, 5, .7), [(.40, (.034, .046, .030)), (.66, (.062, .066, .044)), (.80, (.150, .078, .046))])); M['drum'] = m; m = Mat('rubber', (.02, .019, .018), .9, .15); M['rubber'] = m; m = Mat('flag', (.74, .72, .67), .8, .1); through(m, m.mixc(.0, (.76, .74, .69), (.7, .7, .7)), .45, 1.1); M['flag'] = m; return M
# ---------- 땅과 풀 ----------
def ground(M, fine):
    xs = axis(-1500, -11, 13, 1500, fine, 1.030); zs = axis(-4, .3, 24, 1900, fine, 1.026); X, Z = np.meshgrid(xs, zs); H, w = rel(X, Z); d, q = beds(X, Z); far = np.maximum(sm(425, 440, Z + 6 * noise(X, Z, 30, 331) + .30 * np.abs(X)), sm(255, 275, np.abs(X) + 6 * noise(X, Z, 30, 332))); D = dem(X, Z); slope = np.clip(np.abs(D - dem(X + 14, Z)) / 14 + np.abs(D - dem(X, Z + 14)) / 14, 0, 1); wild = far * sm(.10, .24, slope); f = far * (1 - wild)
    for c, s in SKID: k = np.exp(-((X - LANE(Z) - c - .5 * np.sin(Z / 23. + s * 2.1)) / .055) ** 2) * sm(9, 22, Z) * sm(150, 80, Z) * (.4 + .6 * sm(-.3, .4, noise(X, Z, 7, 340 + s))); H = H - .022 * k; w = np.clip(w + .55 * k, 0, 1)
    H = H + .009 * noise(X, Z, .55, 333) * sm(60, 20, Z) + .006 * noise(X, Z, .19, 334) * sm(30, 10, Z) + f * .35 * np.exp(-(d / 1.0) ** 2); V = np.stack([X, H, Z], -1).reshape(-1, 3); o = mesh('ground', V, grid_faces(len(xs), len(zs)), M['turf'], attrs={'worn': w, 'crop': q, 'field': f, 'bund': f * np.exp(-(d / 1.3) ** 2), 'wild': wild}); print('땅', len(V), flush=True); return [o]
def blades(name, M, x, z, h, rad, rnd, r, lean=.22, k=5):
    n = len(x); y = rel(x, z)[0] - .006; a = r.uniform(0, 6.28, n); l = np.abs(r.normal(0, lean, n)) + .05; b = r.normal(0, .5, n); t = np.linspace(0, 1, k)[None, :]; ux = np.cos(a)[:, None] * l[:, None] + .10; uz = np.sin(a)[:, None] * l[:, None]; P = np.stack([x[:, None] + h[:, None] * (ux * t + ux * (1.2 + b[:, None]) * t ** 2.4), y[:, None] + h[:, None] * (t - .42 * l[:, None] * t ** 2.6), z[:, None] + h[:, None] * (uz * t + uz * (1.2 + b[:, None]) * t ** 2.4)], -1); W = rad[:, None] * np.array([.75, 1., .92, .62, .10])[None, :k]; return strands(name, P, W, M['blade'], {'rnd': rnd})
def grass(M, q):
    r = np.random.default_rng(341); O = []; K = {'low': .45, 'mid': .8, 'final': 1.}[q]
    for i, (z0, z1, n) in enumerate(((1.5, 9, 150000), (9, 45, 150000), (45, 150, 120000), (150, 440, 100000))):
        n = int(n * K); z = z0 * (z1 / z0) ** r.random(n); x = r.uniform(-1, 1, n) * (z * .82 + 1.0); w = worn(x, z); tuft = noise(x, z, .42, 342) + .7 * noise(x, z, 1.7, 343); ok = (r.random(n) > w * .90) & (tuft > -1.35 + .7 * r.random(n)); x, z, w, tuft = x[ok], z[ok], w[ok], tuft[ok]; n = len(x); h = r.gamma(5., .0165, n) * (1 + .55 * sm(-.2, 1.1, tuft)) * (1 - .62 * w) * np.interp(z, [1, 60, 400], [1., 1.15, 1.9]); dry = np.clip(.40 + .16 * noise(x, z, 2.7, 344) + .20 * w + r.normal(0, .23, n), 0, 1); O.append(blades(f'grass{i}', M, x, z, h, .00115 * np.maximum(1, z / 3.4) ** .93 * r.uniform(.7, 1.3, n), dry, r))
    n = int(2600 * K); z = 2.2 * (60 / 2.2) ** r.random(n); x = r.uniform(-1, 1, n) * (z * .8 + 1); ok = worn(x, z) < .25; x, z = x[ok], z[ok]; n = len(x); O.append(blades('stalk', M, x, z, r.uniform(.16, .34, n), .0009 * np.maximum(1, z / 4), np.clip(r.normal(.86, .1, n), 0, 1), r, .12))      # 지난해의 마른 줄기
    n = int(460 * K); z = 2.4 * (46 / 2.4) ** r.random(n); x = r.uniform(-1, 1, n) * (z * .8 + 1); ok = (worn(x, z) < .3) & (noise(x, z, 4., 345) > -.1); x, z = x[ok], z[ok]; Fl = []; rn = []      # 풀밭의 민들레
    for X, Z in zip(x, z): y = at_(X, Z) + r.uniform(.05, .13); m = 26; a = r.uniform(0, 6.28, m); s = r.uniform(.013, .019) * max(1, Z / 9); p = np.array([X, y, Z]); e = np.stack([np.cos(a) * s, r.uniform(.1, .7, m) * s, np.sin(a) * s], -1); Fl.append(p + e[:, None] * np.linspace(0, 1, 3)[None, :, None]); rn.append(r.random(m))
    if Fl: O.append(strands('golds', np.concatenate(Fl), .0022, M['petal'], {'rnd': np.concatenate(rn)}))
    return O
# ---------- 바로 앞 ----------
def puff(p, up, s, r):      # 민들레 홀씨. 씨 하나에 갓털이 우산처럼 편다
    n = 150; i = np.arange(n) + .5; ph = np.arccos(1 - 2 * i / n); th = math.pi * (1 + 5 ** .5) * i; d = np.stack([np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)], -1); d = d[(d[:, 1] > -.80) & (r.random(n) < .94)]; d = unit(d + r.normal(0, .05, d.shape)); c = p + up * s * .1; ray = c + d[:, None] * s * np.array([.16, .5, .80])[None, :, None]; H = []
    for q in d: a = unit(np.cross(q, [0, 1, .3])); b = np.cross(q, a); t = np.arange(13) / 13 * 6.283 + r.uniform(0, 6); e = unit(q * .62 + (np.cos(t)[:, None] * a + np.sin(t)[:, None] * b)); o = c + q * s * .80; H.append(o + e[:, None] * s * .30 * np.linspace(0, 1, 3)[None, :, None])
    return ray, np.concatenate(H), c
def fore(M, q):
    r = np.random.default_rng(351); O = []; St = []; Sr = []; Ry = []; Hr = []; Cn = []; Pt = []; Pr = []; K = {'low': .5, 'mid': .8, 'final': 1.}[q]; ball = lambda c, s: blob(c, s, .85, 12, 5, .10)
    spots = [(-.78, 1.55, .60, 'p'), (-.93, 1.72, .69, 'p'), (-1.16, 1.95, .56, 'p'), (-.60, 1.92, .47, 'f'), (-1.32, 1.80, .52, 'f'), (.94, 1.62, .57, 'p'), (1.20, 1.98, .50, 'f'), (.80, 2.10, .42, 'f'), (1.42, 1.86, .64, 'p'), (-1.62, 2.20, .62, 'p'), (1.66, 2.35, .55, 'p'), (.42, 2.45, .36, 'f'), (-.28, 2.60, .34, 'f')]
    for x, z, h, k in spots:
        y = at_(x, z); a = r.uniform(0, 6.28); l = r.uniform(.03, .10); t = np.linspace(0, 1, 9)[:, None]; P = np.array([x, y, z]) + np.array([math.cos(a) * l, h, math.sin(a) * l]) * t + np.array([math.cos(a), 0, math.sin(a)]) * l * .9 * t ** 2.2; St.append(P); Sr.append(r.random()); up = unit(P[-1] - P[-2]); s = r.uniform(.030, .037)
        if k == 'p': a_, b_, c = puff(P[-1], up, s, r); Ry.append(a_); Hr.append(b_); Cn.append(ball(c, s * .19))
        else:
            for lay, n in ((1., 46), (.72, 40), (.45, 30)): a_ = r.uniform(0, 6.28, n); e = np.stack([np.cos(a_) * lay, np.full(n, .42 + .75 * (1 - lay)), np.sin(a_) * lay], -1) * r.uniform(.019, .024); Pt.append(P[-1] + e[:, None] * np.linspace(.1, 1, 4)[None, :, None]); Pr.append(r.random(n))
            Cn.append(ball(P[-1], .007))
    O.append(strands('stems', np.array(St), .0026, M['stem'], {'rnd': Sr})); O.append(strands('rays', np.concatenate(Ry), .00016, M['fluff'], {'rnd': r.random(sum(map(len, Ry)))})); O.append(strands('hairs', np.concatenate(Hr), .00013, M['fluff'], {'rnd': r.random(sum(map(len, Hr)))})); O.append(strands('petals', np.concatenate(Pt), .0014, M['petal'], {'rnd': np.concatenate(Pr)})); v, F = join(Cn); O.append(mesh('hearts', v, F, M['seed']))
    n = int(5200 * K); x = np.r_[r.normal(-1.15, .42, n // 2), r.normal(1.25, .40, n - n // 2)]; z = r.uniform(1.35, 2.7, n); ok = np.abs(x) < z * .9 + .2; x, z = x[ok], z[ok]; n = len(x); h = r.gamma(7., .044, n) * np.interp(np.abs(x), [.3, 1.3], [.62, 1.15]); O.append(blades('fgrass', M, x, z, h, r.uniform(.0011, .0024, n), np.clip(r.normal(.42, .22, n), 0, 1), r, .20))
    St = []; Sr = []; Hd = []      # 냉이. 곧은 대에 세모난 열매가 돌려 붙는다
    for x, z, h in ((-1.02, 1.62, .74), (-1.45, 2.05, .80), (1.10, 1.75, .70), (1.55, 2.15, .78), (-.72, 2.3, .56), (.62, 2.2, .50), (-1.8, 2.5, .74), (1.95, 2.5, .72)):
        y = at_(x, z); a = r.uniform(0, 6.28); l = r.uniform(.02, .12); t = np.linspace(0, 1, 9)[:, None]; P = np.array([x, y, z]) + np.array([math.cos(a) * l, h, math.sin(a) * l]) * t; St.append(P); Sr.append(.7)
        for j in range(26): q_ = .42 + .58 * j / 26; p = P[0] + (P[-1] - P[0]) * q_; b = j * 2.4; e = np.array([math.cos(b), .45, math.sin(b)]) * (.030 * (1.25 - q_) + .008); St.append(p + e * np.linspace(0, 1, 9)[:, None]); Sr.append(.55); s = .0055 * (1.3 - .7 * q_); c = p + e; w = np.array([-math.sin(b), 0, math.cos(b)]); Hd.append((np.array([c, c + w * s + [0, s * 1.5, 0], c + [0, s * 1.25, 0], c - w * s + [0, s * 1.5, 0]]), np.array([[0, 1, 2, 3]])))
    O.append(strands('nstem', np.array(St), np.array([.0014 if s == .7 else .0004 for s in Sr]), M['stem'], {'rnd': Sr})); v, F = join(Hd); O.append(mesh('nseed', v, F, M['stem'], False, attrs={'rnd': np.full(len(v), .35)})); return O
# ---------- 비행장의 물건 ----------
def things(M):
    O = []; r = np.random.default_rng(361); X, Z = -31., 82.; y = at_(X, Z); v, F = join([tube(np.array([[X, y - .2, Z], [X + .03, y + 7.6, Z]]), [.075, .050], 10)] + [tube(np.array([[X, y + 5.4, Z], [X + 2.6 * math.cos(a), y, Z + 2.6 * math.sin(a)]]), .008, 5) for a in (.5, 2.6, 4.7)]); O.append(mesh('pole', v, F, M['wood']))      # 바람자루. 바람이 거의 없어 늘어져 있다
    t = np.linspace(0, 1, 22); c = np.stack([X + .25 + 1.05 * np.sin(t * 1.15), y + 7.45 - .30 * t - 2.5 * t ** 1.55, Z + .10 * t], -1); ra = np.interp(t, [0, .1, 1], [.31, .32, .19]) * (1 - .30 * np.sin(t * 9) ** 2 * t); v, F = tube(c, ra, 18, False); O.append(mesh('sock', v, F, M['sock'], attrs={'band': np.repeat((np.floor(t * 5) % 2), 18)}))
    for x, z in ((-13.5, 38), (15.2, 52), (-14.6, 74), (16.0, 98), (-15.4, 128), (17.2, 150)):      # 자리를 알리는 작은 흰 깃발
        y = at_(x, z); v, F = tube(np.array([[x, y - .1, z], [x + .01, y + 1.35, z]]), .014, 6); O.append(mesh('fpole', v, F, M['wood'])); u, w = np.meshgrid(np.linspace(0, 1, 9), np.linspace(0, 1, 9)); P = np.stack([x + .01 + .20 * u + .05 * np.sin(u * 5 + w * 2), y + 1.33 - .50 * w - .20 * u ** 1.3, z + .07 * np.sin(u * 7 + w) * w], -1).reshape(-1, 3); O.append(mesh('flag', P, grid_faces(9, 9), M['flag']))
    # 당직실. 널벽에 함석 지붕
    bx, bz, ry = 45., 112., .32; y = at_(bx, bz); c, s = math.cos(ry), math.sin(ry); W = lambda P: np.stack([bx + np.asarray(P)[..., 0] * c - np.asarray(P)[..., 2] * s, y + np.asarray(P)[..., 1], bz + np.asarray(P)[..., 0] * s + np.asarray(P)[..., 2] * c], -1); PL = []; TN = []; GL = []; w, d, h, e = 13., 6.4, 2.7, 1.55
    for i in range(62): u = -w / 2 + (i + .5) * w / 62; PL += [box([u, 0, z_], [w / 62 * .96, h + r.uniform(-.02, .02), .03]) for z_ in (-d / 2, d / 2)]
    for i in range(30): u = -d / 2 + (i + .5) * d / 30; k = h + e * (1 - abs(u) / (d / 2)); PL += [box([x_, 0, u], [.03, k, d / 30 * .96]) for x_ in (-w / 2, w / 2)]
    for sd in (-1, 1):
        nu = 130; a, b = np.meshgrid(np.linspace(-w / 2 - .4, w / 2 + .4, nu), np.linspace(0, 1, 5)); P = np.stack([a, h + e + .10 - (e + .34) * b + .022 * np.sin(a * 41), sd * (d / 2 + .42) * b], -1); TN.append((P.reshape(-1, 3), grid_faces(nu, 5)[:, ::sd]))
    for u in (-4.6, -1.9, 1.5, 4.4): GL.append(box([u, 1.0, -d / 2 - .03], [1.25, .95, .02])); PL += [box([u + o, .96, -d / 2 - .05], [.05, 1.03, .04]) for o in (-.64, 0, .64)] + [box([u, y_, -d / 2 - .05], [1.33, .05, .04]) for y_ in (.96, 1.46, 1.95)]
    for G_, k in ((PL, 'plank'), (TN, 'tin'), (GL, 'pane')): v, F = join(G_); O.append(mesh('hut' + k, W(v), F, M[k], False))
    v, F = tube(np.array([[3.6, h + .6, 1.], [3.6, h + 2.5, 1.]]), .09, 10); O.append(mesh('stove', W(v), F, M['tin']))
    D = []; T = []      # 기름통, 고임목, 물통
    for x, z, a, up in ((8.0, 17.2, 0, 1), (8.75, 17.6, .4, 1), (9.1, 16.4, .9, 0)):
        P = [(.01, 0), (.285, 0), (.292, .02), (.285, .05), (.285, .28), (.298, .30), (.285, .32), (.285, .57), (.298, .59), (.285, .61), (.285, .85), (.292, .88), (.275, .88), (.270, .865), (.01, .865)]; v, F = lathe(P, 30); y = at_(x, z)
        if not up: v = np.stack([v[:, 1] * math.cos(a) - v[:, 2] * math.sin(a), v[:, 0] + .28, v[:, 1] * math.sin(a) + v[:, 2] * math.cos(a)], -1)
        D.append((v + [x, y - .02, z], F[:, ::-1]))
    v, F = join(D); O.append(mesh('drums', v, F, M['drum'])); CH = []
    for x, z, a in ((7.0, 15.6, .3), (7.35, 15.9, 1.1), (6.7, 16.1, 2.2)): CH.append(box([x, at_(x, z), z], [.42, .14, .16], a, .006))
    v, F = join(CH); O.append(mesh('chocks', v, F, M['plank'], False)); return O
# ---------- 먼 데 ----------
def trees(M):      # 원점에 짓고 숨겨 둔다. 미루나무 둘, 둥근 나무 셋, 꽃 핀 사과나무 셋
    G_ = {'pop': [], 'rnd': [], 'app': []}
    for i in range(2):
        r = np.random.default_rng(371 + i); H = 20 + 3 * i; n = 5200; y = r.uniform(.10, 1, n) ** .85; ra = 1.75 * np.sin(np.pi * np.clip(y, 0, 1) ** .8) ** .7 * np.sqrt(r.random(n)) + .1; a = r.uniform(0, 6.28, n); P = np.stack([np.cos(a) * ra, y * H, np.sin(a) * ra], -1); v, F = tube(np.array([[0, -.3, 0], [.1, H * .5, 0], [0, H * .96, 0]]), [.34, .20, .03], 8); G_['pop'].append([mesh('popt', v, F, M['bark']), cards('popl', P, .19, M['spring'], np.clip(r.normal(.62, .2, n), 0, 1))])
    for i in range(3):
        r = np.random.default_rng(381 + i); H = 9 + 2 * i; B = [(r.normal(0, H * .17), H * r.uniform(.45, .82), r.normal(0, H * .17), H * r.uniform(.14, .24)) for _ in range(11)]; P = np.concatenate([np.array(b[:3]) + unit(r.normal(0, 1, (620, 3))) * b[3] * r.uniform(.72, 1.05, (620, 1)) * [1, .78, 1] for b in B]); T = [tube(np.array([[0, -.3, 0], [.1, H * .22, .05], [0, H * .45, 0]]), [.34, .27, .16], 9)] + [tube(np.array([[0, H * .30, 0], [b[0] * .6, b[1] * .8, b[2] * .6], [b[0], b[1], b[2]]]), [.13, .08, .02], 6) for b in B]; v, F = join(T); G_['rnd'].append([mesh('rt', v, F, M['bark']), cards('rl', P, .17, M['spring'], np.clip(r.normal(.42, .22, len(P)), 0, 1))])
    for i in range(3):
        r = np.random.default_rng(391 + i); H = 3.5 + .4 * i; B = [(math.cos(a) * r.uniform(.5, 1.5), H * r.uniform(.42, .86), math.sin(a) * r.uniform(.5, 1.5), r.uniform(.5, .85)) for a in np.linspace(0, 6.28, 9, endpoint=False)]; P = np.concatenate([np.array(b[:3]) + unit(r.normal(0, 1, (420, 3))) * b[3] * r.uniform(.4, 1.05, (420, 1)) for b in B]); T = [tube(np.array([[0, -.2, 0], [.05, H * .3, 0]]), [.14, .11], 7)] + [tube(np.array([[0, H * .28, 0], [b[0] * .6, b[1] * .8, b[2] * .6], b[:3]]), [.07, .045, .012], 5) for b in B]; v, F = join(T); G_['app'].append([mesh('at', v, F, M['bark']), cards('al', P, .085, M['bloom'], r.random(len(P)))])
    return G_
def farms(M):      # 초가. 먼 데라 둥근 지붕과 흙벽만
    O = []
    for i, (L, D, H) in enumerate(((9.5, 5.4, 1.9), (7.2, 4.8, 1.7), (5.2, 4.2, 1.5))):
        u, v = np.meshgrid(np.linspace(-1, 1, 41), np.linspace(-1, 1, 25)); e = np.clip(1 - np.maximum(np.abs(u) ** 5, np.abs(v) ** 2.3), 0, 1) ** .62; X = u * (L / 2 + .7); Z = v * (D / 2 + .7); Y = 2.0 + H * e + .05 * noise(X, Z, .8, 400 + i); q = [mesh('hr', np.stack([X, Y, Z], -1).reshape(-1, 3), grid_faces(41, 25), M['thatch'])]; b = box([0, 0, 0], [L - .5, 2.35, D - .5]); q.append(mesh('hw', b[0], b[1], M['mud'], False)); O.append(q)
    return O
def far(M):
    r = np.random.default_rng(411); T = trees(M); H = farms(M); O = []; put = vil.put
    for G_ in T.values(): [vil.hide(g) for g in G_]
    [vil.hide(g) for g in H]
    def lay(G_, L, nm):
        for i, g in enumerate(G_): O.extend(put(g, [p for j, p in enumerate(L) if j % len(G_) == i], nm))
    rot = lambda: r.uniform(0, 6.28); Y = lambda x, z: at_(x, z) - .1
    road = [(x, 452 + 18 * math.sin(x / 90.) + .18 * abs(x)) for x in np.arange(-420, 460, 13.)]; lay(T['pop'], [(x + r.normal(0, 1.2), Y(x, z), z + r.normal(0, 1.5), rot(), r.uniform(.72, 1.10)) for x, z in road if r.random() < .78 and not -78 < x < 12], 'pp')      # 신작로의 미루나무. 가운데는 비워 산이 보이게
    vill = [(x, z) for x, z in zip(r.uniform(70, 330, 60), r.uniform(560, 760, 60))]; keep = []
    for p in vill:
        if all(math.hypot(p[0] - q[0], p[1] - q[1]) > 17 for q in keep): keep.append(p)
    lay(H, [(x, Y(x, z), z, r.normal(0, .5), r.uniform(.9, 1.15)) for x, z in keep[:20]], 'hh'); lay(T['rnd'], [(x + r.normal(0, 9), 0, z + r.uniform(4, 16), rot(), r.uniform(.6, 1.15)) for x, z in keep] and [(x_, Y(x_, z_), z_, rot(), r.uniform(.6, 1.2)) for x_, z_ in [(x + r.normal(0, 10), z + r.uniform(3, 18)) for x, z in keep * 2]], 'rr')
    lay(T['app'], [(x + r.normal(0, .4), Y(x, z), z + r.normal(0, .4), rot(), r.uniform(.8, 1.2)) for x in np.arange(-330, -96, 6.2) for z in np.arange(330, 418, 7.4) if r.random() < .93], 'aa')      # 과수원
    lay(T['rnd'], [(x, Y(x, z), z, rot(), r.uniform(.55, 1.2)) for x, z in zip(r.uniform(-900, 900, 150), r.uniform(640, 1500, 150))], 'r2'); lay(T['pop'], [(x, Y(x, z), z, rot(), r.uniform(.7, 1.0)) for x, z in zip(r.uniform(-700, 700, 46), r.uniform(820, 1300, 46))], 'p2'); return O
# ---------- 굽기 ----------
def lights(sun_, sky_):
    for o in bpy.context.scene.objects:
        if o.type == 'LIGHT': o.data.energy = PW if sun_ else 0.
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = 1. if sky_ else 0.
def show(O, k):
    for q in O:
        for o in O[q]: o.visible_camera = q == k
if __name__ == '__main__':
    a = sys.argv[1:]; q = a[0] if a else 'low'; what = a[1] if len(a) > 1 else 'look'
    if what == 'grid':      # 바퀴가 구를 땅의 높이(m). 게임이 읽는다. x -16~16(2m), z 8~260(3m)
        X, Z = np.meshgrid(np.arange(-16, 16.1, 2.), np.arange(8, 260.1, 3.)); np.save('/home/claude/work/out/strip44_h.npy', rel(X, Z)[0]); print(X.shape); sys.exit()
    fresh(); t0 = time.time(); M = mats(); O = {}; tail = '' if q == 'final' else '_' + q; S = bpy.context.scene
    if what != 'fore' or q == 'final': pass
    O['base'] = ground(M, .085 if q == 'low' else .055) + grass(M, q) + things(M) + far(M); O['fore'] = fore(M, q); print('지음', round(time.time() - t0), 's', flush=True); d, qq = world('dusk44', (L_, F_), .6); PW = [o for o in S.objects if o.type == 'LIGHT'][0].data.energy; S.cycles.adaptive_threshold = .03; S.cycles.transparent_max_bounces = 8
    if what == 'look':
        W_, H_, n = {'low': (1000, 470, 16), 'mid': (1600, 754, 40)}.get(q, (2400, 1130, 64)); S.render.resolution_x, S.render.resolution_y = W_, H_; S.cycles.samples = n; camera(*CAM, SIZE[0] / SIZE[1]); c = S.camera.data; c.dof.use_dof = True; c.dof.focus_distance = FOC; c.dof.aperture_fstop = 2.2; S.render.image_settings.file_format = 'OPEN_EXR'; shoot('/home/claude/work/out/strip_look.exr', transparent=False); x = vil.pixels('/home/claude/work/out/strip_look.exr')[..., :3] * .95; x = x / (1 + x * .33); from PIL import Image; Image.fromarray((np.clip(x, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save('/home/claude/work/out/strip_look.jpg', quality=92); sys.exit()
    k = {'low': .5, 'mid': .67, 'final': 1.}[q]
    _cam = camera
    def soft(*z): _cam(*z); c = bpy.context.scene.camera.data; c.dof.use_dof = True; c.dof.focus_distance = FOC; c.dof.aperture_fstop = 2.2
    if what in ('sun', 'sky'): show(O, 'base'); lights(what == 'sun', what == 'sky'); vil.camera = soft; vil.plate(f'{NAME}_{what}{tail}', CAM, q, SIZE, 72 if what == 'sun' else 56)
    if what == 'z': show(O, 'base'); np.save(f'/home/claude/work/out/{NAME}_z{tail}_c.npy', np.load(f'/home/claude/work/out/{NAME}_sky{tail}_c.npy') if os.path.exists(f'/home/claude/work/out/{NAME}_sky{tail}_c.npy') else np.zeros((round(SIZE[1] * k), round(SIZE[0] * k), 4), np.float16)); vil.deep(f'{NAME}_z{tail}', CAM, SIZE, k)
    if what == 'fore':
        show(O, 'fore'); vil.camera = soft; vil.plate(f'{NAME}_fore{tail}', CAM, 'mid' if q == 'final' else q, SIZE, 150)
