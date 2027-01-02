/* 맞대결の機体の釣り合いと、1判の長さを、画面なしで確かめる。2つの世界をつないで、操縦をまねた試合をくり返す
     node even.js [時代 0-3 …] [機体:機体 …] [n=組ごとの試合数] [seed=種] [mode=맞대결の種類] [arms=0 で、ミサイルを積まない] [rule=決まり:値,…]        例: node even.js 0 1 n=30   node even.js f5e:mig23 n=100   node even.js mode=1 rule=T:180,real:.8(MODES の値を替えて試す)   時代と、機体、武装は halls.js のまま
   機体ごとの勝率、時間切れの割合、1判の長さ(平均と、4分の1、半分、4分の3が終わるまで)、落ち方、避けた割合を出す。versus.js の始まり方や EVEN、MODES を変えたら走らせる。1判は 0.5〜1 秒ほど。時代が2つ以上なら、同時に走らせる
   操縦は、mode=0 では2通り。turn 따라가기で回り続ける人(練習の相手と同じ)  boom 手で上がって、高さが足りたら 급강하 を押すのをくり返す人(狙われている間と、遅すぎる時は上がらない)。3人に1人は boom
   mode=1(手だけで飛ぶ種類)では、スティックと推力だけで飛ぶ人。見てから倒すまでの遅れ、向きのずれ、輪に気付く割合を、1人ずつばらつかせる(versus.js の hands) */
