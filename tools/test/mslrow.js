/* 訓練の表の「미사일이 날아올 때」の行を測り直す。ミサイルやフレアの決まり(missile.js, halls.js)、訓練の始まりの姿勢、代わりの操縦(drill.js の STAND_IN)を変えたら、画面に出る成功率と見本が古くなるので走らせる。画面は使わない
     node mslrow.js rate all n=100 > rate.txt      成功率。1組 10 秒ほど。分けて並べて走らせてもよい(rate f5e:mig21,mig21:f5e …)
     node mslrow.js demo all n=40 > demo.txt       見本に使う場面。機動の効き目がはっきり見える飛行を選ぶ
     node mslrow.js put rate.txt demo.txt          drilltab.js, newtab.js, demotab.js に書き込む。その後 tools/stamp.py
   書き換えるのは、目標を果たした割合(1番目)と代表の場面の種(4番目)。最後まで戦った勝率(3番目)は win=24 のように数を付けた時だけ測り直す
   ほかの状況(guns, rush, over …)の表を作った道具(t_make.js, demo_make.js など)は、このリポジトリに残っていない */
'use strict';
const fs = require('fs'), path = require('path'), { world, args, SITE } = require('./headless.js'), A = world('mockDrill, standIn, drillFits, DRILL, LOADOUT, EXPERT, STAND_IN, DRILL_TAB, stepFight, pilot, STEP, sows');
const AT = [0, 1500], [pos, o] = args({ n: 0, win: 0 }), kind = pos[0], SKILLS = ['rookie', 'vet'], MOVES_ = ['', ...A.DRILL.msl.try], q_ = (me, foe, skill, i) => ({ me, foe, skill, seed: 31 + i * 7919, at: AT, assist: true });      // AT は game.js の PLACES の初め
/* 訓練の後も、最後まで戦わせる */
function fightOn(r) { const w = r.w, m = { t: 0, c: { x: 0, y: 0 } }; let k = 0; while (!w.over && w.now < 150 && k++ < 2e4) { m.t -= A.STEP; if (m.t <= 0) { m.t = A.STAND_IN.step; const c = A.standIn(w.me, w.foe, w, m, A.STAND_IN); m.c = w.me.move ? { x: 0, y: 0, flare: c.flare } : c; } A.stepFight(w, A.pilot(w.me, w.foe, m.c, 'auto', A.STEP, w), A.STEP); m.c.flare = 0; w.fx.length = 0; } return !!(w.over && w.over.win); }
function rate(me, foe, n) {
  const out = {}; for (const skill of SKILLS) out[skill] = MOVES_.map(mv => {
    let good = 0, win = 0; const S = []; for (let i = 0; i < n; i++) { const q = q_(me, foe, skill, i), r = A.mockDrill('msl', mv, q); if (r.no) return 0; good += r.res.ok; S.push([q.seed, r.res.ok ? 1 : 0, +r.res.score.toFixed(3)]); if (i < o.win) win += fightOn(r); }
    const p = Math.round(100 * good / n), L = S.filter(s => s[1] === (p >= 50 ? 1 : 0)).sort((a, b) => a[2] - b[2]); return [p, 0, o.win ? Math.round(100 * win / o.win) : -1, (L[L.length >> 1] || S[0])[0]];      // 代表の場面は、多い方の結果のうち、点が真ん中の飛行
  }); return [out, ''];
}
function demo(me, foe, n) {
  const out = {}, why = [], flares = A.sows(me); for (const skill of SKILLS) { const bare = {}; out[skill] = MOVES_.map(mv => {
    const C = []; for (let i = 0; i < n; i++) {
      const q = q_(me, foe, skill, i), r = A.mockDrill('msl', mv, q, A.EXPERT); if (r.no) break; const b = bare[i] ??= A.mockDrill('msl', '', q), w = r.w, M = w.tape.missiles.filter(m => m.by_ === 'foe'), F = w.events.filter(e => e.k === 'flare' && e.by === 'me'); if (!M.length) continue;
      const safe = w.me.hp > 99, key = F.length && F[0].key, need = !b.no && !b.res.ok, s = (r.res.ok ? 20 : 0) + (safe ? 6 : 0) + (key ? 4 : 0) + (M[0].why === (flares ? 'flare' : 'cold') ? 5 : 0) + (need ? 3 : 0) + (M.length === 1 ? 2 : 0) + r.res.score - (F.length > 3 ? .5 : 0) - Math.max(0, (M[0].r0 || 0) - 1800) / 2000; C.push([s, i, [r.res.ok ? '성공' : '실패', safe ? '무사' : '맞음', flares ? key ? '때맞춤' : '일찍' : '', `미사일 ${M.length}`, M[0].why].filter(Boolean).join(' ')]);
    } if (!C.length) { why.push('-'); return -1; } C.sort((a, b) => b[0] - a[0]); why.push(C[0][2]); return C[0][1];
  }); } return [out, why.join(' | ')];
}
function put(files) {
  const R = {}, D = {}, done = []; for (const f of files) for (const l of fs.readFileSync(f, 'utf8').split('\n')) if (l[0] === '{') for (const [k, v] of Object.entries(JSON.parse(l))) (v.rookie.some(Array.isArray) ? R : D)[k] = v;
  for (const fn of ['drilltab.js', 'newtab.js', 'demotab.js']) {
    const f = path.join(SITE, fn); let cur = ''; fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split('\n').map(l => {
      cur = l.match(/^  '([a-z0-9]+:[a-z0-9]+)': \{/)?.[1] || cur; let m = l.match(/^    msl: \{ rookie: (\[.*?\]\]|\[.*?\]), vet: (\[.*\]) \}(,?)\s*$/);
      if (m && R[cur]) { const mix = (old, N) => JSON.stringify(old.map((a, i) => { const b = N[i]; return !a || !b ? b : [b[0], a[1], b[2] < 0 ? a[2] : b[2], b[3]]; })); done.push(`${fn} ${cur}`); return `    msl: { rookie: ${mix(JSON.parse(m[1]), R[cur].rookie)}, vet: ${mix(JSON.parse(m[2]), R[cur].vet)} }${m[3]}`; }
      m = l.match(/^  '([a-z0-9]+:[a-z0-9]+)': \{ guns: /); if (m && D[m[1]] && /\bmsl: \{/.test(l)) { done.push(`${fn} ${m[1]} 시범`); return l.replace(/\bmsl: \{ rookie: \[[^\]]*\], vet: \[[^\]]*\] \}/, `msl: { rookie: ${JSON.stringify(D[m[1]].rookie)}, vet: ${JSON.stringify(D[m[1]].vet)} }`); } return l;
    }).join('\n'));
  } console.log(`${done.length}줄을 고침\n${done.map(d => '  ' + d).join('\n')}`);
}
if (kind === 'put' && pos.length > 1) return put(pos.slice(1)); if (kind !== 'rate' && kind !== 'demo') { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(1); }
const ALL = Object.keys(A.DRILL_TAB).filter(k => A.DRILL_TAB[k].msl);
for (const k of !pos[1] || pos[1] === 'all' ? ALL : pos[1].split(',')) { const [me, foe] = k.split(':'), t = Date.now(); if (!A.drillFits(A.DRILL.msl, foe)) { console.log(`# ${k} 상대가 열추적 미사일을 싣지 않아 건너뜀`); continue; } const [r, s] = (kind === 'rate' ? rate : demo)(me, foe, o.n || (kind === 'rate' ? 100 : 40)); console.log(JSON.stringify({ [k]: r })); console.log('#', k, `${((Date.now() - t) / 1000).toFixed(0)}초`, s); }
