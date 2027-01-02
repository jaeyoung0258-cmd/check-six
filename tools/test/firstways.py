"""첫 비행으로 들어가고 나오는 길을 모두 눌러 본다
  python3 tools/test/firstways.py [a] [b] [c] [d]
  a  처음 온 사람이 이름을 고르고 바로 메뉴로 → 설정에서 첫 비행 → 도중에 건너뛰기 → 조작법에서 첫 비행 → 멈춤에서 다시 하기, 나가기
  b  떨어졌을 때 그 단계부터 다시 → 끝내고 맞대결, 표지로 → 다시 열었을 때 안 나오는지 → ?first 로 언제든 나오는지
  c  이미 놀던 사람, 초대 링크로 온 사람에게는 첫 비행이 안 나오는지. 초대받은 사람에게 이름 창이 뜨는지
  d  맞히지 못하고 계속 쏴도 기총탄이 떨어져 막히지 않는지(사격, 추격, 실전)"""
import sys
from hands import *
WANT = [a for a in sys.argv[1:] if a in 'abcd'] or list('abcd')
COVER = "mode === 'menu' && page === 'cover' && !document.body.dataset.school && !document.body.classList.contains('newcomer') && $('mtCall').hidden && $('pad').hidden && $('school').hidden && getComputedStyle($('cvDuty')).display !== 'none'"
FLYING = "mode === 'fight' && !!fight?.school"
STILL = "SCHOOL.S.fresh && !$('mtCall').hidden && document.body.classList.contains('aside') && !document.body.classList.contains('sliding') && (b => b.left >= 0 && b.left + b.width <= W)(PAGE.box($('sgGo')))"      # 창이 다 들어와 멈췄을 때. 들어오는 동안은 못 누른다
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); bad = []
    def ok(c, s): note('○' if c else '× ', s); c or bad.append(s)
    def until(A, x, s, sec=40):
        try: A.until(x, sec); ok(True, s)
        except Exception: ok(False, f"{s}  {A.js('[mode, page, document.body.className, document.body.dataset.school || 0]')}")
    def errs(A, k): E = [e for e in A.errs if 'ERR_' not in e and 'WebSocket' not in e and 'peerjs' not in e]; ok(not E and not A.bad, f'{k}: 오류 없음 {[e[:160] for e in E][:4]} {A.bad}')
    name = lambda A, t: A.js(f"[...document.querySelectorAll('#mtCalls button')][2].click(); 0") if t is None else None
    if 'a' in WANT:
        A = Phone(b, first=True); was = A.js("JSON.stringify(prefs)"); A.until(STILL); ok(A.js("$('mtCall').classList.contains('first') && SCHOOL.BESIDE === (document.body.classList.contains('aside') && getComputedStyle($('cvDuty')).display === 'none')"), '처음 온 사람의 표지'); name(A, None); pick = A.js("$('mtName').value")
        A.tap('#sgSkip'); until(A, COVER, '바로 메뉴로 → 여느 표지'); A.wait(1400); ok(A.js(f"MEET.own.name === {json.dumps(pick)}"), f'고른 이름이 남음 ({pick})'); ok(A.js("!document.body.classList.contains('sliding') && FRONT.S.move <= 0 && Math.abs(PAGE.box($('cvSky')).left / W - .47) < .03"), f"제목이 가운데로 {A.js('Math.round(PAGE.box($(`cvSky`)).left)')}"); ok(A.js("JSON.parse(localStorage.getItem('dogfight-first')).fly") == 'skip', '건너뛴 것을 기억함')
        A.until("craft.me?.id === prefs.me && craft.foe?.id === prefs.foe", 40); A.js("$('cvSet')?.click() ?? $('tgSet')?.click(); $('setting').hidden && SETUP.open(); 0"); A.wait(300); ok(A.js("!!$('stSchool')"), '설정에 첫 비행 줄'); A.shot('ways_set', 500); A.js("$('stSchool').click(); 0"); until(A, FLYING, '설정 → 첫 비행'); ok(A.js("[craft.me.id, craft.foe.id].join()") == 'kf21,mig21', '첫 비행의 기체'); A.wait(300)
        A.tap('#scSkip'); until(A, COVER, '건너뛰기 → 표지'); ok(A.js("JSON.stringify(prefs)") == A.js("JSON.stringify(prefs)") and A.js(f"(() => {{ const a = {was}, d = []; for (const k in a) if (JSON.stringify(a[k]) !== JSON.stringify(prefs[k])) d.push(k); return d.join(); }})()") == '', '설정이 처음과 같음')
        A.js("$('cvManual').click(); 0"); A.wait(300); ok(A.js("!!$('mnSchool')"), '조작법에 첫 비행 단추'); A.js("$('mnSchool').click(); 0"); until(A, FLYING, '조작법 → 첫 비행'); A.js("SCHOOL.start(2); 0"); A.wait(600); ok(A.js("SCHOOL.S.n") == 2, '단계 옮김'); A.tap('#hold'); A.wait(400); ok(A.js("!$('stop').hidden"), '멈춤'); ok(not A.js("(() => { const s = getComputedStyle($('school')); return +s.opacity > .5 && !$('school').hidden; })()"), '멈춘 동안 글이 숨음'); A.shot('ways_stop', 400)
        A.js("$('anew').click(); 0"); A.wait(900); ok(A.js(FLYING + " && SCHOOL.S.n === 0"), '다시 하기 → 처음부터'); A.tap('#hold'); A.wait(400); A.js("$('leave').click(); 0"); until(A, COVER, '나가기 → 표지'); errs(A, 'a'); A.g.context.close()
    if 'b' in WANT:
        A = Phone(b, first=True); A.until(STILL); A.tap('#sgGo'); until(A, FLYING, '첫 비행 시작'); A.js(CLOCK); run = lambda t: A.js(f"for (let t = 0; t < {t}; t += 1/30) __one(1/30); 0")
        for n in range(5):
            A.js(f"SCHOOL.start({n}); 0"); A.g.wait_for_timeout(80); run(.5); A.js("fight.me.alive = false; fight.me.why = 'fire'; fight.me.hp = 0; 0"); run(3 if n < 4 else 12); ok(A.js(f"mode === 'fight' && fight.me.alive && SCHOOL.S.n === {n}"), f'{n}단계에서 떨어지면 그 단계부터  {A.js("[mode, fight.me.alive, SCHOOL.S.n]")}')
        A.js("fight.foe.alive = false; fight.foe.why = 'fire'; fight.foe.hp = 0; 0"); run(14); ok(A.js("mode === 'end' && !$('end').hidden && !document.body.dataset.school"), '결과 화면'); ok(A.js("JSON.parse(localStorage.getItem('dogfight-first')).fly") == 'done', '끝낸 것을 기억함')
        A.g.reload(wait_until='domcontentloaded'); A.until("document.body.classList.contains('ready')", 120); A.wait(1200); ok(A.js("!SCHOOL.S.fresh && $('mtCall').hidden"), '다시 열면 안 나옴'); A.g.goto(A.g.url.split('#')[0].split('?')[0] + '?first', wait_until='domcontentloaded'); A.until("document.body.classList.contains('ready')", 120); until(A, STILL, '?first 로 열면 나옴', 40)
        A.tap('#sgGo'); until(A, FLYING, '다시 첫 비행'); A.js("SCHOOL.start(4); 0"); A.wait(500); A.js("fight.foe.alive = false; fight.foe.why = 'fire'; fight.foe.hp = 0; 0"); until(A, "mode === 'end'", '결과', 60); A.wait(1500); A.js("$('again').click(); 0"); until(A, "mode === 'menu' && !$('rooms').hidden && !document.body.dataset.school", '결과의 맞대결 → 조종사 목록')
        def over(): A.js("$('rooms').hidden || $('rmBack')?.click(); SCHOOL.start(4); 0"); until(A, FLYING, '다시 실전'); A.wait(400); A.js("fight.foe.alive = false; fight.foe.why = 'fire'; fight.foe.hp = 0; 0"); until(A, "mode === 'end'", '결과', 60); A.wait(1500)
        over(); A.js("$('back').click(); 0"); until(A, COVER, '결과의 표지로 → 표지'); over(); A.js("$('next').click(); 0")
        try: A.g.wait_for_url('**1950**', timeout=30000); ok(True, '결과의 임무 시작 → 1950년대 편')
        except Exception: ok(False, '결과의 임무 시작 → 1950년대 편  ' + A.g.url)
        errs(A, 'b'); A.g.context.close()
    if 'c' in WANT:
        A = Phone(b, first=True, extra="localStorage.setItem('dogfight-ops', '{}');"); A.wait(1200); ok(A.js("!SCHOOL.S.fresh && $('mtCall').hidden"), '놀던 사람에게는 안 나옴'); errs(A, 'c1'); u = A.g.url.split('#')[0]; A.g.context.close()
        A = Phone(b, first=True, url=u + '#k7m2qa'); until(A, "page === 'meet' && !$('mtCall').hidden", '초대받은 사람: 대기실과 이름 창'); ok(A.js("!SCHOOL.S.fresh && !document.body.classList.contains('newcomer')"), '초대받은 사람에게는 첫 비행이 안 나옴'); A.shot('ways_invite', 900); A.tap('#sgGo'); A.wait(400); ok(A.js("$('mtCall').hidden && page === 'meet'"), '이름을 정하면 대기실'); errs(A, 'c2')
    if 'd' in WANT:
        A = Phone(b, first=True); A.until(STILL); A.tap('#sgGo'); until(A, FLYING, '첫 비행 시작'); A.js(CLOCK)
        for n in (1, 2, 4):
            A.js(f"SCHOOL.start({n}); 0"); A.g.wait_for_timeout(80); A.js("for (let t = 0; t < 1; t += 1/30) __one(1/30); for (const G of fight.me.guns) G.ammo = 90; 0")
            if n == 2: A.tap('#chase')
            r = A.js("(() => { let low = 1e9, top = 0, dry = 0, hit = 0; for (let t = 0; t < 14; t += 1/30) { thumb.fire = true; fight.foe.hp = 100; fight.foe.safe = fight.me.safe = 1e9; fight.foe.sure = fight.me.sure = 1; __one(1/30); const a = fight.me.ammo; if (a < low) low = a, top = 0; top = Math.max(top, a); if (fight.dry || !a) dry++; hit = fight.me.fired; } thumb.fire = false; return { low, top, dry, hit, n: SCHOOL.S.n, mode, over: !!fight.over }; })()")
            ok(r['dry'] == 0 and r['top'] > 200 and r['low'] < 90 and r['n'] == n and r['mode'] == 'fight' and not r['over'], f'{n}단계에서 계속 쏴도 탄이 안 떨어짐  {r}')
        errs(A, 'd'); A.g.context.close()
    b.close(); done(bad)
