"""편대전과 동반 출격을 여러 창으로. 목록과 링크로 모여 편을 나누고, 같이 싸우고, 빠지고, 뒤늦게 들어온다
  python3 teamroom.py [four friends eight idle wing look look_en look_ja]      絵は teamroom_*.jpg
  four 넷이 2대2. 席と편、機体の位置が全部の窓で合うか、途中で抜けた席に컴퓨터が入るか、途中で来た人が次の判から加わるか、結果が同じか
  friends 친구만。링크で来た二人が同じ편で컴퓨터二人と  eight 4대4 を여섯 사람と컴퓨터 둘で最後まで(重いので、時計は少し遅れてもよい)  look 대기실に何人もいる時の絵
  idle 혼자 컴퓨터 셋과. 내가 떨어져 컴퓨터만 남으면 20초 뒤에 판정하는가
  wing 동반 출격。셋이 시작하고, 넷째가 출격 중에 와서 다음 편대부터 합류하고, 하나가 창을 닫고, 모두 떨어져 끝난 뒤 다시 출격
描かずに進めるので、絵の要る所だけ描く。仲介サーバーは自分で立てる"""
from hands import *
U = here(); relay(); BAD = []; ok = lambda c, w: (note('  확인' if c else '  틀림', w), BAD.append(w) if not c else None)
TAG = f'{os.getpid() % 9973}'
class Seat(Phone):      # いくつもの窓をいちどに開く。1つずつ待つと、8つで2分かかる
    def __init__(s, b, hall, name, url=None, **kw):
        s.name = name; s.bad = []; s.errs = []; s.c = b.new_context(**{'viewport': {'width': 844, 'height': 390}, 'device_scale_factor': 1, 'has_touch': True, 'is_mobile': True, 'locale': 'ko-KR', 'timezone_id': 'Asia/Seoul', **kw}); s.c.add_init_script(f'window.__p2p = {json.dumps(GOOD)};' + DIM + f"window.__p2p.hall = 't{hall}{TAG}';" + keep(VET)); s.g = s.c.new_page(); watch(s.g, s.errs); s.g.goto(url or U, wait_until='commit')
    def ready(s): s.until(READY, 240); return s
def open_(b, hall, *names, **kw): L = [Seat(b, hall, n, **kw) for n in names]; [q.ready() for q in L]; return L if len(L) > 1 else L[0]
def named(A, n): A.js(f"Object.assign(MEET.own, {{ name: {json.dumps(n)}, no: -1, pick: 1 }}); MEET.S.net?.setWho({{ name: {json.dumps(n)} }}); 0"); return A
def snap(A, n): A.g.screenshot(path=f'{OUT}teamroom_{n}.jpg', type='jpeg', quality=85)      # 後ろの景色は黒いまま、字と釦だけ。景色ごと撮るのは look
def list_(A): A.js("$('cvMulti').click(); 0"); A.until("!$('rooms').hidden", 10); return A
def make(A, n, pub=1, k=1): A.wait(1600); pub or A.tap('#rmWho button[data-v="0"]'); A.tap(f'#rmModes button[data-v="{k}"]'); A.until("page === 'meet' && !!MEET.S.net?.order", 30); A.wait(300); k > 0 and A.js('MEET.own.size[MEET.S.open]') != n and A.tap(f'#mtSize button[data-v="{n}"]'); return A
CAN = "!!$('rmList').querySelector('button:enabled b')?.textContent && [...$('rmList').querySelectorAll('button:enabled')].length > 1"
def join(A, what='합류'): A.until(CAN, 15); q = A.js("$('rmList').firstElementChild.innerText.replace(/\\n+/g, ' | ')"); note(A.name, '목록 첫 줄', q); ok(what in q, f'들어가는 단추가 {what}'); A.tap('#rmList button'); A.until("page === 'meet' && !!MEET.S.net?.order", 20); return A
def seats(L, n, sec=30): [q.until(f'MEET.S.net?.order && MEET.S.net.roster().length === {n}', sec) for q in L]
SIDES = "(() => { const T = MEET.S.net, C = T.sides(); return T.roster().map((q, i) => [q.a[1], C[i]]); })()"
def same(L, what): Q = [A.js(SIDES) for A in L]; note('편', Q[0]); ok(all(q == Q[0] for q in Q), f'{what}: 모두의 화면에서 편이 같음'); return dict(map(tuple, Q[0]))
RIDE = "$('meet').classList.contains('ride') && !PICKUI.busy && MEET.S.step === 1"; FIGHT = "mode === 'fight' && !!fight?.net && !fight.over"
def begin(L):      # 누구나 들어오는 部屋は、人が来た時点で기종の画面へ進んでいる
    L[0].wait(1500); L[0].js('MEET.S.step') or [q.tap('#mtGo') for q in L]; [q.until(RIDE, 40) for q in L]; L[0].wait(1200); [q.tap('#mtGo') for q in L]; [q.until(FIGHT, 60) for q in L]
