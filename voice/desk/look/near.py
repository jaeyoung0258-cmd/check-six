"""시험: 임무의 세상에서 땅 가까이 비행기를 세워 놓고 가까이서 찍는다. python3 near.py 임무 줄 구간 출력 JS…"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT','/home/claude/work/out/')
from lab2 import *
m,i,p = map(int, sys.argv[1:4]); out = sys.argv[4]
L = Lab(q='?1950&test', w=874, h=402, dpr=1.6, ls={'check-six-1950': {'gfx': '3'}}); L.g.set_default_timeout(300000); L.ready(); L.hold(); L.ev("([m,i,p]) => { TOUR.start(m,i,p); }", [m,i,p])
for _ in range(500):
    L.g.wait_for_timeout(100)
    if L.ev("() => WAR.S.on && WAR.S.state === 'fly' && !SCENE.S.dark"): break
L.ev("() => { window.R0 = post.draw.bind(post); post.draw = () => {}; }"); L.step(60, 30); P = []
for n, js in enumerate(sys.argv[5:]):
    L.ev("() => { post.draw = () => {}; }"); L.ev(js); L.step(4, 30); L.ev("() => { post.draw = R0; }"); L.step(3, 30); P.append(L.shot(f'{out}_{n}', 92))
print(L.errs[:3], L.ev("() => [fight.me.pos.map(v=>Math.round(v)), REALM.S.on]")); sheet(P, f'/home/claude/work/out/{out}.jpg', 2, 874); L.close()
