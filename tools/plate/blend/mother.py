"""어머니. 뒷모습만. 치마는 천으로 흔들리게 계산하고, 걸음 한 바퀴와 멈춰 서서 손을 드는 동작을 작은 그림판에 굽는다
   python3 mother.py 하늘 [low]   나오는 것: work/out/mom_<하늘>.npz (하늘빛, 햇빛, 알파, 그림자 모양)"""
from kit import *
from lit import world, equi, CAP
FPS = 30; CYC = 26; WALK = CYC * 5; STOP = 66; H_ = 1.52      # 걸음 한 바퀴(두 걸음) 26장 = 0.87초
STEP_ = .56; V0 = 2 * STEP_ / (CYC / FPS)
s01 = lambda x: float(np.clip(x, 0, 1)); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(s01((x - a) / (b - a)))
# ---------- 동작 ----------
class Pose:
    def __init__(P, f):
        k = 1 - ss(0, 30, f - WALK); P.k = k; ph = f / CYC if f <= WALK else 5 + sum((1 - ss(0, 30, i)) for i in np.arange(0, f - WALK, 1.)) / CYC; P.ph = ph; P.z = ph * 2 * STEP_; P.up = ss(20, 46, f - WALK); w = 2 * math.pi * ph; P.y = -.015 * math.cos(2 * w) * k - .004; P.x = .020 * math.sin(w) * k; P.yaw = math.radians(6) * math.cos(w) * k; P.lean = math.radians(mix(-1.5, 9.5, k)) - math.radians(2.5) * P.up; P.tw = -math.radians(6) * math.cos(w) * k; P.roll = math.radians(1.8) * math.sin(w) * k; P.t = f / FPS
    def legs(P):
        R = []
        for g in (1, -1):      # +x 가 왼쪽
            p = (P.ph + (0 if g < 0 else .5)) % 1; hip = math.radians(8 + 19 * math.cos(2 * math.pi * p)) * P.k; kn = math.radians(5 + 12 * math.exp(-((p - .14) / .08) ** 2) + 54 * math.exp(-((p - .73) / .115) ** 2)) * (.12 + .88 * P.k); H = np.array([P.x + g * .082, .775 + P.y, P.z + g * .05 * math.sin(P.yaw)]); K = H + np.array([0, -math.cos(hip), math.sin(hip)]) * .365; a = hip - kn; A = K + np.array([0, -math.cos(a), math.sin(a)]) * .350; R.append((H, K, A, a, g))
        return R
    def frame(P):      # 몸통의 틀. 허리에서 앞으로 조금 숙인다
        o = np.array([P.x, .86 + P.y, P.z]); cl, sl = math.cos(P.lean), math.sin(P.lean); up = np.array([math.sin(-P.roll), cl, sl]); up /= np.linalg.norm(up); a = P.yaw * .4 + P.tw; fw = np.array([math.sin(a), 0, math.cos(a)]); fw = fw - up * fw.dot(up); fw /= np.linalg.norm(fw); lf = np.cross(up, fw); return lambda q: o + np.asarray(q)[..., :1] * lf + (np.asarray(q)[..., 1:2] - .86) * up + np.asarray(q)[..., 2:] * fw
