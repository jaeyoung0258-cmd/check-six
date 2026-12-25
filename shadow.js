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
  const w = fight, d = w.duty, o = w.me, S = stationOf(w), other = d.seen.L >= d.need || d.seen.R >= d.need, side = S.want === 'L' ? '왼쪽' : '오른쪽', N = w.wards[0].p.name; if (!w.wards[0].alive) return null;
  if (d.away) return [`${N}이 기수를 돌려 돌아갑니다`, TEAL]; if (S.on) return [S.gap < 11 ? '아주 가깝습니다. 부딪히지 않게 조심하세요' : `좋습니다. 이대로 나란히 나세요`, S.gap < 11 ? GOLD : TEAL];
  if (S.far < 260 && Math.abs(S.y) < 14 && S.gap < 4 && Math.abs(S.x) < 45) return ['부딪힙니다! 아래로 내려가세요', '#ff6a78'];
  if (S.far > 900) return [`${N} 뒤쪽으로 다가가세요. 속도는 저절로 맞춰집니다`, INK]; if (S.here !== S.want) return [`아래로 지나 ${side}으로 넘어가세요`, GOLD];
  if (S.x < STAND.back - STAND.x) return ['조금 더 앞으로 나갑니다. 방향만 지키세요', INK]; if (S.x > STAND.back + STAND.x) return ['앞질렀습니다. 속도를 줄이는 중입니다', INK]; if (S.y > STAND.y) return ['조금 낮추세요', GOLD]; if (S.y < -STAND.y) return ['조금 높이세요', GOLD]; if (S.gap >= STAND.max) return [`${side} 옆으로 더 붙으세요`, GOLD]; if (S.gap <= STAND.min) return ['너무 가깝습니다. 옆으로 벌리세요', '#ff6a78'];
  return [`${side} 옆에 나란히 붙으세요`, other ? GOLD : INK];
}
/* 並ぶ場所の印。入っている間は輪が満ちていく */
function drawSlot(me) {
  const w = fight, d = w.duty, W1 = w.wards[0]; if (!W1.alive || d.away || !prefs.hud) return; const S = stationOf(w), p = spot(S.on ? vis(me).pos : S.slot); if (!p.on || p.x < 14 || p.x > W - 14 || p.y < 60 || p.y > H - (touch && H > W ? 200 : 30)) return;
  const R = clamp(me.p.b * focal() / p.z * .78, 14, 96), k = d.seen[S.want] / d.need, shade = 'rgba(4,16,52,.5)'; if (S.on) { if (inside()) return; arcAt(p.x, p.y, R, 0, 2 * PI, 6, shade); arcAt(p.x, p.y, R, 0, 2 * PI, 2, 'rgba(255,255,255,.55)'); arcAt(p.x, p.y, R, -PI / 2, -PI / 2 + 2 * PI * k, 5, TEAL); return; }
  corners(p.x, p.y, R, R * .38, 5, shade); corners(p.x, p.y, R, R * .38, 2.6, GOLD); const r = len(sub(S.slot, me.pos)); if (r > 90) text(U.dist(r), p.x, p.y + R + 14, 14, { c: GOLD });
}
function shadowEvent(e) {
  const N = fight.wards[0].p.name; if (e.what === 'side') { say(`${e.side === 'L' ? '왼쪽' : '오른쪽'} 확인 완료. 반대쪽으로 넘어가세요`, TEAL, 3); shot(1500, .08, .5); tellFeed(`나: ${N}, ${e.side === 'L' ? '왼쪽' : '오른쪽'} 확인`, SKY, 6); }
  else { say('양쪽 확인 완료', TEAL, 2.5); shot(1700, .12, .6); tellFeed(`관제: 확인했다. ${N}이 돌아가는지 지켜봐라`, PALE, 7); }
}
/* 結果の数字 */
function shadowTally(row) { const w = fight, d = w.duty, pc = k => `${Math.round(d.seen[k] / d.need * 100)}%`; return row('시간', `${w.t / 60 | 0}:${String(Math.round(w.t) % 60).padStart(2, '0')}`) + row('왼쪽', pc('L')) + row('오른쪽', pc('R')) + (d.near < 500 ? row('가장 가까이', `${Math.max(1, Math.round(d.near))}m`) : ''); }
