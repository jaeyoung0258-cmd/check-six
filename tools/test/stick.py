"""손가락 신호가 빠질 때 조이스틱과 버튼이 스스로 풀리는지. 아이폰은 손가락 하나를 떼는 순간 다른 손가락이 닿으면 신호 하나를 빠뜨린다(WebKit 277486)
  python3 stick.py [무작위로 누르는 횟수] [빠지는 비율] [씨앗]      목록에 없는 손가락을 게임이 아직 잡고 있으면 틀림"""
import random, sys
from lab import Lab
N = int(sys.argv[1]) if len(sys.argv) > 1 else 600; LOSS = float(sys.argv[2]) if len(sys.argv) > 2 else .25; R = random.Random(int(sys.argv[3]) if len(sys.argv) > 3 else 1); BAD = []
# 진짜 목록을 먼저 적어 두고, 시키는 때에만 닿는 신호나 떼는 신호를 게임에 닿기 전에 버린다
SIEVE = """window.__t = []; window.__cut = '';
for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(t, e => { __t = Array.from(e.touches, q => [q.identifier, (q.target.closest?.('#stick,#pad>button,#thr') || q.target).id || '', q.clientX]); }, true);
for (const [w, L] of [['up', ['pointerup', 'pointercancel', 'lostpointercapture', 'touchend']], ['down', ['pointerdown', 'touchstart']]]) for (const t of L) addEventListener(t, e => { if (__cut === w && e.target.closest?.('#pad')) e.stopImmediatePropagation(); }, true);"""
SEE = "({ id: stick.id, dx: Math.round(stick.dx), dy: Math.round(stick.dy), ring: !$('ring').hidden, fire: thumb.fire, msl: thumb.msl, flare: thumb.flare, look: !!GRIP.S.lookAt, chase: !!GRIP.S.at, follow: GRIP.S.chase, thr: GRIP.S.id !== null, move: $('move').classList.contains('hit'), fly: fight.me.move ? [fight.me.move.id, fight.me.move.side] : null, list: !$('moves').hidden, wheel: !$('wheel').hidden, T: __t, W })"
L = Lab(844, 390, dpr=1); g = L.page(); g.add_init_script(SIEVE); g.goto(L.url, wait_until='domcontentloaded'); L.until("document.body.classList.contains('ready')", 180000); L.ev("renderer.render = () => {}; startRun(0); 0"); L.until("mode === 'fight' && !!fight?.run && !RU.busy", 120000); L.wait(3500)
L.ev("setInterval(() => { if (fight && mode === 'fight') { fight.me.hp = 100; for (const o of fight.them) o.hp = 100; for (const k in fight.me.fit) fight.me.fit[k] = 1; } }, 100); 0"); T = L.c.new_cdp_session(g); F = {}
def send(kind, pts): T.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i, 'radiusX': 8, 'radiusY': 8, 'force': .5} for i, (x, y) in pts.items()]})
def cut(w): L.ev(f"__cut = '{w}'; 0")
def down(i, x, y, lost=False): F[i] = (x, y); lost and cut('down'); send('touchStart', F); lost and cut('')
def move(i, x, y): F[i] = (x, y); send('touchMove', F)
def up(i, lost=False): q = F.pop(i); lost and cut('up'); send('touchEnd', {i: q}); lost and cut('')
def at(k): return L.ev(f"(() => {{ const r = $('{k}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }})()")
def ok(c, w): print('확인' if c else '틀림', w, '' if c else L.ev(SEE)); c or BAD.append(w)
C, B = at('chase'), at('fire')
down(1, 200, 300); move(1, 230, 280); q = L.ev(SEE); ok([q['dx'], q['dy']] == [30, -20] and q['ring'], '평소대로 잡힘'); up(1); q = L.ev(SEE); ok(q['id'] is None and not q['ring'], '떼면 놓음')
down(2, *C); down(1, 200, 300); move(1, 238, 262); up(1, lost=True); down(1, 180, 250); move(1, 140, 290); q = L.ev(SEE); ok(q['dx'] < -30 and q['dy'] > 30, '따라가기를 누른 채 떼는 신호가 빠져도, 다시 잡으면 그쪽으로'); up(1); L.wait(320); up(2); q = L.ev(SEE); ok(q['id'] is None and q['follow'] == 0, '다 떼면 가운데')
down(3, *B); up(3, lost=True); down(1, 200, 300); ok(not L.ev(SEE)['fire'], '사격도 다음 손가락이 닿으면 풀림'); up(1); down(1, 200, 300, lost=True); [move(1, x, 300) for x in (222, 226, 252)]; ok(L.ev(SEE)['dx'] > 20, '닿는 신호가 빠져도 움직이면 잡힘'); up(1)
down(3, 540, 250); move(3, 555, 240); down(1, 200, 300); move(1, 180, 320); ok(L.ev(SEE)['dx'] == -20, '오른손이 빈 곳을 잡고 있어도 왼손이 넘겨받음'); up(1); up(3); down(1, 200, 300); move(1, 230, 300); down(3, 560, 300); move(3, 500, 200); ok(L.ev(SEE)['dx'] == 30, '왼손이 잡고 있으면 오른손이 못 뺏음'); up(3); up(1)
M = at('move'); down(3, *M); move(3, M[0] - 40, M[1]); up(3, lost=True); q = L.ev(SEE); down(1, 200, 300); q = L.ev(SEE); ok((q['fly'] or [''])[0] == 'scissors' and not q['move'], '기동을 튕기고 떼는 신호가 빠져도, 다음 손가락이 닿으면 그쪽 기동이 나감'); up(1); down(3, *M); up(3); L.wait(60); q = L.ev(SEE); ok(q['fly'] is None and not q['list'], '기동 중에 짧게 누르면 멈춤'); down(3, *M); up(3); L.wait(60); q = L.ev(SEE); ok(q['wheel'] and not q['list'], '평소에 짧게 누르면 방향판만 잠깐 보임'); L.wait(2000); q = L.ev(SEE); ok(not q['wheel'] and not q['move'], '손을 안 대고 있어도 방향판이 사라짐')
down(1, 200, 300); move(1, 230, 300); L.ev("dispatchEvent(new Event('blur')); 0"); ok(L.ev(SEE)['id'] is None, '화면을 떠나면 놓음'); up(1); L.ev("pause(false); 0"); L.wait(200)
S = {k: at(k) for k in ['chase', 'fire', 'msl', 'flare', 'look', 'thr', 'move']}; S = {k: v for k, v in S.items() if v[0] > 0}; miss = seen = 0
for n in range(N):
    i = R.randrange(3); lost = R.random() < LOSS
    if i in F and R.random() < .45: up(i, lost)
    elif i in F: x, y = F[i]; lost = False; move(i, min(840, max(3, x + R.uniform(-60, 60))), min(386, max(95, y + R.uniform(-60, 60))))
    else: k = R.choice(list(S)); x, y = (S[k][0] + R.uniform(-30, 30), S[k][1] + R.uniform(-30, 30)) if R.random() < .5 else (R.uniform(4, 780), R.uniform(95, 384)); down(i, x, max(95, y), lost)
    q = L.ev(SEE); on = {t[1] for t in q['T']}
    if lost: miss += 1; continue
    seen += q['id'] is not None; ghost = [k for k in ['fire', 'msl', 'flare', 'look', 'chase', 'thr', 'move'] if q[k] and k not in on]
    if q['id'] is not None and [q['id'], 'stick'] not in [t[:2] for t in q['T']]: ghost.append('stick')
    if ghost: print('틀림', n, ghost, q['T']); BAD.append(f'{n} {ghost}')
print(f'무작위 {N}번, 빠뜨린 신호 {miss}, 스틱을 잡고 있던 때 {seen}'); print('RESULT', 'FAIL' if BAD or L.errs else 'OK', BAD[:5], L.errs[:3]); L.close(); sys.exit(bool(BAD or L.errs))
