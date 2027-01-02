"""2편의 녹음을 잘라 소리를 입히고 묶는다.  two_pack.py 녹음폴더 고르기.json [나올폴더]   나올폴더가 없으면 게임(war/vox, voxtwo.js)에 쓴다
  녹음폴더  <묶음>_<번째>.mp3 와 .json {"lines": [[번호, 배역, 말] …], "seg": [[줄 차례, 시작, 끝] …], "al": {"characters", "character_start_times_seconds", "character_end_times_seconds"}}   일레븐랩스가 준 그대로
  고르기.json  {"묶음": [쓸 번째 …](처음 것이 본 것, 나머지는 번갈아 쓴다), "번호": {"take": 몇 번째, "fast": 1.05, "deep": 1.03, "lv": -2, "trim": [앞, 뒤 초]}, "deep": {"배역": 1.04}}
  소리는 1편의 post.py 를 같이 쓴다. 기체 안(cabin), 무전(line), 격납고와 막사(room), 바다 위(deck), 확성기(horn), 라디오(am)"""
import json, multiprocessing, os, re, subprocess, sys, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import post, two
R = post.R; RAW = 24000; RATE = {'two': (24000, '56k'), 'clk': (24000, '48k')}      # 이 둘은 길어서 게임이 16kHz 로 연다. 나머지는 24kHz(intercom.js)
post.PLANE['f4d'] = ('e_mig21', 'hi', 1.0)      # 게임에서도 팬텀의 소리는 미그-21 녹음을 빌려 쓴다(sound.js 의 SNDKIN)
# ---------- 어디서 하는 말인가 ----------
HALL = {'m1_call': 'hut', 'm4_door': 'hangar', 'm5_door': 'hangar', 'door': 'hangar', 'm5_call': 'hangar'}; SEA = ['m2_haul', 'm3_raise', 'm4_grope']
def place(name, c, s):
    if c == 'spk': return 'horn'
    if name == 'm7_note': return 'hut'
    if c in ('ann', 'dj'): return 'am'
    if c in ('cap', 'sea') or name in SEA: return 'deck'
    if name == 'm5_ground': return 'hut' if c == 'ctl' else 'deck'
    if c in ('yun', 'tra', 'ctl', 'bos', 'jun', 'fld'): return 'line'
    if name == 'm5_call' and s in ('격납고의 그놈 때문이군.', '보름달이요.'): return 'cabin'
    return HALL.get(name, 'cabin')
def hot(s, h): return 1 if '!' in s and re.search(r'shout|yell|scream|roar|alarm|excit|loud|urgent|thrill|frantic|panic|startl|triumph|delight', h) else 0
bp, bell, lin, loud, press, warm, finish = post.bp, post.bell, post.lin, post.loud, post.press, post.warm, post.finish
def deck(y): y = post.hp(post.edge(post.up(y)), 130); y = post.even(y * lin(-20 - loud(y)), -20, .35, 5); y = bell(y, 2600, .9, 2.5); y = post.lp(press(y, -22, 2.6, .4, .07), 9000, 1); e = y.copy(); d = int(.021 * R); e[d:] += .10 * y[:-d]; return finish(e, -17.2, .66)
def horn(y):
    y = post.edge(post.up(y)); z = press(bp(y, 430, 3700, 2), -28, 6, .6, .05); z = bell(bell(z, 1150, 2.2, 6), 2500, 2.6, 5); z = bp(warm(z * lin(-6 - loud(z)), 2.6), 420, 4000, 1); n = int(.55 * R); o = np.concatenate([z, np.zeros(n)])
    for d, k in ((.17, .42), (.31, .22), (.46, .11)): d = int(d * R); o[d:d + len(z)] += post.lp(z, 2200, 1) * k
    o[-int(.2 * R):] *= np.linspace(1, 0, int(.2 * R)); return finish(o, -16.6, .70)
