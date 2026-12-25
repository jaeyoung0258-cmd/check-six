'use strict';
/* ==================================================================
   人どうしの戦い(맞대결)の決まり。画面には依存しないので、画面なしで2つの世界をつないで確かめられる(tools/versus.js)
   自分の機体は自分の端末だけが計算する。だから操縦に遅れはない。ほかの人の機体(o.net)は、届いた姿を、いまの時刻まで先へ進めて見せる(drift)
   時計     w.now は、その判の全員に共通の秒。届く物には送った側の w.now(ms)が付いている
   照準     相手を捉え続けると輪が閉じ(N.lock)、閉じてからの短い間だけ弾がまともに効く。相手の画面でも同じ時刻に同じ輪が閉じるので、そこに合わせて避けられる
   傷       弾が当たったかは撃った側が決め、これまでの合計だけを送る(give)。途中が抜けても、次に届いた合計で帳尻が合う。避けている間の傷は、受けた側が捨てる(safe)
   완벽 회피 避けた側が、撃った側の通る道筋ごと送る(g)。撃った側の機体は、その道筋で前へ飛ばされ(flung)、今度は自分が狙われる
   ミサイル  当たったかは、狙われた側が決めて返す(x)
   送る物は「今の状態」だけ。命令や出来事は、しばらくの間ずっと載せておき、受けた側が番号で1度だけ効かせる
   ================================================================== */
