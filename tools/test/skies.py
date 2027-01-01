"""表紙からどの画面へ行って戻っても、空の時刻、天気、表紙の機体が元のままか。違えばその場で止まる
  python3 skies.py      絵は sk_*.jpg"""
from hands import *
url = here()
ST = "({ mode, page, on: coverOn, hour: hourNow, want: prefs.hour, wx: WX.S.name, star: !!craft.star, seen: !!craft.star?.root.visible, t: +FRONT.S.t.toFixed(2), me: craft.me?.id, foe: craft.foe?.id })"
n = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul'); g = c.new_page(); errs = watch(g, [])
    def say(k, ms=1500):
        global n; g.wait_for_timeout(ms); '표지로' in k and g.wait_for_function("FRONT.S.t > 0 && craft.star?.root.visible", timeout=120000); s = g.evaluate(ST); g.screenshot(path=f'{OUT}sk_{n:02d}.jpg', type='jpeg', quality=80); n += 1; note(k, json.dumps(s, ensure_ascii=False)); return s
    def tap(i): g.evaluate("i => $(i).click()", i)
    g.goto(url, wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); say('표지'); tap('cvFree'); g.wait_for_function("page === 'free'", timeout=120000); s = say('모의전', 2500); assert not s['on'] and s['hour'] == s['want'] and not s['seen'], s
    tap('hgHome'); g.wait_for_function("page === 'cover'", timeout=60000); s = say('표지로'); assert s['on'] and s['hour'] == 'dusk' and s['seen'] and s['wx'] == 'clear', s
    tap('cvTrain'); g.wait_for_function("mode === 'drill'", timeout=120000); s = say('훈련', 2500); assert not s['on'] and s['hour'] == s['want'], s
    g.evaluate("(toMenu(), 0)"); g.wait_for_timeout(600); g.evaluate("(page !== 'cover' && goPage('cover'), 0)"); s = say('훈련에서 표지로', 2500); assert s['on'] and s['hour'] == 'dusk' and s['seen'], s
    tap('cvPaint'); g.wait_for_function("page === 'paint'", timeout=60000); s = say('도색', 2500); assert not s['on'] and s['hour'] == s['want'], s
    tap('ptHome'); g.wait_for_function("page === 'cover'", timeout=60000); s = say('도색에서 표지로'); assert s['on'] and s['hour'] == 'dusk' and s['seen'], s
    tap('cvMedal'); s = say('훈장', 2500); g.evaluate("(shutMedals(), 0)"); g.wait_for_function("page === 'cover'", timeout=60000); s = say('훈장에서 표지로', 2000); assert s['on'] and s['hour'] == 'dusk' and s['seen'], s
    tap('cvMulti'); s = say('맞대결 목록', 1500); assert s['on'] and s['page'] == 'cover' and s['hour'] == 'dusk', s
    tap('rmBack'); g.evaluate(VS); g.wait_for_function("page === 'meet'", timeout=120000); s = say('대기실', 3000); assert not s['on'] and s['hour'] == s['want'], s
    tap('mtHome'); g.wait_for_function("page === 'cover'", timeout=60000); s = say('대기실에서 표지로', 2000); assert s['on'] and s['hour'] == 'dusk' and s['seen'], s
    tap('cvRun'); g.wait_for_function("mode === 'fight' || PICK.S.on || PICK.S.over", timeout=180000); say('연속 출격 들어감', 2500); g.wait_for_function("mode === 'fight' && fight && fight.t > 1.2", timeout=240000) if g.evaluate("mode === 'fight'") else None
    s = say('연속 출격', 2000); 
    if s['mode'] == 'fight': assert not s['on'] and s['hour'] == s['want'] and not s['star'], s
    g.evaluate("(toMenu(), 0)"); g.wait_for_timeout(400); g.evaluate("(page !== 'cover' && goPage('cover'), 0)"); g.wait_for_function("!!craft.star", timeout=60000); s = say('싸움에서 표지로', 2500); assert s['on'] and s['hour'] == 'dusk' and s['seen'], s
    tap('cvDaily'); g.wait_for_function("mode === 'fight' || PICK.S.on || PICK.S.over", timeout=180000); s = say('오늘의 출격', 4000)
    g.evaluate("(toMenu(), 0)"); g.wait_for_timeout(400); g.evaluate("(page !== 'cover' && goPage('cover'), 0)"); g.wait_for_function("!!craft.star", timeout=60000); s = say('다시 표지로', 2500); assert s['on'] and s['hour'] == 'dusk' and s['seen'], s
    b.close()
done(errs)
