"""1950년대 편이 읽는 파일을 모두 적는다. python3 files.py > ../../preview_1950.txt 는 하지 말고, 나온 것을 보고 옮긴다"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); os.environ.setdefault('CS_OUT', '/home/claude/work/out/')
from lab2 import *
seen = set(); L = Lab(8130, '?1950', w=844, h=390, dpr=1, ios=True, ls={'check-six-1950': {'gfx': '2'}}); L.g.set_default_timeout(400000); L.g.on('request', lambda r: seen.add(r.url.split('8130/')[-1].split('?')[0])); L.g.reload(); L.ready(t=300000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.step(2)
for n in L.ev("() => Object.keys(TOUR.M)"):
    k = L.ev("n => TOUR.M[n].line.length", n)
    for i in range(k):
        L.ev("async ([n, i]) => { const q = TOUR.M[n].line[i]; if (q.shots || q.duel) { FOLEY.load(); await PLATE.fill(); await YANG.ready(); await STRIP.load(); } if (q.fly) await TOUR.start(n, i, 0); }", [n, i]); L.step(12, 30); print(n, i, len(seen), L.errs[:2], file=sys.stderr, flush=True)
L.g.wait_for_timeout(1500); L.close(); print('\n'.join(sorted(s for s in seen if s and not s.startswith('http') and not s.startswith('data:') and not s.startswith('blob:'))))
