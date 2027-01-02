"""동반 출격の画面を、1つの窓で見る。いっしょに飛ぶのは、同じ頁に座らせた컴퓨터
  python3 wing.py [pics pics_en pics_ja after after_en after_ja home home_en home_ja far far_en far_ja enter enter_en enter_ja enter_far tall team]      絵は wing_*.jpg
  pics 대기실に1人ずつ増えるところ、싸우는 중、ひとりが抜けた時、落とされて見守る時  after 札を選んだ後、途中から1人来た時、結果  home 弾を使い切って先に戻り、見守り、残った敵ともう1度出るまで  far 2010~20년대。40km から始まって、レーダーの扇、撃つ時、撃った後、警報、近付いた後、エースの登場まで  enter 出撃の途中から入る。始めは自分が(대기실、入った所)、次にほかの人が(自分の画面に機体が増える)。enter_far は 2010~20년대  tall 縦に持った時と PC
  team は편대전。혼자서 컴퓨터 다섯과 3대3。落とされて見守る画面、다른 동료로 옮긴 뒤、판の終わり、結果
本物の窓をいくつも並べるのは teamroom.py の wing、計算だけの確かめは wing.js"""
from hands import *
U = here(); BAD = []; ok = lambda c, w: (note('  확인' if c else '  틀림', w), BAD.append(w) if not c else None)
CALL = {'ko': ['송골매', '보라매', '가나다라마바사아', '번개'], 'en': ['Falcon', 'Hawk', 'Maverick', 'NightSky'], 'ja': ['ハヤブサ', 'オオタカ', 'マーベリック7', 'イナズマ']}
SIZES = ('844x390', '667x375', '568x320')
CUT = "[...document.querySelectorAll('#meet :is(b,small,span,button,p), #end :is(b,span,button,p), #cards :is(b,p,button,h2)')].filter(e => e.offsetWidth && e.children.length === 0 && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)"
FIGHT = "mode === 'fight' && !!fight?.net?.duo && !fight.over"; RIDE = "$('meet').classList.contains('ride') && !PICKUI.busy && MEET.S.step === 1"
STATE = "JSON.stringify((() => { const T = MEET.S.T, M = T?.M, w = fight; return { mode, page, step: MEET.S.step, n: T?.order ? T.roster().length : 0, M: M && [M.st, M.n, M.g, M.S.map(q => q[1]), M.L], t: w && +w.t.toFixed(1), me: w?.me && [+w.me.alive, Math.round(w.me.hp)], mates: w?.net?.mates?.map(m => [m.nick, +m.alive, Math.round(m.hp), +m.gone, m.tally, +m.still.toFixed(1)]), them: w?.them.map(o => o.alive ? Math.round(o.hp) : 0), score: w?.run && Math.round(w.run.score), cleared: w?.cleared, pick: !!RU.pick, spec: MEET.S.spec }; })())"
# この頁の中だけの部屋。相手は同じ頁で飛ぶ컴퓨터
HUB = "(() => { const H = window.__hub = WIRE.hub(45); window.__pals = []; WIRE.open = async () => true; WIRE.enter = async () => H.join(); setInterval(() => { for (const q of __pals) q.frame(); }, 16); window.__add = (name, k) => { const e = MEET.S.net.options()[0], L = TABLE.rides(e), q = TABLE.pal(WIRE.desk(H.join()), { name, plane: L[k % L.length], era: e, duo: 1 }, { wit: .8, fit: .7, seed: 11 * k + 3, spot: R => PLACES[eraOf(R).at] }); __pals.push(q); }; })(); 0"

def start(b, lang, size=(844, 390), era=1, **kw):
    A = Phone(b, 'A', size, U, DIM + keep(VET), dark=False, locale={'ko': 'ko-KR', 'en': 'en-US', 'ja': 'ja-JP'}[lang], **kw); N = CALL[lang]; A.js(HUB); A.js(f"Object.assign(MEET.own, {{ name: {json.dumps(N[0])}, no: -1, pick: 1, era: {era} }}); MEET.room(-1, 1); 0"); A.until("page === 'meet' && !!MEET.S.net?.order", 30); A.wait(900); return A, N
