"""1번 뒤, 해 질 녘 비행장의 소리. 9기통 성형 발동기 석 대가 차례로 내려와 구르다가 멎는다. 바람, 무논의 개구리, 먼 소쩍새
   비행기가 다니는 길과 발동기가 도는 빠르기는 apron.js 의 PLAN 과 같다. 터지는 소리 하나하나를 그 시각에 놓고, 거리와 소리가 오는 시간을 계산한다
     land  셋이 내려와 앞의 둘이 멎기까지(셋째는 끝에 idle 로 넘긴다)   idle  셋째가 서서 낮게 도는 소리(고리)   shut  셋째가 멎는 소리   amb  바람과 개구리(고리)
   python3 tools/snd/mk_dusk.py [들어 볼 폴더]   war/dusk.mp3 와 foley.js 의 CUT4 를 쓴다"""
import sys, os, re, subprocess, math, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, lfilter
SR = 44100; R = np.random.default_rng(1944); SND = 341.; PRE = .06
sec = lambda s: int(round(s * SR)); T_ = lambda n: np.arange(n) / SR; nz = lambda n: R.standard_normal(n); sm = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); rms = lambda x: x / (np.sqrt(np.mean(np.asarray(x) ** 2)) + 1e-12)
bp = lambda x, a, b, o=2: sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x); lp = lambda x, a, o=2: sosfilt(butter(o, a, 'low', fs=SR, output='sos'), x); hp = lambda x, a, o=2: sosfilt(butter(o, a, 'high', fs=SR, output='sos'), x)
# ---------- apron.js 와 같은 길 ----------
PLAN = [dict(td=2.5, run=10.0, end=(7.3, 24.5), yaw=-15, hop=[], off=13.5), dict(td=6.1, run=9.9, end=(-8.7, 34), yaw=18, hop=[(0, 1.02, .46), (1.02, .66, .15), (1.68, .36, .045)], off=17.1), dict(td=9.6, run=10.2, end=(.7, 47), yaw=-5, hop=[(0, .52, .085)], off=1e9)]
V0, LANE, SWEEP = 20., 1.0, 62.
def left(P, t): D = V0 * P['run'] / 2.25; u = P['td'] - t; return np.where(u > 0, D + V0 * u + .30 * u * u, D * np.power(1 - np.clip(-u / P['run'], 0, 1), 2.25))
def side(P, r): D = V0 * P['run'] / 2.25; q = np.clip(r / SWEEP, 0, 1); m = math.tan(math.radians(P['yaw'])) * SWEEP; return (2 * q ** 3 - 3 * q * q + 1) * P['end'][0] - (q ** 3 - 2 * q * q + q) * m + (3 * q * q - 2 * q ** 3) * LANE - 17 * sm(0, 1, (r - D - 18) / 210)
def lift(P, t):
    u = P['td'] - t; h = np.where(u > 0, 1.75 * (u - 2.6 * (1 - np.exp(-np.maximum(u, 0) / 2.6))), 0.)
    for a, T, k in P['hop']: q = (-u - a) / T; h = np.where((q > 0) & (q < 1), 4 * k * q * (1 - q), h)
    return h
def turns(P, i, t): u = t - P['off']; b = 10.2 + 3.3 * sm(0, 1, (P['td'] - t) / 2.5) + .25 * np.sin(t * 2.1 + i * 2); return np.where(u < 0, b, np.maximum(0, b * np.exp(-np.maximum(u, 0) / .62) - .42 * np.maximum(u, 0)))
# ---------- 성형 9기통 ----------
"""배기관을 지난 폭발 하나. 낮은 울림 몇 개와, 앞에 짧은 바람 소리"""
def shot(n, f, q, g, tau=.0052, air=.55):
    t = T_(n); e = np.where(t < .0030, np.sin(np.pi * t / .0030) ** 2, 0) - .42 * np.where((t > .0030) & (t < .0085), np.sin(np.pi * (t - .0030) / .0055) ** 2, 0); y = np.zeros(n)
    for a, b, k in zip(f, q, g): w = math.pi * a / b; y += k * np.sin(2 * np.pi * a * t + .4) * np.exp(-w * t)
    y *= sm(0, .0022, t); x = bp(nz(n), 260, 2600, 1) * np.exp(-t / tau) * sm(0, .0008, t); return e * 1.5 + y + air * x
