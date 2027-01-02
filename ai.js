'use strict';
/* ==================================================================
   相手の操縦士。向けたい方向・使うG・推力だけを決め、機体は fly() がプレイヤーと同じ条件で飛ばす
   新米    : いつも相手へ機首を向けて全力で引く。速度を見ていない。後ろに回られると見失う
   ベテラン: 機体の性格に合わせる。rate=旋回率を保って回り込む, energy=上から一撃して抜ける
   ================================================================== */
const SKILL = {
  rookie: { lag: .38, wob: .0100, lead: .88, range: 900, gate: 2.0, trim: .045, g: .88 },
  vet: { lag: .25, wob: .0052, lead: 1, range: 800, gate: 1.2, trim: .058, g: 0, fuzz: .30, think: .36, away: 1700, near: 0 }
};

/* 試合前に機体の優劣を見て戦い方を決める */
function briefPilot(w) {
  for (const o of w.all) {
    const a = o.know || (o.team ? w.know.foe : w.know.me), b = o.team ? w.know.me : w.know.foe, turn = a.ws / b.ws, power = Math.max(a.roc / b.roc, a.vmax / b.vmax * 1.05), style = o.p.style;
    o.tactic = style === 'energy' ? (turn > 1.05 || power < 1.03 ? 'rate' : 'energy') : (turn > .92 ? 'rate' : power > 1.12 ? 'energy' : 'rate');
  }
}

function wobble(o, D, sigma, dt, rnd) {       // 照準のふらつき(約0.6秒でゆっくり変わる)
  const a = o.ai, k = dt / .6, s = sigma * Math.sqrt(2 * k);
  a.nx += -a.nx * k + s * gauss(rnd); a.ny += -a.ny * k + s * gauss(rnd);
  return norm(add(D, add(mul(cross(o.nose, o.u), a.nx), mul(o.u, a.ny))));
}
/* 直近0.6秒の被弾が大きければ true。ひるむきっかけ */
function stung(o, dt) {
  const a = o.ai; a.pain = Math.max(0, (a.pain || 0) - dt * 10) + Math.max(0, (a.hp ?? 100) - o.hp); a.hp = o.hp;
  if (a.pain > 7) { a.pain = 0; return true; } return false;
}
/* 照準は追い続けるほど落ち着く。狙い始めは大きくぶれる */
/* ミサイルとフレア。撃つ・まく・避けるの判断は、どの戦術でも共通
   新米   : 捉えたらすぐ撃つ。遠すぎても横切る相手でも撃つ。撃たれたことに気付くのが遅い
   ベテラン: 当たる見込みを確かめてから撃つ。撃たれたらすぐフレアをまいて切り返す */
