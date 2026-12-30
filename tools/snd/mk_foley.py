"""1950년대 편의 실내 소리를 만든다. 영사기, 전등 스위치, 분필, 펜촉, 방의 조용한 울림, 눈 밟는 소리. 녹음은 쓰지 않고 전부 계산으로 만든다
   python3 tools/snd/mk_foley.py            war/foley.mp3 와 목차(foley.js 의 CUT)를 쓴다
   python3 tools/snd/mk_foley.py <폴더>     귀로 들어 볼 wav 도 같이 쓴다
   부딪히는 소리는 물건마다 정해진 몇 개의 울림(모드)이 빨리 사라지는 모양, 긁는 소리는 굵기가 다른 알갱이의 연속으로 만든다. 분필과 펜의 시각은 그림에 글씨가 쓰이는 시각(tools/plate/plates.js 의 STROKE)과 같다"""
import sys, os, re, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; R = np.random.default_rng(1952); PRE = .06            # 조각마다 앞에 붙이는 무음(mp3 가 앞을 뭉개는 몫)
sec = lambda t: int(round(t * SR)); T = lambda n: np.arange(n) / SR
def band(x, lo, hi, n=2): return sosfilt(butter(n, [lo, min(hi, SR * .48)], 'band', fs=SR, output='sos'), x)
def low(x, f, n=2): return sosfilt(butter(n, f, 'low', fs=SR, output='sos'), x)
def high(x, f, n=2): return sosfilt(butter(n, f, 'high', fs=SR, output='sos'), x)
noise = lambda n: R.standard_normal(n)
def add(x, y, t, v=1.):
    i = sec(t); j = max(0, -i); n = min(len(y) - j, len(x) - i - j)
    if n > 0: x[i + j:i + j + n] += y[j:j + n] * v
"""모드의 울림. [(Hz, 사라지는 시간 ms, 세기)…]. 앞머리에 부딪히는 잡음을 조금"""
def knock(modes, click=.5, dur=.12, wob=.03):
    n = sec(dur); t = T(n); y = np.zeros(n)
    for f, d, a in modes: y += a * R.uniform(.8, 1.2) * np.sin(2 * np.pi * f * R.uniform(1 - wob, 1 + wob) * t + R.uniform(0, 6.28)) * np.exp(-t / (d * .001))
    y *= np.minimum(1, t / .0004); c = noise(sec(.004)) * np.exp(-T(sec(.004)) / .0009); y[:len(c)] += band(np.r_[c, np.zeros(400)], 900, 9000)[:len(c)] * click; return y
"""방의 울림. 벽까지의 짧은 되돌아옴 몇 개와, 뒤에 남는 잔향"""
def room(sec_, first, bright, seed):
    q = np.random.default_rng(seed); n = sec(sec_ * 1.6); t = T(n); h = q.standard_normal((n, 2)) * np.exp(-6.9 * t / sec_)[:, None] * .050; h = np.stack([low(h[:, i], bright) for i in (0, 1)], 1); h[:sec(first)] = 0
    for k in range(9): i = sec(first * (.6 + .55 * k) + q.uniform(0, .002)); h[i] += q.uniform(.12, .34, 2) * q.choice([-1, 1], 2) * .88 ** k
    return h
def place(x, h, wet=1., dry=1., pan=0.):                             # 마른 소리를 방 안에 놓는다. 스테레오로
    a = (pan + 1) * np.pi / 4; d = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2 * dry; w = np.stack([fftconvolve(x, h[:, i])[:len(x)] for i in (0, 1)], 1); return d + w * wet
"""고르게 이어지는 테두리. 끝의 f 초를 앞에 겹쳐서 이음매를 없앤다"""
def ring(x, L, f=.25): n, k = sec(L), sec(f); y = x[:n].copy(); w = np.linspace(0, 1, k)[:, None] ** .5; y[:k] = x[:k] * w + x[n:n + k] * w[::-1]; return y

