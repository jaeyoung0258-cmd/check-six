import sys
from run import *
L=Lab(8130,'?1950',w=874,h=402,dpr=3,ios=True,ls={'check-six-1950':{'gfx':'3'}}); L.g.set_default_timeout(170000); L.ready(t=280000); L.hold(); L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; }"); t=time.time(); L.step(2); print('level', L.ev("() => [level, few, renderer.domElement.width, renderer.domElement.height]"), round(time.time()-t,1)); P=[]
def cap(n,at,secs,extra=None):
    L.ev(f"() => {{ SCENE.start(); {'SCENE.again(%r);'%at if at else ''} draw_(false); }}"); L.step(int(secs*60),60)
    if extra: extra()
    L.ev("() => draw_(true)"); L.step(4,60); P.append(L.shot(f'h3_{n}',92)); print(n, L.ev("() => [fight.play.beat, +fight.play.t.toFixed(1)]"), round(time.time()-t,1), L.errs[:2])
P.append(L.shot('h3_cover',92))
import os
for n in (sys.argv[1:] or ['one','gorge','slide','sun','late']): cap(n, *{'one':('',10.5),'gorge':('gorge',5.2),'slide':('gorge',14.6),'sun':('gorge',22.5),'late':('gorge',34)}[n])
L.close()
