"""訓練の表の「미사일」の行を測り直す。ミサイルやフレアの決まり(missile.js)、訓練の始まりの姿勢、代わりの操縦(drill.js の STAND_IN)を変えたら、画面に出る成功率と見本が古くなるので走らせる
  python3 mslrow.py rate all n=100 > rate.txt      成功率。1組 20 秒ほど。2つに分けて並べて走らせてもよい(rate f5e:mig21,mig21:f5e …)
  python3 mslrow.py demo all n=40 > demo.txt       見本に使う場面。機動の効き目とフレアのまき時が、はっきり見える飛行を選ぶ
  python3 mslrow.py put rate.txt demo.txt          drilltab.js, newtab.js, demotab.js に書き込む。その後 tools/stamp.py
  書き換えるのは、目標を果たした割合(1番目)と代表の場面の種(4番目)。最後まで戦った勝率(3番目)は win=24 のように数を付けた時だけ測り直す
  ほかの状況(guns, rush, over …)の表を作った道具(t_make.js, demo_make.js など)は、このリポジトリに残っていない"""
from pad import *
RATE = """async o => { const [me, foe] = o.p.split(':'); await Promise.all([needKit(me), needKit(foe)]).catch(() => 0); if (!(LOADOUT[me]?.flares > 0)) return null; const out = {};
  for (const skill of ['rookie', 'vet']) { out[skill] = []; for (const mv of ['', ...DRILL.msl.try]) { let good = 0, n = 0, win = 0; const S = []; for (let i = 0; i < o.n; i++) { const seed = 31 + i * 7919, r = mockDrill('msl', mv, { me, foe, skill, seed, at: PLACES[0], assist: true }); if (r.no) { n = 0; break; } n++; good += r.res.ok; S.push([seed, r.res.ok ? 1 : 0, +r.res.score.toFixed(3)]);
      if (i < o.win) { const w = r.w, m = { t: 0, c: { x: 0, y: 0 } }; let k = 0; while (!w.over && w.now < 150 && k++ < 2e4) { m.t -= STEP; if (m.t <= 0) { m.t = STAND_IN.step; const c = standIn(w.me, w.foe, w, m, STAND_IN); m.c = w.me.move ? { x: 0, y: 0, flare: c.flare } : c; } stepFight(w, pilot(w.me, w.foe, m.c, 'auto', STEP, w), STEP); m.c.flare = 0; w.fx.length = 0; } win += !!(w.over && w.over.win); } }
    if (!n) { out[skill].push(0); continue; } const p = Math.round(100 * good / n), L = S.filter(s => s[1] === (p >= 50 ? 1 : 0)).sort((a, b) => a[2] - b[2]); out[skill].push([p, 0, o.win ? Math.round(100 * win / o.win) : -1, (L[L.length >> 1] || S[0])[0]]); } } return out; }"""      # 代表の場面は、多い方の結果のうち、点が真ん中の飛行
DEMO = """async o => { const [me, foe] = o.p.split(':'); await Promise.all([needKit(me), needKit(foe)]).catch(() => 0); if (!(LOADOUT[me]?.flares > 0)) return null; const out = {}, why = [];
  for (const skill of ['rookie', 'vet']) { out[skill] = []; const bare = {}; for (const mv of ['', ...DRILL.msl.try]) { const C = []; for (let i = 0; i < o.n; i++) { const q = { me, foe, skill, seed: 31 + i * 7919, at: PLACES[0], assist: true }, r = mockDrill('msl', mv, q, EXPERT); if (r.no) break; const b = bare[i] ??= mockDrill('msl', '', q), w = r.w, M = w.tape.missiles.filter(m => m.by_ === 'foe'), F = w.events.filter(e => e.k === 'flare' && e.by === 'me'); if (!M.length) continue;
      const safe = w.me.hp > 99, key = F.length && F[0].key, need = !b.no && !b.res.ok, s = (r.res.ok ? 20 : 0) + (safe ? 6 : 0) + (key ? 4 : 0) + (M[0].why === 'flare' ? 5 : 0) + (need ? 3 : 0) + (M.length === 1 ? 2 : 0) + r.res.score - (F.length > 3 ? .5 : 0) - Math.max(0, (M[0].r0 || 0) - 1800) / 2000; C.push([s, i, [r.res.ok ? '성공' : '실패', safe ? '무사' : '맞음', key ? '때맞춤' : '일찍', `미사일 ${M.length}`, M[0].why].join(' ')]); }
    if (!C.length) { out[skill].push(-1); why.push('-'); continue; } C.sort((a, b) => b[0] - a[0]); out[skill].push(C[0][1]); why.push(C[0][2]); } } return [out, why]; }"""
