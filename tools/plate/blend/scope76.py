"""2편 임무 9의 여는 그림에 쓰는, 산꼭대기 레이더실의 둥근 화면 둘레. 화면 안은 비워 두고(mole.js 가 그린다) 쇠테, 눈금, 손잡이, 표시등만 굽는다
   <bpy 가 든 python> scope76.py low|mid|final <나갈 곳>            scope.exr
   <bpy 가 든 python> scope76.py low|mid|final <나갈 곳> pack       p_scope76.webp (war/ 로 옮긴다)
   좌표는 미터. x 오른쪽, y 위, z 보는 쪽. 화면의 가운데가 원점이고 반지름 RC. 그림의 높이가 HM 미터라서, mole.js 에서 화면의 자리는 가운데, 반지름은 높이의 RC/HM"""
from kit import *
q = (sys.argv[1:] or ['low'])[0]; OUT = (sys.argv[2:] or ['/tmp/scope'])[0]; os.makedirs(OUT, exist_ok=True); SPP, HT = {'low': (20, 420), 'mid': (64, 760), 'final': (160, 1160)}[q]; RC, HM, WM = .150, .404, .970; WD = int(HT * WM / HM) // 2 * 2
if len(sys.argv) > 3 and sys.argv[3] == 'pack':
    from PIL import Image
    im = bpy.data.images.load(f'{OUT}/scope.exr'); W, H = im.size; A = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(A); A = A.reshape(H, W, 4)[::-1, :, :3]
    A = np.clip(A, 0, None) * 1.0; A = A / (1 + np.clip(A - .6, 0, None)); S = np.where(A < .0031308, A * 12.92, 1.055 * np.clip(A, 1e-6, None) ** (1 / 2.4) - .055); S = S + np.random.default_rng(9).normal(0, .0035, S.shape[:2] + (1,)); Image.fromarray((np.clip(S, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/p_scope76.webp', quality=86, method=6); print(W, H, os.path.getsize(f'{OUT}/p_scope76.webp')); sys.exit()
fresh(SPP, WD, HT, 100, 5); S = bpy.context.scene
Rz = lambda V: np.stack([V[..., 0], V[..., 2], V[..., 1]], -1)      # lathe 의 축(y)을 보는 쪽(z)으로
def ring(name, P, mat, n=180, at=(0, 0), sm_=True): V, F = lathe(P, n); V = Rz(np.asarray(V)) + np.array([at[0], at[1], 0.]); return mesh(name, V, F[:, ::-1], mat, sm_)
def glow(name, c, k): m = Mat(name, (0, 0, 0), .5, 0.); m.set('Emission Color', (*c, 1)); m.set('Emission Strength', k); return m
def text(s, x, y, size, mat, z=.0006, rot=0., align='CENTER'):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.align_x = align; c.align_y = 'CENTER'; c.extrude = .00012; c.space_character = 1.12; c.materials.append(mat.m); o = bpy.data.objects.new('t', c); o.location = (x, -z, y); o.rotation_euler = (math.pi / 2, -rot, 0); S.collection.objects.link(o); return o
# ---------- 재질 ----------
pan = Mat('panel', (.050, .060, .056), .62, .35); v = pan.pos((1, 1, 1)); a = pan.noise(1400, 3, .6, v); b = pan.noise(9, 5, .6, v); pan.color(pan.mixc(pan.ramp(b, [(.35, (0, 0, 0)), (.72, (1, 1, 1))]), (.040, .049, .046), (.066, .078, .072))); pan.bump(a, .00035, .55)
blk = Mat('black', (.013, .013, .014), .42, .45); v = blk.pos(); blk.bump(blk.noise(900, 3, .6, v), .00012, .35)
bake_ = Mat('bakelite', (.010, .010, .011), .24, .5); steel = Mat('steel', (.34, .34, .33), .34, .5); steel.set('Metallic', 1.); worn = Mat('worn', (.20, .20, .19), .46, .5); worn.set('Metallic', 1.); ink = Mat('paint', (.52, .52, .48), .7, .2); rub = Mat('rubber', (.016, .016, .016), .85, .2)
worn2 = Mat('tagm', (.30, .27, .16), .55, .4); glass = Mat('glass', (.0035, .0048, .0040), .09, .5); tick = glow('tick', (1., .47, .13), .62)
# ---------- 판 ----------
def plate(x0, x1, y0, y1, z, name):
    r = .004; n = 6; C = [(x0 + r, y0 + r, math.pi), (x1 - r, y0 + r, 1.5 * math.pi), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, .5 * math.pi)]; P = np.array([(cx + r * math.cos(a + k / n * math.pi / 2), cy + r * math.sin(a + k / n * math.pi / 2)) for cx, cy, a in C for k in range(n + 1)]); m = len(P); L = [(P, z - .02), (P, z - .0012), (np.array([((x - (x0 + x1) / 2) * (1 - .0014 / (x1 - x0) * 2) + (x0 + x1) / 2, (y - (y0 + y1) / 2) * (1 - .0014 / (y1 - y0) * 2) + (y0 + y1) / 2) for x, y in P]), z)]
    V = np.concatenate([np.c_[p, np.full(m, h)] for p, h in L]); F = grid_faces(m, 3, True); c = len(V); V = np.r_[V, [[(x0 + x1) / 2, (y0 + y1) / 2, z]]]; i = np.arange(m) + 2 * m; F = np.r_[F, np.stack([i, np.r_[i[1:], i[0]], np.full(m, c), np.full(m, c)], -1)]; return mesh(name, V, F[:, ::-1], pan, False)
plate(-.2085, .2085, -.30, .30, 0, 'mid'); plate(-.60, -.2115, -.30, .30, .0, 'left'); plate(.2115, .60, -.30, .30, .0, 'right'); back = mesh('back', np.array([[-.9, -.5, -.02], [.9, -.5, -.02], [.9, .5, -.02], [-.9, .5, -.02]]), np.array([[0, 1, 2, 3]]), rub, False)
# ---------- 쇠테와 화면 ----------
ring('bezel', [(.198, 0), (.198, .010), (.1955, .0135), (.1905, .0150), (.1862, .0146), (.1845, .0120), (.1842, .0104)], blk)
ring('scale', [(.1842, .0104), (.1560, .0060), (.1552, .0050), (.1545, .0010)], blk); ring('lip', [(.1545, .0010), (.1530, .0032), (.1510, .0036), (.1500, .0022), (.1495, -.004)], rub)
R0 = .46; P = [(r, -.0085 + (math.sqrt(R0 * R0 - r * r) - math.sqrt(R0 * R0 - .152 ** 2))) for r in np.linspace(.152, .0002, 40)]; ring('crt', P, glass)
for i in range(72):
    a = i * math.pi / 36; big = i % 6 == 0; mid_ = i % 2 == 0; r0, r1 = .1585, .1585 + (.0085 if big else .0060 if mid_ else .0040); w = .0011 if big else .0007; n = np.array([math.sin(a), math.cos(a)]); t = np.array([n[1], -n[0]]); h = lambda r: .0060 + (r - .1560) * .156 + .00025
    V = np.array([[*(n * r + t * s * w / 2), h(r)] for r, s in ((r0, -1), (r1, -1), (r1, 1), (r0, 1))]); mesh('k', V, np.array([[0, 3, 2, 1]]), tick, False)
    if big: text(f'{i * 5}', n[0] * .1757, n[1] * .1757, .0082, tick, .0094 + .0004, a if abs(math.sin(a)) < .01 else 0.)
def screw(x, y, z=0., r=.0046, ang=None):
    ring('screw', [(r, z), (r, z + .0011), (r * .86, z + .0019), (r * .30, z + .0021), (.00001, z + .0021)], worn, 24, (x, y)); a = RNG.uniform(0, math.pi) if ang is None else ang; c, s = math.cos(a), math.sin(a); V, F = box((0, 0, 0), (r * 1.7, .0004, r * .24)); V = Rz(V); V = np.stack([x + V[:, 0] * c - V[:, 1] * s, y + V[:, 0] * s + V[:, 1] * c, z + .0020 + V[:, 2]], -1); mesh('slot', V, F, rub, False)
for k in range(8): a = math.radians(22.5 + 45 * k); screw(.1905 * math.cos(a), .1905 * math.sin(a), .0146, .0030)
for sx in (-1, 1):
    for y in (-.184, -.062, .062, .184): screw(sx * .2215, y); screw(sx * .4550, y)
# ---------- 손잡이 ----------
def knob(x, y, r, a, s, L=0):
    n = 96; an = np.arange(n) / n * 2 * math.pi; tooth = 1 + .028 * np.sign(np.sin(an * 16)); prof = [(1.22, .0005, 0), (1.22, .0022, 0), (1.06, .0030, 0), (1., .0036, 1), (.97, .0165, 1), (.90, .0185, .4), (.80, .0190, 0), (.10, .0186, 0), (.0001, .0186, 0)]; V = np.concatenate([np.stack([x + np.cos(an) * r * p * (1 + (tooth - 1) * g), y + np.sin(an) * r * p * (1 + (tooth - 1) * g), np.full(n, h)], -1) for p, h, g in prof]); mesh('knob', V, grid_faces(n, len(prof), True)[:, ::-1], bake_, True)
    c, s_ = math.cos(a), math.sin(a); V, F = box((0, 0, 0), (r * .62, .0004, r * .10)); V = Rz(V); u = V[:, 0] + r * .56; V = np.stack([x + u * c - V[:, 1] * s_, y + u * s_ + V[:, 1] * c, .0190 + V[:, 2]], -1); mesh('mark', V, F, ink, False)
    for k in range(11): b = math.radians(225 - 27 * k); n_ = np.array([math.cos(b), math.sin(b)]); t = np.array([-n_[1], n_[0]]); V = np.array([[*(np.array([x, y]) + n_ * q_ + t * s2 * .0005), .0004] for q_, s2 in ((r * 1.34, -1), (r * 1.50, -1), (r * 1.50, 1), (r * 1.34, 1))]); mesh('d', V, np.array([[0, 1, 2, 3]]), ink, False)
    text(s, x, y - r * 1.92, .0068, ink)
for x, y, r, a, s in [(-.262, .098, .0190, 2.2, 'GAIN'), (-.262, .012, .0190, 1.1, 'RANGE'), (-.262, -.078, .0190, 2.9, 'STC'), (-.340, .098, .0145, .6, 'FOCUS'), (-.340, .012, .0145, 1.9, 'VIDEO'), (.262, .098, .0190, .4, 'SWEEP'), (.262, .012, .0190, 1.7, 'HEIGHT'), (.340, .012, .0145, 2.5, 'DIAL'), (.340, -.078, .0145, 1.3, 'MTI')]: knob(x, y, r, a, s)
# ---------- 여닫개와 표시등 ----------
def toggle(x, y, up, s):
    ring('nut', [(.0066, .0002), (.0066, .0030), (.0046, .0036), (.0046, .0062), (.0030, .0066)], steel, 6, (x, y), False); d = 1 if up else -1; V, F = tube(np.array([[x, y, .004], [x, y + d * .0060, .0125], [x, y + d * .0108, .0195]]), [.0014, .0019, .0026], 14); mesh('bat', V, F, steel); text(s, x, y - .0165, .0056, ink)
def lamp(x, y, c, k, s): ring('lb', [(.0068, .0002), (.0068, .0032), (.0052, .0040), (.0048, .0030)], steel, 32, (x, y)); ring('ll', [(.0048, .0030), (.0044, .0052), (.0028, .0068), (.0001, .0074)], glow('l' + s, c, k), 28, (x, y)); text(s, x, y - .0150, .0056, ink)
for x, y, u, s in [(.246, -.078, 1, 'IFF'), (.278, -.078, 0, 'ECCM'), (-.340, -.070, 1, 'POWER')]: toggle(x, y, u, s)
for x, y, c, k, s in [(.326, .110, (1., .035, .012), .95, 'XMIT'), (.356, .110, (.04, .62, .12), .8, 'READY'), (-.318, -.120, (1., .30, .03), .8, 'HV')]: lamp(x, y, c, k, s)
text('AN/FPS-20', .310, .164, .0092, ink); text('PLAN POSITION', -.310, .164, .0080, ink)
for sx, s_ in ((-1, 'CAUTION  HIGH VOLTAGE'), (1, 'OPERATOR  2')): V, F = box((sx * .345, -.158, .0003), (.112, .014, .0006)); mesh('tag', V, F, worn2, False); text(s_, sx * .345, -.151, .0058, blk, .0008)
# ---------- 빛. 어두운 방의 푸른 등 하나, 화면이 비추는 누런 풀빛 ----------
def area(p, at, size, power, c, cam=False):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'DISK'; l.size = size; l.energy = power; l.color = c; o = bpy.data.objects.new('a', l); o.location = G(np.array(p, float)[None])[0]; d = Vector(G((np.array(at, float) - np.array(p, float))[None])[0]); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o); o.visible_camera = cam; return o
area((-.66, .80, .60), (-.08, .0, 0), .26, 10.5, (.60, .77, 1.)); area((.74, -.34, .50), (.20, 0, 0), .22, 1.5, (1., .52, .26)); g_ = area((0, 0, .030), (0, 0, 1), .29, .05, (.72, 1., .34)); g_.visible_glossy = False
sky([(-1, (.0016, .0020, .0030)), (1, (.0036, .0050, .0080))], 1.)
D_ = 1.55; camera((0, 0, D_), math.pi, 0, 2 * math.degrees(math.atan(HM / 2 / D_)), WM / HM); S.camera.data.clip_start = .05
shoot(f'{OUT}/scope.exr')
