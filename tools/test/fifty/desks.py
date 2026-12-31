"""브리핑 여러 개를 차례로, 말마다 한 장씩.  python3 desks.py 2a 2b 4 …"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import Lab, sheet
L = Lab(q='?1950&test', w=874, h=402, dpr=1.1); L.ready(); L.hold(); O = os.environ.get('CS_OUT', 'work/out/')
for k in sys.argv[1:]:
    L.ev("async k => { await CODA.ready(['br' + k]); }", k); L.ev("k => { for (const e of ['ffGo','ffLast','ffMid','ffList']) $(e).hidden = true; document.documentElement.classList.add('quiet'); SCENE.S.dark = 0; CODA.stop(); CODA.begin(['br' + k], () => { window.__over = 1; }); }", k); P = []; n = L.ev("k => DESK.BOOK[k].steps.length", k)
    for i in range(n):
        T = L.ev("() => [].concat(DESK.S.B.steps[DESK.S.i].say || []).reduce((t, id) => t + COMM.lenOf(id) + .35, 0)"); L.step(int(.70 * T * 20), 20); P.append(L.shot(f'd{k}_{i}', 88)); g = 0
        while L.ev("() => DESK.S.i") == i and g < 60: L.step(8, 20); g += 1
    L.step(24, 20); P.append(L.shot(f'd{k}_card', 88)); sheet(P, O + f'desk{k}.jpg', 2, 760); print(k, n, L.errs[:4], flush=True)
L.close()
