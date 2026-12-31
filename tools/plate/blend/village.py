"""양양 마을. yard.py 의 집 둘레에 소나무, 이웃집, 뒷산의 숲을 더하고, 판에 굽는다"""
from yard import *
from lit import world
MSK = None
def trees_at(x, z):      # 위성 사진에서 읽은 숲의 짙기
    global MSK
    if MSK is None: MSK = np.load('/home/claude/work/out/east_m.npy')[..., 0].astype(np.float32) / 255
    n = MSK.shape[0]; c = 20480 / n; u = np.clip(((X0 - np.asarray(z, float)) / c + n / 2 - .5), 0, n - 1).astype(int); v = np.clip(((Z0 + np.asarray(x, float)) / c + n / 2 - .5), 0, n - 1).astype(int); return MSK[v, u]
def pine(M, seed=1, H=8.5, n=62, dense=430):      # 소나무. 굽은 붉은 줄기, 위쪽에 납작한 잎 덩어리. 원점에 짓는다
    r = np.random.default_rng(seed); O = []; t = np.linspace(0, 1, 12); b = r.uniform(-1, 1, 4); tr = np.stack([.55 * b[0] * np.sin(t * 2.6) + .25 * b[1] * np.sin(t * 6), t * H * .93, .55 * b[2] * np.sin(t * 2.2 + .5) + .25 * b[3] * np.sin(t * 5.1)], -1) * [H / 8.5, 1, H / 8.5]; L = [tube(tr, .185 * H / 8.5 * (1 - .72 * t), 9, False)]; C = []; at = lambda k: np.array([np.interp(k, t, tr[:, q]) for q in range(3)])
    for i in range(n // 4):
        k = r.uniform(.34, 1.0) ** .85; a = r.uniform(0, 6.283); q = at(k); l = H * (.34 * (1 - ((k - .55) / .62) ** 2) + .07) * r.uniform(.65, 1.15); d = np.array([math.cos(a), r.uniform(-.05, .42) + .5 * (k - .7), math.sin(a)]); s = np.linspace(0, 1, 6)[:, None]; P = q + d * l * s + np.array([0, .10 * l, 0]) * s ** 2 + r.normal(0, .035 * l, (6, 3)) * s; L.append(tube(P, np.linspace(.055, .014, 6) * H / 8.5 * (1.25 - .5 * k), 6, False))
        for j in range(4):
            e = r.uniform(.45, 1.02); c = P[0] + (P[-1] - P[0]) * e + np.array([0, .08 * l * e, 0]) + r.normal(0, .16 * l, 3) * [1, .25, 1]; L.append(tube(np.array([P[0] + (P[-1] - P[0]) * e * .8, c]), [.016, .007], 5, False)); C.append((c, r.uniform(.50, .95) * H / 8.5))
    C.append((tr[-1] + [0, .15, 0], .62 * H / 8.5)); v, F = join(L); O.append(mesh(f'pt{seed}', v, F, M['redbark'])); N = []; rn = []; sn = []
    for c, R in C:
        m = int(dense * (R / .6) ** 2); a = r.uniform(0, 6.283, m); q = np.sqrt(r.uniform(0, 1, m)); h = r.uniform(-1, 1, m) * np.sqrt(1 - q ** 2 * .8); p = c + np.stack([np.cos(a) * q * R, h * R * .34, np.sin(a) * q * R], -1); d = np.stack([np.cos(a) * (q * .9 + .15), .75 + .5 * h, np.sin(a) * (q * .9 + .15)], -1) + r.normal(0, .42, (m, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; l = r.uniform(.12, .24, m) * (.7 + .5 * R); N.append(p[:, None] + d[:, None] * l[:, None, None] * np.linspace(0, 1, 3)[None, :, None] + np.array([0, -.22, 0]) * l[:, None, None] * np.linspace(0, 1, 3)[None, :, None] ** 2); rn.append(np.clip(.5 + .32 * h + r.normal(0, .15, m), 0, 1))
        if WIN:
            for _ in range(r.integers(1, 4)): a = r.uniform(0, 6.28); q = R * r.uniform(0, .62); V, Fs = blob([c[0] + math.cos(a) * q, c[1] + R * .30, c[2] + math.sin(a) * q], R * r.uniform(.24, .50), .34, 9, int(r.integers(999)), .30); sn.append((V, Fs))
    O.append(strands(f'pn{seed}', np.concatenate(N), .0085 * H / 8.5, M['needle'], {'rnd': np.concatenate(rn)}))
    if sn: v, F = join(sn); O.append(mesh(f'ps{seed}', v, F, M['cap']))
    return O
def bare(M, seed, H=7.):      # 잎 진 나무. 원점에
    o0 = len(bpy.data.objects); global hat; import yard; keep = yard.hat; yard.hat = lambda x, z: 0.; O = tree(M, (0., 0.), seed, H, 0, f'b{seed}', trunk=.15, zig=.30, spread=(.35, .8), levels=6, up=.9); yard.hat = keep; return O
def shrub(M, seed, R=1.):      # 산비탈의 마른 덤불과 진달래. 원점에
    r = np.random.default_rng(seed); n = 260; a = r.uniform(0, 6.283, n); q = np.sqrt(r.uniform(0, 1, n)) * .35 * R; b = np.stack([np.cos(a) * q, np.full(n, -.1), np.sin(a) * q], -1); d = np.stack([np.cos(a) * (.25 + q), np.full(n, 1.), np.sin(a) * (.25 + q)], -1) + r.normal(0, .22, (n, 3)); l = r.uniform(.5, 1.25, n) * R; t = np.linspace(0, 1, 5)[None, :, None]; P = b[:, None] + d[:, None] * l[:, None, None] * t + r.normal(0, .05, (n, 5, 3)) * t; i = r.integers(0, n, n * 3); k = r.uniform(.35, .9, n * 3); c = b[i] + d[i] * (l[i] * k)[:, None]; e = d[i] + r.normal(0, .6, (n * 3, 3)); m = r.uniform(.15, .42, n * 3) * R; Q = c[:, None] + e[:, None] * m[:, None, None] * np.linspace(0, 1, 3)[None, :, None]; O = [strands(f'sh{seed}', P, .010, M['twig'], {'rnd': r.uniform(.05, .6, n)}), strands(f'shb{seed}', Q, .0065, M['twig'], {'rnd': r.uniform(.05, .7, n * 3)})]
    if WIN: v, F = join([blob([r.normal(0, .3) * R, r.uniform(.25, .75) * R, r.normal(0, .3) * R], r.uniform(.10, .24) * R, .5, 8, int(r.integers(999)), .3) for _ in range(8)]); O.append(mesh(f'shs{seed}', v, F, M['cap']))
    return O
def put(O, L, name):      # 지어 둔 것을 [(x, y, z, 도는 각, 크기)] 마다 하나씩 더 놓는다
    sc = bpy.context.scene.collection; out = []
    for x, y, z, a, k in L:
        for o in O: q = bpy.data.objects.new(name, o.data); q.location = (x, -z, y); q.rotation_euler = (0, 0, -a); q.scale = (k, k, k); sc.objects.link(q); out.append(q)
    return out
def hide(O):
    for o in O: o.hide_render = True
    return O
NEAR = [(46, 58, .55, 1.), (66, 47, -.35, .94), (84, 71, .9, 1.05), (-58, 41, -.95, .97), (-86, 60, -.42, 1.03), (-70, 82, .35, .92), (-120, 52, -.7, 1.), (28, 104, .2, .95), (118, 92, .1, 1.)]      # 이웃집 (x, z, 도는 각, 크기)
def village(M, far=1500, seed=6, pines=2300):
    r = np.random.default_rng(seed); O = []; import yard
    m = Mat('redbark', (.16, .08, .05), .9, .1); g = m.noise(16, 5, .7); m.color(m.ramp(g, [(.3, (.050, .030, .022)), (.7, (.215, .112, .068))])); M['redbark'] = m; m = Mat('needle', (.03, .05, .025), .7, .25); a = m.attr('rnd'); m.color(m.ramp(a, [(0., (.010, .017, .009)), (.5, (.026, .044, .020)), (1., (.062, .088, .036))])); M['needle'] = m
    V = [hide(house(M, (0, 0, 0, l, d), True if i == 0 else False, 60 + i)) for i, (l, d) in enumerate([(9.2, 5.0), (7.4, 4.6), (5.6, 3.8)])]; P = [hide(pine(M, 20 + i, h, n)) for i, (h, n) in enumerate([(9.4, 104), (7.6, 84), (10.8, 120), (6.2, 70), (8.4, 92)])]; B = [hide(bare(M, 70 + i, h)) for i, h in enumerate((6.4, 8.2, 5.0))]
    keep = yard.hat; yard.hat = lambda x, z: 0.; ST = hide(stack(M, (0., 0.), 1.25, 2.3, 400)); yard.hat = keep
    for i, (x, z, a, k) in enumerate(NEAR):
        y = hat(x, z) - yard.LEVEL; O += put(V[0 if i % 3 == 0 else 1], [(x, y, z, a, k)], 'nb'); c, s = math.cos(a), math.sin(a); O += put(V[2], [(x + 7.5 * c - 3.5 * s, hat(x + 7.5 * c - 3.5 * s, z + 7.5 * s + 3.5 * c) - yard.LEVEL, z + 7.5 * s + 3.5 * c, a + 1.4, k)], 'nb')
        w = 7.5 * k; q = [(-w, -4.5), (-w, 7.5), (-1.2, 8.), (1.4, 8.), (w + 3, 7.5), (w + 3, -4)]; W = lambda u, v: (x + u * c - v * s, z + u * s + v * c); O += fence(M, [W(*p) for p in q[:3]], 1.3, 300 + i, 34) + fence(M, [W(*p) for p in q[3:]], 1.3, 330 + i, 34); O += put(B[i % 3], [(*(lambda p: (p[0], hat(*p), p[1]))(W(-w + 1.5, 6)), r.uniform(0, 6), r.uniform(.8, 1.1))], 'nt')
        if i % 2 == 0: p = W(w + 1, 4.5); O += put(ST, [(p[0], hat(*p), p[1], r.uniform(0, 6), 1.)], 'st')
    L = [[] for _ in P]
    def seat(x, z, k): L[int(r.integers(5))].append((x, hat(x, z) - .1, z, r.uniform(0, 6.28), k))
    for _ in range(46): i = int(r.integers(len(NEAR))); x, z, a, k = NEAR[i]; seat(x + r.normal(0, 13) + 15 * np.sign(r.normal()), z + r.uniform(8, 24), r.uniform(.62, 1.05))
    n = 0
    while n < pines:
        x = r.uniform(-900, 900); z = r.uniform(70, far); d = math.hypot(x, z)
        if abs(x) > z * .78 + 60: continue
        t = float(trees_at(x, z)); s = float(np.abs(dem(x + 12, z) - dem(x - 12, z)) / 24 + np.abs(dem(x, z + 12) - dem(x, z - 12)) / 24)
        if r.random() < (sm(.12, .55, t) * 1. + .30 * sm(.10, .35, s) * sm(-.2, .5, noise(np.array([x]), np.array([z]), 70, 98)[0])) * (1 if d > 300 else .35) + .0015: seat(x, z, r.uniform(.55, 1.05)); n += 1
    for i, p in enumerate(L): O += put(P[i], p, 'pn')
    U = [hide(shrub(M, 80 + i, k)) for i, k in enumerate((1.0, 1.35, .75, 1.1))]; u = [[] for _ in U]; n = 0
    while n < pines * 2.3:
        x = r.uniform(-900, 900); z = r.uniform(45, far)
        if abs(x) > z * .78 + 60: continue
        s = float(np.abs(dem(x + 12, z) - dem(x - 12, z)) / 24 + np.abs(dem(x, z + 12) - dem(x, z - 12)) / 24); t = float(trees_at(x, z))
        if r.random() < .9 * sm(.08, .30, s) * (.45 + .55 * sm(-.3, .5, noise(np.array([x]), np.array([z]), 45, 97)[0])) + .5 * sm(.2, .6, t) + .006: u[int(r.integers(4))].append((x, hat(x, z), z, r.uniform(0, 6.28), r.uniform(.7, 1.6))); n += 1
    for i, p in enumerate(u): O += put(U[i], p, 'sh')
    print('나무', sum(map(len, L)), sum(map(len, u)), flush=True)
    b = [[] for _ in B]
    for x in np.arange(-210, 240, 9.5):      # 길가의 미루나무
        if r.random() < .55 or abs(x) < 34: continue
        z = 13.4 + 1.3 * math.sin(x / 31 + .4) + .8 * math.sin(x / 13) + r.choice([-3.4, 3.4]); b[int(r.integers(3))].append((x + r.normal(0, 1), hat(x, z), z, r.uniform(0, 6), r.uniform(.9, 1.35)))
    for _ in range(150):
        x = r.uniform(-420, 420); z = r.uniform(60, 760)
        if abs(x) > z * .8 + 40: continue
        d, q = paddies(np.array([x]), np.array([z])); 
        if d[0] < 1.4 or trees_at(x, z) > .2: b[int(r.integers(3))].append((x, hat(x, z), z, r.uniform(0, 6), r.uniform(.6, 1.2)))
    for i, p in enumerate(b): O += put(B[i], p, 'bt')
    return O
def depth(path):      # 카메라까지의 앞쪽 거리. 다듬지 않은 값 그대로
    S = bpy.context.scene; m = bpy.data.materials.new('z'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); e = t.nodes.new('ShaderNodeEmission'); c = t.nodes.new('ShaderNodeCameraData'); t.links.new(c.outputs['View Z Depth'], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0]); v = S.view_layers[0]; v.material_override = m; k = (S.cycles.samples, S.cycles.use_denoising, S.cycles.max_bounces, S.render.filter_size, S.cycles.use_adaptive_sampling, S.render.image_settings.color_depth); S.cycles.samples = 1; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.cycles.pixel_filter_type = 'BOX'; S.render.filter_size = .01; S.cycles.use_adaptive_sampling = False; S.render.image_settings.color_depth = '32'; shoot(path, transparent=True); v.material_override = None; S.cycles.samples, S.cycles.use_denoising, S.cycles.max_bounces, S.render.filter_size, S.cycles.use_adaptive_sampling, S.render.image_settings.color_depth = k
def pixels(path):
    im = bpy.data.images.load(path); a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], -1)[::-1].copy(); bpy.data.images.remove(im); return a
