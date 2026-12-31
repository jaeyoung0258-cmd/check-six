"""임무를 저절로 날리면서, 말이 언제 나오고 얼마나 이어지고 끊기는지 적는다.  python3 air.py 임무 [구간] [솜씨] [초]
  앞의 말이 끝나고 다음 말까지의 틈, 다른 말에 잘린 초(잘림), 앞의 말에 겹친 초(겹침)를 본다"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *; import mis
a = sys.argv; no = int(a[1]); part = int(a[2]) if len(a) > 2 else 0; kind = a[3] if len(a) > 3 else 'good'; cap = float(a[4]) if len(a) > 4 else 400
L = Lab(8130, '?1950', w=640, h=300, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(400000); L.ready(t=300000); L.hold(); L.ev("() => { post.draw = () => {}; }"); L.ev(mis.BOT, mis.KIND[kind]); L.step(2)
if os.environ.get('HOT'): L.ev("L => { for (const k of L) if (VOXTAB[k]) { VOXTAB[k][3] ||= 0; VOXTAB[k][4] = 1; } }", os.environ['HOT'].split())
L.ev("() => { window.VLOG = []; const st = COMM.step; let last = null, T = 0; COMM.step = dt => { st(dt); T += dt; const c = COMM.cur; if (c === last) return; if (last) { const q = VLOG[VLOG.length - 1]; q.end = T; q.left = last.T - last.t; } if (c) VLOG.push({ id: c.id, s: c.s, who: c.who, at: T, T: c.T, hot: c.hot ? 1 : 0, room: c.room ? 1 : 0 }); last = c; }; }")
L.ev("([n, i, p]) => TOUR.start(n, i, p)", [no, 0, part]); t = 0; n = 0; prev = None
while t < cap:
    L.step(30, 60); t += .5; L.ev("() => { const e = document.getElementById('dkGo'); if (e && e.offsetParent && DESK.S.id !== 'r' && DESK.S.u > 2.2 && !DESK.S.go) e.click(); }"); A = L.ev("() => VLOG")
    while n < len(A) and ('end' in A[n]):
        q = A[n]; n += 1; gap = q['at'] - prev['end'] if prev else 0; note = f"잘림 {q['left']:.2f}" if q['left'] > .46 else f"겹침 {q['left']:.2f}" if q['left'] > .02 else ''; print(f"{q['at']:7.2f} {'급' if q['hot'] else ' '} {q['id']} {q['T']:4.1f}초  앞과 {gap:5.2f}  {q['who']} {q['s'][:34]}  {note}", flush=True); prev = q
    s = L.ev("() => ({ st: SCENE.S.state, on: WAR.S.on, coda: CODA.S.on ? CODA.id : '', id: DESK.S.id })")
    if L.errs: print('ERR', L.errs[:3]); break
    if s['coda'] == 'brr' and s['id'] == 'r' or s['st'] in ('end', 'cover') and t > 5: break
print('끝', t, L.errs[:3]); L.close()
