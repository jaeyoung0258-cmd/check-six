"""勲章の画面で、字と一覧がはみ出したり重なったりしないか。3つの言葉、11の大きさ
  python3 fit/medal.py      だめな所は mfit_*.jpg"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from hands import *
T = 1766900000000; STORE = {'dogfight-medals': {'got': {k: T + i * 86400000 for i, k in enumerate(['first', 'ace', 'near', 'face', 'low', 'clean', 'fox'])}}, 'dogfight-run': {'best': 18430, 'no': 11, 'era': 2, 'kills': 17, 'runs': 9}}; bad = []
CHECK = """(() => { const out = [], R = e => PAGE.box(e), st = R($('mdStage')), tx = R($('mdText')), sd = R($('medals').querySelector('.sc')), bk = R($('mdBack')), ct = R($('mdCount')); if (tx.bottom > H + 1) out.push('글이 화면 밖'); if (tx.top < st.bottom - 1) out.push('글과 무대가 겹침'); if (sd.right > W + 1 || sd.bottom > H + 1) out.push('목록이 화면 밖'); if (tx.right > sd.left + 1 && sd.left > 40) out.push('글과 목록이 겹침'); if ($('mdText').scrollWidth > $('mdText').clientWidth + 1) out.push('글 넘침'); if (ct.left < bk.right - 8) out.push('수가 제목과 겹침'); const B = [...document.querySelectorAll('#mdList button')], b = R(B[0]); if (b.width < 44) out.push('작음 ' + b.width); const s = $('medals').querySelector('.sc'); if (s.scrollWidth > s.clientWidth + 1) out.push('목록 옆으로 넘침 ' + (s.scrollWidth - s.clientWidth)); const O = MEDPAGE.S.cur; return { out, stage: [st.width, st.height].map(Math.round), text: Math.round(tx.height), cell: [b.width, b.height].map(Math.round), cols: B.filter(q => q.offsetTop === B[0].offsetTop).length }; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS)
    for lang in ('ko-KR', 'en-US', 'ja-JP'):
        for SZ in (['844x390n', '667x375', '568x320', '740x360', '932x430n', '390x844'], ['1180x820', '820x1180', '1440x900', '1920x1080', '1024x600']):
            w0, h0 = map(int, SZ[0].rstrip('n').split('x')); c = b.new_context(viewport={'width': w0, 'height': h0}, screen={'width': w0, 'height': h0}, device_scale_factor=1, has_touch=w0 < 1200, is_mobile=w0 < 1200, locale=lang); c.add_init_script(keep(STORE)); g = c.new_page(); E = watch(g, [], loads=False)
            g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function(READY, timeout=240000); g.evaluate(DARK); g.evaluate("$('cvMedal').click(); 0"); g.wait_for_function("page === 'medal' && MEDPAGE.S.cur?.ready", timeout=60000)
            long_ = g.evaluate("medalList().sort((a, b) => MEDALS[b][1].length - MEDALS[a][1].length)[0]")
            for k in (long_, 'thirty'):
                g.evaluate(f"MEDPAGE.hang('{k}'); 0"); g.wait_for_function("MEDPAGE.S.cur?.ready && MEDPAGE.S.t > 1.4 && !MEDPAGE.S.old", timeout=60000)
                for z in SZ:
                    n = z.endswith('n'); w, h = map(int, z.rstrip('n').split('x')); g.set_viewport_size({'width': w, 'height': h}); g.evaluate(f"document.documentElement.style.cssText = document.documentElement.style.cssText.replace(/--s[lrb]:[^;]*;?/g, '') + {json.dumps(';--sl:47px;--sr:47px;--sb:21px' if n else '')}; window.dispatchEvent(new Event('resize')); 0"); g.wait_for_timeout(300); q = g.evaluate(CHECK); bad += [f'{lang[:2]} {k} {z} {t}' for t in q['out']]; note(lang[:2], k, z, q['stage'], 'text', q['text'], 'cell', q['cell'], 'cols', q['cols'], q['out'] or 'ok') if q['out'] or k != 'thirty' else None
                    if q['out'] or lang == 'en-US' and k != 'thirty' and z in ('568x320', '820x1180', '1440x900', '667x375', '1180x820'): g.evaluate('window.__see = 1; dirty = true; 0'); g.wait_for_timeout(900); g.screenshot(path=f'{OUT}mfit_{lang[:2]}_{z}.jpg', type='jpeg', quality=84); g.evaluate('window.__see = 0; 0')
            bad += E; c.close()
    b.close()
done(bad)
