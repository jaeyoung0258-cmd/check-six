import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.step(2); L.ev("() => TOUR.start(1, 0, 2)"); L.step(20, 30)
L.ev("async () => { await CODA.ready(['dusk']); WAR.S.state = 'hold'; window.OVER = 0; CODA.begin(['dusk'], () => { window.OVER = 1; }); }"); t = 0
while t < 17.6: L.step(15, 30); t += .5
L.ev("() => { const o = fight.foe; let n_ = o.nose; window.TR = []; Object.defineProperty(o, 'nose', { get() { return n_; }, set(v) { if (Math.abs(v[1] - n_[1]) > .0015 && TR.length < 3) TR.push([APRON.S.t.toFixed(2), n_[1].toFixed(3), v[1].toFixed(3), new Error().stack.split('\\n').slice(1, 7).join(' < ')]); n_ = v; } }); }")
while t < 24:
    L.step(3, 30); t += .1; L.g.wait_for_timeout(120); r = L.ev("() => TR.length")
    if r: print(round(t, 1), L.ev("() => [TR, fight.foe.rail?.k, String(fight.foe.rail?.fly).slice(0, 80), SCENE.S.state, WAR.S.state, CODA.id, WAR.S.n]")); break
print(t, L.errs[:2]); L.close()
