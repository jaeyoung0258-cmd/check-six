"""止めて戻る動きを、いろいろな時に。開く場面、戻る途中、撃ち落とした直後、落とされた後、窓を離れた時。指とキーボードの両方
  python3 halt.py"""
from hands import *
bad = []
def ok(n, v, *a): note('확인' if v else '틀림', n, *a); v or bad.append(n)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS)
    for touch in (True, False):
        c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=touch, is_mobile=touch, locale='ko-KR', timezone_id='Asia/Seoul'); g = c.new_page(); errs = watch(g, [], loads=False); g.add_init_script(keep(VET)); g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function(READY, timeout=240000)
        g.evaluate(DARK); S = lambda: g.evaluate("({ mode, paused, stop: !$('stop').hidden, e: HALT.S.e, way: HALT.S.way, out: !!HALT.S.out, t: +(fight?.t || 0).toFixed(2), pit: cam.pit, res: UI.resting() })")
        def begin(size='2x4'): g.evaluate("(q => { if (mode !== 'menu') toMenu(); Object.assign(prefs, q); savePrefs(); goPage('cover'); $('cvSolo').click(); $('cvFree').click(); })(%s)" % json.dumps({'goal': 'air', 'me': 'f16c', 'foe': 'mig29', 'size': size, 'skill': 'rookie', 'start': 'front', 'arms': True, 'map': 4, 'hour': 'late', 'alt': 3000, 'view': 'out'})); g.wait_for_function("page === 'free' && !$('hgGo').disabled && craft.me.id === prefs.me", timeout=60000); g.wait_for_timeout(700); g.evaluate("$('hgGo').click(); 0"); g.wait_for_function("mode === 'fight'", timeout=120000)
        begin(); g.wait_for_timeout(300); g.evaluate("(pause(true), 0)"); q = S(); ok('여는 장면에서 멈춤', q['paused'] and q['stop'] and q['out'], q); g.wait_for_function("!HALT.busy()", timeout=20000); g.evaluate("(goOn(), 0)"); ok('누르자마자 창이 닫힘', not S()['stop']); g.wait_for_function("!paused", timeout=20000); q = S(); ok('이어짐', not q['paused'] and not q['out'], q)
        g.wait_for_function("fight.t > 7", timeout=90000); g.evaluate("(pause(true), 0)"); g.wait_for_timeout(200); q = S(); g.evaluate("(goOn(), 0)"); g.wait_for_timeout(60); g.evaluate("(pause(true), 0)"); q2 = S(); ok('돌아가다 다시 멈춤', q2['paused'] and q2['stop'] and q2['way'] == 1, q2); g.wait_for_function("!HALT.busy()", timeout=20000); t = S()['t']; g.wait_for_timeout(600); ok('멈춘 동안 시간이 안 흐름', S()['t'] == t)
        g.set_viewport_size({'width': 740, 'height': 360}); g.wait_for_timeout(300); g.set_viewport_size({'width': 844, 'height': 390}); g.wait_for_timeout(300); ok('크기를 바꿔도 그대로', S()['e'] == 1, S())
        g.evaluate("($('stSet').click(), 0)"); g.wait_for_timeout(200); g.evaluate("(setPref('view', 'pit'), prefs.gfx = '0', setGfx(), 0)"); g.wait_for_timeout(300); g.evaluate("(UI.shut(), 0)"); g.wait_for_timeout(200); g.evaluate("(goOn(), 0)"); g.wait_for_timeout(500); q = S(); ok('조종석으로 바꾸고 이음', not q['paused'] and q['pit'] == 1, q); g.evaluate("(setPref('view', 'out'), 0)"); g.wait_for_timeout(300)
        if not touch:
            g.keyboard.press('KeyP'); g.wait_for_timeout(150); ok('P 로 멈춤', S()['stop']); g.wait_for_function("!HALT.busy()", timeout=20000); g.keyboard.down('ArrowUp'); g.keyboard.up('ArrowUp'); g.keyboard.press('Escape'); g.wait_for_timeout(50); q = S(); ok('Esc 로 돌아감', not q['stop'] and q['way'] == -1, q); g.wait_for_function("!paused", timeout=20000)
        g.evaluate("(() => { const o = fight.them.find(o => o.alive); o.hp = 0; o.alive = false; o.why = 'blast'; o.hitBy = { by: fight.me, how: 'gun', t: fight.t }; })(); 0"); g.wait_for_timeout(500); g.evaluate("(pause(true), 0)"); g.wait_for_timeout(400); q = S(); ok('격추 직후 멈춤', q['paused'] and q['stop'], q, g.evaluate('KC.on')); g.evaluate("(goOn(), 0)"); g.wait_for_function("!paused", timeout=20000)
        g.evaluate("(() => { const o = fight.me; o.hp = 0; o.alive = false; o.why = 'blast'; o.hitBy = { by: fight.them.find(q => q.alive), how: 'gun', t: fight.t }; })(); 0"); g.wait_for_timeout(500); g.evaluate("(pause(true), 0)"); g.wait_for_timeout(300); q = S(); ok('내가 떨어진 뒤 멈춤', q['paused'] and q['stop'], q); g.evaluate("(goOn(), 0)"); g.wait_for_function("!paused", timeout=20000); g.wait_for_timeout(500)
        g.wait_for_function("mode === 'fight' && fight.me.alive || mode === 'end'", timeout=60000)
        if S()['mode'] == 'fight':
            g.evaluate("(pause(true), 0)"); g.wait_for_timeout(200); g.evaluate("($('anew').click(), $('anew').click(), 0)"); g.wait_for_function("mode === 'fight' && !paused && fight.t < 3", timeout=60000); q = S(); ok('처음부터 다시', not q['out'] and not q['stop'], q); g.wait_for_function("fight.t > 4", timeout=60000)
            g.evaluate("(pause(true), 0)"); g.wait_for_timeout(150); g.evaluate("(goOn(), $('hold').click(), 0)"); q = S(); ok('돌아가는 중 멈춤 단추', q['stop'], q); g.evaluate("($('leave').click(), 0)"); g.wait_for_timeout(600); q = S(); ok('나가기', q['mode'] == 'menu' and not q['out'] and not q['stop'] and not q['paused'], q)
        begin('1x1'); g.wait_for_function("fight.t > 5", timeout=60000); g.evaluate("dispatchEvent(new Event('blur')); 0"); q = S(); ok('창을 떠나면 멈춤', q['stop'], q); g.evaluate("(goOn(), 0)"); g.wait_for_function("!paused", timeout=20000); g.evaluate("(toMenu(), 0)"); g.wait_for_timeout(300); note(('손가락' if touch else '키보드'), '오류', errs); bad += errs; c.close()
    b.close()
done(bad)
