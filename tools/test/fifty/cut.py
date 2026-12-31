"""임무 안의 한 곳에 카메라를 두고 찍는다(다리, 비행장 따위의 그림을 고칠 때).  python3 cut.py 이름 임무 줄 구간 'JS 카메라 { p, at, fov }' … """
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import Lab, sheet
name = sys.argv[1]; m, i, p = map(int, sys.argv[2:5]); O = os.environ.get('CS_OUT', '/home/claude/work/out/')
L = Lab(q='?1950&test', w=874, h=402, dpr=1.4, ls={'check-six-1950': {'gfx': os.environ.get('GFX', '1')}}); L.g.set_default_timeout(300000); L.ready(); L.hold(); P = []
L.ev("([m,i,p]) => { TOUR.start(m,i,p); }", [m, i, p])
for _ in range(900):
    L.g.wait_for_timeout(100)
    if L.ev("() => !SCENE.S.dark && WAR.S.on && WAR.S.state === 'fly'"): break
L.ev("() => { window.R0 = post.draw.bind(post); post.draw = () => {}; }"); [L.step(6, 30) for _ in range(6)]
for c in sys.argv[5:]:
    L.ev("c => { WAR.S.black = 0; const f = eval('(' + c + ')'); WAR.shot(() => f, 600, { hold: true }); }", c); [L.step(6, 30) for _ in range(5)]; L.ev("() => { post.draw = R0; WAR.S.black = 0; }"); L.step(3, 60); P.append(L.shot(f'{name}_{len(P)}', 90)); L.ev("() => { post.draw = () => {}; }")
print(L.errs[:4]); sheet(P, O + name + '.jpg', 1, 1220); L.close()
