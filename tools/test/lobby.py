"""출격 대기와 도전(rooms.js、lobby.js)。一覧に載る、入る、受け継ぐ、연습 중에 사람이 온다。편대전 に何人も入るのは teamroom.py
  python3 lobby.py [look look_en look_ja join spar heir race away again next_ down]      絵は lobby_*.jpg
  look 一覧の画面(無い時、いくつもある時)  join 作る、様子が変わる、入る、出る、링크로만  spar 연습 중에 사람이 들어옴  heir 開いた人が抜けて受け継ぐ  race ふたりが同時に入る  away 裏のタブで待つ  again 頁を読み直す  next_ 終わって相手が抜けた部屋に、次の人が入る  down 一覧のサーバーにつながらない
ほかの試験と部屋が混ざらないように、試験ごとに別の場所(hall)を使う"""
from hands import *
U = here(); relay(); BAD = []; ok = lambda c, w: (note('  확인' if c else '  틀림', w), BAD.append(w) if not c else None)
ROWS = "[...$('rmList').children].map(e => (e.firstChild.disabled ? '- ' : '') + [...e.querySelectorAll('b,em,small,.wl,.at')].map(q => q.textContent).join(' | '))"
def open_(b, hall, name, size=(844, 390), extra2='', **kw): return Phone(b, name, size, U, DIM + f"window.__p2p.hall = '{hall}';" + extra2, dark=False, **kw)
def snap(A, n): A.g.screenshot(path=f'{OUT}{n}.jpg', type='jpeg', quality=85)      # 後ろの景色は黒いまま、字と釦だけ。景色ごと撮るのは look
def list_(A): A.tap('#cvMulti'); A.until("!$('rooms').hidden", 10); return A
def make(A, m=0, hand=0):      # m 0 1대1  1 편대전  -1 동반 출격   hand 수동 조종
    A.wait(1600); hand and A.tap('#rmHand button[data-v="1"]'); A.tap(f'#rmModes button[data-v="{m}"]'); A.until("page === 'meet' && !!MEET.S.net?.order", 30); return A
def quit_(A):      # 목록へ戻る。host が 기종 の画面にいる時は、1度目で 시대와 맵 へ、2度目で外へ
    A.until('!PICKUI.busy', 10); A.js('MEET.S.step && !MEET.S.tied') and (A.tap('#mtHome'), A.until('!MEET.S.step && !PICKUI.busy', 10), A.wait(500)); A.tap('#mtHome'); A.until("!$('rooms').hidden && page === 'cover'", 10)
