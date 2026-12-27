"""使われ方の数え上げ(stat.js)が、いつ何を送るかを見る。実際には送らず、送ろうとした番地を書き出す  python3 count.py"""
import re, sys, time, urllib.parse
from lab import *
L = Lab(836, 470, False, 1); g = L.page(); got = []; t0 = time.time()
g.add_init_script("Object.defineProperty(window, 'COUNT', { get: () => 'test-only', set() {} }); let hid_ = false; Object.defineProperty(document, 'hidden', { get: () => hid_ }); window.HIDE = v => { hid_ = v; document.dispatchEvent(new Event('visibilitychange')); };")
def take(r):
    q = urllib.parse.parse_qs(urllib.parse.urlparse(r.request.url).query); got.append((round(time.time() - t0, 1), q['p'][0], q['t'][0], sorted(q), {k: v for k, v in r.request.headers.items() if k in ('cookie', 'referer')})); r.fulfill(body='', status=200)
g.route('https://test-only.goatcounter.com/**', take); g.goto(L.url, wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')", timeout=120000); L.wait(800)
L.ev("HIDE(true)"); L.wait(300); L.ev("HIDE(false)"); L.wait(600); L.ev("$('cvRun').click()"); g.wait_for_function("mode === 'fight'", timeout=60000); g.keyboard.down('ShiftLeft'); g.keyboard.down('Space'); t = time.time()
while time.time() - t < 75 and not L.ev("fight?.run && fight.run.no > 1"):
    if L.ev("!!RU.pick"): g.keyboard.up('Space'); L.wait(300); L.ev("HIDE(true); HIDE(false)"); g.keyboard.press('Digit1'); L.wait(500); g.keyboard.down('Space')
    L.wait(400)
L.ev("STAT('dry')"); L.wait(500); L.ev("(() => { Object.assign(fight.run, { era: 1, wave: 0, no: 4 }); STAT(`era-${eraOf(fight.run).year}`); })()"); L.wait(500); L.ev("HIDE(true)"); L.wait(1500)
for q in got: print(q)
print('errors', L.errs[:4]); L.close()
