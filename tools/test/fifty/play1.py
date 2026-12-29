"""첫 장면부터 돌려 보기. 자동 조종으로 날리며 몇 초마다 찍는다"""
import sys
from lab2 import *
import json
from pads import BOT, KIND
AUTO = "() => { window.AP = { on: 1 }; (" + BOT + ")(" + json.dumps(KIND["good"]) + "); }"      # 여러 도구가 함께 쓰는 자동 조종. pads.py 의 good
if __name__ == '__main__':
    secs = float(sys.argv[1]) if len(sys.argv) > 1 else 12; every = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0; tag = sys.argv[3] if len(sys.argv) > 3 else 'play'; at = sys.argv[4] if len(sys.argv) > 4 else ''
    L = Lab(8130, '?1950', dpr=1); t0 = time.time()
    try: L.ready(t=200000)
    except Exception as e: print('NOT READY', str(e)[:200], L.errs[:6], L.logs[-8:]); L.close(); sys.exit()
    L.hold(); L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; }"); L.step(3); P = [L.shot(tag + '_00')]
    L.ev("() => { SCENE.start(); }") if not at else L.ev(f"() => {{ SCENE.start(); SCENE.again('{at}'); }}")
    n = int(secs * 30); k = max(1, int(every * 30)); done = 0
    while done < n:
        L.step(k, 30); done += k; P.append(L.shot(f'{tag}_{len(P):02d}')); s = L.ev("() => { const w = fight, P = w.play, me = w.me, o = w.foe; return [P.beat, P.mode, +P.t.toFixed(1), Math.round(P.armor), Math.round(me.hp), Math.round(me.V), Math.round(len(sub(me.pos,o.pos))), Math.round(P.sp||0), Math.round(P.sm||0), Math.round(me.pos[1]), Math.round(P.high||0), SCENE.S.state, bits.length]; }"); print(round(done/30,1), s)
        if L.errs: print('ERR', L.errs[:3]); break
    sheet(P, f'{os.environ.get("CS_OUT", "work/out/")}{tag}_sheet.jpg', cols=3, w=560); print('sec', round(time.time() - t0), L.errs[:4], L.ev("() => fight.play.log")); L.close()
