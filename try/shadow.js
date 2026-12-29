'use strict';
/* ==================================================================
   식별 임무의 화면. 並ぶ場所の印、進みぐあい、ひと言の案内、2機がいっしょに見えるカメラ。決まりごとは station.js
   ================================================================== */
const shadowOn = () => fight?.duty?.kind === 'shadow', BESIDE = { k: 0, s: 0 };
/* 横に並んだら、外側の斜め後ろへ回って、自分と相手をいっしょに写す。操縦している間は、ふだんの視点に近づける。反対側へ渡る間は、なめらかに入れ替わる */
function besideCam(p, f, u, dt, snap) {
  const w = fight, W = w.wards[0], me = w.me, v = vis(me), q = vis(W); if (!v.pos || !q.pos) return null; const F = horiz(q.n), r = cross(F, UP), P = sub(v.pos, q.pos), z = dot(P, r), near = W.alive && me.alive && !w.over && len(P) < 300 && between(me.f, W.f) < .6 && view.look < .05;
  const kk = keys(), aim_ = !near ? 0 : Math.hypot(kk.x || 0, kk.y || 0) > .08 ? .30 : 1; BESIDE.k = snap ? aim_ : BESIDE.k + clamp(aim_ - BESIDE.k, -dt / 1.1, dt / 2); const s = Math.sign(z) || 1; BESIDE.s = BESIDE.k < .02 || snap ? s : BESIDE.s + (s - BESIDE.s) * (1 - Math.exp(-dt * 1.7)); if (BESIDE.k <= 0) return null;
  const e = smooth(BESIDE.k), tall = H > W_(), C = add(v.pos, add(mul(r, BESIDE.s * (tall ? 46 : 33)), add(mul(F, tall ? -42 : -32), [0, tall ? 15 : 9, 0]))), A = add(mul(v.pos, .52), mul(add(q.pos, mul(F, 3)), .48)), D = norm(sub(A, C));
  return { p: add(mul(p, 1 - e), mul(C, e)), f: swing(f, D, e), u: norm(add(mul(u, 1 - e), mul(UP, e))) };
}
const W_ = () => W;                           // 幅。相手の機体も W と書くので、こちらから読む
/* 操縦席では、並んでいる間だけ顔を相手へ向ける */
const glanceSide = () => shadowOn() && cam.pit && !!fight.duty.at?.on;
function shadowSay() {
  const w = fight, d = w.duty, o = w.me, S = stationOf(w), other = d.seen.L >= d.need || d.seen.R >= d.need, side = S.want === 'L' ? $t('shadow_1') : $t('shadow_2'), N = w.wards[0].p.name; if (!w.wards[0].alive) return null;
  if (d.away) return [$t('shadow_3', N), TEAL]; if (S.on) return [S.gap < 11 ? $t('shadow_4') : $t('shadow_5'), S.gap < 11 ? GOLD : TEAL];
  if (S.far < 260 && Math.abs(S.y) < 14 && S.gap < 4 && Math.abs(S.x) < 45) return [$t('shadow_6'), '#ff6a78'];
  if (S.far > 900) return [$t('shadow_7', N), INK]; if (S.here !== S.want) return [$t('shadow_8', side), GOLD];
  if (S.x < STAND.back - STAND.x) return [$t('shadow_9'), INK]; if (S.x > STAND.back + STAND.x) return [$t('shadow_10'), INK]; if (S.y > STAND.y) return [$t('shadow_11'), GOLD]; if (S.y < -STAND.y) return [$t('shadow_12'), GOLD]; if (S.gap >= STAND.max) return [$t('shadow_13', side), GOLD]; if (S.gap <= STAND.min) return [$t('shadow_14'), '#ff6a78'];
  return [$t('shadow_15', side), other ? GOLD : INK];
}
/* 並ぶ場所の印。入っている間は輪が満ちていく */
function drawSlot(me) {
  const w = fight, d = w.duty, W1 = w.wards[0]; if (!W1.alive || d.away || !prefs.hud) return; const S = stationOf(w), p = spot(S.on ? vis(me).pos : S.slot); if (!p.on || p.x < 14 || p.x > W - 14 || p.y < 60 || p.y > H - (touch && H > W ? 200 : 30)) return;
  const R = clamp(me.p.b * focal() / p.z * .78, 14, 96), k = d.seen[S.want] / d.need, shade = 'rgba(4,16,52,.5)'; if (S.on) { if (inside()) return; arcAt(p.x, p.y, R, 0, 2 * PI, 6, shade); arcAt(p.x, p.y, R, 0, 2 * PI, 2, 'rgba(255,255,255,.55)'); arcAt(p.x, p.y, R, -PI / 2, -PI / 2 + 2 * PI * k, 5, TEAL); return; }
  corners(p.x, p.y, R, R * .38, 5, shade); corners(p.x, p.y, R, R * .38, 2.6, GOLD); const r = len(sub(S.slot, me.pos)); if (r > 90) text(U.dist(r), p.x, p.y + R + 14, 14, { c: GOLD });
}
function shadowEvent(e) {
  const N = fight.wards[0].p.name; if (e.what === 'side') { say($t('shadow_16', e.side === 'L' ? $t('shadow_1') : $t('shadow_2')), TEAL, 3); shot(1500, .08, .5); tellFeed($t('shadow_17', N, e.side === 'L' ? $t('shadow_1') : $t('shadow_2')), SKY, 6); }
  else { say($t('shadow_18'), TEAL, 2.5); shot(1700, .12, .6); tellFeed($t('shadow_19', N), PALE, 7); }
}
/* 結果の数字 */
function shadowTally(row) { const w = fight, d = w.duty, pc = k => `${Math.round(d.seen[k] / d.need * 100)}%`; return row($t('shadow_20'), `${w.t / 60 | 0}:${String(Math.round(w.t) % 60).padStart(2, '0')}`) + row($t('shadow_1'), pc('L')) + row($t('shadow_2'), pc('R')) + (d.near < 500 ? row($t('shadow_21'), `${Math.max(1, Math.round(d.near))}m`) : ''); }
