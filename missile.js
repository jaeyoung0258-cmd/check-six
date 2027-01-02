'use strict';
/* ==================================================================
   赤外線追尾ミサイルとフレア。誘導は比例航法、推力・空気抵抗・残速はその場で計算する
   m: 発射重量 kg, mp: 推進薬 kg, T: 推力 kN, burn: 燃焼秒, S: 基準断面積 m2, CL: 最大揚力係数, g: 制限G, tvc: 噴流で足せるG
   fov: 探知の視野(全角・度), cone: 発射前に相手を捉えられる範囲(機首からの半角・度), gim: 追える首振り角(度), slew: 追える角速度(度/秒)
   range: 後ろから見た時の捕捉距離 m, front: 前や横からも熱を捉えられる度合い(0 = 後方専用), fool: フレアに騙されやすさ
   tau: 舵の遅れ(秒), nav: 比例航法の定数, jit: 狙う点の揺れ(m)
   fuse: 近接信管の作動距離 m, war: 弾頭 kg, life: 誘導の続く秒数, smoke: 煙の濃さ
   公表値: 重量・寸法・燃焼時間・制限G・視野・首振り角・信管距離。推定値: 推進薬量、抗力係数、舵の遅れ、フレアに騙される割合
   ================================================================== */
const MISSILES = {
  aim9p: { name: NAMES.aim9p, m: 77, mp: 18.5, T: 18.7, burn: 2.2, S: .01267, CL: 10, g: 22, tvc: 0, tau: .32, nav: 3.2, jit: 3.2, fov: 2.5, cone: 5, gim: 40, slew: 16, range: 5500, front: 0, fool: .80, fuse: 9, war: 11, life: 40, lock: .55, smoke: .9, len: 3.05, dia: .127, span: .58 },
  pl2: { name: NAMES.pl2, m: 75, mp: 18.5, T: 17.5, burn: 2.2, S: .01267, CL: 9, g: 13, tvc: 0, tau: .40, nav: 3.0, jit: 3.8, fov: 3.5, cone: 4, gim: 28, slew: 11, range: 4600, front: 0, fool: .88, fuse: 9, war: 11, life: 21, lock: .60, smoke: .9, len: 2.83, dia: .127, span: .53 },
  r3s: { name: NAMES.r3s, m: 75.3, mp: 18.5, T: 17.5, burn: 2.2, S: .01267, CL: 9, g: 12, tvc: 0, tau: .40, nav: 3.0, jit: 3.8, fov: 3.5, cone: 4, gim: 28, slew: 11, range: 4600, front: 0, fool: .88, fuse: 9, war: 11.3, life: 21, lock: .60, smoke: .9, len: 2.84, dia: .127, span: .528 },
  aim9m: { name: NAMES.aim9m, m: 86, mp: 26.5, T: 11.8, burn: 5.2, S: .01267, CL: 13, g: 35, tvc: 0, tau: .18, nav: 3.8, jit: 1.5, fov: 3.6, cone: 28, gim: 40, slew: 23, range: 11000, front: .50, fool: .26, fuse: 9, war: 9.4, life: 60, lock: .40, smoke: .30, len: 2.87, dia: .127, span: .63 },
  r60m: { name: NAMES.r60m, m: 44, mp: 12, T: 9.0, burn: 3.0, S: .0113, CL: 12, g: 42, tvc: 0, tau: .22, nav: 3.6, jit: 2.2, fov: 5, cone: 8, gim: 35, slew: 27, range: 7400, front: .42, fool: .68, fuse: 5, war: 3.5, life: 24, lock: .45, smoke: .45, len: 2.13, dia: .12, span: .39 },
  r73: { name: NAMES.r73, m: 105, mp: 30, T: 12.8, burn: 5.6, S: .0227, CL: 12, g: 40, tvc: 14, tau: .15, nav: 4.0, jit: 1.5, fov: 3.4, cone: 45, gim: 60, slew: 40, range: 11000, front: .50, fool: .30, fuse: 5, war: 7.4, life: 26, lock: .35, smoke: .55, len: 2.93, dia: .17, span: .51 },
  aim9x: { name: NAMES.aim9x, m: 85, mp: 26.5, T: 12.2, burn: 5.0, S: .01267, CL: 11, g: 48, tvc: 13, tau: .15, nav: 4.1, jit: 1.3, fov: 3.6, cone: 55, gim: 70, slew: 46, range: 11500, front: .55, fool: .18, fuse: 8, war: 9.4, life: 50, lock: .32, smoke: .24, len: 3.02, dia: .127, span: .445 },
  irist: { name: NAMES.irist, m: 88, mp: 30, T: 13.0, burn: 5.0, S: .01267, CL: 13, g: 50, tvc: 14, tau: .14, nav: 4.2, jit: 1.2, fov: 3.4, cone: 60, gim: 70, slew: 50, range: 11500, front: .55, fool: .16, fuse: 6, war: 11.4, life: 40, lock: .30, smoke: .20, len: 2.94, dia: .127, span: .447 }
};
/* 機体ごとの搭載。at は弾体の中心 [x, y, |z|, 翼の下面から弾体の中心までの長さ(0 = 内側にレール, -1 = 外側にレール)]。4発積む機体は more に2組目の場所。flares は発射筒に入る数
   1970년대 と 2010~20년대 の機体の分は、halls.js が入れ替える。ここと types.js に残るのは、その2つの時代を読み込まない版(1950년대 편、2편、포털판)で使う物。2種類積む時は far に2種類目 */
