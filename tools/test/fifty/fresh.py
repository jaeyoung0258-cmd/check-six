"""표지에서 처음부터(0)와, 깬 임무 다시 하기의 번호를 눌러 본다. 번호마다 페이지를 새로 연다(앞 임무에서 이미 읽어 둔 것에 기대지 않는지 보려고). 먼저 python3 tools/preview.py
  python3 fresh.py [번호,…] [넘길 초]
  SITE=1 을 앞에 붙이면 저장소를 공개 주소처럼 열어(?1950) 본다"""
import sys, os, time, threading, http.server, functools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import ARGS, IPHONE
from playwright.sync_api import sync_playwright
SITE = bool(os.environ.get('SITE')); ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..' if SITE else '../../../dist/1950'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 8145), functools.partial(Q, directory=ROOT)); threading.Thread(target=S.serve_forever, daemon=True).start()
want = [int(v) for v in sys.argv[1].split(',')] if len(sys.argv) > 1 else list(range(0, 9)); T = float(sys.argv[2]) if len(sys.argv) > 2 else 4
pw = sync_playwright().start()
for n in want:      # 0 은 '시작' 버튼
    b = pw.chromium.launch(headless=True, args=ARGS); c = b.new_context(viewport={'width': 874, 'height': 402}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', user_agent=IPHONE); g = c.new_page(); errs = []; bad = []; n and c.add_init_script("localStorage.setItem('check-six-1950-save', JSON.stringify({ at: null, done: { 1: {}, 2: {}, 3: {}, 4: {}, 5: {}, 6: {}, 7: {}, 8: {} } }))")
    g.on('pageerror', lambda e: errs.append(str(e)[:300])); g.on('response', lambda r: bad.append((r.status, r.url[-60:])) if r.status >= 400 else None); g.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
    t = time.time(); g.goto('http://127.0.0.1:8145/' + ('?1950' if SITE else ''), wait_until='domcontentloaded'); g.wait_for_function("() => document.body.classList.contains('ready')", timeout=240000); t1 = time.time() - t; g.wait_for_timeout(600); g.evaluate("() => { post.draw = () => {}; }")
    if n: g.evaluate("() => { const B = [...document.querySelectorAll('#ffList button')]; B[B.length - 1].click(); }"); g.wait_for_timeout(150); g.evaluate("n => document.querySelectorAll('#ffList .row')[n - 1].click()", n)      # 깬 임무 다시 하기
    else: g.evaluate("() => document.querySelector('#ffList button').click()")      # 처음부터
    t = time.time(); ok = 0
    while time.time() - t < 60:
        g.wait_for_timeout(200)
        if g.evaluate("() => SCENE.S.state !== 'cover' && !SCENE.S.dark"): ok = 1; break
    t2 = time.time() - t; g.wait_for_timeout(int(T * 1000)); print(n, '켜짐', round(t1, 1), '열림' if ok else '안 열림', round(t2, 1), g.evaluate("() => [SCENE.S.state, WAR.S.on, CODA.S.on ? CODA.id : '', TOUR.S.id, TOUR.S.i]"), errs[:2], bad[:2], flush=True); b.close()
pw.stop(); S.shutdown()
