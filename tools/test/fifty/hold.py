"""1장 안에서 조작계를 실제 터치로 눌러 본다. 따라가기, 기동(튕기면 바로, 누르고 있으면 방향판, 짧게 누르면 방향판만 잠깐), 적 보기, 추력, 사격, 오른손 빈 곳
  python3 hold.py 임무 줄 구간 이름 [폭 높이]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lab2 import *
n, i, p, name = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; w, h = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (874, 402)
L = Lab(int(os.environ.get('PORT', 8130)), '?1950', w=w, h=h, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '1'}}); L.g.set_default_timeout(300000); L.ready(t=300000); c = L.c.new_cdp_session(L.g); wait = L.g.wait_for_timeout
def pt(x, y, k): r = L.ev("([x, y]) => PAGE.laid ? [y, innerHeight - x] : [x, y]", [x, y]); return {'x': r[0], 'y': r[1], 'id': k}
def touch(kind, pts): c.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': pts})
def mid(sel): return L.ev("s => { const e = document.querySelector(s); if (!e || e.hidden || getComputedStyle(e).display === 'none') return null; const b = PAGE.box ? PAGE.box(e) : e.getBoundingClientRect(); return b.width ? [b.left + b.width / 2, b.top + b.height / 2, b.width, b.height] : null; }", sel)
L.ev("([n, i, p]) => { window.R0 = post.draw.bind(post); post.draw = () => {}; TOUR.start(n, i, p); }", [n, i, p])
for _ in range(400):
    wait(250)
    if L.ev("() => !$('pad').hidden && getComputedStyle($('pad')).display !== 'none' && !document.documentElement.classList.contains('quiet') && fight.t > .4 && flying_() && SCENE.mayChase() && !fight.over && !document.body.classList.contains('cine')"): break
wait(800); print('시작', L.ev("() => [fight.t, WAR.S.on, WAR.S.state]")); L.ev("() => { for (const o of fight.all) { o.hp = 100; } setInterval(() => { if (fight) { fight.me.hp = 100; for (const o of fight.them) o.hp = Math.max(o.hp, 60); } }, 50); }")
info = "() => ({ 따라가기: GRIP.S.chase, 기동: fight.me.move && [fight.me.move.id, fight.me.move.side], 방향판: !$('moves').hidden, 시간: +(WAR.S.on ? WAR : SCENE).S.rate.toFixed(2), 스틱: stick.id !== null && [Math.round(stick.dx), Math.round(stick.dy), stick.mute], 추력: +fight.me.thr.toFixed(2), 사격: thumb.fire, 보기: thumb.look, 멈춤: paused })"
B = {s: mid(s) for s in ['#chase', '#move', '#look', '#fire', '#thr', '#hold', '#boom', '#swap', '#msl']}; print('자리', {k: [round(v) for v in (q or [])] for k, q in B.items()})
def tap(q, k=2, ms=60): touch('touchStart', [pt(q[0], q[1], k)]); wait(ms); touch('touchEnd', []); wait(180)
def drag(q, dx, dy, k=3, hold=0, end=True):
    touch('touchStart', [pt(q[0], q[1], k)]); wait(30)
    for j in range(1, 6): touch('touchMove', [pt(q[0] + dx * j / 5, q[1] + dy * j / 5, k)]); wait(16)
    wait(hold); end and touch('touchEnd', []); wait(150)
tap(B['#chase']); print('따라가기', L.ev(info)); tap(B['#chase']); print('다시', L.ev(info))
tap(B['#move']); print('기동 짧게', L.ev(info)); wait(2000); print('잠깐 뒤', L.ev(info))
for nm, dx, dy in [('오른쪽', 46, 0), ('왼쪽', -46, 0), ('위', 0, -46), ('오른쪽 위', 34, -34), ('왼쪽 위', -34, -34), ('아래', 0, 46), ('왼쪽 아래', -34, 34), ('오른쪽 아래', 34, 34)]:
    L.ev("() => { if (fight.me.move) fight.me.move = null; }"); wait(120); drag(B['#move'], dx, dy); print('튕기기', nm, L.ev(info)['기동'], L.ev("() => ($('tell')?.innerText || '') + '|' + ($('guide')?.innerText || '')")[:80])
L.ev("() => { window.__shelf = fight.play.shelf; fight.play.shelf = () => 1; fight.me.move = null; }"); wait(120); drag(B['#move'], 34, 34); print('쫓길 때 오른쪽 아래', L.ev(info)['기동']); L.ev("() => { fight.play.shelf = __shelf; }")
L.ev("() => { fight.me.move = null; }"); touch('touchStart', [pt(B['#move'][0], B['#move'][1], 4)]); wait(420); print('누르고 있기', L.ev(info), L.ev("() => [...document.querySelectorAll('#moves span')].map(e => e.innerText + (e.className ? '[' + e.className + ']' : ''))")); L.ev("() => { post.draw = R0; }"); wait(500); L.shot(name + '_wheel'); L.ev("() => { post.draw = () => {}; }"); touch('touchEnd', []); wait(150); print('그대로 떼기', L.ev(info))
touch('touchStart', [pt(150, h - 90, 5)]); [touch('touchMove', [pt(150 + 9 * k, h - 90, 5)]) or wait(16) for k in range(6)]; print('왼손 스틱', L.ev(info)); touch('touchEnd', []); wait(100)
touch('touchStart', [pt(w - 230, h - 150, 6)]); touch('touchMove', [pt(w - 260, h - 150, 6)]); wait(60); print('오른손 빈 곳', L.ev(info)); touch('touchEnd', []); wait(100)
q = B['#thr']; drag((q[0], q[1] - q[3] * .4), 0, q[3] * .5, 7); print('추력 내리기', L.ev(info)); drag((q[0], q[1] + q[3] * .1), 0, -q[3] * .5, 8); print('추력 올리기', L.ev(info))
touch('touchStart', [pt(B['#look'][0], B['#look'][1], 9)]); wait(200); print('적 보기 누름', L.ev(info)); touch('touchEnd', []); wait(120); B['#hold'] and (tap(B['#hold'], 10), print('멈춤', L.ev(info))); print('오류', L.errs[:4]); L.close()
