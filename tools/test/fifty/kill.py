import os
"""정면 승부와 마지막 폭발. joust 에서 시작해, 자동 조종이 못 맞혀도 정한 때 터뜨린다"""
import sys
from run import *
tag=sys.argv[1]; hit=float(sys.argv[2]) if len(sys.argv)>2 else 6.2; n=int(sys.argv[3]) if len(sys.argv)>3 else 14; gap=int(sys.argv[4]) if len(sys.argv)>4 else 18; dpr=float(sys.argv[5]) if len(sys.argv)>5 else 1; pre=int(sys.argv[6]) if len(sys.argv)>6 else 2
G=os.environ.get('GFX',''); L=Lab(8130,'?1950',w=874,h=402,dpr=dpr,ios=bool(G),ls={'check-six-1950':{'gfx':G}} if G else None); L.ready(t=200000); L.hold(); L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; }"); L.step(2); L.ev("() => { SCENE.start(); SCENE.again('joust'); }"); HP=os.environ.get('HP'); L.ev("h => { if (h) { fight.me.hp = +h; for (const k in fight.me.fit) fight.me.fit[k] = Math.min(fight.me.fit[k], .55); } }", HP)
P=[]; info="() => { const w = fight, P = w.play; return [P.beat, +P.t.toFixed(2), P.armor|0, Math.round(len(sub(w.me.pos, w.foe.pos))), +SCENE.S.rate.toFixed(2), bits.length, w.foe.why, w.me.hp|0]; }"
L.ev("() => draw_(false)"); L.step(40,60)
for i in range(pre): L.ev("() => draw_(true)"); L.step(5,60); P.append(L.shot(f'{tag}_{len(P):02d}',92)); print(L.ev(info)); L.ev("() => draw_(false)"); L.step(60,60)
d=0
while d<900:
    s=L.ev(info); d+=1
    if s[0]=='kill': break
    if s[3]<hit*100 and s[0]=='joust' and s[1]>1: L.ev("() => { fight.play.armor = 0; }")
    L.step(1,60)
print('few', L.ev('() => [few, level, LEVEL0, W, H, renderer.domElement.width, renderer.domElement.height]')); print('kill at', L.ev(info))
for i in range(n):
    if i==14: gap=44
    L.ev("() => draw_(true)"); L.step(5,60); P.append(L.shot(f'{tag}_{len(P):02d}',92)); print(L.ev(info)); L.ev("() => draw_(false)"); L.step(max(1,gap-5),60)
sheet(P, f'{os.environ.get("CS_OUT", "work/out/")}{tag}_sheet.jpg',cols=2,w=840); print(L.errs[:3]); L.close()