def rows(A, tag=''): q = A.js(ROWS); note(A.name, tag, q); return q
def see(A, tag=''): q = A.js("({ page, mode, list: !$('rooms').hidden, seats: MEET.S.net?.order ? MEET.S.net.roster().length : 0, open: MEET.S.open, home: MEET.S.home, lobby: LOBBY.state, code: P2P.code, say: $('mtSay').textContent, tell: $('tell').classList.contains('on') ? $('tell').textContent : '', bad: MEET.S.bad, bot: !!MEET.S.bot, who: [...$('mtWho').children].map(e => e.textContent) })"); note(A.name, tag, json.dumps(q, ensure_ascii=False)); return q
WAITING = "[...$('rmList').querySelectorAll('button')].filter(b => !b.disabled).length > 1"; MET = "MEET.S.net?.order && MEET.S.net.roster().length > 1"
# 一覧にいくつも並べる。本物と同じ道(伝言板)で、作り物の札を流す
FAKE = "(() => { const N = ['송골매', '보라매', '독수리', '가나다라마바사아', '바람', 'Maverick', '번개', '밤하늘'], s = [0, 0, 2, 0, 1, 2, 0, 2], R = RELAY.enter(`lobby ${TABLE.V}${window.__p2p.hall}`, 'lfake', () => {}), go = () => { for (let i = 0; i < 8; i++) R.all({ ad: { c: 'abcde' + '23456789'[i], m: [0, 1, 0, -1, 0, 0, 0, -1][i], e: [2, 3, 3, 2, 1, 3, 0, 4][i], p: i % 6, a: [1, 1, 1, 1, 4, 2, 1, 1][i], k: [1, 1, 2, 1, 5, 3, 1, 2][i], s: s[i], n: N[i], g: s[i] && i !== 4 && i !== 5 ? N[7 - i] : '', w: i === 2 || i === 5 ? [2, 1] : null } }); }; setInterval(go, 2500); setTimeout(go, 900); })(); 0"
def look(b, lang='ko'):
    L = open_(b, 'look' + lang, 'L', locale={'ko': 'ko-KR', 'en': 'en-US', 'ja': 'ja-JP'}[lang]); L.js('window.__see = 1; dirty = true; 0'); pic = lambda n: L.g.screenshot(path=f'{OUT}lobby_{n}_{lang}.jpg', type='jpeg', quality=88); L.tap('#cvMulti'); L.until("getComputedStyle(document.documentElement).getPropertyValue('--pane').includes('data:') && $('rmHead').textContent === $t('rooms_18')", 30); ok(len(rows(L)) == 1, '방이 없으면 연습 상대만'); pic('none'); L.js('window.__see = 0; 0')
    L.js(FAKE); L.until("$('rmList').children.length === 9", 15); L.wait(300); rows(L, '여덟 개'); ok(L.js("[...$('rmList').querySelectorAll('button')].map(b => +b.disabled).join('').match(/^0+1+0$/)"), '들어갈 수 있는 사람이 위에, 가상 적기는 맨 아래'); pic('many')
    for z in ('667x375', '640x360', '932x430n', '1280x720', '390x844'): resize(L.g, z); L.wait(250); pic('many_' + z); cut = L.js("[...document.querySelectorAll('#rooms :is(b,small,em,.at,h3,#rmSay)')].filter(e => e.offsetWidth && e.scrollWidth > e.clientWidth + 1 && !e.closest('.nm')).map(e => e.textContent)"); cut and note(z, '넘치는 글', cut)
    resize(L.g, '844x390'); L.tap('#rmWho button[data-v="0"]'); L.wait(200); ok(L.js("$('rmSay').hidden"), '친구만이면 IP 안내가 없음')
    for k, n in ((0, 5), (1, 3), (-1, 3)): L.tap(f'#rmTab button[data-v="{k}"]'); L.wait(200); q = rows(L, f'종류 {k}'); ok(len(q) == n, f'종류를 고르면 그 종류만 {len(q)}')
    BAD.extend(L.bad + L.errs); L.c.close()
def look_en(b): look(b, 'en')
def look_ja(b): look(b, 'ja')
def join(b):
    L, H = list_(open_(b, 'join', 'L')), list_(open_(b, 'join', 'H')); make(H, 0); t = time.time(); L.until(WAITING, 12); note('만든 방이 목록에 뜸', round(time.time() - t, 1)); q = rows(L); ok(len(q) == 2 and '1대1' in q[0] and '도전' in q[0], '대기 중인 1대1'); see(H, '방장'); snap(H, 'lobby_wait'); snap(L, 'lobby_one')
    H.tap('#mtMode button[data-v="1"]'); H.tap('#mtEra button[data-v="2"]'); H.tap('#mtMap button[data-v="4"]'); L.until("$('rmList').textContent.includes('통영')", 8); q = rows(L, '방장이 바꿈'); ok('수동 조종' in q[0] and '통영' in q[0] and L.js("$('rmList').querySelector('u').textContent") == '2020', '목록도 따라 바뀜')
    H.tap('#mtOpen [aria-pressed=false]'); L.until("$('rmList').children.length === 1", 8); note('친구만으로 바꾸면 목록에서 빠짐'); see(H); snap(H, 'lobby_link'); H.tap('#mtOpen [aria-pressed=false]'); L.until(WAITING, 8)
    X = list_(open_(b, 'join', 'X')); X.until(WAITING, 12); L.tap('#rmList button'); [q.until(MET, 30) for q in (L, H)]; H.wait(900); q = see(L, '손님'); ok(L.js("MEET.S.T.options()[7]") == 1 and L.js("MEET.S.T.vote") == [3, 4], '손님이 방장의 모드, 시대, 맵을 따라감'); see(H, '방장'); snap(H, 'lobby_met'); X.until("$('rmList').querySelector('button').disabled", 8); q = rows(X, '셋째가 보는 목록'); ok('고르는 중' in q[0], '둘이 차면 못 들어감'); snap(X, 'lobby_busy')
    quit_(L); L.until(WAITING, 12); ok(L.js("P2P.code") == '' and L.js('location.hash') == '', '나오면 방 번호를 잊음'); X.until(WAITING, 12); see(H, '손님이 나간 뒤')
    H.c.close(); t = time.time(); X.until("$('rmList').children.length === 1", 16); note('방장이 창을 닫으면 목록에서 빠짐', round(time.time() - t, 1)); [BAD.extend(q.bad + q.errs) for q in (L, X, H)]; L.c.close(); X.c.close()
