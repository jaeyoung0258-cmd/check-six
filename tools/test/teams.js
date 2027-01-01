/* 卓(table.js)を人数分並べ、隊の戦いを最後まで進めてみる。画面も回線も使わず、本物の決まり(versus.js)で戦わせる
     node tools/test/teams.js [名前…] [fps=120]      名前を付けなければ全部。friends open late leave boss lost back eight last idle solo。fps は画面の速さ。速いほど1コマに進む歩数が減る
     node tools/test/teams.js time 편당인원 시대 [種類 [試合数]]      ひとりと 컴퓨터 で本当の長さの試合をして、1判ずつの長さ、終わり方、撃墜数を出す(釣り合いを見る時)
   人の代わりに、人の席も 연습 상대 の腕前で飛ばす。1判は LONG 秒に縮めてある */
'use strict';
const { world } = require('./headless.js'); const BASE = +(process.argv.find(a => a.startsWith('fps='))?.slice(4) || 60); let now = 1000, FPS = BASE; const LONG = 26;
const W = world('TABLE, DUEL, JUKE, WIRE, STEP, pilot, stepFight, HALLS', ['maps', 'wire', 'table'], { __clock: () => now }), { TABLE, DUEL, JUKE, WIRE, STEP, HALLS } = W; const REAL = { ...DUEL.MODES[0] }, span = (T, more = 0) => Object.assign(DUEL.MODES[0], { T, more }); span(LONG);
const ok = (c, s) => { console.log(c ? ' 통과' : '!! 실패', s); if (!c) process.exitCode = 1; return c; };
/* 回線。wire.js の hub に、線だけが切れる事(cut)と、挨拶して出る事の区別を足した物 */
function net(delay = 60) {
  const H = WIRE.hub(delay), cut = new Set(), byes = new Set(); return { cut, join() { const l = H.join(), me = l.peers().find(p => p.sameTab).peer, lost = {}; return { ...l, me, leave() { byes.add(me); l.leave(); }, bye: id => byes.has(id), room() {}, peers: () => l.peers().filter(p => { if (p.sameTab) return true; const off = cut.has(me) || cut.has(p.peer); if (!off) { lost[p.peer] = 0; return true; } lost[p.peer] ||= now; return now - lost[p.peer] < 7000; }).map(p => lost[p.peer] ? { ...p, presence: lost[p.peer + '!'] ||= p.presence } : (delete lost[p.peer + '!'], p)) }; } };
}
/* 端末1つ。o: { size, guest, open, plane, soft 弾の効き目(短い判でも落ちるように) } */
let no = 0; function dev(N, name, o = {}) {
  const line = N.join(), D = WIRE.desk(line), P = { name, net: N, id: line.me, line, log: [], on: true, B: null, over: [], busy: 0 }, k = ++no;
  const T = P.T = TABLE.sit(D, { name, plane: o.plane || ['p51', 'yak9p'][k % 2], paint: '', era: 0, map: 0, duo: 0, size: o.size || 2, guest: !!o.guest }, {
    load: async (M, again) => { P.log.push(`load ${M.n} ${again ? 1 : 0}`); }, place: () => [0, 0, 0, 0], change() {}, last: () => '', busy: () => P.busy, out(M) { P.log.push('out'); P.B = null; }, lost() { P.log.push('lost'); },
    begin(w, M) { JUKE.on(w); if (o.soft) for (const v of [w, ...T.crew.map(B => B.w)]) v.me.soft = o.soft; P.B = { w, m: {}, lag: 0, q: TABLE.witOf(k * 31 + M.n) }; P.log.push('go ' + M.n); P.busy = 2; }, over(M) { P.over.push(M); P.log.push('over'); P.B = null; } });
  if (o.open) { T.open = 1; D.put({ g: 1 }); } P.hide = v => { P.on = !v; D.put({ z: v ? 1 : null }); }; P.quit = () => { T.giveUp(); P.B = null; P.busy = 0; }; P.leave = () => { P.gone = true; T.leave(); };
  return P;
}
/* 全員を ms だけ進める。until が真になったら、そこで止める */
async function run(L, ms, until) {
  for (const end = now + ms; now < end;) { now += 1000 / FPS; for (const P of L) { if (P.gone || !P.on) continue; P.T.frame(); const B = P.B; if (!B || P.T.w !== B.w) continue; if (!B.w.over) { B.lag += DUEL.due(B.w, P.T.time(), B.lag); for (let n = 0; B.lag >= STEP && n < 40; n++) { W.stepFight(B.w, W.pilot(B.w.me, B.w.foe, B.w.t < DUEL.READY || B.w.over ? { x: 0, y: 0 } : DUEL.brain(B.w, B.m, B.q, STEP), 'auto', STEP, B.w), STEP); B.lag -= STEP; } } B.w.fx.length = 0; } haunt(L); for (let i = 0; i < 3; i++) await 0; if (until && until()) return true; } return !until;
}
/* どのコマでも確かめる事。飛ばしている人の世界で落ちた機体が、ほかの人の画面にいつまでも残っていないか */
const ghosts = new Set(); let cutAt = -1e9;
function haunt(L) {
  const own = {}, H = L.filter(P => !P.gone && P.on && P.T.w); if (H.some(P => P.net.cut.size)) cutAt = now; if (now - cutAt < 3000) return;
  for (const P of H) for (const w of [P.T.w, ...P.T.crew.map(B => B.w)]) if (!w.me.alive) { w.goneAt ||= now; (own[w.net.key] ||= {})[w.net.mine] = w.goneAt; }
  for (const P of H) { const N = P.T.w.net; for (const [k, t] of Object.entries(own[N.key] || {})) if (N.by[k].alive && !P.T.w.over && now - t > 1000) ghosts.add(`${P.name}의 화면 ${N.key} ${k}번`); }
}
const seats = P => P.T.M ? P.T.M.S.map(q => TABLE.isBot(q[0]) ? q[0][0] === '~' ? '-' : 'c' : q[1]).join(' ') : '', all = (L, f) => L.every(f), same = (L, f) => new Set(L.map(f)).size === 1, st = P => P.T.M ? `${P.T.M.st} ${P.T.M.n}` : '-';
const press = (...L) => L.forEach(P => P.T.setReady(true)), flying = (L, n) => () => all(L, P => P.T.w && !P.T.w.over && P.T.launched === `${P.T.M.i}/${n}`), show = P => `${seats(P)} | ${P.T.M?.w} | ${P.T.M?.K}`;
const alive = (P, i) => P.T.w.net.by[i].alive;
const CASE = {
  /* 友だち2人が、링크で2대2。同じ隊になり、向かいは 컴퓨터 */
  async friends() {
    span(50); const N = net(), A = dev(N, 'A', { soft: 9 }); await run([A], 1600); const B = dev(N, 'B', { guest: 1, soft: 9 }), L = [A, B]; await run(L, 1800); ok(A.T.sides().join() === '0,0' && B.T.sides().join() === '0,0', '두 친구가 같은 편 ' + A.T.sides());
    press(A); await run(L, 400); ok(!A.T.options()[5], '한 사람만 결정하면 기다림'); press(B); await run(L, 400); ok(A.T.options()[5] === 1 && B.T.options()[5] === 1, '기종으로'); press(A, B); await run(L, 3000, flying(L, 1)); ok(seats(A) === 'A B c c' && seats(A) === seats(B), '자리 ' + show(A));
    ok(A.T.crew.length === 1 && B.T.crew.length === 1, `컴퓨터를 나눠 맡음 ${A.T.crew.length} ${B.T.crew.length}`); await run(L, 9000); { const gap = (P, Q) => P.T.w.net.by.map((o, i) => { const R = Q.T.w.net.by[i]; return Math.hypot(...o.pos.map((v, j) => v - R.pos[j])); }).map(v => Math.round(v)).join(); ok(all([...A.T.w.net.by.keys()], i => Math.hypot(...A.T.w.net.by[i].pos.map((v, j) => v - B.T.w.net.by[i].pos[j])) < 60), '두 화면에서 네 대의 자리가 같음(m) ' + gap(A, B)); }
    ok(await run(L, 620000, () => all(L, P => P.over.length)), '경기가 끝남 ' + show(A)); /* 引き分けが続くと 9 判まで行く */ ok(same(L, P => JSON.stringify([P.T.M.w, P.T.M.K, P.T.M.L])), '두 화면의 결과가 같음'); ok(Math.max(...A.T.M.w) === 3 || A.T.M.n === 9, `판 ${A.T.M.n}`); ok(A.T.M.K.reduce((a, b) => a + b) > 0, '격추 수 ' + A.T.M.K); console.log('   ', A.log.join(', '));
    A.busy = B.busy = 2; press(A); await run(L, 600); ok(A.T.M.st === 'over', '한 사람만 다시 누르면 기다림'); press(B); await run(L, 3000, flying(L, 1)); ok(st(A) === 'go 1' && st(B) === 'go 1', '다시 붙기'); span(LONG);
  },
  /* だれでも入れる部屋。最初の人が来たら기종へ。人の少ない隊から埋まる */
  async open() {
    const N = net(), A = dev(N, 'A', { open: 1 }); A.T.setVote(1, 3); await run([A], 1600); ok(!A.T.options()[5], '혼자일 때는 시대와 맵'); const B = dev(N, 'B', { guest: 1 }); await run([A, B], 1700); const C = dev(N, 'C', { guest: 1 }), L = [A, B, C]; await run(L, 1700); ok(all(L, P => P.T.options()[5] === 1 && P.T.options()[0] === 1 && P.T.options()[4] === 3), '사람이 오면 방장이 고른 것으로 기종으로 ' + C.T.options()); ok(A.T.sides().slice().sort().join() === '0,0,1' && A.T.sides()[0] === 0 && A.T.sides()[1] === 1, '적은 편부터 ' + A.T.sides());
    press(A, B); await run(L, 1000); ok(A.T.rush() > 12 && Math.abs(A.T.rush() - C.T.rush()) < .3, `셋 중 둘이 준비하면 기다리는 시간이 보임 ${A.T.rush()?.toFixed(1)} ${C.T.rush()?.toFixed(1)}`); await run(L, 20000, flying([A, B], 1)); ok(seats(A) === 'A c B c', 'C 없이 시작 ' + seats(A)); ok(!C.T.w && C.T.M.st === 'go', 'C는 대기실에서 경기가 보임');
    press(C); ok(await run(L, 90000, () => C.T.w && C.T.M.n === 2), '다음 판에 C가 들어옴 ' + show(A)); ok(seats(A).split(' ').includes('C') && same(L, seats), '자리 ' + seats(C)); ok(C.log[0] === 'load 1 0' && A.log.includes('load 1 1'), '새로 온 사람은 처음부터, 있던 사람은 이어서 읽음 ' + A.log); await run(L, 5000); ok(all(L, P => P.T.w.net.by.every(o => o.alive || o.down)), '셋 다 나는 중');
  },
  /* 途中で抜ける。その席と、その人の 컴퓨터 の席は落ち、次の判で 컴퓨터 が入る */
  async leave() {
    const N = net(), A = dev(N, 'A', { open: 1 }); await run([A], 1600); const B = dev(N, 'B', { guest: 1 }), L = [A, B]; await run(L, 2000); press(A, B); await run(L, 4000, flying(L, 1)); ok(seats(A) === 'A c B c', '자리 ' + seats(A)); await run(L, 6000); const k = B.T.crew[0].k; B.leave(); await run([A], 300); ok(!alive(A, 2) && !alive(A, k) && A.T.w.foe, `나간 사람과 그 사람이 맡은 컴퓨터(${k})가 사라짐 ` + seats(A)); ok(A.T.M.st === 'go', '경기는 이어짐');
    ok(await run([A], 60000, () => A.T.M.n === 2 && A.T.w && !A.T.w.over), '다음 판 ' + show(A)); ok(seats(A) === 'A c c c' && A.T.crew.length === 3, '빈자리를 컴퓨터가 채움 ' + A.T.crew.length); ok(await run([A], 400000, () => A.over.length), '끝까지 ' + show(A));
  },
  /* 進みを書く人が抜ける。次の人が引き継ぎ、いまの判はそのまま続く */
  async boss() {
    const N = net(), A = dev(N, 'A', { open: 1 }); await run([A], 1600); const B = dev(N, 'B', { guest: 1 }), C = dev(N, 'C', { guest: 1 }), L = [A, B, C]; await run(L, 2200); press(A, B, C); await run(L, 4000, flying(L, 1)); await run(L, 5000); const w = B.T.w, z = B.T.M.z; A.leave(); await run([B, C], 400); ok(B.T.M.hb === B.id && C.T.M.hb === B.id && B.T.M.z > z, 'B가 이어받음'); ok(B.T.w === w && B.log.filter(s => s === 'go 1').length === 1, '하던 판이 그대로'); ok(!alive(B, 0) && !alive(C, 0), 'A의 기체가 빠짐 ' + seats(C));
    ok(await run([B, C], 60000, () => all([B, C], P => P.T.M.n === 2 && P.T.w && !P.T.w.over)), '다음 판 ' + show(B)); ok(same([B, C], seats) && !seats(B).includes('-'), '자리 ' + seats(B)); await run([B, C], 3000); ok(Math.abs(B.T.time() - C.T.time()) < .05, `두 화면의 시계 ${B.T.time().toFixed(2)} ${C.T.time().toFixed(2)}`);
    /* 始まる前の間に抜ける */ await run([B, C], 60000, () => C.T.M.n === 3); const at = C.T.at; B.leave(); ok(await run([C], 20000, flying([C], 3)), '판이 시작되기 직전에 나가도 시작됨 ' + show(C)); ok(Math.abs(C.T.start - at) < 40, `시작 시각이 그대로 ${Math.round(C.T.start - at)}ms`);
  },
  /* 線だけが切れて、戻る。席は 컴퓨터 に渡り、次の判に戻れる */
  async lost() {
    const N = net(), A = dev(N, 'A', { open: 1 }); await run([A], 1600); const B = dev(N, 'B', { guest: 1 }), C = dev(N, 'C', { guest: 1 }), L = [A, B, C]; await run(L, 2200); press(A, B, C); await run(L, 4000, flying(L, 1)); await run(L, 3000); N.cut.add(A.id); await run(L, 9000); ok(B.T.M.hb === B.id && !seats(B).includes('A'), 'A가 끊긴 것으로 봄 ' + seats(B)); ok(A.T.M.hb === A.id && seats(A) === 'A c B C' || seats(A) === 'A C B c', 'A는 혼자 정하지 않고 기다림 ' + seats(A)); N.cut.delete(A.id); await run(L, 1500); ok(same(L, P => P.T.M.hb + P.T.M.z), '다시 이어지면 같은 진행을 봄 ' + L.map(P => P.T.M.hb + P.T.M.z)); ok(A.log.includes('out') && A.T.ready, 'A는 대기실로, 준비된 채로 ' + A.log);
    ok(await run(L, 90000, () => A.T.w && !A.T.w.over && seats(B).split(' ').includes('A')), '다음 판에 A가 돌아옴 ' + seats(B)); await run(L, 2000); ok(same(L, seats) && all(L, P => P.T.launched === L[0].T.launched), '셋 다 같은 판');
  },
  /* 自分でやめて待合室へ。また準備を押せば戻れる。画面を離れた人は10秒で席を空ける */
  async back() {
    const N = net(), A = dev(N, 'A', { open: 1 }); await run([A], 1600); const B = dev(N, 'B', { guest: 1 }), L = [A, B]; await run(L, 2000); press(A, B); await run(L, 4000, flying(L, 1)); await run(L, 3000); B.quit(); await run(L, 500); ok(seats(A) === 'A c - -' || seats(A) === 'A - - c', 'B의 자리가 빔 ' + seats(A)); ok(!B.T.quitOf && !B.T.w, 'B는 대기실'); press(B); ok(await run(L, 60000, () => B.T.w && !B.T.w.over), '다시 준비하면 다음 판에 돌아옴 ' + seats(A)); await run(L, 3000);
    const n = A.T.M.n; B.hide(true); await run(L, 9000); ok(seats(A).includes('B'), '잠깐 가린 동안은 자리가 남음'); await run(L, 2500); ok(!seats(A).includes('B') || A.T.M.n > n, '10초 넘게 가리면 자리를 비움 ' + seats(A)); B.hide(false); await run(L, 1000); ok(B.log.includes('out'), '돌아오면 대기실'); ok(await run(L, 90000, () => { if (A.T.M.st === 'over' && !A.T.ready) press(A, B); return B.T.w && !B.T.w.over && seats(A).includes('B'); }), '그다음 판에 돌아옴 ' + seats(A));      // 待つ間に試合が終わっていれば、もう1度始める
  },
  /* つながる前に先に座ってしまった客。戸主がいつも先 */
  async late() {
    const N = net(), A = dev(N, 'A', { open: 1 }); await run([A], 1600); const B = dev(N, 'B', { guest: 1 }); N.cut.add(B.id); await run([A, B], 1600); ok(A.T.order === 1, 'A 1'); N.cut.delete(B.id); await run([A, B], 800); ok(A.T.order === 1 && B.T.order === 2 && B.T.roster()[0].id === A.id, `늦게 이어져도 방장이 먼저 ${A.T.order} ${B.T.order}`);
  },
  /* 8人で4대4 */
  async eight() {
    const N = net(), L = [dev(N, 'A', { open: 1, size: 4 })]; await run(L, 1600); for (const c of 'BCDEFGH') { L.push(dev(N, c, { guest: 1, size: 4 })); await run(L, 1500); } ok(L[7].T.sides().join('') === '01010101', '편 ' + L[7].T.sides()); L[7].T.setSide(0); await run(L, 300); ok(L[0].T.sides()[7] === 1, '찬 편으로는 못 감 ' + L[0].T.sides()); press(...L); ok(await run(L, 5000, flying(L, 1)), '여덟이 날기 시작 ' + seats(L[3])); ok(all(L, P => !P.T.crew.length), '컴퓨터 없음'); await run(L, 6000); ok(await run(L, 60000, () => all(L, P => P.T.M.n === 2)), '한 판이 끝나고 다음 판 ' + show(L[5])); ok(same(L, show), '여덟 화면이 같음');
  },
  /* 컴퓨터が隊の最後の1機になる時。1コマに1歩しか進まない速い画面(120Hz)でも、落ちた知らせがほかの世界へ届き、判はそこで終わる */
  async last() {
    FPS = 120; const N = net(), A = dev(N, 'A', { open: 1 }), fell = async B => { B.w.me.hp = 0; B.w.me.why = 'fire'; await run([A], 400); ok(!alive(A, B.k), `컴퓨터(${B.k})가 떨어진 것이 보임 체력 ${A.T.w.net.by[B.k].hp}`); }; await run([A], 1600); press(A); await run([A], 1500); press(A); ok(await run([A], 9000, flying([A], 1)), '혼자 시작 ' + show(A)); await run([A], 4000);
    for (const B of A.T.crew.filter(B => A.T.M.S[B.k][3] !== A.T.side)) await fell(B); ok(await run([A], 2500, () => A.T.M?.L), '상대 둘이 떨어지면 판이 끝남 ' + show(A)); ok(A.T.M.L?.[2] === 'down' && A.T.M.w[A.T.side] === 1, '이긴 판 ' + A.T.M.L);
    await run([A], 12000, flying([A], 2)); await run([A], 3000); A.T.w.me.hp = 0; A.T.w.me.why = 'fire'; await run([A], 400); for (const B of A.T.crew.filter(B => A.T.M.S[B.k][3] === A.T.side)) await fell(B); ok(await run([A], 2500, () => A.T.M.L?.[0] === 2), '내가 먼저 떨어지고 남은 컴퓨터가 떨어져도 끝남 ' + show(A)); ok(A.T.M.L?.[2] === 'down' && A.T.M.w[1 - A.T.side] === 1, '진 판 ' + A.T.M.L);
  },
  /* 人がみな落ちて 컴퓨터 だけが残ると、短い間だけ待って判定。どの画面でも同じ時に終わる */
  async idle() {
    span(90); const N = net(), A = dev(N, 'A', { open: 1 }); await run([A], 1600); const B = dev(N, 'B', { guest: 1 }), L = [A, B], crew = () => L.flatMap(P => P.T.crew), safe = () => { for (const B of crew()) B.w.me.hp = 100; }; await run(L, 1800); press(...L); ok(await run(L, 15000, flying(L, 1)), '둘이 시작 ' + show(A)); ok(A.T.side !== B.T.side && crew().length === 2, '서로 다른 편에 컴퓨터가 하나씩'); await run(L, 4000, () => safe());
    A.T.w.me.hp = 0; A.T.w.me.why = 'fire'; await run(L, 3000, () => safe()); ok(all(L, P => P.T.w.limit === 90 && !P.T.w.net.idle), '한 사람이 남아 있으면 그대로'); B.T.w.me.hp = 0; B.T.w.me.why = 'fire'; await run(L, 1500, () => safe()); ok([...L.map(P => P.T.w), ...crew().map(B => B.w)].every(w => w.net.idle === 2 && Math.abs(w.limit - B.T.w.limit) < .5), '모두 떨어지면 네 세계가 다 짧아짐 ' + L.map(P => P.T.w.limit.toFixed(2)));
    const t0 = now; ok(await run(L, 24000, () => { safe(); return all(L, P => P.T.M?.L); }), '판이 끝남 ' + show(A)); ok(now - t0 > 17000 && now - t0 < 21500, `기다린 시간 ${((now - t0) / 1000).toFixed(1)}초`); ok(A.T.M.L?.[2] === 'time' && same(L, show), '두 화면의 결과가 같음 ' + A.T.M.L + ' / ' + B.T.M.L); span(LONG);
  },
  /* 1대1の가상 적기。同じく速い画面で */
  async solo() {
    FPS = 120; const N = net(), A = dev(N, 'A', { size: 1 }), line = N.join(), X = TABLE.spar(WIRE.desk(line), { name: 'C', plane: 'yak9p', era: 0 }, TABLE.witOf(5)), C = { T: X, on: true, name: 'C', net: N }, L = [A, C]; await run(L, 1500); press(A); await run(L, 1500); press(A); ok(await run(L, 9000, flying([A], 1)), '시작 ' + show(A)); await run(L, 4000);
    X.T.w.me.hp = 0; X.T.w.me.why = 'fire'; await run(L, 400); ok(!A.T.w.foe.alive && A.T.w.over?.win, `가상 적기가 떨어진 것이 보임 체력 ${A.T.w.foe.hp}`); ok(await run(L, 2500, () => A.T.M.L), '판이 끝남 ' + show(A)); ok(A.T.M.L?.[2] === 'down' && A.T.M.L[1] === A.T.side, '이긴 판 ' + A.T.M.L);
  }
};
/* 本当の長さの試合 */
async function spell(size, era, mode = 0, many = 2) {
  span(REAL.T, REAL.more); const all_ = []; for (let k = 0; k < many; k++) {
    const N = net(), A = dev(N, 'A', { open: 1, size, plane: HALLS[era].L[k % 2] }); await run([A], 1500); A.T.setOpt({ era, mode }); A.T.setVote(era, k % 5); await run([A], 300); press(A); await run([A], 1500); press(A); let seen = ''; const R = [];
    await run([A], 4e6, () => { const M = A.T.M, l = M?.L; if (l && String(l) !== seen) { seen = String(l); const w = A.T.w, mine = A.T.side; R.push({ t: Math.round(w.over ? w.over.t : w.t), why: l[2], win: l[1] < 0 ? '=' : l[1] === mine ? 'W' : 'L', left: [0, 1].map(s => w.net.by.filter((o, i) => M.S[i][3] === s && o.alive).length).join(':') }); } return A.over.length; });
    console.log(`  ${HALLS[era].y} ${size}대${size} 종류${mode} #${k}  ${A.T.M.w.join(':')}  ` + R.map(r => `${r.t}s ${r.why} ${r.win} ${r.left}`).join(' | ') + `  격추 ${A.T.M.K}`); all_.push(...R);
  }
  const t = all_.map(r => r.t).sort((a, b) => a - b); console.log(`== ${HALLS[era].y} ${size}대${size} 종류${mode}  판 ${t.length}  가운데 ${t[t.length >> 1]}초  가장 길게 ${t[t.length - 1]}초  시간으로 끝난 판 ${all_.filter(r => r.why === 'time').length}`); ok(!ghosts.size, '떨어진 기체가 남의 화면에 남지 않음 ' + [...ghosts].slice(0, 4).join(', '));
}
(async () => { if (process.argv[2] === 'time') return spell(...process.argv.slice(3).filter(a => !a.includes('=')).map(Number)); const want = process.argv.slice(2).filter(a => !a.includes('=')); for (const k of want.length ? want : Object.keys(CASE)) { const t = Date.now(); console.log('==', k); await CASE[k](); ok(!ghosts.size, '떨어진 기체가 남의 화면에 남지 않음 ' + [...ghosts].slice(0, 4).join(', ')); ghosts.clear(); FPS = BASE; console.log(`   ${((Date.now() - t) / 1000).toFixed(1)}초`); } })();