const spentShare = A => (A?.sent || 0) >= (A?.share ?? 99);      // 種類ごとに、この戦いで撃ってよい数(share)を撃ち切ったか。積む数は変えずに、撃つ数だけを抑える(team.js の ease, run.js)
function trigger(o, t, w, dt, vet) {
  const a = o.ai, A = o.msl; if (!A || !A.on || !w.hot || A.rest > 0 || spentShare(A) || w.missiles.some(m => m.by === o && m.tgt === t) || (w.team && !clearToFire(w, o, t))) { a.aimed = 0; return 0; }
  if (!a.aimed) a.patience = vet ? .25 : .5 + w.rnd() * 1.6; a.aimed = (a.aimed || 0) + dt; if (a.aimed < a.patience || A.r < 330) return 0;
  if (!vet) return A.r < 3600 ? 1 : 0;
  a.look = (a.look || 0) - dt; if (a.look > 0) return 0; a.look = .25; const sure = flyout(o, t, A.K, 1), easy = sure.hit ? sure : flyout(o, t, A.K, 0); return sure.hit || (easy.hit && a.aimed > 1.6 && A.r < 2200) ? 1 : 0;
}
/* レーダーミサイルを積んでいるか、それに追われている時の飛ばし方(radar.js の plan)。近い戦いに任せる時は null。新米は、届くようになるとすぐ撃ってしまい、撃った後もほとんどまっすぐ近付き、警報が鳴っても気付くのが遅い */
const FARSIGHT = { rookie: { wit: .3, dare: .97, pause: 13, turn: 14 }, vet: { wit: .8, dare: .8 } };
function aloof(o, t, w, dt, free = true) {      // free: いま撃ってよいか。機会を待っている機体は、避けるだけ
  if (!beams(o) && !w.missiles.some(m => m.tgt === o && m.awake)) return null; const P = RADAR.plan(w, o, t, o.ai, FARSIGHT[o.skill] || FARSIGHT.vet, w.rnd, dt, free && !spentShare(RADAR.of(o)) && (!w.team || clearToFire(w, o, t)));
  return P && Object.assign(command(o, { D: P.d, top: P.flare !== undefined || between(P.d, o.f) > .35 ? 99 : 4, thr: 1 }, false, aimAt(o, t, 0), SKILL[o.skill], t), { flare: P.flare, msl: P.msl });
}
/* 向かってくる熱追尾ミサイルを避ける操縦。まだ気付いていなければ null */
function dodge(o, w, dt, vet, c) {
  const a = o.ai, m = inbound(w, o); if (!m || m.m.K.radar) { a.saw = 0; return null; }
  if (a.saw !== m.m.id) { a.saw = m.m.id; a.react = vet ? .55 + w.rnd() * .5 : 1.1 + w.rnd() * 1.5 + (m.m.off0 > 0 && between(o.nose, m.dir) > 2.2 && w.rnd() < .35 ? 1.6 : 0); a.pop = 0; }
  a.react -= dt; if (a.react > 0) return null; a.pop -= dt;
  if (m.m.K.balk) {                           // フレアの無い頃。着く間際に、今の傾きと逆へ切り返して振り切る(missile.js の shrug)。いつもうまくいくとは限らない
    if (a.veer?.id !== m.m.id) a.veer = { id: m.m.id, at: w.rnd() < (vet ? .65 : .35) ? 1.35 + .5 * w.rnd() : 0, side: 0 };
    if (m.eta < a.veer.at) { const r = cross(horiz(o.f), UP); a.veer.side ||= -Math.sign(dot(o.u, r)) || 1; return { L: mul(norm(add(mul(r, a.veer.side), mul(UP, .3))), o.nAv), thr: 1 }; }
  }
  if (o.flares > 0 && a.pop <= 0 && m.eta > .35) { c.flare = 1; a.pop = vet ? .42 : 1.0; }
  const side = flat(m.dir, o.f), low = o.pos[1] - o.ground < 900; return { L: mul(norm(add(side, [0, low ? .7 : .1, 0])), o.nAv), thr: vet && m.r > 450 && o.V > o.best.vs * .7 ? .2 : 1 };
}
const settle = o => 1 + 2.5 * Math.exp(-(o.ai.lock || 0) / 1.1);
const tilt = (D, up) => norm([D[0], D[1] + up, D[2]]);

