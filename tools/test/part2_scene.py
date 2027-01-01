"""2편의 장면(칠판, 이륙, 별, 이어지는 그림)을 정해진 시각마다 찍는다
  python3 tools/test/part2_scene.py 임무 차례 이름 '초,초,…' [너비 높이]
 차례는 TOUR.M[임무].line 의 몇 번째부터인지. 초는 그 차례가 시작하고부터. 환경 변수 STARS=5 별이 벌써 다섯인 것으로, DPR, GFX, PRE='처음에 돌릴 JS', AT='초마다 적을 것을 돌려주는 JS',
 DO='{"12": "JS"}' 그 초에 돌릴 JS(예를 들어 적을 모두 떨어뜨려 끝 장면 보기)"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from part2 import lab
from lab2 import Lab, sheet
mis, at, name, ts = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], [float(x) for x in sys.argv[4].split(',')]; w, h = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (844, 390)
ls = {'check-six-1975': {'gfx': os.environ.get('GFX', '1')}}
if os.environ.get('STARS'): ls['check-six-1975-stars'] = {'1': int(os.environ['STARS'])}
L = Lab(8130, '?1975', w=w, h=h, dpr=float(os.environ.get('DPR', 1)), ios=True, ls=ls); L.g.set_default_timeout(400000); L.ready(t=300000)
L.ev("() => new Promise(r => { const t = setInterval(() => { if (SCENE.S.state === 'cover' && WAR.S.on && !SCENE.S.dark) { clearInterval(t); r(); } }, 200); })")
if os.environ.get('PRE'): L.ev('() => { ' + os.environ['PRE'] + ' }')
L.hold(); L.ev("() => { { const d = post.draw; window.DRAW = true; post.draw = (...a) => DRAW ? d.apply(post, a) : undefined; window.draw_ = on => { window.DRAW = on; }; } draw_(false); }"); L.ev("([m, i]) => TOUR.start(m, i, 0)", [mis, at]); t, P, FPS = 0, [], 30; do = sorted((float(k), v) for k, v in json.loads(os.environ.get('DO', '{}')).items())
for x in ts:
    n = max(0, round((x - t) * FPS) - 4)
    while n > 0:
        k = min(n, 15); L.step(k, FPS); n -= k; t += k / FPS
        while do and do[0][0] <= t: L.ev('() => { ' + do.pop(0)[1] + ' }')
    L.ev('() => draw_(true)'); L.step(4, FPS); t = max(t, x); P.append(L.shot(f'{name}_{len(P):02d}', 90)); L.ev('() => draw_(false)')
    print(x, L.ev("() => [TOUR.S.i, CODA.id, CODA.S.on ? +CODA.S.t.toFixed(2) : -1, COMM.S.cur?.s || '', RISE.S.on, +WAR.S.black.toFixed(2)]"), L.ev('() => { ' + os.environ['AT'] + ' }') if os.environ.get('AT') else '', L.errs[:2], flush=True)
    if L.errs: break
print([l for l in L.logs if 'rror' in l or 'warn' in l][:8]); L.close(); sheet(P, L.out + name + '.jpg', cols=2 if len(P) < 5 else 3, w=844 if len(P) < 5 else 640); print(L.out + name + '.jpg')