def capsule(a, b, r0, r1, n=18): t = np.linspace(0, 1, 9); return tube(np.array([a + (b - a) * q for q in np.r_[-.04, t, 1.04]]), np.r_[r0 * .5, r0 + (r1 - r0) * t, r1 * .5], n)
def ell(c, r, n=20): v, f = blob([0, 0, 0], 1., 1., n, 0, 0.); return v * r + c, f
def setv(o, V): me = o.data; me.vertices.foreach_set('co', G(V).ravel()); me.update()
# ---------- 치마 ----------
def chima(M, frames):
    nu, nv = 150, 54; a = np.arange(nu) / nu * 2 * math.pi; v = np.linspace(0, 1, nv); V = []
    for k in v:
        y = 1.12 - 1.03 * k; r = .150 + .215 * k ** .82; q = (.004 + .030 * k ** .7) * (np.cos(17 * a + .8 * math.sin(3 * k)) + .5 * np.cos(29 * a + 2 + 1.1 * k)); V.append(np.stack([np.sin(a) * (r * (1.03 - .02 * k) + q), np.full(nu, y), np.cos(a) * (r * (.80 + .20 * k) + q) + .012], -1))
    V = np.concatenate(V); F = grid_faces(nu, nv, True); o = mesh('chima', V, F, M['skirt']); g = o.vertex_groups.new(name='pin'); 
    for j in range(8): g.add(list(range(j * nu, (j + 1) * nu)), [1, 1, 1, .9, .6, .3, .12, .04][j], 'REPLACE')
    for f in range(1, frames + 1): P = Pose(f - 1); L = P.lean * .9; o.location = G(np.array([[P.x, P.y + .86 * (1 - math.cos(L)), P.z - .86 * math.sin(L)]]))[0]; o.rotation_euler = (L, P.roll, P.yaw * .5); o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f)
    m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 8; s.mass = .22; s.tension_stiffness = s.compression_stiffness = 18; s.shear_stiffness = 6; s.bending_stiffness = 1.1; s.tension_damping = s.compression_damping = 6; s.shear_damping = 4; s.bending_damping = 1.6; s.air_damping = 1.0; s.vertex_group_mass = 'pin'; m.collision_settings.use_collision = True; m.collision_settings.distance_min = .008; m.collision_settings.collision_quality = 3; m.collision_settings.use_self_collision = False; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sb = o.modifiers.new('sub', 'SUBSURF'); sb.levels = sb.render_levels = 1; so = o.modifiers.new('sol', 'SOLIDIFY'); so.thickness = .006; return o
def outward(o):
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=0); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free()
def bodies(M, frames):      # 치마가 부딪히는 다리와 골반. 카메라에는 안 보인다
    def anim(name, make):
        V, F = make(Pose(0)); o = mesh(name, V, F, M['skin']); outward(o); o.shape_key_add(name='b'); o.modifiers.new('c', 'COLLISION'); c = o.collision; c.thickness_outer = .010; c.cloth_friction = 4; o.hide_render = True
        for f in range(1, frames + 1): k = o.shape_key_add(name=str(f), from_mix=False); k.data.foreach_set('co', G(make(Pose(f - 1))[0]).ravel()); 
        K = o.data.shape_keys; K.use_relative = False
        for i, b in enumerate(K.key_blocks): b.interpolation = 'KEY_LINEAR'
        t = [b.frame for b in K.key_blocks]; K.eval_time = t[1]; K.keyframe_insert('eval_time', frame=1); K.eval_time = t[-1]; K.keyframe_insert('eval_time', frame=frames)
        for fc in curves(K.animation_data.action): 
            for p in fc.keyframe_points: p.interpolation = 'LINEAR'
        return o
    for i in (0, 1): anim(f'th{i}', lambda P, i=i: capsule(P.legs()[i][0], P.legs()[i][1], .088, .060)); anim(f'sh{i}', lambda P, i=i: capsule(P.legs()[i][1], P.legs()[i][2] + [0, -.02, 0], .058, .045))
    anim('hip', lambda P: ell(np.array([P.x, .845 + P.y, P.z - .018]), np.array([.158, .13, .125])))
def curves(act):
    try: return list(act.fcurves)
    except AttributeError: return [fc for l in act.layers for s in l.strips for b in s.channelbags for fc in b.fcurves]
