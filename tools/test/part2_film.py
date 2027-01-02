"""2편의 한 대목을 소리까지 넣은 영상으로 만든다. 그림 한 장만큼 소리를 흘리고, 소리를 멈춰 둔 채 그림을 그린다. 그래서 그리는 데 얼마가 걸려도 소리와 그림이 어긋나지 않는다
  python3 tools/test/part2_film.py 이름 '{"mis": 101, "from": 0, "to": 30}'      → CS_OUT/이름.mp4, 이름.wav, 이름.json(말마다의 때와 크기)
    part 나는 부분부터 시작할 때의 구간(없으면 여는 장면부터)   kind 자동 조종의 솜씨   from, to 시작하고 몇 초부터 몇 초까지   fps, w, h, dpr, gfx   draw 0 이면 그리지 않고 소리만(실제 빠르기)   js 시작하기 전에 할 일
  끝나면 말이 뒤의 소리에 묻히는 줄(low dB 아래)을 적는다"""
import base64, json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from part2 import BOT, DRAW, INFO, KIND, Lab
import numpy as np
REC = """async () => {
  const src = `registerProcessor('reel', class extends AudioWorkletProcessor { constructor() { super(); this.q = []; } process(I) { const m = 128, o = new Float32Array(m * 4); [[0, 0], [0, 1], [1, 0], [2, 0]].forEach(([i, c], k) => { const x = I[i][c] || (c ? I[i][0] : null); if (x) o.set(x, k * m); }); this.q.push(o); if (this.q.length >= 40) { this.port.postMessage([currentFrame, this.q]); this.q = []; } return true; } });`;
  wake(); for (let i = 0; i < 80 && !ac; i++) await new Promise(r => setTimeout(r, 50)); await ac.resume(); await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); const n = new AudioWorkletNode(ac, 'reel', { numberOfInputs: 3, numberOfOutputs: 1 }), bed = ac.createGain(); bed.gain.value = .38; bus.hood.connect(bed); [bus.out, bus.talk, bed].forEach((s, i) => s.connect(n, 0, i)); n.connect(ac.destination);
  window.PCM = []; n.port.onmessage = e => { const [f, q] = e.data; q.forEach((o, i) => PCM.push([f - (q.length - 1 - i) * 128, o])); }; window.WORDS = []; let last = null; const st = COMM.step; COMM.step = dt => { st(dt); const c = COMM.S.cur; if (c !== last) { const t = +ac.currentTime.toFixed(3); if (last && WORDS.length) WORDS.at(-1).b = t; if (c) WORDS.push({ a: t, b: 0, who: c.who, s: c.s, id: c.id || '' }); last = c; } };
  { const D = post.draw; window.DRAW = true; post.draw = (...a) => { window.LAST_ = a; }; window.LAST_ = null; window.paint_ = () => window.LAST_ && D.apply(post, window.LAST_); }
  /* 그림 한 장. 소리를 흘리며 계산하고, 그 장의 끝에서 소리를 멈춘다. 바퀴 덮개처럼 화면에 바로 그리는 장면에서는 LAST_ 가 비어 있어서 덮어 그리지 않는다 */
  window.frame_ = async (T, n, hz) => { window.LAST_ = null; await ac.resume(); step_(n, hz); while (ac.currentTime < T) await new Promise(r => setTimeout(r, 2)); await ac.suspend(); return ac.currentTime; };
  window.run_ = async (sec, hz = 60) => { await ac.resume(); const t0 = ac.currentTime; let n = 0; while (ac.currentTime - t0 < sec) { const k = Math.floor((ac.currentTime - t0) * hz) - n; if (k > 0) { step_(Math.min(k, 12), hz); n += k; } await new Promise(r => setTimeout(r, 6)); } return n; };
}"""
if __name__ == '__main__':
    name, q = sys.argv[1], {'mis': 101, 'part': None, 'kind': 'good', 'from': 0, 'to': 30, 'fps': 15, 'w': 844, 'h': 390, 'dpr': 1, 'gfx': 2, 'draw': 1, 'low': 7, 'js': '', 'skip': 0, **json.loads(sys.argv[2] if len(sys.argv) > 2 else '{}')}; t0 = time.time(); fps = q['fps']
    L = Lab(8130, '?1975', w=q['w'], h=q['h'], dpr=q['dpr'], ios=True, ls={'check-six-1975': {'gfx': str(q['gfx'])}}); g = L.g; g.set_default_timeout(400000); L.ready(t=300000); L.ev("() => new Promise(r => { const t = setInterval(() => { if (SCENE.S.state === 'cover' && WAR.S.on && !SCENE.S.dark) { clearInterval(t); r(); } }, 200); })"); L.hold(); L.ev(BOT, KIND[q['kind']]); g.mouse.click(420, 30); L.ev(REC); q['js'] and L.ev(q['js'])
    L.ev("([m, p]) => TOUR.start(m, p == null ? 0 : TOUR2.flyAt(m), p || 0)", [q['mis'], q['part']]); g.wait_for_timeout(1500); L.ev("() => Promise.all(['two', 'clk', 'm' + TOUR.S.id].map(k => COMM.load(k)))")
    if q['from']: L.ev("s => run_(s)", q['from'])
    L.ev("() => { window.CUT = ac.currentTime; }"); print('준비', round(time.time() - t0, 1), L.errs[:2], flush=True); N = round((q['to'] - q['from']) * fps); d = f"{L.out}{name}_f"; os.makedirs(d, exist_ok=True)
    if q['draw']:
        for i in range(N):
            L.ev("async ([i, fps, n, hz]) => { await frame_(CUT + (i + 1) / fps, n, hz); paint_(); }", [i, fps, round(60 / fps), 60]); g.screenshot(path=f'{d}/{i:05d}.jpg', type='jpeg', quality=93)
            if i % 60 == 59: print(i + 1, '/', N, round((time.time() - t0) / (i + 1), 2), '초/장', L.ev(INFO)['say'] if 'say' in L.ev(INFO) else '', L.errs[:2], flush=True)
    else: L.ev("s => run_(s)", q['to'] - q['from'])
    L.ev("async () => { await ac.resume(); await new Promise(r => setTimeout(r, 300)); await ac.suspend(); await new Promise(r => setTimeout(r, 100)); }"); sr, cut, W = L.ev("() => [ac.sampleRate, CUT, WORDS]")
    X = L.ev("""() => { const a = Math.round(CUT * ac.sampleRate), P = PCM.filter(p => p[0] + 128 > a), n = P.length ? P.at(-1)[0] + 128 - P[0][0] : 0, O = new Float32Array(n * 4); P.forEach(([f, o]) => { for (let k = 0; k < 4; k++) O.set(o.subarray(k * 128, k * 128 + 128), k * n + f - P[0][0]); }); const u = new Uint8Array(O.buffer), Z = []; for (let i = 0; i < u.length; i += 32768) Z.push(String.fromCharCode(...u.subarray(i, i + 32768))); return btoa(Z.join('')); }"""); L.close()
    x = np.frombuffer(base64.b64decode(X), 'f4').reshape(4, -1); n = int((q['to'] - q['from']) * sr); x = x[:, :n]; import soundfile as sf; sf.write(f'{L.out}{name}.wav', x[:2].T, int(sr)); db = lambda v: 20 * np.log10(np.sqrt((v ** 2).mean()) + 1e-9); O = []
    for w in W:
        a, b = int((w['a'] - cut) * sr), int(((w['b'] or w['a'] + 3) - cut) * sr)
        if a < 0 or b > n or b - a < sr * .2: continue
        t, k = x[2, a:b], x[3, a:b]; m = int(sr * .05); E = np.array([np.sqrt((t[i:i + m] ** 2).mean()) for i in range(0, len(t) - m, m)]); on = np.repeat(E > E.max() * .25, m); v, z = db(t[:len(on)][on]) if E.max() > 1e-4 else -99, db(k[:len(on)][on]) if on.any() else -99; O.append({**w, 'a': round(w['a'] - cut, 2), 'b': round(b / sr, 2), 'v': round(float(v), 1), 'n': round(float(z), 1)})
        if v < -60: print('  소리 없는 말', w['who'], w['s'])
        elif v - z < q['low']: print(f"  묻힌 말 {v:.0f} 뒤 {z:.0f}  {w['who']} {w['s']}")
    json.dump(O, open(f'{L.out}{name}.json', 'w', encoding='utf8'), ensure_ascii=False, indent=0); S = sorted(w['v'] - w['n'] for w in O if w['v'] > -60); print('말', len(O), '차이 가운데값', S[len(S) // 2] if S else '', '가장 큰 소리', round(float(np.abs(x[:2]).max()), 2), L.errs[:3])
    if q['draw']: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(fps), '-i', f'{d}/%05d.jpg', '-i', f'{L.out}{name}.wav', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', f'{L.out}{name}.mp4'], check=True); [os.remove(os.path.join(d, f)) for f in os.listdir(d)]; os.rmdir(d)
    print('끝', round(time.time() - t0), '초')
