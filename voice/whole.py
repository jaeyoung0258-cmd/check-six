"""고른 줄마다 첫 글자와 끝 글자가 잘리지 않고 들어 있는지, 녹음 전체를 받아쓴 글자의 시각과 견준다.  whole.py 고르기.json [고르기.json …]
   같은 녹음에서 나온 줄을 대본 순서대로 늘어놓고, 받아쓴 글자와 맞추어 본다"""
import sys, json, os, re, numpy as np
sys.path.insert(0, '/home/user/wt/k50/tools/voice')
from words import rec, hear
from cut import load
han = lambda s: re.sub(r'[^가-힣0-9]', '', re.sub(r'\[[^\]]*\]|<[^>]*>', '', s))
def jam(c):
    k = ord(c) - 0xAC00; return (k // 588, k // 28 % 21, k % 28) if 0 <= k < 11172 else (c, c, c)
def cost(a, b): return sum(x != y for x, y in zip(jam(a), jam(b))) / 3 * 1.2
def align(A, B):      # A 대본, B 받아쓴 것 → A 의 글자마다 B 의 번호(없으면 None)
    n, m = len(A), len(B); D = np.zeros((n + 1, m + 1)); D[:, 0] = np.arange(n + 1); D[0] = np.arange(m + 1)
    for i in range(1, n + 1):
        for j in range(1, m + 1): D[i, j] = min(D[i - 1, j] + 1, D[i, j - 1] + 1, D[i - 1, j - 1] + cost(A[i - 1], B[j - 1]))
    out = [None] * n; i, j = n, m
    while i and j:
        if abs(D[i, j] - D[i - 1, j - 1] - cost(A[i - 1], B[j - 1])) < 1e-9: out[i - 1] = j - 1; i -= 1; j -= 1
        elif abs(D[i, j] - D[i - 1, j] - 1) < 1e-9: i -= 1
        else: j -= 1
    return out
r = rec(); seen = {}; bad = []
def heard(f):
    if f in seen: return seen[f]
    J = json.load(open(f[:-4] + '.json', encoding='utf8')); x = load(f, 16000); q = hear(r, x); B = []
    T = list(q.timestamps) + [len(x) / 16000]
    for k, (t, s) in enumerate(zip(q.tokens, q.timestamps)):
        h = han(t); d = (T[k + 1] - s) / max(1, len(h))
        for n, c in enumerate(h): B.append((c, s + min(d, .2) * n))
    A = [(c, l[0], n) for l in J['lines'] for n, c in enumerate(han(l[2]))]; M = align([a[0] for a in A], [b[0] for b in B]); W = {}
    for (c, i, n), m in zip(A, M): W.setdefault(i, []).append((c, B[m][0] if m is not None else '-', round(B[m][1], 2) if m is not None else None))
    seen[f] = W; return W
for p in sys.argv[1:]:
    P = json.load(open(p))
    for i, q in P.items():
        W = heard(q['from']).get(i) or []; a, b = q['parts'][0][0], q['parts'][-1][1]; ro = q.get('room', [1, 1]); end = b + min(.20, max(.004, ro[1] - .012))
        last = next((w for w in W[::-1] if w[2] is not None), None); first = next((w for w in W if w[2] is not None), None); k = len(W) - 1 - W.index(last) if last else 9
        late = last and last[2] + .10 > end; early = first and first[2] + .06 < a; near = min(ro) < .06
        if late or early or near or k > 1: bad.append(i); print(os.path.basename(p), i, 'room', ro, f'자른 곳 {a:.2f}~{end:.2f}', '첫', first, '끝', last, '못 들은 끝 글자', k, '끝이 잘림' if late else '', '앞이 잘림' if early else '', ''.join(w[0] for w in W))
print('의심', len(bad), bad)
