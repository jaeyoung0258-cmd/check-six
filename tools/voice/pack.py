"""고른 녹음을 손질해서(post.py) 임무마다 한 파일로 묶고 voxtab.js 를 쓴다.  python3 pack.py 고른폴더 [빼 둘 번호 …]
  고른폴더 안의 <번호>.flac 또는 <번호>.wav. 여러 번 나오는 말은 <번호>_b, <번호>_c 도 넣어 두면 번갈아 쓴다. 배역마다 녹음의 색을 먼저 맞추고, 줄마다 이야기, 브리핑, 내 조종석, 무전의 소리를 입힌다"""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import book, post
from book import T, ROLE, LINES
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'war', 'vox'); R = post.R; RATE = '96k'
def pack(k): return 'g' if k[0] == 'g' else 'm0' if k[0] == 'p' else 'm' + k[1]
def shout(k): return LINES[k][0]['loud']
def dress(k):
    """(소리의 종류, 방이나 비행기)"""
    w = T[k][0]
    if k[0] == 'n' or k in ('p4', 'p5', 'p6'): return 'talk', None
    if k[0] == 'b': return 'room', 'hangar' if k[1] == '1' else 'tent' if k[1] == '2' else 'hut'
    if w == 'T': return 'radio', 'desk'
    m = k[1] if k[0] == 'r' else k[0]; plane = {'1': 't6', '6': 'jet', '8': 'jet'}.get(m, 'merlin')
    if m == '2' and int(k[2:]) < 10: plane = 't6'
    return ('mask' if w == ('S' if m == '6' else 'W') else 'radio'), plane
def load(d, k):
    for e in ('.flac', '.wav', '.done.wav'):
        f = os.path.join(d, k + e)
        if os.path.exists(f): y, r = sf.read(f); return (y if y.ndim == 1 else y.mean(1)), r
    return None, 0
_H = {}
def HOW(d):      # 고른폴더/how.json {번호: {fast 빠르기, deep 낮고 굵게, rough 긁는 소리, gap 쉼}}
    if d not in _H: f = os.path.join(d, 'how.json'); _H[d] = json.load(open(f)) if os.path.exists(f) else {}
    return _H[d]
def more(d, k): return [k + s for s in ('_b', '_c') if load(d, k + s)[1]]
def one(a):
    d, n, c = a; k = n.split('_')[0]; f = os.path.join(d, n + '.done.wav')
    if os.path.exists(f): return n, sf.read(f)[0]      # 이미 손질을 끝낸 소리(scene.py)
    y, r = load(d, n); assert r == 24000, n; q = HOW(d).get(n, {}); y = post.growl(post.quick(post.deep(post.close(y, q.get('gap', .09 if shout(k) else .34)), q.get('deep', 1)), q.get('fast', 1)), q.get('rough', 0)); y = post.paint(y, c, r) if c is not None else y; h, p = dress(k); s = shout(k); i = sum(map(ord, n)); post.rng = np.random.default_rng(1950 + i)
    y = post.talk(y) if h == 'talk' else post.room(y, p) if h == 'room' else post.mask(y, p, 1.5 if s else 0, hot=s) if h == 'mask' else post.radio(y, p, 1.5 if s else 0, hot=s); return n, y
def main():
    d = sys.argv[1]; skip = set(sys.argv[2:]); os.makedirs(OUT, exist_ok=True); K = [k for k in T if k not in skip and load(d, k)[1]]; G = {}
    for k in K: G.setdefault(ROLE[T[k][0]], []).append(k)
    C = {}
    for w, L in G.items(): q = [k for k in L if not shout(k)] or L; C[w] = post.curve([load(d, k)[0] for k in q], 24000)
    with ProcessPoolExecutor() as x: Y = dict(x.map(one, [(d, n, C[ROLE[T[k][0]]]) for k in K for n in [k] + more(d, k)], chunksize=6))
    P, TAB, tot = {}, {}, 0
    for k in K:
        for n in [k] + more(d, k):
            y = Y[n]; q = P.setdefault(pack(k), [np.zeros(int(R * .14))]); at = [round(sum(len(z) for z in q) / R, 3), round(len(y) / R, 3)]; q += [y, np.zeros(int(R * .22))]
            if n == k: TAB[k] = [pack(k), *at]
            elif len(TAB[k]) == 3: TAB[k].append([at])
            else: TAB[k][3].append(at)
    for k in TAB:
        if shout(k): TAB[k] = (TAB[k] + [0])[:4] + [1]      # 급한 말. 앞뒤 말과 바짝 붙여 튼다
    f = os.path.join(d, 'lead.json')      # 말보다 숨이나 잡음이 먼저 들리는 줄. 자막은 그만큼 늦게 띄운다
    for k, v in (json.load(open(f)) if os.path.exists(f) else {}).items():
        if k in TAB: TAB[k] = (TAB[k] + [0, 0])[:5] + [round(v, 2)]
    for n, q in P.items():
        w, o = f'/tmp/_{n}.wav', os.path.join(OUT, n + '.mp3'); sf.write(w, np.concatenate(q), R); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', RATE, '-compression_level', '0', '-write_xing', '1', o], check=True); tot += os.path.getsize(o); print(n, len(q) // 2, '줄', round(sum(len(z) for z in q) / R, 1), '초', os.path.getsize(o))
    open(os.path.join(ROOT, 'voxtab.js'), 'w', encoding='utf8').write("'use strict';\n/* 말마다의 목소리의 자리. [묶음, 시작, 길이(초), [[다른 녹음의 시작, 길이] …] 나 0, 급한 말이면 1, 말보다 먼저 들리는 숨(초)]。tools/voice/pack.py 가 쓴다 */\nconst VOXTAB = " + json.dumps(TAB, ensure_ascii=False, separators=(',', ':')).replace('"', "'") + ';\n'); print(len(TAB), '줄', tot, '없는 줄', [k for k in T if k not in TAB])
if __name__ == '__main__': main()
