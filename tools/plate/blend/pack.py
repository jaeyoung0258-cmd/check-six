"""구운 판(.npz)을 게임이 읽는 그림 두 장으로. python3 pack.py 판.npz 이름 [M]
   war/pl_<이름>_c.webp 밝기(M 이 흰색, 감마 2.2)   war/pl_<이름>_d.webp R 가까운 거리(10~160m, 로그)  G 먼 거리(10~4000m, 로그)  B 비치는 정도
   어머니: python3 pack.py mom 하늘이름 이름   war/mom_<이름>_s.webp 하늘빛 + 비치는 정도, _l.webp 햇빛 + 그림자 모양"""
import numpy as np, sys, json, os
from PIL import Image
from scipy.ndimage import distance_transform_edt
OUT = os.environ.get('WAR', '/home/claude/check-six/war/'); W = '/home/claude/work/out/'
enc = lambda x, M: np.clip(np.clip(x / M, 0, 1) ** (1 / 2.2) * 255 + .5, 0, 255).astype(np.uint8)
def spread(c, a, k=.02):      # 비치는 곳의 빛깔을 바깥으로 번지게 해서 가장자리에 어두운 테가 안 생기게
    s = c / np.maximum(a, 1e-3)[..., None]; i = distance_transform_edt(a < .5, return_distances=False, return_indices=True); return np.where((a > .5)[..., None], s, s[tuple(i)])
