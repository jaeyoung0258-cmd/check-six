"""2편의 칠판(part2.js)과 수첩(note73.js)을 굽는다. 방법은 plate.py 와 같다
   python3 tools/plate/part2.py <글꼴 폴더> <나갈 폴더> [이름…]     이름: w64a(61) w64b(64) w64_t(획의 시각) n76 n76b n73a n73b n73_t(수첩). 폴더를 war 로 주면 p_*.webp, p_*.png 로 들어간다. FAST=8 이면 거칠게, SCALE=.5 면 작게. 수첩의 마침표는 그 뒤에 dots.py 로 채운다"""
import sys, os, io, json, base64, http.server, threading, time
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); FONTS, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(OUT, exist_ok=True); JOB = {'w64a': (2304, 1152, 72), 'w64b': (2304, 1152, 72), 'w64_t': (2304, 1152, 72), 'n76': (2304, 1152, 64), 'n76b': (2304, 1152, 64), 'n73a': (2304, 1152, 64), 'n73b': (2304, 1152, 64), 'n73_t': (2304, 1152, 1)}; SC = float(os.environ.get('SCALE', 1))
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s, p): p = p.split('?')[0]; return os.path.join(FONTS, p[7:]) if p.startswith('/fonts/') else os.path.join(ROOT, 'three.min.js') if p == '/three.min.js' else os.path.join(HERE, p.lstrip('/'))
    def log_message(s, *a): pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=S.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 800, 'height': 600}); g.set_default_timeout(3600000); g.on('pageerror', lambda e: print('ERR', e)); g.goto(f'http://127.0.0.1:{S.server_port}/plate.html'); rd = lambda n: open(f'{HERE}/{n}.js', encoding='utf-8').read()
    g.add_script_tag(content=rd('scenes') + '\nwindow.SCENES = SCENES;'); g.add_script_tag(content=rd('plates')); g.add_script_tag(content=rd('more')); g.add_script_tag(content=rd('part2')); g.add_script_tag(content=rd('note73')); g.evaluate('fontsReady()')
    for n in sys.argv[3:] or JOB:
        t = time.time(); w, h, N = JOB[n]; w, h = int(w * SC), int(h * SC); d = g.evaluate("async ([n, w, h, N]) => shoot(await SCENES[n](), w, h, N)", [n, w, h, max(4, N // int(os.environ.get('FAST', 1)))]); im = Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))); raw = n.endswith('_t'); im.convert('L' if raw else 'RGB').save(f'{OUT}/p_{n}.' + ('png' if raw else 'webp'), **(dict(optimize=True) if raw else dict(quality=85, method=6))); print(n, im.size, round(time.time() - t, 1), flush=True)
    print(json.dumps(g.evaluate('() => TIMES.w64 || TIMES.n73 || null'))); b.close()
