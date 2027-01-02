"""指やキーで実際に触って確かめるための道具。サーバーもブラウザーも自分で立てるので、そのまま走らせてよく、いくつか並べて走らせてもよい
  from pad import *
  with Pad() as p: p.start('f16c:mig29', start='behind'); p.tap('msl'); print(p.ev('fight.me.msl.n'))

  Pad(w, h, touch=True, draw=False, inset=(左, 右, 下[, 上]), lang='ko-KR', dpr=1, engine='chrome' か 'webkit', q='?portal')
    draw=False なら絵を描かないので速い。指は down / move / up で何本でも動かす。触れた点のまま当たりを見る(iPhone と同じ)
  環境変数  SITE 調べるフォルダー(直す前の版と比べる時)  URL ネットに上がった版をそのまま開く  CS_OUT 画像の置き場所(既定は work/out/)"""
import io, json, math, os, random, re, socket, subprocess, sys, time
from playwright.sync_api import sync_playwright
import seen      # 처음 온 사람에게 뜨는 창을 막는다
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../..')); SITE = os.path.abspath(os.environ.get('SITE') or ROOT); URL = os.environ.get('URL', '')
OUT = os.path.join(os.path.abspath(os.environ.get('CS_OUT') or os.path.join(ROOT, 'work/out')), ''); LIB = os.environ.get('CS_LIB', '/home/claude/type/node_modules'); CHROME = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-touch-adjustment']
LEARNT = dict.fromkeys(['aim', 'fire', 'burst', 'chase', 'thr', 'climb', 'boom', 'look', 'shake', 'swap', 'order', 'msl', 'flare', 'flick'], 1)      # もう覚えたことにして、案内を出さない
START = """async o => { await crew(); await Promise.all([needKit(o.me), needKit(o.foe)]); prefs.me = o.me; prefs.foe = o.foe; RUNLOG.learn = o.learn;
  const w = newFight({ ...o, assist: true }); w.alt = o.alt; w.map = 0; begin(w); view.open = 0; }"""
ALIVE = "window.__alive ||= setInterval(() => { if (fight && mode === 'fight') for (const q of fight.all) { q.hp = 100; q.fire = 0; for (const k in q.fit) q.fit[k] = 1; } }, 90); 0"
# 敵を前に置く。off 機首からの角度(度)  r 距離  V 敵の速さ  head 敵の向き(度)。ミサイルは2発、まだ何も捉えていない
AHEAD = """o => { const f = [0, 0, -1], a = fight.me, b = fight.foe, h = o.off * DEG, y = o.head * DEG; Object.assign(a, { pos: [0, 3500, 0], f, nose: f, u: UP, cu: UP, V: 235, n: 1, trace: [], thr: 1 });
  Object.assign(b, { pos: [Math.sin(h) * o.r, 3500, -Math.cos(h) * o.r], V: o.V, n: 1, trace: [] }); b.f = b.nose = [Math.sin(y), 0, -Math.cos(y)]; b.u = b.cu = UP; fight.hot = true; fight.t = Math.max(fight.t, 20);
  if (a.msl) Object.assign(a.msl, { lock: 0, on: false, rest: 0, n: 2 }); fight.missiles.length = 0; note = null; }"""
# 敵を後ろ 1750m に置いて、こちらへ向ける。すぐにロックオンされる
BEHIND = """() => { const f = [0, 0, -1], a = fight.me, b = fight.foe; Object.assign(a, { pos: [0, 3500, 0], f, nose: f, u: UP, cu: UP, V: 240, trace: [] }); Object.assign(b, { pos: [260, 3560, 1750], V: 270, trace: [] });
  b.f = b.nose = norm(sub(add(a.pos, mul(a.f, 200)), b.pos)); b.u = b.cu = flat(UP, b.f); fight.hot = true; }"""
BAD = []
def ok(c, what, x=''): print('맞음' if c else '틀림', what, x, flush=True); c or BAD.append(what)
def result(errs=()): print('오류', list(errs)[:5]); bad = BAD + list(errs); print('RESULT', 'FAIL' if bad else 'OK', bad[:6], flush=True); return bool(bad)
def pairs(s): return [q.split(':') for q in s.split(',')]      # f5e:mig21,f16c:mig29
def size(s): return [int(v) for v in s.split('x')]             # 874x402
def args(**d):
    """名前=値 は既定値の型に合わせて dict に、残りは順に list に分ける"""
    pos = []
    for a in sys.argv[1:]:
        k, eq, v = a.partition('=')
        if not eq: pos.append(a)
        elif k in d: d[k] = type(d[k])(v)
        else: sys.exit(f'모르는 설정 {k}. 쓸 수 있는 것: ' + ' '.join(d))
    return pos, d
def free():
    with socket.socket() as q: q.bind(('127.0.0.1', 0)); return q.getsockname()[1]
