"""영사실 장면에서 말이 세 번째 필름에 맞춰 나오는지. 단추를 빨리 누를 때와 안 누를 때"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); os.environ.setdefault('CS_OUT','/home/claude/work/out/')
from lab2 import *
for press in (1,0):
    L=Lab(8130,'?1950&test',w=740,h=342,ios=True,ls={'check-six-1950':{'gfx':'0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => TOUR.start(7, 0, 0)")
    for _ in range(300):
        L.g.wait_for_timeout(100)
        if L.ev("() => CODA.S.on && !SCENE.S.dark"): break
    t=0; last=''; P=[]
    while t<90:
        L.step(6,30); t+=.2; s=L.ev("p => { const S = CODA.S; if (p && S.pass < 2 && WAR.S.btn?.reel && !WAR.S.btn.reel.hidden) WAR.press('reel'); return { id: CODA.id, t: +S.t.toFixed(1), pass: S.pass, pt: +(S.pt || 0).toFixed(1), end: +(S.end_ || 0).toFixed(1), say: COMM.cur?.id || '' }; }",press)
        if s['say']!=last: print(press,round(t,1),s); last=s['say']; P.append(L.shot(f'proj{press}_{len(P)}',86))
        if s['id'] not in ('let52','proj') and t>3: print('다음 장면',round(t,1),s['id']); break
    print(L.errs[:3]); sheet(P,L.out+f'proj{press}.jpg',3,500); L.close()
