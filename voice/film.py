"""게임을 한 장씩 그려 영상 조각 하나를 만든다.  film.py '[시작초, 끝초, 번호]'  voice/film.json {game 커밋, stage [임무, 줄, 구간], w, h, dpr, gfx, fps, from, to, parts}
  여러 대가 나누어 그려도 같은 장면이 되게 난수와 시계를 고정한다"""
import json, os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '..', 'game'); sys.path.insert(0, os.path.join(GAME, 'tools', 'test', 'fifty')); OUT = os.path.join(HERE, '..', 'film_out'); os.makedirs(OUT, exist_ok=True); os.environ['CS_OUT'] = OUT + '/'
from lab2 import *; import mis
q = json.load(open(os.path.join(HERE, 'film.json'), encoding='utf8')); a, b, no = json.loads(sys.argv[1]); fps = q.get('fps', 24)
L = Lab(8130, '?1950&test', w=q.get('w', 844), h=q.get('h', 390), dpr=q.get('dpr', 1.5), ios=True, ls={'check-six-1950': {'gfx': str(q.get('gfx', 2))}}); g = L.g; g.set_default_timeout(900000); L.ready(t=600000); L.hold()
L.ev("() => { let s = 1950; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const sim = Math.random; let q = 7; const art = () => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, D0 = post.draw.bind(post); window.R0 = (...a) => { Math.random = art; try { return D0(...a); } finally { Math.random = sim; } }; window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }")
L.ev(mis.BOT, mis.KIND['good']); L.ev(q.get('js') or '() => 0'); L.step(2)
L.ev("""() => { window.EV = []; window.CK = 0; const st = COMM.step; let last = null, shot = 0; COMM.step = dt => { st(dt); CK += dt; const c = COMM.cur; if (c !== last) { if (c) EV.push([+CK.toFixed(3), c.id, +c.T.toFixed(3)]); last = c; } const sh = WAR.S.shot ? 1 : 0; if (sh !== shot) { shot = sh; EV.push([+CK.toFixed(3), sh ? '화면' : '되돌림']); } }; const z = WAR.stun; WAR.stun = T => { EV.push([+CK.toFixed(3), '맞음']); z(T); }; }""")
L.ev("([m, i, p]) => TOUR.start(m, i, p)", q['stage']); S = 5; i0, i1 = round(a * fps), round(b * fps)      # 한 장에 1/120초씩 다섯 번. 24장이면 120 으로 나뉜다
for k in range(0, i0, 24): L.step(S * min(24, i0 - k), fps * S)
t0 = time.time(); print('도착', a, L.errs[:2], flush=True); L.ev("() => draw_(false)")
for i in range(i0, i1):
    L.step(S - 1, fps * S); L.ev("() => draw_(true)"); L.step(1, fps * S); g.screenshot(path=f'{OUT}/f_{i - i0:05d}.jpg', type='jpeg', quality=95); L.ev("() => draw_(false)")
    if (i - i0) % 20 == 19: print(i, round((time.time() - t0) / (i - i0 + 1), 2), '초/장', L.errs[:2], flush=True)
json.dump(L.ev("() => EV"), open(f'{OUT}/ev_{no:02d}.json', 'w'), ensure_ascii=False); L.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(fps), '-i', f'{OUT}/f_%05d.jpg', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', f'{OUT}/v_{no:02d}.mp4'], check=True)
for f in os.listdir(OUT):
    if f.startswith('f_') or f.endswith('.jpg'): os.remove(os.path.join(OUT, f))
