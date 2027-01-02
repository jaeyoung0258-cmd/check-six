"""操作の決まりが壊れていないかを、本物の指とキーで一通り確かめる。釦の大きさや場所、レバー、기동 のはじき、ミサイルの釦、キーボードを直したら走らせる
  python3 ctl.py phone            レバー、따라가기 と 적 보기、사격 개시 の前のミサイル、釦のまわり、はじき、曲がる側、方向板(40 秒ほど)
  python3 ctl.py msl              미사일 の釦。軽く1回、2回、押したまま、まだ撃てない時、横へ離れ過ぎた時
  python3 ctl.py size [名前,名前]  小さい携帯からタブレット、回転を止めた携帯まで。方向板とレバーが画面に収まり、向きが合っているか。名前は SIZES
  python3 ctl.py pc               キーボード、マウス、ホイール
  python3 ctl.py hand             手だけで飛ぶ 맞대결(직접 조종)。따라가기、기동、급강하、自動 사격 がどこからも動かず、弾の補充もないこと。연습 상대 と始める
  python3 ctl.py safari           Safari と同じエンジン(WebKit)。playwright install webkit が要る
  何も付けなければ phone, msl, size, pc, hand を続けて。URL=… を前に付けると、ネットに上げた版で確かめる。1つでも 틀림 があれば RESULT FAIL"""
