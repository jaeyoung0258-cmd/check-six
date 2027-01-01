"""表紙の左上の言葉の列(한국어 / English / 日本語)。12の大きさで、重なりと高さ、読んでいる間も見えるか。それから本当に押して変わるか
  python3 fit/lang.py [844x390 ...] [ko en ja]      絵は lang_*.jpg"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from hands import *
url = here(); BAD = []
SZ = [(844, 390, 0), (667, 375, 0), (568, 320, 0), (932, 430, 0), (740, 360, 0), (1180, 820, 0), (1024, 768, 0), (820, 1180, 0), (390, 844, 0), (1440, 900, 1), (1920, 1080, 1), (1280, 720, 1)]
only = [a for a in sys.argv[1:] if 'x' in a]; L = [a for a in sys.argv[1:] if a in ('ko', 'en', 'ja')] or ['ko']; SZ = [s for s in SZ if not only or f'{s[0]}x{s[1]}' in only]
R = """(() => { const r = e => { const q = PAGE.box(e); return [q.left, q.top, q.right, q.bottom].map(v => Math.round(v * 10) / 10); }, vis = e => e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && !e.hidden && e.getClientRects().length > 0; return { row: r($('cvLang')), b: [...$('cvLang').children].map(e => [e.textContent, ...r(e), e.getAttribute('aria-pressed'), getComputedStyle(e).fontFamily.slice(0, 40), e.scrollWidth - e.clientWidth]), nav: r($('cvDuty').querySelector('.tx')), foot: vis($('cvFoot')) ? r($('cvFoot')) : null, top: r($('top')), load: vis($('load')) ? r($('load')) : null, scroll: [$('cover').scrollHeight - $('cover').clientHeight, $('cover').scrollWidth - $('cover').clientWidth], LANG, first: r(document.querySelector('#cvDuty b')) }; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS)
    for w, h, pc in SZ:
        for l in L:
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=not pc, is_mobile=not pc, locale={'ko': 'ko-KR', 'en': 'en-US', 'ja': 'ja-JP'}[l]); c.add_init_script("localStorage.getItem('dogfight-prefs') || localStorage.setItem('dogfight-prefs', JSON.stringify({ gfx: '0' }))"); g = c.new_page(); errs = watch(g, [])
            g.goto(url, wait_until='commit'); g.wait_for_function("!!document.querySelector('#cvLang button') && document.querySelector('#cvLang button').textContent.length > 0", timeout=60000); a = g.evaluate("[document.body.classList.contains('ready'), [...document.querySelectorAll('#cvLang button')].map(e => e.textContent)]"); early = a
            g.wait_for_timeout(700); g.screenshot(path=f'{OUT}lang_load_{w}x{h}_{l}.jpg', type='jpeg', quality=85)
            g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); g.evaluate("(FRONT.S.hold = 99, dirty = true, 0)"); g.wait_for_timeout(1800); g.evaluate("for (const a of $('cover').getAnimations({ subtree: true })) a.finish()"); q = g.evaluate(R); g.screenshot(path=f'{OUT}lang_{w}x{h}_{l}.jpg', type='jpeg', quality=88)
            note(f'{w}x{h}', l, '불러오는 중', early, '줄', q['row'], '임무 글', q['nav'], '위 단추', q['top'], '첫 이름 왼쪽', q['first'][0], '단추', [[x[0], x[1], x[3] - x[1], round(x[4] - x[2], 1), x[5], x[7]] for x in q['b']], '넘침', q['scroll'], errs)
            if q['row'][3] > q['nav'][1] + .5: BAD.append(f'{w}x{h} {l} 임무 글과 겹침 {q["row"][3]} {q["nav"][1]}')
            if q['row'][2] > q['top'][0]: BAD.append(f'{w}x{h} {l} 오른쪽 단추와 겹침')
            if any(x[4] - x[2] < 43.5 for x in q['b']): BAD.append(f'{w}x{h} {l} 낮음')
            if max(q['scroll']) > 0: BAD.append(f'{w}x{h} {l} 넘침 {q["scroll"]}')
            BAD.extend(errs); c.close()
    c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR'); g = c.new_page(); errs = watch(g, []); g.goto(url, wait_until='domcontentloaded'); ready = lambda: g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); ready()
    for l in ('en', 'ja', 'ko'):
        q = g.evaluate("l => { const r = document.querySelector(`#cvLang [data-lang=${l}]`).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }", l)
        with g.expect_navigation(wait_until='commit', timeout=60000): g.touchscreen.tap(*q)
        ready(); q = g.evaluate("[LANG, document.querySelector('#cvMulti b').textContent]"); note('누름', l, q); q[0] == l or BAD.append(f'{l} 로 안 바뀜')
    BAD += errs; b.close()
done(BAD)
