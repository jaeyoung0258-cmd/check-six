"""여러 판을 돌려, 단계마다 걸린 시간과 최후의 한 합이 시작되는 자리를 모은다. python3 num2.py 종류 판수"""
import sys; sys.path.insert(0,'/home/claude/check-six/tools/test/fifty'); sys.path.insert(0,'/home/claude/work/look')
from pads import *
from num_start import START
kind = sys.argv[1]; n = int(sys.argv[2])
L = Lab(8130, '?1950', w=844, h=390, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(BOT, KIND[kind]); L.step(2); L.ev("() => { SCENE.start(); }")
for i in range(n):
    L.ev(START); t = 0; cross = []; spent = 0; faced = 0; start = 0; last = None; res = ''
    while t < 150:
        L.step(3, 60); t += 3 / 60; s = L.ev("() => { const P = fight.play, o = fight.foe, me = fight.me, q = MIG52.sd(me.pos); return [P.beat, P.k, P.pass || 0, P.spent ? 1 : 0, Math.round(q[0]), Math.round(q[1]), Math.round(me.pos[1]), Math.round(P.armor), Math.round(me.hp), SCENE.S.white > .5 ? 1 : 0]; }")
        if last and s[0] == 'joust' and last[0] == 'rise': start = t
        if last and s[0] == 'joust' and s[1] == 2 and last[1] == 1: cross.append((round(t - start, 1), s[4], s[5], s[6], s[7]))
        if last and s[0] == 'last' and last[0] in ('joust',): res = f"마지막까지 {t - start:.1f}s 교차 뒤 {t - start - cross[-1][0]:.1f}s 자리 {s[4]}/{s[5]} y{s[6]} 흰화면 {s[9]}"
        if last and s[0] == 'dead' and last[0] != 'dead': res += f" 죽음({last[0]})"
        last = s
        if s[0] in ('sign', 'fall'): break
        if s[0] == 'dead': break
    print(kind, i, '교차', cross, res, flush=True)
print(L.errs[:3]); L.close()
