"""2편의 녹음을 잘라 소리를 입히고 묶는다.  two_pack.py 녹음폴더 고르기.json [나올폴더]   나올폴더가 없으면 게임(war/vox, voxtwo.js)에 쓴다
  녹음폴더  <묶음>_<번째>.mp3 와 .json {"lines": [[번호, 배역, 말] …], "seg": [[줄 차례, 시작, 끝] …], "al": {"characters", "character_start_times_seconds", "character_end_times_seconds"}}   일레븐랩스가 준 그대로
  고르기.json  (two_pick.py 가 쓴다) {"묶음": [쓸 번째 …](처음 것이 본 것, 나머지는 번갈아 쓴다), "번호": {"take": 몇 번째, "fast": 1.05, "deep": 1.03, "lv": -2, "trim": [앞, 뒤 초]}, "deep": {"배역": 1.04}}
  소리는 1편의 post.py 를 같이 쓴다. 기체 안(cabin), 무전(line), 격납고와 막사(room), 바다 위(deck), 확성기(horn), 라디오(am)"""
import json, multiprocessing, os, re, subprocess, sys, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import post, take, two
R = post.R; RAW = 24000; RATE = {'two': (24000, '56k'), 'clk': (24000, '48k')}      # 이 둘은 길어서 게임이 16kHz 로 연다. 나머지는 24kHz(intercom.js)
post.PLANE['f4d'] = ('e_mig21', 'hi', 1.0)      # 게임에서도 팬텀의 소리는 미그-21 녹음을 빌려 쓴다(sound.js 의 SNDKIN)
# ---------- 어디서 하는 말인가 ----------
HALL = {'m1_call': 'hut', 'door': 'hangar', 'm5_call': 'hangar', 'm6_call': 'deck', **{f'm{n}_door': 'hangar' for n in range(2, 13)}}; SEA = ['m2_haul', 'm3_raise', 'm4_grope']
def place(name, c, s):
    if c == 'spk': return 'horn'
    if name == 'm7_note': return 'hut'
    if c in ('ann', 'dj'): return 'am'
    if name == 'm8_yard': return 'deck'      # 아침 주기장. 모두 밖에 서 있다
    if c in ('cap', 'sea') or name in SEA: return 'deck'
    if name == 'm5_ground': return 'hut' if c == 'ctl' else 'deck'
    if c in ('yun', 'tra', 'ctl', 'bos', 'jun', 'fld', 'lil', 'hil', 'fac'): return 'line'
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
SEAMS = take.seams
def rows(x, w, C, Q):      # 고른 틈의 번호 → 줄마다 [시작, 끝]
    E_ = [0.0]
    for j in Q[:-1]: u, v = C[j]; i, k = int(u * 200), int(v * 200); y = w[i:k]; g = np.where(y < y.min() + 8)[0]; E_.append((i + float(np.median(g))) * .005)
    return list(zip(E_, E_[1:] + [len(x) / RAW]))
MEND = {}      # two_pick.py 가 받아쓰기로 다시 고른 자리. {묶음_번: [[시작, 끝] …]}
def gaps(x, J):      # 조용한 틈 [시작, 끝] 들과, 줄마다의 글자 수, 말 속에서 쉬는 수, 한 글자에 걸리는 때
    n = int(RAW * .005); e = 20 * np.log10(np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-14)); w = np.convolve(e, np.ones(5) / 5, 'same'); seg = J['seg']; text = [re.sub(r'\[[^\]]*\]\s*', '', J['lines'][i][2]) for i, _, _ in seg]; N = [max(1, len(re.findall('[가-힣0-9]', s))) for s in text]; stop = [len(re.findall('[.,?!](?=.)', s)) for s in text]
    top = np.percentile(w, 95); on = np.where(w > top - 28)[0]; i = np.where(w < top - 28)[0]; G = [(g[0] * .005, (g[-1] + 1) * .005) for g in np.split(i, np.where(np.diff(i) > 2)[0] + 1) if len(g) >= 8]; G = [g for g in G if g[0] > on[0] * .005 and g[1] < on[-1] * .005]
    C = [(0.0, on[0] * .005)] + G + [(on[-1] * .005, len(x) / RAW)]; m = len(C); rate = (sum(C[q + 1][0] - C[q][1] for q in range(m - 1))) / sum(N); return w, seg, N, stop, C, rate