function foePilot(o, t, w, dt) {
  const k = SKILL[o.skill], s = aimAt(o, t, k.lag), a = o.ai; a.t += dt; a.hit = stung(o, dt); a.lock = s.off < .35 && s.r < 1100 ? (a.lock || 0) + dt : Math.max(0, (a.lock || 0) - dt * 2); const far = aloof(o, t, w, dt); if (far) return far;
  if (a.mode === 'merge' && o.skill !== 'vet') { if (w.hot) a.mode = 'fight'; else { a.pass = a.pass || (w.rnd() < .5 ? -1 : 1); return command(o, { D: norm(add(s.dir, mul(cross(s.dir, UP), a.pass * 150 / Math.max(500, s.r)))), top: 4 }, false, s, k, t); } }
  const vet = o.skill === 'vet', arms = { msl: trigger(o, t, w, dt, vet) }, away = o.msl || w.missiles.length ? dodge(o, w, dt, vet, arms) : null;
  if (vet && !away && o.flares > 8 && t.msl && t.msl.n > 0 && s.tail < .40 && s.r < 2300) { a.sow = (a.sow ?? 1) - dt; if (a.sow <= 0) { arms.flare = 1; a.sow = 1.7 + w.rnd() * 1.3; } }        // 後ろに付かれたら撃たれる前からまいておく
  if (away) return Object.assign(command(o, away, false, s, k, t), arms);
  const miss = w.team ? missAny(w, o) : missOf(o, t); if (miss) return command(o, { D: norm(add(o.nose, mul(miss, .7))), top: 99 }, false, s, k, t);
  const q = (t.ward || o.slash ? raider : vet ? (o.tactic === 'energy' ? striker : turner) : rookie)(o, t, w, dt, s, k);
  // 撃つ条件:相手の見かけの大きさに対して照準が合っている。短く区切って撃つ
  const size = t.p.len * .30 / s.r, aim0 = q.aim && s.r < (q.range || k.range) && s.err < size * k.gate + (q.sway || k.wob * .5) * .9 && !(a.rest > 0), aim = w.rush ? JUKE.wind(w, o, t, s, aim0, dt) : aim0; if (w.rush && t === w.me && JUKE.busy(w)) arms.msl = 0;
  a.burst = aim ? (a.burst || 0) + dt : Math.max(0, (a.burst || 0) - dt * .6); if (a.burst > (vet ? 1.1 : 1.8)) { a.rest = vet ? .35 : .7; a.burst = 0; } a.rest = Math.max(0, (a.rest || 0) - dt);
  return Object.assign(command(o, q, aim, s, k, t), arms);
}

/* 2秒以内に衝突しそうなら、離れる向きを返す */
function missOf(o, t) {
  const P = sub(t.pos, o.pos), Q = sub(mul(t.f, t.V), mul(o.f, o.V)), T = -dot(P, Q) / Math.max(1, dot(Q, Q)); if (T < 0 || T > 2) return null;
  const m = mad(P, Q, T), l = len(m), room = (o.p.b + t.p.b) * 1.1 + 14; if (l > room) return null; return l > 3 ? mul(m, -1 / l) : o.u;
}

/* 決めた方向を操縦に変える。低空では下を向かず、地面が近ければ引き起こす */
function command(o, q, fire, s, k, t) {
  let D = q.D || o.f; const room = o.pos[1] - o.ground, floor = 500 + Math.max(0, -o.f[1]) * o.V * 2.2;
  if (room < floor * 2) { const m = lerp(.22, -.5, clamp((room - floor * .6) / (floor * 1.4), 0, 1)); if (D[1] < m) D = norm([D[0], m, D[2]]); }
  if (o.pos[1] > 9500 && D[1] > 0) D = horiz(D); if (o.lid && o.pos[1] > o.lid) { const y = lerp(.05, -.30, clamp((o.pos[1] - o.lid) / 320, 0, 1)); if (D[1] > y) D = norm([D[0], y, D[2]]); }      // 連続出撃では、雲の中へ逃げ込まない高さで戦う
  let top = q.top ?? 99; if (o.deck) {        // 任務で決めた高さより下へは逃げない。急降下中は早めに、強く引き起こす
    const need = 500 + Math.max(0, -o.f[1]) * o.V * 5, left = o.pos[1] - o.deck; if (left < need) { const m = lerp(.14, -.30, clamp(left / need, 0, 1)); if (D[1] < m) { D = norm([D[0], m, D[2]]); if (o.f[1] < -.25) top = Math.max(top, o.nAv * .92); } }
  }
  const c = { L: q.L || toward(o, D, top, q.track ? losRate(o, t, s) : null), fire, brake: q.brake, thr: q.thr ?? holdSpeed(o, o.V, o.n) };
  if (q.D && between(D, o.nose) < .14) c.fine = trim(o, D, 2.4, k.trim);
  const up = saveFrom(o, .60); if (up && !o.stall) { c.L = up; c.fine = null; c.brake = 0; }
  return c;
}

