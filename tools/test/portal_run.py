"""まとめたポータル版(dist/)を開いて遊び、エラー、外への通信、初めの画面までの大きさを見る
  python3 portal_run.py <plain|poki|crazygames|offline> [phone|tab|pc|poki] [秒]
poki と crazygames は、SDK の代わりに合図を書き留める物を渡す。offline は file:// で開き、通信はすべて断つ"""
import json, os, sys, time, threading, http.server, socketserver
os.environ.setdefault('CS_OUT', '/tmp/cs_out/')
from lab import *
kind = sys.argv[1]; size = sys.argv[2] if len(sys.argv) > 2 else 'poki'; LIM = float(sys.argv[3]) if len(sys.argv) > 3 else 20; ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__)))); D = f'{ROOT}/dist/{kind}'
W, H, touch = {'phone': (800, 450, True), 'tab': (1080, 810, True), 'pc': (1280, 720, False), 'poki': (836, 470, False), 'poki0': (640, 360, False), 'up': (450, 800, True)}[size]
class Hd(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=D, **k)
    def log_message(s, *a): pass
class Sv(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
sv = Sv(('127.0.0.1', 0), Hd); threading.Thread(target=sv.serve_forever, daemon=True).start(); base = f'http://127.0.0.1:{sv.server_address[1]}/index.html' if kind != 'offline' else f'file://{D}/index.html'
SDK = {'poki-sdk.js': "window.SAID=[];window.PokiSDK={init:async()=>{SAID.push('init')},gameLoadingFinished(){SAID.push('loaded')},gameplayStart(){SAID.push('play')},gameplayStop(){SAID.push('stop')},commercialBreak:async()=>{SAID.push('ad')}};",
       'crazygames-sdk-v3.js': "window.SAID=[];window.CrazyGames={SDK:{init:async()=>{SAID.push('init')},environment:'crazygames',game:{settings:{muteAudio:false},addSettingsChangeListener(f){window.SETCB=f},loadingStart(){SAID.push('loading')},loadingStop(){SAID.push('loaded')},gameplayStart(){SAID.push('play')},gameplayStop(){SAID.push('stop')},happytime(){SAID.push('happy')}},user:{systemInfo:{locale:'en-GB',device:{type:'desktop'}}},ad:{requestAd(k,c){SAID.push('ad');c.adError()}},data:(()=>{const M=JSON.parse(sessionStorage.getItem('cg')||'{}'),w=()=>sessionStorage.setItem('cg',JSON.stringify(M));return{getItem:k=>M[k]??null,setItem(k,v){M[k]=String(v);w()},removeItem(k){delete M[k];w()},clear(){for(const k in M)delete M[k];w()}}})()}};"}
L = Lab(W, H, touch, 1, lang='en-US', url=base); L.page(); g = L.g; g.unroute('**/three.min.js'); reqs = []; out = []
def route(r):
    u = r.request.url
    for k, s in SDK.items():
        if k in u: out.append('SDK ' + u); return r.fulfill(body=s, content_type='text/javascript')
    if u.startswith(('http://127.0.0.1', 'file://', 'blob:', 'data:')) and (kind != 'offline' or not u.startswith('http')): return r.continue_()
    out.append('外 ' + u); r.abort()
g.route('**/*', route); g.on('response', lambda r: reqs.append((time.time(), r.url, r))); g.on('requestfailed', lambda r: out.append('失敗 ' + r.url[-80:]))
def weigh(until):
    n = 0; L_ = []
    for t, u, r in reqs:
        if t > until or u.startswith(('blob:', 'data:')) or 'sdk' in u: continue
        p = D + '/' + u.split('/index.html')[0].split('/', 3)[-1] if u.endswith('index.html') else D + '/' + (u.split('/', 3)[3] if u.startswith('http') else u.split(D + '/')[-1]); p = D + '/index.html' if u.endswith('index.html') else p
        s = os.path.getsize(p) if os.path.isfile(p) else 0; n += s; L_.append((s, os.path.basename(p)))
    return n, L_
t0 = time.time(); g.goto(base, wait_until='domcontentloaded', timeout=120000); g.wait_for_function("document.body.classList.contains('ready')", timeout=180000); t1 = time.time(); a, La = weigh(t1); L.shot(f'pr_{kind}_{size}_0')
print(f'{kind} {size}: 初めの画面まで {t1 - t0:.1f}s、{a / 1048576:.2f}MB({len(La)}個)'); print('  ', ' '.join(f'{n}:{s // 1024}' for s, n in sorted(La, reverse=True)[:14]))
g.wait_for_timeout(3500); L.shot(f'pr_{kind}_{size}_1')
if touch: g.touchscreen.tap(W * .3, H * .5)
else: g.mouse.move(W / 2, H / 2); g.keyboard.down('ShiftLeft'); g.keyboard.down('Space')
n = 2; t2 = time.time()
while time.time() - t2 < LIM: g.wait_for_timeout(min(5000, LIM * 500)); L.shot(f'pr_{kind}_{size}_{n}'); n += 1
b, Lb = weigh(time.time()); print(f'   遊んだ後まで {b / 1048576:.2f}MB({len(Lb)}個)', '画面', n); print('   合図', g.evaluate('window.SAID || null')); print('   外と失敗', out[:8]); print('   errors', L.errs[:6]); L.close()
