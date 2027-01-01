import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from lab2 import *
L = Lab(8130, '?1950', w=874, h=402, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '3'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.step(2)
L.ev("async S => { await CODA.ready(S); await CODA.prep(); document.getElementById('ff').style.display = 'none'; CODA.begin(S, () => {}); }", ['strip']); L.step(20, 30)
print(L.ev("() => [Object.keys(WX.S||{}), JSON.stringify(WX.S||{}).slice(0,1500), Object.keys(airU).join(' ')]"))
P = []
for i, js in enumerate(["0", "WX.set('clear')", "WX.set({ cover: 0, base: 5400, top: 6000, fog: 5200, fogTop: 14, lumpy: 0, haze: 30000, tone: [2.75, 2.98, 3.36], mist: [1.2, 1.05, .95], wind: [5, 2] })", "airU.uDusk.value = 1", "airU.uDusk.value = 0"]):
    L.ev("j => { eval(j); window.moveCamera_ ||= 0; }", js); L.step(4, 30); P.append(L.shot(f'sky_{i}', 90))
    L.ev("() => { window.KC ||= STRIP.cam; }")
print(sheet(P, L.out + 'skytry.jpg', cols=2, w=874)); print(L.errs[:3]); L.close()