const { world, seeded, link, args } = require('./headless.js'), W = [0, 1].map(() => world('DUEL, JUKE, HALLS, stepFight, startMove, boomLack, aimAt, pilot, STEP'));
const HALLS = W[0].HALLS.map((E, e) => [E.L, E.alt, e]), ERAS_ = HALLS.length;
const [pos, { n: N, seed: first, mode, arms, rule }] = args({ n: 12, seed: Date.now() % 1e6 | 0, mode: 0, arms: -1, rule: '' }), eras = pos.filter(a => /^\d$/.test(a)), HAND = !!W[0].DUEL.MODES[mode].hand; let seed = first; for (const A of W) for (const q of rule.split(',').filter(Boolean)) { const [k, v] = q.split(':'); A.DUEL.MODES[mode][k] = +v; }
function fly(A, w, m, q, boom) {
  const me = w.me, e = w.foe, k = w.t < A.DUEL.READY ? { x: 0, y: 0 } : A.DUEL.brain(w, m, q, A.STEP);
  if (boom && w.hot && !w.over && me.alive && e.alive && !(m.hand > 0) && !me.move && !me.stall && !w.net.lock && !(w.net.rule.gap && Math.hypot(...me.pos.map((v, j) => v - e.pos[j])) > 5000) ) { m.next = (m.next || 0) - A.STEP; const V = me.V / me.best.vs, s = A.aimAt(e, me, 0); if (A.boomLack(me, e) <= 0) { m.up = 0; if (m.next <= 0) { m.next = .6; A.startMove(w, me, e, 'boom', { x: 0, y: 0 }); } } else m.up = V > (m.up ? .75 : .95) && !(s.off < .5 && s.r < 1200) ? 1 : 0; } else m.up = 0;
  return A.pilot(me, e, m.up ? { ...k, x: 0, y: me.f[1] < .55 ? .8 : 0 } : k, 'auto', A.STEP, w);
}
function round(a, b, alt, seed, era) {
  const r = seeded(seed), M = { i: 'e' + seed, n: 1, seed: Math.floor(r() * 1e6), mode, c: [0, alt, 1500, r() * 6.283], e: era, a: arms ? 1 : 0, S: [['a', 'A', a, 0, ''], ['b', 'B', b, 1, '']], w: [0, 0] }, ws = W.map((A, i) => { const w = A.DUEL.make(M, 'ab'[i]); A.JUKE.on(w, { calm: true }); return w; }), m = [{}, {}];
  const q = [0, 1].map(i => HAND ? { wit: .35 + .35 * r(), lag: .15 + .2 * r(), slop: .2 + .25 * r(), wise: .2 + .5 * r(), care: .2 + .8 * r(), seed: seed * 7 + i + 1 } : { wit: .55, wise: .3, seed: seed * 7 + i + 1 }), boom = [0, 1].map(() => !HAND && r() < .33); const seen = {}, shot = []; let n = 0, end = 0;
  while (n++ < (ws[0].limit + 20) / W[0].STEP) { ws.forEach((w, i) => { W[i].stepFight(w, fly(W[i], w, m[i], q[i], boom[i]), W[i].STEP); for (const e of w.fx) if (e.k === 'hit' && e.on === w.me) shot[i] = Math.acos(Math.max(-1, Math.min(1, [0, 1, 2].reduce((s, j) => s + w.me.nose[j] * (w.foe.pos[j] - w.me.pos[j]), 0) / Math.hypot(...[0, 1, 2].map(j => w.foe.pos[j] - w.me.pos[j]))))); else if (e.k === 'net') seen[e.what] = (seen[e.what] || 0) + 1; w.fx.length = 0; }); if (n % 4 === 0) link(W, ws); if ((ws[0].over || ws[1].over) && end++ > 60) break; }
  const [x, y] = ws.map(w => w.me.alive ? w.me.hp : 0), fell = ws.find(w => !w.me.alive); return { win: x > 0 && y > 0 && Math.abs(x - y) < 4 || x === y ? 0 : x > y ? 1 : -1, t: ws[0].t, time: x > 0 && y > 0, crash: !!fell && fell.net.dead?.[2] === 'ground', both: !x && !y, nose: !!fell && shot[ws.indexOf(fell)] < .9, rings: ws[0].net.lockN + ws[1].net.lockN, shut: seen.open || 0, slips: seen.missed || 0, hurt: ws.reduce((s, w) => s + 100 - Math.max(0, w.me.hp), 0), dry: ws.filter(w => !(w.me.ammo > 0)).length };
}
for (const a of pos.filter(a => a.includes(':'))) { const L = a.split(':'); const E = HALLS.find(([T]) => L.every(id => T.includes(id))); HALLS.push([L, E?.[1] || 2300, E?.[2]]); eras.push(HALLS.length - 1); }      // 1組だけ
const list = eras.length ? eras : Object.keys(HALLS), rate = (a, b) => `${(100 * a / Math.max(1, b)).toFixed(0)}%`;
if (list.length > 1 && !pos.some(a => a.includes(':'))) {      // 時代ごとに分けて、同時に走らせる
  const { spawn } = require('child_process'), todo = [...list]; const next = () => { const h = todo.shift(); if (h !== undefined) spawn(process.execPath, [__filename, h, `n=${N}`, `seed=${first}`, `mode=${mode}`, `arms=${arms}`, `rule=${rule}`], { stdio: 'inherit' }).on('close', next); }; for (let i = 0; i < Math.max(1, require('os').cpus().length - 1); i++) next();
} else for (const h of list) {
  const [L, alt, era] = HALLS[h], S = Object.fromEntries(L.map(id => [id, [0, 0]])), ts = []; let n = 0, time = 0, even = 0, crash = 0, rings = 0, shut = 0, slips = 0, dry = 0, both = 0, nose = 0, hurt = 0;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) for (let k = 0; k < N; k++) { const [a, b] = k % 2 ? [L[j], L[i]] : [L[i], L[j]], r = round(a, b, alt, seed++, era), v = r.win / 2 + .5; S[a][0] += v; S[a][1]++; S[b][0] += 1 - v; S[b][1]++; n++; ts.push(r.t); time += r.time; even += !r.win; crash += r.crash; rings += r.rings; shut += r.shut; slips += r.slips; dry += r.dry; both += r.both; nose += r.nose; hurt += r.hurt; }
  ts.sort((a, b) => a - b); const at = p => ts[Math.min(n - 1, Math.floor(n * p))].toFixed(0);
  console.log(`${h >= ERAS_ ? L.join(':') : '시대 ' + h}  ${n}판, 평균 ${(ts.reduce((s, v) => s + v, 0) / n).toFixed(0)}초 (${at(.25)}, ${at(.5)}, ${at(.75)}), 시간 초과 ${rate(time, n)}, 무승부 ${rate(even, n)}, 둘 다 격추 ${rate(both, n)}, 추락 ${rate(crash, n)}, 정면에서 격추 ${rate(nose, n - time)}, 고리 ${(rings / n).toFixed(1)}개 중 닫힘 ${(shut / n).toFixed(1)}개, 그중 피함 ${rate(slips, shut)}, 탄 떨어짐 ${rate(dry, 2 * n)}   ${L.map(id => `${id} ${(100 * S[id][0] / S[id][1]).toFixed(0)}%`).join('  ')}`);
}
