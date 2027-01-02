"""試験がみんなで使う道具。ゲームを開く、触る、時計を手で回す、絵を並べる
  from hands import *
  U = here()          リポジトリをそのまま配る小さなサーバー。試験が終われば一緒に消える。BASE=https://... を付けると、そちらを見る
  A = Phone(b)        横に持った携帯。A.tap('#cvFree')  A.until("page === 'free'")  A.shot('名前')
絵は OUT(CS_OUT、無ければ work/out)に置く。クロムの場所は CS_CHROME、npm の置き場は CS_LIB で変えられる"""
import glob, http.server, json, math, os, random, re, shutil, socket, socketserver, subprocess, sys, threading, time
from playwright.sync_api import Browser, sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.path.join(os.environ.get('CS_OUT') or os.path.join(ROOT, 'work', 'out'), ''); os.makedirs(OUT, exist_ok=True)
LIB = os.environ.get('CS_LIB') or next((d for d in (os.path.join(ROOT, 'node_modules'), '/home/claude/type/node_modules') if os.path.isdir(d)), 'node_modules'); PUB = 'https://jaeyoung0258-cmd.github.io/check-six/'
VS, DUO = 'MEET.own.duo = 0; MEET.open(); 0', 'MEET.own.duo = 1; MEET.open(); 0'      # 一覧を通らずに、1대1か동반 출격の대기실へ。先に P2P.code を入れておけば、その部屋になる
T0 = time.time(); note = lambda *a: print(f'{time.time() - T0:6.1f}', *a, flush=True)
CH = os.environ.get('CS_CHROME') or next(iter(glob.glob('/usr/bin/google-chrome') + glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome') + glob.glob(os.path.expanduser('~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome'))), None)
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-features=WebRtcHideLocalIpsWithMdns']
def here(root=ROOT):
    if os.environ.get('BASE'): return os.environ['BASE']
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a, **k): super().__init__(*a, directory=root, **k)
        def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
        def log_message(s, *a): pass
    H.extensions_map['.webmanifest'] = 'application/manifest+json'
    class T(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
    t = T(('127.0.0.1', 0), H); threading.Thread(target=t.serve_forever, daemon=True).start(); return f'http://127.0.0.1:{t.server_address[1]}/'
# ふたり用の仲介は手元に立てる。外の仲介につながらない所でも試せる
GOOD = {'host': '127.0.0.1', 'port': 9010, 'path': '/', 'secure': False, 'lines': [['ws://127.0.0.1:9011', 100]]}
HOLD = []
def relay():      # 先に呼んだ試験が立て、並んで回る試験はいっしょに使う。つないでいる試験(HOLD)がいなくなれば、自分で終わる(relay.mjs の auto)
    def up():
        with socket.socket() as s: s.settimeout(.5); return s.connect_ex(('127.0.0.1', 9011)) == 0
    q = None
    for _ in range(60):
        if up():
            try: HOLD.append(socket.create_connection(('127.0.0.1', 9012), 2)); return
            except OSError:
                if up(): return      # 手で立てた物
        elif not q: q = subprocess.Popen(['node', os.path.join(ROOT, 'tools/test/relay.mjs'), 'auto'], env={**os.environ, 'CS_LIB': os.path.abspath(LIB)}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        time.sleep(.25)
    sys.exit('手元の仲介サーバーが立たない。npm i peer ws aedes と CS_LIB を見る')
# 試験の頁は、ふだん「前にも来た人」として開く。初めて来た人に出る物(名前の板、初めての飛行)を見る試験だけ、new_context(first=True)
SEEN = "localStorage.getItem('dogfight-first') ?? localStorage.setItem('dogfight-first', '{\"name\":1,\"fly\":\"skip\"}');"
def _seen(f):
    def g(s, *a, first=False, **k): c = f(s, *a, **k); first or c.add_init_script('try {' + SEEN + '} catch {}'); return c
    return g
Browser.new_context = _seen(Browser.new_context)
READY = "document.body.classList.contains('ready') && (TALE || craft.me && craft.foe)"
DARK = "(() => { const r = renderer.render.bind(renderer); window.__see = 0; renderer.render = (...a) => window.__see ? r(...a) : undefined; })(); 0"      # 絵を描かずに進める。撮る時だけ __see = 1
DIM = "(() => { let T; Object.defineProperty(window, 'THREE', { configurable: true, get: () => T, set: v => { T = v; let W; Object.defineProperty(v, 'WebGLRenderer', { configurable: true, enumerable: true, get: () => W, set: K => { W = function (...a) { const r = new K(...a), f = r.render.bind(r); window.__see = 0; r.render = (...q) => window.__see ? f(...q) : undefined; return r; }; } }); } }); })();"      # DARK と同じ事を、読み込みの初めから。開くのが3倍ほど速い。Phone(..., extra=DIM, dark=False) で渡す
WIN = "(() => { const w = fight; if (w.over) return; for (const o of w.them) if (o.alive) { o.hp = 0; o.alive = false; o.why = 'blast'; o.hitBy = { by: w.me, how: 'gun', t: w.t }; } })(); 0"
LOSE = "(() => { const w = fight; if (w.over) return; const by = w.them.find(o => o.alive) || w.foe; for (const o of w.us) if (o.alive) { o.hp = 0; o.alive = false; o.why = 'blast'; o.hitBy = { by, how: 'gun', t: w.t }; } })(); 0"
VET = {'dogfight-run': {'best': 18430, 'no': 11, 'era': 3, 'kills': 47, 'runs': 9, 'juke': 1, 'dive': 1, 'learn': {k: 1 for k in ['aim', 'fire', 'chase', 'thr', 'climb', 'boom', 'look', 'shake', 'swap', 'order', 'msl', 'turn', 'burst', 'dry']}, 'moves': 9}}      # 何度も遊んだ人の記録。初めての人への案内が出ない
def keep(o): return f"for (const [k, v] of Object.entries({json.dumps(o)})) localStorage.getItem(k) ?? localStorage.setItem(k, JSON.stringify(v));"
def watch(g, errs, loads=True):      # ページの中で起きた間違いを集める。loads=False なら、ファイルを受け取れなかった知らせは数えない
    g.on('pageerror', lambda e: errs.append(str(e)[:400])); g.on('console', lambda m: errs.append('console ' + m.text[:300]) if m.type == 'error' and 'favicon.ico' not in (m.location or {}).get('url', '') and (loads or 'ERR_' not in m.text and 'Failed to load' not in m.text) else None); return errs
class Phone:
    def __init__(s, b, name='A', size=(844, 390), url=None, extra='', dark=True, **kw):
        s.name = name; s.bad = []; s.errs = []; s.c = b.new_context(**{'viewport': {'width': size[0], 'height': size[1]}, 'device_scale_factor': 1, 'has_touch': True, 'is_mobile': True, 'locale': 'ko-KR', 'timezone_id': 'Asia/Seoul', **kw}); s.c.add_init_script(f'window.__p2p = {json.dumps(GOOD)};' + extra); s.g = s.c.new_page(); watch(s.g, s.errs)
        s.g.goto(url or here(), wait_until='domcontentloaded'); s.g.wait_for_function(READY, timeout=240000); dark and s.js(DARK)
    def js(s, x): return s.g.evaluate(x)
    def until(s, x, sec=40): s.g.wait_for_function(x, timeout=sec * 1000)
    def wait(s, ms): s.g.wait_for_timeout(ms)
    def tap(s, sel):      # 本物の指のように、その場所に触る。ほかの物に隠れていたら bad に残す
        q = s.g.evaluate("s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); return [x, y, r.width > 0 && !!h && (h === e || e.contains(h) || h.contains(e)), h?.id || h?.className || '']; }", sel)
        if not q[2]: note('가려짐', sel, q); s.bad.append('가려짐 ' + sel)
        s.g.touchscreen.tap(q[0], q[1])
    def shot(s, n, ms=900): s.js('window.__see = 1; dirty = true; 0'); s.wait(ms); s.g.screenshot(path=f'{OUT}{n}.jpg', type='jpeg', quality=85); s.js('window.__see = 0; 0')
def resize(g, z, ms=250):      # 開いたまま大きさを替える。z は '844x390'、後ろの n は iPhone の欠けた角。ゲームの側が新しい大きさに追い付くのを待つ
    w, h = map(int, z.rstrip('n').split('x')); g.set_viewport_size({'width': w, 'height': h}); g.evaluate("s => { const e = document.documentElement; e.style.cssText = e.style.cssText.replace(/--s[lrb]:[^;]*;?/g, '') + s; dispatchEvent(new Event('resize')); }", ';--sl:47px;--sr:47px;--sb:21px' if z.endswith('n') else ''); g.wait_for_function(f"Math.round(Math.max(W, H)) === {max(w, h)} && Math.round(Math.min(W, H)) === {min(w, h)}", timeout=20000); g.wait_for_timeout(ms)
# 時計を手で回す。遅いパソコンでも実際の速さのまま1枚ずつ撮れる。__one(秒) で1歩。setTimeout もこの時計で鳴る
CLOCK = """(() => { const b0 = beat, ct0 = window.clearTimeout; let now = lastT, Q = [], R = [], id = 1e6; window.requestAnimationFrame = f => { if (f !== b0) R.push(f); return 1; }; window.setTimeout = (f, ms = 0, ...a) => { Q.push([now + ms, f, a, ++id]); return id; }; window.clearTimeout = i => { if (i > 1e6) Q = Q.filter(q => q[3] !== i); else ct0(i); };
  window.__one = dt => { now += dt * 1000; const go = Q.filter(q => q[0] <= now); Q = Q.filter(q => q[0] > now); for (const q of go) try { q[1](...q[2]); } catch (e) { console.error(e); } const r = R; R = []; for (const f of r) try { f(now); } catch (e) { console.error(e); } dirty = true; b0(now); }; })(); 0"""
def sheet(files, out, cols=4, width=560, names=None):      # 何枚かを1枚に並べる
    from PIL import Image, ImageDraw
    L = [Image.open(f).convert('RGB') for f in files]; L = [q.resize((width, round(q.height * width / q.width)), Image.LANCZOS) for q in L]; h = max(q.height for q in L); M = Image.new('RGB', (width * cols, h * math.ceil(len(L) / cols)), '#444')
    for i, q in enumerate(L):
        if names: ImageDraw.Draw(q).text((5, 4), str(names[i]), fill=(255, 255, 0))
        M.paste(q, (i % cols * width, i // cols * h))
    M.save(out, quality=88); return out
def done(bad, *more):      # 最後の1行。間違いがあれば終わりの番号を1にする(all.py が見る)
    note('문제', len(bad), bad[:12], *more); sys.exit(1 if bad else 0)
