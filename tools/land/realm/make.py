"""python3 make.py 높이:east  땅빛:east_win  빛:east:win51:228:15  (여러 개)"""
import realm, sys; from realm import *; import alb
LUM = np.array([.30, .59, .11])
def water(land, A, h, f):      # 바다와 강. 바다는 높이 자료가 0 인 큰 덩어리, 강과 못은 사진에서
    n = A['red'].shape[0]; H = zoom(h, n // h.shape[0], order=1)[:n, :n]; r, g, b, i = [np.nan_to_num(A[k]) for k in ('red', 'green', 'blue', 'nir')]; import cv2
    s = ((H < .8) & ((i < .10) & (r < .30) | ~np.isfinite(A['red']))).astype(np.uint8); s = cv2.morphologyEx(s, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); k, L, S, _ = cv2.connectedComponentsWithStats(s, connectivity=4); sea = np.zeros_like(s, bool)
    for q in range(1, k):
        if S[q, 4] > 60000: sea |= L == q
    gz, gx = np.gradient(gaussian_filter(H, 2), CP / 2); flat = np.hypot(gx, gz) < .10; dark = (i < .16) & (r < .30) & (i < r * 1.15 + .02) & flat & (H < 150); dark = binary_opening(dark, iterations=1); k, L, S, _ = cv2.connectedComponentsWithStats(dark.astype(np.uint8), connectivity=8); riv = np.zeros_like(sea)
    for q in range(1, k):
        if S[q, 4] > 90: riv |= L == q
    return sea, riv & ~sea, H
def snow(A, h, f, az, el, name, keep=None):
    alb.LAST = realm.LAND[SEASON[name]['land']]; O, cs, V, hh = alb.deshade(A, h, CP, f, az, el); r, g, b, i, s = [O[k] for k in ('red', 'green', 'blue', 'nir', 'swir')]; Y = np.clip(.45 * r + .45 * g + .10 * b, .02, .93); ns = (g - s) / (g + s + 1e-3); nv = (i - r) / (i + r + 1e-3); lit = np.clip(V * np.clip(cs, 0, 1) * 3.2, 0, 1); lit = gaussian_filter(lit, 1.2)
    Ys = .10 + .62 * sm(.35, .85, ns); Y = np.clip(mix(Ys * (.72 + .56 * np.clip(Y / (gaussian_filter(Y, 5) + .02), .5, 1.5)) / 1.28, Y, lit), .03, .92); con = sm(.22, .48, nv) * sm(.45, .16, Y); col = lambda c: np.array(c, np.float32) / np.dot(c, LUM)
    t = sm(.10, .62, Y)[..., None]; dark = mix(col([.155, .128, .102]), col([.055, .068, .045]), con[..., None]); tint = mix(dark, col([.815, .840, .885]), t); C = tint * Y[..., None]; return np.clip(C, 0, .95), Y, con, hh
def tone(name):
    q = SEASON[name]; G, h, f = heights(q['land']); A, F = pictures(name); az, el = {'east_win': (164, 27), 'east_jun': (139, 70), 'east_aug': (135, 70), 'east_oct': (166, 39)}.get(name) or (q['az'], q['el']); ref = LAND[q['land']].get('ref', name); sea, riv, H = water(q['land'], pictures(ref)[0] if ref != name else A, h, f)
    if q['kind'] == 'snow': C, Y, con, hh = snow(A, h, f, az, el, name); tree = np.clip(sm(.62, .14, Y) * .9 + .35 * con, 0, 1); ice = sm(.10, .34, Y); wat = np.where(riv, 1 - ice * .6, 0.)
    else: C, tree, _ = green(A, h, f, az, el, name, q['kind']); wat = np.where(riv, 1., 0.)
    n = C.shape[0]
    if q['land'] == 'dae':      # 둑과 댐이 생기기 전의 강. 바닥의 반은 흰 모래톱이다
        from scipy.ndimage import maximum_filter; di = distance_transform_edt(riv); wd = gaussian_filter(maximum_filter(di, 31), 9) + 1e-3; rg = np.random.default_rng(9); no = gaussian_filter(rg.standard_normal((n, n)).astype(np.float32), 26) * 26 * 3.5 + .45 * gaussian_filter(rg.standard_normal((n, n)).astype(np.float32), 7) * 7 * 3.5; bar_ = riv & (sm(-.9, .9, no) > .30 + .62 * np.clip(di / wd, 0, 1)); bar_ = gaussian_filter(bar_.astype(np.float32), 1.6) > .5; riv = riv & ~bar_; wat = np.where(riv, 1., 0.); C = np.where(bar_[..., None], np.array([.430, .365, .270]) * (.88 + .24 * sm(-1, 1, gaussian_filter(rg.standard_normal((n, n)).astype(np.float32), 1.2) * 4))[..., None], C); tree = np.where(bar_, 0, tree)
    low = np.nan_to_num(np.stack([A['red'], A['green'], A['blue']], -1)); C[sea] = np.clip(low[sea] * 1.0 + np.array([.004, .012, .016]), 0, .2); any_ = sea | (riv if q['kind'] != 'snow' else riv & (wat > .45)); d = distance_transform_edt(~any_) - distance_transform_edt(any_); sdf = np.clip(.5 - gaussian_filter(d, .8) * (CP / 2) / 500., 0, 1); inl = np.clip(gaussian_filter(np.where(sea, 0., 1.), 14), 0, 1)      # 0.5 가 물가. 물 쪽으로 250m 에 1
    save3(C ** (1 / 2.2), name + '_a', 84); half = lambda a: a.reshape(n // 2, 2, n // 2, 2).mean((1, 3)); gz, gx = np.gradient(gaussian_filter(H, 2), CP / 2); save3(np.stack([half(tree * ~any_), half(sdf), half(inl)], -1), name + '_m', 88); wf = tone_far(name, q, F, f, az, el); return C
def tone_far(name, q, F, f, az, el):
    G = grids(LAND[q['land']]); sea = f < 1.; 
    if q['kind'] == 'snow': C, Y, con, _ = snow(F, f, f, az, el, name); tree = np.clip(sm(.62, .14, Y) * .9 + .35 * con, 0, 1)
    else: C, tree, _ = green(F, f, f, az, el, name, q['kind'])
    bad = ~np.isfinite(F['red']); land_ = ~sea & ~bad; m = C[land_].mean(0) if land_.any() else np.array([.4, .4, .42])      # 사진이 없는 먼 데는 높이와 비탈로 어림한다
    if (bad & ~sea).any(): gz, gx = np.gradient(f, FP); sl = np.hypot(gx, gz); k = sm(.05, .45, sl)[..., None]; hi = np.percentile(C[land_ & (sl < .1)].reshape(-1, 3), 60, axis=0) if (land_ & (sl < .1)).any() else m; lo = np.percentile(C[land_ & (sl > .3)].reshape(-1, 3), 45, axis=0) if (land_ & (sl > .3)).any() else m; g = mix(hi, lo, k); w = np.clip(distance_transform_edt(bad) / 14, 0, 1)[..., None]; C = np.where(bad[..., None], g, C); C = mix(C, np.where(bad[..., None], g, C), w)
    C[sea] = [.012, .030, .042]; d = distance_transform_edt(~sea) - distance_transform_edt(sea); save3(C ** (1 / 2.2), name + '_b', 84); save3(np.stack([tree * ~sea, np.clip(.5 - gaussian_filter(d, .7) * FP / 3000., 0, 1), np.clip(gaussian_filter(np.where(sea, 0., 1.), 3), 0, 1)], -1), name + '_n', 86)
def green(A, h, f, az, el, name, kind):
    """여름과 가을. 숲, 논밭, 흙을 나누어 1950년대 빛깔로 맞춘다"""
    far = A['red'].shape[0] == h.shape[0]; c = FP if far else CP; alb.LAST = realm.LAND[SEASON[name]['land']]; O, cs, V, hh = alb.deshade(A, h, c, f, az, el); r, g, b, i, s = [np.clip(O[k], 0, 1.2) for k in ('red', 'green', 'blue', 'nir', 'swir')]
    nv = (i - r) / (i + r + 1e-3); im = np.stack([r, g, b], -1); Y = im @ LUM; gz, gx = np.gradient(gaussian_filter(hh, 2), CP / 2 if not far else FP); sl = np.hypot(gx, gz); flat = sm(.16, .05, sl); town = sm(.13, .20, Y) * sm(.38, .22, nv) * sm(1.35, 1.1, r / (b + .02)); forest = sm(.55, .74, nv) * sm(.115, .060, Y); field = np.clip(1 - forest, 0, 1)
    n = Y.shape[0]; X, Z = np.meshgrid(np.arange(n), np.arange(n)); rg = np.random.default_rng(5); nz = lambda p, k: gaussian_filter(rg.standard_normal((n, n)).astype(np.float32), p, mode='wrap') * p * 3.5 * k
    if kind == 'spring':      # 사월. 보리밭은 푸르고, 논은 갈아엎은 흙이거나 물을 댔다. 산은 헐벗고 잔솔이 났다
        from scipy.spatial import cKDTree; px = CP / 2 if not far else FP; m = int((n * px / 74) ** 2 * 1.0) if not far else 60000; P_ = rg.random((min(m, 90000), 2)) * n; id_ = cKDTree(P_ * [1.0, 1.7]).query(np.c_[Z.ravel(), X.ravel()] * [1.0, 1.7], workers=2)[1].reshape(n, n); q_ = rg.random(len(P_)).astype(np.float32)[id_]; t_ = rg.random(len(P_)).astype(np.float32)[id_]
        bar = (q_ < .52)[..., None]; soil = np.array([.185, .128, .080]) * np.clip(Y / .15, .6, 1.4)[..., None] * (.8 + .4 * t_)[..., None]; barley = np.array([.070, .130, .030]) * (.72 + .6 * t_)[..., None] * np.clip(Y / .15, .75, 1.3)[..., None]; G_ = np.where(bar, barley, soil); G_ = np.where((q_ > .90)[..., None] & (flat > .7)[..., None], np.array([.075, .080, .070]), G_); w_ = (sm(.34, .12, sl) * sm(.66, .46, nv))[..., None]
        T_ = np.array([.205, .160, .105]) * np.clip(Y / .19, .6, 1.4)[..., None]; bald = np.array([.180, .120, .070]) * np.clip(Y / .10, .65, 1.4)[..., None]; pine = np.array([.045, .066, .026]) * np.clip(Y / .05, .6, 1.6)[..., None]; hill_ = mix(bald, pine, np.clip(sm(.30, .62, nv) * .75 + .25 * sm(-.4, 1., nz(4, 1)), 0, 1)[..., None]); C = mix(hill_, G_, w_); C = mix(C, T_, (town * .8)[..., None]); forest = np.clip(sm(.35, .66, nv) * (1 - w_[..., 0]) * .8, 0, 1)
    elif kind == 'green':
        F_ = np.stack([.034 + 0 * Y, .060 + 0 * Y, .022 + 0 * Y], -1) * np.clip(Y / .048, .55, 1.7)[..., None]; G_ = im * np.array([.80, .92, .62]); T_ = np.array([.225, .180, .120]) * np.clip(Y / .19, .6, 1.4)[..., None]; C = F_ * forest[..., None] + mix(G_, T_, town[..., None]) * field[..., None]
        bald = sm(.55, 1.15, nz(9, 1) + nz(3, .5)) * sm(260, 60, hh) * sm(.06, .16, sl) * forest; C = mix(C, np.array([.170, .125, .075]) * np.clip(Y / .05, .7, 1.4)[..., None], (bald * .62)[..., None])      # 땔감을 다 베어 간 야산. 붉은 흙이 드러났다
        if 'dae' in name: C = mix(C, np.array([.062, .112, .026]) * np.clip(Y / .075, .6, 1.5)[..., None], (flat * field * sm(.25, .55, nv) * (1 - town) * .7)[..., None])
        if 'jun' in name: wet = flat * field * sm(.62, .40, nv) * (1 - town); C = mix(C, np.array([.085, .092, .070]) * np.clip(Y / .12, .6, 1.5)[..., None], (wet * .55)[..., None])
    else:
        red = sm(.62, .30, nv) * forest; lum = np.clip(Y / .048, .5, 1.9)[..., None]; pine = np.array([.038, .050, .024]); fire = np.stack([.150 + .05 * sm(-.5, .8, nz(5, 1)), .060 + .035 * sm(-.3, 1., nz(4, 1)), .020 + 0 * Y], -1); hi = sm(120, 700, hh); k = np.clip(sm(.70, .36, nv) * (.40 + .6 * hi) + .12 * sm(.2, 1., nz(6, 1)), 0, 1)[..., None]
        F_ = mix(pine, fire, k) * lum; rice = np.array([.340, .235, .085]) * np.clip(Y / .13, .55, 1.6)[..., None]; dry = im * np.array([1.05, .86, .62]); G_ = mix(dry, rice, (flat * sm(.10, .30, nv) * .8)[..., None]); T_ = np.array([.225, .180, .120]) * np.clip(Y / .19, .6, 1.4)[..., None]; C = F_ * np.clip(forest + sm(.05, .14, sl) * .6, 0, 1)[..., None] + mix(G_, T_, town[..., None]) * np.clip(field - sm(.05, .14, sl) * .6, 0, 1)[..., None]
    if kind != 'snow':      # 사진에 찍힌 작은 구름과 그 그늘은 둘레 빛깔로 메운다
        cl = (im.min(-1) > .24) & (hh > (40 if not far else 60)) & (sl > .03); cl = gaussian_filter(cl.astype(np.float32), 3) > .30; cl = gaussian_filter(cl.astype(np.float32), 5) > .04
        if cl.any(): w = (~cl).astype(np.float32); B_ = np.stack([gaussian_filter(C[..., k] * w, 24) / (gaussian_filter(w, 24) + 1e-3) for k in range(3)], -1); tx = (.8 + .4 * sm(-1, 1, nz(1.5, 1)))[..., None]; m = np.clip(gaussian_filter(cl.astype(np.float32), 2), 0, 1)[..., None]; C = mix(C, B_ * tx, m); forest = np.where(cl, .9, forest)
    tree = np.clip(forest * .95, 0, 1); return np.clip(C, .006, .9), tree, None
if __name__ == '__main__':
    for a in sys.argv[1:]:
        p = a.split(':')
        if p[0] == '높이': G, h, f = heights(p[1]); hh = h.copy(); save16(hh, p[1] + '_h', .05 if h.max() < 3200 else .1); save16(f, p[1] + '_f', .05)
        if p[0] == '땅빛': C = tone(p[1]); Image.fromarray((np.clip(C, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).resize((1400, 1400), Image.LANCZOS).save(f'/home/claude/work/out/r_{p[1]}.jpg', quality=88)
        if p[0] == '빛': light(p[1], p[2], float(p[3]), float(p[4]), float(p[5]) if len(p) > 5 else .03)
