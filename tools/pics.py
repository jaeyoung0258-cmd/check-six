#!/usr/bin/env python3
"""ゲームの画面から、表紙の絵を撮り直す。機体や表紙の見た目、副題(cover.js の SUBTITLE)を変えた時に走らせる

  python3 tools/test/serve.py 8130 . &
  python3 tools/pics.py cover           読み込み中の表紙 poster.webp、poster_pad.webp、poster_tall.webp と、リンクを送った時に出る絵 og.jpg
  python3 tools/pics.py fifty           1950年代の編(?1950)の、読み込み中の絵 poster_50.webp
  python3 tools/pics.py icons           ホーム画面とタブの絵 icon/*.png
  python3 tools/pics.py shots           ホーム画面に加える時に Android と PC の Chrome が見せる画面の写真 icon/shot*.webp(site.webmanifest)
  python3 tools/pics.py maps            멀티플레이で맵を選ぶ札の絵 maps.webp。maps.js の MAPS の順に横へ並べる
撮った時の副題は index.html の og:image:alt に書く。今の副題と違っていれば tools/stamp.py が止まる
表紙の絵は、KF-21 が飛び込む前の姿(front.js)。画面の割りを FRONT.S.fix で決めて撮る。小さな絵は HANGAR(bay.js)の順に 4×6、1つ 260×116
"""
import base64, os, re, sys, cv2, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'test')); ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PLAIN = 'plain' in sys.argv; OUT_ = ROOT + ('/plain/' if PLAIN else '/')
from lab import Lab, URL
Lx = lambda w, h, dpr: Lab(w, h, False, dpr=dpr, lang='en-US', url=URL.split('?')[0] + ('?portal' if PLAIN else ''), store={'dogfight-prefs': {'gfx': '3'}, 'dogfight-run': {'runs': 1}})
def poster(w, h, dpr, name, lay=''):
    L = Lx(w, h, dpr); g = L.page(); g.emulate_media(reduced_motion='reduce'); g.goto(L.url, wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=180000)
    # 雲は何コマか重ねて細かくなるので、描いた枚数で待つ
    L.ev("(() => { const s = document.createElement('style'); s.textContent = '#cover,#top,#hud,#poster,.veil{visibility:hidden!important}'; document.head.append(s); " + lay + " dirty = true; window.drawn_ = 0; const f = () => { window.drawn_++; requestAnimationFrame(f); }; requestAnimationFrame(f); })()"); g.wait_for_function('window.drawn_ > 14', timeout=900000); L.wait(300); b = g.screenshot(type='png', timeout=300000); im = cv2.imdecode(np.frombuffer(b, np.uint8), 1); L.close()
    cv2.imwrite(OUT_ + name, im, [cv2.IMWRITE_JPEG_QUALITY, 88] if name.endswith('jpg') else [cv2.IMWRITE_WEBP_QUALITY, 72]); print(name, im.shape, os.path.getsize(OUT_ + name) // 1024, 'KB')
def scene(w, h, dpr, name, hi, cx, cy, t=-9, see=0):
    """表紙の場面を、その割りと時刻で撮る。hi: 場面の高さの px  cx, cy: カメラの向いている先(front.js の frame と同じ)  t: -9 は飛び込む前、99 は止まった後
    see: この絵を敷く画面の高さ(場面の高さを 1 として)。日の眩しさと筋は画面の高さに合わせた大きさで描かれるので、画面より広く撮る絵では、その分だけ縮めないと、本物に替わる時に空が暗く変わって見える"""
    poster(w, h, dpr, name, f"Object.assign(FRONT.S, {{ hold: {t}, fix: {{ hi: {hi}, cx: {cx:.2f}, cy: {cy:.2f} }} }}); post.cut();" + (f' post.look.uA.value.multiplyScalar({h / hi / see:.3f});' if see else ''))
def haze():
    """絵が届くまでの下地。絵をうんと小さくして、index.html の CSS に直に書く"""
    p = ROOT + '/index.html'; s = open(p, encoding='utf8').read()
    for f, w, h in (('poster', 50, 19), ('poster_pad', 30, 30), ('poster_tall', 24, 31)):
        im = cv2.imread(f'{ROOT}/{f}.webp'); im = cv2.resize(cv2.GaussianBlur(im, (0, 0), im.shape[1] / w * .8), (w, h), interpolation=cv2.INTER_AREA); b = base64.b64encode(cv2.imencode('.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 45])[1].tobytes()).decode(); s, n = re.subn(r'(--' + f + r':url\()[^)]*\)', lambda m: f'{m[1]}data:image/webp;base64,{b})', s); assert n == 1, f; print(f, '下地', len(b), 'B')
    open(p, 'w', encoding='utf8').write(s)
def card():
    """リンクの絵。題を真ん中に置く。上下や左右を切って見せる所でも、題が欠けないように周りを空ける"""
    scene(1200, 630, 1, 'og.jpg', 560, 600 - .1435 * 560, 315 + .08 * 560, 99)
    sub = re.search(r"^const SUBTITLE = '([^']+)';", open(ROOT + '/cover.js', encoding='utf8').read(), re.M)[1]; p = ROOT + '/index.html'; s = open(p, encoding='utf8').read(); s, n = re.subn(r'(<meta property="og:image:alt" content=")[^"]*(">)', lambda m: f'{m[1]}CHECK SIX: {sub}{m[2]}', s); assert n == 1; open(p, 'w', encoding='utf8').write(s)
def fifty():
    """1950年代の編の、読み込み中の絵。その編の最初の画面(fifty.js の orbit)を、回り始めの所で撮る。縦の画角はどの横長の画面でも同じなので、高さを合わせて真ん中に敷けば、本物に替わってもずれない"""
    sys.path.insert(0, ROOT + '/tools/test/fifty'); from lab2 import Lab as Film
    L = Film(8132, '?1950', w=1960, h=820, dpr=1, ls={'check-six-1950': {'gfx': '2'}}); g = L.g; g.set_default_timeout(900000); L.ready(t=900000)
    L.ev("() => { const s = document.createElement('style'); s.textContent = 'body>:not(#gl){visibility:hidden!important}'; document.head.append(s); window.drawn_ = 0; const f = () => { SCENE.S.a = 0; window.drawn_++; requestAnimationFrame(f); }; requestAnimationFrame(f); }"); g.wait_for_function('window.drawn_ > 14'); im = cv2.imdecode(np.frombuffer(g.screenshot(type='png'), np.uint8), 1); print('errors', L.errs[:3]); L.close(); cv2.imwrite(ROOT + '/poster_50.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 74]); print('poster_50.webp', im.shape, os.path.getsize(ROOT + '/poster_50.webp') // 1024, 'KB')
def icons():
    """ホーム画面の絵。真上から見た題(cover.js の topScene)から SIX だけを、機体を I にしたまま、島のない海の上で正方形に撮る。512m は Android が丸や角丸に切る物で、まわりを広めに空ける。32 はこの大きさでは字が潰れるので、前からの機体の形の絵のまま"""
    for name, cap, long, sizes in (('512', 280, 364, (512, 192, 180)), ('512m', 226, 300, (512,))):
        t = f'icon/_{name}.png'; poster(1024, 1024, 1, t, f"FRONT.hide(); FRONT.draw = dt => {{ topScene(dt); FRONT.S.sun = 1; }}; FRONT.EXP = EXPO.noon; Object.assign(LANE, {{ x: 9000, z: 24000 }}); setHour('noon'); Object.assign(COVER.wide, {{ w: 512, h: 512, x: {.5 - cap * .000186:.3f}, y: 252, cap: {cap}, gap: {cap * .152:.1f}, top: 9e3, len: {long}, foe: 9e3 }}); post.cut();"); im = cv2.imread(OUT_ + t); os.remove(OUT_ + t)
        for n in sizes: f = f"icon/{n if name != '512m' else name}.png"; cv2.imwrite(OUT_ + f, cv2.resize(im, (n, n), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 9]); print(f, os.path.getsize(OUT_ + f) // 1024, 'KB')
def shots():
    """横に持った電話の画面を3枚。表紙、기체 고르기、모의전の空戦(敵の後ろから始め、따라가기で真ん中に捉えた所)"""
    L = Lab(844, 390, True, dpr=1.5, lang='ko-KR', url=URL.split('?')[0], store={'dogfight-prefs': {'gfx': '3', 'me': 'kf21', 'foe': 'mig29'}, 'dogfight-run': {'runs': 5, 'best': 18430, 'era': 3, 'juke': 1, 'dive': 1, 'learn': {k: 1 for k in 'aim fire chase thr boom look shake swap order msl turn burst dry'.split()}, 'moves': 9}}); L.open(); g = L.g
    def one(n, ms): L.wait(ms); im = cv2.imdecode(np.frombuffer(g.screenshot(type='png'), np.uint8), 1); f = f'icon/shot{n}.webp'; cv2.imwrite(OUT_ + f, im, [cv2.IMWRITE_WEBP_QUALITY, 76]); print(f, im.shape[1], 'x', im.shape[0], os.path.getsize(OUT_ + f) // 1024, 'KB')
    L.ev('(FRONT.S.hold = FRONT.END, 0)'); one(1, 5000); L.ev("($('cvFree').click(), 0)"); g.wait_for_function("page === 'free' && !$('hgGo').disabled && craft.me.id === prefs.me", timeout=90000); L.wait(1500); L.ev('(PICK.T.ride = ARRIVE.sec(prefs.me) + 2, 0)'); one(2, 7000)      # 飛んで来る場面が終わって、止まった所
    L.ev("(setPref('start', 'behind'), 0)"); L.wait(900); L.ev("($('hgGo').click(), 0)"); g.wait_for_function("mode === 'fight' && view.open <= 0 && fight.t > 1", timeout=240000); g.touchscreen.tap(*g.evaluate("(() => { const r = $('chase').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")); g.wait_for_function("fight.t > 5", timeout=240000); one(3, 200); print('errors', L.errs[:3]); L.close()
THUMB = """async id => {
  const kit = await needKit(id), W_ = 1040, H_ = 464, rt = new THREE.WebGLRenderTarget(W_, H_, { type: THREE.HalfFloatType, samples: 4 }), out = new THREE.WebGLRenderTarget(W_, H_, { depthBuffer: false }), c = makeAircraft(kit), red = AIRCRAFT[id].side !== 'rok', sd = red ? -1 : 1;
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: rt.texture }, uE: { value: 1 } }, vertexShader: QUAD_VS, fragmentShader: `uniform sampler2D uT; uniform float uE; varying vec2 vU; void main(){ vec4 c=texture2D(uT,vec2(vU.x,1.-vU.y)); vec3 x=c.rgb/max(c.a,.001)*uE; x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); gl_FragColor=vec4(pow(x,vec3(1./2.2)),c.a); }`, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const box = new THREE.Scene(), q_ = new THREE.Mesh(g, m); q_.frustumCulled = false; box.add(q_);
  c.root.traverse(o => { o.layers.set(7); if (o.userData.node === 'blades') o.visible = false; }); const eye = new THREE.PerspectiveCamera(9, W_ / H_, 1, 2000); eye.layers.set(7);
  // 日を、見る側の肩越しに受ける向きに置く
  const sun = norm([SUN.x, 0, SUN.z]), side = spin(sun, UP, -.55 * sd), n = mul(cross(side, UP), -sd), r = cross(n, UP), at = [0, 6000, 0], az = 74 * PI / 180, el = 10 * PI / 180, dir = add(add(mul(n, Math.cos(az) * Math.cos(el)), mul(r, sd * Math.sin(az) * Math.cos(el))), [0, Math.sin(el), 0]);
  c.root.position.fromArray(at); orient(c.root, n, UP, r); scene.add(c.root); c.root.updateMatrixWorld(true); const X = norm(cross(mul(dir, -1), UP)), Y = norm(cross(X, mul(dir, -1))), B = [9, -9, 9, -9], bx = [dot(n, X), dot(UP, X), dot(r, X)], by = [dot(n, Y), dot(UP, Y), dot(r, Y)];
  for (const [k, g_] of Object.entries(kit.geo)) { if (k === 'blades') continue; const P = g_.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const u = P[i] * bx[0] + P[i + 1] * bx[1] + P[i + 2] * bx[2], v = P[i] * by[0] + P[i + 1] * by[1] + P[i + 2] * by[2]; B[0] = Math.min(B[0], u); B[1] = Math.max(B[1], u); B[2] = Math.min(B[2], v); B[3] = Math.max(B[3], v); } }
  const tan = Math.tan(4.5 * PI / 180), D = Math.max((B[1] - B[0]) * H_ / W_, B[3] - B[2]) / (tan * 2) * 1.06, e = add(mad(at, dir, D), add(mul(X, (B[0] + B[1]) / 2), mul(Y, (B[2] + B[3]) / 2))); eye.position.fromArray(e); orient(eye, X, Y, dir); eye.updateMatrixWorld(true);
  sunLight.target.position.fromArray(at); sunLight.position.set(at[0] + SUN.x * 40, at[1] + SUN.y * 40, at[2] + SUN.z * 40); sunLight.updateMatrixWorld(); sunLight.target.updateMatrixWorld(); sunLight.layers.enable(7); const auto = renderer.autoClear; renderer.autoClear = true; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.render(scene, eye); m.uniforms.uE.value = EXPO[prefs.hour] * 1.0; renderer.setRenderTarget(out); renderer.render(box, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));
  const d = new Uint8Array(W_ * H_ * 4); renderer.readRenderTargetPixels(out, 0, 0, W_, H_, d); renderer.setRenderTarget(null); renderer.autoClear = auto; c.root.removeFromParent(); let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768)); return btoa(s);
}"""
def thumbs(name):
    L = Lx(900, 500, 1); L.open(); L.wait(500); ids = L.ev('HANGAR'); L.ev('window.requestAnimationFrame = () => 0; 0'); T = np.zeros((116 * 6, 260 * 4, 4), np.uint8)
    for i, id in enumerate(ids):
        if id == 'a37': continue      # ポータル版には出てこない機体(標識の描き替えも無い)。欄は空のまま
        a = np.frombuffer(base64.b64decode(L.g.evaluate(THUMB, id)), np.uint8).reshape(464, 1040, 4).astype(np.float32); A = a[..., 3:] / 255; p = cv2.resize(a[..., :3] * A, (260, 116), interpolation=cv2.INTER_AREA); q = cv2.resize(A, (260, 116), interpolation=cv2.INTER_AREA)[..., None]; c = np.concatenate([p / np.maximum(q, 1e-3), q * 255], 2); T[(i // 4) * 116:(i // 4 + 1) * 116, (i % 4) * 260:(i % 4 + 1) * 260] = np.clip(c[..., [2, 1, 0, 3]], 0, 255)
    print('errors', L.errs[:3]); L.close(); cv2.imwrite(OUT_ + name, T, [cv2.IMWRITE_WEBP_QUALITY, 84]); print(name, T.shape, os.path.getsize(OUT_ + name) // 1024, 'KB')
# 맵の札。見る場所は [x, 高さ, z, 見る方位, 傾き, 画角]。機体も字も入れない
EYES = {'hansan': [-1500, 1050, 9000, 8, -7, 40], 'geoje': [21000, 700, 5600, 288, -5, 40], 'maemul': [15800, 560, 10200, 252, -4, 40], 'cloud': [6000, 2250, 8000, 250, -10, 44], 'city': [900, 760, -5900, 312, -12, 42], 'storm': [2600, 640, 5200, 330, 1, 52]}
SEE = """async ([id, [x, y, z, head, pitch, fov]]) => {
  window.requestAnimationFrame = () => 0; for (const q of ['cover', 'hang', 'top']) $(q).hidden = true; hideTitle(); const M = MAPS.find(m => m.id === id); prefs.hour = M.hour; setHour(M.hour); WX.set(M.wx); clock = 40; if (id === 'storm') for (let k = 0; k < 30; k++) WX.step(.05);
  const h = head * PI / 180, q = pitch * PI / 180, f = [Math.sin(h) * Math.cos(q), Math.sin(q), -Math.cos(h) * Math.cos(q)], P = [x, y, z]; for (const s in craft) if (craft[s]) craft[s].root.visible = false;
  if (id === 'storm') { view.pos = P; view.fwd = f; let r = 7; Math.random = () => (r = r * 16807 % 2147483647) / 2147483647; WX.strike([x + Math.sin(h - .26) * 2300, 0, z - Math.cos(h - .26) * 2300]); WX.step(.07); }      // 稲妻を1本。枝の形が毎回同じになるように、乱数を決めておく
  for (let i = 0; i < 6; i++) { CX = W / 2; CY = H / 2; view.f = f; view.u = UP; view.shake = 0; view.fov = fov; cam.pit = 0; aimCamera(P, f, UP, fov, true); world.update(camera, .016); light(P); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; WX.draw(); moveBits(.016, fx); fx.end(); paint(); }
  return $('gl').toDataURL('image/png').split(',')[1]; }"""
def maps():
    L = Lx(640, 400, 1); L.open(); L.wait(500); ids = L.ev('MAPS.map(m => m.id)'); T = np.zeros((200, 320 * len(ids), 3), np.uint8)
    for i, id in enumerate(ids): a = cv2.imdecode(np.frombuffer(base64.b64decode(L.g.evaluate(SEE, [id, EYES[id]])), np.uint8), 1); T[:, i * 320:(i + 1) * 320] = cv2.resize(a, (320, 200), interpolation=cv2.INTER_AREA)
    print('errors', L.errs[:3]); L.close(); cv2.imwrite(ROOT + '/maps.webp', T, [cv2.IMWRITE_WEBP_QUALITY, 78]); print('maps.webp', T.shape, os.path.getsize(ROOT + '/maps.webp') // 1024, 'KB')
if 'maps' in sys.argv: maps()
# 題の場面の高さ(--hi)と真ん中(--cx --cy)は index.html の body が決め、#poster はそこからの割合だけで絵を置く。だから、読み終えた後の本物とずれずに重なる。下の割合は、#poster の left top width height と同じ
#   poster.webp       横長(7:4 から)。左右 2.04、上 .68、下 .88(場面の高さを 1 として)
#   poster_pad.webp   タブレット(17:20 から 7:4)。左右 1.4、上 1.24、下 1.56
#   poster_tall.webp  縦長(17:20 まで)。左 .7415、右 1.0285、上 .71、下 1.59
# 左右は柱の下まで届く。柱は読み終えてから入って来るので、それまでは絵が画面の端まで要る
if 'cover' in sys.argv or PLAIN: scene(2856, 1092, 1, 'poster.webp', 700, 2.04 * 700, .68 * 700, see=1.38); scene(1568, 1568, 1, 'poster_pad.webp', 560, 1.4 * 560, 1.24 * 560, see=1.75); scene(885, 1150, 1.15, 'poster_tall.webp', 500, .7415 * 500, .71 * 500, see=2.08)
if 'cover' in sys.argv or 'haze' in sys.argv: haze()
if 'cover' in sys.argv: card()
if 'fifty' in sys.argv: fifty()
if 'icons' in sys.argv: icons()
if 'shots' in sys.argv: shots()
if PLAIN: thumbs('thumbs.webp')