/* 使ってよいG:角速度の高い速度帯より速ければ全力、遅ければ速度の減らないGまで */
const thrifty = o => lerp(o.nSus * 1.02, o.nAv, smooth((o.V - o.best.vs * .95) / (o.best.vs * .22)));

/* ------------------------------------------------------------------ 新米 */
function rookie(o, t, w, dt, s, k) {
  const a = o.ai, room = o.pos[1] - o.ground, r = cross(horiz(o.f), UP), soft = o.p.tol * (Math.sin(a.t * .72 + 1) > .84 ? .45 : o.p.green || k.g);    // 高いGに長く耐えられず、時々力を抜く
  const chased = s.off > 1.75 && s.r < 1500 && s.tail < .8;
  // 真後ろ付近の相手は見失う。数秒そのまま飛んでから探し直す
  a.blind = s.off > 2.3 && s.tail < .9 && s.r > 200 && s.r < 1300 ? (a.blind || 0) + dt : Math.max(0, (a.blind || 0) - dt * 2);
  if (a.blind > 2.2 && !(a.lost > 0) && w.rnd() < dt * .9) { a.lost = 1.4 + w.rnd() * 1.4; a.blind = -4; a.brk = w.rnd() < .7 ? Math.sign(dot(o.u, r)) || 1 : -1; }
  if (a.hit) { a.flee = 3.6; a.away = horiz(add(horiz(sub(o.pos, t.pos)), mul(r, w.rnd() - .5))); }
  if (a.flee > 0) {                           // 撃たれると慌てて緩降下で逃げる
    a.flee -= dt; const j = Math.sin(a.t * 1.3) * .45; return { D: norm(add(add(a.away, mul(cross(a.away, UP), j)), [0, room > 900 ? -.28 : 0, 0])), top: o.p.tol };
  }
  if (a.lost > 0) { a.lost -= dt; return { D: norm(add(horiz(o.f), mul(r, a.brk))), top: 3.2 }; }
  if (chased) {                               // 後ろに付かれたら同じ方向へ引きっぱなし
    if (!a.side) a.side = Math.sign(dot(s.dir, r)) || 1;
    return { D: norm(add(mul(horiz(o.f), .15), add(mul(r, a.side), [0, room > 1500 ? -.06 : .05, 0]))), top: soft };
  }
  a.side = 0; const g = s.r < 1400 ? norm(add(mul(s.dir, 1 - k.lead), mul(s.a, k.lead))) : s.dir;
  if (o.V < o.Vs * 1.12) a.sag = 1.6; if (a.sag > 0) { a.sag -= dt; return { D: tilt(horiz(o.f), room > 900 ? -.3 : 0), top: 1.2 }; }
  const slew = len(losRate(o, t, s)) * 4;      // 横切る相手を狙うのは苦手
  return { D: wobble(o, g, k.wob * (1 + s.r / 900) * (1 + Math.max(0, s.vc) / 130) * (1 + slew), dt, w.rnd), top: s.r < 900 && s.off < .5 ? 99 : soft, aim: s.off < .5, track: s.off < .25 && s.r < 900 };
}

/* 後ろに付かれた時の回避。旋回戦型・一撃離脱型で共通 */
function evade(o, t, w, dt, s) {
  const a = o.ai, side = flat(s.dir, o.f), out = cross(o.f, side), near = s.r < 700 && s.tail < .30;
  if (near) {                                 // 狙われている:引く面をずらしながら回り込ませる
    a.jink = (a.jink || 0) - dt; if (a.jink <= 0) { a.jink = 1.1 + w.rnd() * 1.1; a.jx = (w.rnd() < .5 ? -1 : 1) * (.5 + w.rnd() * .7); if (o.pos[1] - o.ground < 700 && dot(out, UP) * a.jx < 0) a.jx = -a.jx; }
    const slip = s.vc > 45 && s.r < 330 ? -1 : 1;                 // 行き過ぎそうなら切り返す
    return { D: norm(add(mul(o.f, .1), add(mul(side, slip), mul(out, a.jx)))), brake: s.vc > 50 && s.r < 350 ? 1 : 0 };
  }
  return { D: norm(add(mul(o.f, .1), add(side, [0, o.pos[1] - o.ground > 1200 && o.V < o.best.vs ? -.25 : 0, 0]))) };
}

