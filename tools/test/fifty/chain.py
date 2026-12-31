"""표지에서 '처음부터'를 누르고, 여덟 임무를 끝까지 저절로 이어 간다. 브리핑과 결과의 단추도 누른다.  python3 chain.py [시작 임무] [솜씨] [초]
  각 줄에 걸린 게임 안의 시간과, 실패한 횟수, 오류를 적는다"""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *; import mis; from pads import BOT as DUEL, KIND as DK
a = sys.argv; no = int(a[1]) if len(a) > 1 else -1; kind = a[2] if len(a) > 2 else 'mid'; cap = float(a[3]) if len(a) > 3 else 4000
L = Lab(8130, '?1950&test', w=844, h=390, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { post.draw = () => {}; }"); L.ev(DUEL, DK[kind]); L.ev("() => { window.DBOT = BOT; }"); L.ev(mis.BOT, mis.KIND[kind]); L.step(3)
L.ev("n => { if (n < 0) document.querySelector('#ffList button').click(); else TOUR.start(n, 0); }", no); t = 0; last = None; t0 = 0; w0 = time.time(); out = []; quiet = 0
while t < cap:
    if L.ev("() => SCENE.S.dark && SCENE.S.state !== 'end' && SCENE.S.state !== 'cover'"): L.g.wait_for_timeout(120)
    L.step(30, 60); t += .5; s = L.ev("() => { for (const id of ['dkGo']) { const e = document.getElementById(id); if (e && !e.hidden && e.offsetParent && DESK.S.card > .9) e.click(); } const w = fight, P = w?.play || {}; return { id: TOUR.S.id, i: TOUR.S.i, war: WAR.S.on ? WAR.S.n : '-', st: SCENE.S.state, dark: SCENE.S.dark || 0, coda: CODA.S.on ? CODA.id : '', beat: P.beat || '', same: WAR.S.same || 0, goal: COMM.S.goal?.s || '', hp: w?.me.hp | 0 }; }")
    key = (s['id'], s['i'], s['war'], s['coda'], s['same'], s['st'], s['beat'])
    if key != last: print(f'{t:7.1f} (+{t - t0:5.1f}) {time.time() - w0:5.0f}s', json.dumps(s, ensure_ascii=False).replace('"', ''), flush=True); last = key; t0 = t; quiet = 0
    if s['st'] == 'cover' and t > 5: break
    if L.errs: print('ERR', L.errs[:4], flush=True); break
print('끝', t, L.errs[:4], L.ev("() => localStorage.getItem('check-six-1950-save')")); L.close()