def pen(A, lang):
    def pic(n, sizes=SIZES, ms=700):
        for z in sizes:
            z != '844x390' and resize(A.g, z); A.js('window.__see = 1; dirty = true; 0'); A.wait(ms); A.g.screenshot(path=f'{OUT}wing_{lang}_{n}_{z}.jpg', type='jpeg', quality=88, timeout=120000); A.js('window.__see = 0; 0'); cut = A.js(CUT); cut and note(n, z, '넘치는 글', cut)
        len(sizes) > 1 and resize(A.g, '844x390')
    return pic
ALL = FIGHT + " && __pals.every(q => q.T.seat() < 0 || q.T.w?.net.key === fight.net.key)"      # 仲間の世界も出来てから。先に STEEL を掛けると、仲間の分に効かず、奇襲の組などは数秒で片付いてしまう
ONE = SIZES[:1]; STEEL = "for (const P of [fight, ...__pals.map(q => q.T.w).filter(Boolean)]) for (const o of P.all) { o.soft = .002; o.hp = Math.max(o.hp, 60); } 0"      # だれも落ちないようにして、ゆっくり撮る
CLEAR = "for (const P of [fight, ...__pals.map(q => q.T.w).filter(Boolean)]) for (const o of P.net.bots) if (!o.net && o.alive) { o.hp = 0; o.why = 'fire'; o.hitBy = { by: P.me, how: 'gun', t: P.t }; } 0"
def crowd(A, N, ks):      # 仲間を1人ずつ座らせて、みなで出る
    [(A.js(f'__add({json.dumps(N[k])}, {k}); 0'), A.wait(1500)) for k in ks]; A.until(RIDE, 30); A.wait(900)
def go(A, n): A.js('for (const q of __pals) q.T.setReady(true); MEET.S.T.setReady(true); 0'); A.until(ALL, 90); A.js(STEEL); ok(A.js('fight.net.mates.length') == n, f'{n}명과 함께 시작')
def pics(b, lang='ko'):      # 대기실から、見守る画面まで
    A, N = start(b, lang); pic = pen(A, lang); pic('room1'); crowd(A, N, [1]); pic('room2', ONE); crowd(A, N, [2, 3]); note(A.js(STATE)); pic('room4'); A.js('for (const q of __pals) q.T.setReady(true); 0'); A.wait(600); pic('ready', ONE); go(A, 3); A.wait(3000); note('싸움', A.js(STATE)); pic('fight1'); A.js('MEET.S.away = true; 0'); A.until('fight.t > 14', 60); pic('fight2'); note(A.js(STATE))
    A.js("__pals[2].T.leave(); __pals.splice(2, 1); 0"); A.until('fight.net.mates.filter(m => m.gone).length === 1', 20); A.wait(500); pic('left', ONE); ok(A.js(FIGHT), '한 사람이 나가도 계속'); A.js("fight.me.hp = 0; fight.me.why = 'fire'; 0"); A.wait(1100); pic('down', ONE); A.until('MEET.S.spec === 1', 14); A.wait(700); pic('spec'); note(A.js(STATE)); was = A.js('MEET.S.spy'); A.g.touchscreen.tap(430, 200); A.wait(700); pic('spec2', ONE); ok(A.js('MEET.S.spy') != was, '누르면 다른 동료를 봄'); BAD.extend(A.errs + A.bad); A.c.close()
