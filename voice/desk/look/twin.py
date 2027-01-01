"""공개판과 합친 판을 같은 조건(같은 난수, 멈춘 시계)으로 나란히 돌려 화면을 견준다. python3 twin.py 이름 폭 높이 [배율]"""
import sys, os, functools, threading, socket, json, numpy as np; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops
import lab2
class Q(SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
def serve(port, root):
    with socket.socket() as c:
        c.settimeout(.4)
        if c.connect_ex(('127.0.0.1', port)) == 0: return
    h = ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Q, directory=root)); threading.Thread(target=h.serve_forever, daemon=True).start()
serve(8140, '/home/claude/check-six'); serve(8141, '/home/claude/check-six')
SEED = "{ let a = 7; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; const D = Date, T0 = 1798700000000; const now0 = performance.now.bind(performance); window.__rand = Math.random; }"
OUT = '/home/claude/work/out/twin/'; os.makedirs(OUT, exist_ok=True)
class Twin(lab2.Lab):
    def __init__(s, port, q='', w=874, h=402, dpr=1, touch=True, lang='ko-KR', ls=None):
        s.out = OUT; s.errs = []; s.logs = []; s.pw = sync_playwright().start(); s.b = s.pw.chromium.launch(headless=True, args=lab2.ARGS); kw = dict(viewport={'width': w, 'height': h}, device_scale_factor=dpr, has_touch=touch, is_mobile=touch, locale=lang, timezone_id='Asia/Seoul', service_workers='block')
        if touch: kw['user_agent'] = lab2.IPHONE; kw['screen'] = {'width': w, 'height': h}
        s.c = s.b.new_context(**kw); s.g = s.c.new_page(); s.g.set_default_timeout(400000); s.g.on('pageerror', lambda e: s.errs.append(str(e)[:400])); s.g.on('console', lambda m: s.errs.append('console ' + m.text[:400]) if m.type == 'error' else None)
        s.g.add_init_script(SEED)
        for k, v in (ls or {}).items(): s.g.add_init_script(f'if (!localStorage.getItem({json.dumps(k)})) localStorage.setItem({json.dumps(k)}, ' + json.dumps(json.dumps(v)) + ')')
        s.g.goto(f'http://127.0.0.1:{port}/index.html{q}', wait_until='domcontentloaded', timeout=120000)
def diff(a, b, name):
    x, y = (np.asarray(Image.open(p).convert('RGB'), float) for p in (a, b)); d = np.abs(x - y).max(-1); return round(float(d.mean()), 3), round(float((d > 12).mean() * 100), 2)
