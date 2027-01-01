import sys
from lab import *; from scenes import *; from look import *
lang = sys.argv[1]; W, H, touch = {'phone': (800, 450, True), 'tab': (1080, 810, True), 'pc': (1280, 720, False), 'small': (667, 375, True), 'poki': (836, 470, False), 'poki0': (640, 360, True)}[sys.argv[2]]; small = float(sys.argv[3]) if len(sys.argv) > 3 else 0
L = Lab(W, H, touch, dpr=1, store=STORE, lang={'en': 'en-US', 'ko': 'ko-KR', 'ja': 'ja-JP'}[lang]); spy(L); L.open(); L.wait(500); B = []; n = f'{lang}_{sys.argv[2]}_'
def see(name, js=None, ms=450, **k):
    if js: L.ev(js); L.wait(ms)
    B.extend(check(L, n + name, lang, small, **k))
see('cover'); see('cover_solo', "openDeck('solo')", 500); see('cover_multi', "openDeck('multi')", 500); see('rooms', 'ROOMS.open()', 700); see('rooms_link', "$('rmWho').lastChild.click(); 0", 200); L.ev('ROOMS.shut()'); L.ev("openDeck('main')"); L.wait(300)
for t in ('hand', 'look', 'ear', 'log'): see('set_' + t, f"SETUP.open('{t}')"); 
L.ev('SETUP.close()')
for t in L.ev("(() => { MANUAL.open(); return [...document.querySelectorAll('#mnTabs [data-tab]')].map(b => b.dataset.tab); })()"): see('man_' + t, f"MANUAL.open('{t}')")
L.ev('MANUAL.close()')
see('medals', "openMedals()"); L.ev("shutMedals()")
see('sources', "openSources()"); L.ev("$('srBack').click()")
see('paint', "$('cvPaint').click()", 1500); L.ev("goPage('cover')"); L.wait(300)
see('specs', "SPEC.open('f5e', 'mig21')", 500); L.ev("SPEC.close()")
if not L.ev('LITE'):      # 포털판에는 없는 화면
    for g in ('air', 'convoy', 'boats', 'flak', 'bridge'): see('free_' + g, f"goPage('free'); setPref('goal', '{g}')" if g == 'air' else f"setPref('goal', '{g}')", 1200)
    see('keep', "goPage('cover'); KEEPER.move()", 500); L.ev("KEEPER.shut?.()"); see('home', "KEEPER.add()", 400); L.ev("KEEPER.shut?.()")
tell(B); print('errors', L.errs[:8]); L.close()
