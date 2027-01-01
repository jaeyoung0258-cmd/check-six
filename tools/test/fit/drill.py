"""訓練の一覧で、字がはみ出したり重なったり、釦が隠れたりしないか。3つの言葉、11の大きさ
  python3 fit/drill.py      だめな所は tfit_*.jpg"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from hands import *
CHECK = """(() => { const out = [], R = e => PAGE.box(e), ids = ['dzTop', 'dzView', 'dzText', 'dzBar', 'dzNotes', 'dzFoot'], [top, view, tx, bar, notes, foot] = ids.map(i => R($(i))); const wide = notes.left > 40;
  if (view.height < 90) out.push('그림 자리가 낮음 ' + Math.round(view.height)); if (top.bottom > view.top + 1 || tx.top < view.bottom - 1 || bar.top < tx.bottom - 1) out.push('줄이 겹침'); if (bar.bottom > H + 1 && wide) out.push('막대가 화면 밖 ' + Math.round(bar.bottom - H)); if (foot.bottom > H + 1) out.push('단추가 화면 밖'); if (notes.right > W + 1) out.push('오른쪽 화면 밖');
  for (const e of [...document.querySelectorAll('#dzKind button, #dzFoot button, #dzCond, #dzCond b, #dzBack')]) { if (e.hidden || !e.offsetWidth) continue; if (e.scrollWidth > e.clientWidth + 1) out.push('넘침 ' + e.textContent.slice(0, 20) + ' ' + (e.scrollWidth - e.clientWidth)); const r = R(e); if (r.right > (wide && $('dzTop').contains(e) ? notes.left : W) + 1) out.push('자리를 벗어남 ' + e.textContent.slice(0, 20)); const q = e.getBoundingClientRect(), h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (e.tagName === 'BUTTON' && !(h && (e.contains(h) || h.contains(e)))) out.push('가려짐 ' + e.textContent.slice(0, 20)); }
  if (tx.right > notes.left + 1 && wide) out.push('이름이 오른쪽 열과 겹침'); if ($('dzText').scrollWidth > $('dzText').clientWidth + 1) out.push('이름 넘침'); return { out, view: [view.width, view.height].map(Math.round), top: Math.round(top.height), col: Math.round(notes.width) }; })()"""
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS)
    for lang in ('ko-KR', 'en-US', 'ja-JP'):
        for SZ in (['844x390n', '667x375', '568x320', '740x360', '932x430n', '390x844'], ['1180x820', '820x1180', '1440x900', '1920x1080', '1024x600']):
            w0, h0 = map(int, SZ[0].rstrip('n').split('x')); c = b.new_context(viewport={'width': w0, 'height': h0}, screen={'width': w0, 'height': h0}, device_scale_factor=1, has_touch=w0 < 1200, is_mobile=w0 < 1200, locale=lang); g = c.new_page(); E = watch(g, [], loads=False)
            g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function(READY, timeout=240000); g.evaluate(DARK); g.evaluate("$('cvTrain').click(); 0"); g.wait_for_function("mode === 'drill' && !$('drill').hidden", timeout=60000); g.wait_for_timeout(600)
            for kind in ('solo', 'pair'):
                g.evaluate(f"document.querySelector('#dzKind [data-v={kind}]').click(); 0"); g.wait_for_timeout(700); n_ = g.evaluate("[...document.querySelectorAll('#dzList button[data-id]:enabled')].map(b => b.dataset.id)"); g.evaluate("""(async () => { let best = '', w = 0; for (const b of document.querySelectorAll('#dzList button[data-id]:enabled')) { const t = b.querySelector('b').textContent.length; if (t > w) { w = t; best = b.dataset.id; } } showCase(best); })(); 0"""); g.wait_for_timeout(400)
                for z in SZ:
                    n = z.endswith('n'); w, h = map(int, z.rstrip('n').split('x')); g.set_viewport_size({'width': w, 'height': h}); g.evaluate(f"document.documentElement.style.cssText = document.documentElement.style.cssText.replace(/--s[lrb]:[^;]*;?/g, '') + {json.dumps(';--sl:47px;--sr:47px;--sb:21px' if n else '')}; window.dispatchEvent(new Event('resize')); 0"); g.wait_for_timeout(250); q = g.evaluate(CHECK); bad += [f'{lang[:2]} {kind} {z} {t}' for t in q['out']]; note(lang[:2], kind, z, q['view'], 'top', q['top'], 'col', q['col'], q['out'] or 'ok') if q['out'] or kind == 'solo' else None
                    if q['out'] or z in ('568x320', '820x1180', '667x375') and kind == 'pair' and lang == 'en-US': g.evaluate('window.__see = 1; dirty = true; 0'); g.wait_for_timeout(900); g.screenshot(path=f'{OUT}tfit_{lang[:2]}_{kind}_{z}.jpg', type='jpeg', quality=84); g.evaluate('window.__see = 0; 0')
                g.set_viewport_size({'width': w0, 'height': h0})
            bad += E; c.close()
    b.close()
done(bad)
