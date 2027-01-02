"""처음 온 사람의 화면을 크기와 언어마다 찍고, 겹치거나 잘린 글을 찾는다
  python3 tools/test/firstlook.py [크기,크기 844x390,568x320n] [ko,en,ja] [key] [tag=이름]
  이름 창 → 다섯 단계(글이 바뀌는 곳마다) → 결과. 크기 뒤의 n 은 노치. 그림은 OUT 의 <이름>_<크기>_<언어>.jpg 에 한 장으로 모은다"""
import sys
from hands import *
Z = next((a for a in sys.argv[1:] if re.fullmatch(r'\d+x\d+n?(,\d+x\d+n?)*', a)), '844x390').split(','); LG = next((a for a in sys.argv[1:] if re.fullmatch(r'(ko|en|ja)(,(ko|en|ja))*', a)), 'ko').split(','); KEY = 'key' in sys.argv; TAG = next((a[4:] for a in sys.argv if a.startswith('tag=')), 'look')
SEEN = "[...document.querySelectorAll('#school, #scSkip, #hold, #eye, #pad>button, #pad>div')].filter(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return !e.hidden && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > .1 && r.width > 4 && e.id !== 'stick'; })"
CHECK = """(() => { const B = %s, out = [], R = B.map(e => [e, PAGE.box(e)]); for (const [e, r] of R) { if (r.left < -1 || r.top < -1 || r.left + r.width > W + 1 || r.top + r.height > H + 1) out.push(e.id + ' 화면 밖'); for (const [f, q] of R) if (e.id < f.id) { const ox = Math.min(r.left + r.width, q.left + q.width) - Math.max(r.left, q.left), oy = Math.min(r.top + r.height, q.top + q.height) - Math.max(r.top, q.top); if (ox > 2 && oy > 2 && (e.id === 'school' || f.id === 'school' || e.id === 'scSkip' || f.id === 'scSkip')) out.push(e.id + '와 ' + f.id + ' 겹침 ' + Math.round(ox) + 'x' + Math.round(oy)); } }
  const p = $('school').lastChild, b = $('school'); if (!b.hidden && p.textContent) { const n = Math.round(p.offsetHeight / parseFloat(getComputedStyle(p).lineHeight)); if (n > 2) out.push('글이 ' + n + '줄'); if (p.scrollWidth > p.clientWidth + 1) out.push('글이 넘침'); } return out; })()""" % SEEN
NAME = """(() => { const out = [], s = PAGE.box($('cvSky')), d = $('mtCall').firstElementChild, r = PAGE.box(d), up = H > W; const box = [s.left - s.width * .40, s.top - s.width * .56, s.left + s.width * .69, s.top + s.width * .40]; if (SCHOOL.BESIDE && !up && box[2] > r.left + 2) out.push('제목이 창에 덮임 ' + Math.round(box[2] - r.left)); if (SCHOOL.BESIDE && up && box[3] > r.top + 2) out.push('제목이 창에 덮임 ' + Math.round(box[3] - r.top)); if (box[0] < -2) out.push('제목이 화면 밖 ' + Math.round(box[0]));
  const c = $('mtCall'); if (c.scrollHeight > c.clientHeight + 1 && !PAGE.turned) out.push('창이 넘침 ' + (c.scrollHeight - c.clientHeight)); for (const e of c.querySelectorAll('button, h2, p')) if (!e.hidden && e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push((e.id || e.textContent) + ' 글이 잘림'); const h = PAGE.box(c.querySelector('h2')), hw = h.left + Math.min(h.width, c.querySelector('h2').textContent.length * 22); if (SCHOOL.BESIDE) for (const e of $('top').querySelectorAll('button')) { const t = PAGE.box(e); if (t.width && Math.min(t.left + t.width, hw) - Math.max(t.left, h.left) > 2 && Math.min(t.top + t.height, h.top + h.height) - Math.max(t.top, h.top) > 2) out.push('위 단추와 창 제목이 겹침'); } return out; })()"""
END = """(() => { const e = $('end'), out = []; for (const q of e.querySelectorAll('button, h2, h1, p, #verdict, #why, #tally span')) { const r = PAGE.box(q), s = getComputedStyle(q); if (!r.width || s.visibility === 'hidden' || q.closest('[hidden]')) continue; if (r.left < -1 || r.left + r.width > W + 1 || r.top + r.height > H + 1) out.push((q.id || q.textContent.slice(0, 12)) + ' 화면 밖'); if (q.scrollWidth > q.clientWidth + 2 && s.display !== 'inline') out.push((q.id || q.textContent.slice(0, 12)) + ' 글이 잘림'); } return out; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); bad = []
    for lg in LG:
        for z in Z:
            w_, h_ = map(int, z.rstrip('n').split('x')); A = Phone(b, size=(w_, h_), first=True, extra=f"localStorage.getItem('dogfight-prefs') || localStorage.setItem('dogfight-prefs', JSON.stringify({{lang:'{lg}'}}));", **({'has_touch': False, 'is_mobile': False} if KEY else {})); g = A.g; files = []; at = f'{z} {lg}'
            if z.endswith('n'): resize(g, z)
            def shot(n): f = f'{OUT}{TAG}_{z}_{lg}_{n}.jpg'; g.screenshot(path=f, type='jpeg', quality=86); files.append(f)
            def see(q, n): L = A.js(q); bad.extend(f'{at} {n}: {x}' for x in L); note(at, n, L or '괜찮음')
            A.until("!$('mtCall').hidden", 30); A.wait(1400); A.js("window.__see = 1; dirty = true; 0"); A.wait(900); shot('0name'); A.js("window.__see = 0; 0"); see(NAME, '이름 창')
            A.js("$('sgGo').click(); 0"); A.until("mode === 'fight' && !!fight?.school", 90); A.wait(200); A.js(CLOCK)
            for n, t, name, do in ((0, 1.3, '조종', ''), (1, 1.0, '사격', ''), (2, 1.5, '추격', ''), (2, .9, '추격2', "$('chase').dispatchEvent(new Event('x')); GRIP.S.chase = 1; SCHOOL.S.st = 0;"), (3, .9, '회피', ''), (3, 2.6, '회피2', ''), (4, 1.2, '실전', '')):
                if name not in ('추격2', '회피2'): A.js(f"SCHOOL.S.busy = false; SCHOOL.start({n}); 0"); g.wait_for_timeout(60)
                if do: A.js(do + ' 0')
                A.js(f"for (let t = 0; t < {t}; t += 1/30) __one(1/30); 0"); g.wait_for_timeout(330); A.js('window.__see = 1; __one(1/60); window.__see = 0; 0'); shot(f'{n}{name}'); see(CHECK, name)
            A.js("fight.foe.alive = false; fight.foe.why = 'fire'; for (let i = 0; i < 400 && mode === 'fight'; i++) __one(1/30); 0"); [(A.js("for (let i = 0; i < 20; i++) __one(1/30); 0"), g.wait_for_timeout(260)) for _ in range(5)]; A.js('window.__see = 1; __one(1/60); window.__see = 0; 0'); shot('end'); see(END, '결과')
            E = [e for e in A.errs if 'ERR_' not in e and 'WebSocket' not in e]; bad += [f'{at} {e[:160]}' for e in E + A.bad]; note(sheet(files, f'{OUT}{TAG}_{z}_{lg}.jpg', cols=3, width=min(640, w_), names=None)); g.context.close()
    b.close(); done(bad)
