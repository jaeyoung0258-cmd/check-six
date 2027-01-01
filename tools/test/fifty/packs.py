"""대목마다 하는 말의 음성 꾸러미(war/vox/*.mp3)를 그 대목이 미리 받는지 본다. 안 받으면 그 말은 자막만 나오고 소리가 없다
  python3 packs.py '{"port": 8271}'
  코드에 적힌 번호를 모아 견주는 것이라 그리지도 돌리지도 않는다. 20초쯤. 0번의 p1~p6 은 지도에 쓰는 이름과 같아서 안 본다"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
q = {"port": 8271, **(json.loads(sys.argv[1]) if len(sys.argv) > 1 else {})}; sys.argv = [sys.argv[0], '{}']
from lab2 import *
L = Lab(q['port'], '?1950&test', w=640, h=300, dpr=.3, ls={'check-six-1950': {'gfx': '0'}}); L.g.set_default_timeout(120000); L.ready(t=120000)
R = L.ev("""() => { const out = [], ids = s => [...new Set([...s.matchAll(/'([a-z]+\\d+[a-z_]*)'/g)].map(m => m[1]))].filter(k => VOXTAB[k] && !/^p\\d$/.test(k));
  const text = (o, n = 0) => typeof o === 'function' ? o.toString() : !o || typeof o !== 'object' || n > 4 ? typeof o === 'string' ? `'${o}'` : '' : Object.values(o).map(v => text(v, n + 1)).join(' ');
  for (const k in TOUR.M) TOUR.M[k].line.forEach((q, i) => { const got = new Set(['m' + k, 'g', ...(q.fly?.vox || q.vox || [])]), put = (name, s, more = []) => { const bad = {}; for (const id of ids(s)) { const p = VOXTAB[id][0]; if (!got.has(p) && !more.includes(p)) (bad[p] ||= []).push(id); } for (const p in bad) out.push([+k, i, name, p, bad[p].join(' ')]); };
    if (q.fly) put('비행', text(q.fly)); for (const id of [...(q.shots || []), ...(q.duel || [])]) { const s = CODA.SHOTS[id]; if (!s) { out.push([+k, i, id, '없는 장면', '']); continue; } const B = s.brief ? DESK.BOOK[s.brief] : null; put(id, text(s) + (B ? text(B) : ''), B ? [B.vox] : []); } }); return out; }""")
for r in R: print(f"{r[0]}번 {r[1]} {r[2]}: {r[3]} 을 안 받음  {r[4]}")
print('안 받는 곳', len(R), L.errs[:2]); L.close(); sys.exit(1 if R else 0)
