"""마지막 한 합 뒤의 화면만 빨리 넘겨 가며 찍는다"""
import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
def run(times, name='c2', gfx='2', w=1000, h=462, dpr=1, cols=2, order=None, pre=20.0, bot=None):
    L = Lab(8130, '?1950', w=w, h=h, dpr=dpr, touch=True, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.ev(BOT, bot or {}); L.step(2); L.ev("() => { draw_(false); SCENE.start(); SCENE.again('last'); }"); L.ev("async () => { await PLATE.load(); }"); 
    for _ in range(12): L.ev("() => PLATE.set()")
    if order: L.ev("o => { const b = CODA.begin; CODA.begin = () => b(o); window.ORD = o; }", order)
    t = 0; 
    while not L.ev("() => CODA.S.on") and t < 40: L.step(10, 30); t += 1/3
    print('coda at', round(t,1), L.ev("() => [CODA.id, CODA.S.tape.length]"), flush=True)
    P = []
    for id, ts in times:
        n = 0
        while L.ev("() => CODA.id") != id and n < 4000: L.step(3, 30); n += 3
        for q in ts:
            while L.ev("() => CODA.id") == id and L.ev("() => CODA.S.t") < q - .12: L.step(1, 30)
            L.ev("() => draw_(true)"); L.step(4, 30); P.append(L.shot(f'{name}_{len(P):02d}', 90)); print(id, q, L.ev("() => [CODA.id, +CODA.S.t.toFixed(2)]"), flush=True); L.ev("() => draw_(false)")
    sheet(P, L.out + name + '.jpg', cols=cols, w=900); print('errs', L.errs[:4]); L.close()
if __name__ == '__main__':
    run([('film', [.4, 1.2, 1.9, 2.6, 3.4, 4.4]), ('board', [.22, 1.0, 2.6, 5.0]), ('form', [1.5, 5.0, 9.8, 12.5, 15.0]), ('andong', [2.0])])
