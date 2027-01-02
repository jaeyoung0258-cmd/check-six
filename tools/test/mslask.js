/* 맞대결でミサイルの釦を押したら、何秒で出るか。画面なしで、2つの世界をつないで数える
     node mslask.js <機体:相手> [n=試合数] [flare=1] [off=14] [ask=秒]        例: node mslask.js mig23:f5e n=20 flare=1
   敵が機首から off 度以内、4km 以内に見えるたびに押す。flare=1 なら、相手はロックオンされるとフレアをまく
   톡 누름 は1回だけ押した時(input.js の ASK 秒だけ、ねらい続ける)、누르고 있음 は出るまで押し続けた時、예전 방식 は押した瞬間にロックオンしていなければ出なかった頃
   ロックオンや操縦の決まり(missile.js, sim.js の k.seek)、ASK を変えたら走らせる。1試合は 1 秒ほど */
const { world, seeded, link, args, read } = require('./headless.js'), [[pair], o] = args({ n: 12, flare: 0, off: 14, ask: +(read('input.js').match(/const ASK = ([\d.]+)/)?.[1] || 1.6) }), [me, foe] = (pair || 'mig23:f5e').split(':');
const W = [0, 1].map(() => world('DUEL, JUKE, HALLS, stepFight, pilot, STEP, locked, slung')), DEG = Math.PI / 180, mid = (L, k) => L.length ? L.sort((a, b) => a - b)[Math.min(L.length - 1, L.length * k | 0)].toFixed(2) : '-';
console.log(`${me} 대 ${foe}  ${o.n}판, 상대 플레어 ${o.flare ? '씀' : '안 씀'}, 적이 ${o.off}도 안에 보일 때마다 누름`);
const era = Math.max(0, W[0].HALLS.findIndex(H => H.L.includes(me) && H.L.includes(foe))), left = o => W[0].slung(o).reduce((a, A) => a + A.n, 0);      // left: 積んだ種類をすべて足した残り
for (const [name, mem, seek] of [['예전 방식', .25, 0], [`톡 누름 (${o.ask}초)`, o.ask, 1], ['누르고 있음', 8, 1]]) {
  let ask = 0, go = 0, ready = 0; const late = [], shots = [];
  for (let g = 0; g < o.n; g++) {
    const r = seeded(900 + g), rr = seeded(77 + g), M = { i: 'q' + g, n: 1, seed: Math.floor(r() * 1e6), c: [0, 2300, 1500, r() * 6.283], e: era, a: 1, S: [['a', 'A', me, 0, ''], ['b', 'B', foe, 1, '']], w: [0, 0] }, ws = W.map((A, i) => { const w = A.DUEL.make(M, 'ab'[i]); A.JUKE.on(w, { calm: true }); return w; }), m = [{}, {}], q = [0, 1].map(i => ({ wit: .55, wise: .3, seed: g * 7 + i + 1 }));
    let n = 0, due = 0, next = 0, req = null;
    while (n++ < 140 * 120) {
      const w = ws[0], S = w.me.msl; if (w.over || w.t > 120) break;
      if (!req && w.hot && w.t > w.quiet && w.t >= next && !w.missiles.length && S.r < 4000 && S.off < o.off * DEG && w.foe.alive && !w.me.stall) { req = { t: w.t }; ask++; ready += S.on; }
      ws.forEach((w, i) => {
        const A = W[i]; if (w.over) { w.fx.length = 0; return; }
        const k = w.t < A.DUEL.READY ? { x: 0, y: 0 } : A.DUEL.brain(w, m[i], q[i], A.STEP); if (i === 0 && req && seek && !w.me.msl.on) k.seek = 1;
        const c = A.pilot(w.me, w.foe, k, 'auto', A.STEP, w), had = left(w.me); c.msl = i === 0 && !!req; c.flare = false;
        if (i === 1 && o.flare && A.locked(w, w.me)) { due += A.STEP; if (due > .45 && w.me.flares > 0) { c.flare = true; due = -.9; } }      // 気付いてからまくまで .45 秒、次は .9 秒おいて
        A.stepFight(w, c, A.STEP);
        if (i === 0 && left(w.me) < had) { go++; late.push(w.t - req.t); shots.push(w.missiles[w.missiles.length - 1]); for (const B of A.slung(w.me)) B.n = B.L.n; req = null; next = w.t + 5 + 3 * rr(); }
        w.me.hp = 100; w.me.fire = 0; w.fx.length = 0; for (const z in w.me.fit) w.me.fit[z] = 1;
      });
      if (req && w.t - req.t > mem) { req = null; next = w.t + 3 + 3 * rr(); }
      if (n % 4 === 0) link(W, ws);
    }
  }
  console.log(`  ${name.padEnd(12)} 누름 ${ask}  나감 ${go} (${Math.round(100 * go / ask)}%)  누를 때 이미 락온 ${Math.round(100 * ready / ask)}%  나갈 때까지 중간 ${mid(late, .5)}초, 90% ${mid(late, .9)}초  맞음 ${Math.round(100 * shots.filter(m => m.dmg >= 3).length / Math.max(1, shots.length))}%`);
}
