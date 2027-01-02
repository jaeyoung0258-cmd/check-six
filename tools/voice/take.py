"""일레븐랩스가 한 번에 연기한 녹음을 줄마다 나누어, dress.py 가 읽는 고르기.json 으로 적는다
  python3 take.py 녹음폴더 나올.json 녹음이름 [녹음이름 …] [번호=녹음이름 …] [번호:fast=1.06 …]
  녹음폴더에는 <녹음이름>.mp3 와 <녹음이름>.json(lines, seg)이 있다. 같은 줄이 여러 녹음에 있으면 나중에 적은 것이 이기고, 번호=녹음이름 은 그 줄만 바꾼다
  줄과 줄 사이의 가장 조용한 데에서 나눈다. 받은 자리(seg)는 0.3초쯤 어긋나서, 그대로 자르면 앞줄의 끝말이 섞인다"""
import json, os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut import load
R = 24000; MS = .005
# 줄마다의 손질(post.seat, post.line 에 줄 값). 승호리에서 덕수의 기체가 타는 동안은 무전 뒤로 불과 죽어 가는 엔진이 들리고, 마지막 말은 잡음에 끊긴다
SET = {'r442': {'lv': -.5, 'plane': 'fire', 'under': -16, 'pre': .3, 'post': .18, 'sh': .12}, 'r444': {'lv': -.5, 'plane': 'fire', 'under': -16, 'pre': .3, 'post': .18, 'sh': .12},
       'r446': {'lv': -1.5, 'plane': 'fire', 'under': -17, 'dirt': -13, 'pre': 1.35, 'post': 1.25, 'sh': .08, 'key': [1, 0], 'most': .5}, 'r447': {'lv': -.5, 'plane': 'fire', 'under': -18, 'dirt': -13, 'pre': .25, 'post': .15, 'snap': .8, 'sh': .08, 'key': [0, 1.5], 'most': .5},
       'r433': {'lv': 1.5, 'dirt': -11, 'pre': .1}, 'r458': {'lv': 2, 'dirt': -11, 'pre': .06, 'post': .08}, 'r438': {'lv': .8, 'pre': .1}, 'r440': {'lv': 1.2, 'pre': .1}, 'r431': {'lv': 0, 'pre': .1}, 'r436': {'pre': .1},
       'r434': {'lv': 1}, 'r435': {'lv': 1.3}, 'r437': {'lv': 1}, 'r439': {'lv': 1.8}, 'r441': {'lv': 2.4}, 'r443': {'lv': 1.4, 'sh': .08, 'roar': -29}, 'r445': {'lv': 2, 'sh': .08, 'roar': -29},
       'r448': {'lv': -2.5, 'sh': .08, 'roar': -29}, 'r449': {'lv': -2.5, 'sh': .08, 'roar': -29}, 'r450': {'lv': 1.8, 'sh': .08, 'roar': -29}, 'r451': {'lv': -1, 'sh': .06, 'roar': -29, 'most': 1.2, 'post': 1.78}, 'r457': {'lv': -2, 'sh': .06, 'roar': -29, 'post': .3}, 'r456': {'lv': -1.5, 'sh': .04, 'pre': .12, 'post': .3}}
def seams(x, seg):      # → 줄마다 [시작, 끝]
    n = int(R * MS); e = 20 * np.log10(np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-14)); q = [0.0]
    for (_, _, b), (_, a2, b2) in zip(seg[:-1], seg[1:]):
        lo, hi = max(int((q[-1] + .12) / MS), int((b - .30) / MS)), min(int((b + .20) / MS), len(e) - 8); w = np.convolve(e[lo:hi], np.ones(5) / 5, 'same'); quiet = np.where(w < w[3:-3].min() + 6)[0]; q.append((lo + float(np.median(quiet))) * MS)
    return list(zip(q, q[1:] + [len(x) / R]))
def blocks(x, a, b, gap=.14):      # 소리가 난 덩어리들
    y = x[int(a * R):int(b * R)]; n = int(R * .01); e = np.sqrt((y[:len(y) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-14); i = np.where(e > max(e.max() * .010, 10 ** (-58 / 20)))[0]
    if not len(i): return [[a, b]]
    return [[round(a + g[0] * .01, 3), round(a + (g[-1] + 1) * .01, 3)] for g in np.split(i, np.where(np.diff(i) * .01 > gap)[0] + 1) if len(g) >= 3] or [[a, b]]
def cut(folder, name):
    J = json.load(open(os.path.join(folder, name + '.json'), encoding='utf8')); x = load(os.path.join(folder, name + '.mp3'), R).astype('f8'); S = {}
    for (i, _, _), (a, b) in zip(J['seg'], seams(x, J['seg'])): S[J['lines'][i][0]] = {'from': os.path.abspath(os.path.join(folder, name + '.mp3')), 'parts': blocks(x, a, b), 'raw': 1, **SET.get(J['lines'][i][0], {})}
    L = list(S.values())      # 앞뒤 줄과 얼마나 떨어져 있는지. 바짝 붙은 줄에서 옆 사람의 첫소리가 딸려 오지 않게 dress.py 가 그만큼만 남긴다
    for k, q in enumerate(L): q['room'] = [round(float(q['parts'][0][0] - (L[k - 1]['parts'][-1][1] if k else 0)), 3), round(float((L[k + 1]['parts'][0][0] if k + 1 < len(L) else len(x) / R) - q['parts'][-1][1]), 3)]
    return S
def main():
    d, out, A = sys.argv[1], sys.argv[2], sys.argv[3:]; P, C = {}, {}
    for a in A:
        if '=' not in a: P.update(cut(d, a))
        elif ':' in a: (i, s) = a.split(':', 1); k, v = s.split('='); P[i][k] = float(v)
        else: i, n = a.split('='); C[n] = C.get(n) or cut(d, n); P[i] = C[n][i]
    json.dump(P, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0); print(len(P), '줄', {i: round(q['parts'][-1][1] - q['parts'][0][0], 2) for i, q in P.items()})
if __name__ == '__main__': main()
