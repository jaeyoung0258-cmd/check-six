"""후시녹음 뒤의 손질. 자른 줄(24kHz)을 영화의 네 가지 소리로 바꾼다
  talk    이야기. 마이크 바로 앞의 마른 목소리
  room    브리핑. 천막과 격납고의 짧은 울림
  seat    내가 모는 비행기 안. 말은 또렷하게 두고 좁은 데의 울림과 엔진만 묻힌다
  line    무전. 또렷한 넓은 띠에 찌그러진 좁은 띠를 겹치고, 무전이 열린 동안 상대 조종석의 소리를 깐다
조종석의 소리(pit)는 게임에 들어 있는 진짜 엔진 녹음(snd/)에서 꺼낸다. 한 줄의 크기는 말하는 동안을 재서 맞춘다"""
import os, re, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, iirpeak, lfilter, resample_poly, fftconvolve
from scipy.ndimage import maximum_filter1d, uniform_filter1d
R = 32000; rng = np.random.default_rng(1950)
db = lambda v: 20 * np.log10(np.maximum(v, 1e-9)); lin = lambda d: 10 ** (d / 20)
def bp(y, lo, hi, n=2): return sosfilt(butter(n, [lo, hi], 'bp', fs=R, output='sos'), y)
def bpz(y, lo, hi, n=2): return sosfiltfilt(butter(n, [lo, hi], 'bp', fs=R, output='sos'), y)      # 때가 밀리지 않는 거름
def hp(y, f, n=2): return sosfiltfilt(butter(n, f, 'hp', fs=R, output='sos'), y)
def lp(y, f, n=2): return sosfiltfilt(butter(n, f, 'lp', fs=R, output='sos'), y)
def shelf(y, f, g, hi=True):      # 높은(낮은) 쪽을 g dB
    z = hp(y, f, 1) if hi else lp(y, f, 1); return y + z * (lin(g) - 1)