def after(b, lang='ko'):      # 1人足りないまま始めて、札を選び、途中から来た人と次へ。みな落ちて結果まで
    A, N = start(b, lang); pic = pen(A, lang); crowd(A, N, [1, 2]); go(A, 2); A.wait(2500); A.js(f'__add({json.dumps(N[3])}, 3); 0'); A.wait(2600); A.js('__pals[2].T.setReady(true); 0'); A.wait(900); A.js(CLEAR); A.until('!!RU.pick', 30); ok(True, '강화를 고르는 화면'); A.wait(700); pic('cards', ONE); A.js('RU.pick && takeCard(RU.pick[0]); 0'); A.wait(1500); pic('wait', ONE); A.until('MEET.S.T.launched === MEET.S.T.M.i + "/1" && ' + ALL, 60); A.js(STEEL); A.wait(1500); note('다음 편대', A.js(STATE)); ok(A.js('fight.net.mates.length') == 3, '새로 온 사람까지 셋과 함께'); pic('next', ONE)
    A.js("for (const q of __pals) if (q.T.w?.me.alive) { q.T.w.me.hp = 0; q.T.w.me.why = 'fire'; } fight.me.hp = 0; fight.me.why = 'fire'; 0"); A.until("mode === 'end'", 60); A.wait(2600); note('끝', A.js(STATE), A.js("$('tally').innerText.replace(/\\n/g, ' | ')"), A.js("$('why').textContent"), A.js("$('again').textContent")); pic('end'); BAD.extend(A.errs + A.bad); A.c.close()
EMPTY = "(P => { const o = P.me; for (const G of o.guns) G.ammo = 0; o.ammo = 0; for (const A of slung(o)) A.n = 0; })"
FIRST = "(() => { const P = [fight, ...__pals.map(q => q.T.w)].find(P => P && !P.net.bots[0].net), o = P?.net.bots[0]; if (o?.alive) { o.hp = 0; o.why = 'fire'; o.hitBy = { by: P.me, how: 'gun', t: P.t }; } })(); 0"      # 先頭の敵だけが落ちた組は、残りが前へ詰めて出てくる
def home(b, lang='ko'):      # 弾を使い切って先に戻り、見守る。みなが戻ると、幕を挟んで、残った敵ともう1度
    A, N = start(b, lang); pic = pen(A, lang); crowd(A, N, [1, 2]); go(A, 2); A.js('MEET.S.away = true; 0'); A.until('fight.t > 6', 60); A.js(f'{EMPTY}(fight); 0'); A.until('fight.dry?.on', 40); A.wait(400); pic('dry', ONE); A.until('fight.me.home > 0', 150); ok(A.js('!fight.back && !fight.over'), '나만 돌아가고 전투는 이어짐'); A.wait(900); pic('home1'); A.until('MEET.S.spec === 1', 14); A.wait(500); pic('home2'); A.until('downT > 7', 20); A.wait(300); pic('home3', ONE); note(A.js(STATE))
    A.js(FIRST); A.wait(700); ok(A.js('!fight.net.bots[0].alive'), '첫 번째 적을 떨어뜨리고 돌아감'); A.js(f'for (const q of __pals) {EMPTY}(q.T.w); 0'); A.js('const board_ = board; board = async (...a) => { await nap(4000); return board_(...a); }; 0'); A.until('fight.back > 0', 90); n = A.js('fight.left.filter(v => v > 0).length'); A.wait(700); pic('back', ONE); ok(True, '모두 돌아감'); A.until("$('curtain').classList.contains('on')", 20); A.wait(500); note('막', A.js("[...document.querySelectorAll('#ctWhen, #ctWhat, #ctMe, #ctR b')].map(e => e.textContent).join(' | ')")); pic('curtain', ONE, 300); A.until('MEET.S.T.launched === MEET.S.T.M.i + "/1" && ' + ALL, 60); A.js(STEEL); A.until("!$('curtain').classList.contains('on')", 20); pic('open', ONE, 500); A.until('view.open < .2', 20); note('다시', A.js(STATE)); pic('again'); ok(A.js('fight.again === 1 && fight.them.length') == n and A.js('MEET.S.T.M.g') == 4, f'같은 편대의 남은 적 {n}대'); ok(A.js('fight.me.alive && fight.me.hp === 100 && fight.me.ammo > 0'), '새 기체와 탄'); ok(A.js('fight.them.every(o => craft[o.slot]?.root.visible && craft[o.slot].id === o.type)'), '남은 적이 모두 보임 ' + A.js("fight.them.map(o => o.slot + ':' + o.type + ':' + !!craft[o.slot]?.root.visible).join(' ')")); BAD.extend(A.errs + A.bad); A.c.close()
