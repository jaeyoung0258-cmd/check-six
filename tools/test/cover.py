"""表紙の割り。大きさと言語を替えながら、字が柱や画面からはみ出していないか、重なっていないか、押す所が押せるかを数で見る。임무の柱の進み具合も
  python3 cover.py                              3つの言語で SZ の大きさを全部。絵は描かないので、1分ほど
  python3 cover.py ko en 844x390 820x1180 shot  選んだ分だけ。shot を付けると、描いて cv_言語.jpg に並べる(1枚に3秒ほど)。dpr=2 で細かく
  python3 cover.py run ko 844x390                隠してある연속 출격と오늘의 출격を ?run で出した時。題にかかるのは見逃す
後ろの n は iPhone の欠けた角。t の付かない大きさは、電話より大きければマウスの画面として開く"""
from hands import *
SZ = ['844x390', '844x390n', '568x320', '640x360', '667x375', '720x360', '740x360', '780x360', '812x375n', '896x414n', '932x430n', '1000x450', '1024x768', '1180x820', '1366x1024', '820x1180', '768x1024', '600x960', '480x900', '700x800', '900x900', '1100x760', '1280x720', '1366x768', '1440x900', '1920x1080', '2560x1080', '2560x1440']
A = [a for a in sys.argv[1:] if '=' not in a]; O = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); LANGS = [a for a in A if a in ('ko', 'en', 'ja')] or ['ko', 'en', 'ja']; ZS = [a for a in A if 'x' in a] or SZ; SHOT = 'shot' in A; RUN = 'run' in A; U = here() + ('?run' if RUN else ''); BAD = []
# 字や釦の箱を集める。P 柱の形(斜めの辺は上の端 a から下の端 b へ)
LOOK_ = """() => { const q = e => { const r = PAGE.box(e); return [r.left, r.top, r.right, r.bottom]; }, tx = e => { const r = document.createRange(); r.selectNodeContents(e); return q(r); }, on = e => { const c = getComputedStyle(e); return !e.closest('[hidden]') && c.display !== 'none' && c.visibility !== 'hidden' && e.getClientRects().length > 0; }, px = e => parseFloat(getComputedStyle(e).fontSize), R = { W: PAGE.w, H: PAGE.h, text: [], btn: [], look: FRONT.look };
  const add = (sel, where) => document.querySelectorAll(sel).forEach((e, i) => on(e) && e.textContent.trim() && R.text.push({ id: sel + (i ? ' ' + i : ''), where, box: tx(e), px: px(e), s: e.textContent.trim() }));
  add('#cvDuty b>span', 'L'); add('#cvDuty small', 'L'); add('#cvMulti b>span', 'R'); add('#cvMulti small', 'R'); add('#cvLang button', 'T'); add('#cvMid b', 'M'); add('#cvFoot button', 'M'); R.ticks = q($('cvDutyAt')); R.n = $('cvDutyAt').children.length;
  for (const sel of ['#cvLang button', '#cvMid button', '#cvFoot button', '#top button']) document.querySelectorAll(sel).forEach((e, i) => { if (!on(e)) return; const b = q(e), h = PAGE.at((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); R.btn.push({ id: sel + (i ? ' ' + i : ''), box: b, hit: !!h && (h === e || e.contains(h)) }); });
  const d = q($('cvDuty')), m = q($('cvMulti')), cs = getComputedStyle($('cvDuty')), sk = (() => { const e = document.createElement('i'); e.style.cssText = 'position:absolute;width:var(--sk)'; $('cover').append(e); const w = e.getBoundingClientRect(); e.remove(); return PAGE.laid ? w.height : w.width; })(); R.D = { box: d, a: d[2], b: d[2] - sk }; R.M = { box: m, a: m[0] + sk, b: m[0] };
  const who = (x, y) => PAGE.at(x, y)?.closest('button')?.id || '', y = .5 * d[1] + .5 * d[3], xl = d[2] - sk / 2, xr = m[0] + sk / 2; R.hit = [who(xl - 12, y), who(xl + 12, y), who(xr - 12, y), who(xr + 12, y), who((d[0] + xl) / 2, y), who((m[2] + xr) / 2, y)]; return R; }"""
