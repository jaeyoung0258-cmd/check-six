"""임무를 실제 시간으로 돌리며 전체, 목소리, 음악을 따로 녹음해서 크기를 견준다.  python3 mixear.py 임무 줄 구간 초 이름"""
import sys, os, base64, subprocess; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *; import mis, numpy as np
m, i, p = map(int, sys.argv[1:4]); secs = float(sys.argv[4]); tag = sys.argv[5]; O = '/home/claude/work/snd/'
L = Lab(8130, '?1950&test', w=640, h=300, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(300000); L.ready(t=300000); L.ev(mis.BOT, mis.KIND['good']); L.ev("() => { post.draw = () => {}; }"); L.g.mouse.click(420, 200); L.g.wait_for_timeout(500)
L.ev("""() => { window.REC2 = {}; const mk = (name, node) => { const d = ac.createMediaStreamDestination(); node.connect(d); const r = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 128000 }), C = []; r.ondataavailable = e => C.push(e.data); r.start(500); REC2[name] = { r, C }; }; mk('all', bus.out); mk('talk', bus.talk); mk('sfx', bus.hood); const w = setInterval(() => { if (SCORE.S.bus) { clearInterval(w); mk('music', SCORE.S.bus); } }, 5); }""")
L.ev("([m, i, p]) => TOUR.start(m, i, p)", [m, i, p]); L.g.wait_for_timeout(int(secs * 1000)); print(L.ev("() => [ac.state, prefs.vt, prefs.vf, prefs.vm, COMM.S.buf ? Object.keys(COMM.S.buf) : 0]"), L.errs[:3]); D = {}
for n in ('all', 'talk', 'sfx', 'music'):
    b = L.ev("async n => { const q = REC2[n]; if (!q) return ''; await new Promise(r => { q.r.onstop = r; q.r.stop(); }); const u = new Uint8Array(await new Blob(q.C).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }", n)
    if not b: continue
    open(f'{O}{tag}_{n}.webm', 'wb').write(base64.b64decode(b)); r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{O}{tag}_{n}.webm', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout; D[n] = np.frombuffer(r, 'f4')
L.close(); N = 1600; E = {k: 20 * np.log10(np.sqrt((v[:len(v) // N * N].reshape(-1, N) ** 2).mean(1)) + 1e-7) for k, v in D.items()}; m_ = min(len(v) for v in E.values()); T = E['talk'][:m_] > -48
print('말하는 동안', round(T.mean() * m_ / 10, 1), '초'); [print(k, '말할 때', round(float(np.median(v[:m_][T])), 1), ' 말 없을 때', round(float(np.median(v[:m_][~T])), 1), ' 최고', round(float(v.max()), 1)) for k, v in E.items()]