def spar(b):
    H = list_(open_(b, 'spar', 'H')); H.until("$('rmHead').textContent === $t('rooms_18')", 12); H.tap('#rmList button'); H.until("!!MEET.S.bot", 20); H.until("$('meet').classList.contains('ride') && !PICKUI.busy && MEET.S.step === 1", 40); see(H, '연습 상대와 기종'); H.tap('#mtGo'); H.until("mode === 'fight' && !!fight?.net", 60); note('연습 시작')
    L = list_(open_(b, 'spar', 'L')); L.until(WAITING, 12); rows(L, '연습 중인 방'); L.tap('#rmList button'); L.until(MET, 30); t = time.time(); see(L, '손님'); H.until("$('tell').classList.contains('on')", 10); see(H, '알림'); snap(H, 'lobby_came'); H.until("mode === 'menu' && page === 'meet' && !MEET.S.bot", 12); note('대기실로 돌아옴', round(time.time() - t, 1)); H.wait(1500); q = see(H, '방장'); ok(q['seats'] == 2 and q['who'][1].startswith(L.js('MEET.own.name')), '돌아온 대기실에 손님이 있음'); snap(H, 'lobby_back')
    [q.tap('#mtGo') for q in (H, L)]; [q.until("$('meet').classList.contains('ride') && !PICKUI.busy && MEET.S.step === 1", 40) for q in (H, L)]; note('둘이 기종 화면으로'); [BAD.extend(q.bad + q.errs) for q in (L, H)]; L.c.close(); H.c.close()
def heir(b):
    L, H = list_(open_(b, 'heir', 'L')), list_(open_(b, 'heir', 'H')); make(H, 0); L.until(WAITING, 12); L.tap('#rmList button'); [q.until(MET, 30) for q in (L, H)]; H.wait(800); code = L.js('P2P.code'); quit_(H); L.until("MEET.S.net.roster().length === 1", 12); L.wait(7000); q = see(L, '남은 사람'); ok(q['page'] == 'meet' and q['code'] == code and q['open'] == 1 and not q['bad'], '남은 사람이 방을 이어받음'); snap(L, 'lobby_heir')
    H.until(WAITING, 14); rows(H, '나간 사람이 보는 목록'); H.tap('#rmList button'); [q.until(MET, 30) for q in (L, H)]; note('다시 들어와 만남'); [BAD.extend(q.bad + q.errs) for q in (L, H)]; L.c.close(); H.c.close()