def seams(x, J):      # → 줄마다 [시작, 끝]. 조용한 틈들 가운데 줄과 줄 사이를 한꺼번에 고른다. 받은 자리는 긴 묶음에서 2초 넘게 어긋나고 짧은 줄이 이어지면(두 번이나? 세 번이나?) 하나씩 밀려서, 틈의 길이, 글자 수에 어울리는 말의 길이, 마침표나 쉼표가 없는데 말 속에 남는 틈을 함께 본다
    w, seg, N, stop, C, rate = gaps(x, J); m = len(C); best = [{0: (0.0, None)}]
    for k in range(len(seg)):
        row = {}; b = seg[k][2]; last = k == len(seg) - 1
        for j in range(1, m):
            if last != (j == m - 1): continue
            u, v = C[j]; off = abs((u + v) / 2 - b); here = 0 if last else .03 * min(9, off) ** 2 - 6 * min(v - u, .6)
            for p, (c, _) in best[k].items():
                if p >= j: continue
                held = sorted((C[q][1] - C[q][0] for q in range(p + 1, j)), reverse=True); d = u - C[p][1] - sum(held); hole = sum(l for l in held[stop[k]:] if l > .12)
                if d < .045 * N[k]: continue
                z = c + here + 4 * np.log(d / (N[k] * rate)) ** 2 + 9 * hole + .25 * max(0, stop[k] - sum(l > .1 for l in held))
                if j not in row or z < row[j][0]: row[j] = (z, p)
        best.append(row)
    if m - 1 not in best[-1]: print('  나누지 못해 받은 자리를 씀', J['lines'][0][2][:20]); return SEAMS(x, seg)
    j, Q = m - 1, []
    for k in range(len(seg), 0, -1): Q.append(j); j = best[k][j][1]
    return rows(x, w, C, Q[::-1])
def lines_of(folder, name):      # take.py 의 cut 과 같은 것을 돌려준다. 나누는 자리만 위의 seams 로
    J = json.load(open(os.path.join(folder, name + '.json'), encoding='utf8')); box = {}
    def own(x, seg): box['x'], box['M'] = x, MEND.get(name) or seams(x, J); return box['M']
    take.seams = own
    try: S = take.cut(folder, name)
    finally: take.seams = SEAMS
    ids = [J['lines'][i][0] for i, _, _ in J['seg']]
    if len(set(ids)) < len(ids):      # 같은 말이 두 번 든 묶음은, 옆 줄까지의 거리를 소리가 난 차례대로 다시 잰다
        B = [take.blocks(box['x'], a, b) for a, b in box['M']]
        for n, k in enumerate(ids): S[k]['room'] = [B[n][0][0] - (B[n - 1][-1][1] if n else -9), (B[n + 1][0][0] if n + 1 < len(B) else 1e9) - B[n][-1][1]]
    return S
def tight(P, most):      # 짧은 쉼은 그대로 두고, 길게 쉰 데만 줄인다(1편의 dress.py 와 같다)
    Q = [list(P[0])]
    for a, b in P[1:]:
        if a - Q[-1][1] <= max(.24, most): Q[-1][1] = b
        else: Q.append([a, b])
    return Q
