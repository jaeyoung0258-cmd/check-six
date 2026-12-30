#!/usr/bin/env python3
"""強化の札の絵 cards.webp。勲章と同じ打ち方で、角を落とした四角い板に1つずつ打つ(面の道具は die.py、光は mint.js)。並びは runui.js の CARD_TEXT の順、横に7つずつ

  python3 tools/test/serve.py 8130 . &
  python3 tools/mint/relief.py                 機体の浮き彫りの元。もうあれば要らない
  python3 tools/mint/cards.py [型 ...]         型を選べば、その分だけ打ち直して貼る
  python3 tools/stamp.py
칠보 の色は効き目の種類で決める。赤は機銃、橙は積む物、紫は目、紺は耐える、緑は飛び方、空色は僚機
"""
import base64, io, json, os, re, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/../test']; from die import *; from lab import Lab
ROOT = os.path.dirname(os.path.dirname(HERE)); OUT = ROOT + '/cards.webp'; S, K, COLS = 208, 4, 7
RED, ORANGE, VIOLET, NAVY, GREEN, SKY = (.24, .010, .016), (.50, .115, .008), (.075, .020, .20), (.012, .035, .16), (.006, .095, .055), (.03, .16, .38)
SQ = rounded([(.88, .88), (-.88, .88), (-.88, -.88), (.88, -.88)], .30, 8); D = {}
def card(en): return lambda f: D.__setitem__(f.__name__, (f, en)) or f
def plate(n=44, amp=.11):
    d = Die(.13); M, q = rim(d, SQ, .088, .046); d.add(-.014 * ss(.088, .104, q)); d.bake(); m = ss(.094, .106, q); n and rays(d, n, amp, .05, 1.3); field(d, m, 1); return d, m
def icon(k, size=1.3, w=0, at=(0, 0)):
    """runui.js の線の絵(24×24)を形にする。w が 0 なら塗りつぶす"""
    M = np.asarray(Image.open(io.BytesIO(base64.b64decode(ICONS[k + ('' if w else '*')] if w in (0, 2.2) else ''))).convert('L').resize((N, N)), np.float32) / 255; u = ((X - at[0]) / size + .5) * N, (.5 - (Y - at[1]) / size) * N; return ND.map_coordinates(M, [u[1], u[0]], order=1, cval=0)
def rect(x, y, w, h, r=.08): return poly(rounded([(x + w / 2, y + h / 2), (x - w / 2, y + h / 2), (x - w / 2, y - h / 2), (x + w / 2, y - h / 2)], r, 6))
up = dict(rough=.16, metal=1, enamel=0, shade=.6); low_ = dict(rough=.20, metal=0, enamel=0, shade=.6)
def dash(d, p, q, n=4, w=.014, metal=0):
    for i in range(n): a, b = (i + .15) / n, (i + .70) / n; trail(d, [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) for t in (a, b)], w, metal)
def ticks(d, r0, r1, a0, a1, n, w=.014, metal=1): d.raise_(np.maximum.reduce([poly([(r * C(a) - s * w * Sn(a), r * Sn(a) + s * w * C(a)) for r, s in ((r0, 1), (r1, 1), (r1, -1), (r0, -1))]) for a in np.radians(np.linspace(a0, a1, n))]), .012, .008, rough=.18, metal=metal, enamel=0, shade=.4)
def arm(d, a, r, w=.040, back=.12, metal=1): a = rad(a); d.raise_(poly([(r * C(a), r * Sn(a)), (-w * Sn(a), w * C(a)), (-back * C(a), -back * Sn(a)), (w * Sn(a), -w * C(a))]), .02, .02, rough=.16, metal=metal, enamel=0, shade=.5)
@card(NAVY)
def fix(): d, m = plate(); d.raise_(icon('fix', 1.62), .035, .040, **up); return d
@card(SKY)
def mate(): d, m = plate(); d.stamp('top_f16c', at=(-.27, -.20), size=.52, turn=-24, metal=0); d.stamp('top_f16c', at=(.17, .14), size=.72, turn=-24, metal=1); return d
@card(NAVY)
def armor():
    d, m = plate(); P = [(x * .70, y * .66 + .01) for x, y in shield]; d.raise_(poly(P), .05, .05, **low_); d.raise_(poly([(x * .82, y * .82) for x, y in P]), .012, .012, rough=.22, metal=0, shade=.5)
    for x, y in ((-.36, .36), (.36, .36), (.30, -.18), (-.30, -.18), (0, -.44)): d.raise_(disc(.034, (x, y)), .012, .02, **up)
    for x, y, r in ((-.12, .14, .085), (.14, -.08, .070)): q = np.hypot(X - x, Y - y); d.add(-.040 * np.exp(-(q / (r * .55)) ** 2)); d.add(.012 * np.sqrt(np.clip(1 - ((q - r) / .022) ** 2, 0, 1))); d.bake()
    return d
