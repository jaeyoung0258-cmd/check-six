#!/usr/bin/env python3
"""一覧と知らせに使う小さな絵 medals.webp。勲章の実物(mint.js)をそのまま撮って、MDL(medals.js)の順に横へ6つずつ並べる

  python3 tools/test/serve.py 8130 . &
  python3 tools/mint/sheet.py
"""
import base64, os, sys, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../test'); from lab import Lab
W, H, K, COLS = 176, 220, 4, 6; OUT = HERE + '/../../medals.webp'
JS = """async ([id, W, H]) => { const O = MINT.make(id, 0, 0, .46); await O.done; const sc = new THREE.Scene(); sc.add(O.g); O.coin.rotation.set(-.10, .30, 0); O.g.updateMatrixWorld(true);
  const cam = new THREE.PerspectiveCamera(14, W / H, .1, 100), hgt = 2.62, d = hgt / 2 / Math.tan(7 * PI / 180); cam.position.set(0, .315, d); cam.updateMatrixWorld(true); const e = MINT.E.value, v = MINT.V.value; MINT.E.value = 1; MINT.V.value = 0; MINT.sweep.value = 0;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), keep = renderer.getRenderTarget(), auto = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.autoClear = true; renderer.setClearColor(0, 0); renderer.setRenderTarget(rt); renderer.render(sc, cam); const a = new Float32Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, a); renderer.setRenderTarget(keep); renderer.autoClear = auto; renderer.setClearColor(cc, ca); rt.dispose(); O.free(); MINT.E.value = e; MINT.V.value = v;
  const u = new Uint8Array(new Float32Array(a).buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); }"""
L = Lab(500, 300, False, dpr=1); L.open(); L.ev("(() => { const r = renderer.render.bind(renderer); renderer.render = (...a) => renderer.getRenderTarget() ? r(...a) : undefined; })(); 0"); ids = L.ev('MDL'); S = Image.new('RGBA', (W * COLS, H * -(-len(ids) // COLS)))
for i, k in enumerate(ids):
    a = np.frombuffer(base64.b64decode(L.g.evaluate(JS, [k, W * K, H * K])), np.float32).reshape(H * K, W * K, 4)[::-1]; al = np.clip(a[..., 3:], 0, 1); x = np.clip(a[..., :3], 0, 8) * 1.02; x = np.clip((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0, 1) ** (1 / 2.2); p = np.concatenate([x * al, al], -1).reshape(H, K, W, K, 4).mean((1, 3)); rgb = np.clip(p[..., :3] / np.maximum(p[..., 3:], 1e-4), 0, 1)
    S.paste(Image.fromarray((np.concatenate([rgb, p[..., 3:]], -1) * 255 + .5).astype(np.uint8), 'RGBA'), (i % COLS * W, i // COLS * H))
S.save(OUT, quality=86, method=6, alpha_quality=90); print('medals.webp', S.size, os.path.getsize(OUT) // 1024, 'KB', 'errors', L.errs[:3]); L.close()