def put(files):
    rate, demo = {}, {}
    for f in files:
        for l in open(f, encoding='utf-8'):
            if l.startswith('{'):
                for k, v in json.loads(l).items(): (rate if any(isinstance(x, list) for x in v['rookie']) else demo)[k] = v
    flat = lambda a: json.dumps(a, separators=(',', ':')); done = []
    for fn in ('drilltab.js', 'newtab.js', 'demotab.js'):
        f = os.path.join(SITE, fn); L = open(f, encoding='utf-8').read().split('\n'); cur = None
        for i, l in enumerate(L):
            m = re.match(r"^  '([a-z0-9]+:[a-z0-9]+)': \{", l); cur = m.group(1) if m else cur
            m = re.match(r'^    msl: \{ rookie: (\[.*?\]\]|\[.*?\]), vet: (\[.*\]) \}(,?)\s*$', l)
            if m and cur in rate:
                new = []
                for k, old in (('rookie', json.loads(m.group(1))), ('vet', json.loads(m.group(2)))): N = rate[cur][k]; assert len(old) == len(N), cur; new.append([b if not a or not b else [b[0], a[1], a[2] if b[2] < 0 else b[2], b[3]] for a, b in zip(old, N)])
                L[i] = f'    msl: {{ rookie: {flat(new[0])}, vet: {flat(new[1])} }}{m.group(3)}'; done.append(f'{fn} {cur}')
            m = re.match(r"^  '([a-z0-9]+:[a-z0-9]+)': \{ guns: ", l)
            if m and m.group(1) in demo: q = demo[m.group(1)]; L[i], n = re.subn(r'\bmsl: \{ rookie: \[[^\]]*\], vet: \[[^\]]*\] \}', f"msl: {{ rookie: {flat(q['rookie'])}, vet: {flat(q['vet'])} }}", l); assert n == 1, m.group(1); done.append(f'{fn} {m.group(1)} 시범')
        open(f, 'w', encoding='utf-8').write('\n'.join(L))
    print(f'{len(done)}줄을 고침'); print('\n'.join('  ' + d for d in done))
pos, o = args(n=0, win=0); kind = pos[0] if pos else ''
if kind == 'put' and len(pos) > 1: put(pos[1:]); sys.exit()
if kind not in ('rate', 'demo'): sys.exit(__doc__)
with Pad() as p:
    ALL = p.ev('Object.keys(DRILL_TAB).filter(k => DRILL_TAB[k].msl)'); todo = ALL if len(pos) < 2 or pos[1] == 'all' else pos[1].split(',')
    for q in todo:
        t = time.time(); r = p.ev(RATE if kind == 'rate' else DEMO, dict(p=q, n=o['n'] or (100 if kind == 'rate' else 40), win=o['win']))
        if r is None: print(f'# {q} 플레어가 없는 기체라 건너뜀', flush=True); continue
        print(json.dumps({q: r if kind == 'rate' else r[0]}), flush=True); print('#', f'{time.time() - t:.0f}초', '' if kind == 'rate' else ' | '.join(r[1]), flush=True)
    print('# 오류', p.errs[:3])
