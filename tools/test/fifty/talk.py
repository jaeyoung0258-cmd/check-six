"""이야기 화면마다, 말이 화면보다 길지 않은지 잰다.  python3 talk.py"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *
L = Lab(q='?1950&test', w=640, h=300, dpr=1); L.g.set_default_timeout(300000); L.ready(); L.hold(); L.ev("() => FOLEY.load()"); L.g.wait_for_timeout(2500)
for r in L.ev("""() => { const O = []; for (const [k, q] of Object.entries(CODA.SHOTS)) { if (!q.talk?.length || q.brief) continue; let T; try { T = typeof q.T === 'function' ? q.T() : q.T; } catch (e) { T = -1; } let t = 0; const L = []; for (const [a, id] of q.talk) { const s = Math.max(a, t); t = s + COMM.lenOf(id) + .6; L.push(id + ' ' + s.toFixed(1) + '~' + (t - .3).toFixed(1)); } O.push([k, T === undefined ? '?' : +T.toFixed(1), +(t - .3).toFixed(1), T !== undefined && t - .3 > T - .5 ? '말에 맞춰 늘어남' : '', L.join('  ')]); } return O; }"""): print(*r)
L.close()
