"""한 장면만 골라 찍는다. python3 c3.py 장면 시각,시각.. [가로 세로 배율 gfx] [누르는 시각]"""
import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from coda import *
def scene(id, ts, w=1000, h=462, dpr=1, gfx='2', press=4.0, name=None, cols=2, lead=4, pre='', fps=30, warm=0, hud=True):
    name = name or id; L = Lab(8130, '?1950', w=w, h=h, dpr=dpr, touch=True, ios=True, ls={'check-six-1950': {'gfx': gfx}}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; }"); L.ev("() => { const ME = makeEnvironment; makeEnvironment = r => { const q = renderer.render; renderer.render = R0; try { return ME(r); } finally { renderer.render = q; } }; }"); L.step(2); L.ev("() => { draw_(false); SCENE.start(); SCENE.again('last'); }"); L.ev("async () => { await PLATE.fill(); await YANG.load(); await STRIP.load(); }")
    L.step(4); L.ev("id => { SCENE.S.state = 'coda'; CODA.begin([id]); }", id)
    if pre: L.ev(pre)
    P = []; T = time.time(); done = False
    for q in ts:
        while L.ev("() => CODA.id") == id and L.ev("() => CODA.S.t") < q - lead / fps - .001:
            L.step(1, fps)
            if press and not done and L.ev("() => CODA.S.t") >= press: L.ev("() => document.getElementById('ffRock')?.dispatchEvent(new PointerEvent('pointerdown'))"); done = True
        L.ev("() => draw_(true)"); L.step(lead, fps); P.append(L.shot(f'{name}_{len(P):02d}', 91)); print(id, q, L.ev("() => [CODA.id, +CODA.S.t.toFixed(2), fight.me.pos.map(Math.round).join('/'), view.pos.map(Math.round).join('/')]"), round(time.time() - T), flush=True); L.ev("() => draw_(false)")
    sheet(P, L.out + name + '.jpg', cols=cols, w=900 if cols > 1 else 1300); print('errs', L.errs[:4]); L.close()
if __name__ == '__main__':
    a = sys.argv; g = a[3:]; scene(a[1], [float(x) for x in a[2].split(',')], *(int(x) for x in g[:2]), dpr=float(g[2]) if len(g) > 2 else 1, gfx=g[3] if len(g) > 3 else '2')