const LOADOUT = {
  f5e: { kind: 'aim9p', n: 2, flares: 30, at: [-1.92, -.555, 4.215, 0] }, mig21: { kind: 'r60m', n: 2, flares: 40, at: [-1.62, -.50, 2.20, .42] },
  f16c: { kind: 'aim9m', n: 2, flares: 60, at: [-1.28, .02, 4.80, 0] }, mig29: { kind: 'r73', n: 2, flares: 60, at: [-1.55, -.445, 4.52, .20] }
};
for (const [k, M] of Object.entries(MISSILES)) M.id = k;
if (typeof TYPES !== 'undefined') fromTypes(LOADOUT, t => t.load);
const armed = id => !!LOADOUT[id];
/* 積み方 by から、その機体の分。表(맞대결の時代ごとの物。halls.js の load)ならその中から、ただの真ならいつもの積み方、偽なら積まない。racksOf は種類ごとに、遠くまで届く方から */
const loadBy = (by, id) => (by ? typeof by === 'object' ? by[id] : LOADOUT[id] : null) || null, racksOf = (by, id) => { const L = loadBy(by, id); return L ? L.far ? [L.far, L] : [L] : []; };
const CDM = [[0, .42], [.8, .42], [1.05, .82], [1.3, .76], [2, .58], [3, .44]];              // ミサイルの抗力係数(マッハ数)

/* フレアのまき時。着くまでの残りが open 秒から late 秒の間。後ろから見た排気がいちばん熱いので、撃たれてすぐ、まっすぐ飛んだまままいても、半分も騙せない。急旋回で排気を隠しながら、近づくのを待ってまくのがよく効く
   この間に自分の手でまいた物は、1発が key 発分の働きをする。知らせより slack 秒だけ早い指も、間に合ったと見る。早まってまいた分は、後の物を見破られやすくする(tried)
   知らせは 락온(locked) → 발사(inbound) → まき時(m.ripe)の順。画面と音は arms.js の ALERT が受け持つ */
const FLARE = { open: 1.9, late: .45, key: 2, slack: .3 };
/* o を熱追尾ミサイルで捉えている相手。いちばん近い1機。まだ撃っていない。人の機体は、本人から届いた印(versus.js の state)で見る */
function locked(w, o) {
  let best = null; if (!w.hot || w.quiet > w.t) return null; for (const e of w.all) { const A = e.msl; if (e.team === o.team || !e.alive || !(e.net ? e.bits_ & 64 : A && A.n > 0 && A.on && A.of === o && !A.K.radar)) continue; const P = sub(e.pos, o.pos), r = len(P); if (!best || r < best.r) best = { by: e, r, dir: mul(P, 1 / r) }; } return best;
}

