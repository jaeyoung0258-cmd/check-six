"""끝 장면의 소리 한 벌. 마당의 바람과 풀벌레, F-86F 네 대가 산 쪽에서 와서 머리 위를 넘어가는 소리, 그 뒤에 오는 바람과 빨래
   기체의 길은 gam.js 와 같다. 거리, 소리가 오는 데 걸리는 시간, 땅에 튕긴 소리까지 계산해서 높낮이와 쓸리는 소리가 저절로 나온다
   python3 tools/snd/mk_fly.py [들어 볼 wav]   war/fly.mp3 와 foley.js 의 CUT3 를 쓴다"""
import sys, os, re, subprocess, math, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.interpolate import CubicSpline
SR = 44100; T = 26.2; PASS = 13.4; V = 118.; SEAT = [(0, 0, 0), (-27, 19, 1.6), (28, 22, 2.4), (55, 41, 4.2)]; BEAR = .030; H = 1.45; N = int(T * SR); t = np.arange(N) / SR; R = np.random.default_rng(1955); SND = 341.
bp = lambda x, a, b, o=2: sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x); lp = lambda x, a, o=2: sosfilt(butter(o, a, 'low', fs=SR, output='sos'), x); hp = lambda x, a, o=2: sosfilt(butter(o, a, 'high', fs=SR, output='sos'), x); sm = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(np.clip((x - a) / (b - a), 0, 1)); nz = lambda n: R.standard_normal(n); rms = lambda x: x / (np.sqrt(np.mean(x ** 2)) + 1e-12)
def slow(n, f, sr=SR): m = int(n / sr * f * 4) + 8; return np.interp(np.arange(n) / sr, np.arange(m) / (f * 4), lp_small(nz(m)))
def lp_small(x): y = np.convolve(x, np.hanning(5) / np.hanning(5).sum(), 'same'); return y / (y.std() + 1e-9)
def seat(i, q): sx, sb, sy = SEAT[i]; D = V * (PASS - q) + sb; k = np.where(D > 0, .118, .070); y = 39 + k * (np.sqrt(D * D + 14400) - 120) + sy; x = 6.5 + sx; c, s = math.cos(BEAR), math.sin(BEAR); return np.stack([x * c + D * s, y, -x * s + D * c], -1)      # 카메라에서 본 자리(왼쪽, 땅에서 높이, 앞)
LEAD = 9.; ng = int((T + LEAD) * 500); te = np.linspace(-LEAD, T, ng); out = np.zeros((N, 2))
for i in range(4):
    P = seat(i, te); F = np.gradient(P, te, axis=0); F /= np.linalg.norm(F, axis=1)[:, None]; M = int((T + LEAD + 1) * SR); base = nz(M)
    S = {k: [rms(bp(.80 * base + .60 * nz(M), a, b)) for _ in (0, 1)] for k, a, b in (('lo', 55, 420), ('mid', 420, 1900), ('hi', 1900, 6500))}; tm = np.arange(M) / SR; f0 = 2760 + 60 * i; ph = 2 * np.pi * np.cumsum(f0 * (1 + .0015 * slow(M, 3.))) / SR; whine = np.sin(ph) + .45 * np.sin(2 * ph + 1) + .5 * rms(bp(nz(M), f0 * .96, f0 * 1.04))
    for ear, k in ((H, 1.), (-H, .62)):
        d = np.array([0, ear, 0]) - P; r = np.linalg.norm(d, axis=1); ta = te + r / SND; inv = CubicSpline(ta, te); e = np.clip(inv(t), -LEAD, T - .002); r_ = np.interp(e, te, r); co = np.interp(e, te, (F * d).sum(1) / r); th = np.degrees(np.arccos(np.clip(co, -1, 1))); b = (1 - co) / 2; pan = np.interp(e, te, -(-P[:, 0]) / np.maximum(r, 1)); idx = (e + LEAD) * SR
        g = {'lo': (.27 + .73 * b ** 1.7) * (1 - .30 * sm(155, 180, th)), 'mid': (.28 + .72 * b ** 1.35) * (1 - .35 * sm(150, 180, th)) * np.exp(-.00105 * r_), 'hi': (.26 + .74 * np.exp(-((th - 112) / 52) ** 2)) * np.exp(-.0056 * r_), 'wh': (.18 + .82 * np.exp(-((th - 48) / 46) ** 2)) * np.exp(-.0040 * r_)}; w = np.exp(np.clip(r_ / 700, 0, 1) * .42 * slow(N, 2.2)); a = 42 / np.maximum(r_, 20) * w * k
        for c in (0, 1):
            q = lambda x: np.interp(idx, np.arange(M), x); y = 1.0 * g['lo'] * q(S['lo'][c]) + .72 * g['mid'] * q(S['mid'][c]) + .34 * g['hi'] * q(S['hi'][c]) + .17 * g['wh'] * q(whine); ild = 1 + (.34 if c == 0 else -.34) * np.clip(pan, -1, 1); out[:, c] += y * a * ild * (.92 if i else 1.)
