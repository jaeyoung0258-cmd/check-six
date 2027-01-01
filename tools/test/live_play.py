"""公開した後に、公開の住所そのものを見る。git fetch をしてから回す。リポジトリの origin/main と公開の物を比べる
  python3 live_play.py [files cover play tall]
  files  公開の全部のファイルが main と同じか(GitHub Pages に行き渡るまで1、2分かかる)
  cover  表紙の飛行、言葉の切り替え、「任務」から1950年代の編へ行って戻る      絵は live_cover.jpg
  play   自由な対戦 → 結果、塗装、勲章      絵は live_*.jpg
  tall   ホーム画面から開いた iPhone で、縦と横に持ち替えても切れないか"""
from hands import *
import concurrent.futures, hashlib
PART = sys.argv[1:] or ['files', 'cover', 'play', 'tall']; BAD = []; PROXY = {'proxy': {'server': os.environ['HTTPS_PROXY']}} if os.environ.get('HTTPS_PROXY') else {}
def ok(c, w, *a): note('  확인' if c else '  틀림', w, *a); c or BAD.append(w)
def files():
    main = subprocess.run(['git', '-C', ROOT, 'show', 'origin/main:index.html'], capture_output=True, check=True).stdout; V = dict(re.findall(r'"([^"]+)":"([0-9a-f]{7})"', re.search(r'window\.VER = \{([^}]*)\}', main.decode('utf8'))[1])); get = lambda u: subprocess.run(['curl', '-sS', '-m', '90', u], capture_output=True).stdout
    with concurrent.futures.ThreadPoolExecutor(8) as ex: wrong = [f for f, same in zip(V, ex.map(lambda f: any(hashlib.sha256(get(f'{PUB}{f}?v={V[f]}')).hexdigest()[:7] == V[f] for _ in range(3)), V)) if not same]
    ok(not wrong, f'{len(V)}개 파일이 main과 같음', wrong[:10]); ok(get(PUB + 'index.html') == main, 'index.html이 main과 같음')
def cover(b):
    c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul'); g = c.new_page(); errs = watch(g, []); miss = []; L = []; g.on('response', lambda r: miss.append((r.status, r.url)) if r.status >= 400 else None)
    ready = lambda: g.wait_for_function("document.body?.classList.contains('ready')", timeout=240000); tap = lambda s: g.touchscreen.tap(*g.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }", s)); snap = lambda: (L.append(f'{OUT}live_c{len(L)}.jpg'), g.screenshot(path=L[-1], type='jpeg', quality=90))
    g.goto(PUB, wait_until='domcontentloaded'); ready(); ok(g.evaluate("typeof FRONT === 'object' && coverOn"), '표지가 열림')
    for k, t in enumerate((1.0, 2.4, 3.2, 99)): g.evaluate(f"(FRONT.S.hold = {t}, dirty = true, 0)"); g.wait_for_timeout(1300 if k else 2200); snap()
    g.evaluate("(FRONT.S.hold = null, 0)")
    for l in ('en', 'ja', 'ko'):
        with g.expect_navigation(wait_until='commit', timeout=60000): tap(f'#cvLang [data-lang={l}]')
        ready(); ok(g.evaluate("LANG") == l, f'{l} 로 바뀜', g.evaluate("document.querySelector('#cvMulti b').textContent"))
    g.wait_for_timeout(1500); tap('#cvMulti'); g.wait_for_timeout(3500); ok(g.evaluate("!$('rooms').hidden && $('rmList').children.length > 0 && coverOn"), '맞대결을 누르면 목록', g.evaluate("$('rmHead').textContent")); snap(); tap('#rmBack'); g.wait_for_timeout(600)
    with g.expect_navigation(wait_until='commit', timeout=60000): tap('#cvDuty')
    ready(); g.wait_for_timeout(4500); ok(g.evaluate("FIFTY && SCENE.S.state === 'cover'"), '임무에서 1950년대 편'); snap()
    with g.expect_navigation(wait_until='commit', timeout=60000): tap('#ffHome')
    ready(); g.wait_for_timeout(1500); ok(g.evaluate("!FIFTY && coverOn"), '표지로 돌아옴'); snap(); ok(not errs and not miss, '오류 없음', errs[:4], miss[:4]); sheet(L, f'{OUT}live_cover.jpg', 2, 844); c.close()
def play(b):
    A = Phone(b, url=PUB); A.tap('#cvFree'); A.until("page === 'free' && !$('hgGo').disabled", 90); A.wait(1200); A.tap('#hgGo'); A.until("mode === 'fight' && fight.t > 3", 120); A.js(WIN)
    A.until("mode === 'end' && !$('end').hidden && $('end').classList.contains('sky') && PICK.S.step === 'end'", 60); A.wait(4500); ok(A.js("PICK.S.on"), '결과 화면', A.js("$('verdict').textContent")); A.shot('live_end'); A.js("$('back').click(); 0"); A.wait(1500); A.js("goPage('cover'); 0"); A.wait(900)
    A.tap('#cvPaint'); A.until("page === 'paint' && PICK.S.step === 'coat'", 60); A.wait(3000); ok(A.js("$('ptList').children.length") >= 7, '도색 화면'); A.shot('live_paint'); A.js("$('ptHome').click(); 0"); A.wait(1800)
    A.tap('#cvMedal'); A.until("page === 'medal'", 60); A.wait(4500); ok(A.js("document.querySelectorAll('#mdList button').length") > 20, '훈장 화면'); A.shot('live_medal'); ok(not A.errs and not A.bad, '오류 없음', A.errs[:4], A.bad)
def tall(b):
    OFF = "[...document.querySelectorAll('button')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]')).map(e => [e.id || e.textContent.slice(0, 8), PAGE.box(e)]).filter(([, r]) => r.width && (r.left < -1 || r.right > PAGE.w + 1)).map(q => q[0])"
    for q in ('', '?1950'):
        c = b.new_context(viewport={'width': 402, 'height': 812}, screen={'width': 402, 'height': 874}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul'); c.add_init_script("Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true, configurable: true }); localStorage.getItem('dogfight-prefs') || localStorage.setItem('dogfight-prefs', '{\"gfx\":\"0\"}');"); g = c.new_page(); errs = watch(g, []); g.goto(PUB + q, wait_until='domcontentloaded'); g.wait_for_function("document.body?.classList.contains('ready')", timeout=240000); size = lambda: g.evaluate("[PAGE.w, PAGE.h, Math.round(W)]")
        for w, h, want in ((402, 812, 812), (874, 402, 874), (402, 874, 812)): g.set_viewport_size({'width': w, 'height': h}); g.wait_for_timeout(1200); s, o = size(), g.evaluate(OFF); ok(s[0] == want and s[2] == want and not o, f'{q or "표지"} {w}x{h}', s, o)
        if not q: g.evaluate("($('cvRun').click(), 0)"); g.wait_for_function("mode === 'fight' && fight.t > 4", timeout=240000); s, o = size(), g.evaluate(OFF); ok(s[0] == 812 and not o, '싸움', s, o); g.screenshot(path=f'{OUT}live_tall.jpg', type='jpeg', quality=88)
        ok(not errs, '오류 없음', errs[:3]); c.close()
if 'files' in PART: files()
if PART != ['files']:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS, **PROXY)
        for k in ('cover', 'play', 'tall'): k in PART and (note('==', k), globals()[k](b))
        b.close()
done(BAD)
