"""CHECK SIX を手元で開いて、画面を撮ったり触ったりするための道具
  L = Lab(844, 390, touch=True); L.open(); L.shot('cover')"""
import json, os, sys, time
from playwright.sync_api import sync_playwright
import seen      # 처음 온 사람에게 뜨는 창을 막는다
PORT = int(os.environ.get('PORT', 8130)); URL = f'http://127.0.0.1:{PORT}/index.html' + os.environ.get('Q', ''); OUT = os.environ.get('CS_OUT', '/home/claude/work/out/'); os.makedirs(OUT, exist_ok=True)
THREE = open(os.path.join(os.environ.get('CS_LIB', '/home/claude/type/node_modules'), 'three/build/three.min.js'), 'rb').read()
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding']
class Lab:
    def __init__(s, w=844, h=390, touch=True, dpr=2, store=None, url=URL, ua=None, lang='ko-KR'):
        s.w, s.h, s.touch, s.dpr, s.store, s.url, s.ua, s.lang = w, h, touch, dpr, store, url, ua, lang; s.errs = []; s.logs = []; s.pw = sync_playwright().start(); s.b = s.pw.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=ARGS)
    def page(s):
        kw = dict(viewport={'width': s.w, 'height': s.h}, device_scale_factor=s.dpr, has_touch=s.touch, is_mobile=s.touch, locale=s.lang, timezone_id='Asia/Tokyo')
        if s.touch: kw['user_agent'] = s.ua or 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'; kw['screen'] = {'width': s.w, 'height': s.h}
        s.c = s.b.new_context(**kw); s.g = s.c.new_page(); g = s.g
        g.on('pageerror', lambda e: s.errs.append(str(e)[:400])); g.on('console', lambda m: (s.logs.append(m.type + ': ' + m.text[:300]), s.errs.append('console ' + m.text[:300]) if m.type == 'error' else None))
        g.route('**/three.min.js', lambda r: r.fulfill(body=THREE, content_type='text/javascript', headers={'access-control-allow-origin': '*'}))
        if s.store: g.add_init_script('for (const [k, v] of Object.entries(' + json.dumps(s.store) + ')) localStorage.getItem(k) ?? localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));')
        return g
    def open(s, ready=True, hash=''):
        s.page(); s.g.goto(s.url + hash, wait_until='domcontentloaded', timeout=120000)
        if ready: s.g.wait_for_function("document.body.classList.contains('ready')", timeout=180000); s.g.evaluate("SLIM || crew()")      # 選んである2機は、表紙が見えた後に組み立てる
        return s
    def ev(s, js): return s.g.evaluate(js)
    def wait(s, ms): s.g.wait_for_timeout(ms)
    def until(s, js, t=60000): s.g.wait_for_function(js, timeout=t)
    def tap(s, sel):
        r = s.g.evaluate("s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }", sel)
        s.g.touchscreen.tap(*r) if s.touch else s.g.mouse.click(*r)
    def shot(s, name, q=88): p = f'{OUT}{name}.jpg'; s.g.screenshot(path=p, type='jpeg', quality=q); return p
    def close(s): s.b.close(); s.pw.stop()
