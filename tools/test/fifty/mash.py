"""아무렇게나 누르는 사람으로 대목마다 돌려, 멈추거나 튕기는 곳을 찾는다. 기동을 쉬지 않고 튕기고, 스틱을 휘젓고, 나온 버튼을 아무 때나 누른다
  python3 mash.py '{"at": [[4, 2, 1], [5, 1, 0]], "times": 2, "cap": 150, "port": 8250}'
    at 대목들 [임무, 줄, 구간]   times 대목마다 몇 번   cap 한 번의 최대 초   seed 난수   god 1 이면 죽지 않는다(끝까지 가 보려고)"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *
q = {"at": [[4, 2, 1]], "times": 2, "cap": 150, "port": 8250, "seed": 1, "god": 1, **json.loads(sys.argv[1])}
MASH = """seed => { let r = seed * 7919 + 13; const R = () => (r = (r * 16807) % 2147483647) / 2147483647, real = SCENE.keys, IDS = ['break', 'scissors', 'immel', 'splits', 'hiyo', 'loyo', 'barrel', 'spiral', 'break']; window.MASH = { n: 0, err: 0, moves: 0, btn: 0 }; let nx = 0, kx = 0, ky = 0, tk = 0, f = 0, th = 1;
  SCENE.keys = () => { const k = real(), dt = WAR.S.dt || 1 / 60; if (!WAR.S.on || CODA.S.on) return k; nx -= dt; tk -= dt; if (tk < 0) { tk = .2 + R() * 1.2; kx = R() * 2 - 1; ky = R() * 2 - 1; f = R() < .6; th = R() < .2 ? 0 : 1; } if (nx < 0) { nx = .15 + R() * 1.6; if (!$('moves')?.hidden || R() < .5) { try { doMove(IDS[R() * IDS.length | 0]); MASH.moves++; } catch (e) { console.error('doMove ' + e.stack); } } for (const id in WAR.S.btn) if (!WAR.S.btn[id].hidden && R() < .35) { WAR.press(id); MASH.btn++; } if (fight.play.bomb && R() < .2) fight.play.bomb(); }
    if (fight.play.hold || WAR.S.shot) return k; k.x = kx; k.y = ky; k.fire = f; k.thr = th; if (fight.play.cam) { fight.play.trig = f; k.fire = false; } return k; };
  const st = COMM.step; COMM.step = dt => { st(dt); if (window.GOD && fight?.me && WAR.S.on && fight.me.hp < 30) fight.me.hp = 60; if (fight?.me?.move) MASH.on = (MASH.on || 0) + dt; }; }"""
L = Lab(q['port'], '?1950&test', w=844, h=390, dpr=.3, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(600000); L.ready(t=600000); L.hold(); L.ev("() => { post.draw = () => {}; }"); L.ev(MASH, q['seed']); L.ev("v => { window.GOD = v; }", q['god']); bad = 0
for at in q['at']:
    for k in range(q['times']):
        L.ev("([n, i, p]) => { CODA.stop(); TOUR.start(n, i, p); }", at); n = 0; t = 0; end = '시간'
        while not L.ev("() => !!(fight && WAR.S.on && fight.play.run && !SCENE.S.dark && TOUR.S.on)") and n < 1200: L.g.wait_for_timeout(40); L.step(1, 30); n += 1
        if n >= 1200: print(at, k + 1, '시작하지 않음', L.errs[:2], flush=True); L.errs.clear(); bad += 1; continue
        while t < q['cap']:
            L.step(15, 60); t += .25; s = L.ev("() => [TOUR.S.i, WAR.S.n, SCENE.S.state, !!WAR.S.dead, !!WAR.S.failed, COMM.S.goal?.s || '', MASH.moves, +(MASH.on || 0).toFixed(1)]")
            if L.errs: end = '오류 ' + str(L.errs[0])[:600]; L.errs.clear(); bad += 1; break
            if s[0] != at[1] or s[1] > at[2]: end = '넘어감'; break
            if s[2] == 'cover': end = '표지로 튕김'; bad += 1; break
        print(at, k + 1, end, round(t), '초', s[3:], flush=True)
print('나쁜 것', bad); L.close()
