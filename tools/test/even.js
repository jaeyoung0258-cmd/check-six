/* 맞대결の機体の釣り合いを、画面なしで確かめる。2つの世界をつないで、操縦をまねた試合をくり返す
     node even.js [時代 0-4 …] [n=組ごとの試合数]        例: node even.js 0 1 n=30
   機体ごとの勝率、時間切れの割合、1判の長さを出す。versus.js の始まり方や EVEN を変えたら走らせる。1判は 0.5 秒ほど
   操縦は2通り。turn 따라가기で回り続ける人(練習の相手と同じ)  boom 急降下と離脱をくり返す人。3人に1人は boom */
const fs = require('fs'), D = require('path').join(__dirname, '../../'), FILES = ['lang/ko', 'names', 'words', 'save', 'stat', 'aircraft', 'types', 'bay', 'wards', 'aero', 'sim', 'ammo', 'missile', 'moves', 'ai', 'juke', 'hunt', 'team', 'station', 'ground', 'missions', 'sortie', 'run', 'versus', 'drilltab', 'drill', 'pairs', 'pairtab', 'demotab', 'newtab'];
const src = FILES.map(f => fs.readFileSync(D + f + '.js', 'utf8').replace(/^'use strict';/, '')).join('\n;').replace(/const \$t =/g, 'const $t_ =');
function world() {      // 1人分の世界。ファイルは1つの場を分け合うので、まとめて1つの関数に入れる
  const no = () => {}, doc = { addEventListener: no, body: { classList: { contains: () => false, toggle: no, add: no, remove: no } }, getElementById: () => null };
  return new Function('window', 'document', 'localStorage', 'addEventListener', 'matchMedia', 'navigator', 'location', '$t', 'LANG', 'TALE', 'LITE', 'SLIM', 'MutationObserver', `'use strict';${src}\n;return { DUEL, JUKE, stepFight, aimAt, startMove, pilot, STEP };`)({ WORDS: {}, addEventListener: no }, doc, { getItem: () => null, setItem: no }, no, () => ({ matches: false }), {}, { search: '', hash: '', hostname: '' }, k => k, 'ko', false, false, false, class { observe() {} });
}
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, W = [world(), world()];
function fly(A, w, m, q, boom) {
  const me = w.me, e = w.foe, k = w.t < A.DUEL.READY ? { x: 0, y: 0 } : A.DUEL.brain(w, m, q, A.STEP);
  if (boom && w.hot && !w.over && me.alive && e.alive && !(m.hand > 0) && !me.move && !me.stall && !w.net.lock && (m.next = (m.next || 0) - A.STEP) <= 0) { const s = A.aimAt(me, e, 0), r = A.startMove(w, me, e, 'boom', { x: 0, y: 0 }); m.next = .6; if (r.no === 'power' && s.off > 1 && s.r > 350) A.startMove(w, me, e, 'extend', { x: 0, y: 0 }); }
  return A.pilot(me, e, k, 'auto', A.STEP, w);
}
function round(a, b, alt, seed) {
  const r = seeded(seed), M = { i: 'e' + seed, n: 1, seed: Math.floor(r() * 1e6), c: [0, alt, 1500, r() * 6.283], a: 0, S: [['a', 'A', a, 0, ''], ['b', 'B', b, 1, '']], w: [0, 0] }, ws = W.map((A, i) => { const w = A.DUEL.make(M, 'ab'[i]); A.JUKE.on(w, { calm: true }); return w; }), m = [{}, {}], q = [0, 1].map(i => ({ wit: .55, wise: .3, seed: seed * 7 + i + 1 })), boom = [r() < .33, r() < .33]; let n = 0, end = 0;
  while (n++ < 2e4) { ws.forEach((w, i) => { W[i].stepFight(w, fly(W[i], w, m[i], q[i], boom[i]), W[i].STEP); w.fx.length = 0; }); if (n % 4 === 0) { const p = ws.map((w, i) => JSON.parse(JSON.stringify(W[i].DUEL.pack(w)))); W[0].DUEL.read(ws[0], 'b', p[1]); W[1].DUEL.read(ws[1], 'a', p[0]); } if ((ws[0].over || ws[1].over) && end++ > 60) break; }
  const [x, y] = ws.map(w => w.me.alive ? w.me.hp : 0); return { win: x > 0 && y > 0 && Math.abs(x - y) < 4 || x === y ? 0 : x > y ? 1 : -1, t: ws[0].t, time: x > 0 && y > 0 };
}
const HALLS = [[['p51', 'yak9p', 'il10'], 1700], [['f86', 'mig15'], 2600], [['f5e', 'mig21', 'f4e', 'mig23', 'f4d', 'su7', 'f5a', 'a5', 'mig19s', 'mig17', 'a37'], 2300], [['f16c', 'mig29', 'f15k', 'fa50', 'su25'], 2500], [['kf21', 'mig29', 'f35a', 'f15k', 'f16c'], 2600]], arg = process.argv.slice(2), N = +(arg.find(a => a.startsWith('n=')) || 'n=12').slice(2), eras = arg.filter(a => /^\d$/.test(a)); let seed = Date.now() % 1e6 | 0;
for (const h of eras.length ? eras : Object.keys(HALLS)) {
  const [L, alt] = HALLS[h], S = Object.fromEntries(L.map(id => [id, [0, 0]])); let n = 0, t = 0, time = 0, even = 0;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) for (let k = 0; k < N; k++) { const [a, b] = k % 2 ? [L[j], L[i]] : [L[i], L[j]], r = round(a, b, alt, seed++), v = r.win / 2 + .5; S[a][0] += v; S[a][1]++; S[b][0] += 1 - v; S[b][1]++; n++; t += r.t; time += r.time; even += !r.win; }
  console.log(`시대 ${h}  ${n}판, 평균 ${(t / n).toFixed(0)}초, 시간 초과 ${(100 * time / n).toFixed(0)}%, 무승부 ${(100 * even / n).toFixed(0)}%   ${L.map(id => `${id} ${(100 * S[id][0] / S[id][1]).toFixed(0)}%`).join('  ')}`);
}