/* 狙って撃つ。近づきすぎる時は減速か上へ逃がす */
function shootAt(o, t, w, dt, s, k) {
  const fast = s.vc > 28 + Math.max(0, s.r - 260) * .16, cross_ = s.tail < 2.1, rate = len(losRate(o, t, s));
  if (s.r < 190 && s.vc > 25) return { D: tilt(norm(add(s.dir, mul(cross(s.dir, UP), .5 * (o.ai.side2 || (o.ai.side2 = w.rnd() < .5 ? -1 : 1))))), .45) };
  if (fast && cross_ && s.r < 650 && s.err > .20) return { D: tilt(s.dir, .55), brake: 1 };
  const sway = k.wob * (1 + rate * 5) * (1 + s.r / 1100) * (1 + Math.max(0, s.vc) / 450) * settle(o);
  return { D: wobble(o, s.a, sway, dt, w.rnd), sway, range: s.vc > 250 ? 950 : 0, aim: true, track: s.off < .35, brake: fast && s.r < 800 ? 1 : 0 };
}

/* ------------------------------------------------------------------
   先読み:揚力の向き12通り×G2段階を数秒先まで飛ばしてみて、いちばん有利になる操縦を選ぶ
   相手はいまの旋回を続けると見なす。W は重み(有利な角度 / 撃たれない / エネルギー / 距離)
   ------------------------------------------------------------------ */
