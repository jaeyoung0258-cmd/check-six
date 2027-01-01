import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); sys.path.insert(0,'/home/claude/check-six/tools/test')
from lab2 import *
SETUP = open('/home/claude/check-six/tools/test/scenes.py').read().split("SETUP = r'''")[1].split("'''")[0]
L = Lab(8130, '?play', w=844, h=390, dpr=2, touch=True, ios=True, ls={}); L.g.set_default_timeout(400000); L.ready(t=400000); L.hold(); L.ev(SETUP)
P = []
for hour, alt, me, foe, size, at in [('noon', 300, 'p51', 'yak9p', '1x1', 3), ('late', 900, 'p51', 'il10', '2x2', 4), ('dusk', 1500, 'f86', 'mig15', '4x4', 4), ('noon', 5000, 'f86', 'mig15', '2x2', 5)]:
    L.ev("async ([h, a, me, foe, size]) => { await GO({ prefs: { hour: h }, me, foe, size, alt: a, skill: 'rookie', start: 'front', arms: false }); }", [hour, alt, me, foe, size]); L.step(60, 30); P.append(L.shot(f'base_{len(P)}', 88)); print(hour, alt, L.ev("() => [fight.me.pos.map(Math.round), fight.us.length, fight.them.length, prefs.hour]"), flush=True)
sheet(P, L.out + 'base.jpg', cols=2, w=1280); print(L.errs[:3]); L.close()