def am(y): y = post.edge(post.up(y)); y = post.even(y * lin(-20 - loud(y)), -20, .5, 6); z = press(bp(y, 170, 4300, 2), -25, 4, .5, .06); z = bell(z, 900, .8, 2.5); z = post.lp(warm(z * lin(-9 - loud(z)), 1.9), 4300, 3); return finish(z, -17.4, .60)
def dress(name, k, c, s, h, y, q):
    w = place(name, c, s); sd = sum(map(ord, k)); loud_ = hot(s, h); post.rng = np.random.default_rng(1975 + sd); y = post.quick(post.deep(y, q.get('deep', 1)), q.get('fast', 1)); lv = q.get('lv', 0) + (.5 if loud_ else -1)
    if w == 'horn': z = horn(y)
    elif w == 'am': z = am(y)
    elif w == 'deck': z = deck(y)
    elif w in ('hut', 'hangar'): z = post.room(y, w)
    elif w == 'line': e = name == 'm5_count'; return post.line(y, lv=lv, plane={'tra': 'p51', 'yun': 'f4d', 'jun': 'f4d'}.get(c, 'desk'), sh=.06 if c in ('yun', 'tra', 'jun') else 0, seed=sd, under=-25, pre=.02 if e else .06, post=.02 if e else .08, key=(0, 0) if e else (.7, 1))      # 이어 붙일 말에는 단추 소리를 넣지 않는다
    else: return post.seat(y, lv=lv, plane='f4d', sh=.10 if loud_ else .05, seed=sd, roar=-29)
    return z * lin(q.get('lv', 0))
# ---------- 자르기 ----------
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(RAW), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').astype('f8')
def quiet(x, a, b):      # a 초와 b 초 사이에서 가장 조용한 데
    i, j = int(max(0, a) * RAW), int(b * RAW); m = int(.012 * RAW); z = x[i:j]; n = len(z) // m
    if n < 2: return (a + b) / 2
    e = np.array([np.sqrt((z[q * m:(q + 1) * m] ** 2).mean()) for q in range(n)]); e = np.convolve(e, np.ones(3) / 3, 'same'); return a + (int(np.argmin(e)) + .5) * m / RAW
def spans(J):      # 줄마다의 시작과 끝. 글자마다의 때도 줄로 나눈다
    A = J.get('al') or {}; ch, t0, t1 = A.get('characters') or [], A.get('character_start_times_seconds') or [], A.get('character_end_times_seconds') or []; L = J['lines']; at = {}; p = 0
    if len(ch) == sum(len(q[2]) for q in L):
        for i, q in enumerate(L): n = len(q[2]); at[i] = list(zip(ch[p:p + n], t0[p:p + n], t1[p:p + n])); p += n
    T = {}
    for i, a, b in J['seg']: T[i] = [min(a, T[i][0]), max(b, T[i][1])] if i in T else [a, b]
    return T, at
def split(x, at, s, head, a, b):      # 머리말이 끝나는 데를 찾는다. 글자의 때가 없으면 길이로 어림한다
    if at:
        tail = [q for q in at if True][-len(s):]; i = len(head); u = max((q[2] for q in tail[:i] if re.match('[가-힣0-9]', q[0])), default=None); v = next((q[1] for q in tail[i:] if re.match('[가-힣0-9]', q[0])), None)
        if u is not None and v is not None: return quiet(x, min(u, v) - .05, max(u, v) + .05)
    k = a + (b - a) * (len(head) + .5) / (len(s) + .5); return quiet(x, k - .16, k + .16)
def parts(name, s):      # 방향을 부르는 말은 머리와 꼬리로 나눈다
    if not name.startswith('clock'): return None
    if name == 'clock_end': i = next((len(h) for h in sorted(two.HEADS, key=len, reverse=True) if s.startswith(h + ' ')), 0); return [s[:i], s[i + 1:]] if i else [s]
    i = re.search('[,!]', s).end(); return [s[:i], s[i + 1:]]
