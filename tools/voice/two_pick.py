"""2편의 줄마다, 여러 번 읽은 것 가운데 하나를 고른다.  ASR=… SENSE=… two_pick.py 녹음폴더 나올.json [묶음 …]      두 폴더는 same.py 와 같다
  두 가지로 받아써서 대본과 견준다. 덜 틀리게 들리는 것이 먼저고, 비슷하면 빠르고 힘 있는 쪽(외치는 줄)이나 말투에 어울리는 길이를 고른다
  자주 나오는 묶음(OFTEN)은 둘 다 잘 들리면 둘 다 남긴다. 게임이 번갈아 쓴다
  나온 것은 two_pack.py 가 읽는다. 들어 볼 줄은 따로 적어 준다"""
import glob, json, multiprocessing, os, re, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import same, take, two, two_pack
from two_pack import ends, hot, lines_of, parts
OFTEN = ('mig', 'clock_cry', 'clock_say', 'msl', 'tail'); E = None
def far(a, b):      # 첫소리, 가운뎃소리, 끝소리로 풀어서, 몇이나 고쳐야 같아지는가
    a, b = same.jamo(a), same.jamo(b); d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))
NUM = {'1976년 5월 12일': '천구백칠십육년 오월 십이일', '37': '삼십칠', '12조': '십이조', '7조': '칠조', '2절': '이절', '1절': '일절', '4분': '사분', '2월': '이월', '42분': '사십이분'}
def spoken(s):
    for k, v in NUM.items(): s = s.replace(k, v)
    return s
def sino(n): return ''.join((('' if d == '1' and p else '영일이삼사오육칠팔구'[int(d)]) + ['', '십', '백', '천'][p]) for p, d in zip(range(len(str(n)) - 1, -1, -1), str(n)) if d != '0') or '영'
NATIVE = ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두']
def said(t): return {t, re.sub(r'\d{1,4}', lambda m: sino(int(m[0])), t), re.sub(r'\d{1,4}', lambda m: NATIVE[int(m[0])] if int(m[0]) < 13 else sino(int(m[0])), t)}      # 받아쓰는 도구가 숫자로 적은 것("12시")을 말로 되돌린다
def miss(s, t): return min(far(a, b) for a in said(spoken(s)) for b in said(t))
def turn(r, y, head):      # 머리말(이제, 지나왔어요. 배는) 다음 낱말이 시작되는 때. 받아쓰는 도구가 낱말마다 적어 주는 때를 쓴다. 쉼 없이 이어 읽은 줄은 소리의 크기로는 못 나눈다
    s = r.create_stream(); s.accept_waveform(16000, np.concatenate([np.zeros(4000, 'f4'), y, np.zeros(4800, 'f4')]).astype('f4')); r.decode_stream(s); W = [t - .25 for k, t in zip(s.result.tokens, s.result.timestamps) if k[:1] in ' ▁']; n = len(head.split()); return W[n] if len(W) > n else None
def mend(src, f, J, y):      # 줄 사이를 다시 고른다. 처음 고른 틈의 앞뒤 둘까지 옮겨 보면서, 받아쓴 것이 대본과 가장 가까운 나눔을 찾는다. 같은 길이로 쉬는 문장이 이어지면 틈의 길이만으로는 한 문장씩 밀린다
    x = take.load(os.path.join(src, f + '.mp3'), two_pack.RAW).astype('f8'); w, seg, N, stop, C, rate = two_pack.gaps(x, J); m = len(C); text = [re.sub(r'\[[^\]]*\]\s*', '', J['lines'][i][2]) for i, _, _ in seg]; S = two_pack.seams(x, J); mid = [(u + v) / 2 for u, v in C]; J0 = [min(range(m), key=lambda q: abs(mid[q] - b)) for _, b in S]; J0[-1] = m - 1; H = {}
    def cost(k, p, j):
        d = C[j][0] - C[p][1]
        if d < .04 * N[k] or d > .2 + 4 * N[k] * rate: return None
        if (p, j) not in H: H[p, j] = same.hear(E[1], y[int(max(0, C[p][1] - .05) * 16000):int((C[j][0] + .08) * 16000)])
        return miss(text[k], H[p, j]) * len(same.jamo(text[k])) + 1.5 * abs(np.log(d / (N[k] * rate)))
    best = [{0: (0.0, None)}]
    for k in range(len(seg)):
        row = {}
        for j in ([m - 1] if k == len(seg) - 1 else range(max(1, J0[k] - 2), min(m - 1, J0[k] + 3))):
            for p, (c, _) in best[k].items():
                z = cost(k, p, j) if p < j else None
                if z is not None and (j not in row or c + z < row[j][0]): row[j] = (c + z, p)
        best.append(row)
    if m - 1 not in best[-1]: return None
    j, Q = m - 1, []
    for k in range(len(seg), 0, -1): Q.append(j); j = best[k][j][1]
    return [[round(a, 3), round(b, 3)] for a, b in two_pack.rows(x, w, C, Q[::-1])] if Q[::-1] != J0 else None
