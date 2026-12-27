"""まとめた版の動きが、元の ?portal と1コマも違わないか。同じ種・同じ操作で連続出撃を飛ばし、途中の値を比べる
  PEEK=1 python3 ../portal.py plain && python3 portal_same.py [時代…]"""
import hashlib, json, os, sys, threading, http.server, socketserver
os.environ['Q'] = '?portal'
from lab import *
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.realpath(__file__)))); ERAS_ = [int(a) for a in sys.argv[1:]] or [0, 1, 2, 3, 4]
class Hd(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT + '/dist/plain', **k)
    def log_message(s, *a): pass
class Sv(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True
sv = Sv(('127.0.0.1', 0), Hd); threading.Thread(target=sv.serve_forever, daemon=True).start()
RUN = r"""(async (era, fire) => {
  const nap = ms => new Promise(r => setTimeout(r, ms)), roll = s => () => (s = (s * 16807) % 2147483647) / 2147483647, out = []; window.requestAnimationFrame = () => 0; renderer.render = () => {}; let T = performance.now(); const step = () => { T += 1000 / 30; tick(T); };
  Math.random = roll(4242 + era); const b0 = begin; begin = w => { Math.random = roll(99 + era); return b0(w); };
  startRun(era); let g = 0; while (!(mode === 'fight' && fight?.run) && g++ < 1500) { step(); if (RU.ride && g % 10 === 0) $('rdGo').click(); await nap(20); } while (RU.busy) await nap(20);
  const key = (t, c) => dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true })); key('keydown', 'ShiftLeft'); if (fire) key('keydown', 'Space');
  for (let i = 0; i < 30 * 45; i++) { step(); if (i % 90 === 0) { const w = fight; out.push([w.t.toFixed(3), w.run.score, w.me.ammo, w.me.hp.toFixed(2), ...w.all.flatMap(o => [o.pos.map(v => v.toFixed(2)).join('/'), o.alive ? 1 : 0])].join(' ')); } if (RU.pick || w_end()) break; if (i % 60 === 0) await nap(0); }
  function w_end() { return mode !== 'fight'; } key('keyup', 'Space'); key('keyup', 'ShiftLeft'); return [fight.them.map(o => AIRCRAFT[o.type].name).join(), ...out];
})"""
def go(url, peek, era, fire):
    L = Lab(836, 470, False, 1, lang='en-US', url=url, store={'dogfight-run': {'runs': 3}}); L.open(); L.wait(400); js = f'{RUN}({era}, {fire})'; r = L.g.evaluate('s => PEEK(s)', js) if peek else L.g.evaluate(js); e = L.errs[:3]; L.close(); return r, e
bad = 0
for era, fire in [(e, f) for e in ERAS_ for f in (1, 0)]:      # 撃ち続ける時と、撃たずに追うだけの時(45秒いっぱい)
    a, ea = go(URL, False, era, fire); b, eb = go(f'http://127.0.0.1:{sv.server_address[1]}/index.html', True, era, fire); same = a == b; bad += not same
    print('時代', era, '撃つ' if fire else '撃たない', a[0], 'コマ', len(a) - 1, '一致' if same else '違う', ea, eb)
    if not same: k = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b))); print('   元 ', a[k][:220] if k < len(a) else '-'); print('   束 ', b[k][:220] if k < len(b) else '-')
print('違い', bad)
