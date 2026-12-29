"""실제 시간으로 돌리며 소리를 녹음한다. 음악과 전체를 따로"""
import sys, base64
from bal import *
kind=sys.argv[1]; secs=float(sys.argv[2]); tag=sys.argv[3]; at=sys.argv[4] if len(sys.argv)>4 else ''
L=Lab(8130,'?1950'); L.ready(t=200000); L.ev(AUTO); L.ev(HUMAN, KIND[kind]); L.ev("() => { renderer.render = () => {}; }")
L.g.mouse.click(420,300); L.g.wait_for_timeout(300)
print(L.ev("() => [typeof ac, ac && ac.state, Object.keys(SCORE.S.buf), SCENE.S.state]"))
L.ev("""() => { window.REC2 = {}; const mk = (name, node) => { const d = ac.createMediaStreamDestination(); node.connect(d); const r = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 128000 }), C = []; r.ondataavailable = e => C.push(e.data); r.start(500); REC2[name] = { r, C, t: ac.currentTime }; }; mk('all', bus.out); const w = setInterval(() => { if (SCORE.S.bus) { clearInterval(w); mk('music', SCORE.S.bus); } }, 5); window.EV = []; const p0 = SCORE.play; let lb = '', lc = ''; setInterval(() => { const P = fight?.play; if (P && P.beat !== lb) { EV.push([+(ac.currentTime).toFixed(2), 'beat', P.beat]); lb = P.beat; } if (SCORE.S.cur !== lc) { EV.push([+(ac.currentTime).toFixed(2), 'tune', SCORE.S.cur, +SCORE.S.t0.toFixed(2)]); lc = SCORE.S.cur; } }, 16); window.FR = 0; const f = () => { FR++; requestAnimationFrame(f); }; f(); }""")
import os
if os.environ.get('NOTUNE'): L.ev('() => { prefs.tune = false; SCORE.stop(.05); }')
if at: L.ev(f"() => SCENE.again('{at}')")
t0=time.time(); L.g.wait_for_timeout(int(secs*1000)); dt=time.time()-t0
print('fps', round(L.ev('() => FR')/dt), L.ev("() => [fight.play.beat, SCENE.S.state, bus.duck, ac.state]"))
for e in L.ev("() => EV"): print(e)
for n in ('all','music'):
    b=L.ev("async n => { const q = REC2[n]; if (!q) return ''; await new Promise(r => { q.r.onstop = r; q.r.stop(); }); const u = new Uint8Array(await new Blob(q.C).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }", n); open(f'work/snd/{tag}_{n}.webm','wb').write(base64.b64decode(b)); print(n, len(b)*3//4//1024, 'KB')
print(L.errs[:3]); L.close()
