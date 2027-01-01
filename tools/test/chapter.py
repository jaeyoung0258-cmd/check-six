"""表紙の「任務」から1950年代の編へ行き、戻る。?1950、?log、?classic で直に開くのも見る
  python3 chapter.py      絵は f50_*.jpg"""
from hands import *
url = here(); BAD = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul'); g = c.new_page(); errs = watch(g, []); miss = []
    g.on('response', lambda r: miss.append((r.status, r.url)) if r.status >= 400 else None)
    ready = lambda: g.wait_for_function("document.body.classList.contains('ready')", timeout=240000)
    g.goto(url, wait_until='domcontentloaded'); ready(); note('표지', g.evaluate("[FIFTY, SLIM, $('cvDuty').disabled, $('cvDuty').textContent]")); g.wait_for_timeout(1500); g.screenshot(path=f'{OUT}f50_0.jpg', type='jpeg', quality=85)
    with g.expect_navigation(wait_until='commit', timeout=60000): g.evaluate("($('cvDuty').click(), 0)")
    ready(); g.wait_for_timeout(5000); s = g.evaluate("({ url: location.search, FIFTY, LANG, mode, page, on: coverOn, front: typeof FRONT, state: SCENE.S.state, row: !!document.getElementById('cvLang'), btn: [...document.querySelectorAll('button')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => e.id || e.className || e.textContent.slice(0, 12)).slice(0, 20) })"); note('1950', json.dumps(s, ensure_ascii=False)); g.screenshot(path=f'{OUT}f50_1.jpg', type='jpeg', quality=85); s['FIFTY'] and s['front'] == 'undefined' and not s['row'] or BAD.append('1950 상태')
    note('오류', errs[:5], miss[:5]); BAD.extend(errs); errs.clear()
    g.go_back(wait_until='commit'); g.wait_for_timeout(1500); ready(); g.wait_for_timeout(2500); note('뒤로', g.evaluate("[location.search, mode, page, coverOn, $('swipe').className, FRONT.S.t]")); g.screenshot(path=f'{OUT}f50_2.jpg', type='jpeg', quality=85); BAD.extend(errs); note('오류', errs[:5], miss[:5]); errs.clear()
    for q in ('?1950', '?log', '?classic'):
        g.goto(url + q, wait_until='domcontentloaded'); ready(); g.wait_for_timeout(3500); note(q, g.evaluate("[FIFTY, TALE, SLIM, LANG, mode, !!document.getElementById('cvLang')]"), errs[:5], miss[:5]); g.screenshot(path=f'{OUT}f50_{q[1:]}.jpg', type='jpeg', quality=85); BAD.extend(errs); errs.clear()
    b.close()
done(BAD + miss)
