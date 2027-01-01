#!/usr/bin/env python3
"""時代の幕(runui.js の curtain)に重ねる絵を撮る。空、年、機体の3枚を別々に持ち、頁の上で重ねて少しずつずらして動かす

  python3 tools/test/serve.py 8130 . &
  python3 tools/title.py skies       era/noon.webp late dusk night    時刻ごとの空。機体も字も入れない
  python3 tools/title.py years       era/1950-noon.webp など            空に立つ年。時刻ごとに色が違う。背景は透ける。run.js の ERAS と halls.js の HALLS にある年を全部
  python3 tools/title.py years 1970  1つだけ
  python3 tools/title.py planes      side/f86.webp など                 斜め前から見て、背中をこちらへ傾けた機体。背景は透ける。국군 は右、北は左を向く。逆を向いた物は f86-l.webp、mig15-r.webp(polar.js の比べ)
  python3 tools/title.py planes f86  1つだけ
  python3 tools/title.py dyes        dyes.webp                        塗装が開いた知らせの絵。stock を除いた塗装を、LIVERY の順に横4つずつ
"""
import base64, os, sys, cv2, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools', 'test'))
from lab import Lab, URL
# 半分より細かく撮ってから縮める。色は透けた分で割ってから、画面と同じ明るさの曲線を通す
OUT = """const shootAt = (eye, w, h, ev) => {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }), out = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), m = new THREE.ShaderMaterial({ uniforms: { uT: { value: rt.texture }, uE: { value: ev } }, vertexShader: QUAD_VS, fragmentShader: `uniform sampler2D uT; uniform float uE; varying vec2 vU; void main(){ vec4 c=texture2D(uT,vec2(vU.x,1.-vU.y)); vec3 x=c.rgb/max(c.a,.001)*uE; x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); float g=dot(x,vec3(.2126,.7152,.0722)); x=max(mix(vec3(g),x,1.12),0.); gl_FragColor=vec4(pow(x,vec3(1./2.2)),c.a); }`, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const box = new THREE.Scene(), q = new THREE.Mesh(g, m); q.frustumCulled = false; box.add(q);
  const auto = renderer.autoClear; renderer.autoClear = true; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.render(scene, eye); renderer.setRenderTarget(out); renderer.render(box, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); const d = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(out, 0, 0, w, h, d); renderer.setRenderTarget(null); renderer.autoClear = auto; rt.dispose(); out.dispose(); let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode(...d.subarray(i, i + 32768)); return btoa(s); };
const lit = at => { sunLight.target.position.fromArray(at); sunLight.position.set(at[0] + SUN.x * 40, at[1] + SUN.y * 40, at[2] + SUN.z * 40); sunLight.updateMatrixWorld(); sunLight.target.updateMatrixWorld(); sunLight.layers.enable(7); };"""
PLANE = "async ([id, azd, eld, rold, W_, H_, S_, back, dye]) => {" + OUT + """
  const kit = await needKit(id), w = W_ * S_, h = H_ * S_, c = build(kit, id); if (dye) { await readyCoat(kit, dye); await repaint(c, dye); } const sd = (AIRCRAFT[id].side !== 'rok' ? -1 : 1) * (back ? -1 : 1), R_ = Math.PI / 180, sun = norm([SUN.x, 0, SUN.z]), side = spin(sun, UP, -.55 * sd), n = mul(cross(side, UP), -sd), r = cross(n, UP), at = [0, 6000, 0], az = azd * R_, el = eld * R_;
  const dir = add(add(mul(n, Math.cos(az) * Math.cos(el)), mul(r, sd * Math.sin(az) * Math.cos(el))), [0, Math.sin(el), 0]), u = spin(UP, n, rold * sd * R_), v = cross(n, u), eye = new THREE.PerspectiveCamera(16, W_ / H_, 1, 2000), tan = Math.tan(8 * R_); eye.layers.set(7); c.root.traverse(o => o.layers.set(7)); if (c.disc) c.disc.uT.value = 1.2; stores_(c, id);
  c.root.position.fromArray(at); orient(c.root, n, u, v); c.surfaces(.1, .1 * sd, 0, .1); scene.add(c.root); c.root.updateMatrixWorld(true); const X = norm(cross(mul(dir, -1), UP)), Y = norm(cross(X, mul(dir, -1))), on = q => [dot(n, q), dot(u, q), dot(v, q)], bx = on(X), by = on(Y), bz = on(dir); let D = AIRCRAFT[id].len / (tan * 2), B;
  /* プロペラの円も入れて、画面いっぱいに収まる遠さを探す */
  const pts = []; for (const [q, g] of Object.entries(kit.geo)) { if (q === 'blades') continue; const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 6) pts.push([P[i], P[i + 1], P[i + 2]]); } if (LOOK[id].prop) { const [x, y, q] = LOOK[id].prop; for (let i = 0; i < 24; i++) pts.push([x, y + Math.cos(i * Math.PI / 12) * q, Math.sin(i * Math.PI / 12) * q]); }
  for (let k = 0; k < 5; k++) { B = [99, -99, 99, -99]; for (const [x, y, z] of pts) { const s = D / (D - (x * bz[0] + y * bz[1] + z * bz[2])), U = (x * bx[0] + y * bx[1] + z * bx[2]) * s, V = (x * by[0] + y * by[1] + z * by[2]) * s; B[0] = Math.min(B[0], U); B[1] = Math.max(B[1], U); B[2] = Math.min(B[2], V); B[3] = Math.max(B[3], V); } D = Math.max((B[1] - B[0]) * H_ / W_, B[3] - B[2]) / (tan * 2) * 1.03; }
  eye.position.fromArray(add(mad(at, dir, D), add(mul(X, (B[0] + B[1]) / 2), mul(Y, (B[2] + B[3]) / 2)))); orient(eye, X, Y, dir); eye.updateMatrixWorld(true); lit(at); const s = shootAt(eye, w, h, EXPO[prefs.hour] * (dye ? .64 : .86)); c.root.removeFromParent(); return [s, (B[1] - B[0]) / (D * tan * 2 * W_ / H_), (B[3] - B[2]) / (D * tan * 2)]; }""".replace('stores_(c, id);', '')
