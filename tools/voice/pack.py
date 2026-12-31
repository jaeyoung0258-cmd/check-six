"""나눠 둔 대사(wav)를 임무마다 한 파일로 묶고 voxtab.js 를 쓴다.  python3 pack.py 대사폴더 [빼 둘 번호 …]
  이야기와 브리핑은 방 안의 목소리 그대로, 무전은 좁은 대역과 얇은 잡음을 입힌다. 받은 소리의 크기는 줄마다 맞춘다"""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt, iirpeak, lfilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); SRC = sys.argv[1]; SKIP = set(sys.argv[2:]); OUT = os.path.join(ROOT, 'war', 'vox'); os.makedirs(OUT, exist_ok=True)
T = {k: v.split('|', 1) for k, v in re.findall(r"(\w+): '((?:[^'\\]|\\.)*\|(?:[^'\\]|\\.)*)'", open(os.path.join(ROOT, 'lines.js'), encoding='utf8').read())}; R = 24000; rng = np.random.default_rng(1950)
def pack(k): return 'g' if k[0] == 'g' else 'm0' if k[0] == 'p' else 'm' + {'n': k[1], 'b': k[1], 'r': k[1]}[k[0]]
room = lambda k: k[0] in 'nb' or k in ('p4', 'p5', 'p6') or k in ('n65', 'n66', 'n70', 'n71', 'n72')
def loud(y):      # 말하는 동안의 크기(dB)
    n = 480; e = np.sqrt((y[:len(y) // n * n].reshape(-1, n) ** 2).mean(1)); top = np.sort(e)[-max(3, len(e) // 2):]; return 20 * np.log10(np.sqrt((top ** 2).mean()) + 1e-9)
def squash(y, th, ratio, rel=.09):      # 큰 데만 누른다
    n = int(R * .004); e = np.abs(y); g = np.zeros_like(y); s = 0; a, b = np.exp(-1 / (R * .003)), np.exp(-1 / (R * rel))
    for i in range(len(y)): v = e[i]; s = a * s + (1 - a) * v if v > s else b * s + (1 - b) * v; g[i] = s
    db = 20 * np.log10(g + 1e-6); return y * 10 ** (-np.maximum(0, db - th) * (1 - 1 / ratio) / 20)
def limit(y, c):      # 뾰족한 데를 c 아래로. 앞을 조금 내다보고 미리 줄여서 찌그러지지 않게
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    e = maximum_filter1d(np.abs(y), int(R * .006)); g = uniform_filter1d(np.minimum(1, c / np.maximum(e, 1e-6)), int(R * .004)); return np.clip(y * g, -c, c)
def talk(y):
    y = sosfiltfilt(butter(2, 75, 'hp', fs=R, output='sos'), y); y = y * 10 ** ((-21 - loud(y)) / 20); y = squash(y, -25, 3.0); y = y * 10 ** ((-16.5 - loud(y)) / 20); return limit(y, .52)
def radio(y):
    y = sosfilt(butter(4, [330, 3300], 'bp', fs=R, output='sos'), y); b, a = iirpeak(1550, 1.1, fs=R); y = y + .55 * lfilter(b, a, y); y = y * 10 ** ((-20 - loud(y)) / 20); y = squash(y, -24, 4, .07); y = y * 10 ** ((-15 - loud(y)) / 20); y = np.tanh(y * 2.2) / 2.2 * 1.12
    n = sosfilt(butter(2, [420, 3600], 'bp', fs=R, output='sos'), rng.normal(size=len(y))); e = np.abs(y); k = np.convolve(e, np.ones(1200) / 1200, 'same'); n = n / np.sqrt((n ** 2).mean()) * (.0045 + .05 * k); y = sosfilt(butter(4, 3500, 'lp', fs=R, output='sos'), y + n); return limit(y * 10 ** ((-15.8 - loud(y)) / 20), .52)
P = {}; TAB = {}
for k in T:
    f = f'{SRC}/{k}.wav'
    if k in SKIP or not os.path.exists(f): continue
    y, r = sf.read(f); y = y if y.ndim == 1 else y.mean(1); assert r == R; y = (talk if room(k) else radio)(y); m = int(R * .006); y[:m] *= np.linspace(0, 1, m); y[-m * 4:] *= np.linspace(1, 0, m * 4); q = P.setdefault(pack(k), [np.zeros(int(R * .12))]); at = sum(len(z) for z in q) / R; q += [np.clip(y, -.98, .98), np.zeros(int(R * .16))]; TAB[k] = [pack(k), round(at, 3), round(len(y) / R, 3)]
tot = 0
for k, q in P.items():
    w = f'/tmp/_{k}.wav'; sf.write(w, np.concatenate(q), R); o = os.path.join(OUT, k + '.mp3'); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '56k', '-write_xing', '1', o], check=True); tot += os.path.getsize(o); print(k, len(q) // 2, '줄', round(sum(len(z) for z in q) / R, 1), '초', os.path.getsize(o))
open(os.path.join(ROOT, 'voxtab.js'), 'w', encoding='utf8').write("'use strict';\n/* 말마다의 목소리의 자리. [묶음, 시작, 길이(초)]。tools/voice/pack.py 가 쓴다 */\nconst VOXTAB = " + json.dumps(TAB, ensure_ascii=False, separators=(',', ':')).replace('"', "'") + ';\n'); print(len(TAB), '줄', tot, '없는 줄', [k for k in T if k not in TAB])
