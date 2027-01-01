"""表紙が開いた瞬間に押しても、見せる飛行が終わる前に、どの画面へも入れるか
  python3 early.py [cvRun cvDaily cvFree cvRooms cvVs cvDuo cvTrain cvMedal cvPaint cvManual set]"""
from hands import *
url = here(); BAD = []; PAR = {'cvRun': 'cvSolo', 'cvDaily': 'cvSolo', 'cvFree': 'cvSolo', 'cvRooms': 'cvMulti', 'cvVs': 'cvMulti', 'cvDuo': 'cvMulti'}
GOAL = {'cvRun': "mode === 'fight' && fight.t > .3", 'cvDaily': "mode === 'fight' && fight.t > .3", 'cvFree': "page === 'free' && !!craft.me", 'cvRooms': "!$('rooms').hidden && $('rmList').children.length > 0", 'cvVs': "page === 'meet'", 'cvDuo': "page === 'meet'", 'cvTrain': "mode === 'drill'", 'cvMedal': "page === 'medal'", 'cvPaint': "page === 'paint'", 'cvManual': "[...document.querySelectorAll('.full')].some(e => e.getClientRects().length > 0)", 'set': "[...document.querySelectorAll('.full')].some(e => e.getClientRects().length > 0)"}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS)
    for k in (sys.argv[1:] or GOAL):
        c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul'); c.add_init_script("localStorage.getItem('dogfight-prefs') || localStorage.setItem('dogfight-prefs', JSON.stringify({ gfx: '0' }))"); g = c.new_page(); errs = watch(g, [])
        g.goto(url, wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); a = g.evaluate("[!!craft.me, !!craft.foe, FRONT.S.t]"); t0 = time.time()
        if k in PAR: g.evaluate(f"(document.getElementById('{PAR[k]}').click(), 0)"); g.wait_for_timeout(60)
        g.evaluate(f"(document.getElementById('{k}').click(), 0)")
        try: g.wait_for_function(GOAL[k], timeout=60000); ok = 1
        except Exception: ok = 0; BAD.append(k)
        t1 = time.time() - t0; g.wait_for_timeout(1200); s = g.evaluate("({ mode, page, on: coverOn, hour: hourNow, me: craft.me?.id, foe: craft.foe?.id, star: !!craft.star?.root?.visible })"); g.screenshot(path=f'{OUT}early_{k}.jpg', type='jpeg', quality=80); note(k, '들어감' if ok else '못 들어감', f'{t1:.1f}초', '누를 때', a, json.dumps(s), errs[:3]); BAD.extend(errs); c.close()
    b.close()
done(BAD)
