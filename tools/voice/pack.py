"""dress.py 가 낸 소리를 임무마다 한 파일로 묶고 voxtab.js 를 쓴다.  python3 pack.py 폴더
  폴더 안의 <번호>.wav. 여러 번 나오는 말은 <번호>_b, <번호>_c 도 있으면 번갈아 쓴다(자막도 lines.js 의 같은 이름을 쓴다)"""
import json, os, re, subprocess, sys, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenes
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = os.path.join(ROOT, 'war', 'vox'); R = 32000; RATE = '96k'
T = re.findall(r"(\w+): '(?:[^'\\]|\\.)*\|(?:[^'\\]|\\.)*'", open(os.path.join(ROOT, 'lines.js'), encoding='utf8').read()); pack = lambda k: 'g' if k[0] == 'g' else 'm0' if k[0] == 'p' else 'm' + k[1]
def main():
    d = sys.argv[1]; has = lambda n: os.path.exists(f'{d}/{n}.wav'); P, TAB, tot = {}, {}, 0; os.makedirs(OUT, exist_ok=True)
    for k in [k for k in T if '_' not in k and has(k)]:
        for n in [k] + [k + s for s in ('_b', '_c') if has(k + s)]:
            y, r = sf.read(f'{d}/{n}.wav'); assert r == R, n; q = P.setdefault(pack(k), [np.zeros(int(R * .14))]); at = [round(sum(len(z) for z in q) / R, 3), round(len(y) / R, 3)]; q += [y, np.zeros(int(R * .22))]
            if n == k: TAB[k] = [pack(k), *at]
            elif len(TAB[k]) == 3: TAB[k].append([at])
            else: TAB[k][3].append(at)
        if scenes.loud(k): TAB[k] = (TAB[k] + [0])[:4] + [1]
    f = d + '/open.json'      # 말의 앞뒤로 무전이 열려 있는 줄. 자막은 말하는 동안만 띄운다
    for k, v in (json.load(open(f)) if os.path.exists(f) else {}).items():
        if k in TAB: TAB[k] = (TAB[k] + [0, 0])[:5] + [v]
    for n, q in P.items():
        w, o = f'/tmp/_{n}.wav', os.path.join(OUT, n + '.mp3'); sf.write(w, np.concatenate(q), R); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', RATE, '-compression_level', '0', '-write_xing', '1', o], check=True); tot += os.path.getsize(o); print(n, len(q) // 2, '줄', round(sum(len(z) for z in q) / R, 1), '초', os.path.getsize(o))
    open(os.path.join(ROOT, 'voxtab.js'), 'w', encoding='utf8').write("'use strict';\n/* 말마다의 목소리의 자리. [묶음, 시작, 길이(초), [[다른 녹음의 시작, 길이] …] 나 0, 급한 말이면 1, [자막을 띄우는 초, 지우는 초]]。tools/voice/pack.py 가 쓴다 */\nconst VOXTAB = " + json.dumps(TAB, ensure_ascii=False, separators=(',', ':')).replace('"', "'") + ';\n'); print(len(TAB), '줄', tot, '소리 없는 줄', [k for k in T if '_' not in k and k not in TAB])
if __name__ == '__main__': main()
