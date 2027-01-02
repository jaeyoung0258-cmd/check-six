"""2편의 임무를 자동 조종으로 날리면서, 정해 둔 일이 처음 일어날 때마다 한 장씩 찍는다. 그리는 것은 그때뿐이라 한 판이 1분쯤 걸린다
  python3 tools/test/part2_events.py 임무 솜씨 이름 'JS: 지금 일어나고 있는 일의 이름을 배열로 돌려준다' [게임 초 300] [너비 높이]
 환경 변수 TWICE=1 같은 일을 두 번까지 찍기, GAP=게임 초(한 장 찍고 쉬는 시간, 1.5), LIMIT=벽시계 초(150), AGAIN=몇 번 지고 다시 하는 판"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from part2 import KIND, BOT
from lab2 import Lab, sheet
mis, kind, name, ev = int(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4]; cap = float(sys.argv[5]) if len(sys.argv) > 5 else 300; w, h = (int(sys.argv[6]), int(sys.argv[7])) if len(sys.argv) > 7 else (844, 390)
most, gap, limit = 1 + int(os.environ.get('TWICE', 0)), float(os.environ.get('GAP', 1.5)), float(os.environ.get('LIMIT', 150))
L = Lab(8130, '?1975', w=w, h=h, dpr=1, ios=True, ls={'check-six-1975': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); t0 = time.time()
L.ev("() => new Promise(r => { const t = setInterval(() => { if (SCENE.S.state === 'cover' && WAR.S.on && !SCENE.S.dark) { clearInterval(t); r(); } }, 200); })"); L.hold(); L.ev(BOT, KIND[kind])
L.ev("() => { const d = post.draw; window.DRAW = false; post.draw = (...a) => DRAW ? d.apply(post, a) : undefined; window.draw_ = on => { window.DRAW = on; }; }"); L.ev('() => { window.EVENT_ = () => { ' + ev + ' }; }')
if os.environ.get('AGAIN'): L.ev("([m, k]) => { const N = TOUR.M[m].line.find(q => q.fly).fly, g0 = N.parts[0]; N.parts[0] = function* (w, P) { P.same = Math.max(P.same || 0, k); yield* g0(w, P); }; }", [mis, int(os.environ['AGAIN'])])
L.ev("m => { window.ENDED = ''; TOUR.start(m, TOUR2.flyAt(m), 0); }", mis); sim, last, seen, P, end = 0, -9, {}, [], 0
while sim < cap and time.time() - t0 < limit and not L.errs:
    L.step(5, 30); sim += 5 / 30; q = L.ev("() => [window.ENDED || '', fight?.me?.alive, EVENT_() || []]")
    if (q[0] or q[1] is False) and not end: end = sim
    if end and sim > end + 8: break
    if sim - last < gap: continue
    new = [k for k in q[2] if seen.get(k, 0) < most]
    if not new: continue
    for k in q[2]: seen[k] = seen.get(k, 0) + 1
    last = sim; L.ev('() => draw_(true)'); L.step(3, 30); P.append(L.shot(f'{name}_{len(P):02d}', 90)); L.ev('() => draw_(false)'); print(len(P), round(sim, 1), new, L.ev("() => COMM.S.cur?.s || ''"), flush=True)
print('끝', q[0], q[1], round(sim), L.errs[:2]); L.close(); sheet(P, L.out + name + '.jpg', cols=3, w=640); print(L.out + name + '.jpg')
