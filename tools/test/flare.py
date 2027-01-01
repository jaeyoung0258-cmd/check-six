"""フレアの効き目を量る。missile.js の FLARE やミサイルの性能、相手の腕を変えたら走らせる
  python3 flare.py when  f5e:mig21,f16c:mig29 n=30      まく時(当たるまで残り何秒か)ごとの、避けられる割合。後ろからと横から、まっすぐと急旋回
  python3 flare.py habit f5e:mig21,f16c:mig29 n=12      戦わせて、癖ごとの避けた割合を見る。안 씀(まかない)  쏘자마자(飛んで来たらすぐ)  지금에(釦が 지금 になってから)
  python3 flare.py lead  f5e:mig21,f16c:mig29 n=12      ロックオンされてから撃たれるまで、撃たれてから当たるまでの秒と、警告が出ている時間の割合
  機体は 自分:相手。pops=1 なら1回だけまく(when)"""
from pad import *
WHEN = """o => { const R = []; for (const [me, foe] of o.P) for (const geo of ['뒤', '옆']) for (const turn of [0, 1]) for (const eta of o.E) { let n = 0, hit = 0; for (let i = 0; i < o.n; i++) {
  const w = newFight({ me, foe, us: 1, them: 1, skill: 'vet', start: 'ahead', alt: 3500, arms: true, assist: true, seed: 3000 + i, at: [0, 1500] }), a = w.me, b = w.foe, f = [0, 0, -1], back = geo === '뒤';
  Object.assign(a, { pos: [0, 3500, 0], f, nose: f, u: UP, cu: UP, V: 245, n: 1, trace: [] }); const g = back ? (i % 9 - 4) * .11 : (i % 2 ? 1 : -1) * (1.1 + .12 * (i % 5)), d = back ? 1300 + 80 * (i % 6) : 1700 + 90 * (i % 6);
  Object.assign(b, { pos: [Math.sin(g) * d, 3520 + 20 * (i % 4), Math.cos(g) * d], V: 255, n: 1, trace: [] }); b.f = b.nose = norm(sub(add(a.pos, mul(a.f, a.V * 1.2 * (back ? .3 : 1))), b.pos)); b.u = b.cu = flat(UP, b.f); w.hot = true; for (const q of w.all) q.cmd = { fire: false, msl: false, flare: false, thr: 1 };
  b.msl.on = true; b.msl.lock = 1; fox(w, b, a); if (!w.missiles[0]) continue; n++; let popped = 0, t = 0; const h0 = a.hp;
  while (t < 16 && w.missiles.length && a.alive) { const q = inbound(w, a), go = eta === 99 ? q : eta > 0 && q && q.eta <= eta; if (go && !popped || popped === 1 && a.flareT <= 0 && o.pops > 1) popFlare(w, a) && popped++;
    const r = cross(horiz(a.f), UP), side = q && Math.sign(dot(q.dir, r)) || 1, c = { L: turn && q ? bend(a, add(mul(r, side), [0, .1, 0]), a.nAv) : UP, thr: 1, fire: false, flare: false, msl: false }; a.cmd = c; fly(a, c, STEP, () => .5); fly(b, { L: UP, thr: .8, fire: false }, STEP, () => .5); w.t += STEP; w.now += STEP; rocketry(w, STEP); if (a.hp < h0 - 1) { hit++; break; } t += STEP; } }
  R.push([me + ' ← ' + foe + '  ' + geo + (turn ? ' 급선회' : ' 직진'), Math.round(100 * (1 - hit / n))]); } return R; }"""
HABIT = """o => { const R = []; for (const [me, foe] of o.P) for (const skill of ['rookie', 'vet']) for (const how of ['안 씀', '쏘자마자', '지금에']) { let shots = 0, hits = 0, used = 0; for (let i = 0; i < o.n; i++) {
  const M = MAPS[0], w = newFight({ me, foe, us: 1, them: 1, skill, start: 'ahead', alt: [2500, 4500][i % 2], arms: true, assist: true, seed: 4000 + i, at: M.spots[i % M.spots.length] }), seen = {}; let n = 0, due = 1e9, id = null;
  while (!w.over && n++ < 120 * 75) { const q = inbound(w, w.me), side = q ? Math.sign(dot(q.dir, cross(horiz(w.me.f), UP))) || 1 : 0, c = pilot(w.me, w.foe, q && q.eta < 6 ? { x: side, y: 0, help: 1, quick: 2.4, fire: false } : { x: 0, y: 0, help: 1, quick: 2.4, fire: autoGun(w) }, 'auto', STEP, w); c.flare = false;
    if (q) { if (id !== q.m.id) { id = q.m.id; due = how === '쏘자마자' ? w.t + .45 : 1e9; } if (how === '지금에' && q.m.ripe && due === 1e9) due = w.t + .32; if (how !== '안 씀' && w.t >= due) { c.flare = true; due = how === '지금에' ? w.t + .75 : 2e9; } }      // 知らせを見てから手が動くまで .3~.45 秒
    stepFight(w, c, STEP); w.fx.length = 0; for (const m of w.missiles) if (m.by === w.foe && !seen[m.id]) { seen[m.id] = 1; shots++; } w.foe.hp = 100; w.me.hp = 100; w.me.fire = 0; for (const z in w.me.fit) w.me.fit[z] = 1; }
  hits += w.events.filter(e => e.k === 'burst' && e.by === 'foe' && e.dmg >= 3).length; used += w.events.filter(e => e.k === 'flare' && e.by === 'me').length; }
  R.push([me + ' ← ' + foe, skill === 'vet' ? '베테랑' : '초보', how, shots, hits, shots ? Math.round(100 * (1 - hits / shots)) : '-', used]); } return R; }"""
