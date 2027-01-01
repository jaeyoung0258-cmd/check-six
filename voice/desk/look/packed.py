import sys, os, threading, http.server, functools; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 8141), functools.partial(Q, directory='/home/claude/check-six/dist/1950')); threading.Thread(target=S.serve_forever, daemon=True).start()
bad = []; pw = sync_playwright().start(); b = pw.chromium.launch(headless=True, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR'); g = c.new_page(); g.set_default_timeout(300000); errs = []
g.on('pageerror', lambda e: errs.append(str(e)[:300])); g.on('response', lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None); g.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
g.goto('http://127.0.0.1:8141/', wait_until='domcontentloaded'); g.wait_for_function("() => typeof SCENE !== 'undefined' && SCENE.S.state === 'cover' && typeof TOUR !== 'undefined'", timeout=280000); print('표지', g.evaluate("() => [document.title, FIFTY, Object.keys(TOUR.M)]"), errs[:3])
g.evaluate("() => { renderer.render = () => {}; }")
for n in g.evaluate("() => Object.keys(TOUR.M)"):
    for i in range(g.evaluate("n => TOUR.M[n].line.length", n)):
        g.evaluate("([n, i]) => { TOUR.start(+n, i); }", [n, i]); g.wait_for_function("() => !SCENE.S.dark", timeout=280000); g.wait_for_timeout(700); print(n, i, g.evaluate("() => [SCENE.S.state, WAR.S.on, CODA.S.on ? CODA.id : '', fight.play.beat]"), errs[:2], bad[:3], flush=True)
        g.evaluate("() => SCENE.open()"); g.wait_for_timeout(200)
print(errs[:5], bad[:5]); b.close(); pw.stop()
