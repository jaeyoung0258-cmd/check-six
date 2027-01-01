"""나는 동안 멈춤 단추를 손가락으로 눌러, 시간이 서는지, 계속하기와 다시 하기와 표지로가 되는지 본다
  python3 halt.py 8160 '[[1,2,0,9],[4,2,0,8]]'        [임무, 줄, 구간, 몇 초 날고 나서]. 그때 단추가 숨어 있으면 나올 때까지 더 난다
  python3 halt.py 8160 '[[101,1,0,9]]' '?1975&test'   2편"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *
port, AT, U = int(sys.argv[1]), json.loads(sys.argv[2]), sys.argv[3] if len(sys.argv) > 3 else '?1950&test'
L = Lab(port, U, w=844, h=390, dpr=.5, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(600000); L.ready(t=600000); L.hold(); L.ev("() => { post.draw = () => {}; }"); L.step(2); bad = 0
def say(ok, s):
    global bad; bad += not ok; print('  ' + ('됨' if ok else '안 됨'), s, flush=True)
def tap(sel):
    L.g.wait_for_timeout(700); q = L.ev("s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return r.width && document.elementFromPoint(x, y)?.closest(s) ? [x, y] : null; }", sel)
    if q: L.g.touchscreen.tap(*q); L.step(2, 30)
    return bool(q)
def wait(js, n=900):
    k = 0
    while not L.ev(js) and k < n: L.g.wait_for_timeout(50); L.step(1); k += 1
    return k < n
FLY = "() => !SCENE.S.dark && fight && !CODA.S.on && (!WAR.S.on || !!fight.play.run)"; NOW = "() => [TOUR.S.id, TOUR.S.i, fight.t, paused, !document.getElementById('ffStop').hidden]"
def fly(T):
    t = 0
    while t < T: L.step(6, 30); t += .2
    while t < T + 45 and not L.ev("() => !/dark|still|film|quiet/.test(document.documentElement.className)"): L.step(6, 30); t += .2          # 출격 장면이나 카메라가 도는 동안은 단추가 숨는다
for n, i, p, T in AT:
    print(n, i, p, flush=True); L.ev("([n, i, p]) => { CODA.stop(); TOUR.start(n, i, p); }", [n, i, p]); wait(FLY); fly(T)
    a = L.ev(NOW); say(tap('#hold'), '멈춤 단추가 눌리는 자리에 있음'); b = L.ev(NOW); say(b[3] and b[4], '멈춤 창이 뜸'); L.step(30, 30); c = L.ev(NOW); say(c[2] == b[2], f'시간이 섬 ({a[2]:.1f}초)')
    say(tap('#ffOn'), '계속하기'); fly(.6); d = L.ev(NOW); say(not d[3] and not d[4] and d[2] > c[2], '이어서 날음')
    tap('#hold'); say(tap('#ffRe'), '다시 하기'); L.step(3); ok = wait("() => !SCENE.S.dark && !paused && (CODA.S.on || fight && (!WAR.S.on || !!fight.play.run))"); e = L.ev("() => [TOUR.S.id, TOUR.S.i, CODA.S.on, WAR.S.n]"); say(ok and e[0] == n, f'다시 시작한 곳 {e}')
    L.ev("([n, i, p]) => { CODA.stop(); TOUR.start(n, i, p); }", [n, i, p]); wait(FLY); fly(T); tap('#hold'); say(tap('#ffNew'), '표지로'); fly(1.5); f = L.ev("() => [paused, TOUR.S.on, [...document.querySelectorAll('#ffList button')].filter(b => b.offsetParent).map(b => b.textContent.trim()).slice(0, 2)]"); say(not f[0] and not f[1] and len(f[2]) > 0, f'첫 화면 {f[2]}')
print('오류', L.errs[:3], '안 된 것', bad); L.close()
