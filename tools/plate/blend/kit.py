"""Blender(bpy)로 1950년대 물건과 땅을 만드는 도구. 좌표는 게임과 같은 (x, y 위, z)로 받아 블렌더의 (x, -z, y)로 바꾼다"""
import bpy, numpy as np, math, os, sys, time
from mathutils import Vector, Matrix
RNG = np.random.default_rng(1952)
G = lambda P: np.stack([np.asarray(P)[..., 0], -np.asarray(P)[..., 2], np.asarray(P)[..., 1]], -1).astype(np.float32)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); mix = lambda a, b, k: a + (b - a) * k
_N = {}
def noise(x, y, f=1., seed=0):      # 주기 f 인 부드러운 잡음 -1~1
    if seed not in _N: _N[seed] = np.random.default_rng(seed + 77).standard_normal((257, 257)).astype(np.float32)
    g = _N[seed]; u = np.asarray(x, float) / f; v = np.asarray(y, float) / f; i = np.floor(u).astype(int); j = np.floor(v).astype(int); a = u - i; b = v - j; a = a * a * a * (a * (a * 6 - 15) + 10); b = b * b * b * (b * (b * 6 - 15) + 10); q = lambda p, r: g[r % 257, p % 257]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b
def fbm(x, y, f=1., seed=0, o=4, k=.5): s = 0; a = 1.; t = 0; 
def fbm(x, y, f=1., seed=0, o=4, k=.5):
    s = 0; a = 1.; t = 0
    for i in range(o): s = s + a * noise(np.asarray(x) + 13.7 * i, np.asarray(y) - 7.3 * i, f / 2 ** i, seed + i); t += a * a; a *= k
    return s / math.sqrt(t)
def fresh(samples=64, w=1600, h=740, scale=100, bounces=4):
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = samples; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = bounces; S.cycles.diffuse_bounces = bounces; S.cycles.glossy_bounces = 2; S.cycles.transmission_bounces = 4; S.cycles.transparent_max_bounces = 16; S.cycles.caustics_reflective = S.cycles.caustics_refractive = False
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = w, h, scale; S.view_settings.view_transform = 'Raw'; S.view_settings.look = 'None'; S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '16'; S.render.image_settings.color_mode = 'RGBA'; S.render.threads_mode = 'AUTO'; S.render.use_persistent_data = False; S.cycles_curves.shape = 'RIBBONS'; return S
# ---------- 재질 ----------
class Mat:
    def __init__(s, name, base=(.5, .5, .5), rough=.8, spec=.2, sss=0, trans=0): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.b = s.t.nodes['Principled BSDF']; s.set('Base Color', (*base, 1)); s.set('Roughness', rough); s.set('Specular IOR Level', spec); s.co = None; \
        (sss and (s.set('Subsurface Weight', sss), s.set('Subsurface Radius', (.10, .07, .05)), s.set('Subsurface Scale', 1.))); trans and s.set('Transmission Weight', trans)
    def set(s, k, v): s.b.inputs[k].default_value = v
    def n(s, t, **kw):
        q = s.t.nodes.new('ShaderNode' + t)
        for k, v in kw.items():
            if k.startswith('_'): setattr(q, k[1:], v)
            else: q.inputs[k.replace('__', ' ')].default_value = v
        return q
    def link(s, a, b): s.t.links.new(a, b)
    def pos(s, scale=(1, 1, 1), obj=True):
        c = s.n('TexCoord'); m = s.n('Mapping'); m.inputs['Scale'].default_value = scale; s.link(c.outputs['Object' if obj else 'Generated'], m.inputs['Vector']); return m.outputs['Vector']
    def noise(s, scale, detail=4, rough=.55, vec=None, dist=0.): q = s.n('TexNoise', Scale=scale, Detail=detail, Roughness=rough, Distortion=dist); s.link(vec or s.pos(), q.inputs['Vector']); return q.outputs['Fac'] if 'Fac' in q.outputs else q.outputs[0]
    def ramp(s, fac, stops):
        q = s.n('ValToRGB'); e = q.color_ramp.elements; 
        while len(e) < len(stops): e.new(.5)
        for i, (p, c) in enumerate(stops): e[i].position = p; e[i].color = (*c, 1) if len(c) == 3 else c
        s.link(fac, q.inputs['Fac']); return q.outputs['Color']
    def mixc(s, fac, a, b, mode='MIX'):
        q = s.n('Mix', _data_type='RGBA', _blend_type=mode); 
        (s.link(fac, q.inputs[0]) if hasattr(fac, 'links') else q.inputs[0].__setattr__('default_value', fac))
        for k, v in ((6, a), (7, b)): s.link(v, q.inputs[k]) if hasattr(v, 'links') else q.inputs[k].__setattr__('default_value', (*v, 1))
        return q.outputs[2]
    def math(s, op, a, b=0., clamp=False):
        q = s.n('Math', _operation=op, _use_clamp=clamp)
        for k, v in ((0, a), (1, b)): s.link(v, q.inputs[k]) if hasattr(v, 'links') else q.inputs[k].__setattr__('default_value', v)
        return q.outputs[0]
    def attr(s, name, out='Fac'): q = s.n('Attribute', _attribute_name=name); return q.outputs[out]
    def color(s, c): s.link(c, s.b.inputs['Base Color']); return s
    def bump(s, h, dist=.01, strength=1.): q = s.n('Bump', Strength=strength, Distance=dist); s.link(h, q.inputs['Height']); s.link(q.outputs['Normal'], s.b.inputs['Normal']); return s
