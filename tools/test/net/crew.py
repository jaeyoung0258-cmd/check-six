#!/usr/bin/env python3
"""편대전을 한 사람 몫만 맡아서 끝까지 한다. 사람 수만큼 컴퓨터를 따로 돌린다(.github/workflows/net.yml)

  python3 crew.py host <주소> <방 번호> crew=4      편대전을 걸어 두고 기다린다
  python3 crew.py g1   <주소> <방 번호> crew=4      목록에서 그 편대전을 찾아 합류한다. g2, g3 … 도 같다
  뒤에 붙이는 것
    size=2       한 편의 인원. 모자라는 자리는 컴퓨터가 맡는다
    era=1        시대 단추의 번호(0 1950년대  1 1970년대  2 2010~20년대)
    via=link     목록 대신 링크로 만난다
    fall=40      판마다 40초가 지나면 host 의 상대 편을 모두 떨어뜨린다. 안 붙이면 저절로 끝날 때까지 싸운다
    leave=g3:2   g3 은 2번째 판이 시작되면 창을 닫는다    late=g4  g4 는 싸움이 시작된 뒤에 합류한다(crew 에 넣지 않는다)
    limit=900    끝날 때까지 기다리는 초
    peer=127.0.0.1:9010 mqtt=ws://127.0.0.1:9011   내 컴퓨터 안의 서버로 시험할 때
주소 자리에 local 이라고 쓰면, 이 저장소를 그 컴퓨터에서 바로 연다
조종은 컴퓨터 조종사와 같은 판단(DUEL.brain)에 맡긴다. 그래서 맞고 맞히는 것이 모두 진짜로 오간다
RESULT 의 quiet_ms 는 사람마다 소식이 끊겨 있던 시간, own_stall_ms 는 이 컴퓨터가 느려서 멈춘 시간이다"""
import json, os, sys, time
from playwright.sync_api import sync_playwright
WHO, URL, CODE = sys.argv[1:4]
if URL == 'local':
    import functools, http.server, threading
    class Quiet(http.server.SimpleHTTPRequestHandler): log_message = lambda *a: None
    web = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')))); threading.Thread(target=web.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{web.server_address[1]}/'
