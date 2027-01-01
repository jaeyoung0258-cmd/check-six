"""실제 시간으로 끝까지 돌리며 소리를 받아 적고, 장면이 바뀐 시각과 같이 그린다"""
import sys, base64, subprocess, json; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
import numpy as np
from scipy.signal import stft
from PIL import Image, ImageDraw
secs = float(sys.argv[1]) if len(sys.argv) > 1 else 84; order = sys.argv[2] if len(sys.argv) > 2 else ''
L = Lab(8130, '?1950', ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=200000); L.ev(BOT, {}); L.g.wait_for_function("() => CODA.S.ready", timeout=300000); L.ev("() => { renderer.render = () => {}; }")
L.g.mouse.click(10, 10); L.g.wait_for_timeout(200)
L.ev("""() => { wake(); window.REC2 = {}; const d = ac.createMediaStreamDestination(); bus.out.connect(d); const r = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000 }), C = []; r.ondataavailable = e => C.push(e.data); r.start(500); REC2.all = { r, C, t: ac.currentTime }; window.EV = []; let l = ''; setInterval(() => { const P = fight?.play, k = CODA.S.on ? CODA.id : SCENE.S.state === 'end' ? 'end' : P?.beat; if (k !== l) { EV.push([+(ac.currentTime - REC2.all.t).toFixed(3), k]); l = k; } }, 8); window.FR = 0; const f = () => { FR++; requestAnimationFrame(f); }; f(); }""")
if order: L.ev("o => { SCENE.start(); SCENE.again('last'); setTimeout(() => { SCENE.S.state = 'coda'; CODA.begin(o.split(',')); }, 300); }", order)
else: L.ev("() => { SCENE.open(); document.getElementById('ffLast').click(); }")
L.ev("() => { window.ROCK = setInterval(() => { if (CODA.id === 'home' && CODA.S.t > 4) document.getElementById('ffRock')?.dispatchEvent(new PointerEvent('pointerdown')); }, 200); }")
t0 = time.time(); L.g.wait_for_timeout(int(secs * 1000)); print('fps', round(L.ev('() => FR') / (time.time() - t0)), L.ev("() => [ac.state, sndHas('e_mig15','lo'), sndHas('e_mig15','pass'), Object.keys(FOLEY.S.buf).length]")); EV = L.ev("() => EV"); print(EV)
b = L.ev("async n => { const q = REC2[n]; await new Promise(r => { q.r.onstop = r; q.r.stop(); }); const u = new Uint8Array(await new Blob(q.C).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }", 'all'); open('/home/claude/work/out/ear.webm', 'wb').write(base64.b64decode(b)); print(L.errs[:3]); L.close()
SR = 24000; d = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '/home/claude/work/out/ear.webm', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32); T = len(d) / SR
f, t, Z = stft(d, SR, nperseg=1024, noverlap=512); S = np.clip((20 * np.log10(np.abs(Z) + 1e-7) + 105) / 75, 0, 1)[::-1]
W = 1800; im = Image.new('L', (W, 470)); im.paste(Image.fromarray((S * 255).astype(np.uint8)).resize((W, 300)), (0, 150)); g = ImageDraw.Draw(im); n = len(d) // W; rms = np.sqrt((d[:n * W].reshape(W, n) ** 2).mean(1)); db = np.clip((20 * np.log10(rms + 1e-6) + 60) / 60, 0, 1); pk = np.abs(d[:n * W].reshape(W, n)).max(1)
for i in range(W): g.line([(i, 140), (i, 140 - db[i] * 130)], fill=150)
for a, k in EV: x = int(a / T * W); g.line([(x, 0), (x, 470)], fill=255); g.text((x + 3, 2), f'{k} {a:.1f}', fill=255)
im.save('/home/claude/work/out/ear.png'); 
for i, (a, k) in enumerate(EV): e = EV[i + 1][0] if i + 1 < len(EV) else T; q = d[int(a * SR):int(e * SR)]; print(f'{k:8s} {a:6.2f}-{e:6.2f} rms {20*np.log10(np.sqrt((q*q).mean())+1e-9):6.1f} dB peak {np.abs(q).max() if len(q) else 0:.2f}')