def bell(y, f, q, g): b, a = iirpeak(f, q, fs=R); return y + lfilter(b, a, y) * (lin(g) - 1)
def frames(y, ms=10): n = int(R * ms / 1000); return np.sqrt((y[:len(y) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-14), n
def loud(y):      # 말하는 동안의 크기
    e, _ = frames(hp(y, 120), 20); t = e[e > e.max() * .12]; return db(np.sqrt((t ** 2).mean()))
def follow(e, up, dn):      # 켜질 때는 빨리, 꺼질 때는 천천히 따라가는 자. e 는 10ms 마다
    o = np.empty_like(e); s = e[0]
    for i, v in enumerate(e): s += (v - s) * (up if v > s else dn); o[i] = s
    return o
def press(y, th, ratio, up=.5, dn=.12, knee=6, ms=5):      # 큰 데를 누른다
    e, n = frames(y, ms); d = follow(db(e), up, dn); x = d - th; over = np.where(x <= -knee / 2, 0, np.where(x >= knee / 2, x, (x + knee / 2) ** 2 / (2 * knee))); g = -over * (1 - 1 / ratio); t = (np.arange(len(g)) + .5) * n; return y * lin(np.interp(np.arange(len(y)), t, g))
def even(y, to=-20, k=.6, most=7):      # 한 줄 안에서 작아지는 끝말을 살린다. 1초쯤의 크기를 천천히 맞춘다
    e, n = frames(y, 20); d = db(e); on = d > d.max() - 26; w = np.where(on, lin(d) ** 2, 0); a = np.convolve(w, np.hanning(41), 'same'); b = np.convolve(on.astype(float), np.hanning(41), 'same'); m = db(np.sqrt(a / np.maximum(b, 1e-6))); m[b < .5] = np.nan; i = np.arange(len(m)); ok = ~np.isnan(m)
    if ok.sum() < 3: return y
    m = np.interp(i, i[ok], m[ok]); g = np.clip((to - m) * k, -most, most); return y * lin(np.interp(np.arange(len(y)), (i + .5) * n, g))
def ess(y, lo=5200, hi=10500, th=-9):      # 치찰음을 누른다
    s = bp(y, lo, hi); a, n = frames(s, 5); b, _ = frames(y, 5); d = db(follow(a, .7, .3)) - db(follow(b, .3, .05) + 1e-6) - th; g = lin(-np.clip(d, 0, 9) * .7); g = np.interp(np.arange(len(y)), (np.arange(len(g)) + .5) * n, g); return y - s * (1 - g)
def limit(y, c):
    e = maximum_filter1d(np.abs(y), int(R * .006)); g = uniform_filter1d(np.minimum(1, c / np.maximum(e, 1e-6)), int(R * .004)); return np.clip(y * g, -c, c)
def warm(y, k=1.6): return (np.tanh(y * k + .08) - np.tanh(.08)) / k      # 진공관쯤의 짝수 배음
def air(y, a=.30):      # 11kHz 위가 비어 있어서, 5.5~11kHz 의 결을 한 옥타브 위에 옅게 겹친다
    s = hp(y, 5600, 3); u = np.abs(s) - uniform_filter1d(np.abs(s), 400); u = lp(hp(u, 10800, 4), 15200, 3); k = np.sqrt((s ** 2).mean() / ((u ** 2).mean() + 1e-12)); return y + u * k * a
def edge(y, a=.03, b=.12):      # 앞뒤의 빈 데를 잘라 낸다. 앞에 떨어진 숨소리도 뺀다
    e, n = frames(hp(y, 90), 10); on = e > e.max() * .035; i = np.where(on)[0]; G = np.split(i, np.where(np.diff(i) > 14)[0] + 1); top = e.max()
    while len(G) > 1 and (e[G[0]].max() < top * .20 or len(G[0]) < 4): G.pop(0)
    while len(G) > 1 and (e[G[-1]].max() < top * .10 or len(G[-1]) < 4): G.pop()
    p, q = max(0, int(G[0][0] * n - a * R)), min(len(y), int((G[-1][-1] + 1) * n + b * R)); y = y[p:q].copy(); m = int(a * R * .8); y[:m] *= np.linspace(0, 1, m) ** 2; m = int(b * R); y[-m:] *= np.linspace(1, 0, m) ** 1.5; return y
# 배역마다 다른 녹음의 색을, 남자 말소리의 평균 색 쪽으로 반쯤 당긴다. 같은 마이크로 받은 것처럼 들리게
BAND = np.array([125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000]); PLAIN = np.array([57.7, 58.3, 60, 60.1, 60.3, 61.4, 62.1, 60.5, 56.8, 53.7, 53, 52, 48.7, 48.1, 46.8, 45.6, 44.5, 44.3, 43.7, 43.4])
_IR = {}
def ir(kind):
    if kind in _IR: return _IR[kind]
    import pyroomacoustics as pra
    box, a, rt = {'tent': ([5.2, 4.2, 2.5], (1.0, 1.4), .24), 'hangar': ([22, 16, 7], (1.3, 1.8), 1.15), 'hut': ([6.5, 5, 2.7], (1.1, 1.5), .42)}[kind]; ab, mo = pra.inverse_sabine(rt, box); room = pra.ShoeBox(box, fs=R, materials=pra.Material(ab), max_order=min(mo, 28), air_absorption=True)
    c = np.array(box) * [.46, .42, 0]; room.add_source(list(c + [0, 0, 1.6])); room.add_microphone(list(c + [a[0], a[1] * .5, 1.45])); room.compute_rir(); h = room.rir[0][0]; k = int(np.argmax(np.abs(h))); h = h[max(0, k - 8):]; h = h / np.abs(h).max(); h[:int(R * .0012)] = 0; _IR[kind] = lp(h, 5200 if kind == 'tent' else 7500, 1); return _IR[kind]
def wet(y, kind, mix):
    h = ir(kind); w = fftconvolve(y, h); w = hp(w, 160, 1); o = np.zeros(len(w)); o[:len(y)] = y; k = np.sqrt((y ** 2).mean() / ((w[:len(y)] ** 2).mean() + 1e-12)); o += w * k * lin(mix); T = min(len(o), len(y) + int(R * (.5 if kind == 'hangar' else .16))); o = o[:T]; m = int(R * .14); o[-m:] *= np.linspace(1, 0, m) ** 1.5; return o
def quick(y, k, r=24000):      # 높이는 두고 말만 k 배 빠르게. 한 배 반 아래에서는 알아듣는 정도가 그대로다
    import subprocess
    if k < 1.02: return y
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(r), '-ac', '1', '-i', '-', '-af', f'atempo={k:.3f}', '-f', 'f32le', '-'], input=y.astype('f4').tobytes(), capture_output=True, check=True).stdout, 'f4').astype('f8')
def deep(y, k, r=24000):      # k 배 낮고 굵게. 테이프를 늦게 돌리듯 높이와 목통을 같이 낮추고, 느려진 만큼 말만 도로 빠르게 한다
    if k < 1.01: return y
    return quick(resample_poly(y, int(round(k * 200)), 200), k, r)
def talk(y, near=True):
    y = edge(up(y)); y = hp(y, 62); y = y * lin(-20 - loud(y)); y = even(y, -20, .45, 5); y = shelf(y, 170, 1.6, False); y = bell(y, 330, 1.1, -2.0); y = bell(y, 3400, .8, 1.8); y = ess(y); y = press(y, -21, 2.4, .35, .06); y = air(y); y = warm(y * lin(-18 - loud(y)), 1.2); return finish(y, -17.0, .62)
