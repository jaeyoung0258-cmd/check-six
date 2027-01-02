"""ふたり用を窓2つで初めから終わりまで。部屋を作る → リンクで入る → 時代と地図 → 機体 → 向き合い → 戦い → もう一度 → 出る
  python3 pair.py versus|duo [맞대결の種類の番号。versus.js の MODES]
仲介サーバーは自分で立てる。絵は pair_*.jpg"""
from hands import *
KIND = sys.argv[1] if len(sys.argv) > 1 else 'versus'; MODE = int(sys.argv[2]) if len(sys.argv) > 2 else 0; ROOM = f"dww2{'34'[KIND == 'duo']}{MODE + 4}"      # いくつか並べて走らせても、部屋が混ざらないように
U = here(); relay(); BAD = []
SEE = "(() => { const T = MEET.S.T; return { mode, page, cls: $('meet').className, step: MEET.S.step, opt: T?.order ? T.options() : null, vote: T?.vote, seats: T?.roster().length || 0, say: $('mtSay').hidden ? '' : $('mtSay').textContent, go: $('mtGo').textContent, who: [...$('mtWho').children].map(e => e.textContent), M: T?.M ? { st: T.M.st, p: T.M.p, e: T.M.e, n: T.M.n, w: T.M.w } : null, hour: prefs.hour, wx: WX.S.name, map: PICK.S.map, pstep: PICK.S.step }; })()"
class P:
    def __init__(s, b, name, size=(844, 390)):
        s.name = name; s.c = b.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul'); s.g = s.c.new_page(); s.errs = watch(s.g, []); s.c.add_init_script(f'window.__p2p = {json.dumps(GOOD)};')
    def go(s, u): s.g.goto(u, wait_until='domcontentloaded'); s.g.wait_for_function(READY, timeout=240000); s.js(DARK); return s
    def js(s, x): return s.g.evaluate(x)
    def tap(s, sel):
        q = s.g.evaluate("s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return [x, y, r.width, !!h && (h === e || e.contains(h))]; }", sel)
        if q[2] <= 0 or not q[3]: BAD.append(f'{s.name} {sel} 가려짐 {q}'); note(s.name, sel, '안 보이거나 가려짐', q); s.shot('covered')
        s.g.touchscreen.tap(q[0], q[1])
    def see(s, tag=''): q = s.g.evaluate(SEE); note(s.name, tag, json.dumps(q, ensure_ascii=False)); return q
    def until(s, js, sec=30, what=''):
        try: s.g.wait_for_function(js, timeout=sec * 1000); return True
        except Exception: note(s.name, '못 기다림', what or js); s.see(); BAD.append(f'{s.name} {what or js}'); s.shot('stuck_' + s.name); return False
    def shot(s, n, ms=1500): s.g.evaluate('window.__see = 1; dirty = true; 0'); s.g.wait_for_timeout(ms); s.g.screenshot(path=f'{OUT}pair_{KIND}_{n}_{s.name}.jpg', type='jpeg', quality=85); s.g.evaluate('window.__see = 0')
    def wait(s, ms): s.g.wait_for_timeout(ms)
