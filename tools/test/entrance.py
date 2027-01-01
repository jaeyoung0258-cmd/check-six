"""기종 고르기で、選んだ機体が現れる場面(arrive.js)を、時刻ごとに止めて1枚に並べる
  python3 entrance.py 機体,機体,... [n=12] [cols=3] [width=620] [at=.2,.5,.8] [out=名前]      all で23機すべて
  size=844x390  dpr=1  gfx=1  hour=late  map=0  foe=mig21  lang=ko-KR  bare(文字と釦を隠す)
絵は entrance_機体.jpg。1コマ2秒ほど(gfx=0 dpr=.5 なら0.4秒)。数字だけの確かめは node arrive.js、動画は film_cover.py ride"""
from hands import *
A = [a for a in sys.argv[1:] if '=' not in a and a != 'bare']; O = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); w, h = map(int, O.get('size', '844x390').split('x')); errs = []
if not A: sys.exit(__doc__)
prefs = {'gfx': O.get('gfx', '1'), 'me': 'f16c', 'foe': O.get('foe', 'mig21'), 'hour': O.get('hour', 'late'), 'map': int(O.get('map', 0))}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=float(O.get('dpr', 1)), has_touch=True, is_mobile=True, locale=O.get('lang', 'ko-KR'), timezone_id='Asia/Seoul')
    c.add_init_script(f"localStorage.setItem('dogfight-prefs', JSON.stringify({json.dumps(prefs)}))"); g = c.new_page(); watch(g, errs); g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000)
    g.evaluate("(FRONT.S.hold = 99, $('cvSolo').click(), $('cvFree').click(), 0)"); g.wait_for_function("page === 'free' && PICK.S.step === 'ride' && craft.me && PICK.T.ride > .3", timeout=120000); g.evaluate(CLOCK); note('열림')
    for k in (g.evaluate("Object.keys(ARRIVE.TAKES)") if A[0] == 'all' else A[0].split(',')):
        g.evaluate("""async k => { await needKit(k); $('hgBay').querySelector(`button[data-id="${k}"]`)?.click(); for (let i = 0; i < 400 && !(craft.me?.id === k && PICK.S.ride === k); i++) { __one(.02); await new Promise(r => r()); } }""", k)
        if g.evaluate("PICK.S.ride") != k: errs.append(f'{k} 을 고르지 못함 ({g.evaluate("PICK.S.ride")})'); continue
        T = g.evaluate(f"ARRIVE.sec('{k}')"); n = int(O.get('n', 12)); at = [float(x) for x in O['at'].split(',')] if 'at' in O else [T * i / (n - 1) for i in range(n)]; D = f'{OUT}entrance_{k}'; shutil.rmtree(D, ignore_errors=True); os.makedirs(D); L = []
        g.evaluate(f"($('hang').style.opacity = {0 if 'bare' in sys.argv else 1}, 0)")
        for i, t in enumerate(at): g.evaluate(f"(PICK.T.ride = {t}, PICK.T.name = Math.max(.1, {t} + .3), __one(.0001), 0)"); g.wait_for_timeout(12); L.append(f'{D}/{i:02d}.jpg'); g.screenshot(path=L[-1], type='jpeg', quality=90)
        note(sheet(L, f'{D}.jpg', int(O.get('cols', 3)), int(O.get('width', 620)), [f'{k} {t:.2f}' for t in at]))
    b.close()
done(errs)
