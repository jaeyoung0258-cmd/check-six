"""표지에서 '처음부터'를 눌러 시작하고, 정한 때마다 한 장씩 찍는다.  python3 saga.py 이름 임무 줄 구간 '초,초,…' [JS]
  임무를 -1 로 적으면 표지에서 누르고 시작한다"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import Lab, sheet
name = sys.argv[1]; m, i, p = map(int, sys.argv[2:5]); T = [float(x) for x in sys.argv[5].split(',')]; js = sys.argv[6] if len(sys.argv) > 6 else ''; O = os.environ.get('CS_OUT', 'work/out/')
L = Lab(q='?1950&test', w=874, h=402, dpr=1.2, ls={'check-six-1950': {'gfx': '2'}}); L.g.set_default_timeout(300000); L.ready(); L.hold(); P = []
if m < 0: L.step(8, 20); P.append(L.shot(f'{name}_cover', 88)); L.ev("() => document.querySelector('#ffList button').click()")
else: L.ev("([m,i,p]) => { TOUR.start(m,i,p); }", [m, i, p])
def up():
    for _ in range(600):
        L.g.wait_for_timeout(100)
        if L.ev("() => !SCENE.S.dark && (CODA.S.on || WAR.S.on && WAR.S.state === 'fly' || SCENE.S.state === 'fly')"): return
up(); L.ev("() => { window.R0 = post.draw.bind(post); }"); t = 0
for x in T:
    L.ev("() => { post.draw = () => {}; }")
    while t < x - .11:
        L.step(6, 30); t += .2
        if js: L.ev(js)
        if L.ev("() => SCENE.S.dark"): up()
    L.ev("() => { post.draw = R0; }"); L.step(3, 30); t += .1; P.append(L.shot(f'{name}_{x:g}', 88))
print(L.errs[:5], L.ev("() => [TOUR.S.id, TOUR.S.i, WAR.S.n, CODA.S.on ? CODA.id : '', COMM.S.goal?.s, localStorage.getItem('check-six-1950-save')]")); sheet(P, O + name + '.jpg', 2, 874); L.close()