CYL = [1., .80, .95, .66, 1.08, .86, .92, .74, .97]; LATE = [0, .9, -.6, 1.4, .3, -1.1, .7, 0, -.4]
"""빛깔. 실제 발동기가 낮게 도는 녹음(snd/e_p51.mp3 의 lo)의 높낮이 균형에 맞춘다. 소리의 짜임은 그대로 두고, 대역마다의 크기만"""
def tone_of(x):
    from scipy.signal import welch
    F, P = welch(x, SR, nperseg=8192); g = np.geomspace(35, 9000, 48); L = [10 * np.log10(np.mean(P[(F >= a / 1.19) & (F < a * 1.19)]) + 1e-14) for a in g]; return g, np.convolve(np.pad(L, 2, 'edge'), [.1, .2, .4, .2, .1], 'valid')
def real_():
    b = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'snd', 'e_p51.mp3'), 'rb').read()[:23328]; x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=b, capture_output=True).stdout, np.float64 if 0 else np.float32).astype(np.float64); m = int(len(x) / .62); return np.interp(np.arange(m) * .62, np.arange(len(x)), x)      # 작은 발동기가 낮게 도는 만큼 늦춘다
EQ = None
def dye(x):
    global EQ
    from scipy.signal import firwin2
    if EQ is None: g, a = tone_of(real_()); _, b = tone_of(x); d = a - b; d -= np.interp(150, g, d); d = np.clip(d, -16, 30) - 5.5 * np.clip(np.log2(g / 2600), 0, 3); EQ = firwin2(2049, np.r_[0, g, SR / 2] / (SR / 2), 10 ** (np.r_[d[0], d, d[-1] - 30] / 20)); print('빛깔 맞춤', dict(zip(g.round()[::6].astype(int).tolist(), d.round(1)[::6].tolist())))
    return fftconvolve(x, EQ)[1024:1024 + len(x)]
