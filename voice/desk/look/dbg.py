import os, sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
L = Lab(8130, '?1950', w=844, h=390, dpr=1, touch=True, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(500000); L.ready(t=500000); L.hold(); L.step(2)
L.ev("async () => { SCENE.start(); await YANG.ready(); CODA.S.ready = CODA.S.built = true; window.SK = []; const s0 = fx.streak.bind(fx); fx.streak = (...a) => { if (YANG.S.on) SK.push([+YANG.S.t.toFixed(2), new Error().stack.split('\\n').slice(2,4).map(s => s.trim().slice(0, 90)).join(' | ')]); return s0(...a); }; CODA.begin(['home']); }")
while L.ev('() => YANG.S.t') < 5: L.step(1, 30)
print(L.ev("() => { const m = {}; for (const [t, s] of SK) if (t > 4.5) m[s] = (m[s] || 0) + 1; return [m, trails.me?.length, soot.me?.length, paths.me?.length]; }"))
L.close()