# ---------- 저고리, 머리, 신 ----------
def bend(a, b, c, n=14): t = np.linspace(0, 1, n)[:, None]; k = np.sqrt(np.linalg.norm(b - a) / (np.linalg.norm(b - a) + np.linalg.norm(c - b))); q = a + (c - a) * t; bump = (b - (a + (c - a) * .5)) * np.sin(np.clip(t, 0, 1) * math.pi) ** .85; return q + bump
def coat(P, seed=0):
    T = P.frame(); nu, nv = 72, 30; a = np.arange(nu) / nu * 2 * math.pi; Y = np.linspace(1.005, 1.335, nv); L = []
    ry = lambda y: np.interp(y, [1.0, 1.04, 1.10, 1.17, 1.225, 1.262, 1.290, 1.312, 1.34], [.186, .184, .182, .184, .178, .148, .092, .064, .058]); rz = lambda y: np.interp(y, [1.0, 1.04, 1.10, 1.17, 1.225, 1.262, 1.290, 1.312, 1.34], [.156, .150, .142, .134, .118, .098, .076, .062, .058])
    for y in Y:
        w = .0045 * np.cos(5 * a + y * 21 + .3 * P.tw) + .006 * noise(np.cos(a) * 2.2 + y * 5, np.sin(a) * 2.2 + y * 9, 1., 5 + seed) + .004 * noise(a * 3, np.full(nu, y * 22), 1., 6) + .010 * np.exp(-((y - 1.018) / .02) ** 2) * np.cos(9 * a + 1); sag = -.016 * np.cos(a) * sm(1.07, 1.0, y); x = np.sin(a) * (ry(y) + w); z = np.cos(a) * (rz(y) + w) - .012 * sm(1.1, 1.25, y); L.append(np.stack([x, np.full(nu, y) + sag, z], -1))
    V = T(np.concatenate(L)); O = [(V, grid_faces(nu, nv, True))]; sw = math.sin(2 * math.pi * P.ph) * P.k
    def sleeve(S, E, W, drop):      # 배래가 둥근 소매. 팔 아래로 늘어진다
        C = bend(S, E, W, 22); m = len(C); t = np.linspace(0, 1, m); n = 30; b = np.arange(n) / n * 2 * math.pi; R = []; T_ = np.gradient(C, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; r0 = np.interp(t, [0, .2, .55, .8, .93, 1], [.080, .066, .060, .056, .046, .041]); dn = np.interp(t, [0, .25, .6, .85, 1], [.020, .040, .052, .030, .004]) * drop
        for i in range(m): d = np.array([0, -1., 0]); d = d - T_[i] * d.dot(T_[i]); d /= np.linalg.norm(d) + 1e-6; e = np.cross(T_[i], d); c = np.cos(b); r = r0[i] + dn[i] * np.clip(c, 0, 1) ** 1.5 + .0040 * np.cos(4 * b + t[i] * 23 + seed) * sm(.05, .3, t[i]) + .0075 * np.cos(t[i] * 47 + .8 * np.sin(b)) * sm(.30, .55, t[i]) * sm(1., .8, t[i]); R.append(C[i] + (c * r)[:, None] * d + (np.sin(b) * r)[:, None] * e)
        return np.concatenate(R), grid_faces(n, m, True), C[-1], T_[-1]
    S1, S2 = T([.150, 1.222, -.008]), T([-.150, 1.222, -.008]); hand = []
    E1, W1 = T([.262, 1.02, -.070 + .02 * sw]), T([.205, .845, .070 + .012 * sw]); v, f, c, d = sleeve(S1, E1, W1, 1.); O.append((v, f)); hand.append((c, d))      # 왼손은 치맛자락을 쥔다
    lo_E, lo_W = np.array([-.232, 1.00, -.065 - .085 * -sw]), np.array([-.232, .795, .055 + .17 * sw]); hi_E, hi_W = np.array([-.292, 1.245, .125]), np.array([-.098, 1.452, .175]); u = P.up; E2, W2 = T(mix(lo_E, hi_E, u)), T(mix(lo_W, hi_W, u) + np.array([-.05, 0, .06]) * math.sin(u * math.pi)); v, f, c, d = sleeve(S2, E2, W2, 1.); O.append((v, f)); hand.append((c, d)); return O, hand, T
def hair(P, T):
    n = 40; a, b = np.meshgrid(np.arange(n) / n * 2 * math.pi, np.linspace(-math.pi / 2, math.pi / 2, 22)); up = P.up; d = np.stack([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)], -1); V = d * np.array([.074, .100, .090]) * (1 + .010 * np.cos(b[..., None] * 0 + a[..., None] * 60)) + np.array([0, 1.432, .010]); tilt = math.radians(-7 - 5 * up); c0 = np.array([0, 1.36, .0]); R = np.array([[1, 0, 0], [0, math.cos(tilt), -math.sin(tilt)], [0, math.sin(tilt), math.cos(tilt)]]); rot = lambda q: (q - c0) @ R.T + c0; head = (T(rot(V.reshape(-1, 3))), grid_faces(n, 22, True)); v, f = lathe([(.006, -.036), (.030, -.030), (.047, -.010), (.047, .012), (.030, .030), (.006, .036)], 26, .03); bun = (T(rot(v[:, [0, 2, 1]] * [1.18, .86, .82] + [0, 1.372, -.088])), f[:, ::-1]); pin = tube(T(rot(np.array([[-.078, 1.376, -.092], [.078, 1.380, -.092]]))), .0042, 8); r = np.random.default_rng(4); m = 2600; q = r.uniform(0, 6.283, m); e = r.uniform(-.5, 1.45, m); d = np.stack([np.sin(q) * np.cos(e), np.sin(e), np.cos(q) * np.cos(e)], -1); s0 = d * np.array([.076, .102, .092]) + [0, 1.432, .010]; k = np.linspace(0, 1, 5)[None, :, None]; aim = np.array([0, 1.375, -.075]); S = s0[:, None] + (aim - s0)[:, None] * k * .42; dd = (S - [0, 1.432, .010]) / [.076, .102, .092]; L = np.linalg.norm(dd, axis=2)[..., None]; S = dd / np.maximum(L, 1e-6) * np.maximum(1., np.minimum(L, 1.02)) * [.077, .1035, .0935] + [0, 1.432, .010] + r.normal(0, .0012, (m, 1, 3)); neck = tube(T(np.array([[0, 1.27, -.012], [0, 1.33, -.004], [0, 1.39, .006]])), [.052, .045, .046], 18); return head, bun, pin, T(rot(S.reshape(-1, 3))).reshape(m, 5, 3), neck