YEAR = "async ([word, hour, W_, H_, S_]) => {" + OUT + """
  /* 字の色は時刻ごと(maps.js の ink)。少し左下から見上げて、左の字ほど手前に大きく */
  prefs.hour = hour; setHour(hour); const i = skyOf(0, hour), at = [0, 6000, 0], w = PICK.stand(word).w, X = [1, 0, 0], el = -7 * Math.PI / 180, az = -21 * Math.PI / 180, dir = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], eye = new THREE.PerspectiveCamera(26, W_ / H_, .05, 100), tan = Math.tan(13 * Math.PI / 180), D = Math.max(w * H_ / W_ / 2, .56) / tan * 1.12, r = norm(cross(UP, dir)), u = cross(dir, r);
  Object.assign(view, { r, up: u, fwd: mul(dir, -1) }); const m = PICK.stand(word, i, at, X, UP, 1, 6); m.layers.set(7); eye.layers.set(7); eye.position.fromArray(mad(at, dir, D)); orient(eye, r, u, dir); eye.updateMatrixWorld(true); m.updateMatrixWorld(true); const s = shootAt(eye, W_ * S_, H_ * S_, EXPO[hour]); m.visible = false; m.layers.set(0); return [s, 1, 1]; }"""
SKY = """async ([hour, [x, y, z, head, pitch, fov]]) => {
  window.requestAnimationFrame = () => 0; for (const q of ['cover', 'hang', 'top']) $(q).hidden = true; hideTitle(); prefs.hour = hour; setHour(hour); WX.set('clear'); clock = 40; for (const s in craft) if (craft[s]) craft[s].root.visible = false;
  const h = head * PI / 180, q = pitch * PI / 180, f = [Math.sin(h) * Math.cos(q), Math.sin(q), -Math.cos(h) * Math.cos(q)], P = [x, y, z];
  for (let i = 0; i < 6; i++) { CX = W / 2; CY = H / 2; view.f = f; view.u = UP; view.shake = 0; view.fov = fov; cam.pit = 0; aimCamera(P, f, UP, fov, true); world.update(camera, .016); light(P); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; WX.draw(); moveBits(.016, fx); fx.end(); paint(); }
  return $('gl').toDataURL('image/png').split(',')[1]; }"""
