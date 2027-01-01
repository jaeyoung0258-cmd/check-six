"""아무것도 안 보이는 까만 화면이 얼마나 이어지는지 잰다. 이야기, 브리핑, 출격, 결과, 다음 임무로 넘어가는 곳이 끊겨 보이는지 볼 때
  python3 dark.py '{"at": [6, 0, 0], "to": [7, 0], "cap": 700, "port": 8240, "min": 1.0}'
    at, to, kind, cap 는 walk.py 와 같음   min 이보다 긴 것만 적는다(초). 글자(자막, 카드, 버튼)가 하나라도 보이면 까만 화면으로 치지 않는다
    net 1 이면, 미리 받아 두는 목록(tour.js 의 listOf)에 없어서 그 자리에서 받는 파일을 적는다. 장면을 새로 넣은 뒤에 볼 것
  받는 동안의 어두운 화면은 이 컴퓨터의 빠르기에 달려서, 초로 세지 않고 '받음'으로만 적는다"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
q = {"at": [1, 0, 0], "to": None, "kind": "mid", "cap": 700, "port": 8240, "min": 1.0, "kill": None, "net": 0, **json.loads(sys.argv[1])}; sys.argv = [sys.argv[0], '{}']
from lab2 import *; import mis, play1, walk
EYE = """() => { const a = document.createElement('canvas'), x = a.getContext('2d', { willReadFrequently: true }); a.width = 24; a.height = 12; window.eye_ = () => { const P = []; x.clearRect(0, 0, 24, 12); x.drawImage(renderer.domElement, 0, 0, 24, 12); let D = x.getImageData(0, 0, 24, 12).data, m = 0, s = 0; for (let i = 0; i < D.length; i += 4) { const l = .3 * D[i] + .6 * D[i + 1] + .1 * D[i + 2]; m = Math.max(m, l); s += l; } x.clearRect(0, 0, 24, 12); x.drawImage(g.canvas, 0, 0, 24, 12); D = x.getImageData(0, 0, 24, 12).data; let h = 0; for (let i = 0; i < D.length; i += 4) { const l = D[i + 3] * (D[i] + D[i + 1] + D[i + 2]) / 765; h = Math.max(h, l); }
  let t = ''; for (const e of document.querySelectorAll('body *')) { if (!e.children.length && e.textContent.trim() && e.tagName !== 'SCRIPT' && e.tagName !== 'STYLE' && e.offsetParent) { let o = 1, p = e; while (p && p !== document.body) { const c = getComputedStyle(p); o *= +c.opacity; if (c.visibility === 'hidden') o = 0; p = p.parentElement; } if (o > .15) { t = e.textContent.trim().slice(0, 14); break; } } } return [+(s / 288).toFixed(1), +m.toFixed(0), +h.toFixed(0), t]; }; }"""
L = Lab(q['port'], '?1950&test', w=844, h=390, dpr=.3, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(600000); L.ready(t=600000); L.hold(); L.ev("() => { window.R0 = post.draw.bind(post); window.draw_ = on => { post.draw = on ? R0 : () => {}; }; draw_(false); const t = WAR.take; WAR.take = () => { const o = post.draw; post.draw = R0; try { t(); } finally { post.draw = o; } }; }"); L.ev(play1.AUTO); L.ev("() => { AP.dodge = 1; AP.skill = 1; }"); L.ev(mis.BOT, mis.KIND[q['kind']]); L.ev(walk.HOOK); L.ev(EYE)
L.step(2); L.ev("([n, i, p]) => TOUR.start(n, i, p)", q['at']); on = None; idle = 0; was = ''; n = 0; total = 0; t0 = time.time(); where = ''
from urllib.parse import urlsplit
R, KNOW = [], set()
if q['net']: L.g.wait_for_timeout(2500); L.ev("() => { TOUR.S.lone = 1; }"); L.g.on('request', lambda r: R.append(urlsplit(r.url).path.lstrip('/')))
def late():
    if not R: return
    KNOW.update(L.ev("() => Object.entries(TOUR.M).flatMap(([n, m]) => m.line.flatMap((q, i) => +n < TOUR.S.id || +n === TOUR.S.id && i <= TOUR.S.i ? TOUR.needs(q) : []))"))
    for f in R:
        if f not in KNOW and 'war/vox/' not in f: KNOW.add(f); print(f"미리 안 받음 {f} {os.path.getsize(ROOT + '/' + f) // 1024}KB  {where}", flush=True)
    R.clear()
def end(t):
    global on, n, total
    if on is not None and t - on[0] >= q['min']: n += 1; total += t - on[0]; print(f"까만 화면 {t - on[0]:.1f}초  {on[0]:.1f}~{t:.1f}  {on[1]} 에서 {where}", '받음' if on[2] else '', flush=True)
    on = None
while True:
    s = L.ev(walk.STATE); t = s['ck']; where = f"{s['id']}.{s['i']} {s['coda'] or 'p' + str(s['part'])}"; late()
    if t >= q['cap'] or q['to'] and [s['id'], s['i']] >= q['to'] or s['st'] in ('end', 'cover') or idle > 900: end(t); break
    if s['dark']: L.g.wait_for_timeout(80); L.step(1, 30); L.ev("() => look_(0)"); idle += 1; on = (on or (t, was, 1)); on = (*on[:2], 1); continue
    idle = 0; e = L.ev("c => { const n = c ? 3 : 15, f = c ? 12 : 60; step_(n - 1, f); draw_(true); step_(1, f); const e = eye_(); draw_(false); look_(.25); return e; }", bool(s['coda'])); L.ev(walk.CLICK % 4); black = e[0] < 4 and e[1] < 14 and e[2] < 12 and not e[3]
    if black: on = on or (t, was, 0)
    else: end(t)
    was = where
    if L.errs: print('오류', L.errs[:2], flush=True); L.errs.clear()
print(q['at'], '까만 화면', n, '번, 모두', round(total, 1), '초. 본 길이', round(t), '초', round(time.time() - t0), '초 걸림', L.ev(walk.STATE)); L.close()
