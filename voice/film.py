"""게임을 한 장씩 그려 영상 조각 하나를 만든다.  film.py '[시작초, 끝초, 번호]'  voice/film.json {game 커밋, stage [임무, 줄, 구간], w, h, dpr, gfx, fps, from, to, parts}
  여러 대가 나누어 그려도 이어지게 난수와 시계를 고정하고, 그림에 드는 난수는 따로 뽑는다. 먼저 한 번 돌려서 파일을 다 받은 뒤 처음부터 다시 시작한다. 이어 붙일 때 맞춰 보려고 첫 장과 끝 장의 자리를 pos_*.json 에 적는다"""
import json, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.environ.get('GAME') or os.path.join(HERE, '..', 'game'); sys.path.insert(0, os.path.join(GAME, 'tools', 'test', 'fifty')); OUT = os.environ.get('FILM_OUT') or os.path.join(HERE, '..', 'film_out'); os.makedirs(OUT, exist_ok=True); os.environ['CS_OUT'] = OUT + '/'
from lab2 import *; import mis
q = json.load(open(os.path.join(HERE, 'film.json'), encoding='utf8')); a, b, no = json.loads(sys.argv[1]); fps = q.get('fps', 24)
L = Lab(int(os.environ.get('PORT') or 8130), '?1950&test', w=q.get('w', 844), h=q.get('h', 390), dpr=q.get('dpr', 1.5), ios=True, ls={'check-six-1950': {'gfx': str(q.get('gfx', 2))}}); g = L.g; g.set_default_timeout(900000); L.ready(t=600000); L.hold()
L.ev("""() => { const roll = v => { let s = v; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; window.NR_ = (window.NR_ || 0) + 1; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.to = v => { s = v; }; return f; };
 const sim = roll(1950), art = roll(7), D0 = post.draw.bind(post); window.seed_ = (k = 0) => { sim.to(1950 + k * 977); art.to(7 + k * 131); window.NR_ = 0; }; Math.random = sim; window.R0 = (...a) => { const n = NR_; Math.random = art; try { return D0(...a); } finally { Math.random = sim; window.NR_ = n; } };
 window.draw_ = on => { post.draw = on ? R0 : () => { scene.updateMatrixWorld(); camera.updateMatrixWorld(); }; }; draw_(false); prefs.loud = false; if (ac) try { ac.suspend(); } catch {} performance.now = () => window.__now; Date.now = () => 1.75e12 + window.__now; }""")
L.ev(mis.BOT, mis.KIND['good']); L.ev(q.get('js') or '() => 0'); L.step(2); go = lambda: (L.ev("() => { seed_(); if (window.fight) fight.t = 99; }"), L.ev("([m, i, p]) => TOUR.start(m, i, p)", q['stage']), g.wait_for_function("() => fight && fight.t === 0 && WAR.S.on", timeout=120000, polling=200), g.wait_for_timeout(500), L.ev("() => { lag = STEP * .25; clock = 0; view.shake = 0; Object.assign(BOT, { t: 0, plan: null, flick: null, ring: null, moves: 0, flicks: 0, seenB: {}, pressed: [] }); seed_(); }"))
go(); [(L.step(120, 120), g.wait_for_timeout(700)) for _ in range(4)]; g.wait_for_timeout(5000); go(); L.step(120, 120); g.wait_for_timeout(1500)
L.ev("""() => { window.EV = []; window.CK = -1; const st = COMM.step; let last = null, shot = 0; window.TRC_ = []; let n_ = 0; COMM.step = dt => { st(dt); CK += dt; if (n_++ % 30 === 0) TRC_.push([n_ - 1, NR_, fight?.me?.pos[0], fight?.t]); const c = COMM.cur; if (c !== last) { if (c) EV.push([+CK.toFixed(3), c.id, +c.T.toFixed(3)]); last = c; } const sh = WAR.S.shot ? 1 : 0; if (sh !== shot) { shot = sh; EV.push([+CK.toFixed(3), sh ? '화면' : '되돌림']); } }; const z = WAR.stun; WAR.stun = T => { EV.push([+CK.toFixed(3), '맞음']); z(T); }; }""")
POS = "() => { const w = fight, r = v => +v.toFixed(3); return { n: NR_, me: w.me.pos.map(r), cam: [camera.position.x, camera.position.y, camera.position.z].map(r), red: w.red?.pos.map(r), ds: w.ds?.pos.map(r) }; }"
go(); L.ev("() => { CK = 0; EV.length = TRC_.length = 0; window.FRM = 0; }"); S = round(120 / fps); i0, i1 = round(a * fps), round(b * fps); pre = min(i0, q.get('pre', 5))      # 한 장에 1/120초씩. 초당 24장이면 다섯 번, 30장이면 네 번
# 1초마다 난수를 그 초의 씨로 다시 맞춘다. 어디서 몇 번 더 뽑았든 거기서 다시 같아진다
L.ev("([S, hz, fps]) => { window.frames_ = (n, on) => { for (let i = 0; i < n; i++) { if (FRM % fps === 0) seed_(FRM / fps); FRM++; step_(S - 1, hz); if (on) draw_(true); step_(1, hz); if (on) draw_(false); } }; }", [S, fps * S, fps])
for k in range(0, i0 - pre, 24): L.ev("n => frames_(n, false)", min(24, i0 - pre - k))
one = lambda: L.ev("() => frames_(1, true)")
t0 = time.time(); [one() for _ in range(pre)]; P = [L.ev(POS)]; print('도착', a, P[0], L.errs[:2], flush=True)
for i in range(i0, i1):
    one(); g.screenshot(path=f'{OUT}/f_{i - i0:05d}.jpg', type='jpeg', quality=95)
    if (i - i0) % 20 == 19: print(i, round((time.time() - t0) / (i - i0 + 1), 2), '초/장', L.errs[:2], flush=True)
P.append(L.ev(POS)); P.append(L.ev('() => TRC_')); json.dump(P, open(f'{OUT}/pos_{no:02d}.json', 'w')); json.dump(L.ev("() => EV"), open(f'{OUT}/ev_{no:02d}.json', 'w'), ensure_ascii=False); L.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(fps), '-i', f'{OUT}/f_%05d.jpg', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', f'{OUT}/v_{no:02d}.mp4'], check=True)
for f in os.listdir(OUT):
    if f.startswith('f_') or f.endswith('.jpg'): os.remove(os.path.join(OUT, f))
