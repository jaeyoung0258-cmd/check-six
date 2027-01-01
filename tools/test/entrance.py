"""기종 고르기で、選んだ機体が現れる場面(arrive.js)を撮る
  python3 entrance.py 機体,機体,...                 時刻ごとに止めて1枚に並べる。entrance_機体.jpg      all で23機すべて
       [n=12] [cols=3] [width=620] [at=.2,.5,.8]
  python3 entrance.py 機体,機体,... mp4 [fps=24]    音の入った動画。entrance_機体.mp4。音は、絵を描かずに実際の速さで流して録り、現れ始めた時に合わせて重ねる(sound で先に録ってあれば、それを使う)
  python3 entrance.py 機体,機体,... sound           音だけ録り(entrance_機体.wav)、すぐ横を抜ける時(hit)に音が大きくなるかを見る
  python3 entrance.py 機体,機体,... join name=名前  撮ってある動画を順につなぐ
  size=844x390  dpr=1  gfx=1  hour=late  map=0  foe=mig21  lang=ko-KR  bare(文字と釦を隠す)
gfx=1 で1コマ2秒ほど(gfx=0 dpr=.5 なら0.4秒)。数字だけの確かめは node arrive.js"""
from hands import *
import base64
W_ = ('bare', 'mp4', 'sound', 'join'); A = [a for a in sys.argv[1:] if '=' not in a and a not in W_]; O = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); w, h = map(int, O.get('size', '844x390').split('x')); errs = []; TAIL = .9      # TAIL: 落ち着いた後も少し写す(秒)
if not A: sys.exit(__doc__)
prefs = {'gfx': O.get('gfx', '1'), 'me': 'f5e' if A[0].startswith('f16c') else 'f16c', 'foe': O.get('foe', 'mig21'), 'hour': O.get('hour', 'late'), 'map': int(O.get('map', 0))}; ff = lambda *a: subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *a], check=True); ids = A[0].split(',')
if 'join' in sys.argv:
    f = f'{OUT}join.txt'; open(f, 'w').writelines(f"file '{OUT}entrance_{k}.mp4'\n" for k in ids); ff('-f', 'concat', '-safe', '0', '-i', f, '-c', 'copy', '-movflags', '+faststart', f'{OUT}{O.get("name", "entrance")}.mp4'); os.remove(f); print(f'{OUT}{O.get("name", "entrance")}.mp4'); sys.exit()
PICK_ = """async k => { await needKit(k); $('hgBay').querySelector(`button[data-id="${k}"]`)?.click(); for (let i = 0; i < 400 && !(craft.me?.id === k && PICK.S.ride === k && PICK.T.ride < 1); i++) { __one(1 / 60); await new Promise(r => r()); } return PICK.T.ride; }"""
TAP = "(() => { const c0 = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...a) { if (to === this.context.destination) c0.call(this, this.context.__tap ||= this.context.createMediaStreamDestination()); return c0.call(this, to, ...a); }; })()"
def opened(b, gfx, tap=False):
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=float(O.get('dpr', 1)), has_touch=True, is_mobile=True, locale=O.get('lang', 'ko-KR'), timezone_id='Asia/Seoul'); c.add_init_script(f"localStorage.setItem('dogfight-prefs', JSON.stringify({json.dumps({**prefs, 'gfx': gfx})}))"); tap and c.add_init_script(TAP)
    g = c.new_page(); watch(g, errs); g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); g.evaluate("(FRONT.S.hold = 99, 0)"); g.touchscreen.tap(8, h / 2)
    g.wait_for_function("page === 'free' || (!swiping && ($('cvSolo').click(), $('cvFree').click(), false))", timeout=60000, polling=400); g.wait_for_function("page === 'free' && PICK.S.step === 'ride' && craft.me && PICK.T.ride > .3", timeout=120000); return g
