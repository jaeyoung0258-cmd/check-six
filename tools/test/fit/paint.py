"""塗装の画面で、字がはみ出したり、釦が隠れたり低すぎたりしないか。3つの言葉、11の大きさ
  python3 fit/paint.py      だめな所は dfit_*.jpg"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from hands import *
STORE = {'dogfight-paint': {'got': {'six': 1, 'tiger': 1, 'mirror': 1}, 'seen': {'six': 1}}}
CHECK = """(() => { const out = [], R = e => PAGE.box(e), L = $('ptList'); if (L.scrollWidth > L.clientWidth + 1) out.push('줄이 넘침 ' + (L.scrollWidth - L.clientWidth)); const t = R($('ptText')), l = R(L), h = R($('ptHome')); if (t.bottom > l.top + 1) out.push('글과 줄이 겹침'); if (t.top < h.bottom - 1) out.push('글과 뒤로 단추가 겹침'); if (l.bottom > H + 1 || l.right > W + 1 || l.left < -1) out.push('화면 밖'); if ($('ptText').scrollWidth > $('ptText').clientWidth + 1) out.push('글 넘침'); for (const b of L.children) { if (b.hidden) continue; const q = b.querySelector('b'), r = b.getBoundingClientRect(), m = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (q.scrollWidth > q.clientWidth + 1) out.push('이름 잘림 ' + q.textContent); if (R(b).height < 44) out.push('낮음 ' + R(b).height); if (!b.contains(m) && L.scrollWidth <= L.clientWidth) out.push('가려짐 ' + q.textContent); } const s = R($('ptStage')); return { out, stage: [s.left, s.top, s.width, s.height].map(Math.round), text: Math.round(t.height), card: Math.round(R(L.children[0]).width) }; })()"""
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS)
    for lang in ('ko-KR', 'en-US', 'ja-JP'):
        for SZ in (['844x390n', '667x375', '568x320', '740x360', '932x430n', '390x844'], ['1180x820', '820x1180', '1440x900', '1920x1080', '1024x600']):
            w0, h0 = map(int, SZ[0].rstrip('n').split('x')); c = b.new_context(viewport={'width': w0, 'height': h0}, screen={'width': w0, 'height': h0}, device_scale_factor=1, has_touch=w0 < 1200, is_mobile=w0 < 1200, locale=lang); c.add_init_script(keep(STORE)); g = c.new_page(); E = watch(g, [], loads=False)
            g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function(READY, timeout=240000); g.evaluate("(() => { const r = renderer.render.bind(renderer); window.__see = 1; let n = 0; renderer.render = (...a) => window.__see || renderer.getRenderTarget() ? r(...a) : undefined; })(); 0"); g.locator('#cvPaint').click(); g.wait_for_function("page === 'paint' && PICK.S.step === 'coat'", timeout=60000)
            for k in ('gold', 'night'):
                g.evaluate(f"document.querySelector('#ptList [data-id={k}]').click(); 0")
                for z in SZ:
                    n = z.endswith('n'); w, h = map(int, z.rstrip('n').split('x')); g.set_viewport_size({'width': w, 'height': h}); g.evaluate(f"document.documentElement.style.cssText = document.documentElement.style.cssText.replace(/--s[lrb]:[^;]*;?/g, '') + {json.dumps(';--sl:47px;--sr:47px;--sb:21px' if n else '')}; window.dispatchEvent(new Event('resize')); 0"); g.wait_for_timeout(250); q = g.evaluate(CHECK); bad += [f'{lang[:2]} {k} {z} {t}' for t in q['out']]; note(lang[:2], k, z, q['stage'], 'text', q['text'], 'card', q['card'], q['out'] or 'ok') if k == 'night' or q['out'] else None
                    if q['out'] or z in ('568x320', '390x844', '820x1180') and k == 'night' and lang == 'en-US': g.wait_for_timeout(1500); g.screenshot(path=f'{OUT}dfit_{lang[:2]}_{z}.jpg', type='jpeg', quality=84)
            bad += E; c.close()
    b.close()
done(bad)
