"""대본을 일레븐랩스에 보낼 일감으로 옮긴다.  eleven_make.py 게임폴더 [묶음 이름 ...]   이름이 없으면 묶음마다 글자 수만 보여 준다
  말과 말하는 이는 lines.js, 말투는 tools/voice/scenes.py 를 그대로 쓴다. 승호리 마지막은 여기서 줄마다 따로 적는다(HOW)
  일레븐랩스는 한 번에 여러 사람이 주고받을 수 있으니, 게임에서 이어지는 말은 한 묶음으로 보낸다"""
import importlib.util, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = sys.argv[1] if len(sys.argv) > 1 else '../game'
T = {i: s.split('|', 1) for i, s in re.findall(r"(\w+): '((?:[^'\\]|\\.)*\|(?:[^'\\]|\\.)*)'", open(os.path.join(GAME, 'lines.js'), encoding='utf8').read())}
sp = importlib.util.spec_from_file_location('scenes_', os.path.join(GAME, 'tools', 'voice', 'scenes.py')); sc = importlib.util.module_from_spec(sp); sys.dont_write_bytecode = True; sp.loader.exec_module(sc)
REPLY = {a: b for a, b in re.findall(r"(r\d+): '(r\d+)'", re.search(r'const REPLY = \{[^}]*\}', open(os.path.join(GAME, 'lines.js'), encoding='utf8').read()).group(0))}
# 구글 음성에 맞추어 자막을 줄여 둔 줄은, 대본의 본디 말로 녹음한다. KEEP 은 줄인 쪽이 나은 것
KEEP = ['r124', 'r457']; FULL = {i: sc.Q[i][2] for i in T if i in sc.Q and sc.Q[i][2] != T[i][1] and i not in KEEP}
for i, x in FULL.items(): T[i] = [T[i][0], x]
WHOM = ['young soldier', 'very young soldier', 'older soldier', 'ground controller', 'older commander', 'low gravelly voice', 'old pilot telling one friend across the table', 'older man talking to his brother']      # 목소리 자체가 맡는 것은 말투에서 뺀다
# 승호리 마지막. 엔진 소리 위로 지르는 무전, 짧게 받아치기, 그리고 갑자기 낮아지는 덕수
HOW = {
'r431': 'shouting over a roaring engine, urgent', 'r432': 'straining against the turn, hoarse', 'r433': 'shouting, rough, very fast', 'r458': 'yelling, louder', 'r434': 'furious, through gritted teeth',
'r435': 'hard shouted order', 'r436': 'shouting back at once, confident', 'r437': 'angry, cutting in', 'r438': 'shouting, rough, certain', 'r439': 'roaring, alarmed', 'r440': 'through gritted teeth, loud', 'r441': 'one raw yell',
'r442': 'coughing, shouting, straining', 'r443': 'shouted order', 'r444': 'straining hard, out of breath', 'r445': 'desperate shouted order, hoarse', 'r446': 'out of breath, suddenly quiet', 'r447': 'low, calm, breathing hard',
'r448': 'low, flat', 'r449': 'low, harder', 'r450': 'hoarse shout, cracking', 'r456': 'quiet, careful', 'r451': 'low, holding it in', 'r457': 'long pause, barely audible' }
def how(i):
    if i in HOW: return HOW[i]
    s = sc.Q[i][3] if i in sc.Q else ''; L = [p.strip() for p in s.split(',')]; L = [p for p in L if p and p not in WHOM]; o = ''
    for p in L:
        if len(o) + len(p) > 40: break
        o += (', ' if o else '') + p
    return o
G = {}
def group(name, ids):
    ids = ids.split() if isinstance(ids, str) else ids; miss = [i for i in ids if i not in T]; assert not miss, (name, miss); G[name] = ids
def span(a, b, skip=''):      # lines.js 에 적힌 차례대로
    K = list(T); s = skip.split(); return [i for i in K[K.index(a):K.index(b) + 1] if i not in s]
group('m4_hit', 'r431 r432 r433 r458 r434 r435 r436 r437 r438 r439 r440 r441 r442 r443 r444 r445 r446 r447'); group('m4_after', 'r448 r449 r450 r456 r451 r457')
done = set(sum(G.values(), [])); run = []; last = None; no = {}
def flush():
    global run
    if run: k = run[0]; m = re.match(r'([a-z]+)(\d)?', k); n = f"{'m' + m[2] if m[2] and m[1] != 'g' else 'm0' if m[1] == 'p' else 'all'}_{m[1]}"; no[n] = no.get(n, 0) + 1; group(f'{n}{no[n]}', run); run = []
late = set(REPLY.values()); order = []      # 받아치는 말은 앞말 바로 뒤에서 읽힌다
for i in T:
    if i in late: continue
    while i: order.append(i); i = REPLY.get(i)
for i in order:
    if i in done: continue
    m = re.match(r'([a-z]+)(\d)?', i); who = T[i][0] if m[1] == 'g' else ''; key = (m[1], m[2] if m[1] != 'g' else '', who)
    if key != last or len(run) >= (14 if m[1] != 'n' else 20): flush()
    run.append(i); last = key
flush()
def lines(name): return [[i, T[i][0], (f'[{how(i)}] ' if how(i) else '') + T[i][1]] for i in G[name]]
def task(name, **o): return {'do': 'talk', 'id': name, 'lines': lines(name), **o}
if __name__ == '__main__':
    if len(sys.argv) > 2: json.dump([task(n) for n in sys.argv[2:]], sys.stdout, ensure_ascii=False, indent=1)
    else:
        a = b = 0
        for n in G: L = lines(n); x = sum(len(T[i][1]) for i in G[n]); y = sum(len(q[2]) for q in L); a += x; b += y; print(f"{n:10} {len(L):3}줄  말 {x:4}자  말투까지 {y:4}자  {''.join(sorted(set(q[1] for q in L)))}  {' '.join(G[n])}"[:230])
        print('모두', sum(len(v) for v in G.values()), '줄. 말', a, '자, 말투까지', b, '자'); print('말투가 없는 줄', [i for i in T if not how(i)])
