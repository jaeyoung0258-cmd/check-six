"""飛行日誌の版(?log)が間違いなく動くか。雲の中も飛ばす
  python3 diary.py      絵は diary_*.jpg"""
from hands import *
url = here(); BAD = []; n = 0
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS)
    for q in ('?log&raw=1', '?log&raw=7', '?log'):
        c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul'); g = c.new_page(); errs = watch(g, [], loads=False); g.goto(url + q, wait_until='domcontentloaded'); g.wait_for_function(READY, timeout=240000); g.wait_for_timeout(9000)
        note(q, g.evaluate("[mode, TALE, SLIM, fight ? fight.t.toFixed(1) : 0, WX.S.name]"), errs[:4])
        if g.evaluate("mode === 'fight' && !!fight"):
            note(g.evaluate("(() => { const w = fight; let best = null; for (let i = 0; i < 700; i++) { const p = [(Math.random() - .5) * 16000, 1300 + Math.random() * 1300, (Math.random() - .5) * 16000], c = Math.min(inCloud(p), inCloud(add(p, [70, 0, 0])), inCloud(add(p, [-70, 0, 0])), inCloud(add(p, [0, 0, 70])), inCloud(add(p, [0, 0, -70]))); if (!best || c > best[0]) best = [c, p]; } w.me.pos = best[1]; return best; })()")); g.wait_for_timeout(5000)
        g.evaluate("mode === 'fight' && !!fight") or BAD.append(q + ' 날지 않음'); g.screenshot(path=f'{OUT}diary_{n}.jpg', type='jpeg', quality=86); n += 1; note(q, '끝', errs[:4]); BAD.extend(errs); c.close()
    b.close()
done(BAD)