const faceoff = w => !!w?.net && !w.net.duo;      // 人どうしで撃ち合う戦いか。ふたりで組む方(duo.js)は false
const DUEL = (() => {
const ZONE = ['engine', 'pilot', 'body', 'tail', 'wingL', 'wingR'], ROUND_T = 110, READY = 2.3;      // READY: 始めの、まだ操縦できない秒数
/* wind 輪が閉じるまで  burst 弾が効く間  rest 次に狙えるまで。0 ふつう  1 반격 */
const WIND = [.85, .55], BURST = [1.15, 1.6], REST = [1.5, .45], CAP = [26, 44], GAIN = 1.55, LOOSE = .30, FAR = [950, 1400], SURGE = 1.38;
const ms = v => Math.round(v * 1000), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, r4 = v => Math.round(v * 1e4) / 1e4, vec = (v, f) => [f(v[0]), f(v[1]), f(v[2])], num3 = a => Array.isArray(a) && a.length > 2 && isFinite(a[0] + a[1] + a[2]);
const fxr = (w, what, more) => w.fx.push({ k: 'rush', what, ...more });

/* ------------------------------------------------------------------
   1判の世界を作る。M = { i 試合, n 何判目, seed, c: [x, 高さ, z, 向き], k: 始まり方, a: ミサイル, S: [[id, 名前, 機体, 隊(0,1), 塗装]...], w: [勝ち数, 勝ち数] }
   どの人の世界でも、自分の隊が w.us、自分が w.me になる。置き場所は、隊の番号だけから決めるので、全員の世界で同じになる
   ------------------------------------------------------------------ */
const V0 = (type, alt) => { const A = AIRCRAFT[type], k = perfAt(A, alt, 4, A.tol); return Math.min(k.vmax * .82, k.vc * 1.06); };
function make(M, mine) {
  const S = M.S.map((q, i) => ({ seat: i, id: q[0], name: q[1], type: q[2], team: q[3], paint: q[4] })), I = S.find(q => q.id === mine), us = [I, ...S.filter(q => q.team === I.team && q !== I)], them = S.filter(q => q.team !== I.team), [x, alt, z, th] = M.c;
  const w = newFight({ me: I.type, foe: them[0].type, us: us.length, them: them.length, skill: 'vet', start: 'front', alt, arms: !!M.a, seed: (M.seed | 0) + 7919 * I.seat, at: [x, z], assist: true });
  const N = w.net = { on: DUEL, M, key: `${M.i}/${M.n}`, mine: I.seat, S, by: [], foes: [], sent: 0, lock: null, lockN: 0, rest: 0, give: {}, took: {}, safe: [], track: [], great: null, greatN: 0, chain: 0, chainT: -99, cuts: [], out: { m: [], x: [], l: 0, lT: 0 }, dead: null, twist: 0 };
  const seat = (L, Q, side) => Q.forEach((q, i) => {
    let o = L[i]; if (o.type !== q.type) { const p = makePlane(q.type, o.pos, o.f, o.V); for (const k of ['team', 'no', 'skill', 'slot', 'tag', 'tgt', 'soft', 'assist']) p[k] = o[k]; Object.assign(p.ai, o.ai); arm(p, !!M.a); w.all[w.all.indexOf(o)] = p; L[i] = p; for (const e of w.all) if (e.tgt === o) e.tgt = p; o = p; }
    if (q !== I) { for (const G of o.guns) G.ammo = 1e7; o.ammo = 1e7; } o.net = q === I ? '' : q.id; o.seat = q.seat; o.nick = q === I ? '' : q.name; o.paint = q.paint; o.soft = 1; o.hardy = 2.8; if (q !== I) { o.know = perfAt(o.p, alt, 4, o.p.tol); if (side) N.foes.push(o); } N.by[q.seat] = o;
  });
  seat(w.us, us, 0); seat(w.them, them, 1); w.me = w.us[0]; w.foe = w.them[0]; w.know.me = perfAt(w.me.p, alt, 4, w.me.p.tol); w.know.foe = w.foe.know; if (w.team) { w.mixed = w.foe.know; w.me.tgt = w.foe; } if (w.me.msl) w.me.msl.n = Math.min(w.me.msl.n, 2);
  const e = [Math.sin(th), 0, -Math.cos(th)], r = cross(e, UP), C = [x, alt, z], side = M.k === 'side';
  for (const q of S) {                         // 正面: 4.6秒後に真ん中で、左右 110m 離れてすれ違う  横並び: 1100m 離れて同じ向き
    const o = N.by[q.seat], no = S.filter(p => p.team === q.team && p.seat < q.seat).length, s = q.team ? -1 : 1, f = side ? e : mul(e, s), V = V0(q.type, alt), R = side ? mul(r, q.team ? 1 : -1) : mul(cross(f, UP), 1);
    o.V = V; o.pos = add(C, side ? add(mul(R, 550 + no * 90), mul(e, -no * 60)) : add(mul(f, -V * 4.6 - no * 60), mul(R, 55 + no * 90))); o.f = o.nose = f; o.u = o.cu = UP; o.n = 1; o.w = 0; o.trace = []; o.ground = groundAt(o.pos[0], o.pos[2]);
    if (o !== w.me) { o.ref = snap(o); o.off = [0, 0, 0]; }
  }
  w.alt = alt; w.limit = ROUND_T; w.hot = false; w.gap = 1e9; return w;
}
const snap = o => ({ pos: o.pos, f: o.f, u: o.u, V: o.V, n: o.n, w: o.w, acc: 0, tk: 1, aoa: 0, thr: o.thr, brk: 0, bits: 16, hp: o.hp });

/* ---------- ほかの人の機体 ---------- */
/* 同じ引き方のまま飛び続けるとして、姿を dt だけ先へ進める。飛行の式(sim.js の fly)の、向きを変える所と同じ */
function drift(R, dt) {
  const V = Math.max(22, R.V + R.acc * dt); if (R.bits & 8) { R.u = spin(R.u, R.f, R.w * dt); R.pos = mad(R.pos, R.f, V * dt); R.V = V; return; }
  const f = norm(mad(R.f, sub(mul(R.u, R.n), mad(UP, R.f, -R.f[1])), G0 / V * dt)); R.u = spin(flat(R.u, f), f, R.w * dt); R.f = f; R.V = V; R.pos = mad(R.pos, f, V * dt); const k = Math.min(1, dt * 1.6); R.acc *= 1 - k; R.w *= 1 - k;
}
/* 描く位置は、先へ進めた姿に、前の見え方との差を足した物。差は 0.15 秒ほどで消える */
function drive(o, w, dt) {
  const R = o.ref; if (o.led) { o.led = 0; o.off = sub(o.pos, R.pos); if (len(o.off) > 160) o.off = [0, 0, 0]; }
  const e = Math.exp(-dt * 7), k = 1 - Math.exp(-dt * 24); o.off = mul(o.off, e); o.pos = add(R.pos, o.off); o.ground = groundAt(o.pos[0], o.pos[2]); if (o.pos[1] < o.ground + 3) o.pos = [o.pos[0], o.ground + 3, o.pos[2]];
  o.f = R.f; o.V = R.V; o.n = R.n; o.w = R.w; o.thr = R.thr; o.brk = R.brk; o.tk = R.tk === 1 ? 0 : R.tk; o.aoa += (R.aoa - o.aoa) * k; o.stall = R.bits & 2 ? 1 : 0; o.M = o.V / soundV(o.pos[1]); o.age++;
  const n = norm(add(mul(R.f, Math.cos(o.aoa)), mul(R.u, Math.sin(o.aoa)))); o.nose = norm(add(mul(o.nose, 1 - k), mul(n, k))); o.u = flat(add(mul(o.u, 1 - k), mul(R.u, k)), o.nose); if (!isFinite(o.u[0])) o.u = R.u; o.cu = flat(UP, o.f); return true;
}
const cmd = (w, o) => ({ L: UP, fire: !!(o.ref.bits & 1) && !o.pup && !w.over, thr: o.ref.thr, msl: false, flare: false });

/* ---------- 毎ステップ(stepFight の始めと、JUKE.step から) ---------- */
function step(w, dt) {
  const N = w.net, me = w.me; for (const o of w.all) if (o.net && o.alive && !w.over) drift(o.ref, dt * o.ref.tk); else if (o.net && o.alive) { drift(o.ref, dt); o.ref.n += (1 - o.ref.n) * dt; o.ref.w *= 1 - 2 * dt; }
  N.track.push([w.now, me.pos]); if (N.track.length > 100) N.track.splice(0, 30); N.rest = Math.max(0, N.rest - dt); if (N.M.k === 'side' && !w.hot && w.t > READY) { w.hot = true; w.pass = w.t; }
  if (w.now - N.chainT > 4.5) N.chain = 0; N.twist = Math.min(.20, .06 * N.chain); const X = w.rush; if (X && w.hot && !w.over && me.alive && !(X.fo > 0) && X.keep.fo < 100) X.keep.fo = Math.min(100, X.keep.fo + 2.8 * dt);
  if (!me.alive && !N.dead) { const h = me.hitBy && w.t - me.hitBy.t < 12 ? me.hitBy : null; N.dead = [ms(w.now), me.crashed && !h ? 'crash' : me.why || 'blast', h ? h.how : 'ground', h && h.by && h.by.seat !== undefined ? h.by.seat : -1, me.crashed ? 1 : 0]; N.lock = null; }
  for (const m of w.missiles) if (m.from !== undefined && m.prey === me && !m.told_ && m.tgt !== me && !m.pup) verdict(w, m, m.why === 'flare' ? 2 : 0, 0); if (!w.over) aim(w, dt);
}
/* 自分の照準。捉え続ければ輪が閉じ、閉じてからの間だけ弾がまともに効く */
function aim(w, dt) {
  const N = w.net, me = w.me, X = w.rush; let L = N.lock; if (!X || !me.alive || !w.hot || me.flung || me.juke || w.t < READY) { N.lock = null; return; }
  const o = L ? L.o : w.foe, turn = X.turn && X.turn.o === o ? 1 : 0, on = o.alive && !o.pup && !(o.guarded > w.now) && caught(w, o, L, turn);
  if (!L) { if (on && N.rest <= 0) N.lock = { o, id: ++N.lockN, st: 'wind', t0: w.now, Tf: w.now + WIND[turn], B: BURST[turn], turn, slip: 0, given: 0 }; return; }
  if (!o.alive) { N.lock = null; return; } if (L.st === 'wind') { L.slip = on ? Math.max(0, L.slip - dt) : L.slip + dt; if (L.slip > .32) { N.lock = null; N.rest = .35; return; } if (w.now >= L.Tf) { L.st = 'fire'; w.fx.push({ k: 'net', what: 'open', o }); } }
  else if (w.now > L.Tf + L.B) { N.lock = null; N.rest = REST[turn]; }
}
function caught(w, o, L, turn) { const me = w.me, s = aimAt(me, o, 0); return s.r < FAR[turn] && s.off < .7 && s.err < (L ? .24 : turn ? .22 : .13) + 8 / Math.max(40, s.r) && !me.stall && me.ammo > 0 && !groundBetween(me.pos, o.pos); }
const open = w => !!(w.net.lock && w.net.lock.st === 'fire');
/* 輪が閉じた後の弾は、少しなら自分から相手の方へ寄っていく。だから、避けなければ当たる。撃たれる側の画面でも同じ向きに飛ぶ */
const LEAN_ = .15, auto = w => { if (!open(w)) return false; const s = aimAt(w.me, w.net.lock.o, 0); return s.err < LEAN_ + .03 && s.r < 1300; };
function bore(w, o) { const N = w.net, a = o.aim_, t = o === w.me ? open(w) ? N.lock.o : null : a && w.now > a.Tf - .1 ? N.by[a.to] : null; if (!t || !t.alive) return o.nose; const s = aimAt(o, t, 0); return s.err < 1e-3 || s.err > .5 ? o.nose : norm(spin(o.nose, norm(cross(o.nose, s.a)), Math.min(s.err, LEAN_))); }

/* 狙われている側。相手から届いた輪を、회피の仕組み(juke.js の X.atk)に渡す。同時に2人なら、先に閉じる方だけを見せる */
function guard(w) {
  const N = w.net, X = w.rush, me = w.me; let b = null; if (!w.over && me.alive) for (const o of w.them) { const a = o.aim_; if (a && o.alive && a.to === N.mine && a.id !== o.beat && w.now < a.Tf + a.B && !(me.flung)) if (!b || a.Tf < b.a.Tf) b = { o, a }; }
  let A = X.atk; if (A && (!b || b.o !== A.o || b.a.id !== A.nid)) { X.atk = null; fxr(w, 'gone', { o: A.o }); A = null; }
  if (b && !A) { const T = Math.max(.25, b.a.Tf - w.now), back = dot(sub(b.o.pos, me.pos), me.f) < 0; A = X.atk = { id: ++X.id, nid: b.a.id, o: b.o, own: true, st: 'wind', t: 0, T, left: T, burst: b.a.B, Tf: b.a.Tf }; X.n.atk++; X.n.own++; fxr(w, back ? 'six' : 'wind', { o: b.o }); }
  if (A) { A.left = A.Tf - w.now; if (A.st === 'wind' && A.left <= 0) { A.st = 'fire'; fxr(w, 'fire', { o: A.o }); } }
}

/* ---------- 傷 ---------- */
/* 自分の弾が o に当たった(sim.js の wound から)。true なら、その場では傷を付けない。1度の輪で与える傷には上限があり、長引くほど上がる */
function hit(w, o, by, R, zone) {
  if (by !== w.me || !o.net) return !!o.net; const N = w.net, X = w.rush, L = N.lock, turn = X && X.turn && X.turn.o === o ? 1 : 0, hot = L && L.o === o && L.st === 'fire'; let d = R.dmg * o.p.hard * (.65 + .7 * w.rnd()) * GAIN * (hot ? turn ? 1.7 : 1 : LOOSE) * (1 + Math.max(0, w.t - 45) / 45);
  if (hot) { const cap = CAP[turn] * (1 + Math.max(0, w.t - 50) / 60); d = Math.min(d * clamp(1.25 - L.given / cap, .1, 1), Math.max(0, cap - L.given)); L.given += d; } const D = N.give[o.seat] || (N.give[o.seat] = [0, 0, 0, 0, 0, 0, 0, 0]); D[0]++; D[1] = ms(w.now); D[2 + ZONE.indexOf(zone)] += d; return true;
}
/* 相手が数えた合計から、まだ受けていない分を受ける。避けていた間の分は捨てる */
function suffer(w, o, D) {
  const N = w.net, me = w.me, was = N.took[o.seat] || [0, 0, 0, 0, 0, 0, 0, 0]; if (!Array.isArray(D) || D.length < 8 || !(D[0] > was[0])) return; N.took[o.seat] = D.slice(0, 8); if (!me.alive || w.over) return; const T = D[1] / 1000; let k = 1; for (const s of N.safe) if (T > s[0] - .02 && T < s[1]) k = Math.min(k, s[2] ? 0 : .25);
  let n = 0; ZONE.forEach((zone, i) => { const d = clamp(+D[2 + i] - was[2 + i], 0, 60) * k; if (!(d > .01)) return; wound(w, me, o, { raw: d * me.soft, he: o.p.guns[0].kind === 'm2' || o.p.guns[0].kind === 'm3' ? 0 : .8 }, zone); if (n++ < 2) sting_(w, me, o, zone); });
}
function sting_(w, me, by, zone) {             // 当たった所の火花
  const h = me.p.hull, B = zone === 'engine' ? [h.eng[0], h.eng[1]] : zone === 'pilot' ? h.pit : zone === 'tail' ? [h.body[0], h.body[0] + 2] : [h.body[0] * .4, h.body[1] * .6], z = zone === 'wingL' ? -1 : zone === 'wingR' ? 1 : 0, at = z ? [h.wing[0] - 1.2, h.wing[5], z * h.wing[4] * (.3 + .5 * w.rnd())] : [lerp(B[0], B[1], w.rnd()), h.body[2] + h.body[3] * (w.rnd() - .3), (w.rnd() - .5) * h.body[4] * 1.6], r = cross(me.nose, me.u);
  w.fx.push({ k: 'hit', pos: add(me.pos, add(mul(me.nose, at[0]), add(mul(me.u, at[1]), mul(r, at[2])))), on: me, by, he: by.p.guns[0].kind[0] === 'm' ? 0 : 1, zone, at });
}
/* 自分が避けた時に、弾の当たらない間を覚えておく(juke.js から) */
function shield_(w, T, sure) { w.net.safe.push([w.now, w.now + T, sure]); if (w.net.safe.length > 6) w.net.safe.shift(); }

/* ---------- 완벽 회피 ---------- */
/* 避けた側。相手の道筋を決めた直後に、juke.js の great から呼ばれる */
function dodged(w, o, m, J) {
  const N = w.net; shield_(w, me_safe(w), 1); N.lock = null; N.rest = 0; if (m) { verdict(w, m, 0, 0); return; } const P = o.pup, a = o.aim_; if (a) o.beat = a.id; o.led = 1; N.chain++; N.chainT = w.now;
  N.great = { T0: w.now, msg: [++N.greatN, o.seat, ms(w.now), vec(J.C, r2), vec(J.f, r4), vec(J.u, r4), r2(J.V0), r2(J.V1), J.s, J.how === 'flip' ? 1 : 0, vec(J.f1 || J.f, r4), r2(J.slow), P.K.flatMap(([t, p]) => [r3(t), r1(p[0]), r1(p[1]), r1(p[2])]), N.chain] }; if (J.slow < 1.2 && N.film) cut(w, w.now);
}
const me_safe = w => Math.max(.3, w.me.safe - w.t);
/* 撃った側。届いた道筋に乗せる。T0 の時の自分の位置との差は、始めの間に消す */
function fling(w, D, by) {
  const N = w.net, me = w.me, T0 = D[2] / 1000; N.chain = D[13] | 0; N.chainT = T0; if (N.film && D[11] < 1.2) cut(w, T0); const age = w.now - T0; if (!me.alive || w.over || age > .7 || !num3(D[3]) || !num3(D[4]) || !Array.isArray(D[12])) return;
  const K = []; for (let i = 0; i + 3 < D[12].length; i += 4) K.push([D[12][i], [D[12][i + 1], D[12][i + 2], D[12][i + 3]]]); if (K.length < 3) return; const J = { C: D[3], f: norm(D[4]), u: norm(D[5]), V0: D[6], V1: D[7], V: D[6], how: D[9] ? 'flip' : 'over', f1: norm(D[10]), slow: clamp(D[11], 1, 3) }, tr = N.track.find(q => q[0] >= T0) || [0, me.pos];
  if (me.move) endMove(w, me, me.move.on || w.foe, 'hand'); me.juke = null; me.hold = 0; me.stall = 0; me.save = 0; N.lock = null; N.rest = 2.2; const err = sub(sub(tr[1], J.C), K[0][1]); me.flung = { t: 0, J, K, s: D[8] < 0 ? -1 : 1, err: len(err) > 200 ? [0, 0, 0] : err, by }; const P = me.flung; for (let t = age; t > 0; t -= STEP) { P.t += STEP; centre(J, P.t / J.slow, STEP); }
  me.trace = []; w.fx.push({ k: 'net', what: 'flung', o: by }); if (w.rush) { w.rush.cool = Math.min(w.rush.cool, .3); if (w.rush.turn) { w.rush.turn = null; me.edge = 1; } }
}
/* 避けた側の「芯」の動き。juke.js の tuck と同じ式 */
function centre(J, T, dt) { J.V = lerp(J.V0, J.V1, smooth(T / .30)); if (J.how === 'flip' && T < JUKE.PLAN.free) { const g = PI * smooth(T / .33); J.C = add(J.C, mul(norm(add(mul(horiz(J.f), Math.cos(g)), mul(UP, Math.sin(g) + .02))), J.V * .55 * dt)); } else J.C = mad(J.C, J.how === 'flip' ? J.f1 : J.f, J.V * dt); }
function flung(o, w, dt) {
  const P = o.flung, J = P.J, L = JUKE.PLAN, F = J.how === 'flip' ? J.f1 : J.f, up = flat(Math.abs(F[1]) > .96 ? J.u : UP, F); P.t += dt; const T = P.t / J.slow; centre(J, T, dt); JUKE.place(o, add(add(J.C, JUKE.glide(P.K, T)), mul(P.err, Math.exp(-T * 9))), dt);
  const roll = P.s * (T < L.pass ? 1.15 * smooth(T / L.pass) : 1.15 * (1 - smooth((T - L.pass) / .5)) + .22 * Math.sin(T * 9) * smooth((T - .4) / .3)); o.nose = norm(add(F, mul(up, T < L.pass ? -.10 * smooth(T / L.pass) : -.10 + .16 * smooth((T - L.pass) / .25) - .06 * smooth((T - .5) / .4)))); o.u = flat(spin(up, F, roll), o.nose); o.cu = up; o.n = T < .45 ? 6 : 2.5; o.w = 0; o.thr = 1; o.aoa = 0;
  if (T >= L.end) { o.flung = null; o.f = o.nose = F; o.V = J.V * 1.03 + 3; o.u = o.cu = up; o.n = 1; o.w = 0; o.sx = o.sy = 0; o.strain = Math.min(o.strain, .3); w.fx.push({ k: 'net', what: 'landed', o: P.by }); } return true;
}

/* ---------- その判の時計 ---------- */
/* 1対1では、완벽 회피の瞬間に、ふたりの時計が同じだけ遅くなる(film)。T0 はその始まり。遅くなる割合は rush.js の場面と同じ
   real(T): その判の時計 T が、始まりから実際の何秒後か。両方の端末が同じ cuts を持てば、同じ時刻に同じ場面を見ている */
const FILM = .72, slowAt = u => u < .012 ? .5 : u < JUKE.PLAN.cut ? .22 : lerp(.34, 1, smooth((u - JUKE.PLAN.cut) / .42)), LOSS = [0]; for (let i = 1; i <= 360; i++) LOSS.push(LOSS[i - 1] + (1 / slowAt((i - .5) * .002) - 1) * .002);
const loss = u => { if (u <= 0) return 0; const x = Math.min(359.999, u / .002), i = Math.floor(x); return u >= FILM ? LOSS[360] : lerp(LOSS[i], LOSS[i + 1], x - i); }, real = (N, T) => { let r = T; for (const c of N.cuts) r += loss(T - c); return r; };
function timeAt(N, R) { if (!N.cuts.length) return R; let a = R - N.cuts.length * LOSS[360] - .01, b = R; for (let i = 0; i < 34; i++) { const m = (a + b) / 2; if (real(N, m) < R) a = m; else b = m; } return (a + b) / 2; }
function cut(w, T0) { const N = w.net; if (N.cuts.some(q => Math.abs(q - T0) < .02)) return; N.cuts.push(T0); back(w); }
/* 遅くなったことを後から知った側は、進みすぎた分だけ時計を戻す(0.1秒ほど) */
function back(w) { const N = w.net, T = timeAt(N, N.R || 0); if (T < w.now - STEP) { if (!w.over) w.t = Math.max(0, w.t - (w.now - T)); w.now = T; N.back = true; } }
/* 始まりから実際に R 秒たった今、世界をあと何秒進めればよいか。lag は、まだ計算していない端数 */
function due(w, R, lag) { const N = w.net; N.R = R; back(w); if (N.back) { N.back = false; return timeAt(N, R) - w.now - lag; } return clamp(timeAt(N, R) - w.now - lag, 0, .3); }

/* ---------- ミサイル ---------- */
function verdict(w, m, what, dmg) { if (m.from === undefined || m.told_) return; m.told_ = 1; w.net.out.x.push([m.from, m.nid, what, ms(w.now), r1(dmg || 0)]); if (w.net.out.x.length > 6) w.net.out.x.shift(); }
function launch(w, o, D) {                     // ほかの人が撃ったミサイルを、同じ所から飛ばす
  const N = w.net, K = Object.hasOwn(MISSILES, D[1]) ? MISSILES[D[1]] : null, t = N.by[D[2]]; if (!K || !t || !num3(D[4]) || !num3(D[5])) return; const T0 = D[3] / 1000, m = { id: `${o.seat}:${D[0]}`, nid: D[0], from: o.seat, K, by: o, tgt: t, side: D[6], pos: D[4], v: D[5], t: 0, a: [0, 0, 0], jit: [0, 0, 0], tried: 0, best: 1e9, live: true, r0: len(sub(t.pos, D[4])), tail0: 0, off0: 0, hot0: 1, at: w.t, track: [], why: '', by_: o.tag, slot: o.slot, prey: t, now: w.now, tame: .34 };
  for (let k = Math.min(1.2, w.now - T0); k > 0; k -= .02) { const P = sub(t.pos, m.pos); boost(m, K, m.t > .35 ? chase(m, K, P, mul(t.f, t.V)) : null, Math.min(k, .02)); m.track.push([m.pos[0], m.pos[1], m.pos[2], m.t]); } w.missiles.push(m); w.tape.missiles.push(m); w.events.push({ t: w.t, k: 'fox', by: o.tag, m }); w.fx.push({ k: 'fox', of: o, m });
}
function settle(w, D) {                        // 狙われた側から返ってきた結果
  const N = w.net, m = w.missiles.find(m => (m.from ?? N.mine) === D[0] && (m.nid ?? m.id) === D[1]), v = D.v; if (!m) return; if (D[2] === 1) { m.dmg = D[4]; m.live = false; m.end = w.t; w.fx.push({ k: 'burst', pos: v ? add(v.pos, mul(v.nose, -2)) : m.pos, on: v, d: 1 }); w.events.push({ t: w.t, k: 'burst', by: m.by.tag, m, d: 1, dmg: D[4] }); w.missiles.splice(w.missiles.indexOf(m), 1); }
  else { m.tgt = null; m.why = D[2] === 2 ? 'flare' : 'turn'; m.dud = 1; }
}

/* ---------- 送る・受ける ---------- */
/* 自分の今の姿と、まだ伝わっていないかもしれない出来事 */
/* 機体の姿を数の並びにする。state と posed は対になっている */
const state = (o, now) => [ms(now), ...vec(o.pos, r2), ...vec(o.f, r4), ...vec(o.u, r3), r2(o.V), r2(o.n), r2(o.w), r1(clamp(o.ps ? (o.ps / o.V - o.f[1]) * G0 : 0, -60, 60)), r3(o.aoa), r2(o.thr), r2(o.brk), (o.firing ? 1 : 0) | (o.stall ? 2 : 0) | (o.fire ? 4 : 0) | (o.juke || o.flung ? 8 : 0) | (o.alive ? 16 : 0), r1(Math.max(0, o.hp)), o.tk > 1 ? o.tk : 1, ...FITS.map(k => Math.round(o.fit[k] * 100))], FITS = ['engine', 'wingL', 'wingR', 'tail'];
function posed(s) {
  if (!Array.isArray(s) || s.length < 24 || !s.every(v => isFinite(v))) return null; const R = { pos: s.slice(1, 4), f: norm(s.slice(4, 7)), u: s.slice(7, 10), V: clamp(s[10], 10, 1500), n: clamp(s[11], -5, 14), w: clamp(s[12], -20, 20), acc: clamp(s[13], -60, 60), aoa: clamp(s[14], -.5, .8), thr: s[15], brk: s[16], bits: s[17], hp: s[18], tk: clamp(s[19], .02, 2) }; R.u = flat(R.u, R.f); return isFinite(R.u[0] + R.f[0]) ? R : null;
}
const wear = (o, s) => { FITS.forEach((k, i) => { o.fit[k] = clamp(s[20 + i] / 100, 0, 1); }); o.fire = s[17] & 4 ? 1 : 0; };
function pack(w) {
  const N = w.net, o = w.me, O = N.out, F = { r: N.key, q: ++N.sent, s: state(o, w.now) };
  const L = N.lock; if (L) F.a = [L.o.seat, L.id, ms(L.Tf), ms(L.B)]; if (N.great && w.now - N.great.T0 < 2) F.g = N.great.msg; if (Object.keys(N.give).length) F.d = Object.fromEntries(Object.entries(N.give).map(([k, D]) => [k, D.map(r1)]));
  for (const m of w.missiles) if (m.by === o && !m.sent) { m.sent = 1; O.m.push([m.id, m.K.id, m.prey.seat, ms(w.now), vec(m.pos, r1), vec(m.v, r1), m.side]); if (O.m.length > 3) O.m.shift(); }
  const now = ms(w.now), M = O.m.filter(q => now - q[3] < 3000), X = O.x.filter(q => now - q[3] < 3000); if (M.length) F.m = M; if (X.length) F.x = X; if (O.l && now - O.lT < 2000) F.l = [O.l, O.lT]; if (N.dead) F.k = N.dead; if (o.guardT > w.now) F.y = ms(o.guardT); return F;
}
/* o を飛ばしている人から届いた物。知らない形や、おかしな数は捨てる */
function read(w, id, F) {
  const N = w.net, o = N.by.find(q => q && q.net === id), s = F && F.s; if (!o || F.r !== N.key || !(F.q > (o.heard || 0))) return false; const T = s?.[0] / 1000, R = posed(s); if (!R) return false; o.heard = F.q;
  if (o.alive && !w.over) { for (let k = clamp(w.now - T, 0, .6); k > 1e-4; k -= .02) drift(R, Math.min(k, .02) * R.tk); const d = sub(o.pos, R.pos); o.ref = R; if (!o.pup) o.off = len(d) > 160 ? [0, 0, 0] : d; o.gap_ = len(d); }
  o.hp = o.alive ? Math.max(.1, s[18]) : 0; wear(o, s);
  const a = F.a; o.aim_ = Array.isArray(a) && a.length > 3 ? { to: a[0], id: a[1], Tf: a[2] / 1000, B: clamp(a[3] / 1000, 0, 3) } : null; o.guarded = F.y ? F.y / 1000 : 0;
  if (o.team && F.d && F.d[N.mine]) suffer(w, o, F.d[N.mine]);
  if (Array.isArray(F.g) && F.g[0] !== o.greatSeen && F.g.length > 13) { o.greatSeen = F.g[0]; if (F.g[1] === N.mine) fling(w, F.g, o); }
  for (const D of F.m || []) { const k = `${o.seat}:${D[0]}`; if (N.seen?.[k]) continue; (N.seen || (N.seen = {}))[k] = 1; if (!w.over) launch(w, o, D); }
  for (const D of F.x || []) { const k = `x${o.seat}:${D[0]}:${D[1]}`; if (N.seen?.[k]) continue; (N.seen || (N.seen = {}))[k] = 1; const q = D.slice(); q.v = o; settle(w, q); }
  if (Array.isArray(F.l) && F.l[0] !== o.popN) { if (o.popN !== undefined || F.l[0] === 1) { o.flares = 9; o.flareT = 0; popFlare(w, o); } o.popN = F.l[0]; }
  if (Array.isArray(F.k) && o.alive) { const by = N.by[F.k[3]] || null; o.alive = false; o.hp = 0; o.why = String(F.k[1]); o.pup = null; if (F.k[4]) { o.crashed = true; o.pos = [R.pos[0], groundAt(R.pos[0], R.pos[2]) + 1.5, R.pos[2]]; } else { o.f = R.f; o.V = R.V; o.u = R.u; } if (by) o.hitBy = { by, how: F.k[2] === 'msl' ? 'msl' : F.k[2] === 'ground' ? 'ground' : 'gun', t: w.t }; }
  return true;
}
/* フレアをまいた、避けた、などを次に送る物へ載せる(missile.js と juke.js から) */
const popped = w => { const O = w.net.out; O.l++; O.lT = ms(w.now); };

/* ------------------------------------------------------------------
   人の代わりに飛ばす相手(연습 상대)と、道具で使う操縦。親指で大まかに押す人をまねる
   q: { dodge 避けられる割合, sharp 押す細かさ, dive 집중を使うか }
   ------------------------------------------------------------------ */
function brain(w, m, q, dt) {
  const me = w.me, e = w.foe, X = w.rush, rnd = m.rnd || (m.rnd = seeded(q.seed || 7)); m.t = (m.t ?? .3) - dt; m.c = m.c || { x: 0, y: 0 }; if (!me.alive || w.over) return { x: 0, y: 0 };
  const A = X && X.atk, mis = w.missiles.find(p => p.tgt === me && p.by.team), key = A && (A.st === 'wind' || A.st === 'fire') ? 'g' + A.id : mis ? 'm' + mis.id : ''; if (key && m.key !== key) { m.key = key; m.when = rnd() < q.dodge ? rnd() * .5 - .15 : rnd() < .5 ? .75 : -9; m.done = 0; }
  if (key && !m.done && m.when > -5 && (key[0] === 'g' ? A.left <= m.when : inbound(w, me)?.eta < .62 + m.when * .3)) { m.done = 1; JUKE.ask(w); }
  if (q.dive && X && X.keep.fo >= 100 && !(X.fo > 0) && e.alive && len(sub(e.pos, me.pos)) < 1200 && rnd() < dt * 1.2) JUKE.dive(w);
  if (m.t <= 0) {
    m.t = q.sharp || .25; m.c = { x: 0, y: 0 }; if (e.alive) { const s = aimAt(me, e, .22), D = s.r > 1100 ? s.dir : s.a, r = cross(me.f, me.cu), x = dot(D, r), y = dot(D, me.cu), off = between(me.nose, D); if (off > .10) { let a = Math.atan2(y, x) + (rnd() - .5) * .7; a = Math.round(a / (PI / 4)) * PI / 4; m.c = { x: Math.cos(a), y: Math.sin(a) }; } }
  }
  const S = me.msl; return { ...m.c, quick: 10, help: .25, fire: autoGun(w), msl: !!(S && S.on && S.r > 350 && rnd() < dt * 1.5) };
}

return { drift, snap, state, posed, wear, spark: sting_, ZONE, vec, r1, r2, r3, ms, auto, bore, due, timeAt, make, step, drive, cmd, guard, hit, dodged, shield: shield_, flung, verdict, pack, read, popped, open, brain, cut, READY, ROUND_T, SURGE, WIND };
})();