from pad import *
SIZES = {'se': (667, 375, (0, 0, 0)), 'android': (640, 360, (24, 0, 0)), 'tiny': (568, 320, (0, 0, 0)), 'max': (932, 430, (59, 59, 21)), 'browser': (874, 340, (62, 62, 21)), 'locked': (402, 874, (0, 0, 34, 62)), 'tablet': (1180, 820, (0, 0, 20)), 'tabletup': (820, 1180, (0, 0, 20))}
KEYS = ('fire', 'msl', 'flare', 'move', 'look', 'boom', 'swap', 'order', 'chase'); MOVE, WHEEL = '[fight.me.move?.id, fight.me.move?.side]', "!$('moves').hidden"
def fast(p): p.ev('fight.me.V = fight.me.best.vs * 1.5; 0')      # どの機動も始められる速さ
def phone():
    with Pad() as p:
        ev = p.ev
        def flick(a, d=46, ms=70):
            x, y = p.at('move')[:2]; p.down(1, x, y)
            for i in range(4): p.move(1, x + d * (i + 1) / 4 * math.cos(math.radians(a)), y - d * (i + 1) / 4 * math.sin(math.radians(a))); p.wait(ms // 4)
            p.up(1); p.wait(30)
        p.start(start='behind'); p.wait(700); ev('GRIP.S.p = .03; 0'); p.start(); p.wait(1200); ok(ev('GRIP.S.p') == 1 and ev('fight.me.brk') == 0, '줄여 둔 레버가 다음 싸움까지 남지 않음')
        p.start(start='behind'); p.wait(700); x, y, w, h = p.at('thr'); fx, fy, fw, _ = p.at('fire'); p.tap(x, y + h / 2 - 6, ms=80); ok(ev('GRIP.S.p') == 1, '레버 아래쪽을 건드리기만 하면 그대로'); p.tap(fx + 10, fy - fw / 2 - 10, ms=80); ok(ev('GRIP.S.p') == 1, '사격 바로 위를 스쳐도 추력은 그대로')
        p.down(1, x, y - 40); [(p.move(1, x, y - 40 + 10 * i), p.wait(16)) for i in range(1, 9)]; q = ev('GRIP.S.p'); ok(.35 < q < .62, '레버를 80px 내리면 그만큼', round(q, 2))
        [(p.move(1, x, y + 40 + 10 * i), p.wait(8)) for i in range(1, 31)]; a = ev('GRIP.word(GRIP.S.p)'); p.move(1, x, y + 300); p.wait(20); ok(a == 'S/B' and ev('GRIP.S.p') > .2, '끝까지 내린 뒤 되밀면 바로 올라옴', a); p.up(1)
        p.start(start='behind'); p.wait(700); p.tap('chase', ms=70); p.tap('look', ms=70); p.wait(80); ev('pause(true); pause(true); 0'); p.wait(200); ev('pause(false); 0'); p.wait(200); ok(ev('GRIP.S.chase') == 2 and ev('GRIP.S.latch'), '멈췄다 이어 하면 따라가기와 적 보기가 그대로'); p.start(start='behind'); p.wait(300); ok(ev('GRIP.S.chase') == 0, '새 싸움에는 넘어가지 않음')
        p.start(); lit = n = 0
        while n < 70 and not ev('!!fight.hot'): n += 1; lit += ev("$('msl').classList.contains('now') || $('msl').classList.contains('go')"); p.wait(90)
        ok(not lit and n > 5, '사격 개시 전에는 미사일 버튼이 켜지지 않음', f'{lit}/{n}'); p.start(); p.wait(1500); p.tap('msl', ms=80); p.wait(700); ok(ev('fight.me.msl.n') == 2 and ev('!!(note && note.s)'), '그때 누르면 나가지 않고 이유가 뜸', ev('note && note.s'))
        p.start(start='behind', us=2, them=2); p.wait(900)
        for k in KEYS: L = p.around(k, 6 if k == 'chase' else 11); ok(all(q == k for q in p.around(k, -2)), f'{k} 보이는 원 안은 전부 자기 것', '원 밖 둘레 24곳은 ' + str({q: L.count(q) for q in set(L)}))
        p.down(1, 600, 200); p.move(1, 640, 160); p.wait(60); ok(ev('[keys().x, keys().y]') == [0, 0], '오른쪽에서 빗나간 엄지를 굴려도 기체는 그대로'); p.down(2, 200, 300); p.move(2, 232, 300); p.wait(60); ok(ev('Math.round(stick.dx)') == 32, '그대로 왼손을 대면 바로 스틱'); p.up(2); p.up(1)
        for a, id in ((0, 'break'), (180, 'scissors'), (90, 'immel'), (135, 'hiyo'), (225, 'loyo'), (270, 'splits'), (45, 'barrel'), (315, 'extend')): p.start(start='behind', alt=5000); p.wait(500); fast(p); flick(a); q = ev(MOVE); ok(q[0] == id and not ev(WHEEL), f'{a}도로 튕기면 {id}', q)
        p.start(start='behind', alt=5000); p.wait(500); p.behind(); fast(p); flick(315); ok(ev(MOVE)[0] == 'spiral', '뒤에 적이 있으면 오른쪽 아래가 스파이럴', ev(MOVE)); flick(0); a = ev(MOVE)[0]; flick(180); ok([a, ev(MOVE)[0]] == ['break', 'scissors'], '오른쪽, 왼쪽으로 이어 튕기면 브레이크에서 시저스로'); p.tap('move'); p.wait(40); ok(not ev('!!fight.me.move') and not ev(WHEEL), '기동 중에 짧게 누르면 멈춤')
        for dx, side in ((-52, -1), (52, 1)):
            for a, id in ((0, 'break'), (180, 'scissors')): p.start(start='behind', alt=5000); p.wait(400); fast(p); p.down(2, 200, 300); p.move(2, 200 + dx, 300); p.wait(40); flick(a); q = ev(MOVE); p.up(2); ok(q == [id, side], f"스틱을 {'왼쪽' if side < 0 else '오른쪽'}으로 민 채 튕기면 그쪽으로", q)
        p.start(start='behind', alt=5000); p.wait(500); p.tap('move'); p.wait(60); a = ev(WHEEL) and not ev("!!$('moves').querySelector('button')"); p.wait(2100); ok(a and not ev(WHEEL) and not ev('!!fight.me.move'), '평소에 짧게 누르면 방향판만 잠깐 보이고, 누르는 것은 없음')
        ev("setHint('hiyo', 'hot'); hint.t = 9; 0"); p.wait(60); x, y = ev("(() => { const r = PAGE.box($('tip')); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; })()"); p.down(1, x, y); p.up(1); p.wait(60); ok(ev("!$('tip').hidden && !!$('tip').querySelector('.wy')") and not ev('!!fight.me.move'), '추천 표시는 화살표가 붙은 글이고, 눌러도 시작되지 않음')
        x, y = p.at('move')[:2]; p.down(1, x, y); p.wait(260); a = ev(WHEEL); n = ev("[...document.querySelectorAll('#moves span')].map(e => e.dataset.id).sort().join()"); p.move(1, x - 30, y - 30); p.wait(40); b = ev("document.querySelector('#moves .over')?.dataset.id === 'hiyo'"); p.wait(300); p.move(1, x + 3, y + 2); p.wait(40); p.up(1); p.wait(60); ok(a and b and not ev('!!fight.me.move') and not ev(WHEEL), '누르고 있으면 방향판, 가운데로 돌아와 떼면 취소'); ok(len(set(n.split(','))) == 8, '여덟 칸이 모두 다른 기동', n); BAD.extend(p.errs)
def msl():
    with Pad() as p:
        ev, N = p.ev, 'fight.me.msl.n'
        def fresh(off, r, quiet=0, chase=2, pair='mig23:f5e'): p.start(pair, start='behind', alt=3500); ev(f'GRIP.S.chase = {chase}; GRIP.S.of = fight.foe; 0'); p.ahead(off, r); quiet and ev(f'fight.quiet = fight.t + {quiet}; 0'); return p.at('msl')[:2]      # 1発で落ちて戦いが終わるので、毎回やり直す
        x, y = fresh(12, 620); p.tap(x, y, ms=80); n = ev(N); p.wait(1900); ok(n == 2 and ev(N) == 1, '락온 전에 톡 누르면, 잡히는 순간 나감'); fresh(3, 2400); p.down(3, x, y); p.wait(3500); ok(ev(N) == 1, '3.5초를 누르고 있어도 한 발만'); p.up(3)
        fresh(3, 2400); p.down(3, x, y); p.wait(1800); p.up(3); p.wait(120); p.down(3, x, y); p.wait(1500); ok(ev(N) == 0, '두 번 누르면 두 발'); p.up(3)
        fresh(3, 900, 2.5); p.tap(x, y, ms=80); p.wait(200); a = ev('note && note.s'); p.wait(3500); ok(ev(N) == 2 and a, '아직 못 쏠 때 톡 누르면 나가지 않고 남은 초가 뜸', a)
        fresh(3, 900, 2); p.down(3, x, y); p.wait(700); n = ev(N); p.wait(3000); ok(n == 2 and ev(N) == 1, '그때 누르고 있으면 풀리는 순간 나감'); p.up(3)
        fresh(100, 1500, chase=0); p.tap(x, y, ms=80); p.wait(2200); ok(ev(N) == 2 and ev('once.msl') <= 0, '옆 100도에서는 나가지 않고 그만둠', ev('note && note.s'))
        fresh(60, 1500); p.down(3, x, y); t = time.time(); why = "(armState(fight.me) || [])[0]"
        while time.time() - t < 8 and ev(f"{why} !== $t('arms_19')"): p.wait(60)
        a = ev(why); ok(ev(N) == 2 and a == ev("$t('arms_19')"), '뒤에서만 잡는 미사일은, 옆에서 누르고 있으면 까닭을 알려 줌', a); p.up(3)
        fresh(60, 1500, pair='f16c:mig29'); p.down(3, x, y); t = time.time()
        while time.time() - t < 12 and ev(N) == 2: p.wait(30)
        ok(ev(N) == 1, '정면에서도 잡는 미사일은, 옆 60도에서도 누르고 있으면 돌아가서 나감', f'{time.time() - t:.1f}초'); p.up(3); BAD.extend(p.errs)
def sizes(names):
    for name in names:
        w, h, inset = SIZES[name]
        with Pad(w, h, inset=inset) as p:
            ev = p.ev; p.start(start='behind', us=2, them=2, alt=5000); p.wait(900); laid, (W, H) = ev('PAGE.laid'), ev('[W, H]'); turn = lambda x, y: (y, -x) if laid else (x, y); box = lambda k: ev(f"(() => {{ const r = PAGE.box($('{k}')); return [r.left, r.top, r.right, r.bottom].map(Math.round); }})()"); inside = lambda b: b[0] >= 0 and b[1] >= 0 and b[2] <= W and b[3] <= H
            print('==', name, w, h, '눕혀서 그림' if laid else ''); ok(box('thr')[1] >= box('hold')[3] + 4, '레버가 위쪽 버튼에 안 닿음'); x, y = p.at('move')[:2]; p.down(1, x, y); p.wait(350); a, b = turn(-26, 26); p.move(1, x + a, y + b); p.wait(200); ok(inside(box('moves')) and box('moves')[2] <= box('move')[0] - 8, '방향판이 화면 안, 기동 버튼 왼쪽', box('moves')); ok(ev("document.querySelector('#moves .over')?.dataset.id === 'loyo'"), '왼쪽 아래가 로우 요요'); ok(not ev("[...document.querySelectorAll('#moves span')].filter(e => e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight + 1).map(e => e.dataset.id).join()"), '방향판의 글이 칸 안'); p.move(1, x, y); p.up(1); p.wait(80)
            for (ax, ay), want in {(40, 0): ['break'], (-40, 0): ['scissors'], (0, -40): ['immel'], (0, 40): ['splits'], (30, -30): ['barrel'], (30, 30): ['extend']}.items(): p.start(start='behind', alt=5000); p.wait(350); fast(p); x, y = p.at('move')[:2]; a, b = turn(ax, ay); p.down(1, x, y); p.move(1, x + a / 2, y + b / 2); p.move(1, x + a, y + b); p.up(1); p.wait(30); ok(ev(MOVE)[:len(want)] == want, f'{ax}, {ay} 로 튕기면 {want[0]}', ev(MOVE))
            x, y = p.at('thr')[:2]; p.down(1, x, y); [(p.move(1, x + turn(0, 10 * i)[0], y + turn(0, 10 * i)[1]), p.wait(12)) for i in range(1, 7)]; ok(ev('GRIP.S.p') < .8, '레버를 아래로 내리면 줄어듦'); p.up(1); BAD.extend(p.errs)
def pc():
    with Pad(1366, 768, touch=False) as p:
        ev, k, m = p.ev, p.g.keyboard, p.g.mouse; p.start(start='behind', alt=5000); p.wait(900); k.press('Shift', delay=60); p.wait(100); a = ev('GRIP.S.chase'); k.press('Escape'); p.wait(1200); b = ev('paused'); k.press('Escape'); p.wait(1500); ok(a == 2 and b and ev('GRIP.S.chase') == 2 and not ev('paused'), 'Shift 로 켠 따라가기가 Esc 로 멈췄다 이어도 남음')
        k.down('Minus'); p.wait(900); k.up('Minus'); ok(ev('GRIP.S.p') < .8, '- 로 추력을 줄임'); p.start(start='behind', alt=5000); p.wait(900); ok(ev('GRIP.S.p') == 1, '새 싸움은 전개에서 시작'); ev('GRIP.drop(); 0'); m.move(683, 300); m.down(); m.move(733, 300, steps=5); p.wait(150); ok(ev('stick.id') == 'mouse' and ev('keys().x') > .5, '마우스로 끌면 돎'); m.up()
        k.press('Digit4'); p.wait(80); a = ev(MOVE)[0]; k.press('Digit4'); p.wait(80); ok(a and not ev('!!fight.me.move'), '숫자 키로 기동을 시작하고, 같은 키로 멈춤', a); m.wheel(0, 300); p.wait(100); ok(ev('GRIP.S.p') < 1, '휠로 추력'); p.start('mig23:f5e', start='behind', alt=3500); ev('GRIP.S.chase = 2; GRIP.S.of = fight.foe; 0'); p.ahead(12, 620); k.press('f', delay=80); p.wait(1900); ok(ev('fight.me.msl.n') == 1, 'F 로 미사일'); BAD.extend(p.errs)
def safari():
    with Pad(engine='webkit', draw=True) as p:
        ev = p.ev; print(ev("navigator.userAgent.split(' ').slice(-2).join(' ')")); p.start(start='behind', us=2, them=2); p.wait(3000)
        for k in KEYS: ok(all(q == k for q in p.around(k, -2)), f'{k} 보이는 원 안은 자기 것')
        x, y, w, _ = p.at('fire'); n = ev('fight.me.ammo'); p.g.touchscreen.tap(x - 8, y - w / 2 - 8); p.wait(300); ok(ev('GRIP.S.p') == 1, '사격 바로 위를 톡 쳐도 추력은 그대로', f"쏜 탄 {n - ev('fight.me.ammo')}"); x, y, w, _ = p.at('move'); p.g.touchscreen.tap(x - w / 2 - 8, y); p.wait(300); ok(ev(WHEEL), '기동 8px 옆을 톡 치면 방향판이 잠깐 보임'); ev('openMoves(false); 0')
        ev(f"(() => {{ const q = (t, x, y) => $('move').dispatchEvent(new PointerEvent(t, {{ pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y }})); window.__q = q; q('pointerdown', {x}, {y}); }})()"); p.wait(400); ev(f"__q('pointermove', {x - 24}, {y - 24})"); p.wait(300); a = ev(WHEEL); p.shot('ctl_safari'); ev(f"__q('pointerup', {x - 24}, {y - 24})"); p.wait(200); ok(a and ev(MOVE)[0] == 'hiyo', '누르고 있으면 방향판, 왼쪽 위로 밀면 하이 요요', ev(MOVE)); BAD.extend(p.errs)
def hand():
    with Pad() as p:
        ev = p.ev; ev("MEET.own.era = 2; MEET.own.ride[2] = 'f5e'; MEET.own.mode = 1; MEET.own.duo = 0; prefs.auto = true; MEET.open(); 0"); p.wait(900); ev("$('mtSpar').click(); 0"); p.until("$('meet').classList.contains('ride') && !PICKUI.busy"); ev("$('mtGo').click(); 0"); p.until("mode === 'fight' && !!fight?.net && fight.t > 3.2", 120000)
        ok(ev('byHand(fight) && fight.limit') == ev('DUEL.MODES[1].T'), '직접 조종으로 시작', ev('fight.limit')); gone = ev("['chase', 'move', 'boom', 'tip', 'duo', 'moves'].filter(k => $(k).getBoundingClientRect().width > 0)"); ok(not gone, '따라가기, 기동, 급강하 버튼이 화면에 없음', gone); ok(ev("['fire', 'msl', 'look', 'thr'].every(k => $(k).getBoundingClientRect().width > 0)") and not ev("$('flare').getBoundingClientRect().width > 0"), '사격, 미사일, 적 보기, 추력은 그대로. 1970년대라 플레어는 없음')
        # 연습 상대의 세계까지 함께 옮겨, 적 바로 뒤에 놓는다
        ev("""window.__put = (r, v = 1) => { const A = fight.me, B = MEET.S.bot.foe.T.w.me, f = [0, 0, -1]; for (const [o, p, V] of [[A, [0, 3000, 0], A.best.vs * v], [B, [0, 3000 + r * .055, -r], A.best.vs * .9]]) Object.assign(o, { pos: p, f, nose: f, u: UP, cu: UP, V, n: 1, w: 0, trace: [], strain: 0, hp: 100 }); for (const w of [fight, MEET.S.bot.foe.T.w]) w.hot = true; }; 0""")      # 機首は迎え角の分だけ上を向くので、적 はその先に置く
        n = ev("__put(320), fight.me.ammo"); lit = 0
        for _ in range(12): ev('__put(320); 0'); p.down(1, 200, 300); p.move(1, 201, 300); p.wait(90); lit += ev('aimAt(fight.me, fight.foe, 0).err < .05'); p.up(1)
        ok(lit > 3 and ev('fight.me.ammo') == n, '자동 사격을 켜 두어도 저절로 쏘지 않음', f'조준이 맞은 때 {lit}/12'); x, y = p.at('fire')[:2]; ev('__put(320); 0'); p.down(3, x, y); p.wait(300); p.up(3); ok(ev('fight.me.ammo') < n, '사격 버튼을 누르면 나감', n - ev('fight.me.ammo'))
        ev('__put(900); 0'); p.down(1, 200, 300); p.move(1, 262, 300); p.wait(60); k = ev('[keys().x, keys().help]'); p.wait(500); ok(k[0] > .5 and k[1] == 0 and abs(ev('fight.me.n')) > 2.5, '스틱을 밀면 그쪽으로 꺾고, 따라가는 도움은 0', k); p.up(1)
        for c in ('Shift', 'b', '1', '4', '7', 'y'): p.g.keyboard.press(c, delay=30)
        p.wait(80); ok(ev('GRIP.S.chase') == 0 and not ev('!!fight.me.move'), '키보드 Shift, B, 숫자로도 시작되지 않음'); ev("touch = true; $('pad').hidden = false; 0")
        ev("prefs.thr = 'hand'; GRIP.S.p = 1; 0"); cue = ev("(() => { const f = [0, 0, -1], q = (V, r, W_) => GRIP.heed({ ...fight.me, move: null, pos: [0, 3000, 0], f, nose: f, V: fight.me.best.vs * V }, { ...fight.foe, alive: true, pos: [0, 3000, -r], f, V: fight.me.best.vs * W_ }); const h = fight.rush.hunter; fight.rush.hunter = null; const a = [q(1.3, 300, .9), (GRIP.S.p = .2, q(.8, 600, 1.05))]; fight.rush.hunter = h; GRIP.S.p = 1; return a; })()"); ok(cue == ['less', 'more'], '너무 빨리 다가가면 줄이라고, 멀어지면 올리라고 레버 옆에 표시', cue)
        ev('pause(true); 0'); p.wait(900); k = ev('[MEET.S.away, fight.me.firing]'); g_ = []
        for _ in range(8): p.wait(150); g_.append(ev('fight.me.n'))
        ok(k == [True, False] and max(g_) < 3, '쉬는 동안은 수평으로만 낢', [round(v, 1) for v in g_]); ev('pause(false); 0'); p.wait(200)
        ev("fight.me.ammo = 0; for (const G of fight.me.guns) G.ammo = 0; 0"); p.wait(300); a = ev('[!!fight.dry, fight.dry?.left, GRIP.dryLine()?.[0]]'); t = ev('fight.t')
        while ev('fight.t') < t + 8 and ev("mode === 'fight' && !fight.over"): ev("{ const B = MEET.S.bot.foe.T.w.me, A = fight.me; A.hp = B.hp = 100; } 0"); p.wait(120)
        ok(a[0] and not a[1] and ev('fight.me.ammo') == 0, '탄이 떨어져도 다시 채워지지 않음', a); BAD.extend(e for e in p.errs if 'peerjs' not in e)      # 연습 상대 とは線を使わないので、仲介につながらないことは数えない
pos, _ = args(); kind = pos[0] if pos else 'all'; names = pos[1].split(',') if len(pos) > 1 else list(SIZES)
if kind not in ('all', 'phone', 'msl', 'size', 'pc', 'hand', 'safari'): sys.exit(__doc__)
for k, f in (('phone', phone), ('msl', msl), ('size', lambda: sizes(names)), ('pc', pc), ('hand', hand), ('safari', safari)):
    if kind == k or kind == 'all' and k != 'safari': print(f'-- {k}'); f()
sys.exit(result())
