'use strict';
/* ==================================================================
   追う側が主役の決まり(연속 출격)。画面には依存しない。juke.js から呼ばれる。刺客を選んで送るのは連続出撃だけ(w.rush.dir)で、人どうしの戦いでは、後ろに付いた人を同じ記録(X.hunter)に載せる(versus.js の stalked)
   獲物  自分が機首を向けている相手は、向かってこずに逃げる。2〜3秒ごとに次の手を選び、近くまで付かれると、名前のある機動で前へ押し出そうとする
   刺客  後ろを取りに来るのは、一度に1機だけ。見えない所を回って後ろ 1km に付き、そこからは自分と同じ飛行モデルで追ってくる。だから、機動と速さで本当に振り切れる
         fast 速いまま突っ込んでくる(1回撃って、前へ抜ける)  stick 速さを合わせて居座る(振り切るまで何度でも撃つ)
         居座る相手には粘り(H.grip)がある。相手の読みを外す動きをするほど減り、なくなると行き過ぎて前へ出る。同じ向きに回り続けるだけでは減らない
   隙    X.risk がたまると刺客が来る。遅く低く回り続けるほど早くたまり、相手より速さと高さが余っている間は、ほとんどたまらない
   撃つ前の輪と、輪が閉じる時に進路を変えていたかの判定は juke.js にある
   ================================================================== */