function ponder(o, t, w, W, lag, fuzz) {
  const p = o.p, h = o.pos[1], rho = density(h), snd = soundV(h), mg = p.m * G0, dt = .5, N = 8, R = o.best, tr = t.trace, old = tr[Math.max(0, tr.length - 1 - Math.round(lag / STEP))] || t;
  const E = []; { let f = t.f, u = flat(old.u, f), P = t.pos; for (let i = 0; i < N; i++) { const yp = mad(UP, f, -f[1]), f2 = norm(mad(f, sub(mul(u, old.n), yp), G0 / t.V * dt)); u = flat(u, f2); P = mad(P, norm(add(f, f2)), t.V * dt); f = f2; E.push([P, f]); } }
  const e1 = Math.abs(o.f[1]) > .97 ? o.u : flat(UP, o.f), e2 = cross(o.f, e1), rate = Math.max(.5, curve(p.roll, o.V * Math.sqrt(rho / 1.225) * 3.6) * DEG * .8), T0 = o.fit.engine; let best = null;
  for (let k = 0; k < 25; k++) {
    const a = k * PI / 6, hard = k < 12, one = k === 24, d0 = one ? e1 : add(mul(e1, Math.cos(a)), mul(e2, Math.sin(a)));
    const late = one ? 0 : between(o.u, d0) / rate + .2; let f = o.f, u = d0, P = o.pos, V = o.V, sc = 0;
    for (let i = 0; i < N; i++) {
      const M = V / snd, q = .5 * rho * V * V * p.S, C = clMax(p, M), top = Math.min(q * C / mg, p.tol + (o.strain < .4 ? .5 : -.4)), T = thrustOf(p, h, V, M) * T0 * holdSpeed(o, V, hard ? top : 3), yp = mad(UP, f, -f[1]);
      const sus = one ? 1 : Math.sqrt(Math.max(0, (T / q - dragZero(p, M)) / induced(p, M))) * q / mg, n = one ? 1 : hard ? top : Math.min(top, Math.max(1, sus)), work = clamp(((i + 1) * dt - late) / dt, 0, 1);
      const L = work < 1 ? mad(mul(yp, 1 - work), u, n * work) : mul(u, n), f2 = norm(mad(f, sub(L, yp), G0 / V * dt)), cl = len(L) * mg / q;
      V = Math.max(40, V + G0 * dt * ((T - q * dragCoef(p, M, Math.min(cl, C), C)) / mg - (f[1] + f2[1]) / 2)); P = mad(P, norm(add(f, f2)), V * dt); u = flat(u, f2); f = f2;
      if (i < 1) continue;
      const [Q, g] = E[i], D = sub(Q, P), r = len(D) || 1, off = Math.acos(clamp(dot(f, D) / r, -1, 1)), tail = Math.acos(clamp(-dot(g, D) / r, -1, 1)), dv = (V - o.V) + (P[1] - h) * G0 / V;
      let v = (1 - off / PI) * W.nose + tail / PI * W.safe + clamp(dv / 60, -1.2, 1) * W.energy;
      if (r < 950 && r > 170 && off < .30) v += .9 * (1 - off / .30) * W.nose;
      if (r < 1200 && tail < .32) v -= 1.0 * (1 - tail / .32) * W.safe;
      if (r > 1400) v -= Math.min(1.6, (r - 1400) / 1500) * W.near; if (r < 160) v -= .8;
      if (V < R.vs * .72) v -= 1.2 * (1 - V / (R.vs * .72)) + .1;
      const room = P[1] - o.ground; if (room < 500) v -= room < 160 ? 4 : (500 - room) / 340 * 1.2;
      sc += v * (i < 3 ? .7 : 1);
    }
    sc += gauss(w.rnd) * fuzz + (k === o.ai.pick ? .22 : 0); if (!best || sc > best.sc) best = { sc, k, hard, d: d0, one };
  }
  o.ai.pick = best.k; return best;
}
/* 先読みの結果を操縦に渡す。次の判断まで同じ操縦を続ける */
function think(o, t, w, dt, W, k) {
  const a = o.ai; a.wait = (a.wait || 0) - dt; if (a.wait <= 0 || !a.plan) { a.plan = ponder(o, t, w, W, k.lag, k.fuzz * (o.p.fuzz || 1) * (t.p.keen || 1)); a.wait = k.think; a.dir = a.plan.d; }
  a.dir = flat(a.dir, o.f); const b = a.plan, n = b.one ? 1 : b.hard ? Math.min(o.nAv, o.p.tol + (o.strain < .5 ? .6 : -.3)) : Math.min(o.nAv, Math.max(1, o.nSus)); return { L: b.one ? mad(UP, o.f, -o.f[1]) : mul(a.dir, n) };
}
const RATE = { nose: 1.05, safe: 1.0, energy: .22, near: .22 }, SLASH = { nose: 1.1, safe: 1.0, energy: .45, near: .16 }, SAVE = { nose: .35, safe: 1.6, energy: .35, near: -.12 };

/* 初めのすれ違いが済んだか。遠くから始まる時(w.bvr)は始めから撃てるので、間合いで見る */
const crossed = (w, s) => w.bvr ? s.r < 1600 || s.tail > 2 && s.r < 3000 : w.hot;
/* ------------------------------------------------------------------ ベテラン:旋回戦 */
function turner(o, t, w, dt, s, k) {
  const a = o.ai;
  if (a.mode === 'merge') { a.pass = a.pass || (w.rnd() < .5 ? -1 : 1); if (crossed(w, s) || (s.r < 700 && s.vc > 200)) a.mode = 'fight'; else return { D: tilt(norm(add(s.dir, mul(cross(s.dir, UP), a.pass * 170 / Math.max(500, s.r)))), .02), top: s.off > .35 ? 99 : 4 }; }
  if (s.off < .55 && s.r < 1050 && (s.tail > .35 || s.r > 500)) return shootAt(o, t, w, dt, s, k);
  if (s.tail < .30 && s.off > 1.5 && s.r < 650) return evade(o, t, w, dt, s);
  return think(o, t, w, dt, RATE, k);
}

/* ------------------------------------------------------------------ ベテラン:一撃離脱
   run : すれ違ったら旋回に付き合わず、加速しながら離れる
   up  : 高い所で向き直る
   dive: 上から突っ込んで撃ち、そのまま抜ける。相手の後ろに付けた時だけ残って追う */
