#!/usr/bin/env python3
"""편대전이나 동반 출격을 한 사람 몫만 맡아서 끝까지 한다. 사람 수만큼 컴퓨터를 따로 돌린다(.github/workflows/net.yml)

  python3 crew.py host <주소> <방 번호> crew=4      편대전을 걸어 두고 기다린다
  python3 crew.py g1   <주소> <방 번호> crew=4      목록에서 그 편대전을 찾아 합류한다. g2, g3 … 도 같다
  뒤에 붙이는 것
    size=2       한 편의 인원. 모자라는 자리는 컴퓨터가 맡는다
    era=1        시대 단추의 번호(0 1950년대  1 1970년대  2 2010~20년대)
    via=link     목록 대신 링크로 만난다
    fall=40      판마다 40초가 지나면 host 의 상대 편을 모두 떨어뜨린다. 안 붙이면 저절로 끝날 때까지 싸운다
    leave=g3:2   g3 은 2번째 판이 시작되면 창을 닫는다    late=g4  g4 는 싸움이 시작된 뒤에 합류한다(crew 에 넣지 않는다). 동반 출격이면 싸우는 중에 들어간다
    limit=900    끝날 때까지 기다리는 초
    pic=1        싸우는 화면도 찍는다. 찍는 몇 초 동안 그 컴퓨터가 멈추므로 quiet_ms 가 나빠진다
    duo=1        편대전 대신 동반 출격(넷까지). 출격마다 fall 초가 지나면 저마다 맡은 적을 떨어뜨리고, waves=6 이면 여섯 번째 편대에서 모두 떨어져 끝낸다.
                 강화와 기체는 몇 초 망설이다가 고른다. leave=g2:4 는 네 번째 편대에서 창을 닫는다는 뜻
    home=g1:2    동반 출격. g1 은 두 번째 편대에서 6초 뒤에 탄과 미사일을 다 잃는다. 적을 등지고 먼저 돌아가고, 남은 사람이 끝내야 한다.
                 그 편대에서는 모두 미사일 없이 싸우고, 적은 fall 초까지 거의 안 떨어지고, 남은 사람의 기총탄은 떨어지지 않는다. 돌아가는 데 15초쯤 걸리니 fall 은 30보다 길게
    again=3      동반 출격. 세 번째 편대에서 첫 번째 적을 떨어뜨리고 두 번째 적을 다치게 한 뒤, 모두 탄을 잃고 돌아간다. 남은 적과 다시 떠야 한다.
                 폭격기가 낀 편대는 돌아가면 놓치는 것으로 끝나므로, 그때는 폭격기가 없는 다음 편대에서 한다
    peer=127.0.0.1:9010 mqtt=ws://127.0.0.1:9011   내 컴퓨터 안의 서버로 시험할 때
주소 자리에 local 이라고 쓰면, 이 저장소를 그 컴퓨터에서 바로 연다
조종은 컴퓨터 조종사와 같은 판단(DUEL.brain)에 맡긴다. 그래서 맞고 맞히는 것이 모두 진짜로 오간다
RESULT 의 quiet_ms 는 사람마다 소식이 끊겨 있던 시간, own_stall_ms 는 이 컴퓨터가 느려서 멈춘 시간이다
동반 출격의 eye 는 출격마다 이 화면에서 본 것. m 미사일(쏜 자리:번호), c 적이 채프나 플레어를 뿌린 횟수, t 넘겨받은 적 [전 주인, 받은 때, 맡은 초, 난 거리 km, 가장 가까웠던 km, 나를 노린 횟수, 본 횟수, 쏜 기총탄]"""
import json, os, sys, time
from playwright.sync_api import sync_playwright
WHO, URL, CODE = sys.argv[1:4]
if URL == 'local':
    import functools, http.server, threading
    class Quiet(http.server.SimpleHTTPRequestHandler): log_message = lambda *a: None
    web = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')))); threading.Thread(target=web.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{web.server_address[1]}/'