def ends(q): P, (u, v) = q['parts'], q['room']; return max(0, P[0][0] - min(.055, max(.004, u - .012))), P[-1][1] + min(.20, max(.004, v - .012))      # 옆 줄의 소리가 안 들어오는 데까지만
def piece(x, a, b, P=None, most=.46):      # a 초부터 b 초까지. P 가 있으면 말이 끊긴 사이를 줄인다
    P = tight([[u, v] for u, v in P], most) if P else [[a, b]]; P[0][0] = a; P[-1][1] = b; O = []
    for i, (u, v) in enumerate(P):
        y = x[max(0, int((u - (.04 if i else 0)) * RAW)):int((v + (.08 if i + 1 < len(P) else 0)) * RAW)].copy(); m = min(int(.008 * RAW), len(y) // 4); y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m); O += [y, np.zeros(int(max(.02, most - .12) * RAW) if i + 1 < len(P) else 0)]
    return np.concatenate(O)
def beats(s): return sum(len(re.findall('[가-힣]', w)) + sum((1 if n < 11 else 2) for n in map(int, re.findall(r'\d+', w))) for w in s.split())      # 소리마디의 수. 11 은 십일
def split(x, P, s, head, k=None):      # 머리말이 끝나는 데. k 는 two_pick.py 가 적어 둔, 다음 낱말이 시작되는 때. 일레븐랩스가 준 글자마다의 때는 몇 초씩 밀려서 안 쓴다
    u, v = P[0][0], P[-1][1]; h, t = beats(head), beats(s) - beats(head); G = [(q[1], r[0]) for q, r in zip(P, P[1:])][len(re.findall('[.,?!] ', head)):]; m = k or u + (v - u) * (h + .2) / (h + t + .7)      # 머리말 안에서 쉬는 데는 뺀다
    if G and head[-1] in '.,!?': c, d = min(G, key=lambda g: abs((g[0] + g[1]) / 2 - m) - (g[1] - g[0])); return (c + d) / 2
    return quiet(x, m - .07, m + .03) if k else quiet(x, max(u + .1, m - .08), min(v - .1, m + .08))
def parts(name, s):      # 방향을 부르는 말은 머리와 꼬리로 나눈다
    if not name.startswith('clock'): return None
    if name == 'clock_end': i = next((len(h) for h in sorted(two.HEADS, key=len, reverse=True) if s.startswith(h + ' ')), 0); return [s[:i], s[i + 1:]] if i else [s]
    i = re.search('[,!]', s).end(); return [s[:i], s[i + 1:]]
PACK = lambda n: 'clk' if n.startswith('clock') else f"m1{int(re.match(r'm(\d+)_', n)[1]):02d}" if re.match(r'm\d+_', n) else 'two'
NEWS = [('101', ['백령도에서', '번 쳤', '2월인']), ('102', ['사곶', '개입니다', '풍선']), ('103', ['서해의', '척입니다', '오징어']), ('104', ['보름달로', '번 떴', '초저녁']), ('105', ['대구에', '번 울', '새벽에 해요']), ('106', ['강원도', '군데', '그렇게 알겠']), ('108', ['새털', '줄입니다', '새가 컸'])]
def main():
    src, pick = sys.argv[1], json.load(open(sys.argv[2], encoding='utf8')); MEND.update(pick.get('seam', {})); out = sys.argv[3] if len(sys.argv) > 3 else None; vox = os.path.join(out or two.GAME, 'war', 'vox'); os.makedirs(vox, exist_ok=True); P, TAB, lost, W = {}, {}, [], []
    HOME = {}      # 같은 말이 두 임무의 묶음에 있으면 늘 열어 두는 two 로 보낸다. 안 그러면 한쪽 임무에서 소리가 안 나거나, 딴 묶음의 자리를 읽는다
    for name, L in two.S.items():
        for w, c, s, h in L if name != 'news' else []:
            for t in parts(name, s) or [s]: HOME.setdefault(f'{w}|{t}', set()).add(PACK(name))
    both = sorted(k for k, v in HOME.items() if len(v) > 1); print('두 묶음에 걸친 말', both)
    for name, L in two.S.items():
        for n, k in enumerate(pick.get(name, [])):
            f = f'{src}/{name}_{k}'; J = json.load(open(f + '.json', encoding='utf8')); x = load(f + '.mp3'); T, at = spans(J); S = lines_of(src, f'{name}_{k}')
            for i, (w, c, s, h) in enumerate(L):
                key = two.key(f'{w}|{s}'); q = pick.get(key, {}); g = q.get('take')
                if g is not None and (g != k or n and pick[name][0] == g): continue
                if J['lines'][i][0] != key or i not in T: lost.append(f'{name}_{k} {s}'); continue
                if key not in S: lost.append(f'{name}_{k} {s}'); continue
                a, b = ends(S[key]); d = q.get('trim', [0, 0]); a, b = a + d[0], b - d[1]; deep = pick.get('deep', {}).get(c, 1) * q.get('deep', 1); q = {**q, 'deep': deep}; m_ = h or next((z[3] for z in L[i::-1] if z[3]), '')
                C = parts(name, s); pk = PACK(name) if name != 'news' else 'm' + next(m for m, r in NEWS if any(v in s for v in r))
                turn = pick.get('turn', {}).get(f'{key}_{k}')
                if turn == -1: continue      # 나눌 자리가 없는 줄. 다른 번째의 것을 쓴다
                if C and len(C) == 2: m = split(x, S[key]['parts'], s, C[0], turn); cut = [(C[0], a, m), (C[1], m, b)]
                else: cut = [(s, a, b)]
                for t, u, v in cut:
                    if C and t in two.HEADS and sum(z[3][3] == t for z in W) > 3: continue      # 머리말은 넷이면 넉넉하다
                    W.append(('two' if len(HOME.get(f'{w}|{t}', ())) > 1 else pk, w, bool(C) and t in two.HEADS and t[-1] not in ',.', (name, key, c, t, m_, piece(x, u, v, None if C else S[key]['parts'], q.get('most', .16 if hot(t, m_) else .46)), q)))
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