"""발동기 한 대. t 는 그 발동기의 시각(초), w 는 1초에 도는 수. 켜져 있는 동안은 폭발, 꺼진 뒤에는 누르는 소리와 프로펠러 바람만"""
def radial(t0, t1, w_, fire, pop, seed):
    global R; keep = R; R = np.random.default_rng(seed); n = sec(t1 - t0); t = t0 + T_(n); w = w_(t); rev = np.cumsum(w) / SR; pad = sec(.30); ex = np.zeros(n + pad); me = np.zeros(n + pad); base = R.uniform(.96, 1.04)
    k = np.arange(int(np.ceil(rev[0] * 4.5)), int(rev[-1] * 4.5) + 1); at = np.interp(k / 4.5, rev, t); bank = [[shot(sec(.16), np.array([92, 178, 301, 468, 740]) * base * R.uniform(.95, 1.05), [2.6, 3.2, 3.6, 4.0, 4.4], np.array([.95, .62, .42, .24, .13]) * R.uniform(.8, 1.2, 5)) for _ in range(4)] for _ in range(9)]; lag_ = 0.
    for j, q in zip(k, at):
        c = int(j) % 9; on = fire(q); on = on if on >= 1 else on * (R.random() < on * 1.3); a = CYL[c] * (1 + .20 * R.standard_normal()) * on
        if on > .02 and R.random() < .055: a *= .16; lag_ = 1.
        elif lag_: a *= 1.38; lag_ = 0.
        s = sec(q - t0 + (LATE[c] + .5 * R.standard_normal()) * .0011)
        if a > .01 and 0 <= s < n: y = bank[c][R.integers(4)]; ex[s:s + len(y)] += y * a
        if on > .02 and R.random() < pop(q): m = sec(.20); y = shot(m, np.array([70, 128, 236, 410, 660]), [2.2, 2.6, 3, 3.4, 4], [1.3, 1.0, .6, .35, .2], .016, 1.1); s2 = s + sec(R.uniform(.010, .035)); ex[s2:s2 + m] += y[:max(0, min(m, len(ex) - s2))] * R.uniform(1.0, 1.7) if 0 <= s2 < n else 0
        # 밸브와 로커가 부딪는 잔 소리
        for d in (.0, R.uniform(.004, .009)):
            s3 = s + sec(d); m = sec(.006); v = np.interp(q, t, w)
            if 0 <= s3 < n and v > .3: me[s3:s3 + m] += nz(m) * np.exp(-T_(m) / .0011) * R.uniform(.4, 1.) * min(1, v / 6)
        # 꺼진 뒤 실린더가 누르는 소리
        if on < .5 and 0 <= s < n: v = float(np.interp(q, t, w)); m = sec(.050); ex[s:s + m] += (bp(nz(m), 130, 720, 1) * np.exp(-((T_(m) - .012) / .010) ** 2)) * .55 * min(1, v / 5) ** .8
    ex, me = ex[:n], me[:n]; ph = rev * 2 % 1; e = np.exp(-((ph - .5) / .16) ** 2); air = bp(nz(n), 170, 900, 1) * (.35 + e * 1.6) * (w / 10.2) ** 2.2 * .20; gear = np.sin(2 * np.pi * rev * 27) * .012 + np.sin(2 * np.pi * rev * 54 + 1) * .008; R = keep
    x = hp(ex, 38, 1); x = dye(np.tanh(x * .55) / .55); return x, bp(me, 1800, 7200, 1) * .34 + gear * np.minimum(1, w / 6) + air
"""카메라에서 듣는 소리로. 가까울수록 크고 또렷하다. 풀밭에 튄 소리가 조금 뒤따른다"""
def hear(x, p, t0, n):      # x 그 자리의 소리, p(t) 자리 (n,3), 듣는 시각은 0부터
    tt = T_(n); te = np.linspace(t0, t0 + len(x) / SR, 4000); P = p(te); r = np.linalg.norm(P - [0, .8, 0], axis=1); ta = te + r / SND; e = np.interp(tt, ta, te); r_ = np.interp(e, te, r); y = np.interp((e - t0) * SR, np.arange(len(x)), x, left=0, right=0); pan = np.interp(e, te, -P[:, 0] / np.maximum(r, 1)); return y, r_, pan
def blend(y, cut):      # 멀수록 높은 소리가 준다. 몇 단으로 걸러 두고 섞는다
    F = [700, 1500, 3200, 7000]; L = [lp(y, f, 1) for f in F] + [y]; g = np.array(F + [15000.]); u = np.interp(np.log(np.clip(cut, F[0], 15000)), np.log(g), np.arange(5)); i = np.clip(np.floor(u).astype(int), 0, 3); a = u - i; L = np.stack(L); j = np.arange(len(y)); return L[i, j] * (1 - a) + L[i + 1, j] * a
def spread(y, pan, w=.55): return np.stack([y * np.sqrt(np.clip(.5 - .5 * w * pan, 0, 1)), y * np.sqrt(np.clip(.5 + .5 * w * pan, 0, 1))], 1) * 1.41
room = None
def field(x):      # 넓은 풀밭. 먼 나무와 집에서 되돌아오는 소리가 아주 조금
    global room
    if room is None: m = sec(1.1); q = T_(m); room = np.stack([lp(nz(m), 1500, 1) * (np.exp(-q / .23) * sm(.05, .16, q) + .22 * np.exp(-((q - .66) / .05) ** 2)) for _ in (0, 1)], 1); room /= np.sqrt((room ** 2).sum(0))
    m = x.mean(1); return x + .085 * np.stack([fftconvolve(m, room[:, c])[:len(x)] for c in (0, 1)], 1)
