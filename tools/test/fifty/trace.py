"""한 판을 잘게 적어 본다. python3 trace.py 종류 초 [시작 단계] [간격]"""
import sys
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from pads import *
kind=sys.argv[1]; secs=float(sys.argv[2]); at=sys.argv[3] if len(sys.argv)>3 and sys.argv[3]!='-' else ''; gap=int(sys.argv[4]) if len(sys.argv)>4 else 30
L = Lab(8130, '?1950', w=874, h=402, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(BOT, KIND[kind]); L.step(2); L.ev("() => { SCENE.start(); }")
if at: L.ev(f"() => SCENE.again('{at}')")
t=0
while t<secs:
    L.step(gap,60); t+=gap/60
    s=L.ev("() => { const w = fight, P = w.play, me = w.me, o = w.foe, s = aimAt(me, o, 0), r = MIG52.rel(me, o); return [P.beat, P.mode, 'n'+P.n, 'ft'+(P.ft||0).toFixed(1), P.dance||'-', 'arm'+P.armor.toFixed(0), 'hp'+(me.hp|0), 'V'+me.V.toFixed(0), 'oV'+o.V.toFixed(0), 'xyz', ...r.map(Math.round), 'err', (s.err*57.3).toFixed(1), 'gate', ((me.p.sight.gate/s.r+.003)*57.3).toFixed(1), me.move?me.move.id:'', GRIP.following()?'F':'', me.firing?'*':'', 'h'+P.hits, P.ring?('R'+(P.ring.T-P.ring.t).toFixed(1)+'/'+P.ring.ok+(P.ring.st?'!':'')):'', 'g'+P.grip.toFixed(1), 'alt'+(me.pos[1]|0), P.beat==='gorge'?('s'+(P.sp|0)+' gap'+((P.sm-P.sp)|0)+' d'+(P.d|0)+' hi'+(P.high|0)+(P.rev?' rev'+P.rev.st:'')):'']; }")
    print(round(t,1), *s, flush=True)
    if s[0]=='after': break
print(L.errs[:3]); L.close()
