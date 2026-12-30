"""영사실과 형의 필름에 쓸 짧은 필름 세 통을, 게임을 실제로 날려서 찍는다. python3 filmbake.py 418|112|115 [솜씨]
   418  1944년 4월 18일. 1번 임무, 형이 날개를 두 번 흔드는 데       112  1952년 1월 12일. 4번 임무, 끼어든 무스탕이 맞는 데(미그의 사진총)
   115  1952년 1월 15일. 5번 임무의 필름
   흑백 288×216, 1초에 16장, 가로 12장씩 -> war/f_*.webp"""
import sys, os, io, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *; from PIL import Image; import numpy as np
k = sys.argv[1]; kind = sys.argv[2] if len(sys.argv) > 2 else 'good'; CW, CH, COLS = 288, 216, 12
L = Lab(8130, '?1950', w=800, h=600, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '2'}}); g = L.g; g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; draw_(false); }"); F = []
def roll(n, lead):      # 필름의 lead 초부터 n 장
    L.ev("() => { for (const e of document.querySelectorAll('body > *:not(canvas):not(script)')) if (!e.querySelector?.('canvas')) e.style.opacity = 0; CODA.SHOTS.film.look = CODA.SHOTS.gun.look = null; window.drawHud = () => {}; drawHud = () => {}; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }"); 
    L.ev("t => { const f = CODA.S; f.t = Math.max(f.t, t); WAR.S.tags = []; WAR.S.tip = null; }", lead)
    for i in range(n):
        L.ev("() => { draw_(false); window.HIT_?.(); }"); L.step(2, 48); L.ev("() => draw_(true)"); L.step(1, 48); im = Image.open(io.BytesIO(g.screenshot(type='png'))).convert('RGB'); w, h = im.size; q = 1 / 1.1; im = im.crop((round(w * (1 - q) / 2), round(h * (1 - q) / 2), round(w * (1 + q) / 2), round(h * (1 + q) / 2))).resize((CW, CH), Image.LANCZOS); a = np.asarray(im, np.float32) @ np.array([.42, .50, .08], np.float32); F.append(a.astype(np.uint8))
        if L.ev("() => CODA.id") not in ('film', 'gun'): print('끝남', i); F.pop(); break
if k == '418':
    L.ev(mis.BOT, mis.KIND[kind]); L.step(2); L.ev("() => TOUR.start(1, 0, 0)"); t = 0
    while t < 120 and L.ev("() => WAR.S.n") < 1: L.step(15, 60); t += .25
    print('흔든 뒤', t); L.ev("() => { WAR.keepFilm(4.9, fight.foe); CODA.begin(['gun'], () => {}); }"); roll(74, .62)
elif k == '112':
    # 배치를 정해 놓고 찍는다. 미그의 눈으로, 앞의 무스탕을 겨누는데 왼쪽에서 다른 무스탕이 미끄러져 들어와 대신 맞는다
    L.step(2); L.ev("() => { TOUR.start(4, 1, 1); }"); L.g.wait_for_function("() => WAR.S.on && fight.red && !SCENE.S.dark", timeout=300000); L.step(60, 60); L.ev("async () => { await REALM.load('morn52'); REALM.show('morn52'); }"); L.ev("""() => { const w = fight, R = w.red, A = w.me, D = w.ds, f0 = norm([Math.sin(2.75), 0, -Math.cos(2.75)]), r0 = cross(f0, UP), P0 = [-3800, 1180, -2600], V = 150, T = 5.3, LL = []; const K = (L, t) => { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++; const [a, p] = L[i], [b, q] = L[i + 1], k = smooth((t - a) / (b - a)); return p.map((v, j) => v + (q[j] - v) * k); };
      const at = (t, q) => add(add(P0, mul(f0, V * t + q[0])), add(mul(r0, q[2]), [0, q[1], 0])), pose = (g, t, b, sm) => { const p = at(t, g(t)), n = at(t + .05, g(t + .05)), f = norm(sub(n, p)), u = norm(spin(flat(UP, f), f, b)); return [p, norm(add(f, mul(u, .035))), u, f, V, sm]; };
      const ds = t => K([[0, [52, 9, -58]], [1.0, [70, 6, -30]], [2.15, [98, 1.2, -1.5]], [3.7, [101, .4, .8]], [4.5, [97, -5, 9]], [5.4, [88, -22, 34]]], t), as = t => [176 + 3 * t, 2.6 + 1.6 * Math.sin(t * .9), 5 * Math.sin(t * .75 + .3) + 1.5], me = t => [.6 * Math.sin(t * 1.1), .5 * Math.sin(t * 1.7), .7 * Math.sin(t * .8)];
      for (let t = 0; t <= T + .001; t += 1 / 40) { const q = K([[0, [.10]], [1.0, [.62]], [1.9, [-.38]], [2.5, [.05]], [3.6, [.10]], [4.4, [.75]], [5.4, [1.5]]], t)[0], n = norm(add(f0, add(mul(r0, .0035 * Math.sin(t * 2.1)), [0, .004 * Math.sin(t * 1.5) + .006, 0]))); LL.push({ w, t, fire: t > 1.15 && t < 1.55 || t > 2.0 && t < 3.55, P: { [R.slot]: [at(t, me(t)), n, UP, f0, V, 0], [A.slot]: pose(as, t, .30 * Math.cos(t * .75 + .3), 0), [D.slot]: pose(ds, t, q, clamp((t - 2.5) / 1.1, 0, 1)) } }); }
      WAR.film = { L: LL, T, card: 'ld112', fov: 14.5 }; w.me = R; window.HIT_ = () => { const t = CODA.S.t - .62; if (t < 2.1 || t > 3.6 || Math.random() > .22) return; const h = D.p.hull.body, z = h[0] + (h[1] - h[0]) * (.3 + .6 * Math.random()), L_ = [z, (Math.random() - .3) * .8, (Math.random() - .5) * 3.4]; w.fx.push({ k: 'hit', pos: add(D.pos, add(mul(D.nose, L_[0]), add(mul(D.u, L_[1]), mul(cross(D.nose, D.u), L_[2])))), on: D, by: R, at: L_, zone: 'body', he: .6 }); }; CODA.begin(['gun'], () => {}); }"""); roll(86, .62)
else:
    from coda import BOT; L.ev(BOT, {}); L.step(2); L.ev("() => { SCENE.start(); }"); L.ev("() => SCENE.again('last')"); t = 0
    while t < 90 and L.ev("() => CODA.id") != 'film': L.step(15, 60); t += .25
    print('필름까지', t, L.ev("() => [CODA.id, CODA.S.film && CODA.S.film.T]")); roll(int(float(sys.argv[3]) * 16) if len(sys.argv) > 3 else 96, .62)
print(len(F), L.errs[:3]); L.close(); R = math.ceil(len(F) / COLS); S = Image.new('L', (CW * COLS, CH * R)); [S.paste(Image.fromarray(a), (i % COLS * CW, i // COLS * CH)) for i, a in enumerate(F)]; S.convert('RGB').save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'war', f'f_{k}.webp'), quality=70, method=6); S.save(f'/home/claude/work/out/f_{k}.png'); print(S.size, os.path.getsize(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'war', f'f_{k}.webp')))
