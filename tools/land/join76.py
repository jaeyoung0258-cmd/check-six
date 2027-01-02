"""2편 임무 6에서 들어오는 길(ridge.js 의 ENTRY)이 땅에서 얼마나 떠 있는지, 몇 g 로 도는지 본다. ENTRY 를 고쳤으면 돌린다
   쓰는 법  join76.py      .3초마다 한 줄. 틈이 20m 보다 작거나 8g 를 넘으면 끝에 적는다"""
import os, re, math, numpy as np, cv2
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); HI, LO = (cv2.imread(f'{ROOT}/war/gang_{k}.png', cv2.IMREAD_UNCHANGED).astype(np.float32) * .05 for k in 'hf')
def ground(x, z):      # 가까운 그림은 20m, 그 밖은 120m 마다 한 점
    for M, c in ((HI, 20.), (LO, 120.)):
        n = M.shape[0]; u, v = x / c + n / 2 - .5, z / c + n / 2 - .5; i, j = int(u), int(v)
        if 0 <= i < n - 1 and 0 <= j < n - 1: a, b = u - i, v - j; return float((M[j, i] * (1 - a) + M[j, i + 1] * a) * (1 - b) + (M[j + 1, i] * (1 - a) + M[j + 1, i + 1] * a) * b)
src = open(ROOT + '/ridge.js', encoding='utf8').read(); q = re.search(r'ENTRY = \[([^\]]*)\], STEP_ = ([.\d]+)', src); E = np.array([float(v) for v in q[1].split(',')]).reshape(-1, 3); dt = float(q[2])
def at(t):
    u = min(max(t / dt, 0), len(E) - 3.001); i = int(u); k = u - i; return sum(w * E[i + m] for m, w in enumerate([(1 - k) ** 3 / 6, (3 * k ** 3 - 6 * k * k + 4) / 6, (-3 * k ** 3 + 3 * k * k + 3 * k + 1) / 6, k ** 3 / 6]))
T, e, bad = (len(E) - 3) * dt, .02, []
for t in np.arange(0, T + 1e-6, .3):
    t = min(max(t, e), T - 2 * e); a, b, c = at(t - e), at(t), at(t + e); v = (c - a) / (2 * e); V = np.linalg.norm(v); f = v / V; n = (c - 2 * b + a) / e / e + [0, 9.81, 0]; n -= f * n.dot(f); g = np.linalg.norm(n) / 9.81; gap = b[1] - ground(b[0], b[2])
    print(f'{t:4.1f}초  ({b[0]:6.0f}, {b[1]:4.0f}, {b[2]:6.0f})  틈 {gap:4.0f}m  {V:3.0f}m/s  방위 {math.degrees(math.atan2(f[0], -f[2])) % 360:5.1f}  {g:3.1f}g'); (gap < 20 or g > 8) and bad.append(round(float(t), 1))
print('걸리는 데', bad or '없음')
