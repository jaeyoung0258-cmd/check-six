import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
P=[]
for w,h in ((844,390),(667,375),(1180,820)):
    L = Lab(8130, '?1950', w=w, h=h, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.step(2); L.ev("() => TOUR.start(7, 2, 1)"); L.step(60,30); print(L.ev("() => { const f = document.getElementById('chase')?.getBoundingClientRect(); WAR.btn('ans', '답하기', { hot: true, key: 'KeyT', go() {} }); const b = WAR.S.btn.ans.getBoundingClientRect(); return [[f?.left, f?.top, f?.width, f?.height], [b.left, b.top, b.width, b.height]]; }"), L.errs[:2]); L.step(4,30); L.g.wait_for_timeout(700); P.append(L.shot(f'btn_{w}',90)); L.close()
