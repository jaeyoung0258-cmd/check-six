"""브리핑, 출격, 임무의 끝에 붙는 음악(war/brief.mp3). 악기와 주제는 mk_score.py, song1950.py 와 같다
     brief  낮은 현과 작은북. 말 밑에 깔린다. 되풀이        go  시동(2마디), 이륙(2마디), 제목(4마디)에 맞춘 출격 음악
     clear  임무 완료    fail  임무 실패
   python3 mk_brief.py 음원폴더가있는곳 낼곳   → score.js 의 CUT2 도 고쳐 쓴다"""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); WORK, OUT_ = sys.argv[1], sys.argv[2]; os.makedirs(OUT_, exist_ok=True); sys.argv = [sys.argv[0], OUT_ + '/']
src = open(HERE + '/mk_score.py', encoding='utf8').read().split('\n'); code = '\n'.join(src[:91]).replace("'work/snd/sso/", f"'{WORK}/snd/sso/"); exec(compile(code, 'mk_score', 'exec')); sg = open(HERE + '/song1950.py', encoding='utf8').read(); exec(compile(sg[:sg.index('SONG={}')], 'song', 'exec'))
SONG = {}; SN = 'c#3'
# ---------- 브리핑. 84, 16마디 ----------
b = 60 / 84; S = Song(16, b, 3.0); P_ = ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A', 'Dm', 'Am/C', 'Bb', 'Gm', 'Dm/F', 'Em7b5', 'Asus', 'A']
for i, ch in enumerate(P_):
    r = m(ROOT[ch]); r = r + 12 if r < 33 else r; S.note('cbt' if i < 2 else 'cb', i * 4, 4.1, r, 74, .01); S.note('vct', i * 4, 4.1, r + 12, 60, .012)
    for k, p in enumerate(OST[ch].split()):
        if k in (0, 3, 6) or i >= 4: S.note('vcst', i * 4 + k * .5, .4, m(p), 72 if k in (0, 3, 6) else 50, .006)
    if i >= 8:
        for k, p in enumerate(OST[ch].split()): S.note('vast', i * 4 + k * .5, .4, m(p) + 12, 58 if k in (0, 3, 6) else 42, .007)
    if i >= 4: pad(S, 'va', i, 4.1, (TRI[ch][1],), 0, 58)
    S.note('timp', i * 4, .9, r if r > 38 else r + 12, 62 if i % 2 == 0 else 46)
    drums(S, i, '3.......3.......' if i < 4 else '3.....2.3...2.2.' if i % 2 == 0 else '3.....2.3.2.2322', 62, SN) if i >= 2 else None
S.fx += [(boom(0, 60, 29, 1.6, .15, 90), .42, .3), (boom(b * 32, 62, 30, 1.5, .15, 91), .40, .3)]
S.line('hn', 4, 'd4:3 a#3:1', 66, 1.02); S.line('hn', 5, 'a3:4', 62, 1.0); S.line('hn', 8, THEME[0], 74, 1.02); S.line('hn', 9, 'a4:3 g4:.5 f4:.5', 78, 1.02); S.line('hn', 10, THEME[2], 74, 1.02); S.line('hn', 11, 'a#4:4', 76, 1.02); S.line('hn', 12, 'a4:2 f4:2', 74, 1.02); S.line('hn', 13, 'g4:4', 72, 1.0); S.line('hn', 14, 'd4:2 e4:2', 70, 1.02); S.line('hn', 15, 'c#4:3.6', 66, 1.0)
for i in (8, 10, 12): pad(S, 'chl', i, 8.1, TRI[P_[i]][:2], 0, 56)
S.auto = {'chl': [(0, 0), (32, 0), (36, .45), (62, .55), (64, .3)], 'vast': [(0, 0), (32, .5), (44, 1), (64, .8)]}
SONG['brief'] = S
# ---------- 출격. 104. 2마디 시동, 2마디 이륙, 4마디 제목 ----------
b = 60 / 104; S = Song(8, b, 4.5); G_ = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Am/C', 'Bb', 'A']
S.fx += [(boom(0, 64, 30, 1.4, .3, 92), .75, .3), (boom(b * 8, 74, 31, 1.4, .4, 93), .85, .3), (rise(b * 12, b * 16, 9000, 94), .75, .55), (boom(b * 16, 92, 26, 2.2, .8, 95), 1.15, .4), (boom(b * 24, 78, 29, 1.6, .4, 96), .7, .3)]
for i in range(8):
    ch = G_[i]; r = m(ROOT[ch]); r = r + 12 if r < 28 else r; hot = i >= 4
    if i < 2: S.note('cbt', i * 4, 4.1, 'd2', 92, .008); S.note('vct', i * 4, 4.1, 'a2', 84, .008); [S.note('vcst', i * 4 + k * .5, .4, 'd3' if k % 4 else 'a3', 70 + i * 14 + k * 2, .006) for k in range(8)]; [S.note('timp', i * 4 + t, .6, 'd2', 74 + i * 14) for t in ((0, 2.5) if i == 0 else (0, 1.5, 2.5, 3.5))]; drums(S, i, '....2.......2.2.' if i == 0 else '3...2.2.3.2.2323', 74, SN)
    else: ost(S, i, ch, 0, .96 if not hot else 1.06); timp(S, i, ch, 0, (0, 1.5, 3), 104 + (8 if hot else 0)); both(S, i, BIG2, SN2 if not hot else SN3, 112 if not hot else 120, 78 if not hot else 92); stab(S, i, ch, 0, (0, 1.5, 3), .42, 104 if not hot else 114, hot); arp(S, i, ch, 0, 58 if not hot else 78); pad(S, 'tb', i, 3.9, LOWB[ch], 0, 82 if not hot else 100)
