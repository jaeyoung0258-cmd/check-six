"""승호리에서 덕수가 대신 맞는 장면을 게임 시계로 돌리며 찍는다. 말과 화면이 바뀌는 때도 적는다
  python3 reel4.py 끝초 간격 [시작초] [이름] [gfx] [배율]   (간격 0 이면 그림 없이 빨리)
  환경 변수 JS 시작하기 전에 돌릴 코드, COLS 한 줄에 놓을 그림 수, W 그림 하나의 너비, EACH=1 이면 한 장씩도 남긴다"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *; import mis
a = sys.argv; cap = float(a[1]); every = float(a[2]) if len(a) > 2 else 0; frm = float(a[3]) if len(a) > 3 else 0; tag = a[4] if len(a) > 4 else 'r4'; gfx = a[5] if len(a) > 5 else '1'; dpr = float(a[6]) if len(a) > 6 else 1
L = Lab(int(os.environ.get('PORT', 8130)), '?1950&test', w=844, h=390, dpr=dpr, ios=True, ls={'check-six-1950': {'gfx': gfx}}); g = L.g; g.set_default_timeout(600000); L.ready(t=600000); L.hold()
L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT, mis.KIND['good']); L.step(2)
L.ev("""() => { window.EV = []; window.CK = 0; const st = COMM.step; let last = null, shot = 0; COMM.step = dt => { st(dt); CK += dt; const c = COMM.cur; if (c !== last) { if (c) EV.push([+CK.toFixed(2), c.id, +c.T.toFixed(2)]); last = c; } const sh = WAR.S.shot ? 1 : 0; if (sh !== shot) { shot = sh; EV.push([+CK.toFixed(2), sh ? '화면' : '되돌림']); } }; const z = WAR.stun; WAR.stun = T => { EV.push([+CK.toFixed(2), '맞음']); z(T); }; const p = WAR.press; WAR.press = id => { EV.push([+CK.toFixed(2), '누름 ' + id]); p(id); }; }""")
if os.environ.get('JS'): L.ev(os.environ['JS'])
t0 = time.time(); L.ev("([m, i, p]) => TOUR.start(m, i, p)", [4, 2, 1]); g.wait_for_function("() => fight && WAR.S.on"); print('준비', round(time.time() - t0, 1), flush=True)
WHERE = """() => { const w = fight, r = (v, n = 0) => +v.toFixed(n), q = o => o && o.alive && !o.sunk ? { at: WAR.rel(w.me, o).map(v => r(v)), h: r(o.pos[1] - groundAt(o.pos[0], o.pos[2])), V: r(o.V) } : 0, S = w ? spot(w.ds.pos) : 0; return { ck: +CK.toFixed(2), me: [r(w.me.pos[1]), r(w.me.pos[1] - groundAt(w.me.pos[0], w.me.pos[2]))], ds: q(w.ds), red: q(w.red), cam: r(len(sub(view.pos, w.ds.pos))), fov: r(view.fov || 0, 1) }; }"""
t = 0; P = []; nxt = frm
while t < cap:
    L.step(3, 60); t += .05
    if every and t >= nxt - 1e-6:
        L.ev("() => draw_(true)"); L.step(1, 60); t += 1 / 60; P.append((round(t, 2), L.shot(f'{tag}_{len(P):03d}', 90), L.ev(WHERE))); L.ev("() => draw_(false)"); nxt += every
    if L.errs: print('오류', L.errs[:3]); break
    if not L.ev("() => WAR.S.on"): break
E = L.ev("() => EV"); print('끝', round(t, 1), L.errs[:3]); print(E)
if os.environ.get('WHERE'): [print(a_, json.dumps(c, ensure_ascii=False)) for a_, _, c in P]
json.dump(E, open(f'{L.out}{tag}.json', 'w'), ensure_ascii=False); L.close()
if P:
    from PIL import Image, ImageDraw
    cols = int(os.environ.get('COLS', 4)); w = int(os.environ.get('W', 480)); im = [Image.open(p).convert('RGB') for _, p, _ in P]; h = round(w * im[0].height / im[0].width); n = -(-len(im) // cols); S = Image.new('RGB', (w * cols, h * n)); D = ImageDraw.Draw(S)
    for i, (q, x) in enumerate(zip(P, im)): S.paste(x.resize((w, h), Image.LANCZOS), ((i % cols) * w, (i // cols) * h)); D.text(((i % cols) * w + 5, (i // cols) * h + 4), f'{q[2]["ck"]:.1f}', fill=(255, 230, 60))
    S.save(f'{L.out}{tag}.jpg', quality=86); print(f'{L.out}{tag}.jpg', len(P), '장')
    if not os.environ.get('EACH'): [os.remove(p) for _, p, _ in P]
