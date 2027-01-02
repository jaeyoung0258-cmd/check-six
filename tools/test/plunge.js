/* 급강하(急降下攻撃)を、どこから押せば得になるかを、画面なしで量る
     node plunge.js [n=場面ごとの回数] [only=f86,f16c] [set=이름:값,…(moves.js の BOOM を替えて試す)] [by=dh|r|off|plane]        例: node plunge.js n=2 only=p51,f86      手元の計算機の数だけ並べて走る。n=1 で1分ほど
   相手より上にいる場面を、高さ(boomRoom の倍)、距離、相手のいる向きを替えて作り、そこから 30 秒を「そのまま回り続ける」と「급강하 を押す」の2通りで飛ばして、与えた傷 − 受けた傷 を比べる。上がった直後なので、自分の方が遅い
   차 が 0 より大きければ、押した方が得。내리꽂음 突っ込んでいた秒  각 いちばん急な角度  깊이 25度より急だった秒  더 빨라짐 得た速さ  조준 照準がほぼ合っていた秒 */
const os = require('os'), { spawn } = require('child_process'), { world, seeded, link, args } = require('./headless.js'), [, o] = args({ n: 1, only: '', part: '', set: '', by: 'dh', dh: '.35,.5,.7,1,1.4', r: '700,1100,1700,2600', off: '0,.9,1.8,2.8', T: 30 });
const PLANES = { p51: 1700, yak9p: 1700, f86: 2600, mig15: 2600, f5e: 2300, mig21: 2300, f4e: 2300, f16c: 2500, mig29: 2500, kf21: 2600 }, LIST = Object.keys(PLANES).filter(id => !o.only || o.only.split(',').includes(id)), nums = s => String(s).split(',').map(Number);
const ALL = []; for (const id of LIST) for (const dh of nums(o.dh)) for (const r of nums(o.r)) for (const off of nums(o.off)) for (let k = 0; k < o.n; k++) ALL.push({ id, dh, r, off, k, seed: 77000 + ALL.length });
if (!o.part) {
  const k = Math.min(ALL.length, os.cpus().length), all = []; let left = k;
  for (let i = 0; i < k; i++) { const c = spawn(process.execPath, [__filename, ...process.argv.slice(2), `part=${i}/${k}`], { stdio: ['ignore', 'pipe', 'inherit'] }); let s = ''; c.stdout.on('data', d => s += d); c.on('close', () => { all.push(...JSON.parse(s || '[]')); if (!--left) table(all); }); }
} else process.stdout.write(JSON.stringify(part(...o.part.split('/').map(Number))));
function part(mine, of) {
  const W = [0, 1].map(() => world('DUEL, JUKE, stepFight, pilot, startMove, aimAt, boomRoom, BOOM, STEP')), S = W[0].STEP, out = []; for (const A of W) for (const q of o.set.split(',').filter(Boolean)) { const [k, v] = q.split(':'); A.BOOM[k] = +v; }
  const turn = (A, w, m, q) => A.pilot(w.me, w.foe, A.DUEL.brain(w, m, q, A.STEP), 'auto', A.STEP, w), unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  function from(c, press) {
    const rnd = seeded(c.seed), M = { i: 'p' + c.seed, n: 1, seed: c.seed % 99991, c: [0, PLANES[c.id], 1500, 0], a: 0, S: [['a', 'A', c.id, 0, ''], ['b', 'B', c.id, 1, '']], w: [0, 0] }, ws = W.map((A, i) => { const w = A.DUEL.make(M, 'ab'[i]); A.JUKE.on(w, { calm: true }); return w; }), m = [{ way: 0 }, { way: 0 }], q = [0, 1].map(i => ({ wit: .55, wise: 0, seed: c.seed * 7 + i + 1 })); let n = 0;
    while (ws[0].t < 2.4) { ws.forEach((w, i) => { W[i].stepFight(w, W[i].pilot(w.me, w.foe, { x: 0, y: 0 }, 'auto', S, w), S); w.fx.length = 0; }); if (++n % 4 === 0) link(W, ws); }
    const a = ws[0].me, b = ws[1].me, vs = a.best.vs, h = Math.min(c.r * .9, c.dh * W[0].boomRoom(a)), flat = Math.sqrt(c.r * c.r - h * h), side = rnd() < .5 ? -1 : 1, off = side * c.off, head = rnd() * 6.283, alt = PLANES[c.id];      // 自分は原点の上、機首は -Z。相手は機首から off だけ横
    const st = [{ pos: [0, alt + h, 0], f: [0, 0, -1], V: vs * (.72 + .2 * rnd()) }, { pos: [Math.sin(off) * flat, alt, -Math.cos(off) * flat], f: [Math.sin(head), 0, Math.cos(head)], V: vs * (.9 + .15 * rnd()) }];
    for (const i of [0, 1]) { const p = ws[i].me, s = st[i]; Object.assign(p, { pos: s.pos.slice(), f: s.f.slice(), nose: s.f.slice(), u: [0, 1, 0], cu: [0, 1, 0], V: s.V, n: 1, w: 0, trace: [], move: null, hp: 100 }); }
    for (const w of ws) { w.hot = true; w.pass = w.t; w.gap = 0; Object.assign(w.net, { lock: null, rest: 0, edge: 0 }); }
    link(W, ws); link(W, ws); for (let z = 0; z < 2; z++) ws.forEach((w, i) => { W[i].stepFight(w, { L: [0, 1, 0], thr: 1, fire: false }, S); w.fx.length = 0; }); for (const i of [0, 1]) { ws[i].foe.pos = st[1 - i].pos.slice(); ws[i].foe.off = [0, 0, 0]; }
    const t0 = ws[0].t, V0 = a.V; let over = 0, no = '', len = 0, steep = 0, deep = 0, fast = 0, aim = 0, low = 1e9, hang = null, near = 1e9; if (press) { const r = W[0].startMove(ws[0], a, ws[0].foe, 'boom', { x: 0, y: 0 }); if (!r.ok) no = r.no; hang = a.move; }
    while (ws[0].t - t0 < o.T) {
      ws.forEach((w, i) => { W[i].stepFight(w, turn(W[i], w, m[i], q[i]), S); w.fx.length = 0; }); if (hang && a.move === hang) { len += S; steep = Math.max(steep, -a.f[1]); if (a.f[1] < -.42) deep += S; fast = Math.max(fast, a.V - V0); const s = W[0].aimAt(a, ws[0].foe, 0); near = Math.min(near, s.r); if (s.r < 900 && s.err < .05 + 6 / s.r) aim += S; } low = Math.min(low, a.pos[1] - a.ground);
      if (++n % 4 === 0) link(W, ws); if ((ws[0].over || ws[1].over) && over++ > 60) break; }
    const hurt = p => 100 - Math.max(0, p.alive ? p.hp : 0); return { d: hurt(b) - hurt(a), no, len, steep, deep, fast, aim, near: near > 1e8 ? 0 : near, dead: a.alive ? 0 : 1, end: hang?.ev?.end || '' };
  }
  ALL.forEach((c, j) => { if (j % of === mine) out.push({ ...c, stay: from(c, false).d, go: from(c, true) }); }); return out;
}
function table(all) {
  const mean = L => L.reduce((a, b) => a + b, 0) / (L.length || 1), err = L => { const m = mean(L); return Math.sqrt(mean(L.map(v => (v - m) ** 2)) / (L.length || 1)); }, n1 = (v, w = 6, d = 1) => v.toFixed(d).padStart(w);
  const line = (name, A) => { const no = A.filter(x => x.go.no).length, L = A.filter(x => !x.go.no), d = L.map(x => x.go.d - x.stay), g = k => mean(L.map(x => x.go[k])); console.log(`${String(name).padEnd(12)} ${String(A.length).padStart(4)}번 ${no ? `못 누름 ${no} ` : ''} 그대로 ${n1(mean(L.map(x => x.stay)))}  누름 ${n1(g('d'))}  차 ${n1(mean(d))} ±${err(d).toFixed(1)}   내리꽂음 ${n1(g('len'), 4)}초  각 ${n1(Math.asin(Math.min(1, g('steep'))) * 57.3, 3, 0)}도  깊이 ${n1(g('deep'), 4)}초  더 빨라짐 ${n1(g('fast') * 3.6, 4, 0)}km/h  조준 ${n1(g('aim'), 4)}초  가장 가까이 ${n1(g('near'), 4, 0)}m  도중에 끊김 ${n1(100 * mean(L.map(x => x.go.end === 'hand' || x.go.end === 'stall' ? 1 : 0)), 3, 0)}%`); };
  line('전체', all); for (const by of o.by.split('+')) { const K = { dh: x => '높이 x' + x.dh, r: x => x.r + 'm', off: x => '방향 ' + x.off, plane: x => x.id, 'dh*r': x => `x${x.dh} ${x.r}m` }[by]; console.log(); for (const k of [...new Set(all.map(K))]) line(k, all.filter(x => K(x) === k)); }
}