LEAD = """o => { const R = []; for (const [me, foe] of o.P) for (const skill of ['rookie', 'vet']) { const lead = [], air = [], idle = []; let shots = 0, hot = 0, T = { lock: 0, come: 0, now: 0 }; for (let i = 0; i < o.n; i++) {
  const M = MAPS[0], w = newFight({ me, foe, us: 1, them: 1, skill, start: ['front', 'ahead', 'behind'][i % 3], alt: [2500, 4500][i % 2], arms: true, assist: true, seed: 900 + i, at: M.spots[i % M.spots.length], apart: 12 }), born = {}; let n = 0, on = 0;
  while (!w.over && n++ < 120 * 110) { stepFight(w, pilot(w.me, w.foe, { x: 0, y: 0, help: 1, quick: 2.4, fire: autoGun(w) }, 'auto', STEP, w), STEP); w.fx.length = 0; for (const q of w.all) q.hp = 100; if (!w.hot) continue; hot += STEP;
    const q = inbound(w, w.me), fresh = w.missiles.filter(m => m.by === w.foe && !born[m.id]); for (const m of fresh) { born[m.id] = w.t; shots++; if (on > 0) lead.push(on); on = 0; } for (const id in born) if (born[id] > 0 && !w.missiles.some(m => m.id == id)) { air.push(w.t - born[id]); born[id] = -1; }
    if (q) T[q.m.ripe ? 'now' : 'come'] += STEP; else if (locked(w, w.me)) { T.lock += STEP; on += STEP; } else { if (on > 0) idle.push(on); on = 0; } } }
  const q = L => { L.sort((a, b) => a - b); return [.1, .5, .9].map(k => L.length ? L[Math.min(L.length - 1, L.length * k | 0)].toFixed(1) : '-').join(' / '); }, pc = v => (100 * v / hot).toFixed(1) + '%';
  R.push(`${me} ← ${foe} ${skill === 'vet' ? '베테랑' : '초보'}  판마다 ${(shots / o.n).toFixed(1)}발  락온→발사 ${q(lead)}초  발사→끝 ${q(air)}초  쏘지 않고 풀린 락온 ${idle.length}번 (${q(idle)}초)  경고가 뜬 시간: 락온 ${pc(T.lock)} 준비 ${pc(T.come)} 지금 ${pc(T.now)}`); } return R; }"""
pos, o = args(n=0, pops=2); kind, P = pos[0] if pos else 'when', pairs(pos[1] if len(pos) > 1 else 'f5e:mig21,f16c:mig29'); o['n'] = o['n'] or (30 if kind == 'when' else 12)
if kind not in ('when', 'habit', 'lead'): sys.exit(__doc__)
with Pad() as p:
    print('FLARE', p.ev('JSON.stringify(FLARE)'), f"  {o['n']}번씩")
    if kind == 'when':
        E = [0, 99, 2.5, 2, 1.6, 1.3, 1.0, .8, .6, .45, .3]; rows = {}; print('피할 확률 %'.ljust(28), '  '.join({0: '안 씀', 99: '즉시'}.get(e, f'{e}초').rjust(5) for e in E))
        for k, v in p.ev(WHEN, dict(P=P, E=E, **o)): rows.setdefault(k, []).append(v)
        for k, v in rows.items(): print(k.ljust(30), '  '.join(str(x).rjust(6) for x in v))
    elif kind == 'habit':
        for a, skill, how, shots, hits, safe, used in p.ev(HABIT, dict(P=P, **o)): print(f'{a}  {skill}  {how:<6} 날아온 {shots}발, 맞음 {hits}, 피함 {safe}%, 뿌린 횟수 {used}')
    else: print('10% / 50% / 90%'); print('\n'.join(p.ev(LEAD, dict(P=P, **o))))
    sys.exit(result(p.errs))
