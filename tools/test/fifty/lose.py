"""일부러 떨어진 뒤, 떨어지는 화면이 지나고 그 대목이 다시 시작하는지 본다. 화면을 눌러 일찍 넘기는 것도 본다. 떨어지는 화면이나 다시 하기를 고쳤으면 돌린다
  python3 lose.py 8160 2,3,4 [그림이름]      그 임무들의 날아다니는 대목을 모두. 그림이름을 쓰면 떨어지는 동안을 네 번씩 찍는다(CS_OUT 아래). 대목 하나에 5~10초
  2편은 101,102 처럼. 손을 못 대는 대목(이야기만 나오는 곳)은 건너뛴다. 5번의 맞대결은 여기 없고 tries.py 로 본다"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *; import mis
port = int(sys.argv[1]); N = [int(x) for x in sys.argv[2].split(',')]; pic = sys.argv[3] if len(sys.argv) > 3 else ''; bad = 0; P = []
Q = '?1975' if N[0] > 100 else '?1950'
L = Lab(port, Q + '&test', w=844, h=390, dpr=1, ios=True, ls={'check-six-' + Q[1:]: {'gfx': '1' if pic else '0'}}); L.g.set_default_timeout(60000); L.ready(t=600000); L.hold()
L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); }"); L.ev(mis.BOT, mis.KIND['mid']); L.step(2)
LOOK = "() => ({ dead: +(WAR.S.dead || 0).toFixed(2), hp: fight.me.hp | 0, T: +(fight.play.t || 0).toFixed(1), part: WAR.S.n, shot: !!WAR.S.shot, failed: !!WAR.S.failed, say: COMM.S.ban?.more || '' })"
FREE = "() => !fight.play.mute && !fight.play.hold && !WAR.S.shot && !RISE.S.on && !CODA.S.on && WAR.S.on && fight.me.alive"
for n in N:
    for i, parts in L.ev("n => TOUR.M[n].line.map((l, i) => l.fly ? [i, l.fly.parts.length] : 0).filter(Boolean)", n):
        for p in range(parts):
            L.ev("([n, i, p]) => { window.W0 = fight; CODA.stop(); TOUR.start(n, i, p); }", [n, i, p]); L.g.wait_for_function("([n, i]) => fight && fight !== W0 && WAR.S.on && WAR.S.D === TOUR.M[n].line[i].fly && fight.play.run", arg=[n, i]); t = 0; free = 0
            while t < 60 and free < 2 and L.ev("() => WAR.S.on && WAR.S.n") == p: L.step(15, 60); t += .25; L.ev("() => { if (RISE.S.on && RISE.S.t > .5) RISE.skip(); }"); free = free + .25 if L.ev(FREE) else 0
            if free < 2: print([n, i, p], '손을 못 대는 대목', round(t), '초', flush=True); continue
            for tap in (0, 1):      # 한 번은 끝까지 보고, 한 번은 눌러서 넘긴다
                L.ev("() => { fight.me.hp = 0; }"); k = 0
                while k < 60 and not L.ev(LOOK)['dead']: L.step(1, 60); k += 1
                s0 = L.ev(LOOK); t = 0
                if not s0['dead'] and s0['hp'] > 0: print([n, i, p], '이야기가 살려 두는 대목', s0['hp'], flush=True); break
                if not s0['dead']: bad += 1; print([n, i, p], '안 떨어짐', s0, flush=True); break
                while t < 6 and L.ev(LOOK)['dead']:
                    if pic and not tap and round(t, 2) in (.2, .6, 1.2, 2.0): L.ev("() => draw_(true)"); L.step(3, 60); P.append(L.shot(f'{pic}_{len(P):02d}', 88)); L.ev("() => draw_(false)"); t += .05
                    if tap and abs(t - 1.5) < .03: L.ev("() => dispatchEvent(new PointerEvent('pointerdown'))")
                    L.step(3, 60); t = round(t + .05, 2)
                a = time.time()      # 다시 시작하는 것은 실제 시간으로 기다린다(기체와 땅을 확인한 다음에 판을 새로 차린다)
                try: L.g.wait_for_function("() => fight.me.hp > 90 && fight.me.alive && fight.play.run", timeout=8000); back = time.time() - a
                except Exception: back = -1
                L.step(30, 60); s = L.ev(LOOK); ok = back >= 0 and s['part'] == p and t < (1.9 if tap else 4) and not L.errs; bad += not ok
                print([n, i, p], '누름' if tap else '그냥', s0['say'], f"{t:.1f}초 뒤 다시(차리는 데 {back:.2f}초)", '' if ok else f'문제 {s}', L.errs[:1] or '', flush=True); L.errs.clear(); free = 0; t = 0
                while t < 60 and free < 2: L.step(15, 60); t += .25; L.ev("() => { if (RISE.S.on && RISE.S.t > .5) RISE.skip(); }"); free = free + .25 if L.ev(FREE) else 0
                if free < 2: print([n, i, p], '다시 시작한 뒤 손을 못 댐', L.ev(LOOK), flush=True); bad += 1; break
if P: sheet(P, L.out + pic + '.jpg', cols=4, w=480)
print('문제', bad); L.close(); sys.exit(1 if bad else 0)
