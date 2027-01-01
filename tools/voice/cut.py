"""통째로 받은 장면에서 줄마다의 자리를 찾는다.  ASR=받아쓰기모델폴더 python3 cut.py 장면 녹음.flac …      → 녹음.json [{id, parts [[시작, 끝] …], ok 맞은 정도, heard}]
  소리가 난 덩어리를 차례대로 줄에 나누어 준다. 받아쓴 글이 대본과 가장 잘 맞고, 길이가 글자 수에 어울리는 나누기를 고른다
  받아쓰기는 sherpa-onnx 의 한국어 transducer(encoder, decoder, joiner, tokens.txt)"""
import glob, json, os, re, subprocess, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenes
NUM = {'1944': '천구백사십사', '38': '삼십팔', '49': '사십구', '48': '사십팔', '51': '오십일', '12': '십이', '15': '십오', '1': '일', '3': '삼', '5': '오', '8': '팔'}
han = lambda s: re.sub(r'[^가-힣]', '', re.sub(r'\d+', lambda m: NUM.get(m[0], m[0]), s)); _R = []
def load(p, r): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(r), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').copy()
def hear(x):
    if not _R: import sherpa_onnx; D = os.environ['ASR']; f = lambda k: sorted(glob.glob(f'{D}/{k}*.onnx'), key=lambda p: 'int8' not in p)[0]; _R.append(sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f('encoder'), decoder=f('decoder'), joiner=f('joiner'), tokens=D + '/tokens.txt', num_threads=2, sample_rate=16000, feature_dim=80))
    s = _R[0].create_stream(); s.accept_waveform(16000, np.concatenate([np.zeros(4800, 'f4'), x, np.zeros(8000, 'f4')])); _R[0].decode_stream(s); return s.result.text.strip()
def far(a, b):      # 글자의 첫소리, 가운뎃소리, 끝소리가 몇이나 같은지
    if a == b: return 0
    q = lambda c: (ord(c) - 0xAC00) // 588, lambda c: (ord(c) - 0xAC00) // 28 % 21, lambda c: (ord(c) - 0xAC00) % 28; return 1 - sum(f(a) == f(b) for f in q) / 3 * .7
def match(want, got):
    a, b = han(want), han(got); M = np.zeros((len(a) + 1, len(b) + 1)); M[:, 0] = np.arange(len(a) + 1); M[0] = np.arange(len(b) + 1)
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1): M[i, j] = min(M[i - 1, j - 1] + far(a[i - 1], b[j - 1]), M[i - 1, j] + 1, M[i, j - 1] + 1)
    return float(1 - M[-1, -1] / max(1, len(a)))
def blocks(x, r=24000, gap=14):
    m = int(r * .01); e = np.sqrt((x[:len(x) // m * m].reshape(-1, m) ** 2).mean(1) + 1e-12); f = np.array([e[max(0, i - 150):i + 150].max() for i in range(len(e))]); i = np.where((e > f * .07) & (e > e.max() * .006))[0]; return [(g[0] * .01, (g[-1] + 1) * .01) for g in np.split(i, np.where(np.diff(i) > gap)[0] + 1) if len(g) >= 4]
def find(path, texts):      # 줄 사이를 거의 안 쉬고 이어 말한 녹음도 있어서, 더 잘게도 나누어 보고 나은 쪽을 쓴다
    L = [find_(path, texts, g) for g in (14, 8)]; return max(L, key=lambda R: sum(r['ok'] if r else 0 for r in R))
def find_(path, texts, gap):
    y = load(path, 16000); B = blocks(load(path, 24000).astype('f8'), gap=gap); n, m = len(B), len(texts); S = {}
    def score(i, j, t):
        a, b = B[i][0], B[j][1]
        if (i, j) not in S: S[i, j] = hear(y[max(0, int((a - .05) * 16000)):int((b + .08) * 16000)])
        return match(t, S[i, j]) * 2 - abs(np.log(max(.1, b - a) / (len(han(t)) * .17 + .1))) * .8
    F = np.full((m + 1, n + 1), -1e9); F[0] = [-.15 * k for k in range(n + 1)]; P = {}
    for q in range(1, m + 1):
        for e in range(1, n + 1):
            best, arg = F[q, e - 1] - .15, 0
            for w in range(1, 9):
                if e < w or B[e - 1][1] - B[e - w][0] > 8: break
                v = F[q - 1, e - w] + score(e - w, e - 1, texts[q - 1])
                if v > best: best, arg = v, w
            F[q, e], P[q, e] = best, arg
    R, q, e = [None] * m, m, n
    while q and e:
        w = P[q, e]
        if w: R[q - 1] = (e - w, e - 1); q -= 1
        e -= w or 1
    return [r and {'parts': [[round(u, 2), round(v, 2)] for u, v in B[r[0]:r[1] + 1]], 'heard': S[r], 'ok': round(match(t, S[r]), 2)} for t, r in zip(texts, R)]
if __name__ == '__main__':
    k = sys.argv[1]; N = scenes.rows(k)
    for p in sys.argv[2:]:
        L = [{'id': q[1], **l} for q, l in zip(N, find(p, [q[2] for q in N])) if l]; json.dump(L, open(os.path.splitext(p)[0] + '.json', 'w'), ensure_ascii=False, indent=0); print(p, len(L), '/', len(N), '줄, 맞은 정도', round(float(np.mean([l['ok'] for l in L])), 2), '흐린 줄', [(l['id'], l['ok'], l['heard']) for l in L if l['ok'] < .6])
