# 끝. 필름과 이름이 나오는 동안의 곡. 싸움의 주제를 느리게, 처음은 피아노 하나로, 가운데는 현과 합창으로, 마지막에 다시 피아노 하나로
#   python3 tools/snd/song_end.py 나올 폴더 [게임 폴더]    sso/ 의 녹음이 있는 곳(work/snd 의 위)에서 돌린다. 게임 폴더를 주면 war/roll.mp3 와 score.js 의 ROLL 을 쓴다
import sys, os, re, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); OUT_ = sys.argv[1]; GAME = sys.argv[2] if len(sys.argv) > 2 else ''
src = open(HERE + '/mk_score.py', encoding='utf-8').read(); head = src[:src.index("exec(open(os.path.join(os.path.dirname")]; tail_ = src[src.index('# ---------- 仕上げ'):src.index('TARGET={')]
sys.argv = [sys.argv[0], OUT_]; exec(head); exec(tail_)
P.update(harp='Concert Harp', pno='Grand Piano/Grand Piano', cel='Percussion/Celeste')
PAN.update(harp=-.30, cel=-.34)
GAIN.update(dict(vn1=11.5, vn2=10, va=7.5, vc=9, cb=9, vn1t=8, vn2t=8, hn=9.5, hnm=9, tb=8, tbm=9, tp=10, tu=8, ch=13, chl=9, timp=11, drum=9, cym=8, harp=12, cel=12, pno=20))
WET.update(dict(vn1=.50, vn2=.50, va=.46, vc=.42, cb=.30, hn=.58, tb=.44, tbm=.42, tp=.50, tu=.34, ch=.74, chl=.70, timp=.46, drum=.36, cym=.40, harp=.42, cel=.55, pno=.34))
LO.update(dict(cb=34, vc=60, tu=36, drum=26, timp=40, vn1=190, vn2=180, ch=110, chl=110, cym=300, tp=170, hn=90, va=120, harp=60, cel=250, pno=40))
SHELF.update(dict(vn1=(4200, 1.5), vn2=(4200, 1.), chl=(2600, 4), ch=(2600, 4), timp=(1500, 3), harp=(3000, 3), drum=(1800, 6)))
Bt = 60 / 70.; S = Song(24, Bt, 7.0)
CH = {'D': ('d2', 'd3 a3 d4 f#4 a4 d5', ('d3', 'a3', 'f#4')), 'A/C#': ('c#2', 'c#3 a3 c#4 e4 a4 c#5', ('c#3', 'a3', 'e4')), 'Bm': ('b1', 'b2 f#3 b3 d4 f#4 b4', ('b2', 'f#3', 'd4')), 'G': ('g1', 'g2 d3 b3 d4 g4 b4', ('g2', 'd3', 'b3')), 'D/F#': ('f#1', 'f#2 d3 a3 d4 f#4 a4', ('f#2', 'd3', 'a3')), 'Em7': ('e2', 'e3 b3 d4 g4 b4 d5', ('e3', 'g3', 'd4')), 'Asus': ('a1', 'a2 e3 a3 d4 e4 a4', ('a2', 'e3', 'd4')), 'A': ('a1', 'a2 e3 a3 c#4 e4 a4', ('a2', 'e3', 'c#4')), 'F#m/A': ('a1', 'a2 f#3 a3 c#4 f#4 a4', ('a2', 'f#3', 'c#4')), 'Gm/Bb': ('a#1', 'a#2 d3 g3 a#3 d4 g4', ('a#2', 'd3', 'g3')), 'D/A': ('a1', 'a2 d3 f#3 a3 d4 f#4', ('a2', 'f#3', 'd4'))}
PROG_ = ['D', 'A/C#', 'Bm', 'G', 'D/F#', 'Em7', 'Asus', 'A'] * 2 + ['Bm', 'F#m/A', 'G', 'Gm/Bb', 'D/A', 'A', 'D', 'D']
TH = ['a3:1 d4:1.5 e4:.5 f#4:1', 'a4:3 g4:.5 f#4:.5', 'f#4:1 e4:1 d4:1 f#4:1', 'b4:3 a4:.5 g4:.5', 'a4:2 f#4:1 a4:1', 'g4:1.5 f#4:.5 e4:2', 'd4:1 e4:1 g4:1 f#4:1', 'e4:4']
up = lambda x, n: ' '.join((w if w[0] == 'r' else f'{m(w.split(":")[0]) + n}#:{w.split(":")[1]}') for w in x.split())
def line(k, b, x, v, tr=0, leg=1.03, hum=.012): S.line(k, b, x, v, leg, tr, hum)
def harp(b, v, full=False):      # 여덟 개의 음을 굴린다. 오르고 내려온다
    A = CH[PROG_[b]][1].split(); q = [0, 1, 2, 3, 4, 3, 2, 1] if not full else [0, 2, 3, 4, 5, 4, 3, 2]
    for i, j in enumerate(q): S.note('harp', b * 4 + i * .5, 2.2, A[j], v + (12 if i == 0 else 4 if i == 4 else 0) - (0 if i % 2 == 0 else 6), .010)