const rackOf = L => ({ L, K: MISSILES[L.kind], n: L.n, lock: 0, on: false, near: 0, rest: 0 });
function arm(o, on, L = LOADOUT[o.type]) {    // 試合の始めに積む。rack は2種類積んだ時の両方で、msl はそのうちいま使う方
  L = on && L || null; o.msl = L ? rackOf(L) : null; o.rack = L?.far ? [o.msl, rackOf(L.far)] : null; o.flares = L ? L.flares : 0; o.flareT = 0;
}
/* 2種類のうち、いま使う方。近くで熱追尾が捉えていれば、そちら。でなければ、捉えている方。どちらも捉えていない間は、間合いで決める */
const beams = o => !!(o.rack || o.msl && o.msl.K.radar);      // レーダーミサイルを積んでいるか
const slung = o => o.rack || (o.msl ? [o.msl] : []), sows = id => LOADOUT[id]?.flares > 0;      // slung 積んでいる種類の並び。近くで使う方から  sows その型はフレアを積むか
const NIGH = 7000, shelf = o => { const [A, B] = o.rack; o.msl = !B.n || A.n && (A.on ? B.r < NIGH || !B.on : !B.on && B.r < NIGH) ? A : B; };
/* 積んでいる物の残り。種類ごとの数の並び。何も積んでいなければ -1(arms.js の stores) */
const leftOn = o => o.rack ? o.rack.map(A => A.n) : o.msl ? o.msl.n : -1;
/* 積んでいる数のうち、撃ってよい分だけを決める(ai.js の spentShare が見る)。種類ごとに、少なくとも1発 */
const ration = (o, k) => { for (const A of slung(o)) A.share = Math.max(1, Math.round(A.n * k)); };

/* o が出している熱を、方向 from(o から見る側への単位ベクトル)から見た強さ。1 = 真後ろから見た全開(再燃焼なし) */
function heat(o, from, front) {
  const tail = -dot(from, o.nose), eng = o.thr * o.fit.engine, ab = o.p.engine === 'ab' ? smooth((o.thr - .88) / .10) * o.fit.engine : 0, base = o.p.engine === 'prop' ? .30 : .18 + .82 * eng;
  const seen = smooth((tail - .10) / .55);    // 排気口は後ろ半分からしか見えない
  return (base + ab * 3.6) * seen + front * (.05 + .10 * o.M * o.M + ab * 1.5) + (o.fire ? 1.5 : 0);
}

/* 発射前の捕捉。機首から cone の範囲に入り、熱が十分なら lock が進む。捉えた後は gim まで追える */
function seek(w, o, t, dt, A = o.msl) {
  if (!A) return; if (A.K.radar) return RADAR.seek(w, o, t, dt, A); if (A.of !== t) { if (A.of) A.lock = 0; A.of = t; } A.rest = Math.max(0, A.rest - dt); const K = A.K, P = sub(t.pos, o.pos), r = len(P), dir = mul(P, 1 / r), off = between(o.nose, dir);
  A.r = r; A.off = off; A.sig = heat(t, mul(dir, -1), K.front); A.reach = K.range * Math.sqrt(A.sig);
  const see = t.alive && !t.p.surf && o.alive && A.n > 0 && !(w.quiet > w.t) && r < A.reach && off < (A.lock >= 1 ? K.gim * .9 : K.cone) * DEG && !groundBetween(o.pos, t.pos);
  A.why = !t.alive || !A.n || t.p.surf ? '' : r >= A.reach ? (K.front ? 'far' : 'aspect') : off >= K.cone * DEG ? 'off' : '';
  if (see) A.lock = Math.min(1, A.lock + dt / K.lock); else A.lock = A.lock >= 1 ? 0 : Math.max(0, A.lock - dt * 3);
  if (see) for (const f of w.flares) if (f.by === t && f.t < .9 && !(f.seen || (f.seen = {}))[o.slot]) { f.seen[o.slot] = 1; if (apart(o.pos, t.pos, f.pos) < K.fov * .6 * DEG && w.rnd() < K.fool * .5) { A.lock = 0; A.rest = Math.max(A.rest, .3); A.dazed = w.t; } }      // 発射前でもフレアに気を取られる
  A.on = A.lock >= 1;
}
const apart = (o, a, b) => between(norm(sub(a, o)), norm(sub(b, o)));
const groundBetween = (a, b) => { if (Math.min(a[1], b[1]) > 1200) return false; for (let i = 1; i < 8; i++) { const p = [lerp(a[0], b[0], i / 8), lerp(a[1], b[1], i / 8), lerp(a[2], b[2], i / 8)]; if (p[1] < groundAt(p[0], p[2])) return true; } return false; };

