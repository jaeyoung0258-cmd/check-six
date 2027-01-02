"""게임 안의 자판(typer.js)을 손가락으로 쳐 본다. 화면 회전을 잠근 폰(세로 화면에 눕혀 그린 상태)이 기본
  python3 tools/test/typepad.py [크기 ...] [ko en ja]      그림은 typepad_*.jpg
  python3 tools/test/typepad.py first [크기]      처음 온 사람의 화면에서만
보는 것: 폰의 자판이 안 뜨는지(입력 칸에 초점이 없는지), 자판과 적는 칸이 화면 안에 다 있고 안 겹치는지, 친 대로 적히는지, 두 엄지로 겹쳐 눌러도 안 빠지는지,
길이와 못 쓰는 말, 길게 눌러 지우기, 바깥을 누르면 그대로 정해지는지, 확인을 누를 때 밑의 버튼이 같이 안 눌리는지. 태블릿에서는 기기의 자판이 뜨는지"""
import sys
from hands import *
SZ = [a for a in sys.argv[1:] if 'x' in a] or ['390x844', '390x664', '844x390', '320x568', '568x320', '360x740', '430x932', '375x553', '768x1024']; LG = [a for a in sys.argv[1:] if a in ('ko', 'en', 'ja')] or ['ko']; FIRST = 'first' in sys.argv or len(sys.argv) < 2; SZ, LG = (SZ, LG) if 'first' not in sys.argv else (SZ, [])
GEO = """(() => { const out = [], W_ = PAGE.w, H_ = PAGE.h, L = [...document.querySelectorAll('#typer button, #tyTx')].map(e => [e.dataset.k || 'text', PAGE.box(e)]); let w = 1e9, h = 1e9;
  for (const [k, r] of L) { if (r.left < -.5 || r.top < -.5 || r.left + r.width > W_ + .5 || r.top + r.height > H_ + .5) out.push('화면 밖 ' + k + ' ' + [r.left, r.top, r.width, r.height].map(Math.round)); if (k !== 'text' && k !== 'wipe') { w = Math.min(w, r.width); h = Math.min(h, r.height); } }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i][1], b = L[j][1]; if (Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left) > .5 && Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top) > .5) out.push('겹침 ' + L[i][0] + ' ' + L[j][0]); }
  for (const e of document.querySelectorAll('#tyKeys button, #tySay')) { const R = document.createRange(); R.selectNodeContents(e); const a = R.getBoundingClientRect(), b = e.getBoundingClientRect(); if (a.width > b.width + 1 || a.height > b.height + 1 && PAGE.laid) out.push('글이 넘침 ' + e.textContent); }
  { const k = $('tyKeys').getBoundingClientRect(), n = { dead: 0, all: 0 }, cells = [...document.querySelectorAll('#tyKeys i')].map(e => e.getBoundingClientRect()); for (let x = k.left + 9; x < k.right - 9; x += 2.5) for (let y = k.top + 9; y < k.bottom - 9; y += 2.5) { if (cells.some(c => x > c.left - 6 && x < c.right + 6 && y > c.top - 6 && y < c.bottom + 6)) continue; n.all++; if (!document.elementFromPoint(x, y)?.closest('#tyKeys button')) n.dead++; } if (n.dead > n.all * .01) out.push('눌러도 안 먹는 틈 ' + n.dead + '/' + n.all); }
  return [out, Math.round(w), Math.round(h)]; })()"""