def serve():
    port = free(); web = subprocess.Popen([sys.executable, os.path.join(HERE, 'serve.py'), str(port), SITE], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(80):
        with socket.socket() as q:
            if q.connect_ex(('127.0.0.1', port)) == 0: return web, f'http://127.0.0.1:{port}/index.html'
        time.sleep(.1)
    web.kill(); sys.exit('서버가 뜨지 않음')
def listen(g, errs):
    g.on('pageerror', lambda e: errs.append(str(e)[:300])); g.on('console', lambda m: errs.append('console ' + m.text[:300]) if m.type == 'error' and 'ERR_' not in m.text and 'favicon' not in m.text else None)
class Pad:
    def __init__(s, w=874, h=402, touch=True, draw=False, inset=None, lang='ko-KR', dpr=1, engine='chrome', q='', store=None):
        os.makedirs(OUT, exist_ok=True); s.w, s.h, s.touch, s.errs, s.F, s.T = w, h, touch, [], {}, None; s.web, s.url = (None, URL) if URL else serve(); s.pw = sync_playwright().start()
        s.b = s.pw.webkit.launch(headless=True) if engine == 'webkit' else s.pw.chromium.launch(executable_path=CHROME, headless=True, args=ARGS)
        s.c = s.b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, has_touch=touch, is_mobile=touch, locale=lang, service_workers='block'); s.g = s.c.new_page(); listen(s.g, s.errs)
        if store: s.g.add_init_script('for (const [k, v] of Object.entries(' + json.dumps(store) + ')) localStorage.setItem(k, JSON.stringify(v));')
        try: s.g.goto(s.url + q, wait_until='domcontentloaded', timeout=120000); s.until("document.body.classList.contains('ready')", 300000)
        except BaseException: s.end(); raise
        if engine == 'chrome':
            s.T = s.c.new_cdp_session(s.g); L, R, B, U = (*(inset or ((62, 62, 21) if touch and 800 < w < 1000 else (0, 0, 0))), 0)[:4]; s.T.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'left': L, 'right': R, 'bottom': B, 'top': U}}); s.ev("dispatchEvent(new Event('resize')); 0")
        if not draw: s.ev('renderer.render = () => {}; 0')
    def __enter__(s): return s
    def __exit__(s, *e): s.end()
    def end(s):
        try: s.b.close(); s.pw.stop()
        finally: s.web and s.web.kill()
    def ev(s, js, *a): return s.g.evaluate(js, *a)
    def wait(s, ms): s.g.wait_for_timeout(ms)
    def until(s, js, t=60000): s.g.wait_for_function(js, timeout=t)
    def shot(s, name, q=84): f = f'{OUT}{name}.jpg'; os.makedirs(os.path.dirname(f), exist_ok=True); s.g.screenshot(path=f, type='jpeg', quality=q); return f
    def start(s, pair='f16c:mig29', start='front', us=1, them=1, arms=True, alt=3000, skill='rookie', seed=7, at=(0, 1500), teach=(), keep=True, **k):
        """自由対戦を始める。keep なら誰も落ちない。teach に入れた案内だけは、まだ覚えていないことにする"""
        me, foe = pair.split(':'); s.ev(START, dict(me=me, foe=foe, start=start, us=us, them=them, arms=arms, alt=alt, skill=skill, seed=seed, at=list(at), learn={q: 1 for q in LEARNT if q not in teach}, **k)); s.until("mode === 'fight'", 120000); keep and s.ev(ALIVE)
    def ahead(s, off, r, V=225, head=0): s.ev(AHEAD, dict(off=off, r=r, V=V, head=head))
    def behind(s): s.ev(BEHIND)
    def at(s, k): return s.ev(f"(() => {{ const r = $('{k}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; }})()")
    def send(s, kind, pts): s.T.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i, 'radiusX': 1, 'radiusY': 1, 'force': .5} for i, (x, y) in pts.items()]})
    def down(s, i, x, y): s.F[i] = (x, y); s.send('touchStart', s.F)
    def move(s, i, x, y): s.F[i] = (x, y); s.send('touchMove', s.F)
    def up(s, i): q = s.F.pop(i); s.send('touchEnd', {i: q})
    def tap(s, *to, ms=60, i=9):
        x, y = s.at(to[0])[:2] if isinstance(to[0], str) else to; s.down(i, x, y); s.wait(ms); s.up(i)
    def near(s, x, y): return s.ev(f"document.elementFromPoint({x}, {y})?.closest('#pad>button,#thr,#stick')?.id")      # その点を押すと、どれに当たるか
    def around(s, k, out): x, y, w, _ = s.at(k); R = w / 2 + out; return [s.near(x + R * math.cos(math.radians(a)), y + R * math.sin(math.radians(a))) for a in range(0, 360, 15)]      # 円の縁から out px の24か所
def sheet(imgs, path, cols=4, wide=1680):
    """撮った画像(バイト列)を並べて1枚にする"""
    from PIL import Image
    I = [Image.open(io.BytesIO(b)) for b in imgs]; w, h = I[0].size; k = min(1, wide / (w * cols)); w, h = int(w * k), int(h * k); o = Image.new('RGB', (w * min(cols, len(I)), h * -(-len(I) // cols)))
    for j, im in enumerate(I): o.paste(im.resize((w, h), Image.LANCZOS), (j % cols * w, j // cols * h))
    os.makedirs(os.path.dirname(path), exist_ok=True); o.save(path, quality=86); return path