const HUNT = (() => {
const GAP = [4.6, 4.2, 3.4, 2.8, 2.4], GRASP = [.62, .70, .76, .82, .88], PLOY = [.18, .34, .46, .56, .62], REST = [4.5, 3.4, 2.6, 2.1, 1.7];
const WEAR = { break: .10, barrel: .14, scissors: .16, spiral: .14, splits: .20, immel: .20 };      // 守りの機動。撃たれる0.6秒前までに始めていれば、弾は外れる。数字は1秒ごとに減る粘り。形に合わない物では、なかなか離れない
const RING = [1.8, 1.6, 1.4, 1.25, 1.15];      // 輪が閉じるまでの秒。ここから手を動かし、機体が傾いて、進路が変わるまでの間がいる
const tell = (w, what, more) => w.fx.push({ k: 'rush', what, ...more }), energy = o => o.pos[1] + o.V * o.V / (2 * G0);
/* 速い機体ほど、同じ場面でも間合いは広い。プロペラ機で 1、いちばん速い機体で 1.6 */
const wide = o => clamp(Math.sqrt(o.best.vs * o.best.vs / (G0 * Math.max(2, o.nSus)) / 300), 1, 1.6);
/* 使う G を、出せる分の g 倍までにする */
const soften = (o, L, g) => { const n = len(L), top = 1 + Math.max(0, Math.min(o.nAv, o.p.tol + .3) - 1) * g; return n > top ? mul(L, top / n) : L; };
const able = o => o.alive && !o.net && !gone(o) && !o.pup && !(o.daze > 0);

/* ---------- 毎ステップ(juke.js の step から) ---------- */
function step(w, dt) {
  const X = w.rush, me = w.me, H = X.hunter; if (!me.alive || w.over) { X.hunter = null; return; } for (const o of w.them) if (o.turned > 0) o.turned -= dt; if (me.move?.id === 'boom') me.stoop = w.t;
  const e = w.foe; if (e && e.alive && e.team) { const s = aimAt(me, e, 0); X.tail = s.off < .45 && s.tail > 1.8 && s.r < 900 * wide(me) ? (X.tail || 0) + dt : 0; if (X.tail > .6) JUKE.feat(w, 'tail', dt); me.tailT = X.tail; }      // 後ろに付けている間、기세が上がる
  if (H) watch(w, H, dt); else if (faceoff(w)) DUEL.stalked(w, dt); else if (X.dir && !X.atk && !quiet(w)) scout(w, dt);
}
/* 相手の平均より、どれだけエネルギーが余っているか(m) */
function margin(w) { const L = w.them.filter(o => o.alive && !o.pup); return L.length ? energy(w.me) - L.reduce((s, o) => s + energy(o), 0) / L.length : 0; }
/* 隙を数えて、刺客を選ぶ */
function scout(w, dt) {
  const X = w.rush, me = w.me; if (w.t < X.free || w.t < X.next || inbound(w, me)) return; const unit = Math.max(320, me.best.vs * me.best.vs / (2 * G0) * .7), slow = me.V < me.best.vs * .92 ? 1.4 : 1; X.risk = (X.risk || 0) + dt * clamp(1.2 - margin(w) / (unit * 1.8), .2, 1.6) * slow; if ((X.seekT = (X.seekT || 0) - dt) > 0) return; X.seekT = .25;
  // 自分の後ろに回り込めた相手がいれば、そのまま刺客になる。行き過ぎた獲物もここに入る
  const back = w.them.find(o => able(o) && !o.lull && !(o.past > 0) && (s => s.r < 1000 * wide(me) && s.off < .7 && s.tail < .9 && s.tail >= 0 && between(me.f, s.dir) < .9)(aimAt(o, me, 0))); if (back && X.risk > 2.5 * (me.p.shy || 1)) return loose(w, back, 1);
  if (X.risk < GAP[X.era] * (X.pace || 1) * (me.p.shy || 1) * (X.lot || (X.lot = .8 + .4 * w.rnd()))) return; const L = w.them.filter(o => able(o) && !o.lull && !(o.past > 0) && (!o.ace || L_(w) < 2) && JUKE.unseen(w, o.pos)).map(o => [o, len(sub(o.pos, me.pos)) + (o === w.foe ? 2500 : 0) + (o.hp < 50 ? 900 : 0)]).filter(q => q[1] < (w.bvr ? 3500 : 7000)).sort((a, b) => a[1] - b[1]); if (L.length) JUKE.send(w, L[0][0], 'hunt');
}
const L_ = w => w.them.filter(o => o.alive).length;
/* 後ろ 1km に付いた。ここからは、ふつうに飛んで追ってくる */
function loose(w, o, near) {
  const X = w.rush, me = w.me, e = X.era, k = wide(me), vet = o.skill === 'vet' || o.ace, prop = me.p.engine === 'prop', dv = (prop ? 44 : 56) + 4 * e + 14 * w.rnd(), stick = w.rnd() < [.05, .2, .35, .45, .5][e] + (vet ? .25 : 0);
  if (!near) { JUKE.letFly(w, o, me.V + dv); o.f = o.nose = norm(sub(add(me.pos, mul(me.f, me.V * 1.5)), o.pos)); o.u = o.cu = flat(UP, o.f); } o.move = null; o.leg = null; o.past = 0; o.tgt = me; Object.assign(o.ai, { nx: 0, ny: 0, lock: 0, rest_: 0 }); X.risk = 0; X.lot = 0;
  X.hunter = { o, t: 0, k: stick ? 'stick' : 'fast', dv, V: me.V + dv, off: 0, shots: 0, grip: 9, top: stick ? (vet ? 1.2 : 1) + .1 * e : .9, sway: 0, T: stick ? 22 : 19, g: GRASP[e] * (vet ? 1.12 : 1) }; X.n.hunt = (X.n.hunt || 0) + 1; tell(w, 'six', { o });
}
/* 刺客がまだ後ろにいるかを見る */
function watch(w, H, dt) {
  const X = w.rush, me = w.me, o = H.o; if (!o.alive || gone(o)) { X.hunter = null; return; } if (o.pup) { X.hunter = null; return; }
  const P = sub(o.pos, me.pos), r = len(P), k = wide(me), s = aimAt(o, me, 0), ahead = dot(P, me.f), A = X.atk && X.atk.o === o ? X.atk : null; H.t += dt; H.r = r; H.vc = s.vc; H.off = s.off > .85 ? H.off + dt : Math.max(0, H.off - dt * 2);
  if ((H.eye = (H.eye || 0) - dt) <= 0) { H.eye = .35; H.shape = shapeOf(me, r, s.vc, H.shape); }
  if ((H.look = (H.look || 0) - dt) <= 0) { H.look = .1; const x = JUKE.sway(me); H.sway = Math.max(x, H.sway - .05); if (A) H.met = 1; if (H.met) { const v = me.move && WEAR[me.move.id] || 0; if (v || x > .75) H.did = 1; H.grip -= (Math.max(0, x - .3) * (H.book ? 2.2 : v ? .75 : 1.25) + v * (H.book ? 2 : 1) - (x > .3 || v ? 0 : .05)) * (w.run && has(w.run, 'mirror') ? .17 : .1); if (r < 440 * k && s.vc > 20) H.grip -= .0003 * Math.min(60, s.vc); } H.grip = Math.min(H.grip, H.top); }
  if (ahead > 14 && r < 700 * k) return leave(w, H, 'over'); if (H.off > .9 || r > 2400 * k) return leave(w, H, 'shaken'); if (A && A.st === 'fire' && A.left > -.5) return;      // 撃っている間は、最後まで見届ける
  if (o.net && !faceoff(w)) { X.hunter = null; return; }      // 동반 출격で、追っている途中の敵を、ほかの人が受け持つことになった時
  if (o.net) { if (H.grip <= 0) { X.hunter = null; finish(w, o, DUEL.shake(w, H)); } return; }      // 人が相手なら、離れ方は向こうの端末へ送って任せる(versus.js)
  if (H.grip <= 0 || H.k === 'fast' && H.shots && r < 620 * k) return r < 620 * k && (H.k === 'fast' || H.book || !(me.move && WEAR[me.move.id])) ? pass(w, H) : leave(w, H, 'shaken'); if (H.t > H.T && !A) return leave(w, H, 'done');
}
/* 追われている時に選んだ機動が、その形の定石なら、粘りが早くなくなり、前へ出た相手は面食らう(moves.js の startMove から) */
const BOOK = { fast: 'barrel', slow: 'spiral', near: 'scissors', far: 'break' };
function answer(w, id) { const X = w.rush, H = X && X.hunter; if (!X || !H || H.book || BOOK[H.shape] !== id) return; H.book = id; JUKE.feat(w, 'book'); tell(w, 'book', { id, o: H.o }); }
/* 今の追われ方。fast 速さに任せて詰めてくる  slow 自分が遅い  near すぐ後ろにいる  far 離れて狙っている */
function shapeOf(me, r, vc, was) { const k = wide(me); return vc > (was === 'fast' ? 26 : 34) * k && r > 150 ? 'fast' : me.V < me.best.vs * (was === 'slow' ? .84 : .78) ? 'slow' : r < (was === 'near' ? 440 : 385) * k ? 'near' : 'far'; }
/* 勢い余って、脇を抜けて前へ出る */
function pass(w, H) { const X = w.rush, o = H.o; if (X.atk && X.atk.o === o) JUKE.drop(w, 1); X.hunter = null; JUKE.goBy(w, o, clamp(H.r / 235, 1, 2.3)); if (H.book) o.pup.fooled = 1; finish(w, o, 'over'); }
/* 追うのをやめた。over 前へ行き過ぎた  shaken 振り切られた  done 引き上げた */
function leave(w, H, how) {
  const X = w.rush, o = H.o, me = w.me; X.hunter = null; if (o.net) { o.tailT_ = 0; return finish(w, o, how); } if (X.atk && X.atk.o === o) JUKE.drop(w, 1); o.past = how === 'over' ? 2.2 : 1.6; o.pastS = Math.sign(dot(sub(o.pos, me.pos), cross(horiz(me.f), UP))) || 1; finish(w, o, how);
}
function finish(w, o, how) {
  const X = w.rush; X.risk = 0; o.turned = 12; X.next = Math.max(X.next, w.t + REST[X.era] * (X.pace || 1) * (w.me.p.shy || 1)); X.n[how] = (X.n[how] || 0) + 1; o.tame = 0; if (how !== 'done') JUKE.feat(w, how === 'over' ? 'swing' : 'shake'); if (how === 'over' && w.team) { o.wasSix = w.t; setFoe(w, o, 2.5); } tell(w, how, { o });
}

/* ---------- 相手の操縦(juke.js の mind から)。null なら、いつもの頭で飛ぶ ---------- */
function mind(w, o, dt) {
  const X = w.rush, me = w.me; if (!X.dir || !me.alive || o.ward || o.lull) return null; const arms = {}, vet = o.skill === 'vet' || !!o.ace;
  if (X.hunter && X.hunter.o === o) return trail(w, o, X.hunter, dt, vet, arms); if (w.mop && w.t - w.mop.t > 1.5) return panic(w, o); const shun = w.bvr ? aloof(o, me, w, dt) : w.missiles.some(m => m.tgt === o && m.awake) && aloof(o, me, w, dt, false); if (shun) { o.move = null; return shun; } const away = o.msl || w.missiles.length ? dodge(o, w, dt, vet, arms) : null, s = aimAt(me, o, 0); if (away) { o.move = null; return Object.assign(command(o, away, false, aimAt(o, me, 0), SKILL[o.skill], me), arms); }
  const k = wide(me), on = s.off < (o.leg ? 1.25 : .85) && s.r < (o.leg ? 1500 : 1050) * k, back = aimAt(o, me, 0); if (o === w.foe && on) { if (o.leg) o.leg.keep = .8; } else if (o.leg && (o.leg.keep -= dt) <= 0) o.leg = o.move = null;      // 狙われている間だけ、逃げの手を持ち越す。外れたら、すぐに終えて前へ戻ってくる
  if (o === w.foe && on || o.leg) return drag(w, o, s, Object.assign(run(w, o, s, dt, vet), arms), dt); o.move = null;
  if (o.ace || o.tgt && o.tgt !== me) return null; return Object.assign(wait(w, o, back, dt), arms);
}
/* 僚機に任せた後(ammo.js の hand)。落ち着きをなくし、ゆるく曲がりながら逃げるだけになる */
function panic(w, o) { const v = Math.max(o.Vs * 1.4, o.best.vs * .70), f = horiz(o.f), r = cross(f, UP), y = clamp((o.ground + 800 - o.pos[1]) / 1400, -.12, .2); return { L: saveFrom(o, .6) || toward(o, norm(add(f, add(mul(r, o.no % 2 ? .45 : -.45), [0, y, 0]))), 1.8), fire: false, thr: clamp(.5 - (o.V - v) / 24, .05, 1), brake: o.V > v + 14 ? 1 : 0 }; }
/* 狙われていない相手。自分の前の方を、横切りながら飛んで待つ */
function wait(w, o, s, dt) {
  const me = w.me, k = wide(me), f = horiz(me.f), r = cross(f, UP), side = o.no % 2 ? 1 : -1, way = Math.sin(w.t * .42 / k + o.no * 1.9), P = add(add(me.pos, mul(f, (820 + 130 * (o.no % 3)) * k)), add(mul(r, (side * 260 + way * 420) * k), [0, 70 * (o.no % 3) + 40 * way - 40, 0])); P[1] = clamp(P[1], o.ground + 380, (o.lid || 9e9) - 60);
  const d = sub(P, o.pos), far = len(d), miss = missAny(w, o), top = far > 900 * k ? me.V * 1.12 + 6 : Math.max(o.best.vs * .92, me.V * .92), c = o.V < o.best.vs * .80 && !miss ? command(o, { D: norm(add(horiz(o.f), [0, o.pos[1] - o.ground > 500 ? -.16 : .02, 0])), top: 1.7, thr: 1 }, false, s, SKILL[o.skill], me) : command(o, { D: miss ? norm(add(o.nose, mul(miss, .7))) : norm(add(mul(d, 1 / (far || 1)), mul(horiz(o.f), .35))), top: miss ? 99 : Math.max(2.4, o.nSus) }, false, s, SKILL[o.skill], me); if (o.V > top) { c.thr = Math.min(c.thr, .2); o.V -= Math.min(o.V - top, 4 * dt); } return c;
}
/* 獲物の速さ。離れているほど遅くして、追う側が詰められるようにする。撃てる所まで来たら、自分の速さで飛ぶ */
function drag(w, o, s, q, dt) {
  const me = w.me, k = wide(me), x = clamp((s.r - 260 * k) / (420 * k), 0, 1), top = Math.max(o.Vs * 1.35, o.best.vs * .62, me.V * lerp(1.0, .70, x)); if (x <= 0 || o.V < top) return q; o.V -= Math.min(o.V - top, 7 * dt); q.thr = Math.min(q.thr ?? 1, .25); return q;
}
/* 後ろから追う */
function trail(w, o, H, dt, vet, arms) {
  const X = w.rush, me = w.me, s = aimAt(o, me, .20), k = wide(me), e = X.era, near = 330 * k;
  const goal = H.k === 'fast' ? Math.max(H.V, me.V + 24) : me.V + clamp((s.r - near) * .13, -12, H.dv); o.V += clamp((goal - o.V) * 1.2, -10, 18) * dt;
  const D = wobble(o, s.r < 1300 * k ? s.a : s.dir, .0050 * (1 + s.r / 1100), dt, w.rnd), away = missOf(o, me), up = saveFrom(o, .7); let L = soften(o, toward(o, away ? norm(add(D, mul(away, .8))) : D, o.nAv, s.r < 900 * k ? losRate(o, me, s) : null), H.g); if (up && !o.stall) L = up;
  if (H.msl === undefined) H.msl = o.msl && o.msl.n > 0 && !spentShare(o.msl) && e > 1 && w.rnd() < .45 ? 1 : 0;      // ミサイルのある時代は、近付く前に1発撃ってくることがある
  if (H.msl === 1 && s.r < 1050 * k && s.r > 420 * k && s.off < .30 && !X.atk && !w.missiles.some(m => m.by.team)) { H.msl = 2; const m = fox(w, o, me); m.tame = .6; X.free = Math.max(X.free, w.t + 3.4); }
  const set = s.r < 480 * k && !inbound(w, me) && s.err < .028 + 7 / s.r, fire = JUKE.wind(w, o, me, s, set, dt); return Object.assign({ L, fire, thr: .8, brake: 0 }, arms);
}

/* ---------- 獲物の逃げ方 ---------- */
const HAND = { bank: [1, 1.8, 1.4], weave: [.42, 1.3, 1.1], rise: [.66, 1.6, 1.0], fall: [.62, 1.6, 1.1] };      // [使う G の割合, 続ける秒, 揺らぎ]
function pick(w, o, s, vet) {
  if (s.tail < 1.45 && s.r > 160) { const r = cross(horiz(o.f), UP), away = sub(o.pos, w.me.pos); o.leg = { id: 'turn', t: 0, T: 6, g: .95, side: Math.sign(dot(away, r)) || 1, y: (w.rnd() - .6) * .3, keep: .8 }; return; }      // こちらを向いている時は、まず背を向ける
  const X = w.rush, e = X.era, k = wide(o), room = o.pos[1] - o.ground, q = o.V / o.best.vs, high = o.pos[1] > (o.lid || 1e9) - 140, near = s.r < 520 * k, L = [['bank', 3], ['weave', near ? .7 : 2.6]]; if (!high && q > .9) L.push(['rise', 1.6]); if (room > 600) L.push(['fall', high ? 3 : 1.5]);
  if (w.t > (o.ployT || 0) && s.tail > 1.5) { const p = o.ace ? near ? 2.4 : 1.1 : PLOY[e] * (vet ? 1.7 : 1) * (near ? 3.2 : 1); L.push(['break', 1.2 * p]); if (s.vc > 5 && s.r < 650 * k) L.push(['barrel', 2.2 * p]); if (s.r < 380 * k) L.push(['scissors', 1.5 * p]); if (room > 900) L.push(['spiral', .9 * p]); if (e && room > 1000) L.push(['splits', 1.2 * p]); if (e && q > 1.2 && !high) L.push(['immel', 1.0 * p]); }
  let x = w.rnd() * L.reduce((t, c) => t + c[1], 0), id = 'bank'; for (const c of L) { x -= c[1]; if (x < 0) { id = c[0]; break; } }
  if (MOVE[id]) { o.ployT = w.t + (o.ace ? 3.2 : 5.5) + 3 * w.rnd(); if (startMove(null, o, w.me, id).ok) { o.leg = { id, t: 0, T: 9, keep: .8 }; if (near || s.r < 1100 * k) tell(w, 'ploy', { o, id }); return; } id = 'bank'; }
  const [g, T, j] = HAND[id], was = o.leg && o.leg.side || 0; o.leg = { id, t: 0, T: T + j * w.rnd(), g: g * (.9 + .2 * w.rnd()), side: was && w.rnd() < .68 ? -was : w.rnd() < .5 ? -1 : 1, y: id === 'rise' ? .42 : id === 'fall' ? -.40 : (w.rnd() - .5) * .26, keep: .8 };
}
function run(w, o, s, dt, vet) {
  const me = w.me; if (!o.leg || (o.leg.t += dt) > o.leg.T || o.leg.hp - o.hp > 9 && o.leg.t > .5 && !o.move || o.leg.id === 'turn' && s.tail > 2.2) pick(w, o, s, vet); const K = o.leg, dull = o.grit ?? .8; K.hp ??= o.hp; const up = saveFrom(o, .62), away = missOf(o, me);
  if (o.move) { const c = flyMove(o, me, o.move, null, dt); if (c) { if (up && o.move.id !== 'splits') { c.L = up; c.top = null; } else c.L = soften(o, c.L, Math.min(1, dull + .16)); c.fire = false; return c; } o.move = null; K.t = K.T; }
  const f = o.f, r = cross(horiz(f), UP), low = o.pos[1] - o.ground < 330, high = o.pos[1] > (o.lid || 1e9) - 60, y = low ? .30 : high ? -.32 : K.y ?? 0, n = 1 + Math.max(0, Math.min(o.nAv, o.p.tol + .2) - 1) * (K.g ?? .8) * dull, d = add(mul(r, K.side || 1), [0, clamp((y - f[1]) * 2.4, -1.1, 1.1), 0]);
  return { L: up || bend(o, away ? add(d, mul(away, 1.5)) : d, Math.max(1.25, n)), fire: false, thr: holdSpeed(o, o.V, o.n), brake: 0 };
}
/* 守りの機動が、撃たれる瞬間までに効き始めているか */
const evading = me => !!(me.move && WEAR[me.move.id] && me.move.t > .6);
return { BOOK, WEAR, step, mind, loose, answer, evading, energy, margin, wide, RING };
})();
