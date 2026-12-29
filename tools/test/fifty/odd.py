"""엉뚱하게 날 때 멈추거나 갇히지 않는지. 조종을 한 가지로 고정한다"""
import sys
from run import *
CASES=[('one','dive',"k.x=0;k.y=-1",26),('one','loop',"k.x=0;k.y=1",30),('one','away',"k.x=.35;k.y=0",40),('gorge','climb',"k.x=0;k.y=1",40),('gorge','back',"k.x=(fight.play.t<6)?1:0;k.y=.15",60),('gorge','still',"k.x=0;k.y=0",50),('gorge','slow',"k.x=0;k.y=0;k.thr=0",50),('joust','turn',"k.x=1;k.y=0",30),('joust','still',"k.x=0;k.y=0",40)]
want=sys.argv[1:]
L=Lab(8130,'?1950',w=874,h=402,ios=True,ls={'check-six-1950':{'gfx':'0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; const real = SCENE.keys; window.ODD = null; SCENE.keys = () => { const k = real(); if (ODD && SCENE.S.state === 'fly') { k.quick = 10; k.thr = 1; ODD(k); } return k; }; }"); L.step(2)
for at,name,js,secs in CASES:
    if want and name not in want: continue
    L.ev(f"() => {{ SCENE.open(); SCENE.start(); SCENE.again('{at}'); window.ODD = k => {{ {js} }}; }}"); rows=[]
    for i in range(int(secs//4)):
        L.step(240,60); rows.append(L.ev("() => { const P = fight.play, me = fight.me; return [P.beat, P.mode, +P.t.toFixed(0), me.hp|0, Math.round(me.pos[1]), Math.round(me.V), Math.round(P.sp||0), Math.round(P.sm||0), Math.round(P.high||0), Math.round(len(sub(me.pos, fight.foe.pos))), me.why||'']; }"))
    print('==',at,name,L.ev("() => fight.play.log.map(q => q[0] + '@' + q[1]).join(' ')")); [print('  ',*r) for r in rows]
print(L.errs[:3]); L.close()
