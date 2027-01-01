"""임무의 한 토막을 돌리며 촘촘히 찍는다. 카메라나 장면을 고치고 눈으로 볼 때
  python3 seg.py '{"at": [2, 5, 0], "from": 8, "until": 16, "every": 0.6, "name": "s1", "gfx": 2, "port": 8204}'
    at [임무, 줄, 구간]   from/until 찍을 구간(초)   every 간격   kind 솜씨(mis.py 와 같음)   cols, cell 한 장에 늘어놓는 칸 수와 폭
    js 그때그때 돌릴 것. null 이 아닌 것을 돌려줄 때까지 jsat 초부터 되풀이한다   after [앞, 뒤] js 가 끝난 때부터 찍을 구간(초)
  CS_OUT 아래에 <이름>.jpg 를 남긴다"""
import sys, json, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *; import mis
q = {"at": [2, 5, 0], "port": 8204, "until": 20, "from": 0, "every": 1, "name": "seg", "kind": "mid", "gfx": 1, "dpr": 1, "cols": 4, "cell": 480, "bot": 1, "js": None, "hook": None, "log": 1, "fps": 60, **json.loads(sys.argv[1])}
L = Lab(q['port'], '?1950&test', w=q.get('w', 844), h=q.get('h', 390), dpr=q['dpr'], ios=True, ls={'check-six-1950': {'gfx': str(q['gfx'])}}); L.g.set_default_timeout(600000); L.ready(t=600000); L.hold()
L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); const t = WAR.take; WAR.take = () => { const o = post.draw; post.draw = R0; try { t(); } finally { post.draw = o; } }; }")
if q['bot']: L.ev(mis.BOT, mis.KIND[q['kind']])
L.step(2)
if q['hook']: L.ev(q['hook'])
L.ev("([n, i, p]) => TOUR.start(n, i, p)", q['at']); L.g.wait_for_function("() => fight && WAR.S.on && fight.play.run || CODA.S.on"); L.step(3)
t = 0; P = []; nxt = q['from']; INFO = "() => { const w = fight, P = w?.play, m = w?.me; return [TOUR.S.i, CODA.S.on ? CODA.id : 'p' + WAR.S.n, +(P?.t || 0).toFixed(1), m ? m.pos.map(Math.round) : 0, m ? [Math.round(m.hp), Math.round(m.V)] : 0, COMM.S.goal?.s || '', COMM.S.cur?.id || '', window.NOTE ? NOTE() : '']; }"; was = None
while t < q['until']:
    L.step(round(q['fps'] * .1), q['fps']); t += .1; s = L.ev(INFO)
    if q['log'] and (s[6] != was or abs(t % 2) < .05): print(round(t, 1), json.dumps(s, ensure_ascii=False), flush=True); was = s[6]
    if t >= nxt - 1e-6 and t >= q['from']:
        L.ev("() => draw_(true)"); L.step(2, 60); t += 2 / 60; P.append(L.shot(f"{q['name']}_f{len(P):03d}", 90)); L.ev("() => draw_(false)"); nxt += q['every']
    L.ev("() => { const e = document.getElementById('dkGo'); if (e && e.offsetParent && DESK.S.u > 2 && !DESK.S.go) e.click(); }")
    if q['js'] and t >= q.get('jsat', 0):
        r = L.ev(q['js'])
        if r is not None:
            print('js', round(t, 1), r, flush=True); q['js'] = None
            if 'after' in q: q['from'] = nxt = t + q['after'][0]; q['until'] = t + q['after'][1]
    if L.errs: print('오류', L.errs[:3], flush=True); L.errs.clear()
sheet(P, f"{os.environ.get('CS_OUT', 'work/out/')}{q['name']}.jpg", cols=q['cols'], w=q['cell']); print(len(P)); L.close()
