"""게임을 한 장면씩 돌리며 찍는 도구. from lab2 import Lab"""
import json, os, time
from playwright.sync_api import sync_playwright
ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding']
UA = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1'
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
def serve(port):      # 그 자리에서 띄우는 작은 서버. 이미 떠 있으면 그대로 쓴다
    import socket, threading, functools; from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
    with socket.socket() as c:
        c.settimeout(.4)
        if c.connect_ex(('127.0.0.1', port)) == 0:      # 다른 폴더를 켜 둔 채 잊고 옛 판을 시험하지 않게, 다르면 알린다
            import urllib.request
            try: old = port != 8131 and urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f'http://127.0.0.1:{port}/index.html', timeout=5).read() != open(ROOT + '/index.html', 'rb').read()
            except OSError: old = True
            if old: print(f'주의: {port}에 이미 떠 있는 서버의 index.html 이 이 폴더({ROOT})의 것과 다릅니다. 옛 폴더를 보고 있는지 확인할 것', flush=True)
            return
    class Q(SimpleHTTPRequestHandler):
        def log_message(s, *a): pass
    h = ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Q, directory=ROOT if port != 8131 else ROOT + '/dist/1950')); threading.Thread(target=h.serve_forever, daemon=True).start()
class Lab:
    def __init__(s, port=8130, q='', w=844, h=390, dpr=1, touch=True, out=os.environ.get('CS_OUT', 'work/out/'), lang='ko-KR', prefs=None, ios=False, ls=None):
        serve(port); s.out = out; os.makedirs(out, exist_ok=True); s.errs = []; s.logs = []; s.pw = sync_playwright().start(); s.b = s.pw.chromium.launch(headless=True, args=ARGS)
        kw = dict(viewport={'width': w, 'height': h}, device_scale_factor=dpr, has_touch=touch, is_mobile=touch, locale=lang, timezone_id='Asia/Seoul', service_workers='block')
        if touch: kw['user_agent'] = IPHONE if ios else UA; kw['screen'] = {'width': w, 'height': h}
        s.c = s.b.new_context(**kw); s.g = g = s.c.new_page()
        g.on('pageerror', lambda e: s.errs.append(str(e)[:600])); g.on('console', lambda m: (s.logs.append(m.type + ': ' + m.text[:600]), s.errs.append('console ' + m.text[:600]) if m.type == 'error' else None))
        if prefs: g.add_init_script('localStorage.setItem("dogfight-prefs", ' + json.dumps(json.dumps(prefs)) + ')')
        for k, v in (ls or {}).items(): g.add_init_script(f'localStorage.setItem({json.dumps(k)}, ' + json.dumps(json.dumps(v)) + ')')
        g.goto(f'http://127.0.0.1:{port}/index.html{q}', wait_until='domcontentloaded', timeout=120000)
    def ready(s, js="document.body.classList.contains('ready')", t=240000): s.g.wait_for_function(js, timeout=t); return s
    def hold(s):      # 시계를 멈추고, step() 으로만 나아가게 한다
        s.g.evaluate("() => { if (window.__raf) return; window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = f => f === tick ? 0 : __raf.call(window, f); window.__now = performance.now() + 1000; window.step_ = (n = 1, fps = 30) => { for (let i = 0; i < n; i++) { __now += 1000 / fps; tick(__now); } }; }"); return s
    def ev(s, js, *a): return s.g.evaluate(js, *a)
    def step(s, n=1, fps=30): s.g.evaluate("([n, f]) => step_(n, f)", [n, fps]); return s
    def shot(s, name, q=85): p = f'{s.out}{name}.jpg'; s.g.screenshot(path=p, type='jpeg', quality=q); return p
    def close(s): s.b.close(); s.pw.stop()
def sheet(paths, out, cols=2, w=844):
    from PIL import Image
    L = [Image.open(p).convert('RGB') for p in paths]; h = round(w * L[0].height / L[0].width); r = -(-len(L) // cols); S = Image.new('RGB', (w * cols, h * r))
    for i, im in enumerate(L): S.paste(im.resize((w, h), Image.LANCZOS), ((i % cols) * w, (i // cols) * h))
    S.save(out, quality=84); return out