function striker(o, t, w, dt, s, k) {
  const a = o.ai, R = o.best, gap = o.pos[1] - t.pos[1], room = o.pos[1] - o.ground, f = horiz(o.f), jet = o.p.engine !== 'prop';
  const go = m => { a.mode = m; a.t = 0; a.shot = 0; a.over = 0; a.plan = null; a.hunt = 0; a.side = w.rnd() < .5 ? -1 : 1; };
  const lead = gap + (o.V * o.V - t.V * t.V) / (2 * G0), chased = s.tail < .45 && s.off > 1.3 && s.r < 1400;      // lead: エネルギー高度の差(m)
  a.side = a.side || 1;
  if (a.mode === 'merge') { if (crossed(w, s)) go('run'); else return { D: tilt(norm(add(s.dir, mul(cross(s.dir, UP), a.side * 170 / Math.max(500, s.r)))), .03), top: s.off > .35 ? 99 : 4 }; }
  if (a.mode === 'fight') go(w.start === (o.team ? 'ahead' : 'behind') ? 'dive' : 'run');       // 相手の後ろから始まる時は、まず一撃をかける
  if (chased && s.r < 750 && (s.vc > 20 || o.V < t.V + 15)) return evade(o, t, w, dt, s);
  if (a.mode === 'turn') { if (a.t > 7 || s.tail > 2.2) go(s.off < .8 ? 'dive' : 'run'); else return s.off < .5 && s.r < 1000 ? shootAt(o, t, w, dt, s, k) : think(o, t, w, dt, RATE, k); }
  if (a.mode === 'run') {
    const far = jet ? k.away : 1200, ready = s.r > far && lead > (jet ? 350 : 120) && o.V > R.vs * (jet ? 1.10 : 1.15); if (a.hit) a.side = -a.side;
    a.hunt = s.tail < .5 && s.off > 1.5 && s.r < 1500 ? a.hunt + dt : 0; if (a.hunt > 4) { go('turn'); return think(o, t, w, dt, RATE, k); }   // 振り切れない時は切り返して前へ押し出す
    if (ready || a.t > (jet ? 14 : 13)) go('up'); else {
      const D = norm(add(mul(f, 2.2), horiz(sub(o.pos, t.pos)))), climb = chased ? -.05 : o.V > R.vs * 1.25 ? .20 : room > 1100 ? -.12 : .02, weave = chased && s.r < 850;
      return { D: norm(add([D[0], climb, D[2]], weave ? mul(cross(f, UP), Math.sin(a.t * 1.5) * .45 * a.side) : [0, 0, 0])), top: weave ? o.nSus + 2 : Math.max(1.6, o.nSus), thr: 1 };
    }
  }
  if (a.mode === 'up') {                      // 縦に引き上げて速度を高度に変え、頂点を越えて相手の方へ向き直る
    if (s.off < .45 && a.over) go('dive'); else if (a.t > 20 || (chased && s.r < 900 && a.over)) go('run');
    else {
      if (o.f[1] > .72 || gap > (jet ? 1700 : 900) || o.V < R.vs * .82 || a.t > 7) a.over = 1;
      if (!a.over) return { D: norm(add(mul(f, .25), add([0, 1, 0], mul(flat(s.dir, o.f), .25)))), top: Math.min(o.nAv, o.p.tol - .4), thr: 1 };
      return { D: s.r < 1600 ? s.a : s.dir, top: Math.min(o.nAv, s.r < 1700 ? o.p.tol : o.nSus + 2.2), thr: 1 };
    }
  }
  if (s.off < .5 && s.r < 1000) a.shot += dt;
  const stay = s.tail > 1.9 && s.off < .8 && o.V > t.V * .92;
  if ((a.hit && !stay) || (s.r < 1300 && s.off > .95 && !stay) || a.shot > (stay ? 6 : 3) || a.t > 26 || (s.r < 240 && s.vc > 60)) { if (o.msl?.K.balk && (a.miss = (a.miss || 0) + 1) > 0) o.tactic = 'rate'; go('run'); return striker(o, t, w, dt, s, k); }
  if (s.r < 1500 && s.off < .8) return shootAt(o, t, w, dt, s, k);
  if (s.tail < .5) { const back = add(mad(t.pos, horiz(t.f), -Math.min(700, s.r * .3)), add([0, 140, 0], mul(cross(horiz(s.dir), UP), a.side * 160))); return { D: norm(sub(back, o.pos)), top: Math.min(o.nAv, o.nSus + 1.5) }; }
  return think(o, t, w, dt, SLASH, k);
}

