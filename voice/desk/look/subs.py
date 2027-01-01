"""긴 자막이 화면에 어떻게 앉는지 본다"""
import sys, os; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); sys.path.insert(0,'/home/claude/check-six/tools/voice'); os.environ.setdefault('CS_OUT','/home/claude/work/out/')
from lab2 import *; import mis, book
R=sorted([k for k in book.T if k[0] in 'rg'],key=lambda k:-len(book.T[k][1]))[:5]+['r417','r219','r311']
L=Lab(8130,'?1950&test',w=740,h=342,dpr=1.5,ios=True,ls={'check-six-1950':{'gfx':'1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); post.draw = () => {}; }"); L.ev(mis.BOT, mis.KIND['good']); L.ev("() => TOUR.start(3, 1, 1)")
for _ in range(600):
    L.g.wait_for_timeout(100); L.step(6,30)
    if L.ev("() => !SCENE.S.dark && WAR.S.on && WAR.S.state === 'fly' && fight.play.T > 9"): break
P=[]
for k in R:
    L.ev("k => { COMM.clear(); COMM.say(k, { cut: 1 }); }",k); L.step(12,30); L.ev("() => { post.draw = R0; }"); L.step(2,60); P.append(L.shot(f'sub_{k}',90)); L.ev("() => { post.draw = () => {}; }")
print(L.errs[:3]); sheet(P,L.out+'subs.jpg',2,740); L.close(); print(R)