def sounds(b):      # 機体ごとの音。[波形(48kHz, 左右), 現れ始めの位置]
    import numpy as np, wave
    g = opened(b, '0', True); g.evaluate(DARK); g.evaluate("async L => { wake(); for (const k of L) { await needKit(k); sndPull(sndFiles(k), true); } }", ids); g.wait_for_function("L => L.every(k => sndFiles(k).every(f => sndRaw[f]?.buf))", arg=ids, timeout=120000); g.evaluate("L => { for (const k of L) for (const f of sndFiles(k)) for (const q in SNDTAB[f]) sndClip(f, q); for (const f of ['fx', 'fx2']) { sndPull([f], true); } }", ids); g.wait_for_timeout(3000); g.evaluate("(() => { for (const f of ['fx', 'fx2']) for (const q in SNDTAB[f]) sndClip(f, q); })()"); g.wait_for_timeout(2000)
    R = g.evaluate("""async ([L, tail]) => { const go = MediaRecorder.isTypeSupported('audio/webm;codecs=pcm') ? 'audio/webm;codecs=pcm' : 'audio/webm;codecs=opus', m = new MediaRecorder(ac.__tap.stream, { mimeType: go, audioBitsPerSecond: 256000 }), P = [], nap_ = ms => new Promise(r => setTimeout(r, ms)), at = {}; m.ondataavailable = e => P.push(e.data); let t0 = 0; await new Promise(r => { m.onstart = () => { t0 = performance.now(); r(); }; m.start(500); }); await nap_(500);
      for (const k of L) { $('hgBay').querySelector(`button[data-id="${k}"]`).click(); while (!(craft.me?.id === k && PICK.S.ride === k && PICK.T.ride < 1)) await new Promise(requestAnimationFrame); at[k] = (performance.now() - t0) / 1000 - PICK.T.ride; while (PICK.T.ride < ARRIVE.sec(k) + tail + .25) await new Promise(requestAnimationFrame); at[k + '_'] = (performance.now() - t0) / 1000 - PICK.T.ride; }
      await new Promise(r => { m.onstop = r; m.stop(); }); const B = new Uint8Array(await new Blob(P).arrayBuffer()); let s = ''; for (let i = 0; i < B.length; i += 32768) s += String.fromCharCode(...B.subarray(i, i + 32768)); return { at, gun: Object.fromEntries(L.map(k => [k, ARRIVE.TAKES[k].cuts.some(c => c.guns)])), hit: Object.fromEntries(L.map(k => [k, ARRIVE.hitOf(k)])), sec: Object.fromEntries(L.map(k => [k, ARRIVE.sec(k)])), b: btoa(s) }; }""", [ids, TAIL])
    save = lambda path, x: (lambda q: (q.setnchannels(2), q.setsampwidth(2), q.setframerate(48000), q.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()), q.close()))(wave.open(path, 'wb')); f = f'{OUT}entrance_{os.getpid()}'; open(f + '.webm', 'wb').write(base64.b64decode(R['b'])); ff('-i', f + '.webm', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', f + '.wav'); q = wave.open(f + '.wav'); S = np.frombuffer(q.readframes(q.getnframes()), dtype='<i2').reshape(-1, 2).astype(np.float32) / 32768; q.close(); os.remove(f + '.webm'); os.remove(f + '.wav'); X = {}
    for k in ids:
        a = int(R['at'][k] * 48000); n = int((R['sec'][k] + TAIL) * 48000); x = S[a:a + n].copy(); x[:480] *= np.linspace(0, 1, 480)[:, None]; x[-4800:] *= np.linspace(1, 0, 4800)[:, None]; X[k] = x; save(f'{OUT}entrance_{k}.wav', x); e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(2400) / 2400, 'same')); hit = R['hit'][k]; slip = R['at'][k + '_'] - R['at'][k]; mid = lambda a, b: e[max(0, int(a * 48000)):int(b * 48000)]
        up = [(float(mid(t, t + .15).mean() - mid(t - .15, t).mean()), t) for t in np.arange(max(.2, hit - .6), min(len(x) / 48000 - .2, hit + .6), .01)]; best = max(up)[1]; was, now = float(mid(hit - .4, hit - .12).mean()), float(mid(hit - .05, hit + .35).max())
        note(f"{k:7s} 스침 {hit:.2f}초  소리가 가장 크게 뛰는 곳 {best:.2f}  스치기 전 {was:.3f} → 스칠 때 {now:.3f} ({20 * np.log10(now / max(was, 1e-4)):+.1f}dB)  꼭대기 {abs(x).max():.2f}  끝 {e[-9600:].mean():.3f}  시계 어긋남 {slip * 1000:.0f}ms"); now < was * (1 if R['gun'][k] else 1.12) and errs.append(f'{k}: 스칠 때 소리가 커지지 않음 ({was:.3f} → {now:.3f})'); now < .05 and errs.append(f'{k}: 소리가 거의 없음')
    g.context.close(); return X
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS)
    if 'sound' in sys.argv: ids = json.loads(json.dumps(ids)) if ids != ['all'] else re.findall(r'^  (\w+): \{ rest', open(f'{ROOT}/arrive.js', encoding='utf8').read(), re.M); sounds(b); b.close(); done(errs)
    g = opened(b, prefs['gfx']); g.evaluate(CLOCK); note('열림'); ids = g.evaluate("Object.keys(ARRIVE.TAKES)") if ids == ['all'] else ids; fps = int(O.get('fps', 24)); g.evaluate(f"($('hang').style.opacity = {0 if 'bare' in sys.argv else 1}, 0)")
    for k in ids:
        t0 = g.evaluate(PICK_, k); D = f'{OUT}entrance_{k}'; shutil.rmtree(D, ignore_errors=True); os.makedirs(D); L = []
        if g.evaluate("PICK.S.ride") != k: errs.append(f'{k} 을 고르지 못함 ({g.evaluate("PICK.S.ride")})'); continue
        T = g.evaluate(f"ARRIVE.sec('{k}')"); snap = lambda: (g.wait_for_timeout(12), L.append(f'{D}/{len(L):04d}.jpg'), g.screenshot(path=L[-1], type='jpeg', quality=93))
        if 'mp4' in sys.argv:
            for i in range(round((T + TAIL) * fps)): g.evaluate(f"(__one({1 / fps / 2}), __one({1 / fps / 2}), 0)"); snap()
            note(k, len(L), '장')
        else:
            n = int(O.get('n', 12)); at = [float(x) for x in O['at'].split(',')] if 'at' in O else [T * i / (n - 1) for i in range(n)]
            for t in at: g.evaluate(f"(PICK.T.ride = {t}, PICK.T.name = Math.max(.1, {t} + .3), __one(.0001), 0)"); snap()
            note(sheet(L, f'{D}.jpg', int(O.get('cols', 3)), int(O.get('width', 620)), [f'{k} {t:.2f}' for t in at]))
    g.context.close()
    if 'mp4' in sys.argv:
        film, ids = ids, [k for k in ids if not os.path.exists(f'{OUT}entrance_{k}.wav')]; ids and sounds(b); ids = film
        for k in ids:
            D = f'{OUT}entrance_{k}'
            ff('-framerate', str(fps), '-i', f'{D}/%04d.jpg', '-ss', str(1 / fps), '-i', D + '.wav', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', D + '.mp4'); note(D + '.mp4')
    b.close()
done(errs)
