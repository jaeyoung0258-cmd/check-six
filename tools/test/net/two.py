#!/usr/bin/env python3
"""멀티플레이를 한 사람 몫만 맡아서 끝까지 한다. 컴퓨터 두 대에서 host 와 guest 를 하나씩 돌린다(.github/workflows/net.yml)

  python3 two.py host  versus <주소> <방 번호>      방을 만들고 기다린다
  python3 two.py guest versus <주소> <방 번호>      링크를 받은 사람. <주소>#<방 번호> 를 바로 연다
  뒤에 붙이는 것
    ice=relay    브라우저가 중계 서버(TURN)로만 잇게 한다. 휴대폰 데이터끼리라 직접 못 잇는 때와 같다
    lines=0      공개 중계(relay.js)를 쓰지 않는다
    limit=900    끝날 때까지 기다리는 초
    stay=90      싸우지 않고 대기실에 90초 있으면서 이어진 상태만 본다
    via=rooms    링크 대신 목록에서 만난다. 방장은 목록 화면에서 출격 대기를 걸고, 손님은 목록에서 그 사람을 찾아 누른다. mode=1 이면 수동 조종, era=2 면 2010~20년대(0 1950년대, 1 1970년대)
    fall=25      판마다 25초에 방장 기체를 떨어뜨린다. 직접 조종에서는 자리를 비우면 수평으로 날기만 해서, 그냥 두면 승부가 나지 않는다
    to=3         함께 출격에서 시대가 3번(2015)으로 바뀌어 싸움이 이어질 때까지만 본다. 거기까지 가도록 맞아도 떨어지지 않게 한다
    peer=127.0.0.1:9010 mqtt=ws://127.0.0.1:9011   내 컴퓨터 안의 서버로 시험할 때
주소 자리에 local 이라고 쓰면, 이 저장소를 그 컴퓨터에서 바로 연다. 아직 올리지 않은 판을 볼 때 쓴다
RESULT 의 quiet_ms 는 상대 소식이 끊겨 있던 시간, own_stall_ms 는 이 컴퓨터가 느려서 멈춘 시간이다. 싸우는 동안 0.1초마다 잰다
그림을 찍는 동안(시작과 중간에 2.5초씩)은 상대 컴퓨터가 느려져서 quiet_ms 의 p95 와 max 가 1~3초로 나온다. 연결이 끊긴 것이 아니다. 연결만 보려면 crew.py 로 잰다
조종은 게임의 자동 조종(쉬는 중에 대신 나는 것)에 맡긴다. 화면은 필요할 때만 그려서 느린 컴퓨터에서도 제 속도로 난다"""
import json, os, sys, time
from playwright.sync_api import sync_playwright
WHO, KIND, URL, CODE = sys.argv[1:5]
if URL == 'local':
    import functools, http.server, threading
    class Quiet(http.server.SimpleHTTPRequestHandler): log_message = lambda *a: None
    web = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')))); threading.Thread(target=web.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{web.server_address[1]}/'
