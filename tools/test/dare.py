"""도전 링크。보내는 글と、開いた時の動きを見る  python3 dare.py"""
import sys
from lab import *
L = Lab(800, 450, True, 1); L.open(); L.wait(300); d = L.ev('DAILY.today()'); y = L.ev("(() => { const t = new Date(Date.now() - 3 * 864e5); return t.getFullYear() * 1e4 + (t.getMonth() + 1) * 100 + t.getDate(); })()")
def fly(L): L.g.wait_for_function("mode === 'fight' && !RU.busy", timeout=90000); L.wait(1500)
def fall(L): L.ev("(() => { fight.me.hp = 0; })()"); L.g.wait_for_function("mode === 'end'", timeout=90000); L.wait(1300)
print('読み方', L.ev(f"[DARE.read('#dare={d}-18430'), DARE.read('#dare=20261345-10'), DARE.read('#dare=20200101-10'), DARE.read('#dare=20991231-5'), DARE.read('#dare={d}-0')]"))
L.ev("$('cvDaily').click()"); fly(L); L.ev("fight.run.score = 4321"); fall(L); print('보낼 글:'); print(L.ev("(() => { const F = navigator.clipboard; let s = ''; return fight && ((() => { const w = SNAP; return null; })(), null); })()") or ''); print(L.ev("DARE.link(fight.run.daily, fight.run.score)"), '오늘 기록', L.ev("JSON.stringify(DAILY.LOG)")); print(L.errs[:3]); L.close()
for name, h, s in (('오늘', f'#dare={d}-2500', d), ('사흘 전', f'#dare={y}-2500', y)):
    L = Lab(800, 450, True, 1, store={'dogfight-daily': {'d': d, 'best': 4321, 'no': 1, 'kills': 2, 'tries': 1, 'streak': 3, 'last': d}, 'dogfight-daily-spot': {'v': 1}}); L.open(hash=h); L.shot(f'dare_{s}_0'); fly(L); L.g.wait_for_function("view.open < .05", timeout=60000); L.wait(600); L.shot(f'dare_{s}_1'); print(name, L.ev("[fight.run.daily, fight.run.dare, fight.run.twist, eraOf(fight.run).year, location.hash, DARE.S.on]"))
    L.ev("fight.run.score = 2600"); L.wait(2200); L.shot(f'dare_{s}_2'); print('  넘음', L.ev('fight.run.beat')); fall(L); L.shot(f'dare_{s}_3'); print('  끝', L.ev("[$('enMark').textContent, JSON.stringify(DAILY.LOG)]")); print('  ', L.errs[:3]); L.close()