# ---------- 모양 ----------
def mesh(name, V, F, mat=None, smooth=True, attrs=None, game=True, col=None):
    V = G(V) if game else np.asarray(V, np.float32); me = bpy.data.meshes.new(name); F = np.asarray(F); n = F.shape[1]; me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, n, dtype=np.int32)); me.update(calc_edges=True)
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    for k, v in (attrs or {}).items(): a = me.attributes.new(k, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(v, np.float32).ravel())
    if mat: me.materials.append(mat.m if hasattr(mat, 'm') else mat)
    o = bpy.data.objects.new(name, me); (col or bpy.context.scene.collection).objects.link(o); me.validate(); return o
def grid_faces(nu, nv, wrap=False):      # 점은 [v][u] 차례
    i = np.arange(nu * nv).reshape(nv, nu); a = i[:-1, :-1]; b = i[:-1, 1:]; c = i[1:, 1:]; d = i[1:, :-1]; F = np.stack([a, d, c, b], -1).reshape(-1, 4)
    if wrap: a = i[:-1, -1]; b = i[:-1, 0]; c = i[1:, 0]; d = i[1:, -1]; F = np.r_[F, np.stack([a, d, c, b], -1)]
    return F
def strands(name, P, rad, mat, attrs=None, col=None):      # P [가닥, 점, 3](게임 좌표), rad 가닥마다나 점마다
    P = np.asarray(P, float); n, k = P.shape[:2]; c = bpy.data.hair_curves.new(name); c.add_curves([k] * n); c.points.foreach_set('position', G(P).reshape(-1)); r = np.broadcast_to(np.asarray(rad, np.float32).reshape(n, -1) if np.ndim(rad) else np.full((n, 1), rad, np.float32), (n, k)); a = c.attributes.get('radius') or c.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', r.ravel().astype(np.float32))
    for q, v in (attrs or {}).items(): b = c.attributes.new(q, 'FLOAT', 'CURVE'); b.data.foreach_set('value', np.asarray(v, np.float32).ravel())
    if mat: c.materials.append(mat.m)
    o = bpy.data.objects.new(name, c); (col or bpy.context.scene.collection).objects.link(o); return o