@card(RED)
def ap(): d, m = plate(); a = rad(66); [shell(d, x, y, a, 1.16) for x, y in ((-.46, -.42), (-.02, -.54))]; return d
@card(RED)
def rate():
    d, m = plate()
    for y, x in ((.40, -.22), (0, .06), (-.40, -.22)): trail(d, [(-.74, y), (x + .02, y)], .012, 0); trail(d, [(-.56, y + .085), (x - .06, y + .085)], .008, 0); shell(d, x, y, 0, .66)
    return d
@card(GREEN)
def engine():
    d, m = plate(0); b = band(.16, .60); d.en *= 1 - b; d.mo *= 1 - b; d.ro = lerp(d.ro, .20, b); t = (A * 20 / (2 * np.pi) - R * 2.3) % 1; d.add(.030 * t * b); d.ao *= 1 - .62 * b * ss(.80, 1, t); d.bake(); torus(d, .635, .046, .050, 2.4); q = band(.590, .680); d.en *= 1 - q; d.mo = np.maximum(d.mo, q); d.bake()
    d.raise_(disc(.185), .02, .03, dome=.09, **up); s = (np.hypot(X, Y) < .15) & (np.abs(((A / (2 * np.pi) - R * 4.2) % 1) - .5) < .07); d.raise_(s.astype(np.float32), .006, .006, rough=.3, metal=0, shade=.3); return d
@card(GREEN)
def light():
    d, m = plate(); a = rad(52); u, v = (X + .50) * C(a) + (Y + .60) * Sn(a), -(X + .50) * Sn(a) + (Y + .60) * C(a); L = 1.58; k = np.clip(u / L, 0, 1); bend = .20 * np.sin(k * 2.2) - .10; v = v - bend; w = .30 * np.sin(np.clip((k - .16) / .84, 0, 1) ** .72 * np.pi) ** .72; M = (np.abs(v) < w) & (k > .16) & (k < 1); notch = ((u + np.abs(v) * .55) % .43 < .020) & (np.abs(v) > w * .42); M = M & ~notch
    d.raise_(M.astype(np.float32), .020, .05, rough=.26, metal=0, enamel=0, shade=.6); mm = G(M.astype(np.float32), 1.5); t = ((u - np.abs(v) * .9) * 26) % 1; f = (t - .5) * .46 * mm; d.gx += f * (C(a)); d.gy += f * Sn(a); d.raise_(((np.abs(v) < .017 * (1.25 - k)) & (k < .97) & (u > 0)).astype(np.float32), .018, .012, **up); return d
@card(GREEN)
def suit():
    d, m = plate(0); torus(d, .66, .040, .045, 2.4); q = band(.622, .70); d.en *= 1 - q; d.mo = np.maximum(d.mo, q); d.bake(); ticks(d, .50, .60, 225, -45, 10); ticks(d, .55, .60, 225, -45, 28, .006, 0); arm(d, 28, .54); d.raise_(disc(.085), .02, .02, **low_); d.raise_(line_text('9G', 0, -.36, .23, .06), .016, .014, **up); return d
@card(VIOLET)
def sight():
    d, m = plate(0); q = R; d.stamp('top_mig21', at=(.03, .02), size=.42, turn=52, metal=0); M = np.abs(q - .52) < .020
    for k in range(6): a = k * np.pi / 3 + np.pi / 6; u, v = X * C(a) + Y * Sn(a), -X * Sn(a) + Y * C(a); M |= (np.abs(v) + np.abs(u - .60) * .62) < .055
    d.raise_(M.astype(np.float32), .016, .012, **up); d.raise_(disc(.030), .016, .016, **up); return d
@card(ORANGE)
def msl(): d, m = plate(); [missile(d, x, y, rad(48), 1.16, 0) for x, y in ((-.22, .14), (.20, -.16))]; return d
@card(ORANGE)
def flare():
    d, m = plate(0)
    for x, y, r in ((-.60, -.06, .15), (-.40, -.44, .19), (0, -.60, .20), (.40, -.44, .19), (.60, -.06, .15)): trail(d, curve((x * .10, .12), (x * .70, .06 + y * .2), (x, y)), .016, 0); burst(d, x, y, 9, r, r * .42, 1, 10)
    d.stamp('top_f16c', at=(0, .30), size=.60, turn=0, metal=0); return d
