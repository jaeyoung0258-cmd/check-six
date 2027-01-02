"""따라가기로 싸우는 동안 속도가 얼마나 죽는지. 따라가기나 적의 움직임을 고친 뒤에 돌린다
  python3 stall.py '{"at": [[3, 1, 1], [7, 2, 1], [8, 1, 0]], "times": 3, "kind": "mid", "port": 8951}'
    at [임무, 줄, 구간]을 늘어놓은 것   times 몇 번씩   kind 솜씨(mis.py 와 같음)   cap 한 번의 최대 초
  프로펠러기는 초속 70m, 제트기는 110m보다 느린 동안을 센다. '가장 긴 느림'이 7초를 넘으면 쫓다가 힘이 빠진 것이니 war.js 의 climb_ 를 본다"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *; import mis
q = {"at": [[3, 1, 1]], "times": 3, "kind": "mid", "port": 8951, "cap": 200, **json.loads(sys.argv[1])}
L = Lab(q['port'], '?1950&test', w=844, h=390, dpr=.3, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(600000); L.ready(t=600000); L.hold(); L.ev("() => { post.draw = () => {}; }"); L.ev(mis.BOT, mis.KIND[q['kind']])
LOOK = """() => { const w = fight, P = w?.play, m = w?.me, e = w?.foe; return { i: TOUR.S.i, n: WAR.S.n, V: m?.V || 0, up: m ? Math.round(Math.asin(Math.max(-1, Math.min(1, m.f[1]))) * 57.3) : 0, on: !!GRIP.S.chase, hold: !!(P?.hold || WAR.S.shot), mv: m?.move?.id || '', dead: !!WAR.S.dead, e: e && e.alive && !e.sunk ? [Math.round(len(sub(e.pos, m.pos))), Math.round(e.pos[1] - m.pos[1])] : null, T: +(P?.t || 0).toFixed(1) }; }"""
for at in q['at']:
    for k in range(q['times']):
        L.step(2); L.ev("([n, i, p]) => { window.OLD = fight; CODA.stop(); TOUR.start(n, i, p); }", at); L.g.wait_for_function("([n, i, p]) => fight && fight !== OLD && WAR.S.on && fight.play.run && TOUR.S.id === n && TOUR.S.i === i && WAR.S.n === p", arg=at); t = 0; R = []; end = '시간'
        while t < q['cap']:
            L.step(15, 60); t += .25; s = L.ev(LOOK)
            if s['dead']: end = '떨어짐'; break
            if s['i'] != at[1] or s['n'] > at[2]: end = '넘어감'; break
            if not s['hold'] and s['V'] > 0: R.append(s)
        lim = 110 if L.ev("() => /mig|f86/.test(fight?.me?.type || '')") else 70; run = 0; best = (0, None); cur = None
        for r in R:
            if r['V'] < lim:
                cur = cur or r; run += .25
                if run > best[0]: best = (run, cur)
            else: run = 0; cur = None
        print(at, end, f"{t:.0f}초", f"| {lim}m/s 보다 느림 {sum(r['V'] < lim for r in R) / max(1, len(R)):.0%}", f"| 가장 느릴 때 {min([r['V'] for r in R] or [0]):.0f}", f"| 가장 긴 느림 {best[0]}초", {x: best[1][x] for x in ('T', 'up', 'on', 'mv', 'e')} if best[1] else '', flush=True)
print('오류', L.errs[:3]); L.close()
