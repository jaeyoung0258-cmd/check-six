"""임무 하나를 저절로 날리며 무전을 전부 적는다. 부른 말, 나온 말, 기다리다 버려진 말.  radio.py 임무 줄 구간 초 [솜씨] [KILL초]"""
import sys,os,json,time; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT','/home/claude/work/out/')
from lab2 import *; import mis
m,i,p,cap=[int(v) for v in sys.argv[1:5]]; kind=sys.argv[5] if len(sys.argv)>5 else 'good'; kill=float(sys.argv[6]) if len(sys.argv)>6 else 0
L=Lab(8130,'?1950&test',w=640,h=300,ios=True,ls={'check-six-1950':{'gfx':'0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { post.draw = () => {}; }"); L.ev(mis.BOT,mis.KIND[kind]); L.step(2)
L.ev("""() => { window.EV = []; window.CK = 0; const st = COMM.step, sy = COMM.say; let last = null; COMM.say = (id, o) => { if (typeof id === 'string') EV.push([+CK.toFixed(1), '부름', id]); return sy(id, o); }; COMM.step = dt => { st(dt); CK += dt; const c = COMM.cur; if (c !== last) { if (c) EV.push([+CK.toFixed(1), '말', c.id, +c.T.toFixed(1), c.s, c.hot ? 1 : 0]); last = c; } }; }""")
L.ev("([m,i,p]) => TOUR.start(m,i,p)",[m,i,p]); t=0
while t<cap:
    L.step(30,60); t+=.5
    L.ev("() => { const e = document.getElementById('dkGo'); if (e && e.offsetParent && DESK.S.u > 2.2 && !DESK.S.go) e.click(); }"); s=L.ev("() => ({ on: WAR.S.on, coda: CODA.S.on ? CODA.id : '', st: SCENE.S.state, i: TOUR.S.i })")
    if kill and t>=kill and int(t*2)%3==0: L.ev("() => { const P = fight.play; if (WAR.S.on && P.prowl) for (const o of fight.them) if (o.alive && !o.sunk && !o.rail) { o.guard = 1; o.hp = 0; o.why = 'fire'; } }")
    if L.errs: print('오류',L.errs[:3]); break
    if not s['on'] and t>4 and s['st']!='fly' and not s['coda']: break
E=L.ev("() => EV"); said=[e[2] for e in E if e[1]=='말']; 
for e in E:
    if e[1]=='말': print(f'{e[0]:6.1f} {e[2]:7s} {e[3]:4.1f} {"급" if e[5] else "  "} {e[4]}')
called=[e[2] for e in E if e[1]=='부름']; print('불렀는데 안 나온 말',[(c,called.count(c)-said.count(c)) for c in dict.fromkeys(called) if called.count(c)>said.count(c)]); print('끝',t,s,L.errs[:2]); L.close()
