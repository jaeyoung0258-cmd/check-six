"""진짜 공개 주소를 휴대폰 화면으로 연다. 표지 → 임무 → 처음부터 → 브리핑 → 출격.  python3 livecheck.py"""
import sys, os, time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
import lab2; from playwright.sync_api import sync_playwright
U = 'https://jaeyoung0258-cmd.github.io/check-six/'; O = '/home/claude/work/out/'
pw = sync_playwright().start(); b = pw.chromium.launch(headless=True, args=lab2.ARGS, proxy={'server': os.environ['HTTPS_PROXY']}); c = b.new_context(viewport={'width': 874, 'height': 402}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Tokyo', user_agent=lab2.IPHONE); g = c.new_page(); errs = []; bad = []; g.set_default_timeout(300000)
g.on('pageerror', lambda e: errs.append(str(e)[:200])); g.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None); g.on('response', lambda r: bad.append((r.status, r.url[-70:])) if r.status >= 400 else None)
ready = lambda: g.wait_for_function("document.body.classList.contains('ready')", timeout=300000)
mid = lambda s, n=0: g.evaluate("([s, n]) => { const q = document.querySelectorAll(s)[n].getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }", [s, n])
t = time.time(); g.goto(U, wait_until='domcontentloaded'); ready(); print('표지', round(time.time() - t, 1), flush=True); g.wait_for_timeout(1500); t = time.time(); g.touchscreen.tap(*mid('#cvDuty')); g.wait_for_url('**/?1950*'); ready(); print('1950 표지', round(time.time() - t, 1), g.url, flush=True); g.wait_for_timeout(1500); print(g.evaluate("() => [...document.querySelectorAll('#ffList button')].map(b => b.innerText)"))
g.evaluate("() => { window.R0 = post.draw.bind(post); post.draw = () => {}; window.requestAnimationFrame = (r => f => r.call(window, f))(requestAnimationFrame); }"); g.touchscreen.tap(*mid('#ffList button')); g.wait_for_function("() => TOUR.S.on && !SCENE.S.dark && WAR.S.on"); print('여는 장면', g.evaluate("() => [TOUR.S.id, TOUR.S.i, COMM.S.pack]"), flush=True)
g.evaluate("() => TOUR.start(1, 1)"); g.wait_for_function("() => CODA.S.on && CODA.id === 'br1'"); g.wait_for_timeout(2500); print('브리핑', g.evaluate("() => [DESK.S.on, DESK.S.i, Object.keys(COMM.S.buf), ac?.state]"), flush=True)
g.evaluate("() => DESK.toCard()"); g.wait_for_function("() => DESK.S.card > .95"); g.touchscreen.tap(*mid('#dkGo')); g.wait_for_function("() => WAR.S.on && WAR.S.state === 'fly' && !SCENE.S.dark"); print('출격', g.evaluate("() => [TOUR.S.id, TOUR.S.i, RISE.on]"), flush=True)
print('오류', errs[:4], bad[:4]); b.close(); pw.stop()
