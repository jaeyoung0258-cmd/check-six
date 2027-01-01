"""窓を2つ開いて本物の맞대결をしながら、ミサイルとフレアのやり取りを見る。仲介サーバーは手元に立てる(npm の peer、CS_LIB)
  python3 two_msl.py press mig23:f5e [era=2] [sec=150] [flare=0] [hold=90]     A が 따라가기 をつけたまま、敵が前に見えるたびに本物の指で 미사일 を押す。押して出た割合と、出なかった時の様子
  python3 two_msl.py flare f16c:mig29 [era=3] [n=4]                            B が A をロックオンして撃ち、A は '지금' が出たら 플레어 を押す。A に出た知らせの順と、ふたりの窓で結果が合うか
  機体は A:B。era は時代(0~4)で、両方がその時代の機体であること。flare=1 なら B はロックオンされるとフレアをまく。hold は押している長さ(ミリ秒)
  two_win.py は通信と進み方を見る物。パソコン1台の中の2つの窓なので、通信の遅れはほとんどない"""
from pad import *
pos, o = args(era=-1, sec=150, flare=0, hold=90, n=4); kind, pair = pos[0] if pos else 'press', pos[1] if len(pos) > 1 else ''
if kind not in ('press', 'flare'): sys.exit(__doc__)
pair = (pair or {'press': 'mig23:f5e', 'flare': 'f16c:mig29'}[kind]).split(':'); era = o['era'] if o['era'] >= 0 else 2 if kind == 'press' else 3; peer = free(); (web, url) = serve()
srv = subprocess.Popen(['node', '-e', f"const {{ PeerServer }} = require('{LIB}/peer'); PeerServer({{ port: {peer}, path: '/', host: '127.0.0.1' }});"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5); os.makedirs(OUT, exist_ok=True)
FAST = "(() => { const r = renderer.render.bind(renderer); renderer.render = (...a) => window.__see ? r(...a) : undefined; })()"
KEEP = "window.__alive = setInterval(() => { if (!fight || mode !== 'fight') return; fight.me.hp = 100; fight.me.fire = 0; for (const k in fight.me.fit) fight.me.fit[k] = 1; }, 60); 0"
errs = []
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROME, headless=True, args=ARGS); P = []
        for (w, h, t), id in zip([(874, 402, True), (900, 600, False)], pair):
            c = b.new_context(viewport={'width': w, 'height': h}, has_touch=t, is_mobile=t, locale='ko-KR', service_workers='block'); g = c.new_page(); listen(g, errs); P.append(g)
            g.add_init_script(f"window.__p2p = {{ host: '127.0.0.1', port: {peer}, path: '/', secure: false, config: {{ iceServers: [] }} }}; localStorage.setItem('dogfight-meet', JSON.stringify({{ era: {era}, arms: 1, ride: {{ {era}: '{id}' }} }}));")
        A, B = P; both = lambda js, t=120000: [g.wait_for_function(js, timeout=t) for g in P]; ready = "document.body.classList.contains('ready')"
        A.goto(url); A.wait_for_function(ready, timeout=240000); A.evaluate(FAST); A.evaluate("MEET.own.duo = 0; MEET.open(); 0"); A.wait_for_function("P2P.state === 'wait'", timeout=30000); B.goto(url + '#' + A.evaluate('P2P.code')); B.wait_for_function(ready, timeout=240000); B.evaluate(FAST); both("P2P.state === 'on'", 40000)
        A.wait_for_timeout(1500); A.evaluate("document.querySelector('#mtMode button[data-v=\"0\"]').click(); 0"); A.wait_for_timeout(600); A.evaluate(f"document.querySelector('#mtEra button[data-v=\"{era}\"]').click(); 0"); A.wait_for_timeout(1500)
        for k in range(2):      # 1回目は時代と空の決定、2回目は機体を選んだ後の準備
            [g.evaluate("$('mtGo').click(); 0") for g in P]; both("mode === 'fight' && !!fight?.net" if k else "$('meet').classList.contains('ride') && !PICKUI.busy")
            if not k: [g.evaluate("id => { document.querySelector(`#mtRide [data-id=\"${id}\"], [data-id=\"${id}\"]`)?.click(); }", id) for g, id in zip(P, pair)]
            A.wait_for_timeout(1500)
        print('기종', A.evaluate('[fight.me.type, fight.foe.type]'), '못 쏘는 시간이 끝나는 때', A.evaluate('fight.quiet'), flush=True); ok(A.evaluate('[fight.me.type, fight.foe.type]') == pair, '고른 기체로 시작함'); [g.evaluate(KEEP) for g in P]
        if kind == 'press':
            B.evaluate("setInterval(() => { if (!fight || mode !== 'fight' || !fight.hot) return; const p = Math.floor(fight.t / 7) % 4; stick.id = 1; stick.mute = false; stick.dx = [46, 30, -46, -24][p]; stick.dy = [-6, -14, -6, -10][p]; }, 50); 0")      # B は左右に曲がり続ける
            if o['flare']: B.evaluate("window.__due = 0; setInterval(() => { if (fight && fight.me.alive && ALERT.st === 'lock' && ++__due > 8) { __due = -14; askFlare(); } }, 50); 0")
            A.evaluate("window.__fox = 0; { const f = fox; fox = (w, o, t) => { if (o === w.me) __fox++; return f(w, o, t); }; } 0"); T = A.context.new_cdp_session(A); x, y = A.evaluate("(() => { const r = $('msl').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()"); ask = A.evaluate('ASK'); rows, t0, last = [], time.time(), 0
            SEE = "(() => { const w = fight; if (!w || mode !== 'fight') return null; const S = w.me.msl; return { 초: +w.t.toFixed(1), n: S.n, 락온: S.on, 각도: Math.round(S.off * 57.3), 거리: Math.round(S.r || 0), 까닭: S.why, 금지: w.quiet > w.t, 기동: w.me.move?.id, 실속: w.me.stall, 글: note && note.s, fox: __fox, go: w.hot && !w.over && S.n > 0 && S.off < .245 && S.r < 4000, chase: GRIP.S.chase, hot: w.hot }; })()"
            while time.time() - t0 < o['sec']:
                q = A.evaluate(SEE)
                if not q: A.wait_for_timeout(400); continue
                if q['hot'] and not q['chase']: A.evaluate('GRIP.S.chase = 2; GRIP.S.of = fight.foe; 0')
                if q['go'] and time.time() - last > 2.4:
                    last = time.time(); T.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y, 'id': 3}]}); A.wait_for_timeout(o['hold']); T.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); A.wait_for_timeout(int(ask * 1000) + 200); z = A.evaluate(SEE)
                    if z: rows.append((q, z, z['fox'] > q['fox'])); z['fox'] > q['fox'] and A.evaluate('fight.me.msl.n = 2; 0')
                A.wait_for_timeout(40)
            went = sum(r[2] for r in rows); print(f'누름 {len(rows)}, 나감 {went}' + (f' ({100 * went / len(rows):.0f}%)' if rows else '')); miss = [(q, z) for q, z, g in rows if not g]; miss and print('나가지 않은 때'); [print('  ', {k: q[k] for k in ('초', '락온', '각도', '거리', '까닭', '금지', '기동', '실속')}, '→', z['글']) for q, z in miss[:15]]; ok(rows, '적이 앞에 보인 때가 있음')
        else:
            [g.wait_for_function('fight.now > DUEL.READY + .3', timeout=60000) for g in P]; [g.evaluate('setInterval(() => { if (fight) { fight.hot = true; fight.quiet = 0; } }, 60); 0') for g in P]; END = "(m => m ? [m.why === 'flare' ? '플레어에 속음' : m.live ? '날아가는 중' : '끝남', m.dmg >= 3 ? '맞음' : '안 맞음'] : null)(fight.tape.missiles.at(-1))"
            for r in range(o['n']):
                A.evaluate("(() => { const f = [0, 0, -1], a = fight.me; Object.assign(a, { pos: [0, 3500, 0], f, nose: f, u: UP, cu: UP, V: 240, trace: [] }); a.flares = Math.max(a.flares, 20); window.__L = []; window.__ev = fight.events.length; clearInterval(window.__m); let last = ''; window.__m = setInterval(() => { const s = ALERT.st; if (s !== last) { __L.push(`${fight.t.toFixed(1)} ${s ? $('flare').innerText.replace(/\\s+/g, ' ') : '-'}`); last = s; } }, 15); })()")
                B.evaluate("(() => { const a = fight.me; Object.assign(a, { pos: [200, 3540, 1750], V: 265, trace: [] }); a.f = a.nose = norm(sub([0, 3500, -200], a.pos)); a.u = a.cu = flat(UP, a.f); Object.assign(a.msl, { n: 2, rest: 0, lock: 0 }); })()")
                try: A.wait_for_function("ALERT.st === 'lock'", timeout=9000); A.wait_for_timeout(700); B.evaluate('fight.me.msl.on && fox(fight, fight.me, fight.foe); 0'); A.wait_for_function("ALERT.st === 'now'", timeout=9000)
                except Exception: ok(False, f'{r + 1}번째: 락온이나 지금이 안 나옴', A.evaluate('__L')); continue
                if not r: A.evaluate('window.__see = 1; dirty = true; 0'); A.screenshot(path=OUT + 'two_flare.jpg', type='jpeg', quality=85); A.evaluate('window.__see = 0')
                A.evaluate("press('flare', true); setTimeout(() => press('flare', false), 90); 0"); A.wait_for_timeout(1500)
                try: both('!fight.tape.missiles.at(-1)?.live', 14000)      # フレアに騙された物は飛び続けることがある
                except Exception: pass
                A.wait_for_timeout(600); a, q = A.evaluate(END), B.evaluate(END); print(f'{r + 1}번째  A에 뜬 것 {A.evaluate("__L")}  플레어', A.evaluate("fight.events.slice(__ev).filter(e => e.k === 'flare').map(e => e.key ? '때맞춤' : '그냥')"), ' 글', A.evaluate('note && note.s')); ok(a and q and a[1] == q[1], '맞았는지가 두 창에서 같음', f'A {a}, B {q}')
        b.close()
finally: srv.kill(); web.kill()
sys.exit(result(errs))