O = dict(a.split('=', 1) for a in sys.argv[4:] if '=' in a); N = int(O.get('crew', 4)); SIZE = int(O.get('size', 2)); DUO = O.get('duo') == '1'; WAVES = int(O.get('waves', 5)); LIMIT = float(O.get('limit', 900)); LATE = O.get('late') == WHO; HOME = (O.get('home', '') + ':0').split(':'); OUT = os.environ.get('OUT', '.'); os.makedirs(OUT, exist_ok=True); T0 = time.time(); NAME = CODE if WHO == 'host' else WHO
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] + (['--disable-features=WebRtcHideLocalIpsWithMdns'] if 'peer' in O else [])
note = lambda *a: print(f'[{WHO} {time.time() - T0:6.1f}]', *a, flush=True); P = {'hall': CODE}      # 시험하는 방이 진짜 목록에 섞이지 않도록 따로 둔다
if 'peer' in O: h, p_ = O['peer'].split(':'); P.update(host=h, port=int(p_), path='/', secure=False)
if 'mqtt' in O: P['lines'] = [[O['mqtt'], 100]]
VET = "for (const [k, v] of Object.entries({ 'dogfight-run': { best: 18430, no: 11, era: 3, kills: 47, runs: 9, juke: 1, dive: 1, learn: Object.fromEntries(['aim', 'fire', 'chase', 'thr', 'climb', 'boom', 'look', 'shake', 'swap', 'order', 'msl', 'turn', 'burst', 'dry'].map(k => [k, 1])), moves: 9 } })) localStorage.getItem(k) ?? localStorage.setItem(k, JSON.stringify(v));"
SEE = """(() => { const w = fight, T = MEET.S.T, M = T?.M; return { mode, page, st: P2P.state, seats: T?.roster().map(q => q.a[1]) || [], rtt: T ? T.roster().filter(q => !q.me).map(q => Math.round(T.D.rtt(q.id))) : [], M: M ? { st: M.st, n: M.n, w: M.w, K: M.K, L: M.L, S: M.S.map(q => q[0][0] === '~' ? '-' : TABLE.isBot(q[0]) ? '컴퓨터' : q[1]), side: M.S.map(q => q[3]) } : null, seat: T?.seat(), t: w ? +w.t.toFixed(1) : 0, hp: w?.net?.by ? w.net.by.map(o => o ? o.alive ? Math.round(o.hp) : 0 : '-') : undefined, duo: w?.net?.duo ? { key: w.net.key, year: eraOf(w.run).year, bots: w.net.bots.map(o => o.type + ':' + o.own + (o.alive ? '' : 'x')).join(' '), us: w.us.length, score: [Math.round(w.run.score), ...w.net.mates.map(m => m.tally?.[0] || 0)], newly: w.net.mates.filter(m => m.newly).map(m => m.nick), pick: !!RU.pick, first: w.net.M.e * 4, g: w.net.M.g, again: +!!w.again, late: w.net.late ? +w.since.toFixed(1) : 0, left: M?.E?.l || null, hurt: w.net.bots.map(o => Math.round(o.hp)), home: w.net.by.map((o, i) => o?.home ? w.net.M.S[i][1] : '').filter(Boolean), end: w.over ? 'over' : w.cleared ? 'clear' : w.back ? 'back' : '', arms: [w.me.ammo, w.me.p.guns.reduce((a, G) => a + G.rounds, 0), ...slung(w.me).map(A => A.n)], me: [+w.me.alive, Math.round(w.me.hp)] } : undefined, hits: w?.me ? [w.me.hits, w.me.fired] : undefined }; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), headless=True, args=ARGS)
    c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul', user_agent='Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36')
    g = c.new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e)[:300])); g.on('console', lambda m: errs.append('console ' + m.text[:200]) if m.type == 'error' else None); g.add_init_script(f'window.__p2p = {json.dumps(P)};' + VET + ";try { localStorage.getItem('dogfight-first') ?? localStorage.setItem('dogfight-first', '{\"name\":1,\"fly\":\"skip\"}'); } catch {}"); js = g.evaluate
    def tap(sel): js("s => { document.querySelector(s).click(); }", sel)      # 느린 컴퓨터에서는 손가락 누름이 길게 누르기로 바뀌어 사라질 때가 있다. 누르는 자리는 lobby.py 와 teamroom.py 가 본다
    def shot(name): js('window.__see = 1; dirty = true; 0'); g.wait_for_timeout(2500); g.screenshot(path=f'{OUT}/crew_{WHO}_{name}.jpg', type='jpeg', quality=80); js('window.__see = 0')
    def until(x, sec, what):
        try: g.wait_for_function(x, timeout=sec * 1000); return True
        except Exception: note('못 기다림:', what, json.dumps(js(SEE), ensure_ascii=False), js("[LOBBY.state, $('rooms').hidden, $('rmHead').textContent, $('mtSay')?.textContent, document.body.className, document.hasFocus()]"), errs[:4]); shot('stuck'); return False
    line = lambda tag: note(tag, json.dumps(js('MEET.S.net?.D.line.info?.()')))
    link = O.get('via') == 'link'; go = f'{URL}#{CODE}' if link and WHO != 'host' else URL; g.goto(go, wait_until='domcontentloaded', timeout=120000); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); note('열림', go)
    js("(() => { const r = renderer.render.bind(renderer); window.__see = 0; renderer.render = (...a) => window.__see ? r(...a) : undefined; })()"); js("n => { Object.assign(MEET.own, { name: n, no: -1, pick: 1 }); MEET.S.net?.setWho({ name: n }); 0; }", NAME); ok = True; t = time.time()
    if link and WHO == 'host': js(f"Object.assign(MEET.own, {{ size: [{SIZE}, {SIZE}], era: TABLE.AGES[{O.get('era', 1)}].in[0] }}); MEET.room({-1 if DUO else 0}, 0, '{CODE}'); P2P.invited = false; 0"); ok = until("page === 'meet' && P2P.state && P2P.state !== 'find'", 40, '대기실')
    elif link: ok = until("page === 'meet'", 20, '링크로 바로 대기실')
    else:
        tap('#cvMulti'); ok = until("!$('rooms').hidden && LOBBY.state === 'on'", 40, '목록'); note('목록이 열리는 데', round(time.time() - t, 1), '초'); g.wait_for_timeout(1600)
        if WHO == 'host': tap(f"#rmEra button[data-v=\"{O.get('era', 1)}\"]"); js(f"MEET.own.size[1] = {SIZE}; 0"); ok = ok and (js(f"ROOMS.shut(); ROOMS.open(); 0"), g.wait_for_timeout(1700), tap(f'#rmModes button[data-v="{-1 if DUO else 1}"]'), until("page === 'meet' && LOBBY.state === 'on' && !!MEET.S.net?.order", 40, '대기실'))[-1]; note('걸어 둔 것', js("[P2P.code, MEET.S.net?.options(), $('mtSay').textContent]"))
        else:
            row = "[...$('rmList').querySelectorAll('button:enabled')].find(e => e.querySelector('b').textContent === '%s'%s)" % (CODE, " && e.textContent.includes($t('meet_107'))" if LATE else ''); ok = ok and until('!!' + row, 420, '목록에 나옴'); note('목록에 보이기까지', round(time.time() - t, 1), '초', js(row + "?.innerText.replace(/\\n+/g, ' | ')")); g.wait_for_timeout({'g1': 0, 'g2': 1200, 'g3': 2400}.get(WHO, 3600)); js(row + '?.click()'); ok = ok and until("page === 'meet'", 20, '목록에서 대기실로')
    t = time.time(); ok = ok and until(f"(MEET.S.T?.roster().length || 0) >= {2 if LATE else N}", 420, '모두 모임'); note('모두 모이기까지', round(time.time() - t, 1), '초', json.dumps(js(SEE), ensure_ascii=False)); g.wait_for_timeout(8000); line('8초 뒤의 길'); shot('lobby')
    if ok and LATE and DUO: ok = until("MEET.S.T?.M?.st === 'go'", 420, '먼저 온 사람들이 출격'); g.wait_for_timeout(6000); note('출격 중인 방', js("[$('mtSay').textContent, $('mtGo').textContent, $('mtGo').disabled]"))      # 링크로 오면 함께 대기실에 있게 되니, 나머지가 먼저 뜰 때까지 준비를 누르지 않는다
    RIDE = "$('meet').classList.contains('ride') && !PICKUI.busy && MEET.S.step === 1"
    if ok and not LATE: js('MEET.S.step') or tap('#mtGo'); ok = until(RIDE, 120, '기종 화면'); g.wait_for_timeout(1500)
    if ok: js("$('mtGo').disabled || MEET.S.T.isReady({ r: MEET.S.T.ready }, MEET.S.T.options()) || $('mtGo').click(); 0"); note('준비', js("[$('mtSay').textContent, $('mtGo').textContent]")); ok = until("mode === 'fight' && !!fight?.net", 240, '시작')
    if ok:
        note('시작', json.dumps(js(SEE), ensure_ascii=False)); DUO and js("""([seed, fall, waves, home, again, lone]) => {       // 동반 출격の進め方。札と機体を選び、時間がたてば預かった敵を落とし、最後の組でみな落ちる。lone だれかひとりが撃ち尽くす組、home それが自分か  again みなが撃ち尽くす組(0 なら無し。爆撃機がいれば、いない組まで待つ)
          const A = {}, done = new Set(), once = k => !done.has(k) && !!done.add(k), empty = o => { for (const G of o.guns) G.ammo = 0; o.ammo = 0; for (const a of slung(o)) a.n = 0; }; let at = 0, turn = 0; MEET.keys = () => fight.t < DUEL.READY || !fight.me.alive ? { x: 0, y: 0 } : DUEL.brain(fight, A, { wit: .8, seed }, 1 / 60);
          window.__eye = {}; const look = w => {      // 出撃ごとに、この画面で見えた物。m 撃たれたミサイル(撃った人の席:番号 → e敵の番号 か p、R はレーダー)  c 敵がまいたチャフやフレアの回数  t ほかの人から引き取った敵のその後
            const N = w.net, X = __eye[N.M.n] ||= { m: {}, c: {}, t: {}, o: {} }; for (const q of w.tape.missiles) X.m[`${q.from ?? N.mine}:${q.nid ?? q.id}`] = (q.by.bot === undefined ? 'p' : 'e' + q.by.bot) + (q.K.radar ? 'R' : ''); X.c = {}; for (const e of w.events) if (e.k === 'flare' && e.who?.bot !== undefined) X.c[e.who.bot] = (X.c[e.who.bot] || 0) + 1;
            for (const o of N.bots) { const k = o.bot, mine = !o.net && o.alive, had = X.o[k]; if (o.ward) continue; if (mine && had !== undefined && had !== N.mine && !X.t[k]) X.t[k] = { from: had, t: w.t, pos: o.pos, km: 0, near: 1e9, n: 0, on: 0, shot: o.fired }; X.o[k] = o.own; const T = X.t[k]; if (!T || !mine) continue; T.km += len(sub(o.pos, T.pos)) / 1000; T.pos = o.pos; T.near = Math.min(T.near, len(sub(o.pos, w.me.pos)) / 1000); T.n++; T.on += o.tgt === w.me; T.end = w.t; T.gun = o.fired - T.shot; } };
          setInterval(() => { const w = fight, t = performance.now(); if (mode === 'fight' && w?.net?.duo && !w.over) look(w); if (RU.pick) { at ||= t + 900 + Math.random() * 4200; if (t > at) { at = 0; RU.sure ? RU.sure() : takeCard(RU.pick[seed % RU.pick.length]); } return; } at = 0; if (mode !== 'fight' || !w?.net?.duo || w.over || w.cleared || w.back) return;
            const M = w.net.M, nth = M.g - M.e * 4 + 1, own = o => !o.net && o.alive, flat_ = !w.net.bots.some(o => o.ward); if (again && !turn && nth >= again && flat_ && nth !== lone) turn = nth; const mine = nth === turn && !w.again, held = nth === lone && !w.again && w.t <= fall, dry = mine || held && home; w.me.soft = mine || held ? .05 : .3; if (mine || held) { for (const o of w.net.bots) if (own(o)) o.soft = .02; for (const a of slung(w.me)) a.n = 0; if (!w.me.home) w.me.guard = () => .05; } if (held) { if (!home) { for (const G of w.me.guns) G.ammo = Math.max(G.ammo, 90); w.me.ammo = Math.max(w.me.ammo, 90); } }
            if (nth >= waves) { if (w.t > 12 && w.me.alive) { w.me.hp = 0; w.me.why = 'fire'; } return; }
            if (mine) { const B = w.net.bots; if (B.length > 1 && w.t > 8 && own(B[0])) { B[0].hp = 0; B[0].why = 'fire'; B[0].hitBy = { by: w.me, how: 'gun', t: w.t }; } const o = B[Math.min(1, B.length - 1)]; if (w.t > 10 && own(o) && once('hurt' + w.net.key)) o.hp = Math.min(o.hp, 41); }
            if (dry && w.me.alive && !w.me.home && w.t > (mine ? 14 : 6)) empty(w.me);
            if (!mine && fall && w.t > fall) for (const o of w.net.bots) if (own(o)) { o.hp = 0; o.why = 'fire'; o.hitBy = { by: w.me, how: 'gun', t: w.t }; } }, 150); }""", [sum(map(ord, WHO)), float(O.get('fall', 45)), WAVES, HOME[0] == WHO, int(O.get('again', 0)), int(HOME[1])])
        js("""([seed, fall, duo]) => { const A = {}; if (!duo) MEET.keys = () => fight.t < DUEL.READY ? { x: 0, y: 0 } : DUEL.brain(fight, A, { wit: .8, seed }, 1 / 60); window.__q = {}; window.__own = []; window.__ups = []; let t0 = performance.now();
          setInterval(() => { const T = MEET.S.T, t = performance.now(), own = t - t0; t0 = t; if (own >= 400) return __own.push(Math.round(own)); if (mode !== 'fight' || T?.M?.st !== 'go') return; for (const q of T.roster()) if (!q.me) (__q[q.a[1]] ||= []).push(Math.round(T.D.quiet(q.id))); if (duo) return; if (fall && fight.t > fall && !fight.over && T.roster()[0].me) { const s = 1 - fight.net.S[fight.net.mine].team; for (const B of T.crew) if (T.M.S[B.k][3] === s) { B.w.me.hp = 0; B.w.me.why = 'fire'; } } if (fall && fight.t > fall && !fight.over && fight.net.S[fight.net.mine].team !== (T.M.S.find(q => q[1] === T.roster()[0].a[1]) || [])[3] && fight.me.alive) { fight.me.hp = 0; fight.me.why = 'fire'; } }, 100);
          setInterval(() => { const L = MEET.S.net?.D.line.info?.(); if (L) __ups.push([L.via, L.mates.filter(q => q.quick).length, L.relay.map(q => +q.up).join('')]); }, 1000); }""", [sum(map(ord, WHO)), float(O.get('fall', 0)), DUO]); last = 0; end = time.time() + LIMIT; seen = 0; W = {}; F = {}; Z = {}; was = None; out = O.get('leave', '').split(':')
        while time.time() < end:
            s = js(SEE); M = s['M'] or {}
            if M and (M['n'], M['st']) not in W: W[(M['n'], M['st'])] = 1; note(json.dumps(s, ensure_ascii=False))
            q = s.get('duo'); nth = (q['g'] - q['first'] + 1 if q else M.get('n', 0)) if M else 0
            if s['mode'] == 'fight' and s['t'] > 3 and not seen: seen = 1; 'pic' in O and shot('fight'); line('싸우는 중의 길')
            if q and s['mode'] == 'fight' and s['t'] > 2 and M and q['key'].endswith(f"/{M['n']}") and M['n'] not in F: F[M['n']] = [q['g'], q['year'], M['S'], [b.split(':')[0] for b in q['bots'].split()], q['us'], q['again'], q['left']]; note('편대', nth, '다시 뜸' if q['again'] else '', json.dumps(F[M['n']], ensure_ascii=False), '새로 온 사람', q['newly'], '탄', q['arms'], '나', q['me'], '적의 체력', q['hurt'], *(['싸우는 중에 들어옴, 그전에 지난 초', q['late']] if q['late'] else []))
            if q and s['mode'] == 'fight' and M and M['n'] in F and q['key'].endswith(f"/{M['n']}") and q['us'] > F[M['n']][4]: F[M['n']][2], F[M['n']][4] = M['S'], q['us']; note('싸우는 중에 온 사람', q['newly'], round(s['t'], 1), '적', q['bots'], '체력', q['hurt'])      # 도중에 한 사람이 들어오면 그 출격의 얼굴이 바뀐다
            if q and s['mode'] == 'fight' and (k := (M['n'], q['home'], q['end'])) != was: was = k; (q['home'] or q['end']) and note('돌아간 사람', q['home'], q['end'], round(s['t'], 1), '적', q['bots'], '내 탄', q['arms'])
            if q and q['end'] and q['key'].endswith(f"/{M['n']}"): Z[M['n']] = [q['end'], sorted(q['home'])]
            if out[0] == WHO and nth >= int(out[1]) and s['mode'] == 'fight' and s['t'] > 6: note('RESULT', json.dumps({'ok': True, 'who': WHO, 'left': nth, 'waves': F, 'ends': Z, 'eye': js("Object.fromEntries(Object.entries(window.__eye || {}).map(([n, X]) => [n, { m: X.m, c: X.c, t: Object.fromEntries(Object.entries(X.t).map(([k, T]) => [k, [T.from, ...[T.t, (T.end || T.t) - T.t, T.km, T.near].map(v => +v.toFixed(1)), T.on, T.n, T.gun || 0]])) }]))"), 'errors': errs[:5]}, ensure_ascii=False)); b.close(); sys.exit(0)
            if s['mode'] == 'end': break
            if s['mode'] == 'menu' and s['page'] == 'meet' and s['seat'] == -1 and not LATE: note('경기에서 빠짐', json.dumps(s, ensure_ascii=False)); ok = False; break
            if time.time() - last > 25: last = time.time(); note(json.dumps({k: s[k] for k in ('t', 'hp', 'hits', 'rtt')}, ensure_ascii=False))
            g.wait_for_timeout(1000)
        else: ok = False; note('시간 안에 안 끝남')
        g.wait_for_timeout(2500); shot('end'); s = js(SEE); stat = lambda v: (lambda q: {'mid': q[len(q) // 2], 'p95': q[int(len(q) * .95)], 'max': q[-1], 'over1s': sum(x > 1000 for x in q), 'n': len(q)})(sorted(v)) if v else {}; U = js('__ups')
        note('RESULT', json.dumps({'ok': ok and s['mode'] == 'end', 'who': WHO, 'verdict': js("fight?.net?.duo ? $('verdict').dataset.sum : $('verdict').textContent"), 'waves': F, 'ends': Z, 'eye': js("Object.fromEntries(Object.entries(window.__eye || {}).map(([n, X]) => [n, { m: X.m, c: X.c, t: Object.fromEntries(Object.entries(X.t).map(([k, T]) => [k, [T.from, ...[T.t, (T.end || T.t) - T.t, T.km, T.near].map(v => +v.toFixed(1)), T.on, T.n, T.gun || 0]])) }]))") if DUO else None, 'tally': js("$('tally').innerText.replace(/\\n+/g, ' ')") if DUO else None, 'why': js("$('why').textContent"), 'match': {k: s['M'][k] for k in ('n', 'w', 'K', 'S')} if s['M'] else None, 'quiet_ms': {k: stat(v) for k, v in js('__q').items()}, 'own_stall_ms': js('({ n: __own.length, max: Math.max(0, ...__own), sum: __own.reduce((a, b) => a + b, 0) })'), 'direct': {str(k): sum(1 for u in U if u[1] == k) for k in {u[1] for u in U}}, 'servers': {k: sum(1 for u in U if u[2] == k) for k in {u[2] for u in U}}, 'errors': errs[:5]}, ensure_ascii=False))
    line('끝의 길'); b.close(); sys.exit(0 if ok else 1)