O = dict(a.split('=', 1) for a in sys.argv[5:] if '=' in a); LIMIT = float(O.get('limit', 900)); OUT = os.environ.get('OUT', '.'); os.makedirs(OUT, exist_ok=True); T0 = time.time()
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] + (['--disable-features=WebRtcHideLocalIpsWithMdns'] if 'peer' in O else [])
note = lambda *a: print(f'[{WHO} {time.time() - T0:6.1f}]', *a, flush=True)
P = {}
if O.get('ice') == 'relay': P['config'] = {'iceServers': [{'urls': 'stun:stun.l.google.com:19302'}, {'urls': ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], 'username': 'peerjs', 'credential': 'peerjsp'}], 'iceTransportPolicy': 'relay'}
if O.get('lines') == '0': P['relay'] = False
if 'peer' in O: h, p_ = O['peer'].split(':'); P.update(host=h, port=int(p_), path='/', secure=False)
if 'mqtt' in O: P['lines'] = [[O['mqtt'], 100]]
ROOMS = O.get('via') == 'rooms'; P['hall'] = CODE      # 시험하는 방이 진짜 목록에 섞이지 않도록 따로 둔다
# PeerJS 가 무슨 일을 겪었는지 적어 둔다. 직접 잇는 길이 왜 안 됐는지 볼 때 쓴다
LOG = "(() => { window.__ev = []; let P; const t = () => Math.round(performance.now() / 100) / 10; Object.defineProperty(window, 'Peer', { configurable: true, set(v) { P = class extends v { constructor(id, o) { super(id, o); const n = id.split('-').pop().slice(0, 6); __ev.push([t(), 'new', n]); for (const k of ['open', 'disconnected', 'close', 'connection']) this.on(k, () => __ev.push([t(), k, n])); this.on('error', e => __ev.push([t(), 'error ' + e.type, n, String(e.message).slice(0, 80)])); } }; }, get() { return P; } }); })();"
SEE = """(() => { const w = fight, T = MEET.S.T, q = T?.roster().find(q => !q.me); return { mode, page, st: P2P.state, via: P2P.via, seats: T?.roster().length || 0, rtt: q ? Math.round(T.D.rtt(q.id)) : 0, quiet: q ? Math.round(T.D.quiet(q.id)) : -1, M: T?.M ? { st: T.M.st, n: T.M.n, w: T.M.w, L: T.M.L } : null, t: w ? +w.t.toFixed(1) : 0, me: w?.me ? [w.me.type, Math.round(w.me.hp), w.me.alive ? 1 : 0, w.me.why || ''] : 0, foe: w?.net && !w.net.duo ? [Math.round(w.foe.hp), w.foe.alive ? 1 : 0, w.foe.why || ''] : undefined, over: w?.over ? 1 : 0, lim: w?.net && !w.net.duo ? Math.round(w.limit) : undefined, wave: w?.run ? `${w.run.era}/${w.run.wave}` : undefined, them: w?.run ? w.them.filter(o => o.alive).length : undefined, mate: w?.net?.mate ? [w.net.mate.alive, Math.round(w.net.mate.hp)] : undefined }; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), headless=True, args=ARGS)
    c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul', user_agent='Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36')
    g = c.new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e)[:300])); g.on('console', lambda m: errs.append('console ' + m.text[:200]) if m.type == 'error' else None)
    g.add_init_script(f'window.__p2p = {json.dumps(P)};' + LOG + ";try { localStorage.getItem('dogfight-first') ?? localStorage.setItem('dogfight-first', '{\"name\":1,\"fly\":\"skip\"}'); } catch {}")
    # 자리를 잰 뒤 누르기까지 움직이면 빈 곳을 누른다(표지의 기둥은 밀려 들어온다). 두 번 이어서 같은 자리이고, 그 자리를 누르면 정말 그 단추인지 본 다음에 누른다
    STILL = "s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, k = [s, x, y].join(), same = window.__at === k; window.__at = k; return same && e.contains(document.elementFromPoint(x, y)) && [x, y]; }"
    def tap(sel):
        try: g.touchscreen.tap(*g.wait_for_function(STILL, arg=sel, timeout=20000).json_value())
        except Exception: note('누를 수 없음', sel, g.evaluate("s => { const r = document.querySelector(s)?.getBoundingClientRect(), e = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [r && [r.left, r.top, r.width, r.height].map(Math.round), e && (e.id || e.className)]; }", sel))
    def shot(name): g.evaluate('window.__see = 1; dirty = true; 0'); g.wait_for_timeout(2500); g.screenshot(path=f'{OUT}/{KIND}_{WHO}_{name}.jpg', type='jpeg', quality=80); g.evaluate('window.__see = 0')
    def until(js, sec, what):
        try: g.wait_for_function(js, timeout=sec * 1000); return True
        except Exception: note('못 기다림:', what, g.evaluate(SEE), g.evaluate("$('mtSay')?.textContent"), errs[:4]); shot('stuck'); return False
    go = URL if WHO == 'host' or ROOMS else f'{URL}#{CODE}'; g.goto(go, wait_until='domcontentloaded', timeout=120000); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); note('열림', go)
    g.evaluate("(() => { const r = renderer.render.bind(renderer); window.__see = 1; renderer.render = (...a) => window.__see ? r(...a) : undefined; })()"); ok = True
    if ROOMS:
        g.evaluate('window.__see = 0'); g.wait_for_timeout(600); g.evaluate("n => { Object.assign(MEET.own, { name: n, no: -1, pick: 1 }); 0; }", CODE if WHO == 'host' else 'guest'); t = time.time(); tap('#cvMulti'); ok = until("LOBBY.state === 'on'", 40, '방 목록'); note('방 목록이 열리는 데', round(time.time() - t, 1), '초', g.evaluate("$('rmHead').textContent"))
        if WHO == 'host': shot('rooms'); [tap('#%s button[data-v="%s"]' % (k, O[v])) for k, v in (('rmEra', 'era'), ('rmHand', 'mode')) if v in O]; tap('#rmModes button[data-v="%s"]' % (-1 if KIND == 'duo' else 0)); ok = ok and until("page === 'meet' && P2P.state && P2P.state !== 'find' && LOBBY.state === 'on'", 40, '대기실'); note('만든 방', g.evaluate("[P2P.code, $('mtSay').textContent]"))
        else: t = time.time(); ok = ok and until("[...$('rmList').querySelectorAll('button:enabled b')].some(e => e.textContent === '%s')" % CODE, 420, '목록에 방'); note('방이 보이기까지', round(time.time() - t, 1), '초', g.evaluate("$('rmList').firstChild?.innerText")); shot('rooms'); g.evaluate("n => { [...$('rmList').querySelectorAll('button')].find(e => e.querySelector('b').textContent === n)?.click(); }", CODE); ok = ok and until("page === 'meet'", 20, '목록에서 대기실로')
    elif WHO == 'host':
        g.wait_for_timeout(600); shot('cover'); g.evaluate(f"P2P.code = '{CODE}'; sessionStorage.setItem('dogfight-room', '{CODE}'); MEET.own.duo = {int(KIND != 'versus')}; MEET.open(); 0"); ok = until("page === 'meet' && P2P.state && P2P.state !== 'find'", 40, '대기실'); note('보낼 링크', g.evaluate('P2P.link()'), g.evaluate("$('mtAsk').textContent"))
    else: ok = until("page === 'meet'", 20, '링크로 바로 대기실'); note('링크로 들어온 화면', g.evaluate('page'))
    t = time.time(); ok = ok and until("(MEET.S.T?.roster().length || 0) > 1", 420, '상대'); note('상대를 만남', round(time.time() - t, 1), '초', g.evaluate(SEE)); g.wait_for_timeout(9000); note('9초 뒤', g.evaluate('({ via: P2P.via, say: $("mtSay").textContent })')); shot('lobby')
    if ok and 'stay' in O:
        on = []
        for _ in range(int(O['stay']) // 10): g.wait_for_timeout(10000); on.append(g.evaluate('P2P.state') == 'on'); note(json.dumps(g.evaluate('MEET.S.net?.D.line.info?.()')))
        note('RESULT', json.dumps({'ok': all(on[:-1] or on), 'who': WHO, 'via': g.evaluate('P2P.via'), 'errors': errs[:5]})); note('직접 길의 기록', g.evaluate('__ev')); b.close(); sys.exit(0)
    if ok and not g.evaluate("$('meet').classList.contains('ride')"):      # 시대와 맵. 맞대결이면 방장과 손님이 서로 다른 것을 골라서, 제비뽑기까지 거친다. 목록에서 만나면 연 사람이 정한 시대와 맵으로 바로 기종 고르기에 온다
        if KIND == 'versus':
            for sel in (['#mtEra button[data-v="2"]', '#mtMap button[data-v="1"]'] if WHO == 'host' else ['#mtEra button[data-v="3"]', '#mtMap button[data-v="2"]']): tap(sel); g.wait_for_timeout(700)
        g.wait_for_timeout(2500); shot('where'); note('고른 것', g.evaluate("[...document.querySelectorAll('#mtMode [aria-pressed=true], #mtEra [aria-pressed=true], #mtMap [aria-pressed=true]')].map(e => e.textContent).join(' ')")); tap('#mtGo'); ok = until("$('meet').classList.contains('ride') && !PICKUI.busy", 180, '기종 화면')
    if ok: g.wait_for_timeout(3000); note('정해진 것', g.evaluate("$('mtSet').textContent"), g.evaluate("[...$('mtWho').children].map(e => e.textContent)")); shot('ride'); tap('#mtGo'); ok = until("mode === 'fight' && !!fight?.net", 180, '시작')
    if ok:
        note('시작', g.evaluate(SEE)); what = g.evaluate("[fight.all.length, +!!fight.net.hand, fight.net.M.e]"); note('기체 수, 수동 조종, 시대', what); ok = KIND == 'duo' or what[0] == 2 and what[1] == int(O.get('mode', 0)); g.wait_for_timeout(2500); shot('start'); V, last, end, hung, there = [], 0, time.time() + LIMIT, 0, 0; g.evaluate("window.__fly = setInterval(() => { if (mode === 'fight') MEET.S.away = true; if (typeof RU === 'object' && RU.pick && !$('cards').hidden) document.querySelector('#cdList button')?.click(); if (!$('hang').hidden && (window.__ride = (window.__ride || 0) + 1) > 9) { $('hgGo').click(); window.__ride = 0; } if (window.__to && mode === 'fight' && fight.me.alive) fight.me.hp = Math.max(fight.me.hp, 100); if (window.__fall && mode === 'fight' && fight.net && !fight.over && fight.t > window.__fall && fight.me.alive) { fight.me.hp = 0; fight.me.why = 'fire'; fight.me.hitBy = { by: fight.foe, how: 'gun', t: fight.t }; } }, 700); window.__to = %d; window.__fall = %d; window.__q = []; let t0 = performance.now(); setInterval(() => { const T = MEET.S.T, o = T?.roster().find(q => !q.me), t = performance.now(), own = t - t0; t0 = t; if (own >= 400) (window.__own ||= []).push(Math.round(own)); if (o && own < 400 && mode === 'fight' && T.M?.st === 'go') __q.push([Math.round(T.D.quiet(o.id)), P2P.via]); }, 100); 0" % (int(O.get('to', 0)), int(O.get('fall', 0)) if WHO == 'host' else 0))
        while time.time() < end:
            s = g.evaluate(SEE); V.append(s)
            if s['mode'] == 'end': break
            if g.evaluate("!$('hang').hidden") and not hung: hung = 1; note('시대가 바뀌어 기체를 다시 고름', g.evaluate("[$('hgTitle').textContent, $('hgSet').textContent, $('hgWho').textContent, $('hgGo').textContent]")); g.wait_for_timeout(1500); shot('change')
            if 'to' in O and s['mode'] == 'fight' and int(s['wave'].split('/')[0]) >= int(O['to']) and s['them'] and s['t'] > 4 and g.evaluate("$('hang').hidden && !RU.busy"): note('바뀐 시대에서 싸우는 중', json.dumps(s, ensure_ascii=False)); there = 1; g.wait_for_timeout(15000); break
            if s['mode'] == 'menu': note('대기실로 돌아와 버림', s, errs[:4]); ok = False; break
            if time.time() - last > 20: last = time.time(); note(json.dumps(s, ensure_ascii=False)); 
            if len(V) == 14: shot('mid')
            g.wait_for_timeout(1500)
        else: ok = False; note('시간 안에 안 끝남')
        g.wait_for_timeout(2500); shot('end'); Q = g.evaluate('__q'); q = sorted(v[0] for v in Q); r = sorted(s['rtt'] for s in V if s['rtt'] > 0)
        note('RESULT', json.dumps({'ok': ok and (V[-1]['mode'] == 'end' or bool(there)), 'who': WHO, 'kind': KIND, 'verdict': g.evaluate("$('verdict').textContent"), 'why': g.evaluate("$('why').textContent"), 'match': V[-1]['M'], 'via': {k: sum(v[1] == k for v in Q) for k in ('direct', 'relay', '')}, 'rtt': r[len(r) // 2] if r else 0, 'quiet_ms': {'mid': q[len(q) // 2], 'p95': q[int(len(q) * .95)], 'max': q[-1], 'over1s': sum(v > 1000 for v in q), 'n': len(q)} if q else {}, 'own_stall_ms': g.evaluate("(L => ({ n: L.length, max: Math.max(0, ...L), sum: L.reduce((a, b) => a + b, 0) }))(window.__own || [])"), 'sec': round(time.time() - t), 'errors': errs[:5]}, ensure_ascii=False))
        if WHO == 'guest': g.wait_for_timeout(4000)
    note('도로 확인', g.evaluate('MEET.S.net?.D.line.info?.()')); note('직접 길의 기록', g.evaluate('__ev')); b.close(); sys.exit(0 if ok else 1)