def room(y, kind='hut'):
    y = edge(up(y)); y = hp(y, 85); y = y * lin(-20 - loud(y)); y = even(y, -20, .4, 5); y = bell(y, 300, 1.0, -2.0); y = bell(y, 2900, .8, 2.0); y = ess(y); y = press(y, -21, 2.6, .4, .07); y = air(y, .22); y = wet(y, kind, {'tent': -15, 'hut': -13.5, 'hangar': -15.5}[kind]); return finish(y, -16.8, .62)
# ---------- 게임에 들어 있는 진짜 녹음 ----------
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); _S = {}
def snd(f, k):      # sndtab.js 에 적힌 자리에서 꺼낸다 → (소리, [고리의 머리, 고리의 길이])
    if (f, k) in _S: return _S[f, k]
    t = open(os.path.join(ROOT, 'sndtab.js'), encoding='utf8').read(); q = re.search(r'\b' + k + r': \[([^\]]+)\]', re.search(r'\b' + f + r': \{(.*?)\}', t, re.S).group(1)); a = [float(v) for v in q.group(1).split(',')]
    raw = open(os.path.join(ROOT, 'snd', f + '.mp3'), 'rb').read()[int(a[0]):int(a[0] + a[1])]; y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', 'pipe:0', '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], input=raw, capture_output=True, check=True).stdout, 'f4').astype('f8'); _S[f, k] = (y, a[2:]); return _S[f, k]
