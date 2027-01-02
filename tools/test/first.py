"""처음 온 사람의 흐름: 콜사인 창 → 첫 비행 다섯 단계 → 실전 → 결과. 손가락 한두 개로 처음 해 보는 사람처럼 난다
  python3 tools/test/first.py [크기 844x390] [ko en ja] [key]  [from=단계 0~4]  [idle] [shot]
  key    폰 대신 키보드와 마우스(1280x720)
  from=3 그 단계부터
  idle   아무것도 안 만진다. 어디에서 멈추는지, 저절로 넘어가는 곳(회피)이 넘어가는지 본다
  shot   단계마다 그림을 남긴다(OUT 의 first_*.jpg)
  late=.6  그만큼 늦게 보고 움직이는 서툰 사람(초). 겨눔이 흔들리고, 원이 노랗지 않아도 대충 맞으면 쏜다
  mash=3   아무거나 마구 만지는 사람. 숫자는 씨앗. 60초 뒤에 오류가 없는지만 본다
시간은 손으로 돌리므로 느린 컴퓨터에서도 결과가 같다. 단계마다 걸린 초(게임 밖의 시간)를 적는다"""
import sys
from hands import *
Z = next((a for a in sys.argv[1:] if re.fullmatch(r'\d+x\d+n?', a)), '844x390'); LG = next((a for a in sys.argv[1:] if a in ('ko', 'en', 'ja')), 'ko'); KEY, IDLE, SHOT = ('key' in sys.argv), ('idle' in sys.argv), ('shot' in sys.argv); FROM = int(next((a[5:] for a in sys.argv if a.startswith('from=')), 0)); TAG = next((a[4:] for a in sys.argv if a.startswith('tag=')), 'first')
SEE = """(() => { const w = fight, S = SCHOOL.S; if (!w || mode !== 'fight') return { mode, end: !$('end').hidden }; const me = w.me, o = w.foe, c = spot(mad(vis(me).pos, vis(me).n, clamp(len(sub(o.pos, me.pos)), 200, 1000))), p = spot(vis(o).pos), s = aimAt(me, o, 0), b = e => { const r = PAGE.box($(e)); return [r.left + r.width / 2, r.top + r.height / 2]; };
  return { mode, n: S.n, st: S.st, k: +S.k.toFixed(2), r: Math.round(s.r), off: +s.off.toFixed(2), alive: o.alive, me: me.alive, hp: Math.round(me.hp), V: Math.round(me.V), oV: Math.round(o.V), dx: p.on ? p.x - c.x : -p.vx * -1e3, dy: p.on ? p.y - c.y : -p.vy * 1e3, on: p.on, gold: GRIP.S.shoot > clock - .12, chase: GRIP.S.chase, mv: me.move?.id || '', hunt: !!w.rush.hunter, pace: +S.pace.toFixed(2), over: !!w.over, ammo: me.ammo, hpo: Math.round(o.hp), alt: Math.round(me.pos[1]), fell: S.fell, B: { fire: b('fire'), chase: b('chase'), move: b('move') }, say: $('school').hidden ? '' : $('school').lastChild.textContent, why: o.why || '' }; })()"""