/* 1発ぶんの運動。a は誘導の要求加速度。機体に関係なく使えるよう、状態 m = {pos, v, t, a} だけを動かす */
function boost(m, K, want, dt) {
  const V = len(m.v), dir = mul(m.v, 1 / V), h = m.pos[1], rho = density(Math.max(0, h)), M = V / soundV(Math.max(0, h)), on = m.t < K.burn, mass = K.m - K.mp * Math.min(1, m.t / K.burn), qS = .5 * rho * V * V * K.S;
  let side = want ? mad(want, dir, -dot(want, dir)) : [0, 0, 0]; const top = Math.min(K.g * G0, qS * K.CL / mass + (on ? K.tvc * G0 : 0)), s = len(side); if (s > top) side = mul(side, top / s);
  const e = 1 - Math.exp(-dt / K.tau); m.a = add(mul(m.a, 1 - e), mul(side, e)); const n = len(m.a), CL = n * mass / Math.max(1, qS), fwd = (on ? K.T * 1000 : 0) - qS * (curve(CDM, M) + .055 * CL * CL);
  m.v = add(m.v, mul(add(mul(dir, fwd / mass), add(m.a, [0, -G0, 0])), dt)); m.pos = mad(m.pos, m.v, dt); m.t += dt; m.n = n / G0; m.V = V;
}
/* 比例航法。相手の見える方向が回る速さに比例して曲がる */
function chase(m, K, P, tv) {
  const r = len(P) || 1, los = mul(P, 1 / r), R = sub(tv, m.v), vc = -dot(R, los), rate = mul(mad(R, los, vc), 1 / r); m.rate = len(rate); m.vc = vc;
  return add(mul(rate, K.nav * Math.max(vc, len(m.v) * .45)), [0, G0, 0]);
}

/* 今撃ったらどうなるかの見込み。相手がいまの旋回を続ける場合(brk=0)と、全力で避ける場合(brk=1) */
function flyout(o, t, K, brk) {
  const m = { pos: o.pos, v: mul(o.nose, o.V), t: 0, a: [0, 0, 0] }, dt = .05; let P = t.pos, f = t.f, u = t.u, V = t.V, best = 1e9; const n = brk ? Math.min(t.nAv, t.p.tol + .5) : Math.max(1, t.n);
  if (brk) { const los = norm(sub(o.pos, t.pos)); u = flat(Math.abs(dot(los, f)) > .97 ? t.u : los, f); }
  for (let i = 0; i < 260; i++) {
    const L = mad(mul(u, n), UP, -1), f2 = norm(mad(f, mad(L, f, -dot(L, f)), G0 / V * dt)); u = flat(u, f2); f = f2; if (brk) V = Math.max(110, V - 14 * dt); P = mad(P, f, V * dt);
    const D = sub(P, m.pos), r = len(D), tv = mul(f, V); if (m.t > .45 && between(norm(m.v), mul(D, 1 / r)) > K.gim * DEG) return { hit: false, t: m.t, miss: best, why: 'gimbal' };
    const want = m.t > .35 ? chase(m, K, D, tv) : null; if (want && r > 150 && m.rate > K.slew * DEG && (m.slip = (m.slip || 0) + dt) > .2) return { hit: false, t: m.t, miss: best, why: 'rate' };
    boost(m, K, want, dt); const d = len(sub(P, m.pos)); if (d < best) best = d; else if (m.t > .5 && d > best + 5) return { hit: best < 7 + m.V * dt * .5 && m.t > .8, t: m.t, miss: best, V: m.V, why: best < 14 ? '' : 'turn' };
    if (m.t > K.burn && m.V < V * 1.05) return { hit: false, t: m.t, miss: best, why: 'slow' };
  }
  return { hit: false, t: m.t, miss: best, why: 'slow' };
}