/* ------------------------------------------------------------------ 一撃離脱だけで攻める(任務)。大きな機体を襲う時と、速さで勝る相手が旋回に付き合わない時
   1: 少し高い所から近づいて撃つ  2: 脇へ抜けて離れ、向き直れる間を取る。相手が鋭く曲がって前にいなくなれば、追わずに抜ける */
function raider(o, t, w, dt, s, k) {
  const a = o.ai, jet = o.p.engine !== 'prop', near = (jet ? 270 : 130) + t.p.b * .8, far = o.slash || (jet ? 2600 : 1250); if (!a.leg) { a.leg = 1; a.legT = 0; } a.legT += dt;
  const swift = t.ward && t.V > 150, turn = v => { a.leg = v; a.legT = 0; a.side = w.rnd() < .5 ? -1 : 1; if (swift) a.side = Math.sign(dot(sub(o.pos, t.pos), cross(horiz(t.f), UP))) || a.side; };
  if (a.leg === 1 && (s.r < near || (s.r < 900 && s.off > (t.ward ? 1.2 : .75) && a.legT > 2) || (a.hit && s.r < 1500 && w.rnd() < .5) || a.legT > 30)) turn(2);
  if (a.leg === 2 && (s.r > far || a.legT > (jet ? 13 : 11))) turn(1);
  // 速い大型機は、前へ抜けると向き直る間に何 km も離れる。横へ出て並んだまま、斜め後ろからまた入る
  if (a.leg === 2 && swift) {
    const f = horiz(t.f), r = cross(f, UP), d = sub(o.pos, t.pos), y = dot(d, r) * a.side; if (y > 1150 || a.legT > 9) turn(1); else {
      const c = clamp((t.V - clamp((dot(d, f) + 700) / 9, -70, 110)) / Math.max(120, o.V), -.2, .94); return { D: norm(add(add(mul(f, c), mul(r, a.side * Math.sqrt(1 - c * c))), [0, d[1] > 350 ? -.06 : .10, 0])), top: Math.min(o.nAv, o.nSus + 1.5), thr: o.V > t.V * 1.4 ? .5 : 1 };
    }
  }
  if (a.leg === 2) { const f = horiz(o.f), out = horiz(sub(o.pos, t.pos)); return { D: norm(add(add(mul(f, 1.6), out), add(mul(cross(f, UP), a.side * .35), [0, o.pos[1] - t.pos[1] > 500 ? -.05 : .16, 0]))), top: Math.max(2, o.nSus), thr: 1 }; }
  if (!t.ward && s.r > 1400) return { D: norm(add(sub(mad(t.pos, t.f, t.V * Math.min(6, s.r / Math.max(120, o.V)) * .5), o.pos), [0, 60, 0])), top: Math.max(3.2, o.nSus + .8), thr: 1 };
  if (s.r < 1400 && s.off < .6) { const sway = k.wob * (1 + len(losRate(o, t, s)) * 4) * (1 + s.r / 1100) * settle(o); return { D: wobble(o, s.a, sway, dt, w.rnd), top: o.slash ? 4.2 : 99, sway, range: jet ? 1000 : 800, aim: true, track: s.off < .35, brake: s.vc > (jet ? 150 : 90) && s.r < 1100 ? 1 : 0 }; }
  const T = Math.min(8, s.r / Math.max(80, o.V)); return { D: norm(sub(add(mad(t.pos, t.f, t.V * T * .6), [0, Math.min(260, s.r * .12), 0]), o.pos)), top: Math.min(o.nAv, o.nSus + 2.5), thr: 1 };
}