ok_ = lambda c, w: (note('  확인' if c else '  틀림', w), BAD.append(w) if not c else None)
RIDE = "$('meet').classList.contains('ride') && !PICKUI.busy && MEET.S.step === 1"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS); H = P(b, 'H').go(U); H.g.evaluate(f"P2P.code = '{ROOM}'; sessionStorage.setItem('dogfight-room', '{ROOM}'); 0"); H.g.evaluate(f"MEET.room({MODE if KIND == 'versus' else -1}, 0, '{ROOM}'); P2P.invited = false; 0"); H.until("page === 'meet' && !!MEET.S.net?.order", 30, '방')
    H.wait(600); MODE and (H.tap(f'#mtMode button[data-v="{MODE}"]'), H.wait(300)); H.tap('#mtEra button[data-v="2"]'); H.wait(300); KIND == 'versus' and H.tap('#mtMap button[data-v="4"]'); H.wait(1500); H.see('방장이 고름')
    G = P(b, 'G', (800, 360)).go(U + '#' + ROOM); G.until("page === 'meet'", 30, '링크로 바로'); [q.until("(MEET.S.T?.roster().length || 0) > 1", 40, '만남') for q in (H, G)]; G.wait(1800); q = G.see('손님 화면'); ok_(q['vote'][0] == 3, '손님이 방장의 시대를 따라감'); ok_(q['opt'][7] == MODE, '손님 화면에도 방장이 고른 종류'); KIND == 'versus' and ok_(q['vote'][1] == 4, '손님이 방장의 맵을 따라감'); G.shot('1where'); H.shot('1where')
    if KIND == 'versus': G.tap('#mtMap button[data-v="1"]'); G.wait(700); q = G.see('손님이 맵만 바꿈'); ok_(q['vote'] == [3, 1], '시대는 따라간 그대로')
    G.tap('#mtEra button[data-v="1"]'); G.wait(500); KIND == 'versus' and G.tap('#mtMap button[data-v="2"]'); G.wait(1500); q = H.see('손님이 다르게 고름'); H.shot('2differ'); H.tap('#mtGo'); H.wait(900); G.see('방장이 결정'); G.shot('3hostok'); G.tap('#mtGo'); H.wait(900); H.shot('4deal', 300)
    [q.until(RIDE, 25, '기종 화면') for q in (H, G)]; G.wait(2500); a, c = H.see('기종'), G.see('기종'); ok_(a['opt'][0] == c['opt'][0] and a['opt'][4] == c['opt'][4], '둘의 시대와 맵이 같음'); ok_(a['map'] == c['map'], '둘의 하늘이 같음'); H.shot('5ride'); G.shot('5ride')
    ids = H.g.evaluate("[...document.querySelectorAll('#mtBay button')].filter(b => !b.hidden).map(b => b.dataset.id)"); note('고를 수 있는 기체', ids); k = ids[min(1, len(ids) - 1)]; H.g.evaluate(f"document.querySelector('#mtBay button[data-id=\"{k}\"]').click(); 0"); H.wait(2500); q = G.see('방장이 기체를 바꿈'); ok_(G.g.evaluate("PICK.S.mate") == k, '손님 화면에 방장의 새 기체'); G.shot('6rival')
    # 塗装。機体の列と入れ替えて選ぶ。相手の画面の機体も、その場と戦いの中で同じ塗装になる
    [q.js("DYED.got.six = DYED.got.tiger = 1; delete DYED.got.gold; 0") for q in (H, G)]; H.tap('#mtPaint'); H.wait(700); H.tap('#mtCoats button[data-id="tiger"]'); G.until("craft.foe?.coat?.n === paintNo('tiger')", 20, '손님 화면의 방장 기체가 새 도색으로'); H.wait(900); ok_(H.js("craft.me.coat?.n === paintNo('tiger') && prefs.paint === 'tiger'"), '방장 기체가 새 도색으로'); H.shot('6coat'); G.shot('6coat')
    H.js("$('mtCoats').querySelector('[data-id=gold]').click(); 0"); H.wait(500); ok_(H.js("prefs.paint === 'tiger' && $('mtCoatSay').textContent.includes(DYES.gold[0])"), '잠긴 도색은 여는 법만 보임'); H.tap('#mtPaint'); H.wait(400); ok_(H.js("!$('meet').classList.contains('coat') && getComputedStyle($('mtBay')).visibility === 'visible'"), '다시 누르면 기체 줄로')
    G.tap('#mtPaint'); G.wait(600); G.tap('#mtCoats button[data-id="six"]'); H.until("craft.foe?.coat?.n === paintNo('six')", 20, '방장 화면의 손님 기체가 새 도색으로'); G.tap('#mtPaint'); G.wait(300)
    H.tap('#mtGo'); H.wait(1800); H.shot('7ready'); G.see('방장 준비'); G.tap('#mtGo')
    if KIND == 'versus': G.until("$('meet').classList.contains('fight') || mode === 'fight'", 20, '마주 보기'); G.shot('8vs', 250); H.wait(0)
    [q.until("mode === 'fight' && !!fight?.net", 60, '시작') for q in (H, G)]; H.wait(2500); a, c = H.see('싸움'), G.see('싸움'); ok_(a['hour'] == c['hour'] and a['wx'] == c['wx'], f"시각과 날씨가 같음 {a['hour']} {a['wx']}"); [ok_(q.js(f"(o => !!o && craft[o.slot]?.coat?.n === paintNo('{k}'))(fight.all.find(o => o !== fight.me && o.paint === '{k}'))") and q.js(f"craft.me.coat?.n === paintNo('{m}')"), f'{q.name} 싸움에서도 둘의 도색이 그대로') for q, k, m in ((H, 'six', 'tiger'), (G, 'tiger', 'six'))]; H.shot('9fight'); G.shot('9fight')
    if KIND == 'versus':
        for n in range(6):
            if H.g.evaluate('mode') != 'fight': break
            H.g.evaluate("if (mode === 'fight') { fight.me.hp = 0; fight.me.why = 'fire'; fight.me.hitBy = { by: fight.foe, how: 'gun', t: fight.t }; } 0"); w0 = H.g.evaluate("MEET.S.T.M?.n"); H.until(f"mode === 'end' || (MEET.S.T.M?.n || 0) > {w0} && mode === 'fight' && !!fight?.net && !fight.over", 60, '다음 판'); H.wait(1500)
        [q.until("mode === 'end' && FINALE.S.st === 2 && PICK.T.ride > 3", 60, '끝') for q in (H, G)]; H.shot('A_end'); G.shot('A_end'); note(H.g.evaluate("PICK.S.fin.word + ' ' + PICK.S.fin.lead + ' ' + $('end').className"), G.g.evaluate("PICK.S.fin.word + ' ' + PICK.S.fin.lead + ' ' + $('end').className")); note(H.g.evaluate("$('verdict').textContent + ' | ' + $('why').textContent"), '|', G.g.evaluate("$('verdict').textContent"))
        H.g.evaluate("$('again').click(); 0"); H.wait(800); G.g.evaluate("$('again').click(); 0"); [q.until("mode === 'fight' && !!fight?.net && MEET.S.T.M?.n === 1", 60, '한 판 더') for q in (H, G)]; H.wait(2000); a = H.see('한 판 더'); ok_(a['M']['p'] == c['M']['p'], '같은 맵에서 한 판 더')
    if KIND == 'duo':
        H.g.evaluate("fight.run.score = 5120; 0")
        for n in range(24):
            for q in (H, G): q.g.evaluate("if (mode === 'fight' && fight?.me?.alive) { fight.me.hp = 0; fight.me.why = 'fire'; } 0")
            H.wait(900)
            if H.g.evaluate("mode") == 'end' and G.g.evaluate("mode") == 'end': break
        [q.until("mode === 'end' && FINALE.S.st === 2 && PICK.T.ride > 3", 60, '끝') for q in (H, G)]; H.shot('A_end'); G.shot('A_end'); note(H.g.evaluate("PICK.S.fin.word + ' ' + PICK.S.fin.lead + ' ' + $('end').className"), G.g.evaluate("PICK.S.fin.word + ' ' + PICK.S.fin.lead + ' ' + $('end').className"))
        H.g.evaluate("$('again').click(); 0"); H.wait(900); G.g.evaluate("$('again').click(); 0"); [q.until("mode === 'fight' && !!fight?.net?.duo && !fight.over && $('end').hidden && !PICK.S.over", 90, '다시 함께 출격') for q in (H, G)]; H.wait(1500); H.shot('A_again')
    note('나가기'); H.g.evaluate("toMenu(); 0"); H.wait(3500); H.see('방장이 나감'); G.see('손님'); H.shot('B_out'); G.wait(6000); G.see('손님 6초 뒤'); G.shot('B_left')
    note('뒤로'); st = H.g.evaluate("MEET.S.step"); H.g.evaluate("mode === 'menu' && page === 'meet' ? ($('mtHome').click(), 1) : 0"); H.wait(2500); H.see('뒤로 누름'); H.shot('C_back')
    for q in (H, G): note(q.name, '오류', q.errs[:6]); BAD.extend(f'{q.name} {e}' for e in q.errs)
    b.close()
done(BAD)
