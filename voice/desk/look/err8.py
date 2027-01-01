import sys,os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT','/home/claude/work/out/')
from lab2 import *; import mis
m,i,p,cap,kill=[int(v) for v in sys.argv[1:6]]
L=Lab(8130,'?1950&test',w=640,h=300,ios=True,ls={'check-six-1950':{'gfx':'0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.ERR = []; addEventListener('error', e => ERR.push((e.error && e.error.stack || e.message).slice(0, 900))); addEventListener('unhandledrejection', e => ERR.push('P ' + (e.reason && e.reason.stack || e.reason).slice(0, 900))); post.draw = () => {}; }"); L.ev(mis.BOT,mis.KIND['good']); L.step(2)
L.ev("([m,i,p]) => TOUR.start(m,i,p)",[m,i,p]); t=0; last=None
while t<cap:
    L.step(30,60); t+=.5
    L.ev("() => { const e = document.getElementById('dkGo'); if (e && e.offsetParent && DESK.S.u > 2.2 && !DESK.S.go) e.click(); }")
    s=L.ev("() => ({ on: WAR.S.on, n: WAR.S.n, parts: WAR.S.D && WAR.S.D.parts.length, fail: !!WAR.S.failed, dead: !!WAR.S.dead, coda: CODA.S.on ? CODA.id : '', st: SCENE.S.state, i: TOUR.S.i, desk: DESK.S.on })")
    if kill and t>=kill and int(t*2)%3==0: L.ev("() => { const P = fight.play; if (WAR.S.on && P.prowl) for (const o of fight.them) if (o.alive && !o.sunk && !o.rail) { o.guard = 1; o.hp = 0; o.why = 'fire'; } }")
    if s!=last: print(round(t,1),s); last=s
    e=L.ev("() => ERR")
    if e: print('\n'.join(e)); break
print(L.errs[:2]); L.close()
