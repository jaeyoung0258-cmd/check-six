"""WebKit(사파리와 같은 엔진)로, 묶은 확인판의 모든 임무와 장면을 차례로 켜 본다. 먼저 python3 tools/preview.py
  python3 wkall.py [임무,줄;…] [넘길 초] [폭 높이]      SITE=1 이면 저장소를 공개 주소처럼 열어(?1950) 본다"""
import sys, os, time, threading, http.server, functools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wk import WK
OUT = os.environ.get('CS_OUT', '/home/claude/work/out/'); SITE = bool(os.environ.get('SITE')); ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..' if SITE else '../../../dist/1950'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
S = http.server.ThreadingHTTPServer(('127.0.0.1', 8143), functools.partial(Q, directory=ROOT)); threading.Thread(target=S.serve_forever, daemon=True).start()
want = [tuple(map(int, q.split(','))) for q in sys.argv[1].split(';')] if len(sys.argv) > 1 and sys.argv[1] not in ('', '-') else None; T = float(sys.argv[2]) if len(sys.argv) > 2 else 3; w, h = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (874, 482)
K = WK(w=w, h=h); K.go('http://127.0.0.1:8143/index.html' + ('?1950' if SITE else '')); t = time.time()
while time.time() - t < 240:
    time.sleep(2); r = K.ev("return typeof TOUR !== 'undefined' && !!document.body && document.body.className.includes('ready') && renderer.domElement.width > 320")
    if r is True: break
print('준비', round(time.time() - t, 1), K.ev("return [level, few, W, H, devicePixelRatio, renderer.domElement.width, renderer.domElement.height]"), flush=True)
K.ev("window.ERR=[]; addEventListener('error',e=>ERR.push(String(e.message)+' '+e.filename+':'+e.lineno)); addEventListener('unhandledrejection',e=>ERR.push('p '+(e.reason&&e.reason.stack||e.reason))); const ce=console.error; console.error=(...a)=>{ERR.push('c '+a.map(x=>x&&x.stack||x).join(' ').slice(0,400)); ce(...a)}; return 1")
K.ev("window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = f => f === tick ? 0 : __raf.call(window, f); window.__now = performance.now() + 1000; window.step_ = (n = 1, fps = 60) => { for (let i = 0; i < n; i++) { __now += 1000 / fps; tick(__now); } }; window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); return 1")
def run(js, cap=400):      # 오래 걸리는 일은 맡겨 두고, 끝났는지 물어본다
    t = time.time(); K.ev("window.DONE = 0; setTimeout(() => { try { " + js + " } catch (e) { ERR.push('run ' + e.name + ' ' + e.message + ' ' + e.sourceURL + ':' + e.line + ' ' + e.stack); } window.DONE = 1; }, 0); return 1")
    while time.time() - t < cap:
        time.sleep(.1)
        try:
            if K.ev("return window.DONE") == 1: break
        except Exception: pass
    return time.time() - t
M = K.ev("return Object.keys(TOUR.M).map(n => TOUR.M[n].line.length)"); print('임무', M, flush=True); n0 = 0
for n, L in enumerate(M, 1):
    for i in range(L):
        if want and (n, i) not in want: continue
        K.ev(f"TOUR.start({n}, {i}); return 1"); t = time.time()
        while time.time() - t < 120:
            K.ev("step_(2, 30); return 1"); time.sleep(.15)
            if K.ev("return !SCENE.S.dark") is True: break
        id_ = K.ev("return CODA.S.on ? CODA.id : 'M' + (WAR.S.n || 0)"); a = sum(run("step_(15, 30);") for _ in range(int(T * 2))); b = run("draw_(true); step_(1, 30);") + run("step_(1, 30);"); time.sleep(.4); K.shot(OUT + f'wa_{n}_{i}.png'); K.ev("draw_(false); return 1")
        e = K.ev("return ERR.slice(0, 4)"); print(n, i, id_, '돌리기', round(a, 1), '그리기', round(b, 1), K.ev("return [renderer.domElement.width, renderer.domElement.height, SCENE.S.black, WAR.S.black, CODA.S.t]"), e if e else '', flush=True)
        if e: K.ev("ERR.length = 0; return 1")
        K.ev("SCENE.open(); step_(3, 30); return 1")
K.close(); S.shutdown()
