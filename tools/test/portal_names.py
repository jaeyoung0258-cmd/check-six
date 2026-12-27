"""ポータル版の全ての画面の文字を集めて、実際の名前が残っていないか調べる  python3 portal_names.py <en|ko|ja>"""
import os, re, sys, json
os.environ.setdefault('Q', '?portal')
from lab import *; from scenes import *; from look import *
lang = sys.argv[1] if len(sys.argv) > 1 else 'en'
R = re.compile(r"\bF-?\d|MiG|미그|ミグ|Yak|야크|ヤク|\bIl-?\d|Su-?\d|KF-?\d|FA-?\d|KA-?\d|T-50|A-37|A-5\b|Mustang|머스탱|Sabre|세이버|세이버|Phantom|팬텀|Eagle|이글|Falcon|팰컨|\bTiger II|Fishbed|Fulcrum|Flogger|Farmer|Fagot|Fresco|Fitter|Fantan|Frogfoot|Beast|Lightning|Boramae|보라매|AIM|Sidewinder|사이드와인더|Sparrow|AMRAAM|Aphid|Atoll|Archer|\bR-\d|Korea|한국|대한민국|북한|韓国|Soviet|소련|ソ連|Russia|America|미국|미군|USAF|\bROK\b|공군|NATO|Lockheed|Boeing|Mikoyan|미코얀|Northrop|McDonnell|General Dynamics|KAI\b|Osan|오산|Seoul|서울|Browning|Vulcan|발칸|GAU|M61|M39|\bM3\b|\bM2\b|NR-|N-37|GSh|Tu-|An-2|B-29|B-52|C-54|RC-|노금석|이웅평", re.I)
L = Lab(800, 450, True, dpr=1, store=STORE, lang={'en': 'en-US', 'ko': 'ko-KR', 'ja': 'ja-JP'}[lang]); spy(L); L.open(); L.wait(500); seen = {}
GET = """() => { const L = []; for (const e of document.querySelectorAll('body *')) { for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim() && !['SCRIPT', 'STYLE'].includes(e.tagName)) L.push(n.data.trim()); for (const a of ['aria-label', 'title', 'alt', 'placeholder']) if (e.hasAttribute(a)) L.push(e.getAttribute(a)); } return [...L, ...SPY.items.map(i => i.s), document.title]; }"""
def see(name, js=None, ms=450):
    if js: L.ev(js); L.wait(ms)
    for t in L.ev(GET): seen.setdefault(t, name)
see('cover')
for t in ('hand', 'look', 'ear', 'log'): see('set_' + t, f"SETUP.open('{t}')")
L.ev('SETUP.close()')
for t in L.ev("(() => { MANUAL.open(); return [...document.querySelectorAll('#mnTabs [data-tab]')].map(b => b.dataset.tab); })()"): see('man_' + t, f"MANUAL.open('{t}')")
L.ev('MANUAL.close()'); see('medals', "openMedals()"); L.ev("shutMedals()"); see('sources', "openSources()"); L.ev("$('srBack').click()")
see('paint', "$('cvPaint').click()", 1500); L.ev("goPage('cover')"); L.wait(300)
ids = L.ev("Object.keys(AIRCRAFT).filter(id => !AIRCRAFT[id].ward)")
for i, id in enumerate(ids): see('specs ' + id, f"SPEC.open('{id}', AIRCRAFT['{id}'].side === 'red' ? 'f16c' : 'mig29')", 250); L.ev("SPEC.close()")
for e in range(5): see(f'ride{e}', f"startRun({e}); 0", 900); L.ev("(() => { if (RU.ride) $('rdGo').click(); })()"); L.wait(1500); see(f'curtain{e}'); L.g.wait_for_function("mode === 'fight' && !RU.busy", timeout=60000); see(f'run{e}', None, 1200); L.ev("pause(true)"); see(f'stop{e}'); L.ev("(() => { pause(false); fight.over = { win: false, how: 'guns', t: 1 }; runEnd(); })()"); see(f'end{e}', None, 900); L.ev('toMenu()'); L.wait(400)
bad = {t: n for t, n in seen.items() if R.search(t)}
print(lang, len(seen), 'texts,', len(bad), 'with real names'); [print('  !!', n, repr(t[:160])) for t, n in bad.items()]; print('errors', L.errs[:5]); json.dump(sorted(seen), open(OUT + f'portal_texts_{lang}.json', 'w'), ensure_ascii=False, indent=0); L.close()
