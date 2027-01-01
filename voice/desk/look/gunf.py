"""사진총 필름을 찍는다. python3 gunf.py 번호 줄 출력"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
import mis; from lab2 import *
no, line, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
L = Lab(8130, '?1950', w=844, h=390, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT, mis.KIND['good']); L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", [no, line, 0])
t = 0
while t < 260 and L.ev("() => CODA.id") != 'gun': L.step(15, 60); t += .25
print('필름까지', t, L.ev("() => [WAR.film?.L.length, WAR.film?.T, WAR.film?.L.filter(q => q.fire).length]"), L.errs[:3], flush=True); L.ev("() => draw_(true)"); P = []
for k in range(40):
    if L.ev("() => CODA.id") != 'gun': break
    L.step(12, 60); P.append(L.shot(f'{out}_{k:02d}', 88)); 
    if k % 6 == 0: print(k, L.ev("() => { const f = fight; return f.all.filter(o => !o.sunk && o !== f.me).map(o => { const [x, y, z] = WAR.rel(f.me, o); return `${o.slot}:${x|0},${y|0},${z|0}`; }).join(' '); }"), flush=True)
sheet(P, L.out + out + '.jpg', cols=5, w=480); print(len(P), L.errs[:3]); L.close()
