"""고른 벌에서 줄을 잘라 소리를 입힌다.  python3 dress.py 고르기.json 나올폴더
  고르기.json  {"장면": "녹음.flac", …, "번호": "녹음.flac" 또는 {"from": "녹음.flac", "parts": [[시작, 끝] …], "fast": 1.1, "gap": .1, …post.line, post.seat 에 줄 값}}   녹음 옆에 cut.py 가 쓴 .json 이 있어야 한다. 줄에 적은 것이 장면보다 앞선다
  이야기는 가까운 마이크, 브리핑은 방, 내 조종석과 무전은 그 비행기의 진짜 엔진 소리를 깔고. 결과는 <번호>.wav 와 open.json(말의 앞뒤로 무전이 열려 있는 줄에서, 자막을 띄우고 지우는 초)"""
import json, os, sys, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenes, post, take
from cut import load
def plane(i):
    m = i[1]; return ('mig' if i[1:3] in ('33', '34') else 'p51') if i[0] in 'gp' else 't6' if m == '1' or m == '2' and int(i[2:4]) < 10 else 'mig' if m == '6' else 'f86' if m == '8' else 'p51'
def tight(P, most):      # 짧은 쉼은 그대로 두고, 길게 쉰 데만 줄인다
    Q = [list(P[0])]
    for a, b in P[1:]:
        if a - Q[-1][1] <= max(.24, most): Q[-1][1] = b
        else: Q.append([a, b])
    return Q
def piece(path, P, deep, fast, gap, r=24000, room=(1, 1)):
    x = load(path, r).astype('f8'); out = np.zeros(0)
    for t, on in ((P[0][0] - min(.055, max(.004, room[0] - .012)), 0), (P[-1][1] + min(.20, max(.004, room[1] - .012)), 1)):      # 옆 줄의 소리는 지우고, 길이는 그대로 둔다
        k, m = int(t * r), int(.010 * r)
        if on: x[max(0, k - m):k] *= np.linspace(1, 0, k - max(0, k - m)); x[k:] = 0
        else: k = max(0, k); x[:k] = 0; x[k:k + m] *= np.linspace(0, 1, m)
    for i, (a, b) in enumerate(P):
        last = i == len(P) - 1; y = x[max(0, int((a - .055) * r)):int((b + (.20 if last else .08)) * r)].copy(); m = min(int(.008 * r), len(y) // 4); y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m); out = np.concatenate([out, post.quick(post.deep(y, deep), fast), np.zeros(0 if last else int(gap * r))])
    return out
def dress(i, path, how):
    w, _, text, _ = scenes.Q[i]; hot = scenes.loud(i); how = dict(how); P = how.pop('parts', None) or {l['id']: l for l in json.load(open(os.path.splitext(path)[0] + '.json'))}[i]['parts']; most = .16 if hot else .46
    # raw 는 목소리를 낮추지 않는다(일레븐랩스의 목소리. take.py 가 적는다)
    gap = how.pop('gap', max(.02, most - .08)); own = 1 if how.pop('raw', 0) else scenes.DEEP.get(w, 1) * scenes.SHIFT.get(i, 1); y = piece(path, tight(P, how.pop('most', most)), own * how.pop('deep', 1), how.pop('fast', 1), gap, room=how.pop('room', (1, 1))); sd = sum(map(ord, i)); k = plane(i); post.rng = np.random.default_rng(1950 + sd)
    if i[0] == 'n' or i in ('p4', 'p5', 'p6'): return post.talk(y), {}
    if i[0] == 'b': return post.room(y, {'1': 'hangar', '2': 'tent'}.get(i[1], 'hut')), {}
    if w == ('S' if k == 'mig' else 'W'): o = {'lv': .5 if hot else -1.5, 'plane': k, 'sh': .15 if hot else .08, 'seed': sd, 'roar': -25 if hot else -28, **how}; return post.seat(y, **o), o
    o = {'lv': .5 if hot else -1, 'plane': 'desk', 'sh': 0, 'under': -24} if w == 'T' else {'lv': .5 if hot else -1.5, 'plane': k, 'sh': .08 if hot else .05}; o = {'seed': sd, 'pre': .07, 'post': .09, **o, **how}; return post.line(y, **o), o
def main():
    pick = json.load(open(sys.argv[1], encoding='utf8')); out = sys.argv[2]; here = os.path.dirname(os.path.abspath(sys.argv[1])); os.makedirs(out, exist_ok=True); W = {q[1]: pick[k] for k in scenes.S if k in pick for q in scenes.rows(k)}; W.update({k: v for k, v in pick.items() if k not in scenes.S}); wide = {}
    for i, v in W.items():
        v = {'from': v} if isinstance(v, str) else dict(v); f = os.path.join(here, v.pop('from'))
        try: y, a = dress(i, f, v)
        except KeyError: print(i, f, '에 없다'); continue
        sf.write(f'{out}/{i}.wav', y, post.R); pre, after = a.get('pre', 0), a.get('post', 0) + a.get('snap', 0)
        if pre >= .1 or after >= .6: wide[i] = [round(pre, 2), round(len(y) / post.R - after + .5, 2) if after >= .6 else 0]
    json.dump(wide, open(out + '/open.json', 'w')); print(len(W), '줄'); bad = take.torn({i: {**v, 'from': os.path.join(here, v['from'])} for i, v in W.items() if isinstance(v, dict)})
    if bad: print('끝이 잘린 것 같은 줄(번호, 자른 자리의 크기 dB, 옆 줄까지 초). 그대로 넣지 말 것:', bad)
if __name__ == '__main__': main()
