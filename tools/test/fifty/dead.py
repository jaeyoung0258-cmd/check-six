"""격추와 충돌 때의 화면. python3 dead.py 이름 단계 초 [hit|crash]"""
import sys, os
from run import *
tag,at,secs,how=sys.argv[1],sys.argv[2],float(sys.argv[3]),sys.argv[4]; G=os.environ.get('GFX','2')
L=Lab(8130,'?1950',w=874,h=402,ios=True,ls={'check-six-1950':{'gfx':G}}); L.ready(t=200000); L.hold(); L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; }"); L.step(2); L.ev(f"() => {{ SCENE.start(); SCENE.again('{at}'); draw_(false); }}"); L.step(int(secs*60),60); P=[]
if how=='hit': L.ev("() => { fight.me.hp = 0; fight.me.why = 'wing'; fight.me.hitBy = { by: fight.foe, how: 'gun', t: fight.t }; }")
info="() => [fight.play.beat, +fight.play.t.toFixed(2), +SCENE.S.dead?.toFixed?.(2), fight.me.alive, fight.me.why, fight.me.hp|0, bits.length, fight.me.pos.map(Math.round).join(), +SCENE.S.rate.toFixed(2)]"
if how=='crash': L.ev("() => { const w = fight; w.me.f = norm([w.me.f[0] * .3, -.95, w.me.f[2] * .3]); w.me.pos = [w.me.pos[0], groundAt(w.me.pos[0], w.me.pos[2]) + 26, w.me.pos[2]]; w.me.guard = 0; }")
for i in range(16):
    L.ev("() => draw_(true)"); L.step(3,60); P.append(L.shot(f'{tag}_{i:02d}',90)); print(L.ev(info)); L.ev("() => draw_(false)"); L.step(5,60)
sheet(P, f'{os.environ.get("CS_OUT", "work/out/")}{tag}_sheet.jpg',cols=2,w=780); print(L.errs[:3]); L.close()
