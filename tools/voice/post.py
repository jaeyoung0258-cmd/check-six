"""후시녹음 뒤의 손질. 고른 녹음(24kHz)을 영화의 세 가지 소리로 바꾼다
  talk    이야기. 마이크 바로 앞의 마른 목소리
  room    브리핑. 천막과 격납고의 짧은 울림
  mask    내가 모는 비행기 안. 산소마스크 속 목소리
  radio   남의 비행기와 관제소. 헤드폰으로 듣는 무전. 누르는 동안 상대 조종석의 엔진 소리가 같이 들린다
한 줄의 크기는 말하는 동안을 재서 맞추고, 고함은 조금 크게, 혼잣말은 조금 작게 남긴다"""
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, iirpeak, iirfilter, lfilter, resample_poly, fftconvolve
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
def colour(y, r):
    e, n = np.sqrt((y[:len(y) // int(r * .02) * int(r * .02)].reshape(-1, int(r * .02)) ** 2).mean(1)), int(r * .02); y = y[:len(e) * n][np.repeat(e > e.max() * .1, n)]; w = 2048; k = len(y) // w
    if k < 2: return None
    P = (np.abs(np.fft.rfft(y[:k * w].reshape(k, w) * np.hanning(w), axis=1)) ** 2).mean(0); f = np.fft.rfftfreq(w, 1 / r); b = np.array([10 * np.log10(P[(f >= c / 2 ** (1 / 6)) & (f < c * 2 ** (1 / 6))].sum() + 1e-12) for c in BAND]); return b - 10 * np.log10((10 ** (b / 10)).sum()) + 10 * np.log10((10 ** (PLAIN / 10)).sum()) - PLAIN
def curve(ys, r, k=.6, most=5):
    B = [b for b in (colour(y, r) for y in ys) if b is not None]; b = np.mean(B, 0); b = np.convolve(np.pad(b, 1, 'edge'), [.25, .5, .25], 'valid'); return np.clip(-b * k, -most, most)
def paint(y, c, r):
    from scipy.signal import firwin2
    f = np.concatenate([[0, 90], BAND, [r / 2]]); g = np.concatenate([[c[0], c[0]], c, [c[-1]]]); h = firwin2(1025, f, lin(g), fs=r); return fftconvolve(y, h, 'same')
_IR = {}
def ir(kind):
    if kind in _IR: return _IR[kind]
    import pyroomacoustics as pra
    box, a, rt = {'tent': ([5.2, 4.2, 2.5], (1.0, 1.4), .24), 'hangar': ([22, 16, 7], (1.3, 1.8), 1.15), 'hut': ([6.5, 5, 2.7], (1.1, 1.5), .42)}[kind]; ab, mo = pra.inverse_sabine(rt, box); room = pra.ShoeBox(box, fs=R, materials=pra.Material(ab), max_order=min(mo, 28), air_absorption=True)
    c = np.array(box) * [.46, .42, 0]; room.add_source(list(c + [0, 0, 1.6])); room.add_microphone(list(c + [a[0], a[1] * .5, 1.45])); room.compute_rir(); h = room.rir[0][0]; k = int(np.argmax(np.abs(h))); h = h[max(0, k - 8):]; h = h / np.abs(h).max(); h[:int(R * .0012)] = 0; _IR[kind] = lp(h, 5200 if kind == 'tent' else 7500, 1); return _IR[kind]
def wet(y, kind, mix):
    h = ir(kind); w = fftconvolve(y, h); w = hp(w, 160, 1); o = np.zeros(len(w)); o[:len(y)] = y; k = np.sqrt((y ** 2).mean() / ((w[:len(y)] ** 2).mean() + 1e-12)); o += w * k * lin(mix); T = min(len(o), len(y) + int(R * (.5 if kind == 'hangar' else .16))); o = o[:T]; m = int(R * .14); o[-m:] *= np.linspace(1, 0, m) ** 1.5; return o
def bed(n, kind):      # 상대 조종석의 소리. 프로펠러는 날개가 공기를 치는 낮은 소리와 배음, 제트는 바람과 가는 휘파람
    t = np.arange(n) / R; w = 1 + .004 * np.cumsum(rng.normal(size=n)) / np.sqrt(R) * 6
    if kind == 'jet': y = bp(rng.normal(size=n), 180, 2600, 1) + .5 * bp(rng.normal(size=n), 60, 260, 1); ph = 2 * np.pi * np.cumsum(1180 * w) / R; y = y / y.std() + .10 * np.sin(ph) + .05 * np.sin(ph * 1.51)
    elif kind == 'desk': y = .5 * bp(rng.normal(size=n), 300, 3000, 1); y = y / y.std() * .5
    else:
        f = 86 if kind == 'merlin' else 64; ph = 2 * np.pi * np.cumsum(f * w) / R; y = sum(np.sin(ph * k + k * k) * a for k, a in ((1, .7), (2, 1), (3, .9), (4, .75), (5, .5), (6, .55), (8, .4), (9, .35), (12, .25))); y = y / y.std() + .75 * bp(rng.normal(size=n), 200, 2200, 1) / .25 * .25; y = y / y.std()
    return y / y.std()
def tighten(y, gap=.12, th=-25):      # 급한 말에서, 문장 사이의 빈틈을 줄인다. 숨소리도 같이 짧아진다
    e, n = frames(hp(y, 110), 5); on = db(e) > db(e.max()) + th; i = np.where(on)[0]
    if len(i) < 4: return y
    cut = [(a, b) for a, b in zip(i[:-1], i[1:]) if (b - a) * 5 > gap * 1000 + 35]; out, p = [], 0; m = int(R * .008)
    for a, b in cut: q0 = int((a + 1) * n + gap * .62 * R); q1 = int(b * n - gap * .38 * R); out.append(y[p:q0].copy()); p = q1
    out.append(y[p:].copy()); z = out[0]
    for w in out[1:]: f = np.linspace(0, 1, m); z = np.concatenate([z[:-m], z[-m:] * (1 - f) + w[:m] * f, w[m:]])
    return z
def push(y, to=-4.5, k=.7, most=7):      # 고함인데 힘이 덜 실린 녹음. 소리칠수록 커지는 1~5kHz 를 모자란 만큼 올린다
    n = int(R * .02); e = np.sqrt((y[:len(y) // n * n].reshape(-1, n) ** 2).mean(1)); z = y[:len(e) * n][np.repeat(e > e.max() * .1, n)]; P = np.abs(np.fft.rfft(z)) ** 2; f = np.fft.rfftfreq(len(z), 1 / R); q = lambda a, b: P[(f >= a) & (f < b)].sum() + 1e-12; g = np.clip((to - 10 * np.log10(q(1000, 4000) / q(100, 700))) * k, 0, most)
    return y if g < .5 else y + bpz(y, 1000, 5200, 1) * (lin(g) - 1)
def quick(y, k, r=24000):      # 높이는 두고 말만 k 배 빠르게. 한 배 반 아래에서는 알아듣는 정도가 그대로다
    import subprocess
    if k < 1.02: return y
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(r), '-ac', '1', '-i', '-', '-af', f'atempo={k:.3f}', '-f', 'f32le', '-'], input=y.astype('f4').tobytes(), capture_output=True, check=True).stdout, 'f4').astype('f8')
def deep(y, k, r=24000):      # k 배 낮고 굵게. 테이프를 늦게 돌리듯 높이와 목통을 같이 낮추고, 느려진 만큼 말만 도로 빠르게 한다
    if k < 1.01: return y
    return quick(resample_poly(y, int(round(k * 200)), 200), k, r)
def growl(y, amt, r=24000, seed=3):      # 덜 걸걸한 목소리에 목 긁는 소리를 보탠다. 성대가 두 번, 세 번에 한 번씩 덜 붙는 것처럼 높이의 1/2, 1/3 로 흔들고 숨소리를 섞는다
    if amt < .05: return y
    import parselmouth
    f_ = lambda x, a, b, kind: sosfiltfilt(butter(2, [a, b] if kind == 'bp' else a, kind, fs=r, output='sos'), x); g = np.random.default_rng(seed); q = parselmouth.Sound(y, r).to_pitch_ac(time_step=.005, pitch_floor=60, pitch_ceiling=480); f = q.selected_array['frequency']; t = q.xs(); T = np.arange(len(y)) / r; v = f > 0
    if v.sum() < 5: return y
    f0 = np.interp(T, t[v], f[v]); on = f_(np.interp(T, t, v.astype(float)), 18, 0, 'lp').clip(0, 1); env = np.sqrt(f_(y ** 2, 22, 0, 'lp').clip(1e-12)); lv = (env / np.percentile(env, 92)).clip(0, 1.3); j = f_(g.normal(size=len(y)), 45, 0, 'lp'); j = j / j.std() * .5; w = f_(g.normal(size=len(y)), 4.5, 0, 'lp'); w = (1 + .55 * w / w.std()).clip(.1, 1.9)
    ph = 2 * np.pi * np.cumsum(f0) / r; m = np.cos(ph / 2 + j) + .55 * np.cos(ph / 3 + 1.1 + j * .7) + .35 * np.cos(2 * ph / 3 + .4); z = y + amt * on * w * (.35 + .75 * lv) * f_(f_(y, 260, 0, 'hp') * m, 180, 0, 'hp'); n = f_(g.normal(size=len(y)), 900, 7000, 'bp'); z = z + amt * .2 * n / n.std() * env * on * (.55 + .45 * np.cos(ph + 2.2)); p = np.abs(y).max(); return np.tanh(z * np.sqrt((y ** 2).mean() / (z ** 2).mean()) / p * 1.15) * p * .9
def close(y, gap, r=24000, th=-27):      # 한 줄 안에서 gap 초보다 긴 쉼을 gap 초로 줄인다. 머뭇거리는 숨은 남긴다
    n = int(r * .005); e = np.sqrt((hp24(y, r)[:len(y) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-14); on = db(e) > db(np.percentile(e, 98)) + th; i = np.where(on)[0]
    if len(i) < 4: return y
    out, p, m = [], 0, int(r * .01)
    for a, b in zip(i[:-1], i[1:]):
        if (b - a) * .005 > gap + .04: out.append(y[p:int((a + 1) * n + gap * .6 * r)].copy()); p = int(b * n - gap * .4 * r)
    out.append(y[p:].copy()); z = out[0]
    for w in out[1:]: f = np.linspace(0, 1, m); z = np.concatenate([z[:-m], z[-m:] * (1 - f) + w[:m] * f, w[m:]])
    return z
def hp24(y, r): return sosfiltfilt(butter(2, 110, 'hp', fs=r, output='sos'), y)
def talk(y, near=True):
    y = edge(up(y)); y = hp(y, 62); y = y * lin(-20 - loud(y)); y = even(y, -20, .45, 5); y = shelf(y, 170, 1.6, False); y = bell(y, 330, 1.1, -2.0); y = bell(y, 3400, .8, 1.8); y = ess(y); y = press(y, -21, 2.4, .35, .06); y = air(y); y = warm(y * lin(-18 - loud(y)), 1.2); return finish(y, -17.0, .62)
def room(y, kind='hut'):
    y = edge(up(y)); y = hp(y, 85); y = y * lin(-20 - loud(y)); y = even(y, -20, .4, 5); y = bell(y, 300, 1.0, -2.0); y = bell(y, 2900, .8, 2.0); y = ess(y); y = press(y, -21, 2.6, .4, .07); y = air(y, .22); y = wet(y, kind, {'tent': -15, 'hut': -13.5, 'hangar': -15.5}[kind]); return finish(y, -16.8, .62)
def mask(y, plane='merlin', gain=0, hot=0, flat=.5):
    y = edge(up(y), .03, .10); y = push(tighten(y)) if hot else y; y = hp(y, 75); y = y * lin(-20 - loud(y)); y = even(y, -20, flat, 7); d = int(R * .00062); z = y.copy(); z[d:] += .36 * y[:-d]; d = int(R * .0019); z[d:] += .14 * y[:-d]; z = bell(z, 170, .9, 2.0); z = bell(z, 880, 1.0, 2.5); z = bell(z, 2600, 1.0, 3.0); z = lp(z, 7000, 2); z = press(z, -22, 3.2, .5, .10); z = warm(z * lin(-14 - loud(z)), 1.4); b = bpz(bed(len(z), plane), 140, 3200, 1); z = z + b / b.std() * lin(loud(z) - 25); return finish(z, -16.2 + gain, .66)
def radio(y, plane='merlin', gain=0, far=.3, hot=0, lo=115, hi=6300, dirt=-12, eng=-32, hiss=-43, flat=.5):
    """또렷한 쪽(넓은 띠)에 찌그러진 쪽(좁은 띠)을 dirt dB 로 겹친다. 띠를 좁히거나 빠르기를 바꾸면 무전다워지는 대신 고함이 안 들린다(받아쓰기로 재면 95% 가 69% 로 떨어졌다)"""
    y = edge(up(y), .02, .06); y = push(tighten(y)) if hot else y; y = hp(y, 85); y = y * lin(-20 - loud(y)); y = even(y, -20, flat, 7); a, b = int(R * .075), int(R * .11); y = np.concatenate([np.zeros(a), y, np.zeros(b)])
    c = lp(bpz(y, lo, hi, 1), hi * 1.1, 3); c = bell(c, 190, .9, 2.5); c = bell(c, 420, 1.1, -1.5); c = bell(c, 1700, .9, 2.0); c = bell(c, 3000, 1.0, 2.6); c = c * lin(-20 - loud(c))
    d = int(R * .00055); z = y.copy(); z[d:] += .35 * y[:-d]; z = press(bpz(z, 380, 3300), -27, 5.5, .6, .05); z = bpz(warm(z * lin(-8 - loud(z)), 2.4), 320, 4200, 1); z = z * lin(-20 - loud(z) + dirt); y = press(c + z, -22, 3.0, .5, .08); y = y * lin(-18 - loud(y))
    e = bpz(bed(len(y), plane), 240, 3400); n = bp(rng.normal(size=len(y)), 500, 4600, 1); fl = lp(rng.normal(size=len(y)), 5, 1); fl = np.clip(1 + .5 * fl / fl.std(), .3, 2.2); q = (rng.random(len(y)) < 2.4 * (.4 + far) / R) * rng.normal(size=len(y)) * .32; y = y + e / e.std() * lin(-18 + eng - (10 if plane == 'desk' else 0)) + n / n.std() * fl * lin(-18 + hiss + 9 * far) + bp(q, 500, 3600, 1)
    p = int(R * .012); y[:p] *= np.linspace(0, 1, p); t = int(R * .05); s = bp(rng.normal(size=t), 700, 3800, 1); s = s / s.std() * np.linspace(1, .15, t) * lin(-25); y = np.concatenate([y, s]); y[-int(R * .006):] *= np.linspace(1, 0, int(R * .006)); return finish(y, -16.6 + gain, .66)
def up(y, r=24000):
    from math import gcd
    k = gcd(R, r); return resample_poly(y, R // k, r // k)
def finish(y, to, top): y = limit(y * lin(to - loud(y)), top); return limit(y * lin(np.clip(to - loud(y), -3, 3)), top)