PACK = lambda n: 'clk' if n.startswith('clock') else 'm10' + n[1] if re.match(r'm\d_', n) else 'two'
NEWS = [('101', ['백령도에서', '번 쳤', '2월인']), ('102', ['사곶', '개입니다', '풍선']), ('103', ['서해의', '척입니다', '오징어']), ('104', ['보름달로', '번 떴', '초저녁']), ('105', ['대구에', '번 울', '새벽에 해요'])]
def main():
    src, pick = sys.argv[1], json.load(open(sys.argv[2], encoding='utf8')); out = sys.argv[3] if len(sys.argv) > 3 else None; vox = os.path.join(out or two.GAME, 'war', 'vox'); os.makedirs(vox, exist_ok=True); P, TAB, lost, W = {}, {}, [], []
    for name, L in two.S.items():
        for n, k in enumerate(pick.get(name, [])):
            f = f'{src}/{name}_{k}'; J = json.load(open(f + '.json', encoding='utf8')); x = load(f + '.mp3'); T, at = spans(J)
            for i, (w, c, s, h) in enumerate(L):
                key = two.key(f'{w}|{s}'); q = pick.get(key, {}); g = q.get('take')
                if g is not None and (g != k or n and pick[name][0] == g): continue
                if J['lines'][i][0] != key or i not in T: lost.append(f'{name}_{k} {s}'); continue
                a, b = T[i]; lo = T[i - 1][1] if i - 1 in T else 0; hi = T[i + 1][0] if i + 1 in T else len(x) / RAW; d = q.get('trim', [0, 0]); a, b = max(a - .10, (lo + a) / 2, 0) + d[0], min(b + .16, (b + hi) / 2, len(x) / RAW) - d[1]; deep = pick.get('deep', {}).get(c, 1) * q.get('deep', 1); q = {**q, 'deep': deep}
                C = parts(name, s); pk = PACK(name) if name != 'news' else 'm' + next(m for m, r in NEWS if any(v in s for v in r))
                if C and len(C) == 2: m = split(x, at.get(i), s, C[0], a, b); cut = [(C[0], a, m), (C[1], m, b)]
                else: cut = [(s, a, b)]
                for t, u, v in cut:
                    W.append((pk, w, bool(C) and t in two.HEADS and t[-1] not in ',.', (name, key, c, t, h or next((z[3] for z in L[i::-1] if z[3]), ''), x[int(u * RAW):int(v * RAW)], q)))
    with multiprocessing.Pool() as pool: Y = pool.starmap(dress, [z[3] for z in W], 6)
    for (pk, w, short, (_, _, _, t, *_)), y in zip(W, Y):
        if short: y = y[:max(1, len(y) - int(.06 * R))]      # 「아직 세 시요」는 붙여 읽는다
        Z = P.setdefault(pk, [np.zeros(int(R * .14))]); p = [round(sum(len(z) for z in Z) / R, 3), round(len(y) / R, 3)]; Z += [y, np.zeros(int(R * .20))]; TAB.setdefault(f'{w}|{t}', [pk]).append(p)
    V = {k: [e[0], *e[1]] + ([e[2:]] if len(e) > 2 else []) for k, e in TAB.items()}
    for name, L in two.S.items():
        for w, c, s, h in L:
            for t in parts(name, s) or [s]:
                if hot(t, h or ('shouting' if name == 'clock_cry' else '')) and f'{w}|{t}' in V: V[f'{w}|{t}'] = (V[f'{w}|{t}'] + [0])[:4] + [1]
    for n, q in P.items():
        w = f'/tmp/_{n}.wav'; o = os.path.join(vox, n + '.mp3'); sf.write(w, np.concatenate(q), R); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-ac', '1', '-ar', str(RATE.get(n, (24000,))[0]), '-c:a', 'libmp3lame', '-b:a', RATE.get(n, (0, '64k'))[1], '-compression_level', '0', '-write_xing', '1', o], check=True); print(n, (len(q) - 1) // 2, '토막', round(sum(len(z) for z in q) / R, 1), '초', os.path.getsize(o))
    head = open(os.path.join(two.GAME, 'voxtwo.js'), encoding='utf8').read().split('const VOXTWO')[0]; open(os.path.join(out or two.GAME, 'voxtwo.js'), 'w', encoding='utf8').write(head + 'const VOXTWO = ' + json.dumps(V, ensure_ascii=False, separators=(',', ':')) + ';\n')
    miss = [f'{w}|{s}' for n, L in two.S.items() for w, c, s, h in L if not all(f'{w}|{t}' in V for t in parts(n, s) or [s])]; print(len(V), '자리. 아직 없는 줄', len(miss), miss[:8]); lost and print('자리를 못 찾은 줄', lost[:20])
if __name__ == '__main__': main()
