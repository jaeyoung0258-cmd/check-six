"""같은 말을 여러 번 녹음했을 때, 줄마다 하나를 고른다. 대본과 견주어 덜 틀리게 들리는 것이 먼저고, 비슷하면 짧게 말한 것을 고른다(외치는 줄만)
  ASR=… SENSE=… python3 best.py 녹음폴더 나올.json 녹음이름 …      두 폴더는 same.py 와 같다. 나온 것은 dress.py 가 읽는다
  받아쓰기는 외침에 약하다. 점수가 나쁜 줄(적어 준다)은 귀로 들을 것"""
import json, os, re, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import same, scenes
from take import cut
def far(a, b):
    a, b = same.jamo(a), same.jamo(b); d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))
def main():
    d, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]; E = same.ears(); X, best = {}, {}
    for n in names:
        J = json.load(open(os.path.join(d, n + '.json'), encoding='utf8')); text = {l[0]: re.sub(r'\[[^\]]*\]\s*', '', l[2]) for l in J['lines']}; x = same.load(os.path.join(d, n + '.mp3'))
        for i, q in cut(d, n).items():
            p = q['parts']; y = x[max(0, int((p[0][0] - .05) * 16000)):int((p[-1][1] + .10) * 16000)]; H = [same.hear(r, y) for r in E]; X.setdefault(i, []).append([min(far(text[i], h) for h in H), p[-1][1] - p[0][0], n, q, H, text[i]])
    for i, L in X.items():
        m = min(q[1] for q in L); hot = scenes.loud(i); L.sort(key=lambda q: q[0] + (.35 if hot else .1) * (q[1] / m - 1)); best[i] = L[0][3]
        print(f"{i} {L[0][5][:26]:<26} " + '  '.join(f'{q[2]} {q[0]:.2f} {q[1]:.2f}초' for q in L) + ('   ← 들어 볼 것: ' + ' | '.join(L[0][4]) if L[0][0] > .34 else ''))
    json.dump(best, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
if __name__ == '__main__': main()
