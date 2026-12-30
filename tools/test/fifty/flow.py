"""장 전체를 저절로 이어서 날려 본다. python3 flow.py [시작 번호] [솜씨] [초] [묶은 판이면 1]"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *; import mis; from run import AUTO
a = sys.argv; no = int(a[1]) if len(a) > 1 else 0; kind = a[2] if len(a) > 2 else 'good'; cap = float(a[3]) if len(a) > 3 else 600
L = Lab(8130, '?1950', w=844, h=390, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { window.R0 = renderer.render.bind(renderer); renderer.render = () => {}; }"); L.ev(AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; }"); L.ev(mis.BOT, mis.KIND[kind]); L.step(2); L.ev("n => { n ? TOUR.start(n) : document.getElementById('ffGo').click(); }", no)
t = 0; last = None; log = 0; w0 = time.time()
while t < cap:
    if L.ev("() => SCENE.S.dark && SCENE.S.state !== 'end'"): L.g.wait_for_timeout(150)
    L.step(15, 60); t += .25; s = L.ev("() => { const w = fight, P = w.play; return { id: TOUR.S.id, i: TOUR.S.i, war: WAR.S.on ? WAR.S.n : '-', st: SCENE.S.state, dark: SCENE.S.dark || 0, coda: CODA.S.on ? CODA.id : '', beat: P.beat || '', T: +(P.T || P.time || 0).toFixed(0), k: P.kills, hp: w.me.hp | 0, same: WAR.S.same }; }"); key = (s['id'], s['i'], s['war'], s['coda'], s['dark'], s['same'], s['st'], s['beat'])
    if key != last or t >= log: print(f'{t:6.1f} {time.time() - w0:5.0f}s', json.dumps(s, ensure_ascii=False).replace('"', ''), flush=True); last = key; log = t + 30
    if s['st'] == 'end': break
    if L.errs: print('ERR', L.errs[:3], flush=True); break
print('끝', t, L.errs[:3]); L.close()