S.line('hn', 1, 'r:2 a3:1 a3:.5 a3:.5', 84, .95); S.line('hn', 2, 'd4:2.5 a3:.5 d4:1', 100, 1.0); S.line('hnm', 2, 'd4:2.5 a3:.5 d4:1', 92, 1.0); S.line('hn', 3, 'e4:3 e4:.5 e4:.5', 108, .98); S.line('tpm', 3, 'r:2 a4:.75 a4:.25 a4:.5 a4:.5', 108, .9)
S.line('vn1m', 3, 'r:2 ' + ' '.join(f'{p}:.25' for p in 'a4 b4 c#5 d5 e5 f5 g5 a5'.split()), 112, .9); S.line('vn2m', 3, 'r:2 ' + ' '.join(f'{p}:.25' for p in 'a3 b3 c#4 d4 e4 f4 g4 a4'.split()), 106, .9)
TH = [THEME[0], THEME[1], THEME[2], 'e4:1.5 f4:.5 e4:2']
for i, x in enumerate(TH):
    k = 4 + i; S.line('hn', k, x, 118, 1.03); S.line('hnm', k, x, 104, 1.0); S.line('tpm', k, x, 112, 1.0, 12); S.line('chl', k, x, 118, 1.05, 12, .012); S.line('ch', k, x, 118, 1.05, 12, .012); S.line('chl', k, x, 108, 1.05, 0, .012); S.line('vn1', k, x, 114, 1.03, 24 if i < 2 else 12); S.line('vn2', k, x, 108, 1.03, 12); pad(S, 'tu', k, 3.9, (m(ROOT[G_[k]]) + 12,), 0, 108); pad(S, 'va', k, 4.05, TRI[G_[k]][1:], 0, 92)