LATE = float(next((a[5:] for a in sys.argv if a.startswith('late=')), 0)); MASH = int(next((a[5:] for a in sys.argv if a.startswith('mash=')), 0)); import random; RND = random.Random(MASH or 7); past = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); w_, h_ = map(int, Z.rstrip('n').split('x')); bad = []; files = []
    lang = f"localStorage.getItem('dogfight-prefs') || localStorage.setItem('dogfight-prefs', JSON.stringify({{lang:'{LG}'}}));"
    A = Phone(b, size=(1280, 720) if KEY else (w_, h_), extra=lang, first=True, **({'has_touch': False, 'is_mobile': False} if KEY else {})) ; g = A.g; note('열림', A.js("[document.body.className, SCHOOL.S.fresh, $('mtCall').hidden]"))
    if Z.endswith('n'): resize(g, Z)
    if SHOT: A.shot(f'{TAG}_0name', 1500); files.append(f'{OUT}{TAG}_0name.jpg')
    if A.js("$('mtCall').hidden"): bad.append('콜사인 창이 안 뜸')
    if FROM: A.js(f"SIGNUI.close(); SCHOOL.start({FROM}); 0")
    else: A.js("$('sgGo').click(); 0") if KEY else A.tap('#sgGo')
    A.until("mode === 'fight' && !!fight?.school", 90); A.wait(300); A.js(CLOCK); note('출발', A.js("[wanted.me, craft.me.id, craft.foe.id, document.body.className, document.body.dataset.school, prefs.hour]"))
    if not KEY: cd = g.context.new_cdp_session(g)
    F = {}      # 대고 있는 손가락
    def touch(kind): cd.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in F.items()]})
    def down(i, x, y): F[i] = (x, y); touch('touchStart')
    def move(i, x, y):
        if F.get(i) != (x, y): F[i] = (x, y); touch('touchMove')
    def up(i): F.pop(i, None) is not None and touch('touchEnd')
    held = set()
    def key(k, on):
        if on and k not in held: held.add(k); g.keyboard.down(k)
        elif not on and k in held: held.discard(k); g.keyboard.up(k)
    def shot(n): A.js('window.__see = 1; __one(1/60); 0'); g.screenshot(path=f'{OUT}{TAG}_{n}.jpg', type='jpeg', quality=86); A.js('window.__see = 0; 0'); files.append(f'{OUT}{TAG}_{n}.jpg')
    T = 0; was = (-1, -1); t_in = 0; took = {}; wait_ = 0; flick = 0; shots = set(); X0, Y0 = (w_ * .16, h_ * .72); DT = 1 / 30; q = None
    turn = again = 0
    while T < (60 if IDLE or MASH else 420):
        q = A.js(SEE)
        if q['mode'] != 'fight': break
        now = (q['n'], q['st'])
        if now != was:
            if now[0] != was[0]: took[was[0]] = round(T - t_in, 1); t_in = T; note(f"{T:5.1f}초  {now[0]}단계", {k: q[k] for k in ('r', 'off', 'V', 'oV', 'hp', 'alt', 'say')})
            was = now; wait_ = .9; L = T      # 글을 읽는 시간
        el = T - L
        if SHOT:
            for n, t in (('a', .7), ('b', 2.2), ('c', 4.5)):
                if el >= t and (now, n) not in shots: shots.add((now, n)); shot(f'{now[0]}{now[1]}{n}')
            if q['gold'] and ('gold', now[0]) not in shots: shots.add(('gold', now[0])); shot(f'{now[0]}gold')
            if not q['alive'] and ('kill', now[0]) not in shots: shots.add(('kill', now[0])); [A.js('__one(1/30); 0') for _ in range(9)]; shot(f'{now[0]}kill')
        if MASH:      # 두 엄지로 아무 데나 누르고 민다
            if T >= turn:
                turn = T + RND.uniform(.1, .9); up(0); up(1); up(2); a = RND.random(); an = RND.uniform(0, 6.28)
                if a < .7: down(0, X0 + RND.uniform(-60, 60), Y0 + RND.uniform(-50, 50)); move(0, F[0][0] + math.cos(an) * 60, F[0][1] + math.sin(an) * 60)
                k = RND.choice(['fire', 'fire', 'chase', 'move', 'move', None]); xy = k and q['B'].get(k)
                if xy and xy[0] > 0: down(1, *xy); k == 'move' and move(1, xy[0] + math.cos(an) * 50, xy[1] + math.sin(an) * 50)
        elif not IDLE and el > wait_ and q['me'] and not q['over']:
            if LATE and not KEY:      # 늦게 본 것을 보고, 흔들리며 민다
                past.append((T, q)); q = next(o for t, o in reversed(past) if t <= T - LATE or o is past[0][1]); q = {**q, 'dx': q['dx'] + RND.gauss(0, 30), 'dy': q['dy'] + RND.gauss(0, 30), 'gold': q['gold'] or q['off'] < .16}
            n = q['n']; steer = n in (0, 1) or n in (2, 4) and not q['chase'] and q['alive']; d = math.hypot(q['dx'], q['dy']) or 1; m = min(1, d / 120); ux, uy = q['dx'] / d * m, q['dy'] / d * m
            if q['hunt'] and n == 4 or n == 3 and q['st'] == 1:      # 기동을 누른 채 오른쪽으로 튕긴다
                if KEY: g.keyboard.press('1') if not q['mv'] and el > wait_ + .5 else None
                elif not q['mv'] and not flick and T > again: up(0); down(2, *q['B']['move']); flick = T
                elif flick and T - flick > .25: x, y = q['B']['move']; move(2, x + 20, y); move(2, x + 44, y); up(2); flick = 0; again = T + 1.2
            else:
                flick = 0
                if KEY:
                    for k, on in (('ArrowRight', steer and ux > .25), ('ArrowLeft', steer and ux < -.25), ('ArrowUp', steer and uy < -.3), ('ArrowDown', steer and uy > .3)): key(k, on)
                    if n in (2, 4) and not q['chase'] and q['alive']: g.keyboard.press('Shift')
                    key('Space', q['gold'] and n > 0)
                else:
                    if steer and q['alive']:
                        if 0 not in F: down(0, X0, Y0)
                        move(0, X0 + ux * 52, Y0 + uy * 52)
                    else: up(0)
                    if n in (2, 4) and not q['chase'] and q['alive'] and 1 not in F: down(1, *q['B']['chase']); up(1)
                    if q['gold'] and n > 0 and 1 not in F: down(1, *q['B']['fire'])
                    elif not q['gold'] and 1 in F: up(1)
        A.js(f'__one({DT}); __one({DT}); 0' if not SHOT else f'__one({DT}); 0'); T += DT * (1 if SHOT else 2)
    took[was[0]] = round(T - t_in, 1); note('걸린 초', {k: v for k, v in took.items() if k >= 0}, '모두', round(T, 1), '다시', q.get('fell')); A.js("for (let i = 0; i < 40; i++) __one(1/30); 0"); note('끝', A.js("[mode, $('end').hidden, $('verdict').textContent, $('why').textContent, $('next').textContent, $('again').textContent, $('back').textContent, localStorage.getItem('dogfight-first'), document.body.dataset.school || '']"))
    if A.js("mode") != 'end' and not IDLE and not MASH: bad.append('끝까지 못 감')
    if SHOT: [(A.js("for (let i = 0; i < 24; i++) __one(1/30); 0"), g.wait_for_timeout(260)) for _ in range(6)]; shot('end'); note(sheet(files, f'{OUT}{TAG}_sheet.jpg', cols=3, width=640, names=[os.path.basename(f) for f in files]))
    E = [e for e in A.errs if 'ERR_' not in e and 'WebSocket' not in e]; note('오류', E[:6], A.bad); b.close(); done(bad + E + A.bad)