# ---------- 영사기. 1초에 16칸 ----------
def gate(rate):                                                       # rate(t): 그때의 칸/초. 톱니가 걸리고, 필름이 내려가고, 멈춘다
    n = len(rate); x = np.zeros(n + sec(.2)); ph = np.cumsum(rate) / SR; k0 = np.searchsorted(ph, np.arange(1, int(ph[-1]) + 1))
    for i in k0:
        r = rate[i] / 16; v = (.25 + .75 * r) * R.uniform(.82, 1.12); t = i / SR + R.normal(0, .0006); g = 1 / max(.3, r)
        add(x, knock([(2150, 2.6, .5), (3400, 1.8, .42), (5300, 1.2, .30), (740, 9, .34), (420, 14, .20)], .6, .06), t, v)
        add(x, knock([(1480, 3.2, .42), (2650, 2.0, .30), (480, 13, .40), (300, 18, .30)], .35, .07), t + .021 * g, v * .78)
        s = noise(sec(.013)) * np.hanning(sec(.013)); add(x, band(np.r_[s, np.zeros(300)], 1300, 5600), t + .005 * g, v * .20); add(x, band(np.r_[s[::-1], np.zeros(300)], 2600, 8200), t + .037 * g, v * .07)
    return x[:n]
def motor(rate):                                                      # 전동기의 웅웅거림과 톱니바퀴의 가는 소리
    n = len(rate); r = rate / 16; w = 1 + .004 * low(noise(n), 3) * 60; ph = 2 * np.pi * np.cumsum(98 * r * w) / SR; y = sum(a * np.sin(ph * k + p) for k, a, p in ((1, .30, 0), (2, .34, 1), (3, .16, 2), (6, .055, .4), (9, .030, 1.9), (13, .014, 1))); am = 1 + .22 * np.sin(2 * np.pi * np.cumsum(rate) / SR); b = band(noise(n), 380, 1900) * .15 + band(noise(n), 2400, 6400) * .030; return (y * .20 + b * am) * r ** 1.3
PROJ = room(.34, .006, 5200, 7)
def projector(rate): return place(gate(rate) * .42 + motor(rate) * .60, PROJ, .85, .62, -.18)
run = projector(np.full(sec(4.6), 16.)); LOOP_L = 4.0
up = 16 * (1 - np.exp(-T(sec(.80)) / .15)); start = projector(np.r_[up, np.full(sec(.2), 16.)])[:sec(.80)]
start = np.r_[place(np.r_[knock([(620, 9, .5), (1500, 4, .5), (3100, 2, .3), (210, 22, .5)], .7, .08), np.zeros(sec(.72))], PROJ, .9, .7, -.18)][:sec(.80)] * .55 + start
def tail():                                                           # 필름이 다 지나가고, 끝이 릴에서 펄럭이다가, 꺼진다
    n = sec(1.75); t = T(n); rate = np.where(t < 1.02, 16., 16 * np.exp(-(t - 1.02) / .17)); x = gate(rate) * .30 + motor(rate) * .62; q = .05; k = 0
    while q < 1.32: v = 1 if q < 1.02 else np.exp(-(q - 1.02) / .2); add(x, knock([(190, 24, .5), (520, 10, .4), (1250, 4, .5), (2900, 2, .4)], 1.4, .09), q, .55 * v * R.uniform(.8, 1.1)); s = noise(sec(.055)) * np.exp(-T(sec(.055)) / .016) * (1 + .8 * np.sin(2 * np.pi * 70 * T(sec(.055)))); add(x, band(np.r_[s, np.zeros(500)], 900, 7200), q + .004, .16 * v); q += .305 if q < 1.02 else .36 + .12 * k; k += q > 1.02
    x += place(np.r_[np.zeros(sec(1.02)), knock([(560, 9, .5), (1400, 4, .5), (2900, 2, .3), (230, 20, .4)], .7, .08), np.zeros(n)][:n], PROJ, 0, 1)[:, 0] * .30; return place(x, PROJ, .85, .62, -.18)

# ---------- 전등 스위치 ----------
ROOM = room(.62, .009, 4200, 21)
def lamp(): x = np.zeros(sec(.7)); add(x, knock([(930, 5, .5), (1760, 3.4, .6), (3050, 2, .5), (4600, 1.3, .3), (260, 20, .4)], .9, .09), .0, .7); add(x, knock([(780, 7, .6), (1500, 4, .6), (2500, 2.4, .4), (190, 28, .6)], .8, .10), .017, 1.); return place(x, ROOM, .9, .75, .35)

