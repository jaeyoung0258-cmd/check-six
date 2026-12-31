"""브리핑을 말 한마디마다 한 장씩 찍는다.  python3 desk.py 1 [폭 높이 배율]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import Lab, sheet
k = sys.argv[1]; w, h = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (874, 402); dpr = float(sys.argv[4]) if len(sys.argv) > 4 else 1.5
L = Lab(q='?1950&test', w=w, h=h, dpr=dpr); L.ready(); L.ev("async k => { await CODA.ready(['br' + k]); }", k); L.hold(); L.ev("k => { for (const e of ['ffGo','ffLast','ffMid','ffList']) $(e).hidden = true; document.documentElement.classList.add('quiet'); SCENE.S.dark = 0; CODA.begin(['br' + k], () => { window.__over = 1; }); }", k)
P = []; n = L.ev("k => DESK.BOOK[k].steps.length", k)
for i in range(n):
    T = L.ev("() => [].concat(DESK.S.B.steps[DESK.S.i].say || []).reduce((t, id) => t + COMM.lenOf(id) + .35, 0)"); at = .62 * T; L.step(int(at * 20), 20); P.append(L.shot(f'd{k}_{i}', 88)); guard = 0
    while L.ev("() => DESK.S.i") == i and guard < 60: L.step(8, 20); guard += 1
L.step(24, 20); P.append(L.shot(f'd{k}_card', 88)); print(L.ev("() => [DESK.S.i, DESK.S.card, renderer.info.render.triangles]"), L.errs[:6]); sheet(P, os.environ.get('CS_OUT', 'work/out/') + f'desk{k}.jpg', 2, w); L.close()
