"""結果の画面から、振り返り、映像、もう一度、機体選び、表紙へ行って戻る。自由な対戦と連続出撃の両方
  python3 endflow.py [ko-KR] [free,run]      絵は flow_*.jpg"""
from hands import *
lang = sys.argv[1] if len(sys.argv) > 1 else 'ko-KR'; part = sys.argv[2] if len(sys.argv) > 2 else 'free,run'
ST = "[mode, 'end ' + ($('end').hidden ? 'off' : 'on'), $('end').className, 'st ' + FINALE.S.st, 'pick ' + [PICK.S.on, PICK.S.over, PICK.S.step].join('/'), 'mist ' + $('mist').style.opacity, page, 'me ' + craft.me?.id, craft.me?.root.visible, $('review').hidden ? '' : 'review', document.body.className].join(' | ')"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS); c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale=lang, timezone_id='Asia/Seoul'); bad = []
    g = c.new_page(); E = watch(g, [])
    g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function(READY, timeout=240000); g.evaluate(DARK)
    def shot(k, ms=900): g.evaluate('window.__see = 1; dirty = true; 0'); g.wait_for_timeout(ms); f = f'{OUT}flow_{k}.jpg'; g.screenshot(path=f, type='jpeg', quality=84); g.evaluate('window.__see = 0; 0'); note(k, g.evaluate(ST))
    def ok(name, js, t=20000):
        try: g.wait_for_function(js, timeout=t)
        except Exception: bad.append(name); note('  실패', name, g.evaluate(ST))
    def free(me, foe, size, m, end):
        g.evaluate(f"Object.assign(prefs, {{ me: '{me}', foe: '{foe}', size: '{size}', skill: 'vet', goal: 'air', help: true }}); goPage('free'); FREE.place({m}); 0"); g.wait_for_function(f"craft.me?.id === '{me}' && craft.foe?.id === '{foe}' && !$('hgGo').disabled", timeout=60000); g.wait_for_timeout(900); g.evaluate("$('hgGo').click(); 0"); g.wait_for_function("mode === 'fight'", timeout=60000)
        g.evaluate("(() => { const w = fight; for (let i = 0; i < 400 && !w.over; i++) { w.me.hp = Math.max(w.me.hp, 45); advance(1 / 60); } })(); 0"); g.evaluate(end)
    up = "mode === 'end' && FINALE.S.st === 2 && PICK.S.over && PICK.S.step === 'end'"
    if 'free' in part:
        free('f16c', 'mig29', '1x1', 1, WIN); ok('무대', up, 90000); g.wait_for_function("PICK.T.ride > 3", timeout=60000); shot('1_end')
        g.locator('#replay').tap(); ok('리뷰 열림', "!$('review').hidden && FINALE.S.st === 0 && !PICK.S.over"); g.wait_for_timeout(1500); shot('2_review'); g.locator('#rvBack, #review [id$=Back], #review header button').first.tap(); ok('리뷰 닫고 무대', up); shot('3_back')
        g.locator('#clip').tap(); ok('영상 열림', "FINALE.S.st === 0 && !PICK.S.over && $('end').hidden"); g.wait_for_timeout(1600); shot('4_clip'); g.evaluate("(CLIP.close || CLIP.leave || (() => 0))(); 0"); g.keyboard.press('Escape'); ok('영상 닫고 무대', up, 30000); shot('5_back')
        g.locator('#again').tap(); ok('한 판 더', "mode === 'fight' && $('end').hidden && !PICK.S.over && FINALE.S.st === 0"); g.wait_for_timeout(700); shot('6_again')
        g.evaluate(LOSE); ok('진 무대', up, 90000); g.wait_for_function("PICK.T.ride > 3", timeout=60000); shot('7_lose'); g.locator('#back').tap(); ok('기체 바꾸기', "mode === 'menu' && page === 'free' && FINALE.S.st === 0 && PICK.S.step === 'ride'"); g.wait_for_timeout(1200); shot('8_free')
        g.evaluate("$('hgGo').click(); 0"); ok('다시 싸움', "mode === 'fight'", 60000); g.wait_for_timeout(600); shot('9_fight'); g.evaluate("toMenu(); 0"); g.wait_for_timeout(900)
    if 'run' in part:
        g.evaluate("RUNLOG.best = 900; goPage('cover'); startRun(1); 0"); g.wait_for_function("mode === 'fight' && !!fight.run && !RU.busy", timeout=90000); g.wait_for_timeout(900); g.evaluate("(() => { const R = fight.run; R.score = 8455; R.kills = 11; R.wave = 2; R.no = 6; R.best = 3; R.time = 214; })(); 0"); g.evaluate(LOSE); ok('연속 출격 무대', up, 90000); g.wait_for_function("PICK.T.ride > 3", timeout=60000); shot('a_run')
        g.locator('#share').tap(); g.wait_for_timeout(2500); shot('b_share'); g.keyboard.press('Escape'); g.wait_for_timeout(900); note('공유 닫음', g.evaluate(ST))
        if g.evaluate("!$('again').hidden"): g.locator('#again').tap(); g.wait_for_timeout(4500); shot('c_ride', 1500)
        if g.evaluate("$('hang').hidden === false"): g.evaluate("$('hgGo').click(); 0")
        ok('새 출격', "mode === 'fight' && !!fight.run && !RU.busy && $('end').hidden && !PICK.S.over", 60000); g.wait_for_timeout(900); shot('d_newrun'); g.evaluate("(() => { const R = fight.run; R.score = 300; })(); 0"); g.evaluate(LOSE); ok('두 번째 무대', up, 90000); g.wait_for_timeout(1500); shot('e_run2'); g.locator('#next').tap(); g.wait_for_timeout(4000); shot('f_next')
        if g.evaluate("$('hang').hidden === false"): g.evaluate("$('hgGo').click(); 0")
        ok('다시 출격', "mode === 'fight' && !!fight.run && !RU.busy && $('end').hidden && !PICK.S.over", 60000); g.evaluate(LOSE); ok('세 번째 무대', up, 90000); g.wait_for_timeout(1200); g.locator('#back').tap(); ok('표지로', "mode === 'menu' && page === 'cover' && FINALE.S.st === 0 && !PICK.S.over && !PICK.S.on"); g.wait_for_timeout(1500); shot('g_cover')
    b.close()
done(bad + E)