WORDS = {'ko': [('ㄷㅗㄲㅐㅂㅣ', '도깨비'), ('ㄱㅏㅂㅅㅏ7', '갑사7')], 'en': [('Viper-7', 'Viper-7'), ('Red Fox', 'Red Fox')], 'ja': [('ツバメ', 'ツバメ'), ('ガッツ', 'ガッツ')]}; TWIN = dict(zip('ㅃㅉㄸㄲㅆㅒㅖ', 'ㅂㅈㄷㄱㅅㅐㅔ')); LOW = lambda c: chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c
RING = {'ガ': ('カ', 1), 'バ': ('ハ', 1), 'ッ': ('ツ', 1)}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); bad = []
    for z in SZ:
        for lang in LG:
            w, h = map(int, z.split('x')); tag = f'{z}_{lang}'; say = lambda c, s: (note('○' if c else '× ', tag, s), c or bad.append(f'{tag} {s}')); tab = min(w, h) >= 600
            A = Phone(b, size=(w, h), extra=f"localStorage.setItem('dogfight-prefs', JSON.stringify({{lang:'{lang}'}}));", screen={'width': w, 'height': h}); g = A.g; cd = g.context.new_cdp_session(g); A.js("SIGNUI.open(); 0"); A.wait(300); A.tap('#sgBox'); A.wait(350)
            inp = A.js("document.activeElement?.matches('input:not([readonly]),textarea') || false")
            if tab: say(inp and A.js("!$('sgType').hidden && !document.querySelector('#typer:not([hidden])')"), '태블릿은 기기의 자판'); g.context.close(); continue
            say(not inp and A.js("!$('typer').hidden && $('sgType').hidden"), f"게임 안의 자판이 열리고 폰 자판은 안 뜸  눕힘 {A.js('PAGE.laid')} {A.js('[PAGE.w, PAGE.h].map(Math.round)')}")
            key = lambda k: A.tap(f'#tyKeys [data-k="{k}"]'); text = lambda: A.js("$('tyTx').textContent")
            def write(s):
                for c in s:
                    if lang == 'ko' and c in TWIN: key('up'); key(TWIN[c])
                    elif lang == 'en' and c.isalpha(): (c.isupper() != (A.js('TYPER.S.up') > 0)) and [key('up') for _ in range(1 if c.isupper() else 2)]; key(c.lower())
                    elif lang == 'ja' and c in RING: key(LOW(RING[c][0])); [key('turn') for _ in range(RING[c][1])]
                    else: key('space' if c == ' ' else LOW(c))
            for m in {'ko': ['en', 'ko'], 'en': [None], 'ja': ['en', 'hira', 'kata']}[lang]:
                if m: key(m); A.wait(60)
                o, kw, kh = A.js(GEO); say(not o and kw >= 34 and kh >= 27, f'{m or lang} 자판 배치  가장 작은 키 {kw}x{kh} {o[:4]}'); A.shot(f'typepad_{tag}_{m or lang}', 250)
            for i, (s, t) in enumerate(WORDS[lang]):
                if i: A.tap('#tyBox [data-k=wipe]')
                write(s); say(text() == t, f'{t}: {text()}')
            A.shot(f'typepad_{tag}', 250); key('ok'); A.wait(450); say(A.js("$('mtName').value") == WORDS[lang][-1][1] and A.js("$('typer').hidden && !$('mtCall').hidden"), f"확인을 누르면 이름 창으로  {A.js('[$(`mtName`).value, $(`mtCall`).hidden]')}")
            # 다시 열면 고른 상태. 바로 치면 바뀐다. 너무 길면 안 들어간다
            A.tap('#sgBox'); A.wait(200); one = {'ko': 'ㅎ', 'en': 'z', 'ja': 'さ'}[lang]; key(one); say(len(text()) == 1, f'고른 이름을 바꿔 씀: {text()}'); [key(one) for _ in range(13)]; n = len(text()); say(n == (12 if lang == 'en' else 8) and A.js("$('tySay').className") == 'bad', f'{n}자에서 멈춤, {A.js("$(`tySay`).textContent")}')
            # 길게 눌러 지우기
            x, y = A.js("(() => { const r = document.querySelector('#tyKeys [data-k=del]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()"); cd.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y, 'id': 1}]}); A.wait(900); cd.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); A.wait(150); k = len(text()); A.wait(250); say(k <= n - 3 and len(text()) == k, f'길게 누르면 {n - k}자 지우고, 떼면 멈춤')
            # 두 엄지로 겹쳐 누르기. 앞의 것을 떼기 전에 다음 것을 누른다
            A.tap('#tyBox [data-k=wipe]'); q = {'ko': 'ㅎㅏㄴ', 'en': 'sky', 'ja': 'さくら'}[lang]; at = [A.js(f"(() => {{ const r = document.querySelector('#tyKeys [data-k=\"{c}\"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }})()") for c in q]; pt = lambda i: {'x': at[i][0], 'y': at[i][1], 'id': i}
            for t, L in (('touchStart', [0]), ('touchStart', [0, 1]), ('touchEnd', []), ('touchStart', [2]), ('touchEnd', [])): cd.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [pt(i) for i in L]})
            A.wait(150); say(text() == {'ko': '한', 'en': 'Sky', 'ja': 'サクラ'}[lang], f'겹쳐 눌러도 다 적힘: {text()}')
            A.wait(500); r = A.js("(() => { const t = $('tyTop').getBoundingClientRect(), k = $('tyKeys').getBoundingClientRect(); return PAGE.laid ? [t.left + 4, innerHeight - 6] : [6, t.top + 4]; })()"); g.touchscreen.tap(*r); A.wait(450); say(A.js("$('typer').hidden") and A.js("$('mtName').value") == {'ko': '한', 'en': 'Sky', 'ja': 'サクラ'}[lang], f"바깥을 누르면 친 대로 정해짐  {A.js('[$(`typer`).hidden, $(`mtName`).value, $(`mtCall`).hidden]')}")
            if lang == 'ko':      # 못 쓰는 말은 손이 멈춘 뒤에 알리고, 확인도 안 된다
                A.js("$('mtCall').hidden && SIGNUI.open(); 0"); A.tap('#sgBox'); A.wait(200); write('ㅅㅣㅂㅏㄹ'); early = A.js("$('tySay').className"); A.wait(900); late = A.js("$('tySay').textContent"); key('ok'); A.wait(200); say(early == '' and '없는' in late and A.js("!$('typer').hidden"), f'못 쓰는 말: {late}')
            E = [e for e in A.errs if 'ERR_' not in e and 'WebSocket' not in e and 'peerjs' not in e]; say(not E and not A.bad, f'오류 없음 {E[:3]} {A.bad[:4]}'); g.context.close()
    if FIRST:      # 처음 온 사람: 표지 옆의 이름 창에서 자판을 열어 적고, 그 이름으로 바로 난다
        w, h = map(int, SZ[0].split('x')); A = Phone(b, size=(w, h), first=True, screen={'width': w, 'height': h}); say = lambda c, s: (note('○' if c else '× ', 'first', s), c or bad.append('first ' + s))
        A.until("SCHOOL.S.fresh && !$('mtCall').hidden && !document.body.classList.contains('sliding') && (b => b.left >= 0 && b.left + b.width <= W)(PAGE.box($('sgGo')))"); A.tap('#sgBox'); A.wait(350); say(A.js("!$('typer').hidden && !document.activeElement?.matches('input:not([readonly])') && [[.5, .05], [.5, .5], [.05, .95], [.95, .95]].every(([x, y]) => document.elementFromPoint(innerWidth * x, innerHeight * y)?.closest('#typer'))"), '처음 온 사람의 화면에서도 자판이 다 덮음'); o, kw, kh = A.js(GEO); say(not o, f'자판 배치 {kw}x{kh} {o[:4]}')
        for c in 'ㅎㅗㄹㅐㅇㅣ': A.tap(f'#tyKeys [data-k="{c}"]')
        A.shot('typepad_first_open', 250); A.tap('#tyKeys [data-k=ok]'); A.wait(450); say(A.js("$('mtName').value") == '호래이' and A.js("!$('mtCall').hidden && $('typer').hidden && SCHOOL.S.fresh"), '적은 이름이 창에 들어감'); A.shot('typepad_first', 300); A.tap('#sgGo'); A.until("mode === 'fight' && !!fight?.school", 60); say(A.js("MEET.own.name") == '호래이', '그 이름으로 첫 비행'); E = [e for e in A.errs if 'ERR_' not in e and 'WebSocket' not in e and 'peerjs' not in e]; say(not E and not A.bad, f'오류 없음 {E[:3]} {A.bad[:4]}'); g = A.g; g.context.close()
    b.close(); done(bad)
