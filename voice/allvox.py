"""나머지 임무의 새 음성(h0~h2)이 들어온 뒤에 한 번에: 고르기, 무전 입히기, 자막 되돌리기, 묶음 새로 만들기.  allvox.py 게임폴더 단계(pick, dress, text, pack)"""
import sys, os, json, glob, re, shutil, subprocess as sp
W, step = sys.argv[1], sys.argv[2]; EL = '/home/user/el/'; TALK = '/home/user/wt/voice/voice/eleven/talk'; PY = '/home/user/py/bin/python'; V = W + '/tools/voice/'
ENV = {**os.environ, 'ASR': '/home/user/asr/ko/sherpa-onnx-zipformer-korean-2024-06-24', 'SENSE': '/home/user/asr/sense/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17'}
ids = [t['id'] for k in range(3) for t in json.load(open(f'/tmp/eleven_{k}.json'))['tasks'] if t['do'] == 'talk']
if step == 'pick':      # 받아쓰기는 무거우니 넷으로 나누어 둘씩
    names = [[n for n in sorted(os.path.basename(p)[:-4] for p in glob.glob(f'{TALK}/{i}_[0-9].mp3'))] for i in ids]; miss = [i for i, n in zip(ids, names) if not n]; print('없는 일감', miss)
    P = [[] for _ in range(4)]
    for n in sorted(names, key=lambda n: -sum(os.path.getsize(f'{TALK}/{q}.mp3') for q in n)): min(P, key=lambda p: sum(os.path.getsize(f'{TALK}/{q}.mp3') for q in p)).extend(n)
    for two in (P[:2], P[2:]):
        R = [(k, sp.Popen([PY, V + 'best.py', TALK, f'{EL}h_{k}.json', *p], env=ENV, stdout=open(f'{EL}h_{k}.txt', 'w'), stderr=sp.STDOUT)) for k, p in enumerate(two, 0 if two is P[0:2] or two == P[:2] else 2) if p]
        for k, r in R: print(k, r.wait())
    A = {}
    for k in range(4):
        if os.path.exists(f'{EL}h_{k}.json'): A.update(json.load(open(f'{EL}h_{k}.json')))
    json.dump(A, open(EL + 'h_all.json', 'w'), ensure_ascii=False, indent=0); print('고른 줄', len(A))
if step == 'dress':
    print(sp.run([PY, V + 'dress.py', EL + 'h_all.json', EL + 'h'], env=ENV, capture_output=True, text=True).stdout[-600:]); F = EL + 'final'; os.makedirs(F, exist_ok=True); O = {}
    for d in ('h', 'g_all', 'g_m4', 'pick_f2'):      # 뒤엣것이 이긴다. 승호리의 그 장면은 pick_f2(끝 글자가 잘렸던 r433, r434 를 고친 것)
        for p in glob.glob(f'{EL}{d}/*.wav'): shutil.copy(p, F)
        O.update(json.load(open(f'{EL}{d}/open.json')) if os.path.exists(f'{EL}{d}/open.json') else {})
    json.dump(O, open(F + '/open.json', 'w')); print('모두', len(glob.glob(F + '/*.wav')))
    print(sp.run([PY, os.path.dirname(os.path.abspath(__file__)) + '/lift.py', F, F], capture_output=True, text=True).stdout)      # 엔진 소리에 묻히던 줄만 조금 키운다. 새로 복사한 다음에 한 번만
if step == 'text':      # 지금 음성에 맞춰 줄여 둔 자막을 본디 말로. 새 외침 두 마디도 넣는다
    sys.argv = ['x', W]; sys.path.insert(0, '/home/user/wt/voice/voice'); import eleven_make as M
    p = W + '/lines.js'; s = open(p, encoding='utf8').read(); n = 0
    for i in 'n11 b13 r120 n16 r205 b24 b34 b42 r505 r513 n53 n63 r611 r711 r714'.split():
        m = re.search(r"\b%s: '((?:[^'\\]|\\.)*)'" % i, s); new = M.T[i][0] + '|' + M.T[i][1]
        if m.group(1) != new: s = s[:m.start(1)] + new.replace("'", "\\'") + s[m.end(1):]; n += 1; print(i, m.group(1), '→', new)
    if 'g35:' not in s: a = "g31: 'W|"; assert s.count(a) == 1; s = s.replace(a, "g35: 'W|탄 떨어졌다! 네가 잡아!', g35_b: 'W|난 탄 없다! 대신 잡아!', " + a)
    open(p, 'w', encoding='utf8').write(s); print('되돌린 줄', n)
if step == 'pack': print(sp.run([PY, V + 'pack.py', EL + 'final'], env=ENV, capture_output=True, text=True, cwd=W).stdout[-1500:])