function fox(w, o, t) {                       // 発射
  const A = o.msl, K = A.K, side = A.n % 2 ? -1 : 1, L = A.L, rail = L.more && A.n <= L.n && L.more[(L.n - A.n >> 1) - 1] || L.at, y = o.u, z = cross(o.nose, o.u); A.n--; A.lock = 0; A.on = false; A.rest = .8; A.sent = (A.sent || 0) + 1;
  const from = heat(t, mul(norm(sub(t.pos, o.pos)), -1), 0), tail = between(t.nose, norm(sub(t.pos, o.pos)));
  const m = { id: ++w.serial, K, by: o, tgt: t, side, pos: add(o.pos, add(mul(o.nose, rail[0]), add(mul(y, rail[1]), mul(z, rail[2] * side)))), v: mul(o.nose, o.V + 6), t: 0, a: [0, 0, 0], jit: [0, 0, 0], tried: 0, best: 1e9, live: true, r0: len(sub(t.pos, o.pos)), tail0: tail, off0: between(o.nose, norm(sub(t.pos, o.pos))), hot0: from, at: w.t, track: [], why: '', by_: o.tag, slot: o.slot, prey: t, now: w.now };
  w.missiles.push(m); w.tape.missiles.push(m); w.events.push({ t: w.t, k: 'fox', by: o.tag, m }); w.fx.push({ k: 'fox', of: o, m }); return m;
}
function popFlare(w, o) {                     // 左右に1発ずつ。下と外へ飛ばす
  if (!(o.flares > 0) || o.flareT > 0 || !o.alive) return false; o.flareT = .22; const z = cross(o.nose, o.u), ripe = o === w.me ? w.missiles.find(m => m.tgt === o && (m.ripe || m.eta < FLARE.open + FLARE.slack)) : null, key = ripe ? 1 : 0, foil = w.all.some(e => e.team !== o.team && beams(e)) && RADAR.foil(w, o) ? 1 : 0; if (ripe) ripe.keyT = w.t;      // key: まき時にまいた物  foil: レーダーを惑わすチャフ。見た目だけが違う
  for (const s of [-1, 1]) if (o.flares > 0) { o.flares--; w.flares.push({ by: o, pos: mad(mad(o.pos, o.nose, -o.p.len * .32), z, s * 1.1), v: add(mul(o.f, o.V), add(mul(z, s * (26 + 10 * w.rnd())), mul(o.u, -(20 + 8 * w.rnd())))), t: 0, life: 4.2, ask: {}, key, foil }); w.tape.flares.push({ t: w.now, by: o.tag, foil, p: w.flares[w.flares.length - 1].pos, v: w.flares[w.flares.length - 1].v }); }
  w.events.push({ t: w.t, k: 'flare', by: o.tag, who: o, key }); w.fx.push({ k: 'flare', of: o }); if (w.net && o === w.me) w.net.on.popped(w); return true;
}

function lose(m, why) { if (m.tgt) { m.why = m.why || why; m.tgt = null; } }
function burst(w, m, t, d) {                  // 弾頭の炸裂。近いほど重い損傷
  m.live = false; m.end = w.t; m.miss = d; w.fx.push({ k: 'burst', pos: m.pos, on: t, d }); w.tape.bangs.push({ t: w.now, p: m.pos, on: t.slot, he: 6, blast: 1 }); const R = 2.7 * Math.cbrt(m.K.war), dmg = 150 * Math.exp(-(d / R) * (d / R)) * t.p.hard * (t.ward ? t.soft : 1) * (.85 + .3 * w.rnd()) * (t.guard ? t.guard(m.by, 1) : 1) * (m.tame || 1), me = m.by.tag;
  if (w.net) { if (!w.net.duo) DUEL.verdict(w, m, 1, dmg); else DUO.ended(w, m, 1); if (t.net) { m.dmg = dmg; w.events.push({ t: w.t, k: 'burst', by: me, m, d, dmg }); if (dmg >= 3) DUO.blast(w, t, dmg); return; } } w.events.push({ t: w.t, k: 'burst', by: me, m, d, dmg }); if (dmg < 3 || !t.alive || gone(t)) return; m.dmg = dmg; t.hp -= dmg; t.hitBy = { by: m.by, how: 'msl', t: w.t, m }; const F = t.fit, z = w.rnd() < .62 ? 'engine' : w.rnd() < .5 ? 'tail' : w.rnd() < .5 ? 'wingL' : 'wingR';
  F[z] = Math.max(0, F[z] - dmg / 60); F.engine = Math.max(0, F.engine - dmg / 260); t.took[z] = (t.took[z] || 0) + 1; if (w.rnd() < dmg / 90) t.fire = 1; t.blown = { by: me, m, t: w.t }; if (t.hp <= 0) { t.hp = 0; t.why = 'msl'; }
}

