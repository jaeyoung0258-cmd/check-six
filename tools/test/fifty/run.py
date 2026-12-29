"""그리지 않고 빨리 돌리다가, 정한 때에만 그려서 찍는다. python3 run.py 초 간격 이름 [시작 단계] [실력] [씨앗]"""
import sys, os
from lab2 import *
from play1 import AUTO
def go(secs, every, tag, at='', skill=1, shots=True, stop='end', w=844, h=390, dpr=1, pre='', fps=60, q='?1950', cols=3, sw=560, names=None):
    G = os.environ.get('GFX', ''); w, h = (874, 402) if G else (w, h); L = Lab(8130, q, w=w, h=h, dpr=dpr, ios=bool(G), ls={'check-six-1950': {'gfx': G}} if G else None); t0 = time.time(); L.ready(t=200000); L.hold(); L.ev(AUTO); L.ev(f"() => {{ AP.dodge = {1 if skill > .3 else 0}; AP.skill = {skill}; AP.gain = {5 if skill > .5 else 3}; AP.err = {.03 if skill > .5 else .06}; }}")
    L.ev("() => { window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; }"); L.step(2)
    if pre: L.ev(pre)
    L.ev("() => { SCENE.start(); }") if not at else L.ev(f"() => {{ SCENE.start(); SCENE.again('{at}'); }}")
    n = int(secs * fps); k = max(1, int(every * fps)); done = 0; P = []; rows = []
    while done < n:
        L.ev("() => draw_(false)"); L.step(max(1, k - 4), fps); L.ev("() => draw_(true)" if shots else "() => 0"); L.step(4, fps); done += k
        s = L.ev("() => { const w = fight, P = w.play, me = w.me, o = w.foe; return [P.beat, P.mode, +P.t.toFixed(1), Math.round(P.armor), Math.round(me.hp), Math.round(me.V), Math.round(len(sub(me.pos,o.pos))), Math.round(P.sp||0), Math.round(P.sm||0), Math.round(me.pos[1]), Math.round(P.high||0), Math.round(P.d||0), P.hits, me.fired, SCENE.S.state, bits.length, +SCENE.S.rate.toFixed(2)]; }"); rows.append([round(done / fps, 1)] + s)
        if shots: P.append(L.shot(f'{tag}_{len(P):02d}'))
        if L.errs: print('ERR', L.errs[:3]); break
        if s[14] == 'end' and stop == 'end': break
    for r in rows: print(r)
    if P: sheet(P, f'{os.environ.get("CS_OUT", "work/out/")}{tag}_sheet.jpg', cols=cols, w=sw)
    print('sec', round(time.time() - t0), L.errs[:4]); print(L.ev("() => fight.play.log")); return L
if __name__ == '__main__':
    a = sys.argv; L = go(float(a[1]), float(a[2]), a[3], a[4] if len(a) > 4 and a[4] != '-' else '', float(a[5]) if len(a) > 5 else 1, shots=not (len(a) > 6 and a[6] == 'no')); L.close()
