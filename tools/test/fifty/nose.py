"""시동 장면의 구도를 여러 가지로 찍어 견준다.  python3 nose.py 이름 임무 줄 '초,초' 'JSON' 'JSON' …   JSON 은 ignite 에 덮어쓸 값"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import Lab, sheet
name = sys.argv[1]; m, i = map(int, sys.argv[2:4]); T = [float(x) for x in sys.argv[4].split(',')]; O = os.environ.get('CS_OUT', 'work/out/')
L = Lab(q='?1950&test', w=874, h=402, dpr=1.0, ls={'check-six-1950': {'gfx': '2'}}); L.g.set_default_timeout(300000); L.ready(); L.hold(); P = []
L.ev("() => { window.IG = {}; const g = RISE.go; RISE.go = (w, P, q) => { if (q.ignite) Object.assign(q.ignite, window.IG); return g(w, P, q); }; }")
for v in sys.argv[5:] or ['{}']:
    L.ev("v => { window.IG = v; }", json.loads(v)); L.ev("([m,i]) => { TOUR.start(m,i,0); }", [m, i])
    for _ in range(900):
        L.g.wait_for_timeout(100)
        if L.ev("() => !SCENE.S.dark && WAR.S.on && WAR.S.state === 'fly' && RISE.on"): break
    t = 0
    for x in T:
        L.ev("() => { window.R0 ||= post.draw.bind(post); post.draw = () => {}; }")
        while t < x - .11: L.step(6, 30); t += .2
        L.ev("() => { post.draw = R0; }"); L.step(3, 30); t += .1; P.append(L.shot(f'{name}_{len(P)}', 88))
    print(v, L.ev("() => [REALM.S.on, airU.uSunE.value.toArray().map(x => +x.toFixed(3)), airU.uSkyE.value.toArray().map(x => +x.toFixed(3))]"), L.errs[:3], flush=True)
sheet(P, O + name + '.jpg', len(T), 874 if len(T) < 3 else 640); L.close()