def path(i, P):
    def p(t): r = left(P, t); return np.stack([side(P, r), 1.5 + lift(P, t), P['end'][1] + r], -1)
    return p
"""바퀴가 구르는 소리. 풀밭의 울퉁불퉁, 살과 버팀줄이 떠는 소리"""
def roll(i, P, n):
    t = T_(n); r = left(P, t); v = np.maximum(0, -np.gradient(r, t)); on = (t > P['td']) * (lift(P, t) < .02) * sm(.15, 3, v); s = -r; bump = np.interp(s, np.arange(-400, 2, .11), rms(np.convolve(nz(len(np.arange(-400, 2, .11))), np.hanning(7), 'same'))); g = np.maximum(0, bump) ** 1.3; g2 = lp(g, 40, 1); x = bp(nz(n), 55, 260, 1) * (.35 + 1.1 * g2) * on * (v / V0) ** .8 * 1.5 + bp(nz(n), 300, 1500, 1) * (.2 + .8 * g2) * on * (v / V0) * .34; q = P['td'] + .15
    hits = [(P['td'], 1.0)] + [(P['td'] + a + T, min(1., .35 + 1.6 * math.sqrt(h))) for a, T, h in P['hop']]
    while q < P['td'] + P['run'] * .93:
        vq = float(np.interp(q, t, v)); hits.append((q, .10 + .16 * R.random() * vq / V0)); q += R.exponential(.16 + 1.2 / max(vq, 1.5))
    for q, a in hits:      # 바퀴가 땅을 치고 버팀줄이 운다
        s = sec(q); m = sec(.42)
        if s + m > n: continue
        u = T_(m); y = np.sin(2 * np.pi * (74 - 60 * u) * u) * np.exp(-u / .055) * 1.7 + bp(nz(m), 120, 700, 1) * np.exp(-u / .030) * 1.3; y += sum(np.sin(2 * np.pi * f * u + R.uniform(0, 6)) * np.exp(-u / d) * k for f, d, k in ((R.uniform(310, 360), .060, .16), (R.uniform(620, 760), .085, .12), (R.uniform(1250, 1500), .110, .055), (R.uniform(2300, 2900), .070, .030))); x[s:s + m] += y * a * sm(0, .003, u)
    return x
# ---------- 바람, 개구리, 소쩍새 ----------
def ring(x, L, fade=.8): n, m = sec(L), sec(fade); y = x[:n].copy(); f = np.linspace(0, 1, m)[:, None]; y[:m] = y[:m] * np.sqrt(f) + x[n:n + m] * np.sqrt(1 - f); return y
def frogs(n, wrap):      # 청개구리와 참개구리. 먼 논에 여러 마리. 저마다 제 박자로 울고, 무리가 커졌다 작아진다
    out = np.zeros((n, 2)); t = T_(n); swell = lambda s: .55 + .45 * np.sin(2 * np.pi * t / wrap * R.integers(1, 3) + s)
    for k in range(13):
        tree = k % 3 != 2; f = R.uniform(1250, 1520) if tree else R.uniform(820, 1050); per = R.uniform(.26, .40) if tree else R.uniform(.9, 1.6); cnt = max(1, round(wrap / per)); per = wrap / cnt; d = R.uniform(.09, .14) if tree else R.uniform(.22, .34); pr = R.uniform(62, 88) if tree else R.uniform(38, 52); m = sec(d); u = T_(m); y = np.zeros(m)
        for h, g in ((1, .45), (2, 1.), (3, .30)) if tree else ((1, 1.), (2, .55), (3, .25)): y += g * np.sin(2 * np.pi * f * h * u * (1 + .02 * u / d) + R.uniform(0, 6))
        y *= (.5 + .5 * np.cos(2 * np.pi * pr * u + 3.14)) ** 1.5 * np.sin(np.pi * u / d) ** .7; x = np.zeros(n + m); ph = R.uniform(0, per); bout = R.uniform(0, 6.28); z = R.uniform(.35, 1.)
        for j in range(int(n / SR / per) + 1):
            q = ph + j * per + R.normal(0, .008); on = math.sin(2 * math.pi * q / wrap * 2 + bout) > -.35; s = sec(q)
            if on and 0 <= s < n: x[s:s + m] += y * z * R.uniform(.75, 1.05)
        x = x[:n] * swell(bout); pan = R.uniform(-.9, .9); out += spread(x, np.full(n, pan), .9) * .05
    m = sec(1.5); q = T_(m); ir = np.stack([bp(nz(m), 500, 3400, 1) * np.exp(-q / .30) for _ in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0)); w = np.stack([fftconvolve(out[:, c], ir[:, c])[:n] for c in (0, 1)], 1); return np.stack([lp(out[:, c] * .8 + w[:, c] * .6, 2600, 1) for c in (0, 1)], 1)
