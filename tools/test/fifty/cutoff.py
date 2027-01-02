"""말이 중간에 끊기거나 아예 안 나오는 곳을 찾는다. 음성을 새로 녹음하면 줄이 길어지므로, k 로 미리 늘려 볼 수 있다
  python3 cutoff.py '{"at": [2, 0, 0], "to": [3, 0], "name": "c2", "port": 8160, "k": 1.25}'      쓰는 값은 walk.py 와 같음. k 음성 길이의 배수(1)
  '끊김' 은 [번호, 말한 초, 다 말하면 몇 초], '빠짐' 은 차례를 기다리다 버려진 말. 0.3초 안쪽은 적지 않는다. 일부러 끊는 것(cut 1 로 외치는 말)도 나오니 자리를 보고 가릴 것"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
a = json.loads(sys.argv[1]); k = a.pop('k', 1); a = {"every": 99999, "from": 99999, "cut": 0, "gfx": 0, "w": 480, "h": 222, "dpr": .3, "cap": 1500, **a}; a.setdefault('name', f"c{a['at'][0]}")
a['js'] = """() => { const k = K_; if (k !== 1) for (const i in VOXTAB) { const q = VOXTAB[i]; q[2] *= k; if (q[3]) q[3] = q[3].map(z => [z[0], z[1] * k, ...z.slice(2)]); if (q[5]) q[5] = q[5].map(z => z * k); }
 const st = COMM.step, S = COMM.S; let was = null, Q = []; const spot = () => [TOUR.S.id, TOUR.S.i, CODA.S.on ? CODA.id : 'p' + (WAR.S.n ?? '')];
 COMM.step = dt => { const before = S.cur, t0 = before ? before.t : 0; st(dt); const now = S.cur;
  if (was && was.c !== now && was.t < was.c.T - (was.book ? .6 : .3)) LOG.push([+CK.toFixed(2), '끊김', spot(), was.c.id || was.c.s, +was.t.toFixed(2), +was.c.T.toFixed(2), now?.id || '']);
  for (const q of Q) if (!S.q.includes(q) && q !== now && !q.seen_) { q.seen_ = 1; LOG.push([+CK.toFixed(2), '빠짐', spot(), q.id || q.s, +q.left.toFixed(1)]); }
  if (now) now.seen_ = 1; Q = S.q.slice(); was = now ? { c: now, t: now.t, book: !!S.book } : null; }; }""".replace('K_', str(k))
sys.argv = ['walk.py', json.dumps(a)]; import walk; walk.main()
out = os.environ.get('CS_OUT', 'work/out/'); L = [l.rstrip('\n') for l in open(f"{out}{a['name']}.log", encoding='utf8') if ' 끊김 ' in l or ' 빠짐 ' in l]
print(len(L), '곳'); print('\n'.join(L[:80]))