def ring(f, k, n, rate=1.0, seed=0):      # 고리를 이어 n 만큼
    y, a = snd(f, k); i, l = int(a[0] * R), int(a[1] * R); z = y[i:i + l]; x = np.tile(z, (int(n * rate) + l) // len(z) + 2); t = np.random.default_rng(seed).integers(0, len(z)) + np.arange(n) * rate; j = t.astype(int); w = t - j; return x[j] * (1 - w) + x[j + 1] * w
def shot(f, k, rate=1.0): y, _ = snd(f, k); t = np.arange(0, len(y) - 2, rate); j = t.astype(int); w = t - j; return y[j] * (1 - w) + y[j + 1] * w
PLANE = {'p51': ('e_p51', 'hi', 1.0), 't6': ('e_p51', 'lo', .90), 'mig': ('e_mig15', 'hi', 1.0), 'f86': ('e_f86', 'hi', 1.0)}      # 훈련기 녹음은 없어서 무스탕의 낮은 회전을 늦춰 쓴다
def pit(n, kind, seed=3):      # 무전이 열리면 말보다 먼저 들리는 것. fire 는 불붙고 죽어 가는 엔진과 바람, desk 는 지상 관제소
    g = np.random.default_rng(seed); t = np.arange(n) / R
    if kind in PLANE: f, k, r = PLANE[kind]; e = bpz(ring(f, k, n, r, seed), 90, 3200, 1); return e / e.std()
    if kind == 'desk': e = .5 * np.sin(2 * np.pi * 120 * t) + .25 * np.sin(2 * np.pi * 240 * t + 1) + bpz(g.normal(size=n), 200, 1400, 1) * .5; return e / e.std() * .25
    r = np.clip(.92 - .05 * t, .7, 1) + .02 * np.sin(2 * np.pi * .7 * t); y, a = snd('e_p51', 'lo'); i, l = int(a[0] * R), int(a[1] * R); z = np.tile(y[i:i + l], int(n / l) + 3); x = np.cumsum(r) + g.integers(0, l); m = x.astype(int); w = x - m; e = z[m] * (1 - w) + z[m + 1] * w; e /= e.std(); k = np.ones(n); c = 0
    while c < n: d = int(R * g.uniform(.03, .11)); k[c:c + d] = g.choice([.08, .25, 1.7], p=[.38, .30, .32]); c += d + int(R * g.uniform(.02, .14))      # 불이 꺼졌다 붙었다 한다
    k = sosfiltfilt(butter(1, 45, fs=R, output='sos'), k); v = ring('fx', 'wind', n, 1.15, seed); v /= v.std(); q = bp((g.random(n) < 34 / R) * g.normal(size=n) * 9, 1100, 6000, 1); q /= q.std() + 1e-9; y = e * k * 1.1 + v * .75 + q * .35
    for _ in range(int(n / R * 1.1)): h = shot('fx', f'tink{g.integers(1, 4)}', g.uniform(.75, 1.1)); o = int(g.integers(0, max(1, n - len(h)))); h = h[:n - o]; y[o:o + len(h)] += h * g.uniform(1.5, 4)
    return y / y.std()

# ---------- 조종석과 무전 ----------
def shake(y, k, seed=7):      # 떨리는 조종석에 앉은 몸. 엔진과 바람에 목소리의 크기와 높이가 잘게 흔들린다
    if not k: return y
    g = np.random.default_rng(seed); n = len(y); t = np.arange(n, dtype='f8')
    def q(a, b): z = sosfiltfilt(butter(1, [a, b], 'bp', fs=R, output='sos'), g.normal(size=n + R))[R // 2:R // 2 + n]; return z / z.std()
    d = q(5, 13) * .00022 * k * R; y = np.interp(t + d - d.min(), t, y); return y * np.clip(1 + .15 * k * q(7, 19) + .07 * k * np.sin(2 * np.pi * 27 * t / R), .25, 1.7)
def body(y, flat=.15): y = hp(edge(up(y), .03, .10), 62); return even(y * lin(-20 - loud(y)), -20, flat, 6)
def rim(q, ms=30): m = int(R * ms / 1000); w = np.ones(len(q)); w[:m] = np.linspace(0, 1, m); w[-m:] = np.linspace(1, 0, m); return q * w
def seat(y, lv=0, plane='p51', sh=.12, seed=1, roar=-26, pre=0, post=0):      # pre, post 말의 앞뒤로 입을 못 떼고 있는 시간
    y = np.concatenate([np.zeros(int(pre * R)), shake(body(y), sh, seed), np.zeros(int(post * R))]); z = bell(y, 150, .8, 2); z = bell(z, 420, 1.1, -2); z = bell(z, 2800, .9, 2.5); e = z.copy()
    for d, k in ((.0037, .10), (.0091, .065)): d = int(R * d); e[d:] += k * z[:-d]
    z = press(e, -22, 3.0, .5, .10); z = lp(warm(z * lin(-14 - loud(z)), 1.3), 8500, 2); z = z * lin(-16.5 - loud(z)); z = z + bpz(rim(pit(len(z), plane, seed + 9)), 110, 1500, 1) * lin(-16.5 + roar); return finish(z, -16.5, .74) * lin(lv)
def line(y, lv=0, plane='p51', sh=.12, seed=1, under=-22, pre=.10, post=.10, snap=0, dirt=-12, key=(1, 1.5)):      # pre, post 말의 앞뒤로 무전이 열려 있는 시간  snap 잡음이 커지며 끊기는 시간  key 단추 소리의 크기(앞, 뒤)
    y = shake(body(y), sh, seed + 2); c = bp(lp(y, 5200, 2), 130, 15000, 2); c = bell(c, 180, .9, 2); c = bell(c, 1800, .9, 2); c = bell(c, 3000, 1.0, 2.5); c = c * lin(-20 - loud(c)); z = bp(press(bp(y, 380, 3200, 1), -26, 5, .6, .05), 320, 4000, 1); z = bp(warm(z * lin(-8 - loud(z)), 2.2), 320, 4200, 1); z = z * lin(-20 - loud(z) + dirt); y = press(c + z, -22, 3, .5, .08); y = y * lin(-17 - loud(y)); g = np.random.default_rng(seed)
    a, b = int(pre * R), int((post + snap) * R); y = np.concatenate([np.zeros(a), y, np.zeros(b)]); n = len(y); q = bp(pit(n, plane, seed + 5), 220, 3000, 1); q = bp(warm(q, 1.6), 220, 3200, 1); q = rim(q / q.std() * lin(-17 + under)); k = np.ones(n); k[a + int(.05 * R):n - b] = .5; k = sosfiltfilt(butter(1, 6, fs=R, output='sos'), k); y = y + q * k * 1.6      # 말하는 동안은 뒤의 소리가 눌린다
    h = bp(g.normal(size=n), 600, 4600, 1); k = np.ones(n)
    if snap: u = np.arange(int(snap * R)) / R / snap; k[-len(u):] = 1 + 22 * u ** 2.2; y[-len(u):] *= 1 - u
    def click(v): m = int(R * .05); q = bp(g.normal(size=m), 700, 3600, 1); return q / q.std() * np.exp(-np.arange(m) / R / .013) * lin(-22) * v
    return finish(np.concatenate([click(key[0]), y + h / h.std() * lin(-46) * k, click(key[1])]), -16.8, .72) * lin(lv)
def up(y, r=24000):
    from math import gcd
    k = gcd(R, r); return resample_poly(y, R // k, r // k)
def finish(y, to, top): y = limit(y * lin(to - loud(y)), top); return limit(y * lin(np.clip(to - loud(y), -3, 3)), top)
