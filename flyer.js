'use strict';
/* ==================================================================
   筋書きで飛ばす機体の、曲がり方。1950年代の編の相手と味方が使う(ふつうの空戦の機体は sim.js の fly)
   本物と同じ順に動く: 先に機体を傾け、それから引く。引ける重さ(g)、傾ける速さ(p)、速さの変わり方(up, down)に限りがある
     pilot(o, D, V, dt, 限り)   D の方へ、V の速さへ、1歩進める
     cloudward                  雲の面までの高さを読む
   ================================================================== */
const FLYER = (() => {
/* g 引ける重さ  p 傾ける速さ(rad/秒)  k 向きのずれを詰める強さ  up down 速さの変わり方(m/s²)  roll 傾きを自分で決める時の角(右 +)  soft 小さなずれを見逃す幅(rad)  floor 地面からの最低の高さ */
function pilot(o, D, V, dt, { g = 7.5, p = 2.8, k = 1.5, up = 11, down = -17, roll = null, floor = 0, soft = .05 } = {}) {
  const R = o.air || (o.air = { p: 0, q: .02 }), f = o.f, V0 = Math.max(o.V, 40), a = between(f, D), e = a * a / (a + soft), side = a > 1e-4 ? norm(mad(D, f, -dot(D, f))) : o.u, w = Math.min(e * k, g * G0 / V0), lift = mad(UP, f, -f[1]), A = add(mul(side, w * V0), mul(lift, G0)), L = len(A) / G0, up_ = Math.abs(f[1]) < .96 ? flat(UP, f) : o.u; let T = L > .16 ? mul(A, 1 / (L * G0)) : o.u, s = 1;
  if (roll !== null) T = spin(up_, f, roll); else if (L < .95 && dot(T, up_) < 0 && dot(o.u, up_) > .2) { T = mul(T, -1); s = -1; }      // 少し下げるだけなら、裏返らずに押す
  const r = cross(f, o.u), phi = Math.atan2(dot(T, r), dot(T, o.u)), cmd = clamp(phi * 4.2, -p, p); R.p += clamp(cmd - R.p, -15 * dt, 15 * dt); const u = flat(spin(o.u, f, R.p * dt), f), want = roll !== null ? dot(A, u) / G0 : s * L * Math.max(0, Math.cos(phi)) + (Math.abs(phi) > 1.2 ? .3 : 0); o.n += clamp(clamp(want, -1, g + .5) - o.n, -18 * dt, 13 * dt);
  const f1 = norm(mad(f, sub(mul(u, o.n * G0), mul(lift, G0)), dt / V0)); o.V += clamp((V - o.V) * 1.3, down, up) * dt; o.f = f1; o.u = o.cu = flat(u, f1); R.q += (.008 + .0125 * clamp(o.n, -1, 9) - R.q) * Math.min(1, dt * 5); o.nose = norm(mad(f1, o.u, R.q)); o.w = 0; o.aoa = 0; o.M = o.V / soundV(o.pos[1]);
  o.pos = mad(o.pos, f1, o.V * dt); o.ground = groundAt(o.pos[0], o.pos[2]); if (floor && o.pos[1] < o.ground + floor) o.pos[1] += (o.ground + floor - o.pos[1]) * Math.min(1, dt * 4);
}
/* 今の動きから、傾け方だけを受け継ぐ。別の動かし方から pilot へ替わる時に */
const take = o => { o.air = { p: 0, q: .02 + .01 * clamp((o.n || 1) - 1, 0, 6) }; o.n = clamp(o.n || 1, -1, 7); };
return { pilot, take };
})();