# ---------- 긁는 소리 ----------
"""한 획. a 부터 b 까지. 알갱이의 굵기, 두께는 재료마다. 손은 획의 처음과 끝, 꺾이는 데(corner)에서 느려지고, 느려지면 소리가 작아지고 어두워진다"""
def stroke(L, spec, grain, body, tap, corner=()):
    n = sec(L); q = T(n); v = (.30 + .70 * np.sin(np.pi * np.clip(q / L, 0, 1)) ** .75)
    for c in corner: v = v * (1 - .72 * np.exp(-((q - c) / .026) ** 2))
    m = n + 4096; big = low(noise(m), 13, 1)[4096:]; big = 1 + .38 * big / (big.std() + 1e-9); mid = np.abs(low(noise(m), grain[1] * .28, 1)[4096:]); fine = np.abs(low(noise(m), grain[1], 1)[4096:]); g = (.45 * mid / mid.mean() + .55 * fine / fine.mean()); e = np.minimum(1, q / .006) * np.minimum(1, (L - q) / .014) * v * np.clip(big, .25, 1.9) * (.16 + .84 * np.clip(g, 0, 3.2) ** grain[0]); w = noise(n); y = sum(a * band(w, lo, hi) * (v ** (i * .8)) for i, (lo, hi, a) in enumerate(spec)); y = y * e; r = sum(a * band(w * e, lo, hi) for lo, hi, a in body); z = np.zeros(n + sec(.2)); z[:n] = y + r; add(z, tap(), 0, 1.); add(z, tap(), max(0, L - .004), .16); return z
def write(strokes, total, k):
    x = np.zeros(sec(total) + sec(.4))
    for a, b, *c in strokes: add(x, stroke(b - a, **k, corner=c[0] if c else ()), a, R.uniform(.80, 1.12))
    return x[:sec(total)]
CHALK = dict(spec=[(900, 2100, .60), (2100, 4300, .66), (4300, 9000, .30)], grain=(1.25, 190), body=[(160, 420, .40), (420, 850, .22)], tap=lambda: knock([(165, 34, 1.25), (248, 27, .95), (395, 16, .75), (640, 9, .55), (1250, 5, .40), (2300, 2.5, .34)], .95, .16))
NIB = dict(spec=[(1900, 3900, .34), (3900, 7600, .60), (7600, 12500, .26)], grain=(1.7, 300), body=[(210, 520, .24)], tap=lambda: knock([(230, 14, .20), (1350, 3, .10), (3900, 1.4, .16)], .30, .07))
"""획의 시작, 끝, 꺾이는 시각. STROKE 의 점에서 재서 적었다"""
S_CHALK = [(0, .24), (.36, .90, (.13, .33)), (1.02, 1.30), (1.48, 1.90, (.19,)), (2.00, 2.28), (2.60, 2.92)]; S_PEN = [(0, .34), (.46, 1.66, (.23, .52, .74, .98)), (1.98, 3.16, (.22, .48, .68, .92)), (3.30, 3.64), (3.78, 4.06), (4.18, 4.96, (.21, .46))]
"""다른 칸을 쓰는 소리. 획, 글자, 낱말 사이를 두고 이어 간다"""
def lines(total):
    q, L = 0., []
    while q < total - .3:
        for _ in range(R.integers(3, 7)):                                # 낱말
            for _ in range(R.integers(2, 5)): d = R.uniform(.07, .24); L.append((q, q + d)); q += d + R.uniform(.045, .10)
            q += R.uniform(.05, .13)
        q += R.uniform(.24, .55)
    return [(a, b) for a, b in L if b < total]
DESK = room(.42, .005, 5600, 33)
chalk = place(write(S_CHALK, 3.3, CHALK), ROOM, .95, .80, .10)
pen_ = np.zeros(sec(14.4)); pen_[:sec(8.0)] += write(lines(7.75), 8.0, NIB) * np.interp(T(sec(8.0)), [0, .4, 7, 8], [.62, .72, .80, .80]); w = write(S_PEN, 5.2, NIB); pen_[sec(8.7):sec(8.7) + len(w)] += w; add(pen_, knock([(410, 16, .6), (980, 7, .4), (2300, 3, .3), (170, 30, .5)], .5, .12), 14.12, .24); pen = place(pen_, DESK, .75, .85, .12)
"""방의 조용한 소리. 난로와 창밖의 바람"""
def hush(): n = sec(6.6); w = low(noise(n), 700) * .30 + band(noise(n), 210, 520) * (1 + .7 * np.sin(2 * np.pi * T(n) / 3.3 + 1)) * .16 + np.sin(2 * np.pi * 100 * T(n)) * .010; x = np.stack([w, np.roll(w, 900) * .6 + low(noise(n), 700) * .18], 1); return x