def owl(n, at):      # 소쩍새. 아주 멀다. 짧게 하나, 조금 높고 길게 하나
    x = np.zeros(n + SR)
    for q in at:
        for d, f0, f1, L, g in ((0, 790, 770, .11, .55), (.235, 905, 925, .13, .8), (.40, 880, 800, .34, 1.)): m = sec(L); u = T_(m) / L; f = f0 + (f1 - f0) * u + 5 * np.sin(2 * np.pi * 24 * T_(m)); y = np.sin(2 * np.pi * np.cumsum(f) / SR) + .06 * np.sin(4 * np.pi * np.cumsum(f) / SR); s = sec(q + d); x[s:s + m] += y * np.sin(np.pi * np.clip(u, 0, 1)) ** .55 * g
    m = sec(1.8); q = T_(m); y = []
    for c in (0, 1): ir = bp(nz(m), 400, 2400, 1) * np.exp(-q / .42); ir /= np.sqrt((ir ** 2).sum()); y.append(lp(x[:n] * .30 + fftconvolve(x, ir)[:n] * .9, 1900, 1))
    return np.stack(y, 1) * [.7, 1.15]
def ambient(L):
    n = sec(L + 1.); t = T_(n); b = .55 + .30 * np.sin(2 * np.pi * t / L) + .15 * np.sin(2 * np.pi * 3 * t / L + 1); w = np.stack([rms(bp(nz(n), 80, 380, 1)) * b * .30 + rms(bp(nz(n), 1300, 5200, 1)) * b ** 2 * .055 for _ in (0, 1)], 1); f = frogs(n, L); f *= .60 / np.sqrt(np.mean(f ** 2)); o = owl(n, (3.4, 5.35, 10.9)); o *= .26 / np.sqrt(np.mean(o[sec(3.4):sec(6)] ** 2)); return ring(w + f * .62 + o, L)
