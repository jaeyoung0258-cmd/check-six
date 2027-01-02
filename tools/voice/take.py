"""일레븐랩스가 한 번에 연기한 녹음을 줄마다 나누어, dress.py 가 읽는 고르기.json 으로 적는다
  python3 take.py 녹음폴더 나올.json 녹음이름 [녹음이름 …] [번호=녹음이름 …] [번호:fast=1.06 …]
  녹음폴더에는 <녹음이름>.mp3 와 <녹음이름>.json(lines, seg)이 있다. 같은 줄이 여러 녹음에 있으면 나중에 적은 것이 이기고, 번호=녹음이름 은 그 줄만 바꾼다
  줄과 줄 사이의 가장 길게 조용한 데에서 나눈다. 받은 자리(seg)는 0.3초쯤 어긋나서, 그대로 자르면 앞줄의 끝말이 섞인다"""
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
def seams(x, seg):      # → 줄마다 [시작, 끝]. 받은 자리의 앞뒤 0.45초에서, 가장 길게 조용한 데의 가운데. 가장 조용한 점만 찾으면 "안 떨어|져", "ㅆ|ㅘ" 처럼 글자 사이의 짧은 틈에서 잘린다
    n = int(R * MS); e = 20 * np.log10(np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-14)); w = np.convolve(e, np.ones(5) / 5, 'same'); q = [0.0]
    for (_, a1, b), (_, a2, b2) in zip(seg[:-1], seg[1:]):
        lo, hi = max(int((q[-1] + .12) / MS), int((b - .45) / MS)), min(int((b + .45) / MS), int((b2 - .05) / MS), len(w) - 8); y = w[lo:hi]; top = np.percentile(w[int(max(q[-1], a1) / MS):int(b2 / MS)], 95); quiet = np.where(y < max(y[3:-3].min() + 6, top - 26))[0]
        L = [g for g in np.split(quiet, np.where(np.diff(quiet) > 2)[0] + 1) if len(g)]; g = max(L, key=lambda g: len(g) * MS - .3 * abs((lo + (g[0] + g[-1]) / 2) * MS - b)); m = y[g].min(); g = g[y[g] < m + 8]; q.append((lo + float(np.median(g))) * MS)
    return list(zip(q, q[1:] + [len(x) / R]))
def blocks(x, a, b, gap=.14):      # 소리가 난 덩어리들
    y = x[int(a * R):int(b * R)]; n = int(R * .01); e = np.sqrt((y[:len(y) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-14); i = np.where(e > max(e.max() * .010, 10 ** (-58 / 20)))[0]
    if not len(i): return [[a, b]]
    return [[round(a + g[0] * .01, 3), round(a + (g[-1] + 1) * .01, 3)] for g in np.split(i, np.where(np.diff(i) * .01 > gap)[0] + 1) if len(g) >= 3] or [[a, b]]
def torn(P):      # 말이 다 사그라들기 전에 끝이 잘린 줄. 자른 자리가 아직 크거나(-30dB 위), 옆 줄의 소리에 바짝 붙어 있으면 의심한다
    C, bad = {}, []; db = lambda y: 10 * np.log10((y ** 2).mean() + 1e-14)
    for i, q in P.items():
        if not isinstance(q, dict) or 'parts' not in q: continue
        x = C.setdefault(q['from'], None) if q['from'] in C else C.setdefault(q['from'], load(q['from'], R).astype('f8')); a, b = q['parts'][0][0], q['parts'][-1][1]; ro = q.get('room', [1, 1]); top = max([db(x[int(t * R):int((t + .03) * R)]) for t in np.arange(a, b - .03, .01)] or [0]); e = b + min(.20, max(.004, ro[1] - .012)); end = db(x[max(0, int((e - .02) * R)):int(e * R)]) - top; near = db(x[int((b + ro[1]) * R):int((b + ro[1] + .08) * R)]) - top if ro[1] < .06 and int((b + ro[1] + .08) * R) < len(x) else -99
        if end > -30 or near > -22 and end > -36: bad.append((i, round(float(end), 1), ro[1]))
    return bad
def cut(folder, name):
    J = json.load(open(os.path.join(folder, name + '.json'), encoding='utf8')); x = load(os.path.join(folder, name + '.mp3'), R).astype('f8'); S = {}
    for (i, _, _), (a, b) in zip(J['seg'], seams(x, J['seg'])): S[J['lines'][i][0]] = {'from': os.path.abspath(os.path.join(folder, name + '.mp3')), 'parts': blocks(x, a, b), 'raw': 1, **SET.get(J['lines'][i][0], {})}
    for k, q in enumerate(S.values()):      # 바짝 붙은 앞줄의 숨소리가 말머리에 딸려 오면 뺀다
        a, b = q['parts'][0]; z = list(S.values())[k - 1]['parts'][-1][1] if k else -9
        if a - z > .08: continue
        y = x[int(a * R):int(b * R)]; n = int(R * .01); e = 20 * np.log10(np.sqrt((y[:len(y) // n * n].reshape(-1, n) ** 2).mean(1)) + 1e-9); t = np.where(e > e.max() - 17)[0][0]; d = np.where(e[max(0, t - 12):t] < e.max() - 38)[0]
        if t > 6 and len(d): q['parts'][0] = [round(float(a + (max(0, t - 12) + d[-1]) * .01), 3), b]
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
