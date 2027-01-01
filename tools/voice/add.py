"""새로 낸 줄만 지금 묶음에 끼워 넣는다(pack.py 는 모든 줄을 처음부터 다시 묶으므로, 원래 녹음이 옆에 없을 때는 이것).  python3 add.py 폴더 [번호 …]
  폴더 안의 <번호>.wav(32000Hz)。이미 있는 번호는 새것으로 바꾼다. <번호>_b, <번호>_c 는 번갈아 쓰는 말로 들어간다.
  묶음에 남는 줄은 mp3 를 풀어 그 자리를 그대로 잘라 쓴다. 한 번 더 눌리므로 같은 묶음에 여러 번 돌리지 말고, 새 줄을 다 모아서 한 번에 넣을 것"""
import json, os, re, subprocess, sys, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenes
from pack import ROOT, OUT, R, RATE, T, pack
def table(): return json.loads(re.search(r'const VOXTAB = (\{.*\});', open(os.path.join(ROOT, 'voxtab.js'), encoding='utf8').read(), re.S).group(1).replace("'", '"'))
def main():
    d = sys.argv[1]; new = {f[:-4] for f in os.listdir(d) if f.endswith('.wav') and (len(sys.argv) < 3 or f[:-4] in sys.argv[2:])}; TAB = table(); f = d + '/open.json'; wide = json.load(open(f)) if os.path.exists(f) else {}; lost = [n for n in new if n not in T]; assert not lost, f'lines.js 에 없는 번호 {lost}'
    for p in sorted({pack(n) for n in new}):
        o = os.path.join(OUT, p + '.mp3'); old = np.zeros(0)
        if os.path.exists(o): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', o, '-ar', str(R), '-ac', '1', f'/tmp/_{p}_old.wav'], check=True); old = sf.read(f'/tmp/_{p}_old.wav')[0]
        cut = lambda a, n: old[int(a * R):int((a + n) * R)]; q = [np.zeros(int(R * .14))]; put = lambda y: (q.append(y), q.append(np.zeros(int(R * .22))), [round(sum(len(z) for z in q[:-2]) / R, 3), round(len(y) / R, 3)])[2]
        for k in [k for k in T if '_' not in k and pack(k) == p]:
            was = TAB.get(k); takes = []
            for j, s in enumerate(('', '_b', '_c')):
                n = k + s
                if n in new: y, r = sf.read(f'{d}/{n}.wav'); assert r == R, n; takes.append(y)
                elif was and j == 0: takes.append(cut(*was[1:3]))
                elif was and len(was) > 3 and was[3] and len(was[3]) >= j: takes.append(cut(*was[3][j - 1]))
            if not takes: continue
            at = [put(y) for y in takes]; e = [p, *at[0]] + ([at[1:]] if len(at) > 1 else []); hot = scenes.loud(k); w = wide.get(k) if k in new else (was[5] if was and len(was) > 5 else None)
            if hot or w: e = (e + [0])[:4] + [1 if hot else 0]
            TAB[k] = e + ([w] if w else [])
        w = f'/tmp/_{p}.wav'; sf.write(w, np.concatenate(q), R); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', RATE, '-compression_level', '0', '-write_xing', '1', o], check=True); print(p, len(q) // 2, '줄', round(sum(len(z) for z in q) / R, 1), '초', os.path.getsize(o))
    TAB = {k: TAB[k] for k in T if k in TAB}; head = open(os.path.join(ROOT, 'voxtab.js'), encoding='utf8').read().split('const VOXTAB')[0]
    open(os.path.join(ROOT, 'voxtab.js'), 'w', encoding='utf8').write(head + 'const VOXTAB = ' + json.dumps(TAB, ensure_ascii=False, separators=(',', ':')).replace('"', "'") + ';\n'); print(len(TAB), '줄, 소리 없는 줄', [k for k in T if '_' not in k and k not in TAB])
if __name__ == '__main__': main()
