"""公開の前に回す試験を、続けて全部。1つが1行。だめな物は最後の数行も出る。全部で45分ほど
  python3 all.py [halt endflow ...]      名前を書けばそれだけ。fit と書けば字のはみ出しの6つ(35分ほど)
くわしい記録は work/out/all_名前.txt"""
import os, subprocess, sys, time
T = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('CS_OUT') or os.path.join(T, '../../work/out'); os.makedirs(OUT, exist_ok=True)
PLAY = {'cover': ['cover.py'], 'versus': ['pair.py', 'versus'], 'duo': ['pair.py', 'duo'], 'rooms': ['rooms.py'], 'lobby': ['lobby.py'], 'endflow': ['endflow.py'], 'halt': ['halt.py'], 'parade': ['parade.py'], 'mash': ['mash.py'], 'taps': ['taps.py'], 'keys': ['keys.py'], 'early': ['early.py'], 'skies': ['skies.py'], 'chapter': ['chapter.py'], 'diary': ['diary.py'], 'maps': ['maps.py', 'fight', 'leave']}
FIT = {'fit_' + k: [f'fit/{k}.py'] for k in ('free', 'end', 'medal', 'drill', 'paint', 'lang')}; ALL = {**PLAY, **FIT}
want = [n for a in sys.argv[1:] for n in (FIT if a == 'fit' else [a])] or list(PLAY); odd = [n for n in want if n not in ALL]; bad = []
if odd: sys.exit(f'모르는 이름 {odd}\n쓸 수 있는 이름: {" ".join(ALL)} fit')
for n in want:
    t = time.time(); f = os.path.join(OUT, f'all_{n}.txt')
    with open(f, 'w', encoding='utf8') as o:
        try: code = subprocess.run([sys.executable, os.path.join(T, ALL[n][0]), *ALL[n][1:]], stdout=o, stderr=subprocess.STDOUT, timeout=1500).returncode
        except subprocess.TimeoutExpired: code = '25분을 넘김'
    print(f"{n:<11} {'ok' if code == 0 else '문제'} {time.time() - t:5.0f}초", flush=True)
    if code != 0: bad.append(n); print('    ' + '\n    '.join(q[:300] for q in open(f, encoding='utf8').read().strip().split('\n')[-4:]), flush=True)
print('문제 없음' if not bad else '문제 ' + ' '.join(bad)); sys.exit(1 if bad else 0)
