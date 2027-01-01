"""그림 없이 숫자만. 구름 속에서 옮긴 뒤 첫 교차가 어디서 나는지 본다"""
import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty')
from pads import *
kind = sys.argv[1] if len(sys.argv) > 1 else 'good'; n = int(sys.argv[2]) if len(sys.argv) > 2 else 3; pre = sys.argv[3] if len(sys.argv) > 3 else ''
L = Lab(8130, '?1950', w=844, h=390, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(BOT, KIND[kind]); L.step(2); L.ev("() => { SCENE.start(); }")
START = "() => { SCENE.again('gorge'); const P = fight.play, q = PEAKS.at(7150); P.sp = 7150; P.sm = 7380; P.rev = { st: 3 }; P.slid = 1; P.armor = 44; fight.me.pos = add(q.p, [0, 92, 0]); fight.me.f = fight.me.nose = q.f; fight.me.V = 165; const m = PEAKS.at(7380); fight.foe.pos = add(m.p, [0, 95, 0]); fight.foe.f = m.f; fight.foe.rail = { k: 'road', j: 0, jt: 0, v: 175 }; SCENE.S.white = 0; }"
for i in range(n):
    L.ev(START); 
    if pre: L.ev(pre)
    t = 0; last = None; out = []
    while t < 60:
        L.step(2, 60); t += 2 / 60; s = L.ev("() => { const P = fight.play, o = fight.foe, me = fight.me, q = MIG52.sd(me.pos); return [P.beat, P.k, !!o.rail?.faced, me.rail?.k || '', P.shape && P.ring ? P.shape + P.ring.st : '', +P.t.toFixed(2), Math.round(len(sub(o.pos, me.pos))), Math.round(me.pos[1]), Math.round(o.pos[1]), Math.round(q[0]), Math.round(q[1]), Math.round(P.armor), Math.round(me.hp), MIG52.rel(me, o).map(Math.round).join('/')]; }"); key = tuple(s[:5])
        if key != last: out.append(f"{t:5.1f} {s[0]} k{s[1]} {'향함' if s[2] else ''} {s[3]} {s[4]} D{s[6]} y{s[7]}/{s[8]} sd {s[9]}/{s[10]} 남은{s[11]} 몸{s[12]} rel {s[13]}")
        last = key
        if s[0] in ('sign', 'dead', 'fall'): break
    print('---', kind, i); print('\n'.join(out), flush=True)
print(L.errs[:3]); L.close()