@card(VIOLET)
def sense():
    d, m = plate(0); torus(d, .62, .040, .045, 2.4); q = band(.582, .66); d.en *= 1 - q; d.mo = np.maximum(d.mo, q); d.bake(); ticks(d, .47, .55, 90, 90 - 330, 12, .016, 0); arm(d, 90, .46, .034); arm(d, -20, .32, .040, metal=0); d.raise_(disc(.062), .02, .02, **up); d.raise_(rect(0, .74, .17, .12, .03), .02, .02, **up); return d
@card(NAVY)
def rally(): d, m = plate(); leafs(d, .58, -80, 58, 11, .10); leafs(d, .58, 260, 122, 11, .10); M = poly(star_pts(5, .40, .165, 90, (0, .06))); d.raise_(M, .02, .02, **up); star_facets(d, 5, .39, .16, .55, 90, (0, .06), M=M > .5); return d
@card(RED)
def hawk(): d, m = plate(); dash(d, (.05, .02), (.36, -.38), 4, .014, 0); d.stamp('top_mig15', at=(.42, -.50), size=.32, turn=24, metal=0, edge=.007); d.stamp('over_f15k', at=(-.12, .18), size=.74, turn=30, metal=1); return d
@card(GREEN)
def low(): d, m = plate(30); d.bake(); sea(d, -.12, m); d.stamp('side_f5e', at=(.02, .14), size=.70, turn=5, metal=1); return d
@card(RED)
def chain():
    d, m = plate(0); P = [(-.36, .30, .44), (.36, .10, .40), (-.08, -.40, .42)]; [trail(d, [P[i][:2], P[(i + 1) % 3][:2]], .014, 0) for i in range(3)]
    for i, (x, y, r) in enumerate(P): burst(d, x, y, 12, r, r * .52, 1, i * 11); burst(d, x, y, 9, r * .52, r * .24, 0, i * 17 + 9)
    return d
@card(RED)
def head(): d, m = plate(); d.stamp('top_mig29', at=(.31, .31), size=.50, turn=135, metal=0); d.stamp('top_f16c', at=(-.33, -.33), size=.54, turn=-45, metal=1); burst(d, 0, 0, 8, .17, .060, 1, 22); return d
@card(RED)
def stab():
    d, m = plate(0); w = poly([(0, .30), (-.44, -.80), (.44, -.80)]) * m; d.ro = lerp(d.ro, .42, w); stipple(d, w, .34); d.stamp('top_mig21', at=(0, .40), size=.50, turn=0, metal=0); [trail(d, [(x, a), (x * .8, a + .16)], .011, 1) for x in (-.05, .05) for a in (-.08, .0)]; d.stamp('top_f16c', at=(0, -.36), size=.50, turn=0, metal=1); return d
@card(RED)
def deep():
    d, m = plate(0); [trail(d, [(x, .80 - abs(x) * .3), (x * .86, y)], w, 0) for x, y, w in ((-.46, .06, .012), (.46, .06, .012), (-.20, .16, .016), (.20, .16, .016), (0, .42, .012))]; d.stamp('top_f86', at=(0, -.16), size=.72, turn=180, metal=1); return d
@card(RED)
def tail(): d, m = plate(0); trail(d, curve((-.80, -.52), (-.05, -.62), (.40, .30)), .020, 0); d.stamp('top_mig17', at=(.40, .42), size=.42, turn=-18, metal=0); d.stamp('top_f16c', at=(-.18, -.34), size=.58, turn=-58, metal=1); return d
@card(GREEN)
def flow():
    d, m = plate(0); trail(d, [(.50 * C(a), .50 * Sn(a)) for a in np.radians(np.linspace(-24, 262, 60))], .030, 0); trail(d, [(.32 * C(a), .32 * Sn(a)) for a in np.radians(np.linspace(10, 250, 50))], .014, 0); a = rad(-34); d.stamp('top_f16c', at=(.48 * C(a), .48 * Sn(a)), size=.46, turn=-34 + 180, metal=1); return d
@card(RED)
def fury(): d, m = plate(); d.raise_(icon('fury', 1.60), .035, .045, **up); return d
@card(NAVY)
def mirror(): d, m = plate(0); trail(d, [(-.30, -.80), (-.30, .30)], .014, 0); trail(d, curve((-.12, -.80), (-.12, .04), (.34, .10)), .020, 1); d.stamp('top_mig21', at=(-.32, .36), size=.44, turn=0, metal=0); d.stamp('top_f16c', at=(.32, .08), size=.50, turn=-66, metal=1); return d
@card(VIOLET)
def eye():
    d, m = plate(); d.raise_(rect(0, .58, .13, .34, .03), .02, .02, **low_); d.raise_(rect(0, 0, 1.38, .82, .22), .045, .040, **up); w = rect(0, 0, 1.18, .62, .15); g = G((w > .5).astype(np.float32), 1.5); d.gx, d.gy = d.gx * (1 - g), d.gy * (1 - g); d.mo *= 1 - g; d.ro = lerp(d.ro, .30, g); d.ao *= 1 - .45 * g * ss(.10, 0, dist(w > .5)); d.en = lerp(d.en, .55, g); d.stamp('front_mig21', at=(.02, .02), size=.92, crop=w, metal=1, tilt=.95); return d
