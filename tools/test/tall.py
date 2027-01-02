"""ホーム画面から開いた iPhone が、縦の高さを時計の帯の分だけ多く答えても、画面が切れないか(index.html の PAGE の tall)
  python3 tall.py [8130]
窓の大きさ、安全な余白、navigator.standalone をまねて、ゲームが使う大きさと、触った所が合っているかを見る"""
import glob, os, sys
from playwright.sync_api import sync_playwright
import seen      # 처음 온 사람에게 뜨는 창을 막는다
URL = f'http://127.0.0.1:{sys.argv[1] if len(sys.argv) > 1 else 8130}/index.html'; CHROME = os.environ.get('CS_CHROME') or next(iter(glob.glob('/usr/bin/google-chrome') + glob.glob('/opt/pw-browsers/chromium-*/chrome-linux/chrome')), None); BAD = []
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']
HOME = "Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true, configurable: true });"
SEE = "(() => { const b = document.body.getBoundingClientRect(), c = $('gl').getBoundingClientRect(), r = Math.round; return [PAGE.w, PAGE.h, PAGE.laid, r(W), r(H), r(b.bottom), r(c.bottom)]; })()"
def ok(c, name, *a):
    print('ok  ' if c else 'BAD ', name, *a, flush=True); c or BAD.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=ARGS)
    def start(w, h, full, home=True, top=None, q=''):
        c = b.new_context(viewport={'width': w, 'height': h}, screen={'width': min(w, full), 'height': full}, has_touch=True, is_mobile=True, locale='ko-KR'); c.add_init_script((HOME if home else '') + "localStorage.getItem('dogfight-prefs') || localStorage.setItem('dogfight-prefs', '{\"gfx\":\"0\"}')"); g = c.new_page(); g.bad = []; g.on('pageerror', lambda e: g.bad.append(str(e)[:200]))
        if top is not None: c.new_cdp_session(g).send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': top, 'bottom': 34}})
        g.goto(URL + q, wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); return g
    def size(g, w=0, h=0):
        if w: g.set_viewport_size({'width': w, 'height': h}); g.wait_for_timeout(700)
        return g.evaluate(SEE)
    fits = lambda q, w, h: q == [w, h, True, w, h, w, w]
    g = start(402, 812, 874); ok(fits(size(g), 812, 402), '正しく答えた時'); q = size(g, 874, 402); ok(q[:3] == [874, 402, False], '横に持った時', q); q = size(g, 402, 874); ok(fits(q, 812, 402), '縦に戻して 874 と答えた時', q)
    g.touchscreen.tap(*g.evaluate("(() => { const r = $('cvMulti').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")); g.wait_for_timeout(600); ok(g.evaluate("!$('rooms').hidden"), '触った所が合う')
    g.evaluate("Object.defineProperty(window, 'innerHeight', { get: () => 700, configurable: true }); 0"); g.wait_for_timeout(1600); q = size(g); ok(q[0] == 700, '知らせなしに変わった時', q); ok(not g.bad, 'エラーなし', g.bad); g.context.close()
    g = start(402, 874, 874); q = size(g); ok(fits(q, 812, 402), '初めから 874 と答えた時', q); g.context.close()
    g = start(402, 874, 874, q='?1950'); q = size(g); ok(fits(q, 812, 402), '1950年代の編', q); g.context.close()
    g = start(402, 874, 874, home=False); q = size(g); ok(fits(q, 874, 402), 'ブラウザの中', q); g.context.close()
    g = start(402, 874, 874, top=62); q = size(g); ok(fits(q, 874, 402), '時計の下まで使う時', q); q = size(g, 402, 936); ok(fits(q, 874, 402), 'その時に 936 と答えた時', q); g.context.close()
    g = start(375, 647, 667); q = size(g, 375, 667); ok(fits(q, 647, 375), 'ホームボタンのある iPhone', q); g.context.close()
    g = start(820, 1156, 1180); q = size(g); ok(q[:3] == [820, 1156, False], 'iPad は触らない', q); b.close()
print('おかしい所', len(BAD), BAD); sys.exit(1 if BAD else 0)