# ---------- 짜기 ----------
def make():
    LEN = 21.0; HAND = (20.0, 20.5); n = sec(LEN); out = np.zeros((n, 2)); LEAD = 1.2
    for i, P in enumerate(PLAN):
        w = lambda t: turns(P, i, t); popp = lambda q: .030 * float(sm(P['td'] + 2.2, P['td'] - 1, q)) + .0022; fire = lambda q: 1. if q < P['off'] else max(0., .85 * (1 - (q - P['off']) / .42)); a, b = radial(-LEAD, LEN, w, fire, popp, 77 + i); p = path(i, P)
        for x, g, f0 in ((a, 1., 420e3), (b, .85, 300e3)):
            y, r, pan = hear(x, p, -LEAD, n); y = blend(y, f0 / np.maximum(r, 20)); y *= 30 / np.maximum(r, 16) * (1 + .10 * np.sin(T_(n) * 1.9 + i))
            if i == 2: y = y * np.cos(np.pi / 2 * sm(*HAND, T_(n)))
            out += spread(y, pan)
        y, r, pan = hear(roll(i, P, n), p, 0., n); out += spread(blend(y, 330e3 / np.maximum(r, 20)) * 30 / np.maximum(r, 16), pan) * .42
    P = PLAN[2]; L = 5.0; still = lambda t: 10.2 + .22 * np.sin(2 * np.pi * np.asarray(t) / L) + .12 * np.sin(2 * np.pi * 3 * np.asarray(t) / L + 1); k = 30 / 47
    def far(a, b): y = blend(a, np.full(len(a), 420e3 / 47)) * k + blend(b, np.full(len(b), 300e3 / 47)) * k * .85; return spread(y, np.full(len(a), -.01))
    idle = far(*radial(0, L + 1., still, lambda q: 1., lambda q: .0022, 91)); TS = 3.4; shut = far(*radial(0, TS, lambda t: np.maximum(0, 10.2 * np.exp(-np.asarray(t) / .62) - .42 * np.asarray(t)), lambda q: 1. if q < .03 else max(0., .85 * (1 - q / .42)), lambda q: 0., 95)); s = sec(2.08); m = sec(.10); u = T_(m); shut[s:s + m] += (np.sin(2 * np.pi * 410 * u) * np.exp(-u / .018) * .07 + np.sin(2 * np.pi * 190 * u) * np.exp(-u / .022) * .10)[:, None]
    return {'land': (field(out), 0, 1.), 'idle': (ring(field(idle), L, .6), L, 1.), 'shut': (field(shut), 0, 1.), 'amb': (ambient(16.), 16., .026)}
if __name__ == '__main__':
    X = make(); pk = np.abs(X['land'][0]).max(); here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..'); blob, cut = b'', []
    for k, (x, L, g) in X.items():
        x = np.stack([hp(x[:, c], 32) for c in (0, 1)], 1) if not L else x; x = x / pk * .92 if k != 'amb' else x / np.sqrt(np.mean(x ** 2)) * g; x = np.tanh(x * 1.2) / math.tanh(1.2)
        if len(sys.argv) > 1: os.makedirs(sys.argv[1], exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', f'{sys.argv[1]}/{k}.wav'], input=x.astype(np.float32).tobytes(), check=True)
        if L: x = np.vstack([x[-sec(PRE):], x, x[:sec(.12)]])
        else: x[:sec(.01)] *= np.linspace(0, 1, sec(.01))[:, None] if k == 'land' else 1; x[-sec(.08):] *= np.linspace(1, 0, sec(.08))[:, None]; x = np.vstack([np.zeros((sec(PRE), 2)), x])
        b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k' if k != 'amb' else '80k', '-joint_stereo', '1', '-write_xing', '0', '-id3v2_version', '0', '-write_id3v1', '0', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
        d = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'mp3', '-i', '-', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], input=b, capture_output=True).stdout, np.float32).reshape(-1, 2).sum(1); m = min(len(d), len(x), sec(3.0)); c = fftconvolve(d[:m + 4000], x[:m].sum(1)[::-1]); lag = int(np.argmax(np.abs(c))) - (m - 1); at = lag / SR + PRE
        cut.append(f"{k}: [{len(blob)}, {len(b)}, {at:.4f}, {L or round(len(x) / SR - PRE, 3)}]"); blob += b; e = lambda a, b_: round(20 * math.log10(np.sqrt(np.mean(x[sec(a):sec(b_)] ** 2)) + 1e-9), 1); print(k, round(len(x) / SR, 2), '초 크기', [e(a, a + 1) for a in range(int(len(x) / SR))])
    open(os.path.join(root, 'war', 'dusk.mp3'), 'wb').write(blob); p = os.path.join(root, 'foley.js'); s = open(p, encoding='utf-8').read(); s = re.sub(r'const CUT4 = \{[^\n]*\};', 'const CUT4 = { ' + ', '.join(cut) + ' };', s); open(p, 'w', encoding='utf-8').write(s); print(len(blob) // 1024, 'KB', cut)