/* フレアの無い頃の避け方(K.balk のあるミサイルだけ。halls.js)。首振りの遅い目は、狙った相手が急に進路を変えると付いて来られない。物差しは、機銃の狙いを外す時と同じ(juke.js の sway。この1秒で、回り続けた時の道筋からどれだけそれたか)
   着くまでの残りが SHRUG[0] 秒から SHRUG[1] 秒の間に、それていなければならない。早過ぎれば追い直され、遅ければ間に合わない。同じ旋回を続けているだけでは外れない */
const SHRUG = [.2, 2.1];
const veered = t => { const M = t.move; return M && HUNT.WEAR[M.id] && M.t > .5 && M.t < 2.6 ? 1 : clamp((JUKE.sway(t) - .7) / .35, 0, 1); };      // どれだけそれたか(0〜1)。守りの機動(hunt.js の WEAR)は、効き始めていれば 1
function shrug(w, m, t, eta) { if (eta < SHRUG[0] || eta > SHRUG[1]) return; m.luck ??= w.rnd(); if (m.luck < m.K.balk * veered(t)) lose(m, 'rate'); }
/* 1ステップぶん:捕捉、発射、フレア、飛行中のミサイル */
const markOf = (w, o) => o === w.me ? w.foe : o.tgt || w.me;              // いま狙っている相手
function rocketry(w, dt) {
  for (const o of w.all) {
    if (o.net) continue; const c = o.cmd, t = markOf(w, o); o.flareT = Math.max(0, (o.flareT || 0) - dt); if (o.rack) { for (const A of o.rack) seek(w, o, t, dt, A); shelf(o); } else seek(w, o, t, dt); if (w.over) continue;
    if (c.flare) popFlare(w, o); if (c.msl && o.msl && o.msl.on && w.hot && o.alive && !o.stall && !(o.msl.rest > 0)) fox(w, o, t);
  }
  for (let i = w.flares.length - 1; i >= 0; i--) { const f = w.flares[i], V = len(f.v); f.t += dt; f.v = add(mul(f.v, 1 - Math.min(.5, .0115 * V * dt)), [0, -G0 * dt, 0]); f.pos = mad(f.pos, f.v, dt); if (f.t > f.life || f.pos[1] < groundAt(f.pos[0], f.pos[2])) w.flares.splice(i, 1); }
  for (let i = w.missiles.length - 1; i >= 0; i--) {
    const m = w.missiles[i], K = m.K, t = m.tgt, was = m.pos; let want = null;
    if (K.radar) want = RADAR.guide(w, m, dt);
    else if (t) {
      const isPlane = !!t.p, tv = isPlane ? mul(t.f, t.V) : t.v, P = sub(t.pos, m.pos), r = len(P), off = between(norm(m.v), mul(P, 1 / r));
      if (t === w.me) { const eta = r / Math.max(40, dot(sub(m.v, tv), mul(P, 1 / r))); m.eta = eta; if (eta <= FLARE.open) m.ripe = 1; else if (eta > FLARE.open + .8) m.ripe = 0; }
      if (m.t > .35) {
        const e = Math.min(1, dt / .35), j = K.jit * Math.sqrt(2 * e); m.jit = [0, 1, 2].map(i => m.jit[i] * (1 - e) + j * gauss(w.rnd));
        want = chase(m, K, add(P, m.jit), tv); m.cold = isPlane && r > K.range * Math.sqrt(heat(t, mul(P, -1 / r), K.front)) ? (m.cold || 0) + dt : 0; m.slip = m.rate > K.slew * DEG && r > 130 ? (m.slip || 0) + dt : 0;
        if (off > K.gim * DEG) lose(m, 'gimbal'); else if (m.slip > .15) lose(m, 'rate'); else if (m.cold > .25) lose(m, 'cold'); else if (!isPlane && t.t > t.life) lose(m, 'flare'); else if (isPlane && groundBetween(m.pos, t.pos)) lose(m, 'ground');
      }
      if (K.balk && isPlane && !t.net) shrug(w, m, t, r / Math.max(40, dot(sub(m.v, tv), mul(P, 1 / r))));
      if (isPlane) for (const f of w.flares) if (f.by === t && f.t < 1.4 && !f.ask[m.id] && m.tgt === t && apart(m.pos, t.pos, f.pos) < K.fov * .55 * DEG && apart(m.pos, t.pos, f.pos) > .0004) {       // 視野の中にフレアが見えたら、明るさ次第でそちらへ向く
        f.ask[m.id] = 1; const I = heat(t, norm(sub(m.pos, t.pos)), K.front); const p = K.fool * 6 / (6 + 1.6 * I) * Math.pow(.6, m.tried++); if (w.rnd() < (f.key ? 1 - Math.pow(1 - p, FLARE.key) : p)) { m.tgt = f; m.why = 'flare'; m.fooled = w.t; }
      }
    }
    boost(m, K, m.tgt || K.radar ? want : null, dt); if (m.track.length < 2 || m.t - m.track[m.track.length - 1][3] > .045) m.track.push([m.pos[0], m.pos[1], m.pos[2], m.t]);
    let done = false; for (const prey of w.prey[m.by.team]) {        // 信管は、相手の隊の誰かが近くを通れば作動する
      if (done || !(m.t > .75) || !prey.alive || prey.safe > w.t || m.dud || prey.net && !(w.net.duo && m.by === w.me) || m.from !== undefined && w.net.duo) continue; const own = prey === m.prey;
      const d1 = sub(m.pos, prey.pos), d0 = sub(sub(was, prey.pos), mul(mul(prey.f, prey.V), -dt)), s = sub(d1, d0), k = clamp(-dot(d0, s) / Math.max(1e-6, dot(s, s)), 0, 1), d = len(mad(d0, s, k)); if (own && d < m.best) { m.best = d; m.bestT = w.t; }
      if (d < K.fuse + 1 && k < 1) { burst(w, m, prey, Math.max(0, d - prey.p.b * .16)); w.missiles.splice(i, 1); done = true; continue; }
      if (m.tgt === prey && dot(sub(prey.pos, m.pos), sub(mul(prey.f, prey.V), m.v)) > 0 && m.t > 1) lose(m, m.t > K.burn && m.V < prey.V * 1.4 ? 'slow' : 'turn');
    }
    if (done) continue;
    if (m.t > K.life || (m.t > K.burn && m.V < 190) || (!m.tgt && m.t > K.burn + 5) || m.pos[1] < groundAt(m.pos[0], m.pos[2])) {
      m.live = false; m.end = w.t; m.why = m.why || (m.V < 260 ? 'slow' : 'past'); w.events.push({ t: w.t, k: 'miss', by: m.by.tag, m }); if (m.pos[1] < groundAt(m.pos[0], m.pos[2]) + 2) w.fx.push({ k: 'splash', pos: m.pos, big: .9 }); w.missiles.splice(i, 1);
    }
  }
}
/* o に向かってくるミサイル。いちばん早く着く物を返す。レーダーミサイルは、自分で探し始めるまで、狙われた側には分からない */
function inbound(w, o) {
  let best = null; for (const m of w.missiles) if (m.by !== o && m.tgt === o && (!m.K.radar || m.awake)) { const P = sub(o.pos, m.pos), r = len(P), vc = Math.max(40, -dot(sub(mul(o.f, o.V), m.v), mul(P, 1 / r))), eta = r / vc; if (!best || eta < best.eta) best = { m, r, eta, dir: mul(P, -1 / r) }; } return best;
}
