/* 편대전の機体の釣り合いを、画面も卓も無しで確かめる。席の数だけ世界を作り、みな 컴퓨터 の腕前で飛ばして、1判ずつくり返す
     node evens.js 시대(0-3) 편당인원 [機体:機体 …] [n=組ごとの判の数] [seed=種] [mode=種類] [T=1判の秒] [sec=組ごとの、かける時間の上限]      例: node evens.js 1 4 f86:mig15 n=40
   組を付けなければ、その時代の機体すべてを、人が選んだ時に向かいに来る機体(table.js の foeOf)と組ませる。1判ごとに隊を入れ替える
   左の機体が勝った割合、時間切れの割合、1判の長さ、落とした数の比を出す。versus.js の EVEN や、隊の時の重さを変えたら走らせる。4대4 の1判は 7 秒ほど */
'use strict';
const { world, args } = require('./headless.js'), { TABLE, DUEL, JUKE, STEP, pilot, stepFight, HALLS } = world('TABLE, DUEL, JUKE, STEP, pilot, stepFight, HALLS', ['maps', 'wire', 'table'], process.env.POW ? { __pow: +process.env.POW } : {});
const [pos, { n: most, seed: first, mode, T, sec }] = args({ n: 12, seed: Date.now() % 1e6 | 0, mode: 0, T: 0, sec: 1e9 }), era = +pos[0], size = +pos[1] || 2, pairs = pos.slice(2).filter(a => a.includes(':')).map(a => a.split(':')); if (T) DUEL.MODES[mode].T = T;
function round(a, b, seed) {
  const flip = seed % 2, S = Array.from({ length: size * 2 }, (_, i) => { const s = i < size ? 0 : 1; return [`p${i}`, `${i}`, s === flip ? a : b, s, '']; }), M = { i: 'v' + seed, n: 1, seed: seed * 7919 % 1e6 | 0, mode, c: [0, HALLS[era].alt, 1500, seed * 2.399 % 6.283], e: era, a: HALLS[era].load ? 1 : 0, S, w: [0, 0] };
  const L = S.map((q, k) => { const w = DUEL.make(M, q[0]); w.net.blind = true; JUKE.on(w, { calm: true }); return { w, m: {}, q: TABLE.witOf(seed * 31 + k * 977 + 5), id: q[0] }; }), lim = (L[0].w.limit + 12) / STEP;
  for (let n = 1; n < lim; n++) {
    for (const { w, m, q } of L) { stepFight(w, pilot(w.me, w.foe, w.t < DUEL.READY || w.over ? { x: 0, y: 0 } : DUEL.brain(w, m, q, STEP), 'auto', STEP, w), STEP); w.fx.length = 0; }
    if (n % 5 === 0) { const F = L.map(B => DUEL.pack(B.w)); L.forEach((A, i) => L.forEach((B, j) => { if (i !== j) DUEL.read(A.w, B.id, F[j]); })); if (L.every(B => B.w.over)) break; }
  }
  const up = [0, 1].map(s => L.filter((B, k) => S[k][3] === s && B.w.me.alive)), hp = s => up[s].reduce((v, B) => v + B.w.me.hp, 0) / size, d = up[0].length - up[1].length || (up[0].length && Math.abs(hp(0) - hp(1)) >= 4 ? hp(0) - hp(1) : 0), win = Math.sign(d) * (flip ? -1 : 1), lost = [0, 1].map(s => size - up[s].length); return { win, time: up[0].length > 0 && up[1].length > 0, t: L[0].w.over?.t ?? L[0].w.t, lost: flip ? lost.reverse() : lost };
}
let seed = first; for (const [a, b] of pairs.length ? pairs : HALLS[era].L.map(id => [id, TABLE.foeOf(HALLS[era].L, id)])) {
  let win = 0, time = 0, sum = 0, N = 0; const K = [0, 0], t0 = Date.now(); while (N < most && Date.now() - t0 < sec * 1000) { N++; const r = round(a, b, seed++); win += r.win / 2 + .5; time += r.time; sum += r.t; K[0] += r.lost[0]; K[1] += r.lost[1]; }
  console.log(`${HALLS[era].y} ${size}대${size} 종류${mode}  ${a} : ${b}  ${(100 * win / N).toFixed(0)}% (±${(50 / Math.sqrt(N)).toFixed(0)})  ${N}판, 평균 ${(sum / N).toFixed(0)}초, 시간 초과 ${(100 * time / N).toFixed(0)}%, 잃은 기체 ${K[0]}:${K[1]}`);
}
