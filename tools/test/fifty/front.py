"""표지와 멈춤 화면을 상태마다 찍는다: 처음, 이어하기가 있을 때, 깬 임무 목록, 싸우다 멈췄을 때.  python3 front.py [폭 높이]"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import Lab, sheet
w, h = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (844, 390); O = os.environ.get('CS_OUT', '/home/claude/work/out/'); P = []
def go(ls, f, q='?1950'):
    L = Lab(q=q, w=w, h=h, dpr=1.4, ios=True, ls=ls); L.g.set_default_timeout(300000); L.ready(); L.hold(); L.step(20, 20); f(L); print(L.errs[:3], flush=True); L.close()
G = {'check-six-1950': {'gfx': '1'}}; SAVE = {'at': [4, 0], 'done': {'1': {'g': 'S', 't': 33}, '2': {'g': 'A', 't': 87}, '3': {'g': 'C', 't': 228}}}
def a(L): P.append(L.shot('front_0', 90))
def b(L): P.append(L.shot('front_1', 90)); L.ev("() => { const B = [...document.querySelectorAll('#ffList button')]; B[B.length - 1].click(); }"); L.step(4, 20); P.append(L.shot('front_2', 90))
def c(L):
    L.ev("() => TOUR.start(2, 5)")
    for _ in range(600):
        L.g.wait_for_timeout(100)
        if L.ev("() => !SCENE.S.dark && WAR.S.on && WAR.S.state === 'fly'"): break
    L.ev("() => { window.R0 = post.draw.bind(post); post.draw = () => {}; }"); L.step(1100, 60); L.ev("() => { post.draw = R0; }"); L.step(2, 30); L.ev("() => $('hold').click()"); L.g.wait_for_timeout(300); L.step(3, 30); P.append(L.shot('front_3', 90))
    L.ev("() => { const b = document.querySelector('#ffStop button.set, #ffStop [data-k=set], #ffSet'); b && b.click(); }"); L.step(3, 30); P.append(L.shot('front_4', 90))
    L.ev("() => { $('hold').click?.(); }")
go(G, a); go({**G, 'check-six-1950-save': SAVE}, b); go(G, c); sheet(P, O + 'front.jpg', 2, 844)
