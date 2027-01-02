"""산비탈에 떠 있는 물 조각을 지운다. python3 puddle.py [그림 이름 …]   예: puddle.py dae_jul east_jun
 위성 사진에서 가른 물(war/<계절>_m.webp 의 초록. 물가까지의 거리)에는, 강가나 논에서 잘못 갈린 한두 점이 비탈에도 남아 있다.
 낮게 날거나 당겨 보면 산비탈에 물이 기울어 붙은 것처럼 보인다. 작고 기운 조각만 뭍으로 바꾸고, 강과 저수지와 바다는 그대로 둔다.
 --dry 를 붙이면 세기만 한다"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../war/'); LAND = {'dae': 'dae', 'east': 'east', 'sun': 'sun'}
CELL, UNIT, REACH = 20., .05, 500.      # 한 점의 크기(m), 높이 그림의 한 칸(m), 거리 그림의 폭(m)
MAX, SLOPE, DRY, NEAR = 8, .10, -48., -28.          # 이보다 작은 조각(점), 이보다 가파른 곳, 지운 곳과 그 둘레에 적을 거리(m). 압축에 번져도 물로 돌아오지 않을 만큼 깊게
def clean(name, dry):
    H = np.array(Image.open(W + LAND[name.split('_')[0]] + '_h.png')).astype(np.float32) * UNIT; M = np.array(Image.open(W + name + '_m.webp').convert('RGB')); sd = (M[..., 1] / 255. - .5) * REACH
    gz, gx = np.gradient(H, CELL); sl = np.hypot(gx, gz); L, n = nd.label(sd > 0, np.ones((3, 3))); k = np.arange(1, n + 1); area = nd.sum(sd > 0, L, k); steep = nd.mean(sl, L, k)
    bad = k[(area <= MAX) & (steep > SLOPE)]; at = np.isin(L, bad); print(name, '물 조각', n, '지울 것', len(bad), '점', int(at.sum()), '남는 물', int((sd > 0).sum() - at.sum()))
    if dry: return
    real = (sd > 0) & ~at; by = nd.binary_dilation(at, np.ones((3, 3))) & ~nd.binary_dilation(real, np.ones((3, 3))) & ~at; g = M[..., 1].astype(np.float32); g[at] = np.minimum(g[at], (DRY / REACH + .5) * 255); g[by] = np.minimum(g[by], (NEAR / REACH + .5) * 255); M[..., 1] = np.round(g); p = W + name + '_m.webp'; old = os.path.getsize(p)
    for q in range(95, 79, -1):
        Image.fromarray(M).save(p, 'WEBP', quality=q, method=6)
        if os.path.getsize(p) <= old * 1.04: break
    B = (np.array(Image.open(p).convert('RGB'))[..., 1] / 255. - .5) * REACH; print('  ', old, '→', os.path.getsize(p), 'q', q, '다시 생긴 점', int((B[at] > 0).sum()), '달라진 물가', round(float(np.abs(B - (M[..., 1] / 255. - .5) * REACH)[np.abs(sd) < 30].mean()), 2), 'm')
A = [a for a in sys.argv[1:] if a[:2] != '--']
for a in A or ['dae_apr', 'dae_jul', 'east_jun', 'east_aug', 'east_oct', 'east_win', 'sun_win']: clean(a, '--dry' in sys.argv)