crash(S, 16 // 4, 124); crash(S, 6, 100); drums(S, 3, '9...7...8.667889', 116); drums(S, 3, '2.2222.234567899', 98, SN)
for i in range(16): S.note('timp', 12 + i * .25, .3, 'a2', 48 + i * 4, .004)
pad(S, 'cbt', 8, 6, ('d2',), 0, 84); pad(S, 'vct', 8, 6, ('d3', 'a3'), 0, 72); pad(S, 'vn1t', 8, 6, ('a5',), 0, 60); S.note('timp', 32, 2.5, 'd2', 104); pad(S, 'tbm', 8, 2.4, ('d2', 'a2', 'd3'), 0, 104); pad(S, 'hn', 8, 3.5, ('d4', 'a3'), 0, 88)
SONG['go'] = S
# ---------- 임무 완료, 실패 ----------
b = 60 / 104; S = Song(3, b, 4.0); S.fx += [(boom(0, 80, 28, 1.7, .5, 97), .85, .3)]; crash(S, 0, 108); S.line('hn', 0, 'a3:1 d4:1.5 e4:.5 f#4:1', 110, 1.03); S.line('hnm', 0, 'a3:1 d4:1.5 e4:.5 f#4:1', 92, 1.0); S.line('hn', 1, 'a4:5', 112, 1.0); S.line('tpm', 1, 'd5:4.6', 100, 1.0); S.line('vn1', 0, 'a4:1 d5:1.5 e5:.5 f#5:1 a5:5', 100, 1.02); S.line('vn2', 0, 'f#4:1 a4:1.5 a4:.5 d5:1 f#5:5', 94, 1.02)
pad(S, 'tb', 0, 4, ('d3', 'a3', 'f#3'), 0, 92); pad(S, 'tb', 1, 4.6, ('g2', 'd3', 'b3'), 0, 96); pad(S, 'tb', 2, 2.4, ('d3', 'a3', 'f#3'), 0, 96); pad(S, 'tu', 0, 4, ('d2',), 0, 100); pad(S, 'tu', 1, 4, ('g1',), 0, 100); pad(S, 'tu', 2, 3, ('d2',), 0, 100); pad(S, 'cb', 0, 4, ('d2',), 0, 100); pad(S, 'cb', 1, 4, ('g1',), 0, 100); pad(S, 'cb', 2, 3, ('d2',), 0, 100); pad(S, 'chl', 1, 6.5, ('d4', 'a4', 'f#4'), 0, 84); pad(S, 'vc', 0, 8, ('d3', 'a3'), 0, 92)
drums(S, 0, '9.....6.8...6.66', 108); drums(S, 0, '3.33333.4.445566', 84, SN); drums(S, 1, '9...............', 112); [S.note('timp', t, .6, 'd2', 100) for t in (0, 1.5, 3, 3.5)]; S.note('timp', 4, 2, 'g2', 112); S.note('timp', 8, 3, 'd2', 112); SONG['clear'] = S
S = Song(2, b, 4.0); S.fx += [(boom(0, 74, 26, 2.2, .4, 98), .95, .4)]; pad(S, 'tbm', 0, 1.2, ('d2', 'g#2', 'd3'), 0, 112); pad(S, 'tum', 0, 1.4, ('d2',), 0, 112); S.note('timp', 0, 2, 'd2', 118); pad(S, 'cbt', 0, 7, ('d2',), 0, 92); pad(S, 'vct', 0, 7, ('d3', 'g#2'), 0, 84); S.line('hn', 0, 'r:1 f4:1.5 e4:1 d4:.5 c#4:3.5', 84, 1.02); S.line('vc', 0, 'r:1 f3:1.5 e3:1 d3:.5 c#3:3.5', 88, 1.02); S.note('cym', 0, 6, 'g3', 78, .002); SONG['fail'] = S
tail = '\n'.join(src[92:102]); exec(compile(tail, 'tail', 'exec')); TARGET = {'brief': -21.5, 'go': -15.2, 'clear': -15.5, 'fail': -18.5}; cut = {}; blob = b''; import wave
for k, S in SONG.items():
    x = mix(S, k, {}); x = x * 10 ** ((-15 - loud(x, S.T)) / 20); x = eq(x, 28, None, (3600, 4.0 if k != 'brief' else 1.0)); x = comp(x); x = x * 10 ** ((TARGET[k] - loud(x, S.T)) / 20); x = np.tanh(x * .92) / .92 * .985; e = int(.35 * SR); x[:, -e:] *= np.linspace(1, 0, e) ** 1.5; f = f'{OUT_}/{k}.wav'; y = np.concatenate([np.zeros((2, int(.1 * SR))), x], 1); w = wave.open(f, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y.T, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-c:a', 'libmp3lame', '-b:a', '112k' if k == 'brief' else '144k', '-joint_stereo', '1', '-map_metadata', '-1', f[:-4] + '.mp3'], check=True); q = open(f[:-4] + '.mp3', 'rb').read(); cut[k] = [len(blob), len(q), round(S.T, 5), 0 if k == 'brief' else -1]; blob += q; print(k, round(S.T, 2), 'loud', round(loud(x, S.T), 1), 'peak', round(float(np.abs(x).max()), 2), len(q) // 1024, 'KB', flush=True)
open(HERE + '/../../war/brief.mp3', 'wb').write(blob); p = HERE + '/../../score.js'; t = open(p, encoding='utf8').read(); t, n = re.subn(r'const CUT2 = \{.*?\};', 'const CUT2 = { ' + ', '.join(f'{k}: {json.dumps(v)}' for k, v in cut.items()) + ' };', t); print('CUT2', n, cut)
if n: open(p, 'w', encoding='utf8').write(t)