def far(b, lang='ko'):      # 2010~20년대。組は 40km 先から来る。撃ち合いの節目ごとに撮る
    A, N = start(b, lang, era=3); pic = pen(A, lang); crowd(A, N, [1, 2]); A.js('for (const q of __pals) q.T.setReady(true); MEET.S.T.setReady(true); 0'); A.until(ALL, 90); A.js(STEEL); A.js('MEET.S.away = true; 0'); ok(A.js('fight.bvr === AFAR && fight.them.every(o => Math.hypot(...sub(o.pos, fight.me.pos)) > 36000)'), '40km 밖에서 시작'); mine = 'fight.missiles.some(m => m.K.radar && m.by === fight.me && m.tgt)'; his = 'fight.missiles.some(m => m.K.radar && m.tgt === fight.me && m.awake)'
    def see(n, cond, sizes=ONE, s=90): A.until(f'({cond}) || !!fight.cleared || !!RU.pick', s); ok(A.js(cond), n); pic('far_' + n, sizes, 120); note(n, A.js(STATE))
    see('open', 'view.open < .2 && !!RU.big'); see('scope', 'fight.t > 9 && SCOPE.on', SIZES); see('shot', mine, SIZES); see('near', 'Math.min(...fight.them.filter(o => o.alive).map(o => Math.hypot(...sub(o.pos, fight.me.pos)))) < 2500', ONE, 150)
    for k in range(3):      # 次の組へ。2組目からは相手も撃ってくる
        for _ in range(4):      # 落とす間に受け持ちが替わることがあるので、片付くまで
            A.js(CLEAR); A.wait(900)
            if A.js('!!fight.cleared'): break
        note('편대 끝', A.js(STATE)); A.until('!!RU.pick', 60); A.js('RU.pick && takeCard(RU.pick[0]); 0'); A.until(f'MEET.S.T.launched === MEET.S.T.M.i + "/{k + 1}" && ' + ALL, 60); A.js(STEEL)
        if k == 2: see('ace', 'ACEIN.on', ONE, 30); see('ace2', '!ACEIN.on && SCOPE.on', SIZES, 30); see('warn', his, SIZES, 150)
    BAD.extend(A.errs + A.bad); A.c.close()
