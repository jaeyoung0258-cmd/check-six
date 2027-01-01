'use strict';
/* ==================================================================
   大気・推力・空力。sim.js と性能表の両方がこれを使う。単位は SI(m, m/s, N)
   ================================================================== */
const G0 = 9.80665;
/* 高い空の戦いで、計算の上だけ高さを下げる(m)。9000m の薄い空気では、どの機体も半分の力しか出ず、撃つ間もなく速さが尽きる。1950年代の編の、高空の2つの任務だけが使う(war.js の thin) */
const AIR_ = { up: 0 }, low_ = h => AIR_.up ? Math.max(0, h - AIR_.up) : h;
const airT = h => Math.max(216.65, 288.15 - .0065 * low_(h));
const density = (h_, h = low_(h_)) => h < 11000 ? 1.225 * Math.pow(1 - 2.25577e-5 * h, 4.2559) : .36392 * Math.exp(-(h - 11000) / 6341.6);
const soundV = h => 20.0468 * Math.sqrt(airT(h));
/* 折れ線の補間 [[x,y],...] */
const curve = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const a = t[i - 1], b = t[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return t[t.length - 1][1]; };
const sstep = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

/* 全開推力(N)。プロペラ機は出力÷速度(低速では静止推力で頭打ち)。ジェット機は fM = [マッハ, 倍率] の表。11km より上は密度に比例 */
function thrustOf(p, h, V, M) {
  const s = density(h) / 1.225;
  if (p.engine === 'prop') { const P = curve(p.P, low_(h)) * 1000, e = p.eta * (1 - .9 * sstep((M - .62) / .28)), a = p.Tstat * 1000 * Math.pow(s, .6), b = P * e / Math.max(V, 1); return a * b / Math.pow(a * a * a * a + b * b * b * b, .25) + p.jet * 1000 * Math.pow(s, .5); }
  return p.T * 1000 * (s > .297 ? Math.pow(s, p.lapse) : Math.pow(.297, p.lapse) * s / .297) * curve(p.fM, M);
}
const dragZero = (p, M) => { const [a, b, d] = p.wave; return p.CD0 + (M <= b ? d * sstep((M - a) / (b - a)) : d * (1 - .16 * Math.min(2, (M - b) / .5))); };
const induced = (p, M) => p.K * (1 + (M > .9 ? 1.1 * sstep((M - .9) / .7) : 0));
/* 揚力係数 CL の時の抗力係数。失速に近づくと剥離で急に増える */
function dragCoef(p, M, CL, CLm) { const c = Math.abs(CL), o = Math.max(0, c - p.buf[0] * CLm); return dragZero(p, M) + induced(p, M) * c * c + p.buf[1] * o * o; }
const clMax = (p, M) => curve(p.CL, M);

/* 釣り合い旋回で保てるG。V は真対気速度 */
function sustainedG(p, h, V, k = 1) {
  const M = V / soundV(h), q = .5 * density(h) * V * V * p.S, T = thrustOf(p, h, V, M) * k, W = p.m * G0, C = clMax(p, M); let lo = 0, hi = C;
  if (T < q * dragCoef(p, M, 0, C)) return 0; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; q * dragCoef(p, M, m, C) < T ? lo = m : hi = m; } return Math.min(p.nMax, lo * q / W);
}
/* 性能のまとめ。cap は使うGの上限(操縦者が耐えられるG)。高度 h での角速度・コーナー速度・上昇率・最高速度 */
function perfAt(p, h, dv = 1, cap = p.nMax) {
  const W = p.m * G0, rho = density(h), a = soundV(h), r = { ws: 0, vs: 0, ns: 0, roc: 0, vy: 0, wi: 0, vc: 0, vmax: 0, stall: 0 };
  for (let V = 40; V < a * 2.6; V += dv) {
    const M = V / a, q = .5 * rho * V * V * p.S, T = thrustOf(p, h, V, M), C = clMax(p, M), avail = Math.min(cap, C * q / W); if (avail < 1) continue; if (!r.stall) r.stall = V;
    const D = q * dragCoef(p, M, W / q, C), sep = (T - D) * V / W; if (sep > r.roc) { r.roc = sep; r.vy = V; } if (T > D) r.vmax = V;
    const n = V < a * 1.25 ? Math.min(cap, sustainedG(p, h, V)) : 0, w = n > 1 ? G0 * Math.sqrt(n * n - 1) / V : 0; if (w > r.ws) { r.ws = w; r.vs = V; r.ns = n; }
    const wi = G0 * Math.sqrt(avail * avail - 1) / V; if (wi > r.wi) { r.wi = wi; r.vc = V; }
  }
  return r;
}
/* その高度で角速度がいちばん高い速度 vs, 角速度 ws, コーナー速度 vc。1000m ごとの表を作っておく */
function bestAt(p, h) {
  const T = p.best || (p.best = []), g = i => { if (!T[i]) { const u = AIR_.up; AIR_.up = 0; T[i] = perfAt(p, i * 1000, 5, p.tol); AIR_.up = u; } return T[i]; }, x = Math.max(0, Math.min(11.99, low_(h) / 1000)), i = Math.floor(x), a = g(i), b = g(i + 1), t = x - i;
  return { vs: a.vs + (b.vs - a.vs) * t, ws: a.ws + (b.ws - a.ws) * t, vc: a.vc + (b.vc - a.vc) * t };
}
if (typeof module !== 'undefined') module.exports = { G0, airT, density, soundV, curve, sstep, thrustOf, dragZero, dragCoef, clMax, sustainedG, perfAt, induced, bestAt };