def bed(b, v, ks=('vc', 'va'), d=4.08):
    r, _, T_ = CH[PROG_[b]]; r = m(r); r = r + 12 if r < 28 else r; S.note('cb', b * 4, d, r, v, .012)
    for p in T_[:1]: S.note(ks[0], b * 4, d, p, v, .012)
    for p in T_[1:]: S.note(ks[1], b * 4, d, p, v - 4, .012)
# 1. 피아노 하나. 왼손은 여덟 음을 천천히 굴리고, 오른손이 주제를 낸다. 둘째 줄부터 현과 호른이 아주 작게 깔린다
def hand(b, v, tops=None):      # 왼손
    A = CH[PROG_[b]][1].split(); q = [0, 1, 2, 3, 4, 3, 2, 1]
    for i, j in enumerate(q): S.note('pno', b * 4 + i * .5, 1.9 if i else 3.9, A[j], v + (9 if i == 0 else 2 if i == 4 else 0) - (0 if i % 2 == 0 else 7), .012)
def song(b, x, v, k='pno'):      # 오른손. 긴 음에는 한 옥타브 아래를 살짝 겹친다
    t = b * 4
    for w in x.split():
        n, d = w.split(':'); d = float(d); S.note(k, t, d * 1.05, m(n) + 12, v + (5 if d >= 2 else 0), .013); (S.note(k, t + .012, d * 1.05, m(n), v - 22, .013) if d >= 1.5 else None); t += d
for b in range(8): hand(b, 40 + b * 1.6)
for i, x in enumerate(TH): song(i, x, 66 + i * 1.2)
for b in range(2, 8): bed(b, 38 + b * 4)
for i in range(4, 8): line('hn', i, TH[i], 54 + (i - 4) * 5, 0, 1.03)
for b, ps in ((5, 'g5'), (6, 'a5'), (7, 'a5')): S.note('vn1', b * 4, 4.1, ps, 42 + (b - 4) * 8, .015); S.note('vn2', b * 4, 4.1, m(ps) - 12, 42 + (b - 4) * 8, .015)
# 2. 현이 주제를 이어받고, 합창과 금관이 아래에서 받친다
S.fx += [(boom(Bt * 32, 72, 30, 2.0, .20, 80), .55, .3), (rise(Bt * 29.5, Bt * 32, 7000, 81), .28, .6), (boom(Bt * 48, 76, 29, 2.2, .28, 82), .70, .3), (rise(Bt * 45, Bt * 48, 8000, 83), .36, .6)]
for i in range(8):
    b = 8 + i; g = i / 7; harp(b, 72 + i * 3, True); bed(b, 78 + i * 3); x = TH[i]; line('vn1', b, x, 92 + i * 3, 12); line('vn2', b, x, 86 + i * 3, 0); line('hn', b, ('f#3:4', 'e4:4', 'd4:2 c#4:2', 'd4:2 g4:2', 'f#4:4', 'e4:2 d4:2', 'd4:4', 'c#4:2 e4:2')[i], 84 + i * 3); T_ = CH[PROG_[b]][2]
    for p in T_: S.note('ch', b * 4, 4.12, m(p) + (12 if m(p) < 50 else 0), 74 + i * 4, .02)
    if i >= 2: S.note('tb', b * 4, 4.0, T_[1], 62 + i * 5, .014); S.note('tb', b * 4, 4.0, T_[2], 62 + i * 5, .014)
    if i >= 4: line('tp', b, x, 78 + (i - 4) * 7); S.note('tu', b * 4, 4.0, m(CH[PROG_[b]][0]) + 12, 70 + i * 4, .012); line('chl', b, x, 84 + (i - 4) * 6, 12)
    r = m(CH[PROG_[b]][0]) + 12
    while r > 50: r -= 12
    S.note('timp', b * 4, 1.4, r, 64 + i * 5, .004); (S.note('timp', b * 4 + 2.5, .8, r, 52 + i * 5, .004) if i >= 4 else None)
    if i >= 4: S.note('drum', b * 4, 1.5, 'c3', 58 + i * 4, .004)
