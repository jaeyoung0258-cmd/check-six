/* 동반 출격(duo.js)の卓を人数分並べて、組から組へ飛ばしてみる。画面も回線も使わない
     node tools/test/wing.js [名前…] [fps=120]      名前を付けなければ全部。two three four leave lead last cut away late down join refill back slow、弾切れで戻る決まりの home again mixed raid behind fork guest less、遠くから始まる 2010~20년대 の far。fps は画面の速さ
     node tools/test/wing.js time 人数 [時代 [種 [組の数]]]      1組ずつの長さと、落とされた数だけを出す(釣り合いを見る時)。最後の時代は待合室で選べないので、3 から 8 組
   人の代わりに、동반 출격 の相手役(table.js の pal)を座らせる */
'use strict';
const { world } = require('./headless.js'), FPS = +(process.argv.find(a => a.startsWith('fps='))?.slice(4) || 60); let now = 1000;
const W = world('TABLE, DUEL, DUO, WIRE, RADAR, AFAR, STEP, ERAS, newRun, nextWave, leftOf, relaunch, stepFight, slung, leftOn, pilot, popFlare, seedFor: DUO.seedFor', ['maps', 'wire', 'duo', 'table'], { __clock: () => now }), { TABLE, WIRE } = W;
const ok = (c, s) => { console.log(c ? ' 통과' : '!! 실패', s); if (!c) process.exitCode = 1; return c; };
/* 回線。wire.js の hub に、線だけが切れる事(cut)と、挨拶して出る事の区別を足した物 */
function net(delay = 60) {
  const H = WIRE.hub(delay), cut = new Set(), byes = new Set(); return { cut, join() { const l = H.join(), me = l.peers().find(p => p.sameTab).peer, lost = {}; return { ...l, me, leave() { byes.add(me); l.leave(); }, bye: id => byes.has(id), room() {}, peers: () => l.peers().filter(p => { if (p.sameTab) return true; const off = cut.has(me) || cut.has(p.peer); if (!off) { lost[p.peer] = 0; return true; } lost[p.peer] ||= now; return now - lost[p.peer] < 7000; }).map(p => lost[p.peer] ? { ...p, presence: lost[p.peer + '!'] ||= p.presence } : (delete lost[p.peer + '!'], p)) }; } };
}
let no = 0; function dev(N, name, era = 0, q = {}) {
  const line = N.join(), D = WIRE.desk(line), k = ++no, P = TABLE.pal(D, { name, plane: W.ERAS[era].me, paint: '', era, map: 0, duo: 1 }, { wit: .7, fit: .7, seed: k * 41 + (q.seed || 0), spot: () => [0, 1500] }); return Object.assign(P, { name, id: line.me, D, on: true, hide(v) { P.on = !v; D.put({ z: v ? 1 : null }); }, leave() { P.gone = true; P.T.leave(); } });
}
/* 全員を ms だけ進める。until が真になったら、そこで止める。each は半秒ごと */
async function run(L, ms, until, each) {
  let tick = 0; for (const end = now + ms; now < end;) { now += 1000 / 60; for (const P of L) if (!P.gone && P.on) P.frame(); for (let i = 0; i < 3; i++) await 0; if (each && now - tick > 500) { tick = now; each(); } if (until && until()) return true; } return !until;
}
const all = (L, f) => L.every(f), same = (L, f) => new Set(L.map(f)).size === 1, w_ = P => P.T.w, press = L => L.forEach(P => P.T.setReady(true)), seats = P => P.T.M?.S.map(q => q[0][0] === '~' ? '-' : q[1]).join(' '), flying = (L, g) => () => all(L, P => w_(P) && P.T.launched === `${P.T.M.i}/${P.T.M.n}` && w_(P).net.M.g === g);      // g 番目の組を飛んでいる
/* だれも落ちないようにして、受け持ちの移り方だけを見る */
const steel = L => { for (const P of L) for (const o of w_(P)?.all || []) { o.soft = .002; o.hp = Math.max(o.hp, 90); } };
/* 撃つ物を全部なくす */
const empty = P => { const o = w_(P).me; for (const G of o.guns) G.ammo = 0; o.ammo = 0; for (const A of W.slung(o)) A.n = 0; }, pair = async (era = 0, seed = 0) => { const q = await room(2, era, { seed }), L = q[1]; L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, era * 4)); return q; }, seek = async (L, f) => { for (let k = 0; k < 3; k++) { if (f(L[0])) return true; const g = L[0].T.M.g; if (g % 4 > 1) return false; for (const P of L) w_(P).me.soft = .02; if (!await run(L, 240000, flying(L, g + 1))) return false; } return f(L[0]); };
async function room(n, era = 0, q = {}) { const N = net(q.delay), L = []; for (let i = 0; i < n; i++) { L.push(dev(N, 'ABCD'[i], era, q)); await run(L, 1700); } return [N, L]; }
/* 持ち主。生きている敵は、いつも誰か1人だけが動かす。入れ替わる間の短い乱れは許す */
function watch(L) {
  const X = { none: 0, twice: 0, far: 0, most: 0, run: 0, seen: 0 }; X.look = () => {
    const A = L.filter(P => !P.gone && P.on && w_(P) && !w_(P).over); if (A.length < 2 || !same(A, P => w_(P).net.key) || A.some(P => w_(P).cleared)) return; const B = A[0].T.w.net.bots; let bad = 0;
    B.forEach((_, i) => { const at = A.map(P => w_(P).net.bots[i]); if (!at.every(o => o.alive)) return; X.seen++; const own = at.filter(o => !o.net); if (!own.length) { X.none++; bad = 1; } else if (own.length > 1) { X.twice++; bad = 1; } else { const d = Math.max(...at.map(o => Math.hypot(...o.pos.map((v, j) => v - own[0].pos[j])))); X.most = Math.max(X.most, d); if (d > 90) X.far++; } }); X.run = bad ? X.run + 1 : 0; X.long = Math.max(X.long || 0, X.run);
  }; return X;
}
const tell = X => `본 횟수 ${X.seen}, 주인 없음 ${X.none}, 주인 둘 ${X.twice}(가장 길게 ${X.long / 2}초), 90m 넘게 다름 ${X.far}, 가장 크게 ${Math.round(X.most)}m`;
/* n 人で、wave 番の組まで */
async function trip(n, waves, era = 0, q = {}) {
  const [N, L] = await room(n, era, q), X = watch(L), log = []; L[0].T.setReady(true); await run(L, 2500); ok(all(L, P => P.T.options()[5] === 1), '기종으로'); L[0].T.setReady(true); ok(await run(L, 6000, flying(L, era * 4)), `모두 시작 ${seats(L[0])}`);
  for (let k = era * 4; k < era * 4 + waves; k++) {
    const t0 = now, n0 = L[0].T.M.n, A = L.map(P => w_(P)), who = w => w.net.bots.map(o => `${o.type}${o.own}${o.skill[0]}${o.ace || ''}`).join(); if (!ok(same(A, who), `${k + 1}편대 ${who(A[0])}`)) break; const own = new Map(); for (const o of A[0].net.bots) if (!o.ward) own.set(o.own, (own.get(o.own) || 0) + 1);
    const on = await run(L, 240000, () => all(L, P => w_(P)?.cleared) || L.some(P => P.T.M.st === 'over'), X.look), dead = L.filter(P => !w_(P)?.me.alive).map(P => P.name).join(''); log.push([(now - t0) / 1000, dead.length, L[0].T.M.n - n0]); console.log(`     ${((now - t0) / 1000).toFixed(0)}초${L[0].T.M.n > n0 ? `(다시 뜬 것 ${L[0].T.M.n - n0}번)` : ''}, 떨어진 사람 ${dead || '없음'}, 맡은 수 ${[...own.entries()].sort().map(q => q.join(':'))}, 점수 ${L.map(P => Math.round(P.T.R?.score || 0))}`); if (!on || L[0].T.M.st === 'over') { console.log('     끝', L[0].T.M.st, L[0].T.M.L); break; }
    if (k + 1 < era * 4 + waves && !ok(await run(L, 40000, flying(L, k + 1)), '다음 편대로')) break;
  } ok(X.long < 4 && X.none + X.twice < X.seen * .03 && X.far < X.seen * .03, tell(X)); return [N, L, log];
}
const CASE = {
  two: () => trip(2, 5), three: () => trip(3, 4), four: () => trip(4, 5),
  /* ふたり目が、挨拶して出る。残りの3人が敵を分けて引き取り、次の組から席が空く */
  async leave() {
    const [, L] = await room(4); L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); await run(L, 5000); const B = L[1], had = w_(L[0]).net.bots.filter(o => o.own === 1 && o.alive).length; B.leave(); const R = L.filter(P => P !== B); await run(R, 1500); ok(all(R, P => w_(P).net.by[1].gone && !w_(P).net.by[1].alive), 'B의 기체가 사라짐'); ok(all(R, P => w_(P).net.bots.every(o => !o.alive || o.own !== 1)), `B가 맡던 적 ${had}대를 나머지가 맡음 ${w_(L[0]).net.bots.map(o => o.own)}`);
    ok(await run(R, 240000, flying(R, 1)), '다음 편대로'); ok(all(R, P => seats(P) === 'A - C D'), '자리 ' + R.map(seats)); ok(all(R, P => w_(P).us.length === 3 && w_(P).net.by[1] === null), '세 대로 이어짐'); ok(all(R, P => w_(P).net.bots.every(o => o.own !== 1)), '빈자리에는 적을 맡기지 않음 ' + w_(L[0]).net.bots.map(o => o.own)); const X = watch(R); await run(R, 15000, null, X.look); ok(X.none + X.twice < 3, tell(X));
  },
  /* 進みを書く人が抜ける。ほかの人が続きを書く */
  async lead() {
    const [, L] = await room(3); L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); await run(L, 4000); L[0].leave(); const R = L.slice(1); ok(await run(R, 240000, flying(R, 2)), '방장이 나가도 두 편대를 더 감 ' + seats(R[0])); ok(same(R, P => w_(P).net.bots.map(o => o.type).join()), '같은 적');
  },
  /* ひとりだけ残れば、卓を離れて、ひとりで続ける */
  async last() {
    const [, L] = await room(3); let lone = 0; L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); await run(L, 3000); L[1].leave(); await run([L[0], L[2]], 1500); ok(!!w_(L[0]) && !!w_(L[2]), '둘이 남으면 이어짐'); const w = w_(L[2]); L[0].leave(); await run([L[2]], 1500); ok(!L[2].T.w && L[2].T.quitOf === L[2].T.M.i, '혼자 남으면 탁자를 떠남'); ok(w.net.bots.every(o => !o.alive || !o.net), '남은 적을 모두 맡음'); ok(w.net.lone && w.net.mates.every(m => m.gone), '모두 나간 것으로'); await run([L[2]], 1500); ok(L[2].T.M.st === 'over' && L[2].T.M.L[2] === 'left', '출격이 끝난 것으로 적힘');
  },
  /* 3人目の線だけが切れる。短ければ何も変わらず、長ければ敵を引き取り、戻れば番号の大きい方に合わせる */
  async cut() {
    const [N, L] = await room(3); L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); await run(L, 3000); const C = L[2], own = P => w_(P).net.bots.map(o => o.own).join(), ep = P => w_(P).net.bots.map(o => o.ep).join(); steel(L); const was = own(L[0]); N.cut.add(C.id); await run(L, 2500); N.cut.delete(C.id); await run(L, 800); ok(own(L[0]) === was && was.includes('2'), `2.5초 끊겨도 그대로 ${was}, ${own(L[0])}`);
    N.cut.add(C.id); await run(L, 6600); ok(w_(L[0]).net.bots.every(o => !o.alive || o.own !== 2) && own(L[0]) === own(L[1]), `6초 끊기면 나머지가 맡음 ${own(L[0])}, ${own(L[1])}. 끊긴 사람은 혼자 다 맡음 ${own(C)}`); N.cut.delete(C.id); await run(L, 1500); ok(same(L, own) && same(L, ep), `돌아오면 셋이 같은 답 ${L.map(own).join(' | ')}, 번호 ${ep(C)}`); const X = watch(L); await run(L, 8000, null, X.look); ok(w_(L[0]).net.bots.some(o => o.own === 2), '돌아온 사람에게 한 대를 넘김 ' + own(L[0])); for (const P of L) for (const o of w_(P).all) o.soft = 3; ok(X.none + X.twice < 3 && !w_(L[0]).net.by[2].gone, '돌아오면 다시 셋이 이어짐. ' + tell(X)); ok(await run(L, 240000, flying(L, 1)), '다음 편대로 ' + seats(L[0]));
  },
  /* 画面を閉じた人。ほかの人は先へ進み、45秒を過ぎたら席が空く。戻ってきた人は、ひとりで続ける */
  async away() {
    const [, L] = await room(3); L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); await run(L, 3000); const C = L[2], R = L.slice(0, 2); C.hide(true); ok(await run(R, 300000, flying(R, 1)), '둘이 다음 편대로'); const t = now; await run(R, 60000); ok(all(R, P => P.T.w && (w_(P).net.by[2] === null || w_(P).net.by[2].gone)), '오래 자리를 비우면 빠짐 ' + seats(L[0])); C.hide(false); await run(L, 2500); ok(!C.T.w && all(R, P => !!P.T.w), '돌아오면 혼자 이어 감, 나머지는 그대로');
  },
  /* 3人のうち2人だけ準備。30秒(링크)待って始める。残りの1人は待合室のまま */
  async late() {
    const N = net(), A = dev(N, 'A'); await run([A], 1700); const B = dev(N, 'B'); await run([A, B], 1700); const line = N.join(), D = WIRE.desk(line), T = TABLE.sit(D, { name: 'C', plane: 'p51', paint: '', era: 0, map: 0, duo: 1, guest: 1 }, {}), C = { name: 'C', T, D, on: true, frame: () => T.frame() }, L = [A, B, C]; await run(L, 1700); A.T.setReady(true); await run(L, 1000); ok(!A.T.options()[5] && A.T.rush() > 20, `둘이 결정, 셋째를 기다림 ${A.T.rush()?.toFixed(0)}초`); T.setReady(true); await run(L, 800); ok(A.T.options()[5] === 1, '셋이 결정하면 기종으로'); A.T.setReady(true); await run(L, 1000); ok(A.T.M === null || A.T.M.st === 'over', '둘만 준비하면 바로 시작하지 않음'); ok(await run(L, 32000, flying([A, B], 0)), '기다린 뒤 둘이 시작 ' + seats(A)); ok(!T.w && T.M?.st === 'go' && T.seat() === -1, 'C는 대기실에 남음'); await run(L, 9000); ok(T.M.st === 'go' && A.T.M.st === 'go', '대기실에 있는 사람이 출격을 끝내지 않음');
  },
  /* 2人で飛んでいる所へ、3人目と4人目が来て準備を押す。次の組から加わり、敵も札も同じ。押さない人は待合室のまま */
  async join() {
    const [N, L] = await room(2); L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); await run(L, 3000); const C = dev(N, 'C', 0, { seed: 5 }), D = dev(N, 'D', 0, { seed: 6 }), A = [...L, C, D]; await run(A, 2500); ok(!C.T.w && C.T.seat() === -1 && C.T.M?.st === 'go', '온 사람은 대기실에서 기다림'); C.T.setReady(true); await run(A, 1500); ok(!C.T.w && (!C.T.coming || w_(L[0]).cleared), '싸우는 동안에는 부르지 않음');
    ok(await run(A, 240000, flying([...L, C], 1)), '다음 편대에 셋이 ' + seats(L[0])); ok(seats(C) === 'A B C' && all([...L, C], P => w_(P).us.length === 3 && w_(P).net.mates.length === 2), '모두 세 대로'); ok(same([...L, C], P => w_(P).net.bots.map(o => `${o.type}${o.own}${o.skill[0]}`).join()), '같은 적 ' + w_(C).net.bots.map(o => o.type + o.own)); ok(w_(L[1]).net.by[2].newly && !w_(L[1]).net.by[0].newly, '새로 온 사람으로 알림'); ok(Object.values(C.T.R.cards).reduce((a, b) => a + b, 0) === 1, '지나온 만큼 강화를 받음 ' + Object.keys(C.T.R.cards)); ok(!D.T.w, '준비하지 않은 사람은 그대로'); const X = watch([...L, C]); await run(A, 6000, null, X.look); ok(X.none + X.twice < 3 && X.far < 4, tell(X)); ok(w_(C).net.mates.every(m => m.still < .5) && w_(L[0]).net.by[2].still < .5, '서로의 기체가 보임');
    D.T.setReady(true); ok(await run(A, 240000, flying(A, 2)), '그다음 편대에는 넷이 ' + seats(D)); ok(D.T.R.no === 2 && same(A, P => P.T.R.leg) && D.T.R.era === 0 && D.T.R.wave === 2 && same(A, P => w_(P).net.key), '같은 편대'); for (const P of A) P.T.R && (P.T.R.score = 100); ok(await run(A, 300000, flying(A, 4)), '시대가 바뀌어도 넷이 이어짐 ' + same(A, P => w_(P).net.bots.map(o => o.type).join()));
  },
  /* 4人のうち1人が抜けた席に、次の人が座る。時代が替わった後でも、その時代の機体で */
  async refill() {
    const N = net(), L = []; for (const k of 'ABCD') { L.push(dev(N, k, 1)); await run(L, 1700); } L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 4)); await run(L, 2000); const E = dev(N, 'E', 1, { seed: 9 }); await run([...L, E], 2500); E.T.setReady(true); await run([...L, E], 1200); ok(!E.T.coming && E.T.seat() < 0, '넷이 차 있으면 기다림'); L[1].leave(); const R = [L[0], L[2], L[3], E]; ok(await run(R, 240000, flying(R, 5)), '빈자리에 앉음 ' + seats(E)); ok(seats(L[0]) === 'A E C D', '자리 ' + R.map(seats)); ok(E.T.R.era === 1 && E.T.R.wave === 1 && w_(E).me.type === w_(L[0]).net.by[1].type, '기체 ' + w_(E).me.type); ok(Object.values(E.T.R.cards).reduce((a, b) => a + b, 0) === 3, '강화 셋'); ok(await run(R, 400000, flying(R, 8)), '다음 시대까지 ' + seats(E));
  },
  /* 自分から待合室へ戻った人が、気が変わって準備を押す。host でも、ほかの人でも、いずれ自分の席に戻る */
  async back() {
    for (const k of [1, 0]) {
      const [, L] = await room(3); L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); await run(L, 2000); const B = L[k], R = L.filter(P => P !== B); console.log(`     ${B.name} 가 나감`); B.T.giveUp(); await run(L, 1500); ok(!B.T.w && all(R, P => w_(P) && w_(P).us.filter(o => o.alive).length === 2), '나머지 둘은 계속'); B.T.setReady(true); await run(L, 1500); ok(!B.T.coming && !B.T.w, '이번 교전에는 안 들어감');
      ok(await run(L, 600000, () => w_(B) && !w_(B).over), '다시 합류 ' + seats(R[0])); const n = B.T.M.n; await run(L, 2500); ok(all(L, P => P.T.launched === `${P.T.M.i}/${n}`) && seats(R[0]) === 'A B C' && same(L, P => w_(P).net.bots.map(o => `${o.type}${o.own}`).join()), `${n + 1}번째 교전, 같은 적`); ok(w_(B).net.mates.every(m => m.still < .5) && all(R, P => w_(P).net.by[k].still < .5), '서로의 기체가 보임');
    }
  },
  /* 形を読むのが遅い人。15秒待って先に始め、その人はその次の組から */
  async slow() {
    const [N, L] = await room(2); L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); let hold = [], missed = 0, paved = 0, wave = 0; const D = WIRE.desk(N.join()), T = TABLE.sit(D, { name: 'S', plane: W.ERAS[0].me, paint: '', era: 0, map: 0, duo: 1 }, { spot: () => [0, 1500], pave: () => { paved++; return paved < 2 ? new Promise(r => hold.push(r)) : null; }, missed: () => missed++, wave: () => wave++ }), S = { name: 'S', T, D, on: true, frame() { T.frame(); } }, A = [...L, S]; await run(A, 2500); T.setReady(true); ok(await run(A, 240000, () => paved === 1), '불러서 준비를 시작'); const t = now; ok(await run(A, 60000, flying(L, 1)), `먼저 시작 ${((now - t) / 1000).toFixed(0)}초 뒤`); await run(A, 1000); ok(missed === 1 && !T.coming && T.seat() < 0 && T.ready > 0, '늦은 사람은 대기실로, 준비는 켜진 채'); hold.forEach(r => r()); await run(A, 1000); ok(!T.w && missed === 1, '늦게 다 읽어도 들어가지 않음'); ok(await run(A, 240000, flying(A, 2)), '그다음 편대에 합류 ' + seats(S)); ok(wave === 1 && paved === 2, '한 번만 시작');
  },
  /* A だけが撃ち尽くす。敵に背を向けて離れれば先に戻り、敵は B が引き取る。B が片付ければ、ふたりとも札を選び、A は弾を満たして次の組へ */
  async home() {
    const [, L] = await pair(), [A, B] = L; w_(B).me.soft = .002; empty(A); const t = now; ok(await run(L, 60000, () => w_(A).me.home > 0), `A가 돌아감 ${((now - t) / 1000).toFixed(0)}초`); const a = w_(A); ok(!a.me.alive && !a.over && !a.back, 'A의 화면에서도 전투는 이어짐'); await run(L, 600); const b = w_(B), m = b.net.by[0]; ok(m.home > 0 && !m.alive && !b.kills.some(k => k.of === m), 'B의 화면에서 A는 격추가 아니라 돌아간 것으로'); await run(L, 1200); ok(b.cleared || b.net.bots.every(o => !o.alive || o.own === 1 && !o.net), '남은 적은 모두 B가 맡음 ' + b.net.bots.map(o => o.own));
    ok(await run(L, 240000, () => all(L, P => w_(P).cleared)), 'B가 끝내면 둘 다 카드로'); ok(await run(L, 20000, flying(L, 1)), '다음 편대로'); const w = w_(A), n = w.me.p.guns.reduce((s, g) => s + g.rounds, 0); ok(w.me.alive && w.me.ammo === n && w.me.hp === 100 && !w.me.home, `A는 탄 ${w.me.ammo}/${n}, 내구도 ${w.me.hp}`); ok(same(L, P => P.T.R.leg) && A.T.R.leg === 1, '출격 번호 ' + A.T.R.leg);
  },
  /* ふたりとも撃ち尽くす。敵が残っていれば札は無しで、同じ組の残った敵だけと、その傷のままもう1度 */
  async again() {
    let L = null; for (let s = 1; s < 20; s++) { L = (await pair(0, s))[1]; if (await run(L, 240000, flying(L, 2)) && !w_(L[0]).wards.length && w_(L[0]).net.bots.length > 2) break; L = null; } if (!ok(!!L, '폭격기 없이 셋 넘게 오는 3편대')) return; const X = L[0].T.M.g; for (const P of L) { w_(P).me.soft = .002; P.cards = Object.values(P.T.R.cards).reduce((a, b) => a + b, 0); } const [A] = L; await run(L, 1500); { const e = w_(A).net.bots[0], P = L.find(P => !w_(P).net.bots[e.bot].net);      // 先頭の敵を落とす。残った敵の番号が前へ詰まるかどうかは、この時にしか分からない
      w_(P).net.bots[e.bot].hp = 0; w_(P).net.bots[e.bot].why = 'fire'; } await run(L, 600); const left = w_(A).net.bots.filter(o => o.alive); { const e = left[0], P = L.find(P => !w_(P).net.bots[e.bot].net); w_(P).net.bots[e.bot].hp = 41; } await run(L, 400); L.forEach(empty);
    ok(await run(L, 120000, () => all(L, P => w_(P).back)), '둘 다 돌아감'); ok(all(L, P => !w_(P).over && !w_(P).cleared), '남은 적 ' + w_(A).left); const n = A.T.M.n; ok(await run(L, 20000, () => all(L, P => P.T.launched === `${P.T.M.i}/${n + 1}`)), '다시 뜸');
    ok(all(L, P => P.T.M.g === X && P.T.R.no === X && P.T.R.leg === n + 1), `같은 편대 ${X + 1}, 출격 ${n + 2}`); ok(all(L, P => w_(P).net.bots.length === left.length), `남은 적만 ${w_(A).net.bots.map(o => `${o.type} ${Math.round(o.hp)}`)}`); ok(same(L, P => w_(P).net.bots.map(o => `${o.type}${o.own}${o.src}`).join()) && w_(A).net.bots.some(o => Math.abs(o.hp - 41) < 2), '두 화면이 같고, 상처도 그대로'); ok(all(L, P => w_(P).them.every((o, i) => o.slot === (i ? 'f' + (i + 1) : 'foe') && o.no === i + 1)), `번호와 자리는 앞에서부터 ${w_(A).them.map(o => o.slot)}`); ok(all(L, P => { const w = w_(P); return w.prey[0].length === w.net.bots.length && w.prey[0].every(o => w.all.includes(o)) && w.all.includes(w.foe) && w.us.every(o => !o.tgt || w.all.includes(o.tgt)); }), '떨어진 적은 표적에서도 빠짐'); ok(all(L, P => Object.values(P.T.R.cards).reduce((a, b) => a + b, 0) === P.cards), '카드는 늘지 않음'); ok(await run(L, 240000, flying(L, X + 1)), '그다음 편대로');
  },
  /* B が落とされ、A が撃ち尽くして戻る。戻った人がいるので終わりにならず、ふたりとも出直す */
  async mixed() {
    const [, L] = await pair(), [A, B] = L; w_(A).me.soft = .002; w_(B).me.hp = 0; w_(B).me.why = 'fire'; await run(L, 800); ok(!w_(B).over && !w_(B).me.alive, 'B 격추'); empty(A); ok(await run(L, 60000, () => all(L, P => w_(P).back > 0)), 'A가 돌아가면 다시 뜰 준비'); ok(w_(A).me.alive && w_(A).me.home > 0, '마지막 사람의 기체는 막이 내릴 때까지 보임'); ok(await run(L, 20000, () => all(L, P => w_(P).again)), '둘 다 다시 뜸'); ok(all(L, P => w_(P).me.alive && w_(P).me.hp === 100), '떨어진 사람도 새 기체로');
    /* 先に戻った人がいて、残りのひとりが落とされた時。少し待ってから出直す */
    for (const P of L) w_(P).me.soft = .002; empty(A); ok(await run(L, 60000, () => w_(A).me.home > 0 && w_(B).net.by[0].home > 0), 'A가 먼저 돌아감'); w_(B).me.hp = 0; w_(B).me.why = 'fire'; const t = now; ok(await run(L, 6000, () => all(L, P => w_(P).back > 0)) && !w_(B).over, `B가 떨어져도 끝나지 않음 ${((now - t) / 1000).toFixed(1)}초 뒤`); ok(await run(L, 20000, () => all(L, P => w_(P).again && w_(P).me.alive)), '다시 뜸');
  },
  /* 爆撃機の組。みなが戻れば、爆撃機は行ってしまい、次の組へ */
  async raid() {
    let L = null; for (let s = 1; s < 30; s++) { L = (await pair(1, s * 37))[1]; if (await run(L, 1000, null) && (await seek(L, P => w_(P).wards.length))) break; L = null; } if (!ok(!!L, '폭격기가 오는 편대')) return; for (const P of L) w_(P).me.soft = .002; const g = L[0].T.M.g, n = w_(L[0]).wards.length; L.forEach(empty); ok(await run(L, 120000, () => all(L, P => w_(P).cleared)), `둘 다 돌아가면 넘어감 (폭격기 ${n}대)`); ok(all(L, P => !w_(P).back && !w_(P).over), '다시 붙지 않음'); ok(await run(L, 20000, flying(L, g + 1)), '다음 편대로');
  },
  /* 画面を閉じている間に、ほかのふたりが敵を残して戻り、同じ組へ出直した。戻ってきた人も、同じ出撃に加わる */
  async behind() {
    const [, L] = await room(3); L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); const [A, B, C] = L; for (const P of L) w_(P).me.soft = .002; await run(L, 1500); C.hide(true); empty(A); empty(B); ok(await run([A, B], 90000, () => w_(A).again && w_(B).again), '둘이 다시 뜸 ' + A.T.M.n); for (const P of [A, B]) w_(P).me.soft = .002; await run([A, B], 2000); C.hide(false); ok(await run(L, 12000, () => C.T.launched === `${C.T.M.i}/${A.T.M.n}`), `돌아온 사람도 같은 출격으로 ${C.T.R?.leg}`); await run(L, 1500); ok(same(L, P => w_(P).net.key) && all(L, P => w_(P).net.mates.every(m => m.still < .6)), '서로의 기체가 보임'); ok(await run(L, 240000, flying(L, 1)), '다음 편대로 ' + seats(A));
  },
  /* 便りの行き違いで、ひとりだけが「片付いた」と思って札まで選んだ。進みを書く人の組に合わせる。[何組目で, だれが(0 は進みを書く人)]。4組目は、時代が替わる所 */
  async fork() {
    for (const [k, i] of [[0, 1], [0, 0], [3, 1], [3, 0]]) {
      const [, L] = await pair(0, 7); if (k) ok(await run(L, 400000, flying(L, k)), k + 1 + '편대까지'); const [A, B] = L, P = L[i], Q = L[1 - i]; for (const P of L) w_(P).me.soft = .002; await run(L, 1000); L.forEach(empty); ok(await run(L, 90000, () => all(L, P => w_(P).back)), '둘 다 돌아감'); w_(P).back = 0; w_(P).cleared = w_(P).t; ok(await run(L, 25000, () => all(L, P => P.T.launched === `${P.T.M.i}/${A.T.M.n}` && !w_(P).back && !w_(P).cleared)), `${P.name}만 끝난 것으로 알았어도 이어짐`); ok(same(L, P => `${P.T.M.g} ${P.T.R.no} ${P.T.R.era} ${P.T.R.wave} ${P.T.R.leg}`) && same(L, P => w_(P).net.key), `같은 편대 ${A.T.R.no + 1}, 시대 ${B.T.R.era}, 출격 ${A.T.R.leg + 1}`); ok(same(L, P => w_(P).net.bots.map(o => o.type + o.src).join()), '같은 적 ' + w_(P).net.bots.map(o => o.type)); const g = A.T.M.g; await run(L, 1500); ok(w_(A).net.mates.every(m => m.still < .6) && w_(B).net.mates.every(m => m.still < .6), '서로의 기체가 보임'); ok(await run(L, 240000, flying(L, g + 1)), '다음 편대로');
    }
  },
  /* ひとりになった後(guest)も同じ決まり。撃ち尽くして離れれば戻り、残った敵ともう1度 */
  async guest() {
    const R = Object.assign(W.newRun(77, 0), { guest: 1, no: 1, wave: 1 }), w = W.nextWave(R, null, [0, 1500]), n = w.them.length; w.me.soft = .002; for (const G of w.me.guns) G.ammo = 0; w.me.ammo = 0; w.them[0].hp = 0; w.them[0].why = 'fire'; let t = 0; while (!w.back && !w.over && t < 90) { const c = W.pilot(w.me, w.foe, W.DUEL.brain(w, w.m_ ||= {}, { wit: .7, fit: .7, seed: 3 }, W.STEP), 'auto', W.STEP, w); W.stepFight(w, c, W.STEP); w.fx.length = 0; t += W.STEP; } ok(w.back > 0 && w.me.home > 0 && w.me.alive, `돌아감 ${t.toFixed(0)}초, 남은 적 ${w.left}`); W.relaunch(R, w); const v = W.nextWave(R, w, [0, 1500], w.left); ok(v.them.length === n - 1 && v.again && v.me.hp === 100 && v.me.ammo > 0, `다시 뜸, 적 ${v.them.length}대`); ok(R.no === 1 && R.leg === 1, '같은 편대');
    /* ふたりで始めた組の途中でひとりになった時も、残した敵だけが、同じ顔ぶれで出る */
    let bad = [], k = 0; for (let era = 0; era < 5; era++) for (let wave = 0; wave < 4; wave++) for (let s = 1; s < 7; s++) { const R = Object.assign(W.newRun(s * 91 + wave, era), { duo: true, mates: 1 + s % 3, no: era * 4 + wave, wave }), a = W.nextWave(R, null, [0, 1500]), one = o => o.type + (o.ace || '') + o.src; Object.assign(R, { duo: false, mates: 0, guest: 1 }); a.them[0].alive = false; const L = W.leftOf(a), want = [...a.them, ...a.wards].filter(o => o.alive).map(one).join(); k++; if (!want || !a.them.some(o => o.alive)) continue; W.relaunch(R, a); const b = W.nextWave(R, a, [0, 1500], L), got = [...b.them, ...b.wards].map(one).join(); if (got !== want || !b.again || b.us.length !== 1) bad.push(`${era}/${wave}/${s} ${want} → ${got}`); } ok(!bad.length, `${k}가지 편대에서 남은 적이 그대로 ${bad.slice(0, 3)}`);
  },
  /* 3人で始めた組の途中でひとりが抜け、残ったふたりが敵を残して戻った。敵の数は始めの3人分のまま、落ちた分だけ減る。次の組からは、ふたり分 */
  async less() {
    const [, L] = await room(3); L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); const [A, B, C] = L, R = [A, B], n = w_(A).size; for (const P of L) w_(P).me.soft = .002; await run(L, 1200); C.T.giveUp(); await run(L, 1500); { const P = R.find(P => w_(P).them.some(o => o.alive && !o.net)), o = w_(P).them.find(o => o.alive && !o.net); o.hp = 0; o.why = 'fire'; } await run(L, 800); R.forEach(empty); ok(await run(L, 90000, () => all(R, P => w_(P).back)), '둘 다 돌아감'); const m = w_(A).left.filter(v => v > 0).length; ok(await run(L, 20000, () => all(R, P => w_(P).again)), `둘이 남은 적에게 다시 뜸, 처음 ${n}대`); ok(m < n && all(R, P => w_(P).size === n && w_(P).them.length === m && w_(P).net.mates.length === 1) && same(R, P => w_(P).net.bots.map(o => `${o.type}${o.src}${o.own}`).join()), `남은 ${w_(A).them.length}대`); ok(await run(L, 240000, flying(R, 1)) && w_(A).size < n + 1, `다음 편대는 ${w_(A).size}대`);
  },
  /* 自分の機体がレーダーミサイルを積む時代は、爆撃機の組のほかは 40km から。ひとりの連続出撃は、いつも近くから */
  async far() {
    const dist = (a, b) => Math.hypot(...a.pos.map((v, i) => v - b.pos[i])); let bad = [], k = 0; for (let era = 0; era < 5; era++) for (let wave = 0; wave < 4; wave++) for (let s = 1; s < 9; s++) for (const duo of [1, 0]) { const R = Object.assign(W.newRun(s * 57 + wave, era), duo ? { duo: true, mates: 1 + s % 3 } : {}, { no: era * 4 + wave, wave }), w = W.nextWave(R, null, [0, 1500]), want = !!duo && era > 2 && !w.wards.length; k++; if (!!w.bvr !== want || want && (w.bvr !== W.AFAR || w.them.some(o => dist(o, w.me) < 38000 || o.pos[1] - Math.max(0, o.ground || 0) < 1200))) bad.push(`${era}/${wave}/${s}/${duo} ${w.bvr}`); } ok(!bad.length, `${k}가지 편대에서 멀리 시작하는 것은 마지막 두 시대의 동반 출격뿐 ${bad.slice(0, 3)}`);
    const radar = o => W.slung(o).find(A => A.K.radar); let L = null; for (let s = 1; s < 12; s++) { L = (await pair(3, s))[1]; if (await seek(L, P => w_(P).them.filter(o => radar(o)).length > 1 && w_(P).bvr)) break; L = null; } if (!ok(!!L, '레이더 미사일을 실은 적이 둘 넘는 편대')) return; for (const P of L) for (const o of w_(P).all) o.soft = .002;
    const [A, B] = L, seen = { spike: 0, wrong: 0, puff: new Set() }, both = (o, P) => w_(P).net.bots[o.bot]; ok(same(L, P => w_(P).bvr) && w_(A).net.bots.every(o => dist(o, both(o, B)) < 400), '두 화면에서 같은 자리 ' + w_(A).net.bots.map(o => `${o.type} ${(dist(o, w_(A).me) / 1000).toFixed(1)}km`));
    /* 相手のレーダーは、狙っている人の画面だけで警報になる。撃った数も、チャフも、両方の画面で同じ */
    const look = () => { for (const P of L) { const w = w_(P); for (const o of W.RADAR.spiked(w, w.me)) { seen.spike++; if (o.net) seen.wrong++; } for (const f of w.flares) if (f.by.net && f.by.bot >= 0) seen.puff.add(f.by.bot); } }; await run(L, 75000, () => L.every(P => w_(P).them.filter(o => radar(o) && !o.net).every(o => radar(o).n < radar(o).L.n)), look); await run(L, 500);
    ok(seen.spike > 0 && !seen.wrong, `적 레이더에 잡힌 것은 그 적이 노리는 사람의 화면에만 ${seen.spike}번`); { for (const P of L) w_(P).flares.length = 0; seen.puff.clear(); const mine = L.flatMap(P => { const o = w_(P).them.find(o => o.alive && !o.net); if (!o) return []; o.flares = Math.max(1, o.flares | 0); o.flareT = 0; W.popFlare(w_(P), o); return [o.bot]; }); await run(L, 2000, () => mine.every(k => seen.puff.has(k)), look); ok(mine.length > 0 && mine.every(k => seen.puff.has(k)), `다른 사람이 맡은 적의 채프도 보임 ${mine}`); }      // 撒くかどうかは戦いの成り行きなので、受け持ちの1機ずつに撒かせて見る
    ok(w_(A).net.bots.every(o => !radar(o) || radar(o).n === radar(both(o, B)).n), '적이 쏜 레이더 미사일의 남은 수가 두 화면에서 같음 ' + w_(A).net.bots.map(o => `${o.own}:${radar(o)?.n ?? '-'}/${radar(both(o, B))?.n ?? '-'}`));
    for (const P of L) w_(P).me.soft = .002; L.forEach(empty); ok(await run(L, 200000, () => all(L, P => w_(P).back)), '둘 다 돌아감'); ok(await run(L, 20000, () => all(L, P => w_(P).again)) && all(L, P => w_(P).bvr === W.AFAR && w_(P).them.every(o => dist(o, w_(P).me) > 36000)), '남은 적과도 40km 에서 다시');
  },
  /* みんな落とされたら、全員の画面で終わる。もう1度押せば、初めから */
  async down() {
    const [, L] = await room(4); L[0].T.setReady(true); await run(L, 2500); L[0].T.setReady(true); await run(L, 6000, flying(L, 0)); await run(L, 2000); for (const P of L.slice(0, 3)) { w_(P).me.hp = 0; w_(P).me.why = 'fire'; } await run(L, 1500); ok(all(L, P => w_(P).us.filter(o => o.alive).length === 1 && !w_(P).over), '셋이 떨어져도 한 사람이 남으면 이어짐'); ok(w_(L[3]).net.bots.every(o => !o.alive || !o.net), '남은 사람이 모든 적을 맡음'); w_(L[3]).me.hp = 0; w_(L[3]).me.why = 'fire'; ok(await run(L, 6000, () => all(L, P => P.T.M.st === 'over' && P.T.M.L[2] === 'down')), '모두 떨어지면 끝'); const i = L[0].T.M.i; await run(L, 500); press(L); ok(await run(L, 8000, () => all(L, P => P.T.M.i !== i && w_(P) && P.T.launched === `${P.T.M.i}/0`)), '다시 누르면 처음부터');
  }
};
(async () => {
  const a = process.argv.slice(2).filter(v => !v.startsWith('fps=')); if (a[0] === 'time') { const n = +a[1] || 2, L = []; for (const e of a[2] !== undefined ? [+a[2]] : [0, 2]) for (const s of a[3] !== undefined ? [+a[3]] : [1, 2, 3]) { console.log(`== ${n}명, 시대 ${e}, 씨앗 ${s}`); L.push(...(await trip(n, +a[4] || 4, e, { seed: s * 1000 }))[2]); } console.log(`${n}명: 한 편대 평균 ${(L.reduce((s, q) => s + q[0], 0) / L.length).toFixed(0)}초, 한 사람이 떨어지는 비율 ${(L.reduce((s, q) => s + q[1], 0) / L.length / n).toFixed(2)}, 적을 남기고 돌아간 비율 ${(L.reduce((s, q) => s + q[2], 0) / L.length).toFixed(2)}`); return; }
  for (const k of a.length ? a : Object.keys(CASE)) { const t = Date.now(); console.log('== ' + k); try { await CASE[k](); } catch (e) { ok(false, e.stack.split('\n').slice(0, 4).join(' ')); } console.log(`   ${((Date.now() - t) / 1000).toFixed(0)}초 걸림`); }
})();