AT = """at => new Promise(r => { const go = () => { const t = performance.timeOrigin + performance.now(); if (t < at) return setTimeout(go, Math.min(12, at - t)); const w = fight, N = w?.net; r(N?.by ? { t: w.t, n: N.M.n, seat: N.mine, P: N.by.map(o => [+o.alive, Math.round(o.hp), o.pos[0], o.pos[1], o.pos[2]]) } : null); }; go(); })"""
def sample(L):      # 同じ時刻の姿を、全部の窓から取る
    at = time.time() * 1000 + 350 + 60 * len(L); [q.js(f"window.__at = ({AT})({at}); 0") for q in L]; return [q.js('window.__at') for q in L]
def apart(L, times=6):      # 持ち主の窓での位置と、ほかの窓での位置のずれ(m)
    D = []
    for _ in range(times):
        Q = sample(L); own = {q['seat']: q['P'][q['seat']] for q in Q if q}
        D += [math.dist(q['P'][k][2:], o[2:]) for q in Q if q for k, o in own.items() if k != q['seat'] and o[0] and q['P'][k][0]]; L[0].wait(700)
    D.sort(); note('자리의 어긋남(m)', '가운데', round(D[len(D) // 2]), '95%', round(D[int(len(D) * .95)]), '최대', round(D[-1]), f'{len(D)}번'); return D
PILOT = lambda k: f"MEET.keys = (A => () => fight.t < DUEL.READY ? {{ x: 0, y: 0 }} : DUEL.brain(fight, A, {{ wit: .8, seed: {k} }}, 1 / 60))({{}}); 0"      # 컴퓨터と同じ腕で飛ばす
STATE = "(() => { const M = MEET.S.T?.M, w = fight; return { mode, t: w && +w.t.toFixed(1), M: M && [M.st, M.n, M.w, M.K, M.L], S: M?.S?.map(q => [q[1], q[3], TABLE.isBot(q[0]) ? 'bot' : '']), hp: w?.net?.by?.map(o => o.alive ? Math.round(o.hp) : 0), spec: MEET.S.spec }; })()"
def state(L, tag=''): [note(q.name, tag, json.dumps(q.js(STATE), ensure_ascii=False)) for q in (L if isinstance(L, list) else [L])]
DOWN = "fight.me.hp = 0; fight.me.why = 'fire'; fight.me.hitBy = { by: fight.foe, how: 'gun', t: fight.t }; 0"
# この窓が動かしている컴퓨터のうち、side の機体を落とす
CREW = lambda side: f"for (const B of MEET.S.T.crew) if (MEET.S.T.M.S[B.k][3] === {side}) {{ B.w.me.hp = 0; B.w.me.why = 'fire'; B.w.me.hitBy = {{ by: B.w.foe, how: 'gun', t: B.w.t }}; }} 0"
def agree(L, what): Q = [q.js("(() => { const M = MEET.S.T.M; return [M.n, M.w, M.K, M.L, M.S.map(s => TABLE.isBot(s[0]) ? '컴퓨터' : s[1])]; })()") for q in L]; ok(all(q == Q[0] for q in Q), f'{what}: 점수와 격추가 모두 같음 {json.dumps(Q[0], ensure_ascii=False)}'); all(q == Q[0] for q in Q) or note(Q); return Q[0]
def next_round(L, n): [q.until(f"mode === 'end' || (MEET.S.T.M?.n || 0) > {n} && {FIGHT}", 60) for q in L]
def knock(L, side):      # その편の人と컴퓨터を、全員落とす
    for q in L:
        q.js(CREW(side))
        if q.js("fight.net.S[fight.net.mine].team") == side: q.js(DOWN)
def close(L): [BAD.extend([f'{q.name} {e}' for e in q.bad + q.errs]) for q in L]; [q.c.close() for q in L]

def idle(b):
    H = named(open_(b, 'idle', 'H'), '하나'); list_(H); make(H, 2); H.wait(1500); H.tap('#mtSpar'); H.until(RIDE, 40); H.wait(1200); H.tap('#mtGo'); H.until(FIGHT, 60); H.wait(2500); ok(H.js('fight.limit') == 140, f"2대2 한 판의 길이 {H.js('fight.limit')}"); H.js("MEET.S.T.crew.forEach(B => { const f = B.w.me; Object.defineProperty(f, 'hp', { get: () => 100, set() {} }); }); 0")      # 컴퓨터が先に落ちると、その前に終わってしまう
    H.js(DOWN); H.until('fight.net.idle === 2', 5); q = H.js('fight.limit - fight.t'); ok(18 < q <= 20, f'남은 시간이 20초로 {q:.1f}'); H.until('MEET.S.spec === 1', 14); H.wait(700); snap(H, 'idle'); H.until('!!fight.over', 25); H.wait(1400); ok(H.js('fight.over.t >= fight.limit'), '시간으로 끝남'); snap(H, 'idle_over'); H.until("!!MEET.S.T.M?.L", 8); ok(H.js('MEET.S.T.M.L[2]') == 'time', f"판정 {H.js('MEET.S.T.M.L')}"); state(H, '끝'); close([H])
def four(b):
    H, L, X = open_(b, 'four', 'H', 'L', 'X'); [list_(named(q, t)) for q, t in zip((H, L, X), ('하나', '둘이', '셋이'))]; make(H, 2); code = H.js('P2P.code'); join(L); seats([H, L], 2); L.wait(700); join(X); seats([H, L, X], 3); G = named(open_(b, 'four', 'G', url=f'{U}#{code}'), '넷이'); A = [H, L, X, G]; seats(A, 4, 40); H.wait(900);
    q = same(A, '네 사람'); ok(sorted(q.values()) == [0, 0, 1, 1], '둘씩 나뉨'); snap(H, 'four_H'); snap(G, 'four_G')
    begin(A); ok(all(q.js('fight.us.length === 2 && fight.them.length === 2') for q in A), '모두 2대2로 시작'); state(A, '시작'); [q.js(PILOT(k + 3)) for k, q in enumerate(A)]; H.wait(6000); D = apart(A); ok(D[len(D) // 2] < 60 and D[int(len(D) * .95)] < 250, '상대와 동료가 서로의 화면에서 같은 곳에 있음')
    H.wait(14000); state(A, '싸우는 중'); Q = sample(A); note('같은 때의 체력', [[p[1] for p in q['P']] for q in Q if q])
    side = {q.name: q.js('fight.net.S[fight.net.mine].team') for q in A}; note('편', side); foe = [q for q in A if side[q.name] != side['H']]; n = H.js('MEET.S.T.M.n'); out, stay = foe[1], foe[0]
    if stay.js(f"{FIGHT} && fight.me.alive"): stay.js(DOWN)
    stay.wait(4200); state(A, '하나가 떨어진 뒤'); stay.js('MEET.S.spec') == 1 and snap(stay, 'watch')
    note(out.name, '가 창을 닫음'); BAD.extend(f'{out.name} {e}' for e in out.bad + out.errs); out.c.close(); A.remove(out); next_round(A, n); H.wait(1500); q = agree(A, '나간 뒤의 판'); state(A, '다음 판'); ok(H.js(f"MEET.S.T.M.S.filter(q => TABLE.isBot(q[0])).length") == 1, '나간 자리에 컴퓨터가 들어옴')
    N = named(open_(b, 'four', 'N'), '다섯'); list_(N); join(N); N.wait(1500); note(N.name, '대기', N.js("[mode, page, $('mtSay').textContent, $('mtGo').textContent, $('mtGo').disabled, MEET.S.T.roster().length]")); snap(N, 'late'); N.js("!$('mtGo').disabled && $('mtGo').click(); 0"); N.wait(700); note(N.name, '준비', N.js("[$('mtSay').textContent, $('mtGo').textContent]")); n = H.js('MEET.S.T.M.n'); H.js("mode") == 'fight' and knock(A, 1 - side['H']); next_round(A, n); H.wait(1500); state(A + [N], '들어온 뒤')
    if H.js("mode") == 'fight': ok(N.js(FIGHT), '늦게 온 사람이 다음 판에 들어감'); A.append(N); agree(A, '들어온 뒤의 판')
    for _ in range(5):
        if H.js('mode') == 'end': break
        n = H.js('MEET.S.T.M.n'); knock(A, 1 - side['H']); next_round(A, n); H.wait(1200)
    [q.until("mode === 'end'", 40) for q in A]; H.wait(1500); agree(A, '끝'); [note(q.name, q.js("[$('verdict').textContent, $('why').textContent, $('tally').innerText.replace(/\\n+/g, ' ')]")) for q in A]; snap(H, 'end_H'); snap(A[1], 'end_2')
    [q.js("$('again').click(); 0") for q in A]; [q.until(f"{FIGHT} && MEET.S.T.M.n === 1", 60) for q in A]; ok(True, '모두 다시 붙기'); H.wait(1500); agree(A, '다시 붙기'); close(A + ([N] if N not in A else []))

def friends(b):
    H = named(open_(b, 'pals', 'H'), '하나'); list_(H); make(H, 2, 0); ok(H.js("[...$('mtSize').children].filter(b => !b.hidden).length") == 2, '링크로 부르는 방은 2대2까지'); code = H.js('P2P.code'); G = named(open_(b, 'pals', 'G', url=f'{U}#{code}'), '둘이'); A = [H, G]; seats(A, 2, 40); H.wait(1200); q = same(A, '링크로 온 친구'); ok(len(set(q.values())) == 1, '친구는 같은 편에서 시작'); snap(H, 'pals_H'); snap(G, 'pals_G')
    G.tap('#mtTeam .foe'); G.wait(900); q = same(A, '편을 바꿈'); ok(len(set(q.values())) == 2, '빈자리를 누르면 편을 옮김'); G.tap('#mtTeam .foe'); G.wait(900); q = same(A, '다시 돌아옴'); ok(len(set(q.values())) == 1, '돌아옴')
    begin(A); state(A, '시작'); ok(all(q.js("fight.us.length === 2 && fight.us.every(o => !TABLE.isBot(o.net || '')) && fight.them.every(o => TABLE.isBot(o.net))") for q in A), '둘이 한편, 상대는 컴퓨터 둘'); [q.js(PILOT(k + 3)) for k, q in enumerate(A)]; H.wait(6000); D = apart(A); H.wait(9000); state(A, '싸우는 중'); snap(H, 'pals_fight')
    for _ in range(5):
        if H.js('mode') == 'end': break
        n = H.js('MEET.S.T.M.n'); knock(A, 1); next_round(A, n); H.wait(1200); H.js('mode') == 'fight' and agree(A, f'{n}판 뒤')
    [q.until("mode === 'end'", 40) for q in A]; H.wait(1200); agree(A, '끝'); close(A)

def eight(b):
    N = ['하나', '둘이', '셋이', '넷이', '다섯', '여섯']; P = open_(b, 'eight', *[f'P{k}' for k in range(6)]); [list_(named(q, t)) for q, t in zip(P, N)]; H = make(P[0], 4); A = [H]
    for q in P[1:]: join(q); A.append(q); seats(A, len(A)); q.wait(500)
    q = same(A, '여섯 사람'); ok(sorted(q.values()) == [0, 0, 0, 1, 1, 1], '셋씩 나뉨'); snap(H, 'eight_H'); snap(A[1], 'eight_2'); begin(A); ok(all(q.js('fight.us.length === 4 && fight.them.length === 4') for q in A), '모두 4대4로 시작'); [q.js(PILOT(k + 3)) for k, q in enumerate(A)]; H.wait(6000); D = apart(A, 4); H.wait(12000); state(A, '싸우는 중'); note('1초에 도는 횟수', [q.js("new Promise(r => { let n = 0, t = performance.now(); const go = () => { n++; performance.now() - t > 2000 ? r(Math.round(n / 2)) : requestAnimationFrame(go); }; go(); })") for q in A])
    for _ in range(6):
        if H.js('mode') == 'end': break
        n = H.js('MEET.S.T.M.n'); knock(A, 1); next_round(A, n); H.wait(1500); H.js('mode') == 'fight' and agree(A, f'{n}판 뒤')
    [q.until("mode === 'end'", 60) for q in A]; H.wait(1500); agree(A, '끝'); snap(H, 'eight_end'); close(A)

CREW_AT = "(() => { const T = MEET.S.T, w = fight; return [T.M.n, T.M.S.map(q => q[0][0] === '~' ? '-' : q[1]), w.net.key, w.net.bots.map(o => o.type + o.own + (o.alive ? '' : 'x')), w.us.length]; })()"
CLEAR = "for (const o of fight.net.bots) if (!o.net && o.alive) { o.hp = 0; o.why = 'fire'; o.hitBy = { by: fight.me, how: 'gun', t: fight.t }; } 0"      # この窓が預かっている敵を落とす
def wing(b):
    H, L, X = open_(b, 'wing', 'H', 'L', 'X'); [list_(named(q, t)) for q, t in zip((H, L, X), ('하나', '둘이', '셋이'))]; make(H, 1, k=-1); A = [H]
    for q in (L, X): join(q); A.append(q); seats(A, len(A)); q.wait(500)
    snap(H, 'wing_H'); H.js('MEET.S.step') or [q.tap('#mtGo') for q in A]; [q.until(RIDE, 40) for q in A]; H.wait(1200); [q.tap('#mtGo') for q in A]; go = FIGHT + ' && !!fight.net.duo && !fight.cleared'; [q.until(go, 90) for q in A]; H.wait(2500)
    def crew(A, what): Q = [q.js(CREW_AT) for q in A]; ok(all(q == Q[0] for q in Q), f'{what}: 모두 같은 얼굴과 적 {json.dumps(Q[0], ensure_ascii=False)}'); all(q == Q[0] for q in Q) or note(Q); return Q[0]
    q = crew(A, '셋이 시작'); ok(q[4] == 3, '세 대'); soft = "for (const o of fight.all) o.soft = .002; 0"; [a.js(soft) for a in A]; N = named(open_(b, 'wing', 'N'), '넷이'); list_(N); row = N.js("$('rmList').innerText.replace(/\\n+/g, ' | ')"); note('목록', row); join(N); N.wait(1800); note('넷째의 대기실', N.js("[mode, page, $('mtSay').textContent, $('mtGo').textContent, $('mtGo').disabled, MEET.S.T.roster().length, [...document.querySelectorAll('#mtBay button')].filter(b => !b.hidden).map(b => b.dataset.id)]")); snap(N, 'wing_late'); t = time.time(); N.tap('#mtGo'); N.until(go, 60); note('준비를 누르고 싸움까지', round(time.time() - t, 1), '초'); [a.until('fight.net.mates.length === 3', 20) for a in A]; A.append(N); ok(N.js('fight.net.late') is True and not H.js('!!fight.net.late'), '넷째는 싸우는 중에 들어옴'); N.js(soft); H.wait(1500); snap(N, 'wing_in'); snap(H, 'wing_in_H'); apart(A, 4)
    def onward(A, n, more=[]):      # 敵を片付けて、札を選び、次の組へ
        [q.js(CLEAR) for q in A]; [q.until('!!RU.pick', 40) for q in A]; H.wait(600); [q.js('RU.pick && takeCard(RU.pick[0]); 0') for q in A]; [q.until(f"MEET.S.T.M?.n === {n} && {go}", 60) for q in A + more]; H.wait(2200)
    n = q[0]; q = crew(A, '넷째가 합류'); ok(q[1] == ['하나', '둘이', '셋이', '넷이'] and q[4] == 4 and q[0] == n, '같은 출격에 넷이 함께'); onward(A, n + 1); q = crew(A, '다음 편대'); ok(q[4] == 4 and not N.js('!!fight.net.late'), '다음 편대는 넷이 처음부터'); D = apart(A, 4); [a.js(soft) for a in A]
    note('둘이 가 창을 닫음'); BAD.extend(f'L {e}' for e in L.bad + L.errs); L.c.close(); A.remove(L); [q.until("fight.net.mates.some(m => m.gone)", 20) for q in A]; H.wait(700); snap(H, 'wing_left'); onward(A, n + 2); q = crew(A, '하나가 나간 뒤'); ok(q[1] == ['하나', '-', '셋이', '넷이'] and q[4] == 3, '자리가 빔')
    [a.js("fight.me.hp = 0; fight.me.why = 'fire'; 0") for a in A]; [a.until("mode === 'end'", 60) for a in A]; H.wait(2500); [note(a.name, a.js("[$('verdict').textContent, $('why').textContent, $('tally').innerText.replace(/\\n+/g, ' '), $('again').textContent]")) for a in A]; ok(len({a.js("$('verdict').textContent") for a in A}) == 1, '모두 같은 점수'); snap(H, 'wing_end'); [a.js("$('again').click(); 0") for a in A]; [a.until(f"{go} && MEET.S.T.M.S.length === 3", 90) for a in A]; H.wait(1500); q = crew(A, '다시 출격'); close(A)

def look(b, lang='ko'):      # 대기실に人が増えていくところ
    kw = {'locale': {'ko': 'ko-KR', 'en': 'en-US', 'ja': 'ja-JP'}[lang]}; N = {'ko': ['송골매', '보라매', '가나다라마바사아', '바람', '번개', '밤하늘'], 'en': ['Falcon', 'Hawk', 'Maverick', 'Wind', 'Bolt', 'NightSky'], 'ja': ['ハヤブサ', 'オオタカ', 'マーベリック7', 'カゼ', 'イナズマ', 'ヨゾラノホシ']}[lang]; P = open_(b, 'look' + lang, *[f'P{k}' for k in range(6)], **kw); [list_(named(q, t)) for q, t in zip(P, N)]; H = make(P[0], 2); A = [H]
    def pic(n):      # 描くのは撮る間だけ。描きっぱなしだと、遅いパソコンでは H の卓が進まない
        H.js('window.__see = 1; dirty = true; 0')
        for z in ('844x390', '667x375', '568x320'): resize(H.g, z); H.js('dirty = true; 0'); H.wait(700); H.g.screenshot(path=f'{OUT}teamroom_look_{lang}_{n}_{z}.jpg', type='jpeg', quality=88); cut = H.js("[...document.querySelectorAll('#meet :is(b,small,span,button,p)')].filter(e => e.offsetWidth && e.children.length === 0 && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)"); cut and note(n, z, '넘치는 글', cut)
        resize(H.g, '844x390'); H.js('window.__see = 0; 0')
    for k in range(1, 6):
        if k == 3: pic('2v2_3'); H.tap('#mtHome'); H.until('!MEET.S.step && !PICKUI.busy', 10); H.wait(500); H.tap('#mtSize button[data-v="4"]'); H.wait(700); pic('4v4_back'); H.tap('#mtGo'); [q.until(RIDE, 30) for q in A]
        q = join(P[k], {'ko': '합류', 'en': 'Join', 'ja': '合流'}[lang]); A.append(q); seats(A, k + 1); q.wait(300)
    A[1].tap('#mtGo'); A[2].tap('#mtGo'); H.wait(900); pic('4v4_6'); close(A)
def look_en(b): look(b, 'en')
def look_ja(b): look(b, 'ja')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS)
    for k in sys.argv[1:] or ['four', 'friends', 'eight', 'idle', 'wing', 'look', 'look_en', 'look_ja']:
        note('=====', k)
        try: globals()[k](b)
        except Exception as e: note('실패', repr(e)[:600]); BAD.append(f'{k} {repr(e)[:160]}')
    b.close()
done(BAD)