def line(P, y): t = (y - P['box'][1]) / (P['box'][3] - P['box'][1]); return P['a'] + (P['b'] - P['a']) * t
def judge(z, q):
    out = []; W, H = q['W'], q['H']; tall = q['D']['box'][1] > 1; D, M = q['D'], q['M']; nl, nr = (47, 47) if z.endswith('n') else (0, 0); say = lambda *a: out.append(' '.join(str(x) for x in a))
    L = q['text'] + [{'id': '#cvDutyAt', 'where': 'L', 'box': q['ticks'], 'px': 99, 's': '(눈금)'}]
    for t in L:
        x0, y0, x1, y1 = t['box']
        if x0 < nl + 4 or x1 > W - nr - 4 or y0 < 3 or y1 > H - 3: say('화면 끝', t['id'], [round(v) for v in t['box']])
        if t['px'] < 12: say('작은 글자', t['id'], t['px'])
        gap = min(line(D, y) - x1 for y in (y0, y1)) if t['where'] == 'L' or t['where'] == 'T' and not tall else min(x0 - line(M, y) for y in (y0, y1)) if t['where'] == 'R' else min(min(x0 - line(D, y) for y in (y0, y1)), min(line(M, y) - x1 for y in (y0, y1))) if t['where'] == 'M' and not tall else 99
        if gap < 4.5: say('기둥의 선까지', round(gap, 1), t['id'], t['s'])
    for i, a in enumerate(L):
        for b in L[i + 1:]:
            A_, B_ = a['box'], b['box']
            if min(A_[2], B_[2]) - max(A_[0], B_[0]) > 1 and min(A_[3], B_[3]) - max(A_[1], B_[1]) > 3: say('겹침', a['id'], b['id'])
    for b in q['btn']:
        if not b['hit']: say('가려짐', b['id'])
        w, h = b['box'][2] - b['box'][0], b['box'][3] - b['box'][1]
        if h < 35 or w < 34: say('작은 단추', b['id'], round(w), round(h))
    want = ['cvDuty', 'cvMulti', 'cvDuty', 'cvMulti', 'cvDuty', 'cvMulti'] if tall else ['cvDuty', '', '', 'cvMulti', 'cvDuty', 'cvMulti']
    if q['hit'] != want: say('기둥의 누르는 곳', q['hit'])
    if q['n'] != 8: say('눈금 수', q['n'])
    if not tall:      # 題と機体が、柱の間に収まっているか(front.js の題の広がり)
        k = q['look']; l_, r_ = k['cx'] - .40 * k['hi'], k['cx'] + .69 * k['hi']
        if l_ < line(D, k['cy'] + .38 * k['hi']) - 1 or r_ > line(M, k['cy'] - .45 * k['hi']) + 1: say('제목이 기둥에 닿음', round(l_ - line(D, k['cy'] + .38 * k['hi'])), round(line(M, k['cy'] - .45 * k['hi']) - r_))
        mid = min(b['box'][1] for b in q['btn'] if b['id'].startswith('#cvMid'))
        if not RUN and mid < k['cy'] + .375 * k['hi'] - 4: say('단추가 제목을 가림', round(mid - k['cy'] - .375 * k['hi']))
    return [f'{z} {x}' for x in out]
def save_(at=None, done=(), end=0): return {'at': at, 'done': {str(i): {'g': 'A', 't': 90} for i in done}, **({'end': 1} if end else {})}
NAMES = dict(re.findall(r"(\d): '([^']+)'", re.search(r"NAME = \{(.*?)\}", open(f'{ROOT}/saga.js', encoding='utf8').read()).group(1))); mine = dict(re.findall(r"(?m)^cover_m(\d): '(.*)',$", open(f'{ROOT}/lang/ko.js', encoding='utf8').read())); NAMES != mine and BAD.append(f'임무 이름이 saga.js와 다름 {[(k, NAMES[k], mine.get(k)) for k in NAMES if NAMES[k] != mine.get(k)]}')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS)
    for lang in LANGS:
        loc = {'ko': 'ko-KR', 'en': 'en-US', 'ja': 'ja-JP'}[lang]; files = []; big = lambda z: int(z.rstrip('n').split('x')[1]) > 480
        for pc in (False, True):
            Z = [z for z in ZS if big(z) == pc]
            if not Z: continue
            g = Phone(b, lang, tuple(int(v) for v in Z[0].rstrip('n').split('x')), U, ('' if SHOT else DIM) + keep({**VET, 'check-six-1950-save': save_([4, 2], (1, 2, 3))}), dark=SHOT, locale=loc, device_scale_factor=float(O.get('dpr', 1)), **({'has_touch': False, 'is_mobile': False} if pc else {})); g.js('FRONT.S.hold = FRONT.END; 0'); g.wait(900)
            for z in Z:
                resize(g.g, z, 350); q = g.g.evaluate(LOOK_); bad = judge(z, q); BAD += [f'{lang} {x}' for x in bad]; note(lang, z, '제목 %.0f' % q['look']['hi'], bad or '좋음')
                if SHOT: g.js('window.__see = 1; dirty = true; 0'); g.wait(2600); f = f'{OUT}cv_{lang}_{z}.jpg'; g.g.screenshot(path=f, type='jpeg', quality=90); files.append((z, f)); g.js('window.__see = 0; 0')
            if lang == LANGS[0] and not pc:      # 進み具合。頁は替えずに、覚えた物だけを替えて書き直す
                for k, v, end, say, on in [('처음', None, None, 'cover_3', 0), ('첫 임무 시작 전', save_([1, 0]), None, 'cover_3', 0), ('첫 임무 중간', save_([1, 3]), None, 1, 0), ('넷째', save_([4, 2], (1, 2, 3)), None, 4, 3), ('골라서 다시', save_(None, (1, 2, 3)), None, 'cover_3', 3), ('다 함', save_(None, range(1, 9), 1), '1', 'cover_5', 8), ('다 하고 다시', save_([2, 1], range(1, 9), 1), '1', 2, 8), ('옛 기록', None, '1', 'cover_5', 8), ('깨진 기록', 'x', None, 'cover_3', 0)]:
                    got = g.g.evaluate("""([v, end]) => { v === 'x' ? localStorage.setItem('check-six-1950-save', '{') : v ? localStorage.setItem('check-six-1950-save', JSON.stringify(v)) : localStorage.removeItem('check-six-1950-save'); end ? localStorage.setItem('check-six-1950-end', end) : localStorage.removeItem('check-six-1950-end'); coverDuty(); return [$('cvDutySay').textContent, $('cvDutyAt').querySelectorAll('.on').length]; }""", [v, end]); want = g.js(f"$t('cover_4', $t('cover_m{say}'))" if isinstance(say, int) else f"$t('{say}')")
                    got != [want, on] and BAD.append(f'진행 {k}: {got}, 맞는 것 {[want, on]}')
                if g.js("[$('cvRuns').hidden, $('cvNew').hidden, $('cvAnew').hidden]") != [not RUN, True, True]: BAD.append('연속 출격 단추가 ' + ('안 나옴' if RUN else '숨겨지지 않음'))
            BAD += g.errs + g.bad; g.c.close()
        if files: print(sheet([f for _, f in files], f'{OUT}cv_{lang}.jpg', 3, 620, [z for z, _ in files]))
    b.close()
done(BAD)