@card(NAVY)
def breath(): d, m = plate(); d.raise_(icon('breath', 1.62, 2.2), .030, .030, **low_); return d
@card(ORANGE)
def spare(): d, m = plate(); missile(d, -.16, .08, rad(58), 1.42, 0); d.raise_(line_text('+1', .36, -.44, .36, .05), .024, .022, **up); return d
SHOOT = """async ([map, e, P, W]) => { const t = await new Promise((ok, no) => new THREE.TextureLoader().load(map, ok, undefined, no)); t.flipY = false; t.needsUpdate = true; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
  const q = { s: P, a: 'silver', b: 'gold', e, r: 'n1' }; MINT.DATA.card_ = q; const O = MINT.make('card_', 0, 0, .1); O.done.catch(() => {}); O.m.uniforms.uMap.value = t; O.body.visible = true; O.coin.children[1].visible = false; O.coin.removeFromParent(); const sc = new THREE.Scene(); sc.add(O.coin); O.coin.rotation.set(-.16, .26, 0); O.coin.updateMatrixWorld(true);
  const cam = new THREE.PerspectiveCamera(16, 1, .1, 100), d = 1.98 / 2 / Math.tan(8 * PI / 180); cam.position.set(0, 0, d); cam.updateMatrixWorld(true); const e0 = MINT.E.value, v0 = MINT.V.value; MINT.E.value = 1; MINT.V.value = 0; MINT.sweep.value = 0; const rt = new THREE.WebGLRenderTarget(W, W, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), auto = renderer.autoClear; renderer.autoClear = true; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.render(sc, cam); const a = new Float32Array(W * W * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, W, a); renderer.setRenderTarget(null); renderer.autoClear = auto; rt.dispose(); MINT.E.value = e0; MINT.V.value = v0;
  const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }"""
if __name__ == '__main__':
    L = Lab(500, 300, False, dpr=1); L.open(); L.wait(400); L.ev('window.requestAnimationFrame = () => 0; 0'); L.wait(400); ids = L.ev('Object.keys(CARD_TEXT)'); assert set(ids) == set(D), set(ids) ^ set(D)
    ICONS = L.g.evaluate("""() => { const o = {}; for (const [k, q] of Object.entries(CARD_TEXT)) for (const w of [0, 2.2]) { const c = document.createElement('canvas'); c.width = c.height = 768; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 768, 768); x.scale(32, 32); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; const p = new Path2D(q[2]); w ? x.stroke(p) : x.fill(p); o[k + (w ? '' : '*')] = c.toDataURL('image/png').split(',')[1]; } return o; }""")
    T = Image.open(OUT).convert('RGBA') if sys.argv[1:] and os.path.exists(OUT) else Image.new('RGBA', (S * COLS, S * -(-len(ids) // COLS))); P = [round(round(float(v), 4) * 1000) for q in SQ for v in q]
    for i, k in enumerate(ids):
        if sys.argv[1:] and k not in sys.argv[1:]: continue
        f, en = D[k]; nn, ao, e, mo, ro = f().maps(512); b = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8); im = Image.fromarray(np.concatenate([np.stack([b(nn[..., 0] * .5 + .5), b(nn[..., 1] * .5 + .5), b(ao)], -1), np.stack([b(e), b(mo), b(ro)], -1)], 1)); buf = io.BytesIO(); im.save(buf, 'PNG')
        a = np.frombuffer(base64.b64decode(L.g.evaluate(SHOOT, ['data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode(), en, P, S * K])), np.float32).reshape(S * K, S * K, 4)[::-1]; al = np.clip(a[..., 3:], 0, 1); x = np.clip(a[..., :3], 0, 8) * 1.02; x = np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0, 1) ** (1 / 2.2); p = np.concatenate([x * al, al], -1).reshape(S, K, S, K, 4).mean((1, 3)); rgb = np.clip(p[..., :3] / np.maximum(p[..., 3:], 1e-4), 0, 1)
        T.paste(Image.fromarray((np.concatenate([rgb, p[..., 3:]], -1) * 255 + .5).astype(np.uint8), 'RGBA'), (i % COLS * S, i // COLS * S)); print(k, end=' ', flush=True)
    T.save(OUT, quality=84, method=6, alpha_quality=90); print('\ncards.webp', T.size, os.path.getsize(OUT) // 1024, 'KB', 'errors', L.errs[:3]); L.close()