def race(b):
    H = make(list_(open_(b, 'race', 'H')), 0); G = [list_(open_(b, 'race', n)) for n in 'LX']; [g.until(WAITING, 12) for g in G]; [g.js("$('rmList').querySelector('button').click(); 0") for g in G]; note('동시에 누름'); H.until(MET, 30); H.wait(9000); Q = [see(g) for g in G]; inn = [q for q in Q if q['page'] == 'meet' and q['seats'] == 2]; out = [q for q in Q if q['list']]; ok(len(inn) == 1 and len(out) == 1, '하나만 들어가고 하나는 목록으로'); [snap(g, 'lobby_race_' + g.name) for g in G]; [BAD.extend(q.bad + q.errs) for q in (H, *G)]; [q.c.close() for q in (H, *G)]
# 裏のタブ。見えなくなった事にして、描く輪も止める(本物のブラウザーと同じ)
HIDE = "(() => { window.__raf = window.__raf || requestAnimationFrame; window.__held = []; window.requestAnimationFrame = f => { window.__held.push(f); return 0; }; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); })(); 0"
SHOW = "(() => { delete document.hidden; window.requestAnimationFrame = window.__raf; for (const f of window.__held) window.__raf.call(window, f); document.dispatchEvent(new Event('visibilitychange')); })(); 0"
def away(b):
    H = list_(open_(b, 'away', 'H')); make(H, 0); L = list_(open_(b, 'away', 'L')); L.until(WAITING, 12); H.js(HIDE); frames = H.js('window.__held.length'); L.wait(14000); ok(len(rows(L, '방장이 탭을 가리고 14초 뒤')) == 2, '가린 탭의 방도 목록에 남음'); t = time.time(); L.tap('#rmList button'); L.until(MET, 30); note('들어가는 데', round(time.time() - t, 1)); L.wait(2500); q = see(L, '손님'); ok(any('자리 비움' in w for w in q['who']), '방장이 다른 화면을 본다고 보임'); title = H.js('document.title'); ok('들어왔습니다' in title, '탭 제목으로 알림: ' + title); snap(L, 'lobby_away')
    H.js(SHOW); H.until(MET, 10); H.wait(1500); ok(H.js('document.title') != title, '돌아오면 제목이 원래대로'); q = see(L, '방장이 돌아온 뒤'); ok(not any('자리 비움' in w for w in q['who']), '돌아왔다고 보임'); [BAD.extend(q.bad + q.errs) for q in (L, H)]; L.c.close(); H.c.close()
def again(b):
    H = list_(open_(b, 'again', 'H')); make(H, 0, 1); H.wait(600); code = H.js('P2P.code'); H.g.reload(); H.until("document.body.classList.contains('ready')", 60); H.until("page === 'meet' && !!MEET.S.net?.order", 30); L = list_(open_(b, 'again', 'L')); L.until(WAITING, 15); q = see(H, '새로고침 뒤'); ok(q['code'] == code and q['open'] == 1 and q['home'] == 1, '같은 방이 열린 채로 남음'); L.tap('#rmList button'); [q.until(MET, 30) for q in (L, H)]; H.wait(700); H.g.reload(); H.until("page === 'meet' && !!MEET.S.net?.order", 60); [q.until(MET, 40) for q in (L, H)]; note('새로고침해도 다시 만남')
    quit_(L); quit_(H); ok(H.js("sessionStorage.getItem('dogfight-open')") is None, '나오면 적어 둔 것도 지움'); [BAD.extend(q.bad + q.errs) for q in (L, H)]; L.c.close(); H.c.close()
