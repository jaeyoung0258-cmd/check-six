"""칠판, 편지, 지도에 글씨가 쓰이고 지워지는 소리. 시각은 그림을 구울 때 남긴 tools/plate/strokes.json 에서 읽는다
   python3 tools/snd/mk_foley2.py [들어 볼 폴더]   war/foley2.mp3 와 목차(foley.js 의 CUT2)를 쓴다"""
import sys, os, re, json, subprocess, numpy as np
from mk_foley import *
import mk_foley as F
"""펠트 지우개. 낮고 부드러운 문지름에, 분필 가루가 갈리는 가는 소리가 조금 섞인다. 닿을 때 판이 낮게 운다"""
def wipe(W, total):
    x = np.zeros(sec(total) + sec(.4))
    for a, b in W:
        L = b - a; n = sec(L); q = T(n); m = n + 4096; v = np.sin(np.pi * np.clip(q / L, 0, 1)) ** .55; slow = low(noise(m), 11, 1)[4096:]; slow = np.clip(1 + .42 * slow / (slow.std() + 1e-9), .2, 2); gr = np.abs(low(noise(m), 90, 1)[4096:]); gr = .55 + .45 * gr / gr.mean(); w = noise(n); e = v * slow * np.minimum(1, q / .025) * np.minimum(1, (L - q) / .035)
        add(x, (band(w, 160, 620) * .62 + band(w, 620, 1900) * .52 * gr + band(w, 1900, 5200) * .16 * gr) * e, a, .62 * R.uniform(.88, 1.1)); add(x, knock([(96, 52, 1.), (168, 36, .8), (310, 20, .5), (620, 9, .2)], .10, .22), a, .30 * R.uniform(.8, 1.1))
    return x[:sec(total)]
PENCIL = dict(spec=[(520, 1500, .60), (1500, 3400, .50), (3400, 7000, .14)], grain=(1.0, 130), body=[(150, 420, .46)], tap=lambda: knock([(210, 18, .35), (640, 7, .20), (1700, 2, .10)], .25, .08))
INK = {'d1': 'chalk', 'j25': 'chalk', 'j25b': 'chalk', 'g20': 'chalk', 'g12': 'chalk', 'g27': 'chalk', 'g27b': 'chalk', 'led': 'pen', 'pw': 'pen', 'map': 'pencil', 'star': 'brush', 'g15c': 'chalk'}
BRUSH = dict(spec=[(320, 900, .55), (900, 2400, .42), (2400, 5200, .10)], grain=(.6, 70), body=[(110, 300, .35)], tap=lambda: knock([(180, 16, .10), (520, 6, .06)], .10, .06))
SPEC = {'brush': (BRUSH, ROOM, .95, .70, .20), 'chalk': (CHALK, ROOM, .95, .80, .52), 'pen': (NIB, DESK, .75, .85, .30), 'pencil': (PENCIL, DESK, .75, .85, .36)}
if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..'); Q = json.load(open(f'{here}/../plate/strokes.json')); blob, cut = b'', []
    for k, kind in INK.items():
        if k not in Q: continue
        q = Q[k]; sp, rm, wet, dry, g = SPEC[kind]; tot = q['T'] + .5; x = np.zeros(sec(tot)); 
        if q['S']: y = F.write([(a, b, tuple(c)) for a, b, c in q['S']], tot, sp); x += y / (np.abs(y).max() + 1e-9)
        if q['W']: y = wipe(q['W'], tot); x += .72 * y / (np.abs(y).max() + 1e-9)
        x = place(x, rm, wet, dry, .08); x = np.stack([high(x[:, i], 45) for i in (0, 1)], 1); x = x / np.abs(x).max() * g; x[-sec(.08):] *= np.linspace(1, 0, sec(.08))[:, None]; x = np.vstack([np.zeros((sec(PRE), 2)), x])
        if len(sys.argv) > 1: os.makedirs(sys.argv[1], exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', f'{sys.argv[1]}/{k}.wav'], input=x.astype(np.float32).tobytes(), check=True)
        b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-joint_stereo', '1', '-write_xing', '0', '-id3v2_version', '0', '-write_id3v1', '0', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
        d = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', '-', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], input=b, capture_output=True).stdout, np.float32).reshape(-1, 2).sum(1); m = min(len(d), len(x), sec(3.0)); c = fftconvolve(d[:m + 4000], x[:m].sum(1)[::-1]); lag = int(np.argmax(np.abs(c))) - (m - 1); at = lag / SR + PRE
        cut.append(f"{k}: [{len(blob)}, {len(b)}, {at:.4f}, {round(tot, 3)}, {q['T']}]"); blob += b
    open(os.path.join(root, 'war', 'foley2.mp3'), 'wb').write(blob); p = os.path.join(root, 'foley.js'); s = open(p, encoding='utf-8').read(); s = re.sub(r'const CUT2 = \{[^\n]*\};', 'const CUT2 = { ' + ', '.join(cut) + ' };', s); open(p, 'w', encoding='utf-8').write(s); print(len(blob), cut)
