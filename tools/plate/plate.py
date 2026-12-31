"""칠판과 서류를 굽는다. 게임에는 결과 그림(war/p_*)만 들어간다
   python3 tools/plate/plate.py <글꼴 폴더> <중간 폴더> [이름…]
     글꼴 폴더: npm i @fontsource/nanum-pen-script … 로 받은 @fontsource 폴더
     이름: g15a g15b g15t(강릉 칠판. 쓰기 전, 쓴 뒤, 획의 시각)  an(안둥 칠판)  pa pb pt(리력서)  desk(책상)
   boards.js 와 paper.js 가 글씨를, chalk.js 가 분필 가루를, stage.js 가 빛을 그린다. 한 장에 1분쯤 걸린다"""
import sys, os, io, json, base64, http.server, threading, time
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); FONTS, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(OUT, exist_ok=True)
BOARD, PAPER = (2304, 1152, 72), (1856, 2522, 40); SHEET = 'pwa pwb pw_t'.split(); MORE = 'g15c g15c_t l52b rooma roomb sta stb star_t l50 l52 leda ledb led_t mapa mapb map_t d1a d1b d1c d1_t j25a j25b j25c j25_t j25b_t g20a g20b g20_t g12a g12b g12_t g27a g27b g27c g27d g27_t g27b_t'.split(); JOB = dict({**{n: BOARD for n in MORE}, **{n: PAPER for n in SHEET}}, g15a=BOARD, g15b=BOARD, g15t=BOARD, an=BOARD, pa=PAPER, pb=PAPER, pt=PAPER, desk=PAPER); TIME = ('g15t', 'pt', *[n for n in MORE + SHEET if n.endswith('_t')]); LEAD = dict(lead='1.15', ld73='7.3', ld1220='12.20', ld112='1.12', ld44='4.18', ld727='7.27', ld55='10.9')
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s, p): p = p.split('?')[0]; return os.path.join(FONTS, p[7:]) if p.startswith('/fonts/') else os.path.join(ROOT, 'three.min.js') if p == '/three.min.js' else os.path.join(HERE, p.lstrip('/'))
    def log_message(s, *a): pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=S.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': 800, 'height': 600}); g.set_default_timeout(3600000); g.on('pageerror', lambda e: print('ERR', e)); g.goto(f'http://127.0.0.1:{S.server_port}/plate.html'); g.evaluate('fontsReady()')
    g.evaluate(open(f'{HERE}/scenes.js', encoding='utf-8').read() + '; window.SCENES = SCENES; 1'); g.evaluate(open(f'{HERE}/plates.js', encoding='utf-8').read() + '; Object.assign(window, { STROKE, timing, lead_, top_ }); 1'); g.evaluate(open(f'{HERE}/more.js', encoding='utf-8').read() + '; Object.assign(window, { TIMES, Clock }); 1'); g.evaluate('fontsReady()')
    for n in sys.argv[3:] or JOB:
        t = time.time()
        if n in LEAD: Image.open(io.BytesIO(base64.b64decode(g.evaluate('t => lead_(t)', LEAD[n]).split(',')[1]))).convert('L').save(f'{ROOT}/war/p_{n}.png', optimize=True); print(n, LEAD[n], flush=True); continue
        d = g.evaluate("async ([n, w, h, N]) => { const s = await SCENES[n](); const k = s.size || [w, h]; return shoot(s, k[0], k[1], N); }", [n, *JOB[n][:2], max(4, JOB[n][2] // int(os.environ.get('FAST', 1)))]); im = Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))); im.save(f'{OUT}/{n}.png')
        if n in TIME: im.convert('L').save(f'{ROOT}/war/p_{n}.png', optimize=True)
        else: im.convert('RGB').save(f'{ROOT}/war/p_{n}.webp', quality=85, method=6)
        print(n, im.size, round(time.time() - t, 1), flush=True)
    T = g.evaluate('() => TIMES'); P = f'{HERE}/strokes.json'; old = json.load(open(P)) if os.path.exists(P) else {}; old.update(T); json.dump(old, open(P, 'w'), separators=(',', ':')); b.close()