def shoes(P):
    O = []
    for H, K, A, a, g in P.legs(): pit = max(-.5, min(.7, -a * .55 if a < 0 else -a * .35)); v, f = blob([0, 0, 0], 1., 1., 20, 3, 0.); v = v * [.043, .038, .118] + [0, -.030, .045]; c, s = math.cos(pit), math.sin(pit); w = np.stack([v[:, 0] + g * .018 * v[:, 2] / .1, v[:, 1] * c - v[:, 2] * s, v[:, 1] * s + v[:, 2] * c], -1) + A; O.append((w, f)); O.append(tube(np.array([A + [0, .13, 0] + (K - A) * .05, A]), [.047, .040], 14))
    return O
def dress(M):
    m = Mat('skirt', (.030, .033, .045), .86, .12); n = m.noise(150, 2, .5); m.color(m.mixc(n, (.022, .025, .036), (.040, .043, .056))); m.set('Sheen Weight', .25); m.set('Sheen Roughness', .5); m.bump(n, .0012, .6); M['skirt'] = m
    m = Mat('jeogori', (.66, .645, .60), .9, .08); n = m.noise(190, 2, .5); b = m.noise(9, 4, .6); m.color(m.mixc(b, (.56, .54, .49), (.70, .685, .64))); m.bump(n, .0010, .5); m.set('Sheen Weight', .15); M['coat'] = m
    m = Mat('hairm', (.035, .032, .031), .42, .45); m.color(m.ramp(m.noise(60, 2, .5), [(.35, (.018, .016, .016)), (.7, (.115, .110, .108))])); M['hair'] = m; m = Mat('skin', (.42, .27, .19), .55, .3); M['skin'] = m; m = Mat('bone', (.55, .50, .38), .4, .4); M['bone'] = m; m = Mat('shoe', (.62, .60, .56), .55, .3); M['shoe'] = m; return M
def pickh(M, P, S, old):      # 치마 말고 다 새로 짓는다
    for o in old: d = o.data; bpy.data.objects.remove(o); (bpy.data.meshes if isinstance(d, bpy.types.Mesh) else bpy.data.hair_curves).remove(d)
    O = []; C, hand, T = coat(P); v, F = join(C); q = mesh('coat', v, F, M['coat']); b = q.modifiers.new('s', 'SUBSURF'); b.levels = b.render_levels = 1; O.append(q); head, bun, pin, st, neck = hair(P, T); v, F = join([head, bun]); O.append(mesh('hair', v, F, M['hair'])); O.append(mesh('pin', *pin, M['bone'])); O.append(strands('strd', st, .0011, M['hair'])); O.append(mesh('neck', *neck, M['skin'])); H = []
    for c, d in hand: v, F = blob([0, 0, 0], 1., 1., 14, 2, .05); u = np.cross(d, [0, 1, 0.01]); u /= np.linalg.norm(u); w = np.cross(u, d); H.append((c + d * .038 + (v[:, :1] * .030) * u + (v[:, 1:2] * .017) * w + (v[:, 2:] * .062) * d, F))
    v, F = join(H); O.append(mesh('hand', v, F, M['skin'])); v, F = join(shoes(P)); O.append(mesh('shoe', v, F, M['shoe'])); return O
