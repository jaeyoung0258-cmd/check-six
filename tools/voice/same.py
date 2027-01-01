"""음성이 말하는 것과 자막이 같은지 본다. 줄마다 잘라서 두 가지로 받아쓰고, 자막의 마디(쉼표와 마침표 사이)가 양쪽 어디에도 안 나오면 적는다
  ASR=한국어transducer폴더 SENSE=sense-voice폴더 python3 same.py [번호나 앞 글자 …]      예) same.py r5 n b42
  둘 다 sherpa-onnx 의 asr-models 에 있다(k2-fsa-zeroth-korean, sense-voice-zh-en-ja-ko-yue). 소리치는 줄은 받아쓰기가 약하니, 나온 줄은 귀로 확인할 것"""
import glob, json, os, re, subprocess, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sherpa_onnx
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def table(): return json.loads(subprocess.run(['node', '-e', "const fs=require('fs'),vm=require('vm'),c=vm.createContext({});vm.runInContext(['lines.js','voxtab.js'].map(f=>fs.readFileSync(process.argv[1]+'/'+f,'utf8')).join(';')+';this.L=LINES;this.V=VOXTAB;',c);console.log(JSON.stringify([c.L.T,c.V]))", ROOT], capture_output=True, text=True, check=True).stdout)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').copy()
def ears():
    D, f = os.environ['ASR'], lambda k: sorted(glob.glob(f"{os.environ['ASR']}/{k}*.onnx"), key=lambda p: 'int8' in p)[0]; n = os.cpu_count() or 2
    return [sherpa_onnx.OfflineRecognizer.from_transducer(encoder=f('encoder'), decoder=f('decoder'), joiner=f('joiner'), tokens=D + '/tokens.txt', num_threads=n, sample_rate=16000, feature_dim=80, decoding_method='modified_beam_search'),
            sherpa_onnx.OfflineRecognizer.from_sense_voice(model=os.environ['SENSE'] + '/model.onnx', tokens=os.environ['SENSE'] + '/tokens.txt', num_threads=n, language='ko', use_itn=False)]
def hear(R, y): s = R.create_stream(); s.accept_waveform(16000, np.concatenate([np.zeros(6400, 'f4'), y / max(1e-6, np.abs(y).max()) * .7, np.zeros(8000, 'f4')]).astype('f4')); R.decode_stream(s); return s.result.text.strip()
def jamo(s):
    o = ''
    for c in re.sub(r'[^가-힣0-9a-zA-Z]', '', s):
        k = ord(c) - 0xAC00; o += c if not 0 <= k < 11172 else chr(0x1100 + k // 588) + chr(0x1161 + k % 588 // 28) + (chr(0x11A7 + k % 28) if k % 28 else '')
    return o
def part(p, t):      # p 가 t 안의 어딘가에 얼마나 비슷하게 나오는가. 0 이면 그대로 있다
    a, b = jamo(p), jamo(t); D = [0] * (len(b) + 1)
    for i, x in enumerate(a, 1):
        q = [i]
        for j, y in enumerate(b, 1): q.append(min(D[j] + 1, q[-1] + 1, D[j - 1] + (x != y)))
        D = q
    return min(D) / max(1, len(a))
def main():
    T, V = table(); E = ears(); P, bad = {}, []; want = sys.argv[1:]; n = 0
    for id in sorted(V):
        if want and not any(id.startswith(w) for w in want): continue
        q = V[id]; x = P.get(q[0]); x = P.setdefault(q[0], load(f'{ROOT}/war/vox/{q[0]}.mp3')) if x is None else x
        for i, at, du in [(id, q[1], q[2])] + [(f"{id}_{'bcd'[k]}", *z) for k, z in enumerate(q[3] if len(q) > 3 and q[3] else [])]:
            t = T[i].split('|', 1)[1]; y = x[int(at * 16000):int((at + du) * 16000)]; H = [hear(r, y) for r in E]; n += 1
            for p in [p.strip() for p in re.split(r'[,.?!]', t) if p.strip()]:
                s = min(part(p, h) for h in H)
                if s > .55: bad.append((s, i, p, t, *H))
    for s, i, p, t, a, b in sorted(bad, key=lambda q: -q[0]): print(f'{s:.2f} {i} 「{p}」 | {t} | ① {a} | ② {b}')
    print(n, '줄을 들음. 적힌 마디', len(bad))
if __name__ == '__main__': main()
