/* 맞대결 1판の流れを、画面なしで見る。いつ撃って、どう避けて、何で落ちたか。ミサイルの値や、練習の相手の戦い方(radar.js の fly、versus.js の brain と hands)を変えたら走らせる
     node flow.js f16c:mig29 [seed=1] [mode=0]          1判を、出来事ごとに書き出す
     node flow.js f16c:mig29 n=40 [mode=0] [rule=決まり:値,…] [alt=始まりの高さ] [msl=r3s.g:20,r3s.slew:18]   くり返して、撃った数、当たった数、避けた訳、落ちた訳をまとめる。時代は機体から決まる
   勝率だけなら even.js の方が速い */
const { world, seeded, link, args } = require('./headless.js'), W = [0, 1].map(() => world('DUEL, JUKE, HALLS, RADAR, MISSILES, flyout, stepFight, pilot, STEP, len, sub'));
const [pos, { n: N, seed: first, mode, rule, alt, msl, era: E_ }] = args({ n: 1, seed: 1, mode: 0, rule: '', alt: 0, msl: '', era: -1 }), HAND = !!W[0].DUEL.MODES[mode].hand; for (const A of W) for (const q of rule.split(',').filter(Boolean)) { const [k, v] = q.split(':'); A.DUEL.MODES[mode][k] = +v; for (const H of A.HALLS) if (H.rule && k in H.rule) H.rule[k] = +v; }
for (const A of W) for (const q of msl.split(',').filter(Boolean)) { const [id, k, v] = q.split(/[.:]/, 2).concat(q.slice(q.indexOf(':') + 1)); A.MISSILES[id][k] = +v; }
for (const pair of pos) {
  const [a, b] = pair.split(':'), era = E_ >= 0 ? E_ : W[0].HALLS.findIndex(H => H.L.includes(a) && H.L.includes(b)); if (era < 0) { console.log(pair, '함께 나오는 시대가 없음'); continue; }
  const sum = { win: 0, t: 0, out: 0, shots: [0, 0], hits: [0, 0], why: {}, by: {}, met: 0, far: 0, dry: 0, lock: [0, 0], good: [0, 0], act: {} }, add1 = (o, k) => { o[k] = (o[k] || 0) + 1; }, km = d => `${(d / 1000).toFixed(1)}km`;
  for (let i = 0; i < N; i++) {
    const seed = first + i, loud = N === 1, log = s => loud && console.log(s), r = seeded(seed), sw = N > 1 && i % 2, [x, y] = sw ? [b, a] : [a, b], M = { i: 'e' + seed, n: 1, seed: Math.floor(r() * 1e6), mode, c: [0, alt || W[0].HALLS[era].alt, 1500, r() * 6.283], e: era, a: 1, S: [['a', 'A', x, 0, ''], ['b', 'B', y, 1, '']], w: [0, 0] };
    const ws = W.map((A, i) => { const w = A.DUEL.make(M, 'ab'[i]); A.JUKE.on(w, { calm: true }); return w; }), m = [{}, {}], q = [0, 1].map(i => HAND ? { wit: .35 + .35 * r(), lag: .15 + .2 * r(), slop: .2 + .25 * r(), wise: .2 + .5 * r(), care: .2 + .8 * r(), seed: seed * 7 + i + 1 } : { wit: .55, wise: .3, seed: seed * 7 + i + 1 }), told = new Set(), T = w => `${w.t.toFixed(0).padStart(4)}초`, left = w => w.me.rack ? w.me.rack.map(A => A.n).join('+') : w.me.msl ? w.me.msl.n : 0; let n = 0, end = 0, met = 0;
    while (n++ < (ws[0].limit + 20) / W[0].STEP) {
      ws.forEach((w, i) => {
        const A = W[i], who = 'AB'[i], d = A.len(A.sub(w.me.pos, w.foe.pos)); A.stepFight(w, A.pilot(w.me, w.foe, w.t < A.DUEL.READY ? { x: 0, y: 0 } : A.DUEL.brain(w, m[i], q[i], A.STEP), 'auto', A.STEP, w), A.STEP);
        for (const e of w.fx) if (e.k === 'fox' && e.of === w.me) { sum.shots[i ^ sw]++; const R = e.m.K.radar && A.RADAR.of(w.me); log(`${T(w)} ${who} ${e.m.K.id} 발사  ${km(d)}${R ? ` (닿음 ${km(R.max)}, 달아나도 닿음 ${km(R.sure)})` : ''}  높이 ${w.me.pos[1].toFixed(0)} / ${w.foe.pos[1].toFixed(0)}m`); }
          else if (e.k === 'awake' && e.m.prey === w.me) log(`${T(w)}   ${who}에게 경보, ${e.m.K.id} ${km(A.len(A.sub(e.m.pos, w.me.pos)))} 밖`); else if (e.k === 'burst' && e.on === w.me) { sum.hits[1 - i ^ sw]++; log(`${T(w)}   ${who} 맞음, 남은 체력 ${Math.max(0, w.me.hp).toFixed(0)}`); }
        for (const x of w.tape.missiles) if (x.prey === w.me && !x.K.radar) { if (m[i].key === 'm' + x.id && m[i].done) x.met_ ??= 1; if (!x.live && !x.sum_) { x.sum_ = 1; const k = x.met_ ? '꺾음' : '그대로', A_ = sum.act[k] || (sum.act[k] = [0, 0]); A_[1]++; if (x.dmg > 15) A_[0]++; } }
        for (const x of w.tape.missiles) if (x.prey === w.me && !x.dmg && (!x.tgt || !x.live) && !told.has(i + x.id)) { told.add(i + x.id); add1(sum.why, x.why || 'past'); log(`${T(w)}   ${who}가 피함: ${x.why || 'past'}`); }
        if (n % 12 === 0 && w.hot && !w.over && w.me.msl?.on && !w.me.msl.K.radar) { sum.lock[i ^ sw] += .1; if (A.flyout(w.me, w.foe, w.me.msl.K, 0).hit) sum.good[i ^ sw] += .1; }
        w.fx.length = 0; if (!i && d < 1500 && !met) { met = w.t; log(`${T(w)} 가까이에서 만남. 남은 미사일 ${ws.map(left).join(' / ')}`); }
      });
      if (loud && n % 1800 === 0) { const w = ws[0]; log(`${T(w)} 거리 ${km(W[0].len(W[0].sub(w.me.pos, w.foe.pos)))}  A ${w.me.pos[1].toFixed(0)}m ${w.me.V.toFixed(0)}m/s ${w.me.hp.toFixed(0)}  B ${w.foe.pos[1].toFixed(0)}m ${w.foe.V.toFixed(0)}m/s ${w.foe.hp.toFixed(0)}`); }
      if (n % 4 === 0) link(W, ws); if ((ws[0].over || ws[1].over) && end++ > 60) break;
    }
    const [u, v] = ws.map(w => w.me.alive ? w.me.hp : 0), fell = ws.find(w => !w.me.alive), how = fell ? fell.net.dead?.[2] || '?' : 'time'; add1(sum.by, how); sum.t += ws[0].t; sum.out += !fell; sum.win += (u > v ? 1 : u === v ? .5 : 0) * (sw ? -1 : 1) + (sw ? 1 : 0); if (met) sum.met += met; if (fell && !met) sum.far++; sum.dry += ws.filter(w => w.me.msl && !left(w).toString().replace(/[0+]/g, '')).length;
    log(`끝 ${ws[0].t.toFixed(0)}초  체력 ${u.toFixed(0)} : ${v.toFixed(0)}  ${how}`);
  }
  if (N > 1) { const p = v => `${(100 * v / N).toFixed(0)}%`, s = o => Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', '); console.log(`${a}:${b}${HAND ? ' 직접' : ''}  ${N}판 ${a} 승률 ${p(sum.win)}  평균 ${(sum.t / N).toFixed(0)}초, 시간 초과 ${p(sum.out)}${sum.far ? `, 만나기 전에 끝 ${p(sum.far)}` : ''}  열추적 잡힘 ${sum.lock.map(v => (v / N).toFixed(1)).join(' / ')}초, 그중 맞을 때 ${sum.good.map(v => (v / N).toFixed(1)).join(' / ')}초, 쏨 ${sum.shots.map(v => (v / N).toFixed(1)).join(' / ')}, 맞힘 ${sum.hits.map(v => (v / N).toFixed(1)).join(' / ')}${Object.entries(sum.act).map(([k, v]) => `, ${k} ${v[0]}/${v[1]} 맞음`).join('')}  피한 까닭: ${s(sum.why)}  떨어진 까닭: ${s(sum.by)}`); }
}