LATE = "JSON.stringify((() => { const w = fight, N = w.net, P = __pals[0].T.w, d = (a, b) => Math.round(Math.hypot(...sub(a, b))), up = L => L.filter(o => o.alive).map(o => d(o.pos, w.me.pos)); return { late: N.late, since: +(w.since || 0).toFixed(1), t: +w.t.toFixed(1), limit: Math.round(w.limit), mate: Math.min(...up(N.mates)), foe: Math.min(...up(w.them)), same: N.bots.map((o, i) => [+o.alive, +P.net.bots[i].alive, d(o.pos, P.net.bots[i].pos)]), craft: w.us.map(o => [o.slot, o.type, craft[o.slot]?.id, +!!craft[o.slot]?.root.visible]) }; })())"
def enter(b, lang='ko', era=1):      # 出撃の途中から入る。始めは自分が、次にほかの人が
    A, N = start(b, lang, era=era); tag = 'enter' + ('_far' if era == 3 else ''); pic0 = pen(A, lang); pic = lambda n, *a: pic0(f'{tag}_{n}', *a); crowd(A, N, [1, 2]); A.js('for (const q of __pals) q.T.setReady(true); 0'); A.until('__pals.every(q => q.T.w && q.T.time() > 8)', 60)
    A.js("for (const q of __pals) for (const o of q.T.w.all) { o.soft = .002; o.hp = Math.max(o.hp, 60); } (q => { const o = q.net.bots[0]; o.hp = 0; o.why = 'fire'; o.hitBy = { by: q.me, how: 'gun', t: q.t }; })(__pals.map(q => q.T.w).find(w => !w.net.bots[0].net)); 0"); A.wait(700); ok(A.js("mode === 'menu'"), '둘이 나 없이 출격, 나는 대기실'); note(A.js("$('mtSay')?.textContent || ''")); pic('room'); t = A.js('WIRE.now()'); A.tap('#mtGo'); A.until(ALL, 60); A.js(STEEL); A.until("!$('curtain').classList.contains('on')", 20); note('준비부터 싸움까지', round((A.js('WIRE.now()') - t) / 1000, 1), '초'); pic('in1', SIZES, 250); q = json.loads(A.js(LATE)); note('들어옴', q)
    ok(q['late'] and 700 * (1 if era < 3 else 1) < q['mate'] < 4000 and q['foe'] > 700, '동료 가까이, 적과 떨어져서 시작'); ok(all(x == y and (not x or d < 120) for x, y, d in q['same']), '적이 동료의 화면과 같은 곳에'); ok(not q['same'][0][0] and A.js("!craft[fight.net.bots[0].slot]?.root.visible"), '이미 떨어진 적은 안 보임'); ok(A.js('ACEIN.on') is not True and A.js('view.open') < .01, '시작 장면 없음'); A.js('MEET.S.away = true; 0'); A.until('fight.t > 5', 60); pic('in2', ONE)
    A.js(f'__add({json.dumps(N[3])}, 3); 0'); A.wait(1800); A.js('__pals[2].T.setReady(true); 0'); A.until('fight.net.mates.length === 3', 30); A.wait(500); pic('more', SIZES, 250); A.until('fight.net.mates.every(m => craft[m.slot]?.id === m.type)', 30); A.js(STEEL); q = json.loads(A.js(LATE)); note('한 사람 더', q); ok(len(q['craft']) == 4 and all(c[1] == c[2] and c[3] for c in q['craft']), '새로 온 사람의 기체가 제 모습으로 보임'); ok(A.js('fight.net.mates.every(m => fight.tape[m.slot].length === fight.tape.me.length)'), '다시 보기의 길이가 같음'); n = A.js('fight.tape.me.length'); A.wait(1200); ok(A.js('fight.tape.me.length') > n, '계속 싸움')
    for _ in range(4):
        A.js(CLEAR); A.wait(900)
        if A.js('!!fight.cleared'): break
    A.until('!!RU.pick', 40); A.js('RU.pick && takeCard(RU.pick[0]); 0'); A.until('MEET.S.T.launched === MEET.S.T.M.i + "/1" && ' + FIGHT, 60); ok(A.js('!fight.net.late && fight.net.mates.length === 3'), '다음 편대는 넷이 처음부터 함께'); note(A.js(STATE)); A.js(STEEL); A.wait(1500); A.js('toMenu(); 0'); A.until("page === 'meet' && mode === 'menu' && !$('meet').hidden && $('mtSay').textContent === $t('lobby_27')", 20); pic('out'); A.tap('#mtGo'); A.wait(900); ok(A.js("mode === 'menu' && $('mtSay').textContent === $t('lobby_24')"), '나왔던 사람은 다음 출격까지 기다림'); BAD.extend(A.errs + A.bad); A.c.close()
def tall(b):      # 縦に持った時と PC。横と並び方が違う
    for z, kw in (('390x844', {}), ('1024x600', {'has_touch': False, 'is_mobile': False})):
        A, N = start(b, 'ko', tuple(map(int, z.split('x'))), **kw); pic = pen(A, 'ko'); [(A.js(f'__add({json.dumps(N[k])}, {k}); 0'), A.wait(1500)) for k in (1, 2, 3)]; A.until(RIDE, 30); A.wait(900); A.js("for (const q of __pals) q.T.setReady(true); MEET.S.T.setReady(true); 0"); A.until(ALL, 90); A.js(STEEL); A.js('MEET.S.away = true; 0'); A.until('fight.t > 8', 60)
        def shot(n): A.js('window.__see = 1; dirty = true; 0'); A.wait(900); A.g.screenshot(path=f'{OUT}wing_ko_{n}_{z}.jpg', type='jpeg', quality=88, timeout=120000); A.js('window.__see = 0; 0')
        shot('fight'); A.js("fight.me.hp = 0; fight.me.why = 'fire'; 0"); A.until('MEET.S.spec === 1', 14); A.wait(700); shot('spec'); BAD.extend(A.errs + A.bad); A.c.close()
