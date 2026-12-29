"""버튼으로 노는 흉내를 그려서 본다. python3 seq.py 이름 종류 초 간격 [시작 단계] [찍기 시작 초] [가로] [세로]"""
import sys, os
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from pads import *
tag,kind=sys.argv[1],sys.argv[2]; secs=float(sys.argv[3]); every=float(sys.argv[4]); at=sys.argv[5] if len(sys.argv)>5 and sys.argv[5]!='-' else ''; t0=float(sys.argv[6]) if len(sys.argv)>6 else 0; w=int(sys.argv[7]) if len(sys.argv)>7 else 874; h=int(sys.argv[8]) if len(sys.argv)>8 else 402
G=os.environ.get('GFX','2'); pre=os.environ.get('PRE','')
L = Lab(8130, '?1950', w=w, h=h, ios=True, ls={'check-six-1950': {'gfx': G}}); L.ready(t=240000); L.hold(); L.ev(BOT, KIND[kind]); L.ev("() => { window.R0 = renderer.render.bind(renderer); window.draw_ = on => { renderer.render = on ? R0 : () => {}; }; }"); L.step(2); L.ev("() => { SCENE.start(); }")
if at: L.ev(f"() => SCENE.again('{at}')")
if pre: L.ev(pre)
if t0: L.ev("() => draw_(false)"); L.step(int(t0*60),60)
n=int(secs/every); k=max(1,int(every*60)); P=[]
for i in range(n):
    L.ev("() => draw_(false)"); L.step(max(1,k-3),60); L.ev("() => draw_(true)"); L.step(3,60); P.append(L.shot(f'{tag}_{i:02d}')); s=L.ev("() => { const w = fight, P = w.play, me = w.me, r = MIG52.rel(me, w.foe); return [P.beat, P.mode, P.t.toFixed(1), 'arm'+P.armor.toFixed(0), 'hp'+(me.hp|0), 'V'+me.V.toFixed(0), r.map(Math.round).join(','), me.move?me.move.id:'', P.ring?P.shape+' '+(P.ring.T-P.ring.t).toFixed(2)+' ok'+P.ring.ok:'', P.rev?'rev'+P.rev.st:'', GRIP.following()?'F':'']; }"); print(i, *s)
sheet(P, f'{os.environ.get("CS_OUT", "work/out/")}{tag}_sheet.jpg', cols=3, w=620); print(L.errs[:4]); L.close()