RIDE = "$('meet').classList.contains('ride') && !PICKUI.busy && MEET.S.step === 1"; FIGHT = "mode === 'fight' && !!fight?.net && !fight.over"
# だれでも入れる部屋は、ふたりになれば、そのまま기종へ進む
def match(H, L): [q.until(RIDE, 40) for q in (H, L)]; H.wait(900); [q.tap('#mtGo') for q in (H, L)]; [q.until(FIGHT, 60) for q in (H, L)]
def next_(b):
    L, H, X = [list_(open_(b, 'next', n)) for n in 'LHX']; make(H, 0); L.until(WAITING, 12); L.tap('#rmList button'); [q.until(MET, 30) for q in (L, H)]; H.wait(700); match(H, L); X.until("$('rmList').textContent.includes($t('meet_107'))", 12); rows(X, '싸우는 방')
    for n in range(4):
        if H.js('mode') != 'fight': break
        w = H.js("fight.me.hp = 0, fight.me.why = 'fire', fight.me.hitBy = { by: fight.foe, how: 'gun', t: fight.t }, MEET.S.T.M?.n"); H.until(f"mode === 'end' || (MEET.S.T.M?.n || 0) > {w} && {FIGHT}", 60)
        if n == 0: X.until("!!$('rmList').querySelector('.wl')", 8); rows(X, '점수')
    [q.until("mode === 'end'", 60) for q in (L, H)]; name = L.js('MEET.own.name'); H.js("setTimeout(() => { const t = performance.now(); while (performance.now() - t < 9500); }, 50); 0"); L.until('MEET.S.net.roster().length === 1', 12); L.until(MET, 15); L.wait(5200); ok(L.js("mode === 'end' && MEET.S.net.options()[5] === 1 && !MEET.S.anew"), '같은 상대가 잠깐 끊겼다 돌아오면 결과 화면 그대로')
    H.js('toMenu(); 0'); H.wait(1500); H.tap('#mtHome'); H.until('!MEET.S.step && !PICKUI.busy', 10); H.wait(600); quit_(H); X.until(WAITING, 16); q = rows(X, '진 방장이 나간 뒤'); ok(name in q[0], '이긴 손님이 결과 화면에 있는 채로 방을 이어받음'); X.tap('#rmList button'); [q.until(MET, 30) for q in (L, X)]; L.wait(2000); see(X, '새 손님'); see(L, '결과 화면'); snap(L, 'lobby_next_end'); L.until("mode === 'menu' && page === 'meet'", 20); X.wait(900); q = see(L, '대기실로 돌아옴'); ok(q['seats'] == 2 and q['who'][1].startswith(X.js('MEET.own.name')), '결과 화면에서 대기실로 돌아와 새 손님을 만남'); q = see(X); ok(not any('준비됨' in w for w in q['who']), '새 손님도 처음부터 고름'); snap(X, 'lobby_next_in'); match(L, X); note('다음 사람과 시작'); [BAD.extend(q.bad + q.errs) for q in (L, X, H)]; [q.c.close() for q in (L, X, H)]
def down(b):
    L = open_(b, 'down', 'L', extra2="window.__p2p.lines = [['ws://127.0.0.1:9', 100]];"); list_(L); L.until("$('rmHead').textContent === $t('rooms_21')", 20); q = rows(L, '목록 서버가 안 됨'); ok(len(q) == 1 and L.js("!$('rmAgain').hidden"), '안 된다고 나오고 다시 해 보기가 있음'); snap(L, 'lobby_down'); L.tap('#rmAgain'); L.wait(200); ok(L.js("$('rmHead').textContent === $t('rooms_20')"), '누르면 다시 찾음')
    L.tap('#rmModes button[data-v="0"]'); L.until("page === 'meet' && !!MEET.S.net?.order", 30); L.until("$('mtSay').textContent === $t('rooms_10')", 20); see(L, '그래도 방은 만듦'); ok(L.js("!$('mtAsk').disabled"), '링크는 보낼 수 있음'); snap(L, 'lobby_down_room'); BAD.extend(L.bad + [e for e in L.errs if '127.0.0.1:9/' not in e]); L.c.close()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS)
    for k in sys.argv[1:] or ['look', 'look_en', 'look_ja', 'join', 'spar', 'heir', 'race', 'away', 'again', 'next_', 'down']:
        note('=====', k)
        try: globals()[k](b)
        except Exception as e: note('실패', repr(e)[:600]); BAD.append(f'{k} {repr(e)[:160]}')
    b.close()
done(BAD)