S.note('cym', 32, 6, 'g3', 86, .002); S.note('cym', 48, 6, 'g3', 100, .002)
for i in range(14): S.note('timp', 60.5 + i * .25, .3, 'a2', 40 + i * 4.6, .004)
# 3. 꼭대기. 주제의 머리를 한 번 더, 화음을 바꿔 가며
S.fx += [(boom(Bt * 64, 80, 28, 2.6, .35, 84), .85, .35), (rise(Bt * 60.5, Bt * 64, 8800, 85), .48, .6)]; S.note('cym', 64, 7, 'g3', 116, .002); S.note('cym', 72, 6, 'g3', 90, .002)
HI = ['b3:1 d4:1.5 e4:.5 f#4:1', 'c#5:3 b4:.5 a4:.5', 'b4:1.5 a4:.5 g4:1 b4:1', 'a#4:1 g4:1 d5:2']
for i in range(4):
    b = 16 + i; v = (118, 116, 112, 100)[i]; harp(b, 92 - i * 6, True); bed(b, v - 8); x = HI[i]; T_ = CH[PROG_[b]][2]; line('vn1', b, x, v, 12); line('vn2', b, x, v - 6, 0); line('hn', b, x, v - 4); (line('tp', b, x, v - 10) if i < 3 else None); line('chl', b, x, v - 2, 12); (line('vcm', b, x, v - 14, 0) if i < 2 else None)
    for p in T_: S.note('ch', b * 4, 4.12, m(p) + (12 if m(p) < 50 else 0), v - 8, .02); (S.note('tb', b * 4, 4.0, m(p), v - 16, .014) if i < 3 else None)
    S.note('tu', b * 4, 4.0, m(CH[PROG_[b]][0]) + 12, v - 18, .012); r = m(CH[PROG_[b]][0]) + 12
    while r > 50: r -= 12
    S.note('timp', b * 4, 1.6, r, v - 12, .004); S.note('drum', b * 4, 1.5, 'c3', v - 22, .004)
# 4. 가라앉고, 처음의 네 음을 호른이 한 번 더. 끝은 D
harp(20, 60); bed(20, 74); line('vn1', 20, 'f#5:4', 72, 0); line('vn2', 20, 'd5:4', 68, 0); hand(21, 50); bed(21, 58); line('vn1', 21, 'e5:4', 54, 0); line('vn2', 21, 'c#5:4', 52, 0); song(21, 'e4:2 r2:0 a3:1', 62) if 0 else (S.note('pno', 84, 2.6, 'e5', 60, .01), S.note('pno', 87, 1.1, 'a4', 58, .01))
for t_, d_, p_, v_ in ((88, 1.6, 'd5', 62), (89.5, .6, 'e5', 58), (90, 1.1, 'f#5', 63), (91, 6, 'a5', 60)): S.note('pno', t_, d_, p_, v_, .012)
bed(22, 46, d=8.2)
for i, p in enumerate('d2 a2 d3 f#3 a3 d4'.split()): S.note('pno', 88 + i * .5, 7 - i * .5, p, 46 - i * 1.5, .012)
for i, p in enumerate('a5 d6 f#6'.split()): S.note('cel', 92.5 + i * .75, 3, p, 44 - i * 5, .012)
S.note('vn1', 88, 8.3, 'a5', 38, .02); S.note('vn2', 88, 8.3, 'f#5', 38, .02); S.note('ch', 88, 8.3, 'd4', 44, .03); S.note('ch', 88, 8.3, 'a4', 42, .03)
S.auto = {'vn1': [(0, .75), (32, 1.), (60, 1.1), (64, 1.18), (80, 1.), (88, .8), (94, .7), (97, .0), (110, 0)], 'vn2': [(0, .75), (32, 1.), (64, 1.15), (80, 1.), (88, .8), (94, .7), (97, .0), (110, 0)], 'ch': [(32, .5), (40, .8), (64, 1.15), (80, .7), (88, .7), (94, .55), (97.5, 0), (110, 0)], 'cb': [(0, .9), (94, .9), (97.5, .0), (110, 0)], 'vc': [(0, .9), (94, .9), (97.5, 0), (110, 0)], 'va': [(0, .9), (94, .9), (97.5, 0), (110, 0)]}
x = mix(S, 'roll', {}); x = x * 10 ** ((-15 - loud(x, S.T)) / 20); x = eq(x, 28, None, (3800, 3.5)); x = comp(x, -13, 1.9, .02, .28); x = x * 10 ** ((-14.6 - loud(x, S.T)) / 20); x = np.tanh(x * .92) / .92 * .985; e = int(1.6 * SR); x[:, -e:] *= np.linspace(1, 0, e) ** 1.5; print('길이', round(x.shape[1] / SR, 2), '꼭대기', round(float(np.abs(x).max()), 2), 'loud', round(loud(x, S.T), 1), [round(float(20 * np.log10(np.sqrt((x[:, int((LEAD + b * 4 * Bt) * SR):int((LEAD + (b + 1) * 4 * Bt) * SR)] ** 2).mean()) + 1e-9)), 1) for b in range(24)])
import wave; w = wave.open(OUT_ + '/roll.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
if GAME:
    PRE = .1; y = np.concatenate([np.zeros((2, int(PRE * SR))), x], 1); b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', '-joint_stereo', '1', '-write_xing', '0', '-id3v2_version', '0', '-write_id3v1', '0', '-f', 'mp3', '-'], input=y.T.astype(np.float32).tobytes(), capture_output=True, check=True).stdout; open(GAME + '/war/roll.mp3', 'wb').write(b); p = GAME + '/score.js'; s = open(p, encoding='utf-8').read(); s = re.sub(r'const ROLL = \{[^\n]*\};', f'const ROLL = {{ at: {PRE + LEAD + .0251:.4f}, T: {S.T:.3f}, bar: {4 * Bt:.5f} }};', s); open(p, 'w', encoding='utf-8').write(s); print(len(b) // 1024, 'KB')