if __name__ == '__main__':
    from village import pixels
    sk = sys.argv[1]; low = len(sys.argv) > 2 and sys.argv[2] == 'low'; cw, ch = 104, 176; S = fresh(40 if low else 96, cw, ch); S.render.fps = FPS; M = dress({}); m = Mat('snow', (.80, .825, .865), .7, .2); fl = mesh('fl', [[-14, 0, -8], [14, 0, -8], [14, 0, 30], [-14, 0, 30]], [[0, 3, 2, 1]], m); fl.visible_camera = False; N = WALK + STOP; S.frame_start = 1; S.frame_end = N; t = time.time(); bodies(M, N); ck = chima(M, N); old = []; d, q = world(sk); lamp = [o for o in S.objects if o.type == 'LIGHT']; W = S.world.node_tree.nodes['Background']; res = {}; elev = math.radians(-9.5)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.sensor_fit = 'VERTICAL'; cam.ortho_scale = 1.95; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; scam = bpy.data.cameras.new('s'); scam.type = 'ORTHO'; scam.sensor_fit = 'VERTICAL'; scam.ortho_scale = 1.95; so = bpy.data.objects.new('s', scam); S.collection.objects.link(so)
    HEAD = [40, 20, 4]; jobs = [(f, h) for f in range(WALK - CYC + 1, WALK + 1) for h in range(3)] + [(f, 2) for f in range(WALK + 1, N + 1, 3)]
    if low: jobs = [(f, 0) for f in (WALK - 25, WALK - 19, WALK - 12, WALK - 6)] + [(WALK - 3, 1), (WALK - 16, 2), (WALK + 20, 2), (N - 2, 2)]
    want = {}; [want.setdefault(f, []).append(h) for f, h in jobs]; keys = []; A = []; B = []; Al = []; Sh = []
    for f in range(1, N + 1):
        S.frame_set(f)
        if f not in want: continue
        P = Pose(f - 1); old = pickh(M, P, S, old); mid = np.array([0, .86, P.z])
        for h in want[f]:      # 사람은 +z 로 걷는다. 카메라를 돌려서 방향을 바꾼다. 해도 같이 돈다
            yaw = math.radians(HEAD[h]); 
            def rot(v, a): c, s = math.cos(a), math.sin(a); return np.array([v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c])
            fw = rot(np.array([0, math.sin(elev), math.cos(elev)]), yaw); co.location = G((mid - fw * 6)[None])[0]; co.rotation_euler = Vector(G(fw[None])[0]).to_track_quat('-Z', 'Y').to_euler(); dd = rot(d, yaw)
            for l in lamp: l.rotation_euler = Vector(G(dd[None])[0]).to_track_quat('Z', 'Y').to_euler()
            mp = S.world.node_tree.nodes.get('MapR')
            if not mp: nt = S.world.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.name = 'MapR'; nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs[0], [x for x in nt.nodes if x.type == 'TEX_ENVIRONMENT'][0].inputs[0])
            mp.inputs['Rotation'].default_value = (0, 0, yaw); im = []
            for sunny in (0, 1):
                for l in lamp: l.hide_render = not sunny
                W.inputs[1].default_value = 0. if sunny else 1.; shoot('/home/claude/work/out/_m.exr', transparent=True); im.append(pixels('/home/claude/work/out/_m.exr'))
            so.location = G((mid + dd * 6)[None])[0]; so.rotation_euler = Vector(G(-dd[None])[0]).to_track_quat('-Z', 'Y').to_euler(); S.camera = so; k = S.cycles.samples; S.cycles.samples = 8; shoot('/home/claude/work/out/_s.exr', transparent=True); S.cycles.samples = k; S.camera = co; Sh.append(pixels('/home/claude/work/out/_s.exr')[..., 3]); A.append(im[0][..., :3]); B.append(im[1][..., :3]); Al.append(im[0][..., 3]); keys.append((f, h))
    np.savez('/home/claude/work/out/mom_' + sk + ('_low' if low else '') + '.npz', sky=np.array(A, np.float16), sun=np.array(B, np.float16), a=np.array(Al, np.float16), sh=np.array(Sh, np.float16), keys=np.array(keys), meta=np.array([WALK, CYC, STOP, STEP_, 1.95, .86])); print('어머니', len(keys), round(time.time() - t), 's')
