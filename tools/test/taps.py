"""機体を次々に選ぶ、自分と相手を入れ替える、塗装へ行って戻る、入ってくる途中で出撃する。最後に選んだ機体が立っているか
  python3 taps.py      絵は taps_*.jpg"""
from hands import *
BAD = []
def ok(c, w): note('  확인' if c else '  틀림', w); None if c else BAD.append(w)
SEE = "({ page, mode, step: PICK.S.step, ride: PICK.S.ride, mate: PICK.S.mate, hero: PICK.S.hero, me: craft.me?.id, foe: craft.foe?.id, t: +PICK.T.ride.toFixed(2), face: PICK.S.face })"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR'); c.add_init_script("if (!localStorage.getItem('dogfight-prefs')) localStorage.setItem('dogfight-prefs', JSON.stringify({ gfx: '0', me: 'f5e', foe: 'mig21', hour: 'late', map: 0 }))"); g = c.new_page(); errs = watch(g, [], loads=False)
    g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); g.evaluate("(FRONT.S.hold = 99, $('cvSolo').click(), $('cvFree').click(), 0)"); g.wait_for_function("page === 'free' && craft.me && PICK.T.ride > 1", timeout=120000)
    tap = lambda k: g.evaluate(f"($('hgBay').querySelector('button[data-id=\"{k}\"]').click(), 0)")
    def rest(what, want):
        g.wait_for_function(f"craft[PICK.S.hero]?.id === '{want}' && PICK.T.ride > 1.6", timeout=90000); q = g.evaluate(SEE); note(what, q); ok(q['ride'] == want, f'{what}: 마지막에 고른 {want}')
    for gap in (60, 180, 320):
        for k in ['f16c', 'f15k', 'fa50', 'f35a', 'kf21', 'f4e', 'f5e', 'f16c', 'f86', 'p51', 'kf21']: tap(k); g.wait_for_timeout(gap)
        rest(f'{gap}ms마다', 'kf21'); g.screenshot(path=f'{OUT}taps_{gap}.jpg', type='jpeg', quality=85)
    for k in ['f16c', 'kf21', 'f16c', 'kf21']: tap(k); g.wait_for_timeout(120)
    rest('두 기체를 번갈아', 'kf21')
    for i in range(7): g.evaluate(f"($('hgWho').querySelector('li.{'foe' if i % 2 == 0 else 'me'}').click(), 0)"); g.wait_for_timeout(140)
    q = g.evaluate("prefs.foe"); rest('상대로 넘어감', q); g.screenshot(path=f'{OUT}taps_flip.jpg', type='jpeg', quality=85)
    g.evaluate("($('hgWho').querySelector('li.me').click(), 0)"); rest('나로 돌아옴', 'kf21')
    for i in range(3): g.wait_for_function("!swiping", timeout=30000); g.evaluate("($('frPaint').click(), 0)"); g.wait_for_function("page === 'paint' && PICK.S.step === 'coat' && PICK.T.ride > .8", timeout=60000); g.evaluate("($('ptHome').click(), 0)"); g.wait_for_function("page === 'free'", timeout=30000)      # 幕が動いている間の釦は利かない決まりなので、明けるのを待つ
    rest('도색 갔다 옴', 'kf21'); g.screenshot(path=f'{OUT}taps_paint.jpg', type='jpeg', quality=85)
    tap('f15k'); g.wait_for_function("craft.me.id === 'f15k' && !$('hgGo').disabled && PICK.T.ride < 9", timeout=60000); note('누를 때', g.evaluate('PICK.T.ride')); g.evaluate("($('hgGo').click(), 0)"); g.wait_for_function("mode === 'fight' && fight && fight.t > .5", timeout=120000); note('싸움', g.evaluate(SEE)); g.screenshot(path=f'{OUT}taps_fight.jpg', type='jpeg', quality=85); ok(g.evaluate("fight.me.type === 'f15k'"), '고른 기체로 싸움'); BAD.extend(errs); b.close()
done(BAD)
