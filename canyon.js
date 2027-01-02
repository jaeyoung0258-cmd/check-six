'use strict';
/* ==================================================================
   2편(1970年代)。골짜기 안을 쫓아 날 때의 길。땅은 높이의 표(groundAt)만 본다
     CANYON.guard(w, me)            me.skim 에 넣는다。지금대로면 벽에 닿고、빠져나갈 틈도 좁아졌을 때만、가장 넓은 쪽으로 당기는 힘을 돌려준다。그 전에는 손을 안 댄다
     CANYON.route(w, me, D, pad)    D 쪽으로 가고 싶을 때、땅에 닿지 않는 방향 가운데 가장 가까운 것
     CANYON.join(me, J, h, V, R)    J 를 방향 h 로 지나가려면 지금 어디로 향할까。반지름 R 의 원을 타고 들어간다。[방향, 걸리는 초]
   앞일은 몇 초 앞까지 짧은 토막으로 날려 보고 정한다。땅의 모양을 미리 적어 둘 필요가 없다
   ================================================================== */
const CANYON = (() => {
const D2 = PI / 180, LAG = .48, down = [0, -G0, 0];
/* 당기는 힘 A(m/s²)로 dt 초 */
const bent = (f, A, V, dt) => { const a = add(A, down); return norm(mad(f, mad(a, f, -dot(a, f)), dt / V)); };
/* 처음 LAG 초는 지금 당기는 대로、그다음은 위에서 tilt 만큼 기울여 g 로 당긴다。tilt 가 null 이면 끝까지 지금대로。땅과 가장 가까워지는 거리 */
function arc(o, tilt, g, T) {
  let f = o.f, p = o.pos, m = 1e9; const V = Math.max(120, o.V), dt = .17, c = tilt === null ? 0 : Math.cos(tilt) * g * G0, s = tilt === null ? 0 : Math.sin(tilt) * g * G0; let now = mul(o.u, o.n * G0);
  for (let t = dt; t <= T; t += dt) { let A = now; if (tilt !== null && t > LAG) { const up = flat(UP, f), r = cross(f, up); A = add(mul(up, c), mul(r, s)); } else if (t > dt) { const r = cross(f, flat(now, f)); now = mul(cross(r, f), o.n * G0); A = now; } f = bent(f, A, V, dt); p = mad(p, f, V * dt); const h = p[1] - groundAt(p[0], p[2]); if (h < m) { m = h; if (m < -30) return m; } } return m;
}
const TILT = [0, -38, 38, -66, 66, -90, 90].map(a => a * D2);
function guard(w, o) {
  const S = o.gcas ||= { at: -9, on: 0, k: 0 }; if (w.t < S.at) S.at = -9; if (o.pos[1] - o.ground > 900 && o.f[1] > -.5) { S.on = 0; return null; }
  if (w.t - S.at > .045) {
    S.at = w.t; const fast = clamp(o.V / 265, 1, 1.5), now = arc(o, null, 0, 2.7 * fast); if (S.on && now > 42) S.on = 0; else if (now < 20 || S.on) { const g = Math.max(1.5, Math.min(o.nAv, o.p.tol + .6) * .96); let m = -1e9, k = 0; for (const a of TILT) { const c = Math.min(90, arc(o, a, g, 3.6 * fast)) - Math.abs(a) * 3 + (S.on ? a === S.k ? 26 : Math.abs(a - S.k) < .8 ? 8 : 0 : 0); if (c > m) { m = c; k = a; } } if (!S.on && m < 30 + 24 * fast) S.on = 1;      /* 정한 쪽을 자꾸 바꾸면 기울이다 시간을 다 쓴다 */ S.k = k; S.g = g; S.m = m; }
  }
  if (!S.on) return null; const up = flat(UP, o.f), r = cross(o.f, up); return add(mul(up, Math.cos(S.k) * S.g), mul(r, Math.sin(S.k) * S.g));
}
/* D 쪽으로 g 까지 돌며 날아간 길의、땅과의 여유(모자라면 음수) */
function sweep(o, D, g, T, pad) {
  let f = o.f, p = o.pos, m = 0; const V = Math.max(150, o.V), dt = .24, q = g * G0 / V * dt; for (let t = dt; t <= T; t += dt) { const a = between(f, D), k = t < .4 ? .35 : 1; if (a > 1e-3) { const s = Math.min(1, q * k / a), e = mad(D, f, -dot(D, f)), l = len(e); if (l > 1e-4) f = norm(add(mul(f, Math.cos(a * s)), mul(e, Math.sin(a * s) / l))); } p = mad(p, f, V * dt); const h = p[1] - groundAt(p[0], p[2]) - pad * Math.min(1, .45 + t * .25); if (h < m) { m = h; if (m < -160) break; } } return m;
}
const EL = [0, 7, 15, 25, 37], AZ = [0, 11, -11, 24, -24, 42, -42, 66, -66, 96, -96];
function route(w, o, D, pad = 34, T = 5.3) {
  const S = o.way_ ||= { at: -9, D: null, off: [0, 0] }; if (w.t < S.at) S.at = -9; if (w.t - S.at > .09 || !S.D) {
    const g = Math.min(o.reins || 7, o.nAv) * .84; S.at = w.t; let best = D, m = sweep(o, D, g, T, pad), off = [0, 0]; S.raw = m; if (m < 0) { const h = Math.atan2(D[0], -D[2]), e0 = Math.asin(clamp(D[1], -1, 1)); let low = 1e9; for (const e of EL) for (const a of AZ) { const el = Math.min(1.1, e0 + e * D2), az = h + a * D2, c = Math.cos(el), q = [Math.sin(az) * c, Math.sin(el), -Math.cos(az) * c], r = e || a ? sweep(o, q, g, T, pad) : m, cost = -r * 2.6 + Math.hypot(e * 1.1, a) * .55 + Math.hypot(e - S.off[0], a - S.off[1]) * .16; if (cost < low) { low = cost; best = q; off = [e, a]; } } }
    S.off = off; S.to = best; S.D ||= best;
  }
  const a = between(S.D, S.to); return S.D = a < .02 ? S.to : norm(add(mul(S.D, 1 - Math.min(1, .10 + a * .06)), mul(S.to, Math.min(1, .10 + a * .06))));
}
/* 바깥에서 원에 닿는 직선、그다음은 원。오른쪽으로 도는 원과 왼쪽으로 도는 원 가운데 빠른 쪽 */
const bear = d => Math.atan2(d[0], -d[2]), turn = a => ((a % (2 * PI)) + 2 * PI) % (2 * PI), head_ = a => [Math.sin(a), 0, -Math.cos(a)];
function join(me, J, h, V, R) {
  const H = bear(h), F = bear(me.f); let best = null; for (const s of [1, -1]) {
    const c = [J[0] + Math.cos(H) * R * s, 0, J[2] + Math.sin(H) * R * s], d = [c[0] - me.pos[0], 0, c[2] - me.pos[2]], l = Math.hypot(d[0], d[2]), b = bear(d); let to, run, rest;
    if (l <= R * 1.03) { to = b - s * PI / 2 + s * clamp((l / R - 1) * 1.6, -.6, .2); run = 0; rest = turn(s * (H - to)); if (rest > 5.6) rest = 0; } else { to = b - s * Math.asin(Math.min(1, R / l)); run = Math.sqrt(l * l - R * R); rest = turn(s * (H - to)); if (rest > 5.9) rest = 0; }
    const first = Math.abs(((to - F + 3 * PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI), t = (run + rest * R + first * R * .9) / V; if (!best || t < best[1]) best = [head_(to), t, s, run];
  } return best;
}
return { guard, route, join, arc, sweep };
})();
