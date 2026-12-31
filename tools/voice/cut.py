"""받은 소리(voice/out/*.flac)를 말 사이의 빈틈에서 나눈다. 줄 수가 plan 과 맞아야 쓴다
  python3 cut.py 작업장폴더 출력폴더   → 줄마다 wav 하나와, 어떻게 나뉘었는지 cut.json"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
W, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True); P = json.load(open(f'{W}/voice/plan.json')); R = {}
fj = f'{OUT}/cut.json'; OLD = json.load(open(fj)) if os.path.exists(fj) else {}
def runs(x, r, th, gap):
    n = int(r * .01); e = np.sqrt(np.convolve(x[:len(x) // n * n].reshape(-1, n).std(1) ** 2, np.ones(3) / 3, 'same')); on = e > th; L = []; i = 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and (on[j] or on[j:j + int(gap * 100)].any()): j += 1
            L.append([i * n, j * n]); i = j
        else: i += 1
    return [q for q in L if q[1] - q[0] > r * .12]
for j in P['jobs']:
    f = f"{W}/voice/out/{j['name']}.flac"
    if not os.path.exists(f): continue
    x, r = sf.read(f); x = x if x.ndim == 1 else x.mean(1); ids = j['ids']; best = None; top = np.sqrt(np.mean(x[np.abs(x) > .01] ** 2) + 1e-9); T = np.array([len(l['text'].replace(' ', '')) for l in j['lines']], float)
    for gap in (.95, .8, .7, .6, .5, .42, .36, .30, 1.1, 1.3):
        L = runs(x, r, top * .06, gap)
        if len(L) == len(ids):
            d = np.array([(b - a) / r for a, b in L]); c = np.corrcoef(d, T)[0, 1] if len(d) > 2 else 1; best = max(best or (-9,), (c, gap, L)) if best is None or c > best[0] else best
    if best is None:
        # 줄 수가 안 맞으면, 글자 수에 맞춰 가장 그럴듯한 빈틈을 고른다
        L = runs(x, r, top * .06, .22); n, m = len(L), len(ids)
        if n < m: print('?', j['name'], n, m); continue
        tot = sum(b - a for a, b in L) / r / T.sum(); D = np.full((m + 1, n + 1), 1e9); D[0, 0] = 0; B = {}
        for i in range(1, m + 1):
            for b in range(i, n + 1):
                for a in range(i - 1, b):
                    d = (L[b - 1][1] - L[a][0]) / r; g = (L[b][0] - L[b - 1][1]) / r if b < n else 1.2; inner = max([(L[k + 1][0] - L[k][1]) / r for k in range(a, b - 1)] or [0]); c = D[i - 1, a] + (d / (T[i - 1] * tot) - 1) ** 2 * 2 + max(0, .8 - g) * 1.5 + max(0, inner - .6) * 1.5
                    if c < D[i, b]: D[i, b] = c; B[i, b] = a
        q = []; b = n
        for i in range(m, 0, -1): a = B[i, b]; q.append([L[a][0], L[b - 1][1]]); b = a
        best = (-float(D[m, n]), 0, q[::-1])
    for k, (a, b) in zip(ids, best[2]):
        a = max(0, a - int(r * .05)); b = min(len(x), b + int(r * .10)); y = x[a:b].copy(); n = int(r * .012); y[:n] *= np.linspace(0, 1, n); y[-n * 3:] *= np.linspace(1, 0, n * 3); sf.write(f'{OUT}/{k}.wav', y, r); R[k] = [j['name'], round(a / r, 3), round(b / r, 3), round((b - a) / r, 2)]
    print(j['name'], r, len(ids), 'gap', best[1], 'fit %.2f' % best[0], [R[k][3] for k in ids])
OLD.update(R); json.dump(OLD, open(fj, 'w')); print(len(R), '줄,', round(sum(v[3] for v in R.values()), 1), '초')
