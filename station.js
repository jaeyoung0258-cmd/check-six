'use strict';
/* ==================================================================
   식별 임무(duty.kind = 'shadow'). 近づいてきた相手の横に並んで飛び、両側から機種と番号を確かめて帰す。撃たない
   w.duty: seen { L, R } 並んでいた秒数  need 片側に要る秒数  near いちばん寄った時の翼端どうしの間(m)  away 両側が済んで相手が引き返し始めた時刻  at 並びの位置関係
   操縦者は向きだけを決め、速さは相手に合わせる。手を離せば、今いる側の決まった位置を守る
   ================================================================== */
const STAND = { gap: 34, back: -6, x: 46, y: 34, min: 5, max: 95, mate: [240, 110, 640] };       // gap: 目当ての翼端の間 m  back: 相手の重心から前へ m  x, y, min-max: 並んでいると認める範囲  mate: 見守る2番機の位置 [右, 上, 後ろ]
/* 自分と相手の位置関係。x 前, y 上, z 右 */
function stationOf(w, o = w.me) {
  const W = w.wards[0], d = w.duty, f = horiz(W.f), r = cross(f, UP), P = sub(o.pos, W.pos), x = dot(P, f), y = P[1], z = dot(P, r), half = (W.p.b + o.p.b) / 2, full = k => d.seen[k] >= d.need, here = z < 0 ? 'L' : 'R', want = full('L') ? 'R' : full('R') ? 'L' : here;
  const slot = k => add(W.pos, add(mul(r, (k === 'L' ? -1 : 1) * (half + STAND.gap)), mul(f, STAND.back))), gap = Math.abs(z) - half;
  return { here, want, x, y, z, gap, half, far: len(P), f, r, slot: slot(want), mine: slot(here), on: here === want && Math.abs(x - STAND.back) < STAND.x && Math.abs(y) < STAND.y && gap > STAND.min && gap < STAND.max && between(o.f, W.f) < .4 };
}
/* 敵は出てこない。枠だけの相手は、初めから片づいた物として遠くへ置く */
function beginShadow(w) {
  const d = w.duty; Object.assign(d, { need: d.need || 12, seen: { L: 0, R: 0 }, near: 999, away: 0, at: null }); w.prey = [[], w.us]; w.foe = w.wards[0]; w.pass = 0;
  for (const o of w.them) Object.assign(o, { alive: false, crashed: true, sunk: true, popped: 1, down: .01, hp: 0, pos: [0, -9000, 0] });
}
/* 毎秒10回 */
function shadowTick(w) {
  const d = w.duty, W = w.wards[0], me = w.me; if (!me.alive || !W.alive) { d.at = null; return; } const S = d.at = stationOf(w); if (d.away || !S.on) return;
  d.near = Math.min(d.near, S.gap); d.seen[S.want] = Math.min(d.need, d.seen[S.want] + .1); if (d.seen[S.want] < d.need - 1e-6) return; d.seen[S.want] = d.need;
  if (d.seen.L >= d.need && d.seen.R >= d.need) { d.away = w.t; W.route.turn = S.here === 'L' ? .055 : -.055; w.fx.push({ k: 'shadow', what: 'away' }); } else w.fx.push({ k: 'shadow', what: 'side', side: S.want });      // 引き返す時は、こちらのいない方へ曲がる
}
const shadowEnd = (w, W, us, late) => { const d = w.duty; return !W ? [false, 'lost'] : d.away ? w.t > d.away + 7 ? [true, 'seen'] : [null, ''] : !us ? [false, 'dead'] : late ? [false, 'slipped'] : [null, '']; };
/* 自分の操縦への手助け。c を書き換える */
function stay(w, o, c, k) {
  const d = w.duty, W = w.wards[0]; if (!W || !W.alive || !o.alive || w.over) return; const f = horiz(W.f), r = cross(f, UP), P = sub(o.pos, W.pos), x = dot(P, f), z = dot(P, r), lined = dot(o.f, W.f), far = len(P);
  if (lined > .35) {                          // 近づく速さは、残りの間を減速板で止まりきれる分まで。推力のつり合いは少しずつ探る
    const q = STAND.back - x, V = W.V + (q > 0 ? Math.min(125, Math.sqrt(5 * q), .17 * q) : Math.max(-34, .22 * q)) / Math.max(.6, lined), dv = V - o.V; if (Math.abs(dv) < 14) d.trim = clamp((d.trim ?? .3) + dv * STEP * .02, .05, .95); c.thr = clamp((d.trim ?? .3) + dv / 9, .04, 1); if (dv < -7) c.brake = 1;
  }
  if (Math.hypot(k.x, k.y) > .05 || far > 420 || lined < .9 || o.save || o.stall) return;
  const q = add(W.pos, add(mul(r, (z < 0 ? -1 : 1) * ((W.p.b + o.p.b) / 2 + STAND.gap)), mul(f, STAND.back))), E = sub(q, o.pos), e = mad(E, f, -dot(E, f)), R = W.route, wv = R.wv || .105, hd = (R.amp || .13) * wv * Math.cos((w.now + R.ph) * wv) + (R.turn || 0);
  // 機首ではなく、進む向きを合わせる(迎え角の分だけ下へずれていくのを防ぐ)
  const D = norm(add(mul(W.f, W.V * 3.2), e)), n = mad(D, o.f, -dot(D, o.f)), l = len(n), a = add(mul(n, l > 1e-5 ? Math.min(1.6, Math.asin(Math.min(1, l)) * 1.7 * o.V / G0) / l : 0), mul(r, hd * o.V / G0)); c.L = add(mad(UP, o.f, -o.f[1]), a); c.top = null;
}
/* 結果の文 [見出し, 中身] */
function shadowSum(w) {
  const d = w.duty, N = w.wards[0].p.name, pc = k => `${Math.round(d.seen[k] / d.need * 100)}%`, near = d.near < 500 ? ` 가장 가까이 붙었을 때 날개 끝 사이는 ${Math.max(1, Math.round(d.near))}m였습니다.` : '';
  return w.over.duty.why === 'seen' ? ['임무 성공', `${N} 양쪽을 확인하고 돌려보냈습니다.${near}`] : ['임무 실패', w.over.duty.why === 'slipped' ? `시간 안에 다 확인하지 못했습니다. 왼쪽 ${pc('L')}, 오른쪽 ${pc('R')}까지 봤습니다.` : w.over.duty.why === 'lost' ? `${N}과 부딪혀 떨어뜨렸습니다.` : `${N}과 부딪혀 추락했습니다.`];
}