OUT = {'start': (start, 0), 'run': (ring(np.asarray(run), LOOP_L), LOOP_L), 'tail': (tail(), 0), 'lamp': (lamp(), 0), 'chalk': (chalk, 0), 'pen': (pen, 0), 'hush': (ring(hush(), 6.0, .5), 6.0)}
"""눈 밟는 소리. 눈 알갱이가 눌려 부서지는 잔 소리가 두 번(뒤꿈치, 앞꿈치) 몰리고, 밑에 둔한 울림이 조금. 여섯 걸음을 .34초 칸에 하나씩"""
STEP = .34
def snow():
    x = np.zeros(sec(STEP * 6) + sec(.1))
    for k in range(6):
        a, b = R.uniform(.030, .045), R.uniform(.120, .150); t = np.r_[a + R.normal(0, .017, 130), b + R.normal(0, .024, 95)]; t = t[(t > .004) & (t < .24)]
        for q in t: m = sec(.016); g = noise(m) * np.exp(-T(m) / R.uniform(.0009, .0034)); f = np.exp(R.normal(np.log(2100), .42)); add(x, band(np.r_[g, np.zeros(200)], max(420, f * .62), f * 1.7), k * STEP + q, np.exp(R.normal(-.5, .75)) * R.uniform(.8, 1.1))
        n = sec(.22); e = np.exp(-((T(n) - .045) / .020) ** 2) + .55 * np.exp(-((T(n) - .140) / .028) ** 2); add(x, band(noise(n), 90, 260) * e, k * STEP, 2.4); add(x, band(noise(n), 500, 2600) * e, k * STEP, .8)
    return np.stack([x, x], 1)[:sec(STEP * 6)]
OUT['snow'] = (snow(), 0)
GAIN = {'start': .55, 'run': .55, 'tail': .62, 'lamp': .60, 'chalk': .62, 'pen': .34, 'hush': .10, 'snow': .50}
if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..'); blob, cut = b'', []
    for k, (x, L) in OUT.items():
        x = np.asarray(x, np.float64); x = np.stack([high(x[:, i], 45) for i in (0, 1)], 1); x = x / np.abs(x).max() * GAIN[k]
        if L: x = np.vstack([x[-sec(PRE):], x, x[:sec(.12)]])                   # 고리는 앞뒤로 조금 더 이어 두고, 가운데만 돈다
        else: x[-sec(.05):] *= np.linspace(1, 0, sec(.05))[:, None]; x = np.vstack([np.zeros((sec(PRE), 2)), x])
        if len(sys.argv) > 1:
            os.makedirs(sys.argv[1], exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', f'{sys.argv[1]}/{k}.wav'], input=x.astype(np.float32).tobytes(), check=True)
        b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', '-joint_stereo', '1', '-write_xing', '0', '-id3v2_version', '0', '-write_id3v1', '0', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
        d = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', '-', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], input=b, capture_output=True).stdout, np.float32).reshape(-1, 2).sum(1)
        n = min(len(d), len(x)) ; m = min(n, sec(1.2)); c = fftconvolve(d[:m + 4000], x[:m].sum(1)[::-1]); lag = int(np.argmax(np.abs(c))) - (m - 1); at = lag / SR + PRE       # 풀었을 때 밀린 만큼을 재서 적는다
        cut.append(f"{k}: [{len(blob)}, {len(b)}, {at:.4f}, {L or round(len(x) / SR - PRE, 3)}]"); blob += b
    open(os.path.join(root, 'war', 'foley.mp3'), 'wb').write(blob); p = os.path.join(root, 'foley.js'); s = open(p, encoding='utf-8').read(); s2 = re.sub(r'const CUT = \{[^\n]*\};', 'const CUT = { ' + ', '.join(cut) + ' };', s); open(p, 'w', encoding='utf-8').write(s2); print(len(blob), cut)
