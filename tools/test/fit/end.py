"""結果の画面で、字がはみ出さないか、釦が隠れず押せるか
  python3 fit/end.py [ko-KR,en-US,ja-JP] [844x390n,667x375,...] [win,run]      大きさの n は iPhone の欠けた角。だめな所は fit_*.jpg"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from hands import *
LANGS = (sys.argv[1] if len(sys.argv) > 1 else 'ko-KR,en-US,ja-JP').split(','); SIZES = (sys.argv[2] if len(sys.argv) > 2 else '844x390n,667x375,568x320,740x360,932x430n,390x844,820x1180,1180x820,1440x900,1920x1080').split(',')
KIND = sys.argv[3] if len(sys.argv) > 3 else 'win,run'
CHECK = r"""(() => { const out = [], R = e => PAGE.box(e), show = e => e && !e.hidden && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden'; const Wd = W, Hd = H;
  const parts = ['enTop', 'why', 'enRoad', 'extras', 'track', 'tally', 'homeTip', 'act', 'act2'].map($).filter(show); const side = ['track', 'tally', 'homeTip', 'act', 'act2'].map($).filter(show);
  for (const e of parts) { const r = R(e); if (r.width < 1 || r.height < 1) continue; if (r.left < -1 || r.right > Wd + 1 || r.top < -1 || r.bottom > Hd + 1) out.push(`${e.id} 화면 밖 ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`); if (e.scrollWidth > e.clientWidth + 1 && e.id !== 'track') out.push(`${e.id} 옆으로 넘침 ${e.scrollWidth - e.clientWidth}`); }
  for (let i = 1; i < side.length; i++) { const a = R(side[i - 1]), b = R(side[i]); if (b.top < a.bottom - 1) out.push(`${side[i - 1].id}와 ${side[i].id} 겹침 ${Math.round(a.bottom - b.top)}`); }
  const s = R($('enSay')), q = R($('enSide')); if (!(s.right <= q.left + 1 || s.bottom <= q.top + 1)) out.push('왼쪽 글과 오른쪽 열이 겹침'); if ($('enSay').scrollHeight > $('enSay').clientHeight + 1) out.push('왼쪽 글이 넘침 ' + ($('enSay').scrollHeight - $('enSay').clientHeight)); { const tops = ['enTop', 'enMark', 'why'].map($).filter(show).map(e => R(e).top), over = s.top - Math.min(...tops); if (over > 1) out.push('왼쪽 글 위가 잘림 ' + Math.round(over)); }
  for (const e of $('tally').children) if (!e.hidden && e.scrollWidth > e.clientWidth + 1) out.push('표 줄 넘침 ' + e.textContent);
  for (const b of document.querySelectorAll('#end button')) { if (!show(b)) continue; if (b.scrollWidth > b.clientWidth + 1) out.push(`${b.id || b.textContent} 글 넘침 ${b.scrollWidth - b.clientWidth}`); const r = b.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(h && (h === b || b.contains(h)))) out.push(`${b.id || b.textContent} 가려짐`); const r2 = R(b); if (r2.height < 40) out.push(`${b.id || b.textContent} 낮음 ${Math.round(r2.height)}`); }
  const st = R($('enStage')); return { out, stage: [Math.round(st.width), Math.round(st.height)], track: Math.round(R($('track')).height), say: Math.round(s.height) }; })()"""
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS)
    for lang in LANGS:
        w0, h0 = map(int, SIZES[0].rstrip('n').split('x')); c = b.new_context(viewport={'width': w0, 'height': h0}, screen={'width': w0, 'height': h0}, device_scale_factor=1, has_touch=w0 < 1300, is_mobile=w0 < 1300, locale=lang, timezone_id='Asia/Seoul'); g = c.new_page(); E = watch(g, [], loads=False)
        g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function(READY, timeout=240000); g.evaluate(DARK)
        for kind in KIND.split(','):
            if kind == 'win':
                g.evaluate("Object.assign(prefs, { me: 'f15k', foe: 'mig29', size: '2x4', skill: 'vet', goal: 'air', help: true }); goPage('free'); FREE.place(0); 0"); g.wait_for_function("craft.me?.id === 'f15k' && craft.foe?.id === 'mig29' && !$('hgGo').disabled", timeout=60000); g.wait_for_timeout(900); g.evaluate("$('hgGo').click(); 0"); g.wait_for_function("mode === 'fight'", timeout=60000); g.evaluate("(() => { const w = fight; for (let i = 0; i < 360 && !w.over; i++) { w.me.hp = Math.max(w.me.hp, 45); advance(1 / 60); } })(); 0"); g.evaluate(WIN)
            else:
                g.evaluate("goPage('cover'); RUNLOG.best = 900; startRun(3); 0"); g.wait_for_function("mode === 'fight' && !!fight.run && !RU.busy || !$('hang').hidden && RU.pick && !$('hgGo').disabled", timeout=90000); g.wait_for_timeout(600); g.evaluate("mode === 'fight' && !RU.pick ? 0 : ($('hgGo').click(), 0)"); g.wait_for_function("mode === 'fight' && !!fight.run && !RU.busy && !RU.pick", timeout=90000); g.wait_for_timeout(900); g.evaluate("(() => { const R = fight.run; R.score = 128455; R.kills = 31; R.wave = 2; R.no = 14; R.best = 6; R.order = Object.keys(CARD_TEXT).slice(0, 9); R.time = 1214; })(); 0"); g.evaluate(LOSE)
            g.wait_for_function("mode === 'end' && FINALE.S.st === 2 && PICK.T.ride > 1.5", timeout=120000)
            for z in SIZES:
                n = z.endswith('n'); w, h = map(int, z.rstrip('n').split('x')); g.set_viewport_size({'width': w, 'height': h}); g.evaluate(f"document.documentElement.style.cssText = document.documentElement.style.cssText.replace(/--s[lrb]:[^;]*;?/g, '') + {json.dumps(';--sl:47px;--sr:47px;--sb:21px' if n else '')}; window.dispatchEvent(new Event('resize')); 0"); g.wait_for_timeout(700); q = g.evaluate(CHECK)
                bad += [f'{lang[:2]} {kind} {z} {t}' for t in q['out']]
                note(lang[:2], kind, z, 'laid' if g.evaluate('PAGE.laid') else '', q['stage'], 'track', q['track'], 'say', q['say'], q['out'] or 'ok')
                if q['out'] or z in ('844x390n', '568x320'): g.evaluate('window.__see = 1; dirty = true; 0'); g.wait_for_timeout(900); g.screenshot(path=f'{OUT}fit_{lang[:2]}_{kind}_{z}.jpg', type='jpeg', quality=84); g.evaluate('window.__see = 0; 0')
            g.set_viewport_size({'width': w0, 'height': h0}); g.wait_for_timeout(300); g.evaluate("toMenu(); 0"); g.wait_for_timeout(900)
        bad += E; c.close()
    b.close()
done(bad)
