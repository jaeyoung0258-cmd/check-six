"""기동마다 한 번씩 걸어 보고 상대와의 자리, 끝난 때, 이상한 튐을 본다"""
import sys
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from pads import *
L = Lab(8130, '?1950', w=874, h=402, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; const r = SCENE.keys; SCENE.keys = () => { const k = r(); k.thr = 1; return k; }; }"); L.step(2)
for id in ['break','barrel','scissors','spiral','splits','immel','extend','boom','hiyo','loyo']:
    for when in (['fast','far','near'] if id not in ('hiyo','loyo','boom') else ['past']):
        L.ev(f"() => {{ SCENE.open(); SCENE.start(); SCENE.again('one'); GRIP.follow(2); const w = fight, P = w.play; P.killer = '{when}'; }}"); L.ev(f"() => {{ const P = fight.play; P.killer = '{when}'; }}")
        # 원하는 단계가 될 때까지
        for i in range(400):
            L.step(3,60)
            if L.ev(f"() => fight.play.mode === '{when}' && " + ("(fight.play.ring && fight.play.ring.T - fight.play.ring.t < .7)" if when!='past' else "fight.play.ft > 1")): break
        L.ev("() => { window.JP = 0; window.q0 = null; window.TT = fight.t; }"); L.ev(f"() => doMove('{id}')"); st=L.ev("() => [fight.me.move && fight.me.move.id, note && note.s]"); jump=0; end=None; low=9e9; rows=[]
        for i in range(140):
            L.step(3,60); r=L.ev("() => { const w = fight, o = w.foe, me = w.me, q = [o.pos, w.t, w.play.mode, me.pos, me.V, me.pos[1] - me.ground, me.move && me.move.id, me.alive]; const d = q0 && q0[2] === q[2] ? len(sub(o.pos, q0[0])) / Math.max(.001, w.t - q0[1]) : 0; q0 = q; return [d, q[2], q[4], q[5], q[6], me.hp, len(sub(o.pos, me.pos)), w.t - TT, me.f[1]]; }")
            jump=max(jump,r[0]); low=min(low,r[3]); 
            if end is None and r[4]!=id: end=round(r[7],1)
            if r[5]<=0: break
        print(id, when, st, '끝', end, '상대 최고 속도', round(jump), '가장 낮은 높이', round(low), 'hp', round(r[5]), '지금', r[1], 'V', round(r[2]), L.errs[:1], flush=True)
L.close()