def tube(P, r, n=8, cap=True):      # 꺾은선 둘레의 관. P [m,3], r [m]
    P = np.asarray(P, float); m = len(P); r = np.broadcast_to(r, m); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; u = np.cross(T[0], [0, 1, 0] if abs(T[0][1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); V = []
    for i in range(m): u = u - T[i] * u.dot(T[i]); u /= np.linalg.norm(u) + 1e-9; w = np.cross(T[i], u); a = np.arange(n) / n * 2 * math.pi; V.append(P[i] + r[i] * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
    V = np.concatenate(V); F = grid_faces(n, m, True)
    if cap: V = np.r_[V, P[:1], P[-1:]]; q = np.arange(n); p = (q + 1) % n; c0, c1 = m * n, m * n + 1; F = np.r_[F, np.stack([q, p, np.full(n, c0), np.full(n, c0)], -1), np.stack([(m - 1) * n + p, (m - 1) * n + q, np.full(n, c1), np.full(n, c1)], -1)]
    return V, F
def join(L):      # [(V, F), ...]
    V = []; F = []; k = 0
    for v, f in L: V.append(np.asarray(v)); F.append(np.asarray(f) + k); k += len(v)
    return np.concatenate(V), np.concatenate(F)
def box(c, s, ry=0., jitter=0.):      # 가운데 아래 c, 크기 s(가로 높이 세로)
    x, y, z = np.array([[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], float).T; x = x * s[0] / 2; z = z * s[2] / 2; y = y * s[1]; k, q = math.cos(ry), math.sin(ry); V = np.stack([c[0] + x * k - z * q, c[1] + y, c[2] + x * q + z * k], -1) + (RNG.normal(0, jitter, (8, 3)) if jitter else 0); return V, np.array([[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]])
def lathe(P, n=28, wob=0.):      # P [(r, y)]
    a = np.arange(n) / n * 2 * math.pi; V = np.concatenate([np.stack([np.cos(a) * r * (1 + wob * np.sin(a * 3 + y * 7)), np.full(n, y), np.sin(a) * r * (1 + wob * np.cos(a * 2 + y * 5))], -1) for r, y in P]); return V, grid_faces(n, len(P), True)
def blob(c, r, sq=1., n=14, seed=0, amp=.18):      # 울퉁불퉁한 덩어리. 눈, 돌
    a = np.linspace(0, 2 * math.pi, n, endpoint=False); b = np.linspace(0, math.pi, n // 2 + 1); A, B = np.meshgrid(a, b); d = np.stack([np.cos(A) * np.sin(B), np.cos(B), np.sin(A) * np.sin(B)], -1); k = 1 + amp * noise(d[..., 0] * 2.1 + seed * 3.1 + d[..., 1], d[..., 2] * 2.1 + seed * 1.7, 1., seed % 50); V = d * k[..., None] * np.array([r, r * sq, r]) + c; return V.reshape(-1, 3), grid_faces(n, n // 2 + 1, True)
def sun(az_to, el, power, ang, color):      # az_to: 해가 있는 쪽 (게임 x, z), el 도
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.angle = math.radians(ang); l.color = color; o = bpy.data.objects.new('sun', l); e = math.radians(el); h = np.array(az_to, float); h /= np.linalg.norm(h); d = np.array([h[0] * math.cos(e), math.sin(e), h[1] * math.cos(e)]); v = Vector(G(d[None])[0]); o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def sky(stops, strength=1., glow=None):      # stops: [(위아래 -1~1, 색)], glow: (방향, 색, 세기, 폭)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background']; c = t.nodes.new('ShaderNodeTexCoord'); s = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(c.outputs['Generated'], s.inputs[0]); m = t.nodes.new('ShaderNodeMapRange'); m.inputs[1].default_value = -1; m.inputs[2].default_value = 1; t.links.new(s.outputs[2], m.inputs[0]); r = t.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for i, (p, q) in enumerate(stops): e[i].position = (p + 1) / 2; e[i].color = (*q, 1)
    t.links.new(m.outputs[0], r.inputs[0]); out = r.outputs[0]
    if glow:
        d, q, k, wd = glow; v = Vector(G(np.array(d, float)[None])[0]).normalized(); dt = t.nodes.new('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; dt.inputs[1].default_value = v; t.links.new(c.outputs['Generated'], dt.inputs[0]); p = t.nodes.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = wd; mx = t.nodes.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; mx.inputs[1].default_value = 0; t.links.new(dt.outputs['Value'], mx.inputs[0]); t.links.new(mx.outputs[0], p.inputs[0]); a = t.nodes.new('ShaderNodeMix'); a.data_type = 'RGBA'; a.blend_type = 'ADD'; a.inputs[7].default_value = (*[v * k for v in q], 1); t.links.new(p.outputs[0], a.inputs[0]); t.links.new(out, a.inputs[6]); out = a.outputs[2]
    t.links.new(out, bg.inputs[0]); bg.inputs[1].default_value = strength
def camera(p, yaw, pitch, fov, aspect):      # 게임의 카메라. yaw 0 이 +z, fov 는 세로 각
    c = bpy.data.cameras.new('cam'); c.sensor_fit = 'VERTICAL'; c.lens_unit = 'FOV'; c.angle = math.radians(fov); c.clip_end = 60000; o = bpy.data.objects.new('cam', c); f = np.array([math.sin(yaw) * math.cos(pitch), math.sin(pitch), math.cos(yaw) * math.cos(pitch)]); v = Vector(G(f[None])[0]); o.rotation_euler = v.to_track_quat('-Z', 'Y').to_euler(); o.location = G(np.array(p, float)[None])[0]; bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o; return o
def shoot(path, only=None, transparent=False):      # only: 카메라에 보일 물건들(나머지는 빛과 그늘만)
    S = bpy.context.scene; S.render.film_transparent = transparent
    if only is not None:
        L = set(only)
        for o in S.objects:
            if o.type not in ('LIGHT', 'CAMERA'): o.visible_camera = o in L or o.name in L
    S.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print('render', os.path.basename(path), round(time.time() - t), 's', flush=True)
def read(path):
    import OpenEXR; raise NotImplementedError
