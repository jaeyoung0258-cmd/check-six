#!/usr/bin/env python3
"""ふたり用を、窓を2つ開いて確かめる。仲介サーバーは手元に立てる(npm の peer)

  python3 two_win.py duo|versus [時代 0-3] [進める組の数] [型=遮る回数]      例: python3 two_win.py duo 0 5 p51=2

片方は携帯、片方はパソコンの大きさ。敵はそれぞれの窓で自分の預かりを落としたことにして先へ進め、組ごとに「見た目の型と中身の型」が合っているかを見る。
最後にふたりとも落ちて「다시 출격」を押し、始めの機体で始まるかを見る。型=回数 を付けると、出直す時にその型のファイルをその回数だけ落とす
"""
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
import seen      # 처음 온 사람에게 뜨는 창을 막는다
KIND, ERA, WAVES = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 0, int(sys.argv[3]) if len(sys.argv) > 3 else 5; CUT = dict(q.split('=') for q in sys.argv[4:] if '=' in q)
PORT = int(os.environ.get('PORT', 8130)); LIB = os.environ.get('CS_LIB', '/home/claude/type/node_modules'); OUT = os.environ.get('CS_OUT', '/home/claude/work/out/'); PP = 9010
srv = subprocess.Popen(['node', '-e', f"const {{ PeerServer }} = require('{LIB}/peer'); PeerServer({{ port: {PP}, path: '/', host: '127.0.0.1' }});"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-features=WebRtcHideLocalIpsWithMdns']
bad = []; note = lambda *a: print(*a, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=ARGS); P = []
    for i, (w, h, t) in enumerate([(800, 450, True), (1280, 720, False)]):
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=t, is_mobile=t, locale=['ko-KR', 'en-US'][i], service_workers='block'); g = c.new_page(); g.errs = []
        g.on('pageerror', lambda e, g=g: g.errs.append(str(e)[:300])); g.on('console', lambda m, g=g: g.errs.append('console ' + m.text[:300]) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
        g.add_init_script(f"window.__p2p = {{ host: '127.0.0.1', port: {PP}, path: '/', secure: false, config: {{ iceServers: [] }} }};"); P.append(g)
    A, B = P; U = f'http://127.0.0.1:{PORT}/index.html'
    ready = lambda g: g.wait_for_function("document.body.classList.contains('ready')", timeout=180000)
    fast = "(() => { const r = renderer.render.bind(renderer); renderer.render = (...a) => window.__see ? r(...a) : undefined; })()"
    A.goto(U); ready(A); A.evaluate(fast); A.evaluate("MEET.own.duo = 0; MEET.open(); 0"); A.wait_for_function("P2P.state === 'wait'", timeout=30000); code = A.evaluate('P2P.code'); note('방', code)
    B.goto(U + '#' + code); ready(B); B.evaluate(fast); B.wait_for_function("page === 'meet'", timeout=30000)
    for g in P: g.wait_for_function("P2P.state === 'on'", timeout=40000)
    A.wait_for_timeout(1500); A.evaluate(f"document.querySelector('#mtMode button[data-v=\"{-1 if KIND == 'duo' else 0}\"]').click(); 0"); A.wait_for_timeout(600); A.evaluate(f"PICKUI.on.vote({ERA}, null); 0"); A.wait_for_timeout(1200)
    note('방식', [g.evaluate("S_ = [...document.querySelectorAll('#mtMode [aria-pressed=true], #mtEra [aria-pressed=true]')].map(e => e.textContent).join(' ')") for g in P])
    for _ in range(2):      # 1번째는 시대와 맵의 결정, 2번째는 기종을 고른 뒤의 준비
        for g in P: g.evaluate("$('mtGo').click(); 0")
        for g in P: g.wait_for_function("mode === 'fight' && !!fight?.net" if _ else "$('meet').classList.contains('ride') && !PICKUI.busy", timeout=90000)
        A.wait_for_timeout(1500)
    SEE = "(() => { const w = fight; return { n: w.run ? `${w.run.era}/${w.run.wave}` : String(w.net.M.n), me: w.me.type, craft: craft.me.id, off: misfits(w).map(o => o.slot + ':' + craft[o.slot].id + '≠' + o.type), them: w.them.map(o => o.type).join(',') }; })()"
    def look(tag, wait=1300):
        A.wait_for_timeout(wait); R = [g.evaluate(SEE) for g in P]
        for i, r in enumerate(R):
            if r['off'] or r['me'] != r['craft']: bad.append(f'{tag} 창{i + 1} {r}')
        note(f'{tag:<14}', R[0]['n'], '|', ' / '.join(f"{r['me']}({r['craft']}) 적 {r['them']}" for r in R), '섞임' if bad and bad[-1].startswith(tag) else ''); return R
    def shot(tag):
        for i, g in enumerate(P): g.evaluate('window.__see = 1; dirty = true; 0'); g.wait_for_timeout(1500); g.screenshot(path=f'{OUT}two_{KIND}_{tag}_{i + 1}.jpg', type='jpeg', quality=85); g.evaluate('window.__see = 0')
    look('첫 교전'); shot('start')
    if KIND == 'duo':
        KILL = "(() => { if (mode !== 'fight' || !fight?.them || fight.cleared) return; for (const o of [...fight.them, ...fight.wards]) if (o.alive && !o.net) { o.hp = 0; o.why = 'fire'; o.hitBy = { by: fight.me, how: 'gun', t: fight.t }; } })()"
        asked = 0
        for g in P: g.evaluate('window.__seen = 1; 0')      # 機体を選ぶ画面は、ふたりとも出てから写して進む
        for k in range(WAVES):
            key = A.evaluate("fight.net.key")
            for q in range(60):
                for g in P:
                    g.evaluate(KILL); g.evaluate("(() => { const c = document.querySelector('#cdList button'); RU.at = Math.min(RU.at, clock - 1); if (!$('hang').hidden) { if (!window.__seen) $('hgGo').click(); } else if (!$('cards').hidden && c) c.click(); })()")
                if not asked and all(g.evaluate("!$('hang').hidden") for g in P): asked = 1; A.wait_for_timeout(1500); shot('ride'); [g.evaluate('window.__seen = 0') for g in P]      # 時代が替わる時の、機体を選ぶ画面
                A.wait_for_timeout(700)
                if all(g.evaluate("mode === 'fight' && fight.net.key") != key and g.evaluate("mode === 'fight' && !RU.busy && !RU.pick") for g in P): break
            else: bad.append(f'{k + 1}번째에서 멈춤'); note('멈춤', [g.evaluate("({ mode, busy: RU.busy, pick: !!RU.pick, clr: fight?.cleared, left: fight?.them?.filter(o => o.alive).length })") for g in P]); break
            look(f'{k + 2}번째')
        # 둘 다 격추
        for g in P: g.evaluate("fight.rt.hush = null; fight.me.hp = 0; fight.me.why = 'fire'; 0")
        for g in P: g.wait_for_function("mode === 'end'", timeout=60000)
        shot('end'); note('결과', A.evaluate("$('verdict').textContent + ' | ' + $('why').textContent"))
        for typ, n in CUT.items():
            for g in P:
                def cutter(left):
                    q = [left]
                    def cut(route):
                        if q[0] > 0: q[0] -= 1; route.abort()
                        else: route.continue_()
                    return cut
                g.route(f'**/planes/{typ}.json*', cutter(int(n))); g.evaluate(f"(() => {{ delete kits['{typ}']; delete kitNow['{typ}']; }})()")
        for g in P: g.evaluate("$('again').click(); 0")
        try:
            for g in P: g.wait_for_function("mode === 'fight' && !!fight?.net && !RU.busy", timeout=60000)
            R = look('다시 출격', 2500); shot('again'); first = A.evaluate(f"ERAS[{ERA}].me")
            for i, r in enumerate(R):
                if r['me'] != first and ERA < 2: bad.append(f'다시 출격 기체 {r}')
        except Exception as e:
            note('다시 출격 안 됨:', [g.evaluate("({ mode, page, say: $('mtSay')?.textContent, busy: RU.busy, veil: $('curtain').className })") for g in P])
            if not CUT: bad.append('다시 출격이 시작되지 않음')
    else:
        A.evaluate("fight.me.hp = 0; fight.me.why = 'fire'; fight.me.hitBy = { by: fight.foe, how: 'gun', t: fight.t }; 0"); B.wait_for_function("fight.net.M.n > 1 || fight.net.M.w?.[0] + fight.net.M.w?.[1] > 0", timeout=60000); look('둘째 판', 7000); shot('round2')
    # 한 사람이 나가면 다른 사람은
    B.evaluate("toMenu(); 0"); A.wait_for_timeout(6000); note('나간 뒤', A.evaluate("({ mode, page, over: !!fight?.over, veil: $('curtain').classList.contains('on'), busy: RU.busy })"))
    if A.evaluate("$('curtain').classList.contains('on')"): bad.append('막이 내려온 채 갇힘')
    for i, g in enumerate(P): note(f'창{i + 1} 오류', g.errs[:4]); bad += [f'창{i + 1} {e}' for e in g.errs]
    b.close()
srv.kill(); print('문제 없음' if not bad else '문제 ' + str(len(bad)) + '\n  ' + '\n  '.join(bad[:12])); sys.exit(bool(bad))