TEAM = "JSON.stringify((() => { const M = MEET.S.T?.M, w = fight; return { mode, M: M && [M.st, M.n, M.w, M.K, M.L], t: w && +w.t.toFixed(1), spec: MEET.S.spec, spy: MEET.S.spy, hp: w?.net?.by?.map(o => o ? o.alive ? Math.round(o.hp) : 0 : null), over: w?.over || null }; })())"
DROP = "(() => { const T = MEET.S.T, t = fight.net.S[fight.net.mine].team; for (const B of T.crew) if (T.M.S[B.k][3] !== t) { B.w.me.hp = 0; B.w.me.why = 'fire'; B.w.me.hitBy = { by: B.w.foe, how: 'gun', t: B.w.t }; } })(); 0"      # 向かいの隊の컴퓨터を、みな落とす
def team(b):
    A = Phone(b, 'A', (844, 390), U, DIM + keep(VET), dark=False, locale='ko-KR'); A.js(HUB); A.js("Object.assign(MEET.own, { name: '송골매', no: -1, pick: 1, era: 2, size: [2, 3] }); MEET.room(1, 1); 0"); A.until("page === 'meet' && !!MEET.S.net?.order", 30); A.wait(900); pic = pen(A, 'team'); note('단추', A.js("[...document.querySelectorAll('#meet button')].filter(b => b.offsetWidth && !b.disabled).map(b => b.id + ' ' + b.textContent)")); A.tap('#mtSpar'); A.until(RIDE, 30); A.wait(900); A.tap('#mtGo'); A.until("mode === 'fight' && !!fight?.net && !fight.over", 90); soft = "for (const P of [fight, ...MEET.S.T.crew.map(B => B.w)]) { P.net.idle = 1; for (const o of P.all) o.soft = .002; } 0";      # idle: 絵を撮る間は、20초で判定に進まないように(それは teamroom.py の idle で見る)
    A.js(soft); A.js('MEET.S.away = true; 0'); A.until('fight.t > 9', 60); note('싸움', A.js(TEAM)); pic('fight')
    A.js("fight.me.hp = 0; fight.me.why = 'fire'; 0"); A.until('MEET.S.spec === 1', 14); A.wait(700); pic('spec'); note(A.js(TEAM)); was = A.js('MEET.S.spy'); A.g.touchscreen.tap(430, 200); A.wait(700); pic('spec2', ONE); ok(A.js('MEET.S.spy') != was, '누르면 다른 동료를 봄'); A.js(DROP); A.until('!!fight.over', 20); A.wait(1300); pic('round'); note('판이 끝남', A.js(TEAM)); ok(A.js('MEET.S.T.M.w[fight.net.S[fight.net.mine].team]') == 1, '이긴 판으로 셈')
    for k in range(4):
        A.until("mode === 'end' || mode === 'fight' && !fight.over && fight.t > DUEL.READY + 1", 60)
        if A.js("mode") == 'end': break
        A.js(soft); A.js(DROP); A.until("mode === 'end' || !!fight.over", 20); A.wait(1200)
    A.until("mode === 'end'", 60); A.wait(2600); note('끝', A.js(TEAM), A.js("$('verdict').textContent"), A.js("$('why').textContent"), A.js("$('tally').innerText.replace(/\\n/g, ' | ')")); pic('end'); BAD.extend(A.errs + A.bad); A.c.close()
def pics_en(b): pics(b, 'en')
def pics_ja(b): pics(b, 'ja')
def after_en(b): after(b, 'en')
def after_ja(b): after(b, 'ja')
def home_en(b): home(b, 'en')
def home_ja(b): home(b, 'ja')
def far_en(b): far(b, 'en')
def enter_en(b): enter(b, 'en')
def enter_ja(b): enter(b, 'ja')
def enter_far(b): enter(b, 'ko', 3)
def far_ja(b): far(b, 'ja')
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS)
        for k in sys.argv[1:] or ['pics', 'after', 'tall', 'team']:
            note('=====', k)
            try: globals()[k](b)
            except Exception as e: note('실패', repr(e)[:600]); BAD.append(f'{k} {repr(e)[:160]}')
        b.close()
    done(BAD)