VIEW = {'noon': [-1500, 1050, 9000, 8, -3, 46], 'late': [21000, 900, 5600, 288, -2, 46], 'dusk': [15800, 700, 10200, 252, -2, 46], 'night': [900, 900, -5900, 312, -7, 46]}
def lab(w=900, h=500): L = Lab(w, h, False, dpr=1, lang='en-US', url=URL.split('?')[0], store={'dogfight-prefs': {'gfx': '3'}, 'dogfight-run': {'runs': 1}}); L.open(); L.wait(500); return L
def rgba(s, w, h, k):
    a = np.frombuffer(base64.b64decode(s), np.uint8).reshape(h * k, w * k, 4).astype(np.float32); A = a[..., 3:] / 255; p = cv2.resize(a[..., :3] * A, (w, h), interpolation=cv2.INTER_AREA); q = cv2.resize(A, (w, h), interpolation=cv2.INTER_AREA)[..., None]; return np.concatenate([p / np.maximum(q, 1e-3), q * 255], 2)[..., [2, 1, 0, 3]].clip(0, 255).astype(np.uint8)
def trim(im, pad=2):
    """透けた縁を落とす"""
    y, x = np.where(im[..., 3] > 6); return im[max(0, y.min() - pad):y.max() + 1 + pad, max(0, x.min() - pad):x.max() + 1 + pad]
def save(f, im, q): p = os.path.join(ROOT, f); os.makedirs(os.path.dirname(p), exist_ok=True); cv2.imwrite(p, im, [cv2.IMWRITE_WEBP_QUALITY, q]); print(f, im.shape[1], 'x', im.shape[0], os.path.getsize(p) // 1024, 'KB', flush=True)
def planes(ids):
    L = lab(); L.ev('window.requestAnimationFrame = () => 0; 0')
    for id in ids or L.ev('HANGAR'):
        for back in (0, 1): s, *_ = L.g.evaluate(PLANE, [id, 56, 10, 26, 900, 560, 2, back]); save(f'side/{id}{["", "-l" if L.ev(f"AIRCRAFT.{id}.side") == "rok" else "-r"][back]}.webp', trim(rgba(s, 900, 560, 2)), 80)
    print('errors', L.errs[:3]); L.close()
def dyes(id='kf21', W=200, H=120):
    L = lab(); L.ev('window.requestAnimationFrame = () => 0; 0'); ids = L.ev('LIVERY.map(q => q.id)'); T = []
    for n in range(1, len(ids)):
        s, *_ = L.g.evaluate(PLANE, [id, 52, 16, 40, W, H, 4, 0, n]); T.append(rgba(s, W, H, 4)); print(ids[n], flush=True)
    rows = -(-len(T) // 4); A = np.zeros((rows * H, 4 * W, 4), np.uint8)
    for i, t in enumerate(T): A[i // 4 * H:i // 4 * H + H, i % 4 * W:i % 4 * W + W] = t
    save('dyes.webp', A, 82); print('errors', L.errs[:3]); L.close()
def years(only=None):
    L = lab(); L.ev('window.requestAnimationFrame = () => 0; 0')
    for h in VIEW:
        for y in only or L.ev('[...new Set([...ERAS.map(e => e.year), ...HALLS.map(H => H.y)])]'): s, *_ = L.g.evaluate(YEAR, [str(y), h, 1100, 520, 2]); save(f'era/{y}-{h}.webp', trim(rgba(s, 1100, 520, 2)), 82)
    print('errors', L.errs[:3]); L.close()
def skies(only=None):
    for k, v in VIEW.items():
        if only and k not in only: continue
        L = lab(1600, 800); a = cv2.imdecode(np.frombuffer(base64.b64decode(L.g.evaluate(SKY, [k, v])), np.uint8), 1); L.close(); save(f'era/{k}.webp', a, 66)
if __name__ == '__main__':
    A = sys.argv[1:]; K = A[0] if A else ''
    {'planes': lambda: planes(A[1:]), 'dyes': dyes, 'years': lambda: years(A[1:]), 'skies': lambda: skies(A[1:])}[K]()
