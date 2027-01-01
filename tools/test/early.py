"""表紙が開いた瞬間に押しても、見せる飛行が終わる前に、どの画面へも入れるか
  python3 early.py [cvDuty cvMulti versus duo cvFree cvTrain cvMedal cvPaint cvManual set cvRun cvDaily]
  versus と duo は、맞대결の一覧を開いて、すぐ 1대1か동반 출격を押す。cvRun と cvDaily は隠してあるが、?run で出るので見ておく"""
from hands import *
url = here(); BAD = []; ROW = {'versus': 0, 'duo': -1}
GOAL = {'cvDuty': "typeof FIFTY !== 'undefined' && FIFTY && document.body.classList.contains('ready')", 'cvMulti': "!$('rooms').hidden && $('rmList').children.length > 0", 'versus': "page === 'meet' && !MEET.own.duo", 'duo': "page === 'meet' && !!MEET.own.duo", 'cvFree': "page === 'free' && !!craft.me", 'cvTrain': "mode === 'drill'", 'cvMedal': "page === 'medal'", 'cvPaint': "page === 'paint'", 'cvManual': "[...document.querySelectorAll('.full')].some(e => e.getClientRects().length > 0)", 'set': "[...document.querySelectorAll('.full')].some(e => e.getClientRects().length > 0)", 'cvRun': "mode === 'fight' && fight.t > .3", 'cvDaily': "mode === 'fight' && fight.t > .3"}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS)
    for k in (sys.argv[1:] or GOAL):
        c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul'); c.add_init_script("localStorage.getItem('dogfight-prefs') || localStorage.setItem('dogfight-prefs', JSON.stringify({ gfx: '0' }))"); g = c.new_page(); errs = watch(g, [])
        g.goto(url, wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); a = g.evaluate("[!!craft.me, !!craft.foe, FRONT.S.t]"); t0 = time.time()
        g.evaluate(f"(document.getElementById('{'cvMulti' if k in ROW else k}').click(), 0)")
        if k in ROW: g.wait_for_timeout(60); g.evaluate(f"(document.querySelector('#rmModes [data-v=\"{ROW[k]}\"]').click(), 0)")
        try: g.wait_for_function(GOAL[k], timeout=60000); ok = 1
        except Exception: ok = 0; BAD.append(k)
        t1 = time.time() - t0; g.wait_for_timeout(1200); s = g.evaluate("({ mode, page, on: coverOn, hour: hourNow, me: craft.me?.id, foe: craft.foe?.id, star: !!craft.star?.root?.visible })"); g.screenshot(path=f'{OUT}early_{k}.jpg', type='jpeg', quality=80); note(k, '들어감' if ok else '못 들어감', f'{t1:.1f}초', '누를 때', a, json.dumps(s), errs[:3]); BAD.extend(errs); c.close()
    b.close()
done(BAD)