def plate(src, name, M=1.7, q=88):
    d = np.load(src); c = d['c'].astype(np.float32); a = np.clip(c[..., 3], 0, 1); rgb = spread(np.maximum(c[..., :3], 0), a); Image.fromarray(enc(rgb, M)).save(f'{OUT}pl_{name}_c.webp', quality=q, method=6)
    z = d['z']; za = d['za'].astype(np.float32); z = np.where(za > .5, z, 1e9); near = np.clip(np.log(np.maximum(z, 10) / 10) / np.log(16), 0, 1); far = np.clip(np.log(np.maximum(z, 10) / 10) / np.log(400), 0, 1); D = np.stack([np.round(near * 255), np.round(far * 255), np.round(a * 255)], -1).astype(np.uint8); D[a < .004] = [255, 255, 0]; Image.fromarray(D).save(f'{OUT}pl_{name}_d.webp', lossless=True, quality=100, method=6)
    print(name, rgb.shape, '밝기', [round(float(v), 3) for v in np.percentile(rgb, [50, 99, 99.9])], [os.path.getsize(f'{OUT}pl_{name}_{k}.webp') // 1024 for k in 'cd'], 'KB', d['cam'].round(4).tolist())
def mom(sk, name, M=1.7, cols=16):
    d = np.load(f'{W}mom_{sk}.npz'); K = d['keys']; n = len(K); h, w = d['a'].shape[1:]; rows = -(-n // cols); A = np.zeros((rows * h, cols * w, 4), np.uint8); B = np.zeros_like(A)
    for i in range(n):
        a = np.clip(d['a'][i].astype(np.float32), 0, 1); y, x = (i // cols) * h, (i % cols) * w; c = (slice(y, y + h), slice(x, x + w)); A[c][..., :3] = enc(spread(np.maximum(d['sky'][i].astype(np.float32), 0), a), M * .35); B[c][..., :3] = enc(spread(np.maximum(d['sun'][i].astype(np.float32), 0), a), M); A[c][..., 3] = np.round(a * 255); B[c][..., 3] = np.round(np.clip(d['sh'][i].astype(np.float32), 0, 1) * 255)
    for k, X in (('s', A), ('l', B)): Image.fromarray(X[..., :3]).save(f'{OUT}mom_{name}_{k}.webp', quality=92, method=6)
    Image.fromarray(np.stack([A[..., 3], B[..., 3], np.zeros_like(A[..., 3])], -1)).save(f'{OUT}mom_{name}_m.webp', lossless=True, method=6); print(name, n, (cols, rows), (w, h), [os.path.getsize(f'{OUT}mom_{name}_{k}.webp') // 1024 for k in 'slm'], 'KB', d['meta'].tolist())
def yard(q=88):      # 가을 마당 두 장. python3 pack.py yard55   가까운 거리는 2~160m, 먼 거리는 2~4000m. 감나무는 G 에 흔들리는 몫을 넣는다
    from scipy.ndimage import gaussian_filter, zoom
    for k, name, M in (('base', 'yard55', 1.3), ('tree', 'gam55', 1.8)):
        d = np.load(f'{W}yard55_{k}.npz'); c = d['c'].astype(np.float32); a = np.clip(c[..., 3], 0, 1); rgb = spread(np.maximum(c[..., :3], 0), a); z = np.where(d['za'].astype(np.float32) > .5, d['z'], 1e9)
        i = distance_transform_edt(z > 1e8, return_distances=False, return_indices=True); z = z[tuple(i)]      # 비치는 가장자리의 거리는 가까운 데서 빌린다
        if k == 'tree':
            L = np.load(W + 'limb.npy'); L = zoom(L, (a.shape[0] / L.shape[0], a.shape[1] / L.shape[1]), order=1); e = distance_transform_edt(L < .45); G = gaussian_filter(np.clip(e / 230, 0, 1) ** .8, 26)
        else: G = np.clip(np.log(np.maximum(z, 2) / 2) / np.log(2000), 0, 1)
        near = np.clip(np.log(np.maximum(z, 2) / 2) / np.log(80), 0, 1); D = np.stack([np.round(near * 255), np.round(G * 255), np.round(a * 255)], -1).astype(np.uint8); D[a < .004, 2] = 0
        if k == 'base': D[a < .004] = [255, 255, 0]
        else: D[distance_transform_edt(a < .004) > 40] = [255, 0, 0]
        far_ = distance_transform_edt(a < .004) > 24; rgb[far_] = rgb[~far_].mean(0); Image.fromarray(enc(rgb, M)).save(f'{OUT}pl_{name}_c.webp', quality=q, method=6); Image.fromarray(D).save(f'{OUT}pl_{name}_d.webp', lossless=True, quality=100, method=6); print(name, 'M', M, '밝기', [round(float(v), 3) for v in np.percentile(rgb[a > .5], [50, 99, 99.9])], [os.path.getsize(f'{OUT}pl_{name}_{x}.webp') // 1024 for x in 'cd'], 'KB', d['cam'].round(4).tolist())
def strip(q=90):      # 1944년의 활주로. python3 pack.py strip44   _l 햇빛 _c 하늘빛 _d R 가까운 거리(2~160m) G 먼 거리(2~4000m) B 비치는 정도   pl_fore44 는 카메라 바로 앞의 풀: _c 빛깔 _d R 흔들리는 몫 B 비치는 정도
    import base64; from scipy.ndimage import gaussian_filter
    c = np.load(f'{W}strip44_sky_c.npy').astype(np.float32); l = np.load(f'{W}strip44_sun_c.npy').astype(np.float32); d = np.load(f'{W}strip44_z.npz'); a = np.clip(np.minimum(c[..., 3], l[..., 3]), 0, 1); z = np.where(d['za'].astype(np.float32) > .5, d['z'], 1e9); i = distance_transform_edt(z > 1e8, return_distances=False, return_indices=True); z = z[tuple(i)]
    out_ = distance_transform_edt(a < .004) > 24; m = []
    for k, X, M in (('c', c, .07), ('l', l, .5)): rgb = spread(np.maximum(X[..., :3], 0), a); rgb[out_] = rgb[~out_].mean(0); m.append([round(float(v), 3) for v in np.percentile(rgb[a > .5], [50, 99, 99.9])]); Image.fromarray(enc(rgb, M)).save(f'{OUT}pl_strip44_{k}.webp', quality=q, method=6)
    near = np.clip(np.log(np.maximum(z, 2) / 2) / np.log(80), 0, 1); far_ = np.clip(np.log(np.maximum(z, 2) / 2) / np.log(2000), 0, 1); D = np.stack([np.round(near * 255), np.round(far_ * 255), np.round(a * 255)], -1).astype(np.uint8); D[a < .004] = [255, 255, 0]; Image.fromarray(D).save(f'{OUT}pl_strip44_d.webp', lossless=True, quality=100, method=6)
    f = np.load(f'{W}strip44_fore_c.npy').astype(np.float32); a = np.clip(f[..., 3], 0, 1); rgb = spread(np.maximum(f[..., :3], 0), a); h, w = a.shape; m.append([round(float(v), 3) for v in np.percentile(rgb[a > .5], [50, 99, 99.9])]); o = distance_transform_edt(a < .004) > 30; rgb[o] = rgb[~o].mean(0); Image.fromarray(enc(rgb, .8)).save(f'{OUT}pl_fore44_c.webp', quality=q, method=6)
    S_ = np.clip((np.linspace(0, 1, h)[:, None] * -1 + 1.02) / .55, 0, 1) ** 1.3 * np.ones((1, w)); Image.fromarray(np.stack([np.round(S_ * 255), np.zeros((h, w)), np.round(a * 255)], -1).astype(np.uint8)).save(f'{OUT}pl_fore44_d.webp', quality=92, method=6)
    H = np.load(f'{W}strip44_h.npy'); print('땅', H.shape, round(float(H.min()), 3), round(float(H.max()), 3)); print(base64.b64encode(np.round(H * 1000).astype('<i2').tobytes()).decode()); print('밝기', m, [(n, os.path.getsize(f'{OUT}pl_{n}.webp') // 1024) for n in ('strip44_c', 'strip44_l', 'strip44_d', 'fore44_c', 'fore44_d')])
if __name__ == '__main__' and sys.argv[1] == 'strip44': strip(); sys.exit()
if __name__ == '__main__' and sys.argv[1] == 'yard55': yard(); sys.exit()
if __name__ == '__main__': (mom(*sys.argv[2:4]) if sys.argv[1] == 'mom' else plate(sys.argv[1], sys.argv[2], *map(float, sys.argv[3:4])))
