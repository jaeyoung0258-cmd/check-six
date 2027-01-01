"""画面の動きを、実際の速さのまま1枚ずつ撮る。時計を手で回すので、遅いパソコンでも抜けない
  python3 film_cover.py ride 名前 前の機体 機体,機体,...      機体を次々に選ぶ
  python3 film_cover.py ride 名前 機体 how=flip              自分と相手の入れ替え。how=coat は塗装の画面、how=enter は表紙から入る所
  python3 film_cover.py cover 名前                           表紙の飛行を始めから止まるまで。at=1,2.4,99 を付けると、その時刻だけ(99 は止まった後)
  sec=秒(ride は機体1つ分)  fps=15  dpr=1  size=844x390  gfx=2  hour=late  map=0  foe=mig21  lang=ko-KR  pc  calm  mp4
絵は film_名前/0000.jpg から順に。並べた1枚が film_名前.jpg、mp4 を付けると film_名前.mp4(ffmpeg が要る)。gfx=2 では1枚に3秒ほどかかる"""
from hands import *
A = [a for a in sys.argv[1:] if '=' not in a and a not in ('pc', 'calm', 'mp4')]; O = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); PC = 'pc' in sys.argv
if len(A) < 2 or A[0] not in ('ride', 'cover') or A[0] == 'ride' and len(A) < (4 if O.get('how', 'tap') == 'tap' else 3): sys.exit(__doc__)
kind, name = A[:2]; fps = int(O.get('fps', 15)); w, h = map(int, O.get('size', '844x390').split('x')); D = f'{OUT}film_{name}'; shutil.rmtree(D, ignore_errors=True); os.makedirs(D); L = []; N = []; errs = []
prefs = {'gfx': O.get('gfx', '2'), **({'me': A[2], 'foe': O.get('foe', 'mig21'), 'hour': O.get('hour', 'late'), 'map': int(O.get('map', 0))} if kind == 'ride' else {})}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=float(O.get('dpr', 1)), has_touch=not PC, is_mobile=not PC, locale=O.get('lang', 'ko-KR'), timezone_id='Asia/Seoul', reduced_motion='reduce' if 'calm' in sys.argv else 'no-preference'); c.add_init_script(f"localStorage.setItem('dogfight-prefs', JSON.stringify({json.dumps(prefs)}))"); g = c.new_page(); watch(g, errs)
    def snap(t): g.wait_for_timeout(12); f = f'{D}/{len(L):04d}.jpg'; g.screenshot(path=f, type='jpeg', quality=93); L.append(f); N.append(f'{t:.2f}')
    def roll(sec):
        for _ in range(round(sec * fps)): g.evaluate(f"__one({1 / fps / 2})"); g.evaluate(f"__one({1 / fps / 2})"); snap(len(L) / fps)
        note(len(L), '장', errs[:3])
    g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000)
    if kind == 'cover':
        g.wait_for_function("FRONT.S.t > 0 && !!craft.star", timeout=240000); g.evaluate(CLOCK); [g.evaluate("__one(.001)") for _ in range(6)]; g.evaluate("(FRONT.S.t = -9, FRONT.S.n = 0, FRONT.S.slow = 0, 0)"); at = [float(x) for x in O['at'].split(',')] if 'at' in O else None
        for _ in range(round(float(O.get('sec', 11.5)) * fps)):
            t = g.evaluate(f"(__one({1 / fps}), FRONT.S.t)")
            if at is None or any(t - 1 / fps < x <= t for x in at): snap(t)
        if at and max(at) > t: snap(t)
        note(len(L), '장', errs[:3])
    else:
        how = O.get('how', 'tap'); ids = A[3].split(',') if len(A) > 3 else []; sec = float(O.get('sec', 1.6)); tap = lambda k: g.evaluate(f"($('hgBay').querySelector('button[data-id=\"{k}\"]').click(), 0)"); g.evaluate("(FRONT.S.hold = 99, $('cvSolo').click(), 0)")
        if how == 'enter': g.wait_for_function("!!craft.me && !!craft.foe", timeout=120000); g.wait_for_timeout(1500); g.evaluate(CLOCK); g.evaluate("(__one(1 / 60), $('cvFree').click(), 0)"); roll(sec)
        else:
            g.evaluate("($('cvFree').click(), 0)"); g.wait_for_function("page === 'free' && PICK.S.step === 'ride' && craft.me && PICK.T.ride > 1.6", timeout=120000); [g.evaluate(f"needKit('{k}').then(() => 1, () => 0)") for k in ids]; g.wait_for_timeout(1500); g.evaluate(CLOCK); roll(.3)
            if how == 'tap': [(tap(k), roll(sec)) for k in ids]
            else: g.evaluate("(swipe(() => PAINTS.open()), 0)" if how == 'coat' else "($('hgWho').querySelector('li.foe').click(), 0)"); roll(sec)
    b.close()
k = math.ceil(len(L) / 30); print(sheet(L[::k], f'{OUT}film_{name}.jpg', 5 if w > h else 8, 470 if w > h else 250, N[::k]))
if 'mp4' in sys.argv: subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-start_number', '0', '-i', f'{D}/%04d.jpg', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2,tpad=stop_mode=clone:stop_duration=1', '-c:v', 'libx264', '-crf', '17', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{OUT}film_{name}.mp4'], check=True); print(f'{OUT}film_{name}.mp4')
done(errs)