# 산에 부딪혀 돌아오는 소리
m = int(4.2 * SR); q = np.arange(m) / SR; ir = np.stack([lp(nz(m), 900) * np.exp(-q / 1.05) * sm(.25, 1.1, q) for _ in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0)); far = np.stack([fftconvolve(out.mean(1), ir[:, c])[:N] for c in (0, 1)], 1); jets = out + .20 * far; jets /= np.abs(jets).max()
# 바람. gam.js 의 breath, gust 와 같은 모양
breath = np.maximum(0, .52 + .30 * np.sin(t * .61 + .4) + .20 * np.sin(t * 1.43 + 1.9) + .13 * np.sin(t * 2.9) + .07 * np.sin(t * 6.1)); u = t - PASS - .42; gust = np.where(u < 0, 0, sm(0, .22, u) * (np.exp(-np.maximum(u, 0) * .95) + .30 * np.exp(-np.maximum(u, 0) * .34))); amb = np.zeros((N, 2))
for c in (0, 1):
    air = rms(bp(nz(N), 90, 420, 1)); lf = rms(bp(nz(N), 1500, 6200, 1)); gr = np.abs(bp(nz(N), 20, 60, 1)); gr = .4 + .6 * gr / gr.mean(); amb[:, c] += air * (.010 + .012 * breath + .085 * gust) + lf * gr * ((.0040 + .0085 * breath ** 1.5) * (.75 if c == 0 else 1.15) + .080 * gust * (.8 if c == 0 else 1.1))
def flap(at, v, pan, f=1.):      # 천이 한 번 펄럭이는 소리
    n = int(.34 * SR); q = np.arange(n) / SR; e = np.minimum(1, q / .006) * np.exp(-q / R.uniform(.035, .075)); x = rms(bp(nz(n), 140 * f, 760 * f, 1)) * e + .55 * rms(bp(nz(n), 900 * f, 3000 * f, 1)) * np.minimum(1, q / .003) * np.exp(-q / .022); k = int(at * SR)
    if k + n < N: amb[k:k + n, 0] += x * v * (1 + .5 * pan); amb[k:k + n, 1] += x * v * (1 - .5 * pan)
for a in (2.1, 2.55, 5.2, 7.9, 8.2, 10.6, 19.4, 20.0, 22.8): flap(a + R.uniform(-.1, .1), R.uniform(.012, .022), R.uniform(.3, .9), R.uniform(.8, 1.1))
a = PASS + .50
while a < PASS + 3.6: v = .34 * math.exp(-(a - PASS - .5) * .95) + .03; flap(a, v * R.uniform(.6, 1.1), R.choice([.9, .8, -.4]), R.uniform(.8, 1.35)); a += R.uniform(.07, .19) * (1 + .55 * (a - PASS - .5))
# 풀벌레. 비행기가 지나가면 그쳤다가 다시 운다
quiet = (1 - sm(PASS - 3.4, PASS - 1.2, t)) + sm(PASS + 5.6, PASS + 9.5, t)
for f, rate, pan, v, s in ((4350, 2.35, .7, .0085, 0), (4900, 1.75, -.8, .0065, .4), (3950, 2.9, -.2, .0040, .9)):
    ph = (t * rate + s + .03 * np.sin(t * .7 + s)) % 1; e = np.zeros(N)
    for j in range(4): x = (ph - .06 - j * .085) / .052; e += np.where((x > 0) & (x < 1), np.sin(np.pi * np.clip(x, 0, 1)) ** 1.3 * (.7 + .1 * j), 0)
    y = np.sin(2 * np.pi * f * t + .5 * np.sin(2 * np.pi * 31 * t)) * e * v * quiet * (.8 + .2 * np.sin(t * .37 + s * 5)); amb[:, 0] += y * (1 + .7 * pan) / 1.4; amb[:, 1] += y * (1 - .7 * pan) / 1.4
x = jets * .98 + amb * 1.15; x = np.tanh(x * 1.55) / math.tanh(1.55); x = np.stack([hp(x[:, c], 32) for c in (0, 1)], 1); x *= (sm(0, .8, t) * (1 - sm(T - 2.0, T - .15, t)))[:, None]; x *= .93 / np.abs(x).max()
if len(sys.argv) > 1: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', sys.argv[1]], input=x.astype(np.float32).tobytes(), check=True)
here = os.path.dirname(os.path.abspath(__file__)); PRE = .06; y = np.vstack([np.zeros((int(PRE * SR), 2)), x]).astype(np.float32); b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-joint_stereo', '1', '-write_xing', '0', '-id3v2_version', '0', '-write_id3v1', '0', '-f', 'mp3', '-'], input=y.tobytes(), capture_output=True, check=True).stdout
d = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', '-', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], input=b, capture_output=True).stdout, np.float32).reshape(-1, 2).sum(1); i0 = int((PASS - 1) * SR); w = y[i0:i0 + SR * 2].sum(1); c = fftconvolve(d[i0:i0 + SR * 2 + 4000], w[::-1]); lag = int(np.argmax(np.abs(c))) - (len(w) - 1); at = lag / SR + PRE
open(f'{here}/../../war/fly.mp3', 'wb').write(b); p = f'{here}/../../foley.js'; s = open(p, encoding='utf-8').read(); s = re.sub(r'const CUT3 = \{[^\n]*\};', f'const CUT3 = {{ fly: [{at:.4f}, {T}] }};', s); open(p, 'w', encoding='utf-8').write(s)
e = lambda a, b: round(20 * math.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-9), 1); print(len(b) // 1024, 'KB', at, '크기', {k: e(*k) for k in ((1, 3), (5, 7), (8, 10), (10, 12), (12, 13), (13, 14), (14, 15), (16, 18), (19, 21), (22, 24))})
