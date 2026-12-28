"""まとめたポータル版(dist/)を開いて遊び、エラー、外への通信、空が見えるまでと飛び始めるまでの大きさ、SDK への合図を見る
  python3 portal_run.py <plain|poki|crazygames|offline> [phone|small|tab|pc|poki|poki0|up] [言語]
poki と crazygames は、SDK の代わりに合図を書き留める物を渡す。offline は file:// で開き、通信はすべて断つ。絵は CS_OUT(無ければ /tmp/cs_out)へ"""
import os, re, sys, time, threading, http.server, socketserver
from playwright.sync_api import sync_playwright
kind = sys.argv[1]; size = sys.argv[2] if len(sys.argv) > 2 else 'poki'; lang = sys.argv[3] if len(sys.argv) > 3 else 'en-US'; ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__)))); D = f'{ROOT}/dist/{kind}'; OUT = os.environ.get('CS_OUT', '/tmp/cs_out/'); os.makedirs(OUT, exist_ok=True)
W, H, touch = {'phone': (800, 450, True), 'small': (667, 375, True), 'tab': (1080, 810, True), 'pc': (1280, 720, False), 'poki': (836, 470, False), 'poki0': (640, 360, False), 'up': (450, 800, True)}[size]
class Hd(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=D, **k)
    def log_message(s, *a): pass
class Sv(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
sv = Sv(('127.0.0.1', 0), Hd); threading.Thread(target=sv.serve_forever, daemon=True).start(); base = f'http://127.0.0.1:{sv.server_address[1]}/index.html' if kind != 'offline' else f'file://{D}/index.html'
SDK = {'poki-sdk.js': "window.SAID=[];window.PokiSDK={init:async()=>{SAID.push('init')},gameLoadingFinished(){SAID.push('loaded')},gameplayStart(){SAID.push('play')},gameplayStop(){SAID.push('stop')},commercialBreak:async()=>{SAID.push('ad')}};",
       'crazygames-sdk-v3.js': "window.SAID=[];window.CrazyGames={SDK:{init:async()=>{SAID.push('init')},environment:'crazygames',user:{systemInfo:{locale:'ja-JP'}},game:{settings:{muteAudio:false},addSettingsChangeListener(f){window.SETCB=f},loadingStart(){SAID.push('loading')},loadingStop(){SAID.push('loaded')},gameplayStart(){SAID.push('play')},gameplayStop(){SAID.push('stop')},happytime(){SAID.push('happy')}},ad:{requestAd(k,c){SAID.push('ad');c.adFinished()}}}};"}
GPU = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required']
with sync_playwright() as p:
    b = p.chromium.launch(args=GPU, **({'executable_path': os.environ['CS_CHROME']} if os.environ.get('CS_CHROME') else {})); c = b.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch, locale=lang); g = c.new_page(); g.set_default_timeout(240000); got = []; out = []; errs = []
    g.add_init_script("try{localStorage.getItem('dogfight-prefs')||localStorage.setItem('dogfight-prefs','{\"gfx\":\"0\"}')}catch{}")
    g.on('pageerror', lambda e: errs.append(str(e)[:200])); g.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
    def route(r):
        u = r.request.url
        for k, s in SDK.items():
            if k in u: return r.fulfill(body=s, content_type='text/javascript')
        if u.startswith(('http://127.0.0.1', 'file://', 'blob:', 'data:')) and (kind != 'offline' or not u.startswith('http')): return r.continue_()
        out.append('外 ' + u); r.abort()
    g.route('**/*', route); g.on('response', lambda r: got.append((time.time(), r.url))); g.on('requestfailed', lambda r: out.append('失敗 ' + r.url[-80:]))
    def weigh(until):
        n = 0
        for t, u in got:
            q = re.sub(r'^(http://127\.0\.0\.1:\d+|file://' + re.escape(D) + ')/', '', u).split('?')[0]; f = f'{D}/{q}'
            if t <= until and os.path.isfile(f): n += os.path.getsize(f)
        return n / 1048576
    t0 = time.time(); g.goto(base, wait_until='commit'); g.wait_for_function("document.getElementById('sky')?.classList.contains('on')"); t1 = time.time(); g.screenshot(path=f'{OUT}/pr_{kind}_{size}_sky.png'); g.wait_for_function("document.body.classList.contains('inair')"); t2 = time.time(); g.wait_for_timeout(900)
    print(f'{kind} {size} {g.evaluate("document.documentElement.lang || LANG")}: 空まで {t1 - t0:.1f}s {weigh(t1):.2f}MB、飛び始めまで {t2 - t0:.1f}s {weigh(t2):.2f}MB')
    said = lambda: g.evaluate('window.SAID ? SAID.join(" ") : ""'); a = said()
    if touch: g.touchscreen.tap(W * .3, H * .6)
    else: g.keyboard.press('ArrowUp')
    g.wait_for_timeout(1500); b1 = said(); g.screenshot(path=f'{OUT}/pr_{kind}_{size}_fly.png'); g.evaluate("document.getElementById('hold').click()"); g.wait_for_timeout(1800); d = said(); g.screenshot(path=f'{OUT}/pr_{kind}_{size}_rest.png'); g.evaluate("document.querySelector('.fl:not(.off) #cvBack').click()"); g.wait_for_timeout(1500); e = said()
    if a or b1: print('   合図  触る前:', a, '| 触った後:', b1, '| 止めた時:', d, '| 戻った時:', e)
    g.wait_for_timeout(9000); print(f'   裏で読む物まで {weigh(time.time()):.2f}MB  外と失敗 {out[:6]}  errors {errs[:4]}'); b.close()