def work(q):
    global E
    src, name, k = q
    if E is None: os.sched_setaffinity(0, range(os.cpu_count())); E = same.ears()
    f = f'{src}/{name}_{k}'; J = json.load(open(f + '.json', encoding='utf8')); x = same.load(f + '.mp3'); id = f'{name}_{k}'; O = judge(src, name, k, x)
    if any(o[5] > .28 for o in O):
        M = mend(src, id, J, x)
        if M:
            two_pack.MEND[id] = M; Z = judge(src, name, k, x)
            if sum(o[5] for o in Z) < sum(o[5] for o in O): return Z, id, M
            two_pack.MEND.pop(id)
    return O, id, None
def judge(src, name, k, x):
    S = lines_of(src, f'{name}_{k}'); torn = {i for i, *_ in take.torn(S)}; O = []
    for i, (w, c, s, h) in enumerate(two.S[name]):
        key = two.key(f'{w}|{s}')
        if key not in S: continue
        a, b = ends(S[key]); y = x[int(a * 16000):int(b * 16000)]; H = [same.hear(r, y) for r in E]; z = y[np.abs(y) > np.abs(y).max() * .05]; P = S[key]['parts']
        C = parts(name, s); m = turn(E[0], y, C[0]) if C and len(C) == 2 else None
        O.append((key, name, k, s, h, min(miss(s, t) for t in H), P[-1][1] - P[0][0], 20 * np.log10(np.sqrt((z ** 2).mean()) + 1e-9), key in torn, H, None if m is None else round(a + m, 3)))
    return O
def main():
    src, out, want = sys.argv[1], sys.argv[2], sys.argv[3:]; Q = []
    for name in two.S:
        if want and name not in want: continue
        for f in sorted(glob.glob(f'{src}/{name}_[0-9]*.json')):
            if re.fullmatch(re.escape(name) + r'_\d+\.json', os.path.basename(f)): Q.append((src, name, int(f[:-5].rsplit('_', 1)[1])))
    with multiprocessing.Pool(int(os.environ.get('JOBS', 3))) as p: W = list(p.imap(work, Q))
    R = [r for L, *_ in W for r in L]; G, pick, bad = {}, json.load(open(out, encoding='utf8')) if os.path.exists(out) else {}, []
    for _, id, M in W:
        pick.setdefault('seam', {}).pop(id, None)
        if M: pick['seam'][id] = M; print('다시 나눔', id)
    for r in R: G.setdefault(r[0], []).append(r)
    for r in R:
        if r[10] is not None: pick.setdefault('turn', {})[f'{r[0]}_{r[2]}'] = r[10]
    for name in {r[1] for r in R}: pick[name] = sorted({r[2] for r in R if r[1] == name})
    for key, L in G.items():
        m = min(r[6] for r in L); hot_ = hot(L[0][3], L[0][4]); L.sort(key=lambda r: r[5] + (.3 if hot_ else .1) * (r[6] / m - 1) - (.012 * r[7] if hot_ else 0) + .5 * r[8]); b = L[0]; old = pick.get(key, {}); good = [r for r in L if r[5] < .2 and not r[8]]
        if b[1] in OFTEN and len(good) > 1 and len(good) == len(L): pick.pop(key, None) if not old else None; pick.setdefault(key, {**old}); pick[key].pop('take', None)
        else: pick[key] = {**old, 'take': b[2]}
        if not pick[key]: pick.pop(key)
        if b[5] > .3 or b[8]: bad.append(b)
        print(f"{key} {b[1]:9} {b[3][:30]:<30} " + '  '.join(f'{r[2]}:{r[5]:.2f}/{r[6]:.2f}초/{r[7]:.0f}{"끝" if r[8] else ""}' for r in L))
    json.dump(pick, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0); print(len(G), '줄. 들어 볼 것', len(bad))
    for b in bad: print('  ', b[0], b[1], b[2], f'{b[5]:.2f}', '끝이 잘림' if b[8] else '', b[3], '|', ' | '.join(b[9]))
if __name__ == '__main__': main()
