"""読む間の絵(poster*.webp)と、その後に出る本物の表紙が重なるか。字のある所のずれを px で測る。表紙や絵を撮り直した後に回す
  python3 poster.py [844x390t 1440x900 ...]      t は触る画面。左に本物、右に絵を並べた1枚が pm_*.jpg。1px より大きくずれたら間違い"""
from hands import *
import cv2, numpy as np
SZ = sys.argv[1:] or ['844x390t', '667x375t', '568x320t', '740x360t', '932x430t', '1180x820t', '1440x900', '1920x1080', '820x1180t', '390x844t', '1000x900', '1280x720', '1024x768t', '700x1000']; url = here(); BAD = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS)
    for q in SZ:
        t = q.endswith('t'); w, h = map(int, q.rstrip('t').split('x')); c = b.new_context(viewport={'width': w, 'height': h}, screen={'width': w, 'height': h}, device_scale_factor=1, has_touch=t, is_mobile=t, locale='ko-KR', reduced_motion='reduce'); g = c.new_page(); errs = watch(g, []); g.goto(url, wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000)
        g.evaluate("(FRONT.S.hold = -9, dirty = true, 0)"); g.add_style_tag(content='#cover,#top,#hud,.veil{visibility:hidden!important}#poster{transition:none!important}'); g.wait_for_timeout(2200)
        A = cv2.imdecode(np.frombuffer(g.screenshot(type='png'), np.uint8), 1); src = g.evaluate("(() => { const e = $('poster'); e.style.opacity = 1; return e.currentSrc.split('/').pop().split('?')[0]; })()"); g.wait_for_timeout(300); B = cv2.imdecode(np.frombuffer(g.screenshot(type='png'), np.uint8), 1); look = g.evaluate("({ ...FRONT.look, laid: PAGE.laid, W, H })")
        if look['laid']: A, B = (cv2.rotate(x, cv2.ROTATE_90_CLOCKWISE) for x in (A, B))
        hi, cx, cy = look['hi'], look['cx'], look['cy']; x0, x1, y0, y1 = [int(v) for v in (max(0, cx - .36 * hi), min(look['W'], cx + .30 * hi), max(0, cy - .28 * hi), min(look['H'], cy + .42 * hi))]
        e = [cv2.GaussianBlur(cv2.Canny(x[y0:y1, x0:x1], 60, 160).astype(np.float32), (0, 0), 1.2) for x in (A, B)]; (dx, dy), r = cv2.phaseCorrelate(*e, cv2.createHanningWindow((e[0].shape[1], e[0].shape[0]), cv2.CV_32F))
        note(q, src, '어긋남 %.1f, %.1f (믿음 %.2f)' % (dx, dy, r), '밝기 차 %.1f' % np.abs(A.astype(int) - B.astype(int)).mean()); max(abs(dx), abs(dy)) > 1 and BAD.append(f'{q} {dx:.1f}, {dy:.1f}'); BAD += errs; cv2.imwrite(f'{OUT}pm_{q}.jpg', np.hstack([A, np.full((A.shape[0], 8, 3), 80, np.uint8), B])); c.close()
    b.close()
done(BAD)