O = dict(a.split('=', 1) for a in sys.argv[4:] if '=' in a); N = int(O.get('crew', 4)); SIZE = int(O.get('size', 2)); LIMIT = float(O.get('limit', 900)); LATE = O.get('late') == WHO; OUT = os.environ.get('OUT', '.'); os.makedirs(OUT, exist_ok=True); T0 = time.time(); NAME = CODE if WHO == 'host' else WHO
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] + (['--disable-features=WebRtcHideLocalIpsWithMdns'] if 'peer' in O else [])
note = lambda *a: print(f'[{WHO} {time.time() - T0:6.1f}]', *a, flush=True); P = {'hall': CODE}      # 시험하는 방이 진짜 목록에 섞이지 않도록 따로 둔다
if 'peer' in O: h, p_ = O['peer'].split(':'); P.update(host=h, port=int(p_), path='/', secure=False)
if 'mqtt' in O: P['lines'] = [[O['mqtt'], 100]]
VET = "for (const [k, v] of Object.entries({ 'dogfight-run': { best: 18430, no: 11, era: 3, kills: 47, runs: 9, juke: 1, dive: 1, learn: Object.fromEntries(['aim', 'fire', 'chase', 'thr', 'boom', 'look', 'shake', 'swap', 'order', 'msl', 'turn', 'burst', 'dry'].map(k => [k, 1])), moves: 9 } })) localStorage.getItem(k) ?? localStorage.setItem(k, JSON.stringify(v));"
SEE = """(() => { const w = fight, T = MEET.S.T, M = T?.M; return { mode, page, st: P2P.state, seats: T?.roster().map(q => q.a[1]) || [], rtt: T ? T.roster().filter(q => !q.me).map(q => Math.round(T.D.rtt(q.id))) : [], M: M ? { st: M.st, n: M.n, w: M.w, K: M.K, L: M.L, S: M.S.map(q => TABLE.isBot(q[0]) ? '컴퓨터' : q[1]), side: M.S.map(q => q[3]) } : null, seat: T?.seat(), t: w ? +w.t.toFixed(1) : 0, hp: w?.net?.by ? w.net.by.map(o => o.alive ? Math.round(o.hp) : 0) : undefined, hits: w?.me ? [w.me.hits, w.me.fired] : undefined }; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), headless=True, args=ARGS)
    c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul', user_agent='Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36')
    g = c.new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e)[:300])); g.on('console', lambda m: errs.append('console ' + m.text[:200]) if m.type == 'error' else None); g.add_init_script(f'window.__p2p = {json.dumps(P)};' + VET); js = g.evaluate
    def tap(sel): js("s => { document.querySelector(s).click(); }", sel)      # 느린 컴퓨터에서는 손가락 누름이 길게 누르기로 바뀌어 사라질 때가 있다. 누르는 자리는 lobby.py 와 teamroom.py 가 본다
    def shot(name): js('window.__see = 1; dirty = true; 0'); g.wait_for_timeout(2500); g.screenshot(path=f'{OUT}/crew_{WHO}_{name}.jpg', type='jpeg', quality=80); js('window.__see = 0')
    def until(x, sec, what):
        try: g.wait_for_function(x, timeout=sec * 1000); return True
        except Exception: note('못 기다림:', what, json.dumps(js(SEE), ensure_ascii=False), js("[LOBBY.state, $('rooms').hidden, $('rmHead').textContent, $('mtSay')?.textContent, document.body.className, document.hasFocus()]"), errs[:4]); shot('stuck'); return False
    line = lambda tag: note(tag, json.dumps(js('MEET.S.net?.D.line.info?.()')))
    link = O.get('via') == 'link'; go = f'{URL}#{CODE}' if link and WHO != 'host' else URL; g.goto(go, wait_until='domcontentloaded', timeout=120000); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); note('열림', go)
    js("(() => { const r = renderer.render.bind(renderer); window.__see = 0; renderer.render = (...a) => window.__see ? r(...a) : undefined; })()"); js("n => { Object.assign(MEET.own, { name: n, no: -1, pick: 1 }); MEET.S.net?.setWho({ name: n }); 0; }", NAME); ok = True; t = time.time()
    if link and WHO == 'host': js(f"Object.assign(MEET.own, {{ size: [{SIZE}, {SIZE}], era: TABLE.AGES[{O.get('era', 1)}].in[0] }}); MEET.room(0, 0, '{CODE}'); P2P.invited = false; 0"); ok = until("page === 'meet' && P2P.state && P2P.state !== 'find'", 40, '대기실')
    elif link: ok = until("page === 'meet'", 20, '링크로 바로 대기실')
    else:
        tap('#cvMulti'); ok = until("!$('rooms').hidden && LOBBY.state === 'on'", 40, '목록'); note('목록이 열리는 데', round(time.time() - t, 1), '초'); g.wait_for_timeout(1600)
        if WHO == 'host': tap(f"#rmEra button[data-v=\"{O.get('era', 1)}\"]"); js(f"MEET.own.size[1] = {SIZE}; 0"); tap('#rmTab button[data-v="1"]'); ok = ok and (js(f"ROOMS.shut(); ROOMS.open(); 0"), g.wait_for_timeout(1700), tap('#rmModes button[data-v="1"]'), until("page === 'meet' && LOBBY.state === 'on' && !!MEET.S.net?.order", 40, '대기실'))[-1]; note('걸어 둔 것', js("[P2P.code, MEET.S.net?.options(), $('mtSay').textContent]"))
        else:
            row = "[...$('rmList').querySelectorAll('button:enabled')].find(e => e.querySelector('b').textContent === '%s'%s)" % (CODE, " && e.textContent.includes($t('meet_107'))" if LATE else ''); ok = ok and until('!!' + row, 420, '목록에 편대전'); note('편대전이 보이기까지', round(time.time() - t, 1), '초', js(row + "?.innerText.replace(/\\n+/g, ' | ')")); g.wait_for_timeout({'g1': 0, 'g2': 1200, 'g3': 2400}.get(WHO, 3600)); js(row + '?.click()'); ok = ok and until("page === 'meet'", 20, '목록에서 대기실로')
    t = time.time(); ok = ok and until(f"(MEET.S.T?.roster().length || 0) >= {2 if LATE else N}", 420, '모두 모임'); note('모두 모이기까지', round(time.time() - t, 1), '초', json.dumps(js(SEE), ensure_ascii=False)); g.wait_for_timeout(8000); line('8초 뒤의 길'); shot('lobby')
    RIDE = "$('meet').classList.contains('ride') && !PICKUI.busy && MEET.S.step === 1"
    if ok and not LATE: js('MEET.S.step') or tap('#mtGo'); ok = until(RIDE, 120, '기종 화면'); g.wait_for_timeout(1500)
    if ok: js("$('mtGo').disabled || MEET.S.T.ready || $('mtGo').click(); 0"); note('준비', js("[$('mtSay').textContent, $('mtGo').textContent]")); ok = until("mode === 'fight' && !!fight?.net", 240, '시작')
    if ok:
        note('시작', json.dumps(js(SEE), ensure_ascii=False)); js("""([seed, fall]) => { const A = {}; MEET.keys = () => fight.t < DUEL.READY ? { x: 0, y: 0 } : DUEL.brain(fight, A, { wit: .8, seed }, 1 / 60); window.__q = {}; window.__own = []; window.__ups = []; let t0 = performance.now();
          setInterval(() => { const T = MEET.S.T, t = performance.now(), own = t - t0; t0 = t; if (own >= 400) return __own.push(Math.round(own)); if (mode !== 'fight' || T?.M?.st !== 'go') return; for (const q of T.roster()) if (!q.me) (__q[q.a[1]] ||= []).push(Math.round(T.D.quiet(q.id))); if (fall && fight.t > fall && !fight.over && T.roster()[0].me) { const s = 1 - fight.net.S[fight.net.mine].team; for (const B of T.crew) if (T.M.S[B.k][3] === s) { B.w.me.hp = 0; B.w.me.why = 'fire'; } } if (fall && fight.t > fall && !fight.over && fight.net.S[fight.net.mine].team !== (T.M.S.find(q => q[1] === T.roster()[0].a[1]) || [])[3] && fight.me.alive) { fight.me.hp = 0; fight.me.why = 'fire'; } }, 100);
          setInterval(() => { const L = MEET.S.net?.D.line.info?.(); if (L) __ups.push([L.via, L.mates.filter(q => q.quick).length, L.relay.map(q => +q.up).join('')]); }, 1000); }""", [sum(map(ord, WHO)), float(O.get('fall', 0))]); last = 0; end = time.time() + LIMIT; seen = 0; W = {}; out = O.get('leave', '').split(':')
        while time.time() < end:
            s = js(SEE); M = s['M'] or {}
            if M and (M['n'], M['st']) not in W: W[(M['n'], M['st'])] = 1; note(json.dumps(s, ensure_ascii=False)); M['n'] == 1 and s['t'] > 1 and not seen and (shot('fight'), line('싸우는 중의 길')); seen = 1
            if out[0] == WHO and M and M['n'] >= int(out[1]) and s['mode'] == 'fight' and s['t'] > 6: note('RESULT', json.dumps({'ok': True, 'who': WHO, 'left': M['n'], 'errors': errs[:5]})); b.close(); sys.exit(0)
            if s['mode'] == 'end': break
            if s['mode'] == 'menu' and s['page'] == 'meet' and s['seat'] == -1 and not LATE: note('경기에서 빠짐', json.dumps(s, ensure_ascii=False)); ok = False; break
            if time.time() - last > 25: last = time.time(); note(json.dumps({k: s[k] for k in ('t', 'hp', 'hits', 'rtt')}, ensure_ascii=False))
            g.wait_for_timeout(1000)
        else: ok = False; note('시간 안에 안 끝남')
        g.wait_for_timeout(2500); shot('end'); s = js(SEE); stat = lambda v: (lambda q: {'mid': q[len(q) // 2], 'p95': q[int(len(q) * .95)], 'max': q[-1], 'over1s': sum(x > 1000 for x in q), 'n': len(q)})(sorted(v)) if v else {}; U = js('__ups')
        note('RESULT', json.dumps({'ok': ok and s['mode'] == 'end', 'who': WHO, 'verdict': js("$('verdict').textContent"), 'why': js("$('why').textContent"), 'match': {k: s['M'][k] for k in ('n', 'w', 'K', 'S')} if s['M'] else None, 'quiet_ms': {k: stat(v) for k, v in js('__q').items()}, 'own_stall_ms': js('({ n: __own.length, max: Math.max(0, ...__own), sum: __own.reduce((a, b) => a + b, 0) })'), 'direct': {str(k): sum(1 for u in U if u[1] == k) for k in {u[1] for u in U}}, 'servers': {k: sum(1 for u in U if u[2] == k) for k in {u[2] for u in U}}, 'errors': errs[:5]}, ensure_ascii=False))
    line('끝의 길'); b.close(); sys.exit(0 if ok else 1)
