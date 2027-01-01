/* 機動ごとに、画面が勧めた時に押すと得か損かを、画面なしで量る
     node movepay.js [n=機体ごとの試合数] [only=f86,f16c]        例: node movepay.js n=6      手元の計算機の数だけ並べて走る。n=1 で1分ほど
   練習の相手の操縦どうしを戦わせ、勧め(moves.js の advise)が出た場面を写し取る。そこから 30 秒を「そのまま回り続ける」と「勧められた機動を押す」の2通りで飛ばし、与えた傷 − 受けた傷 を比べる
   차 が 0 より大きければ、押した方が得。± は平均の誤差。行の終わりは機動がどう終わったか(실속 が多ければ、機動の形に無理がある)。機動や勧めの決まりを変えたら走らせる */
const os = require('os'), { spawn } = require('child_process'), { world, seeded, link, args } = require('./headless.js'), [, o] = args({ n: 2, only: '', part: '' });
const PLANES = { p51: 1700, yak9p: 1700, f86: 2600, mig15: 2600, f5e: 2300, mig21: 2300, f4e: 2300, f16c: 2500, mig29: 2500, kf21: 2600 }, LIST = Object.keys(PLANES).filter(id => !o.only || o.only.split(',').includes(id));
if (!o.part) {      // 親: 手分けして走らせ、まとめて出す
  const k = Math.min(LIST.length, os.cpus().length), all = []; let left = k;
  for (let i = 0; i < k; i++) { const c = spawn(process.execPath, [__filename, `n=${o.n}`, `only=${o.only}`, `part=${i}/${k}`], { stdio: ['ignore', 'pipe', 'inherit'] }); let s = ''; c.stdout.on('data', d => s += d); c.on('close', () => { all.push(...JSON.parse(s || '[]')); if (!--left) table(all); }); }
} else process.stdout.write(JSON.stringify(part(...o.part.split('/').map(Number))));
function part(mine, of) {
  const W = [0, 1].map(() => world('DUEL, JUKE, stepFight, pilot, startMove, advise, STEP')), S = W[0].STEP, out = [], turn = (A, w, m, q) => A.pilot(w.me, w.foe, w.t < A.DUEL.READY ? { x: 0, y: 0 } : A.DUEL.brain(w, m, q, A.STEP), 'auto', A.STEP, w);
  const make = (id, seed) => { const M = { i: 'w' + seed, n: 1, seed: seed % 99991, c: [0, PLANES[id], 1500, 0], a: 0, S: [['a', 'A', id, 0, ''], ['b', 'B', id, 1, '']], w: [0, 0] }; return W.map((A, i) => { const w = A.DUEL.make(M, 'ab'[i]); A.JUKE.on(w, { calm: true }); return w; }); };
  const hands = seed => [0, 1].map(i => ({ wit: .55, wise: 0, seed: seed * 7 + i + 1 })), pose = p => ({ pos: p.pos.slice(), f: p.f.slice(), u: p.u.slice(), V: p.V, n: p.n, w: p.w });
  function from(id, st, seed, mv) {      // 写し取った場面から 30 秒。mv が空なら何も押さない
    const ws = make(id, seed), m = [{ way: 0 }, { way: 0 }], q = hands(seed); let n = 0; while (ws[0].t < 2.4) { ws.forEach((w, i) => { W[i].stepFight(w, W[i].pilot(w.me, w.foe, { x: 0, y: 0 }, 'auto', S, w), S); w.fx.length = 0; }); if (++n % 4 === 0) link(W, ws); }
    for (const i of [0, 1]) { const p = ws[i].me, s = st[i]; Object.assign(p, { pos: s.pos.slice(), f: s.f.slice(), nose: s.f.slice(), u: s.u.slice(), cu: s.u.slice(), V: s.V, n: s.n, w: s.w, trace: [], move: null, hp: 100 }); }
    for (const w of ws) { w.hot = true; w.pass = w.t; w.gap = 0; Object.assign(w.net, { lock: null, rest: 0, edge: 0 }); }
    link(W, ws); link(W, ws); for (let z = 0; z < 2; z++) ws.forEach((w, i) => { W[i].stepFight(w, { L: w.me.u.map(v => v * w.me.n), thr: 1, fire: false }, S); w.fx.length = 0; }); for (const i of [0, 1]) { ws[i].foe.pos = st[1 - i].pos.slice(); ws[i].foe.off = [0, 0, 0]; }
    const a = ws[0].me, b = ws[1].me, t0 = ws[0].t; let over = 0, r = null, hang = null, len = 0, slow = 9; if (mv) { r = W[0].startMove(ws[0], a, ws[0].foe, mv, { x: 0, y: 0 }); hang = a.move; }
    while (ws[0].t - t0 < 30) { ws.forEach((w, i) => { W[i].stepFight(w, turn(W[i], w, m[i], q[i]), S); w.fx.length = 0; }); if (hang && !len) { slow = Math.min(slow, a.V / a.Vs); if (a.move !== hang) len = ws[0].t - t0; } if (++n % 4 === 0) link(W, ws); if ((ws[0].over || ws[1].over) && over++ > 60) break; }
    const hurt = p => 100 - Math.max(0, p.alive ? p.hp : 0); return { d: hurt(b) - hurt(a), no: r && !r.ok ? r.no : '', end: hang?.ev?.end || '', len, slow };
  }
  LIST.forEach((id, j) => {
    if (j % of !== mine) return; const no = Object.keys(PLANES).indexOf(id);
    for (let k = 0; k < o.n; k++) {
      const seed = 91000 + no * 100 + k, ws = make(id, seed), m = [{}, {}], q = hands(seed); let n = 0, last = -9; const was = ['', ''];
      while (ws[0].t < 110 && !ws[0].over && !ws[1].over) {
        ws.forEach((w, i) => { W[i].stepFight(w, turn(W[i], w, m[i], q[i]), S); w.fx.length = 0; }); if (++n % 4 === 0) link(W, ws);
        if (ws[0].hot && n % 30 === 0 && ws[0].t - last > 4) for (const i of [0, 1]) { const w = ws[i], me = w.me; if (me.move || ws[0].t - last <= 4) continue; const g = W[i].advise(w, me, w.rush?.hunter?.o || w.foe); if (g && g === was[i]) { last = ws[0].t; out.push({ id, seed: seed * 100 + (n / 30 | 0), st: [pose(me), pose(ws[1 - i].me)], mv: g }); } was[i] = g; }      // .5 秒続けて勧めた物だけ
      }
    }
  });
  for (const x of out) { x.stay = from(x.id, x.st, x.seed, '').d; x.go = from(x.id, x.st, x.seed, x.mv); delete x.st; } return out;
}
function table(all) {
  const M = L => L.reduce((a, b) => a + b, 0) / (L.length || 1), E = L => { const m = M(L); return Math.sqrt(M(L.map(v => (v - m) ** 2)) / (L.length || 1)); }, n1 = (v, w = 6) => v.toFixed(1).padStart(w);
  const ENDS = { done: '끝까지', hand: '스스로 멈춤', stall: '실속', next: '다른 기동으로', '': '그 전에 싸움이 끝남' }, line = (name, L) => { const d = L.map(x => x.go.d - x.stay), e = {}; for (const x of L) { const k = x.go.no ? `못 함(${x.go.no})` : ENDS[x.go.end]; e[k] = (e[k] || 0) + 1; } console.log(`${name.padEnd(10)} ${String(L.length).padStart(4)}번  그대로 ${n1(M(L.map(x => x.stay)))}  누름 ${n1(M(L.map(x => x.go.d)))}  차 ${n1(M(d))} ±${E(d).toFixed(1)}  걸린 ${M(L.map(x => x.go.len)).toFixed(1)}초  가장 느릴 때 실속의 ${M(L.map(x => x.go.slow)).toFixed(2)}배  ${Object.entries(e).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / L.length).toFixed(0)}%`).join(' ')}`); };
  line('전체', all); for (const k of [...new Set(all.map(x => x.mv))].sort()) line(k, all.filter(x => x.mv === k));
}