def plate(name, cam, q='low', size=(2400, 1130), spp=48, bands=5):      # 빛깔(게임의 밝기 단위), 알파, 거리를 .npy 로. 메모리를 아끼려고 가로 띠로 나누어 굽고, 겹친 데서 섞는다
    import gc; gc.collect(); k = {'low': .5, 'mid': .67, 'final': 1.}[q]; S = bpy.context.scene; w, h = round(size[0] * k), round(size[1] * k); S.render.resolution_x, S.render.resolution_y = w, h; S.cycles.samples = round(spp * {'low': .4, 'mid': .6, 'final': 1}[q]); S.render.image_settings.file_format = 'OPEN_EXR'; camera(*cam, size[0] / size[1]); o = f'/home/claude/work/out/{name}'; n = 1 if q == 'low' else bands; C = np.zeros((h, w, 4), np.float32); Wt = np.zeros((h, 1, 1), np.float32); ov = 28; S.render.use_persistent_data = n > 1
    for i in range(n):
        y0, y1 = max(0, h * i // n - ov), min(h, h * (i + 1) // n + ov); S.render.use_border = S.render.use_crop_to_border = n > 1; S.render.border_min_x, S.render.border_max_x, S.render.border_min_y, S.render.border_max_y = 0, 1, 1 - y1 / h, 1 - y0 / h; shoot(o + '.exr', transparent=True); a = pixels(o + '.exr'); a = a[:y1 - y0]; m = len(a); v = np.ones((m, 1, 1), np.float32); t = np.linspace(0, 1, ov * 2)[:, None, None]
        if i > 0: v[:ov * 2] *= t
        if i < n - 1: v[m - ov * 2:] *= t[::-1]
        C[y0:y0 + m] += a[..., :4] * v; Wt[y0:y0 + m] += v
    S.render.use_border = False; S.render.use_persistent_data = False; C /= np.maximum(Wt, 1e-4); np.save(o + '_c.npy', C.astype(np.float16)); os.remove(o + '.exr')
    if q == 'low': deep(name, cam, size, k)
def deep(name, cam, size=(2400, 1130), k=1.):      # 거리만. 빛깔을 구운 뒤 따로 돌린다(메모리 때문에)
    S = bpy.context.scene; S.render.resolution_x, S.render.resolution_y = round(size[0] * k), round(size[1] * k); S.render.image_settings.file_format = 'OPEN_EXR'; camera(*cam, size[0] / size[1]); o = f'/home/claude/work/out/{name}'; C = np.load(o + '_c.npy'); depth(o + '_z.exr'); z = pixels(o + '_z.exr'); np.savez(o + '.npz', c=C.astype(np.float16), z=z[..., 0].astype(np.float32), za=z[..., 3].astype(np.float16), cam=np.array([*cam[0], cam[1], cam[2], cam[3]])); os.remove(o + '_z.exr')
def walkmap():      # 마당과 어머니가 걷는 길의 높이, 그 길에서 해가 보이는 만큼
    import json; xs = np.arange(-14, 18.1, .5); zs = np.arange(-8, 30.1, .5); X, Z = np.meshgrid(xs, zs); H = relief(X, Z)[0]; K = np.array([[-.7, .1], [1.1, 2.4], [3.5, 5.5], [5.4, 8.5], [6.1, 10.9], [6.25, 13.8], [6.45, 17.0], [6.9, 20.4], [7.7, 23.8]]); P = []
    for i in range(len(K) - 1):
        for n in range(24): t = n / 24; a, b, c, d = K[max(0, i - 1)], K[i], K[i + 1], K[min(len(K) - 1, i + 2)]; P.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    P = np.array(P + [K[-1]]); l = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; S = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); L = [o for o in S.objects if o.type == 'LIGHT'][0]; d = L.matrix_world.to_quaternion() @ Vector((0, 0, 1)); V = []
    for s in np.arange(0, l[-1], .25):
        x, z = np.interp(s, l, P[:, 0]), np.interp(s, l, P[:, 1]); y = hat(x, z); n = 0
        for h in (.25, .6, .95, 1.35):
            for e in (-.12, .12): n += not S.ray_cast(dg, Vector((x + e, -z, y + h)) + d * .05, d)[0]
        V.append(round(n / 8, 2))
    json.dump({'x0': -14, 'z0': -8, 'd': .5, 'nx': len(xs), 'nz': len(zs), 'h': [int(round(v * 100)) for v in H.ravel()], 'lit': V, 'ds': .25}, open('/home/claude/check-six/war/yard.json' if WIN else '/home/claude/work/out/yard_oct.json', 'w'), separators=(',', ':')); print('길', V, flush=True)
CAMS = {'yard': ((6, 9, -34.4), -.02, -.105, 34.)}
if __name__ == '__main__':
    q = (sys.argv[1:] or ['low'])[0]; sk = sys.argv[2] if len(sys.argv) > 2 else 'home52'; bpy.context.scene and None; fresh(); t = time.time(); M, O = build(fine=.07 if q == 'low' else .062); village(M, pines=3600 if q != 'low' else 2200); print('마을', round(time.time() - t), flush=True)
    if q == 'z': deep('yard_' + sk, CAMS['yard']); sys.exit()
    world(sk); walkmap(); bpy.context.scene.cycles.adaptive_threshold = .03; plate('yard_' + sk + ('' if q == 'final' else '_' + q), CAMS['yard'], q)
