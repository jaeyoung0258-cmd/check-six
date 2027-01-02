'use strict';
/* ==================================================================
   壊れ方。見た目だけを受け持ち、飛行と落下の計算(sim.js)には触れない
   外板の網を、折れやすい所で本当に切り分ける。翼・尾部・機首・中央がそれぞれ1つの破片になり、塗装はそのまま残る
   切り口はぎざぎざで、中は暗く、桁と枠が覗く。切り分け(carve)は型ごとに1度だけ、暇を見て少しずつ進めておき、
   撃墜の瞬間はできている物を並べ替えるだけにする
   ================================================================== */
const WRECK = (() => {
/* 折れる所(機体座標 m)。w: 翼の |z|、a: これより後ろは翼に数えない、t: 尾部の x、n: 機首の x、lim: 機首に数える半幅、fin: 尾部に付ける背びれ [高さ, 前端]
   as: a の線の傾き(|z| 1m ごと)。後退した翼と、その後ろの尾翼を分ける  lx: lim が効く前の端(ここより前は幅によらず機首)  sl: 翼の切り口の傾き(書かなければ型ごとの賽)
   tw: 尾部の半幅。後退翼の付け根が尾部の切り口より後ろまで伸びている時に、付け根を胴に残す  fin の3つ目: この |z| より外だけを背びれに数える(外へ開いた2枚の尾翼)
   eng: 尾部の切り口から覗くエンジン [y, |z|, 半径]、duct: 機首の切り口から覗く吸気の筒(機首に吸気口のある型)
   lid: 天蓋ごとに [前の切れ目, 後ろの切れ目, 傾き, その基準の高さ]。前から順に書く。風防の正面は機体に残る
   suit: 手で作った型の、飛行服と靴の色の段(貼り絵の横の位置)。脱出の後に手足が残らないように使う
   low: これより下に届く物は翼に数えない(出しっぱなしの脚)、bi: 複葉の上と下を分ける高さ、light: 大きさが戦闘機なみで、同じ壊れ方をする */
const SNAP = {
  p51: { w: 2.1, a: -2.2, t: -2.5, n: 2.0, lim: .60, lid: [[.92]], suit: [.333, .462] }, yak9p: { w: 1.9, a: -2.6, t: -2.4, n: 1.0, lid: [[.495, -.49]] },
  f86: { w: 2.6, a: -3.1, t: -2.3, n: 1.2, lim: .74, eng: [.28, 0, .42], duct: [.28, 0, .42], lid: [[3.59]], suit: [.183, .569] }, mig15: { w: 2.4, a: -3.4, t: -2.1, n: .2, lim: .80, eng: [.06, 0, .40], duct: [-.03, 0, .42], lid: [[1.805]] },
  f5e: { w: 1.95, a: -3.65, t: -3.65, n: 1.2, lim: .50, eng: [-.205, .306, .26], lid: [[3.05]] }, mig21: { w: 1.75, a: -3.9, t: -3.72, n: 1.5, fin: [1.04, -2.0], eng: [0, 0, .44], duct: [0, 0, .44], lid: [[3.27]] },
  c54: { w: 6.3, a: -6, t: -9.6, n: 6.9 }, b29: { w: 7.1, a: -7, t: -7.1, n: 5.7 }, tu2: { w: 1.75, a: -4.6, t: -3.8, n: 2.9 }, an2: { w: 1.15, a: -3.0, t: -4.6, n: 1.4, low: -1.25, bi: .35, light: 1 }, b52: { w: 8.4, a: -19, t: -16.4, n: 10.4 }, rc135: { w: 6.7, a: -14.6, t: -12.8, n: 9.2 },
  rb47: { w: 4.9, a: -11.6, t: -11.4, n: 6.95 }, tu16: { w: 3.4, a: -12.4, t: -11.6, n: 9.4 }, il28: { w: 1.55, a: -4.9, t: -5.6, n: 5.55 },
  f16c: { w: 1.42, a: -2.85, t: -2.7, n: 2.5, fin: [.96, -1.6], eng: [.045, 0, .50] }, mig29: { w: 2.3, a: -3.45, t: -2.85, n: 3.7, lim: .72, lx: 5.2, fin: [.31, -1.5, 1.45], eng: [-.40, .88, .44], lid: [[5.50, -99, .40, 1.06]] }
};
fromTypes(SNAP, t => t.snap); SNAP.mig19 = { ...SNAP.mig19s, light: 1 };      // 帰順機。形は戦闘機の MiG-19S と同じ
const CORE = 0, NOSE = 1, TAIL = 2, WL = 3, WR = 4, CREW = 5, BACK = 6, LID = 7, CUTS = ['tail', 'nose', 'wingL', 'wingR'], OF = { tail: TAIL, nose: NOSE, wingL: WL, wingR: WR };
const NHIT = few ? 10 : 20, NSHARD = few ? 48 : 150, MAXP = few ? 7 : 16;

/* ---------- 切り分け ---------- */
/* 多角形(頂点は [x,y,z,nx,ny,nz,u,v])を f>0 の側と残りに分ける。境目の2点も返す */
function halve(poly, f) {
  const D = poly.map(f); let k = 0; for (const d of D) if (d > 0) k++; if (k === poly.length) return [poly, null, []]; if (!k) return [null, poly, []];
  const A = [], B = [], E = []; let p = poly[poly.length - 1], d = D[poly.length - 1];
  poly.forEach((q, i) => { const e = D[i]; if (d > 0 !== e > 0) { const t = d / (d - e), m = p.map((v, i) => v + (q[i] - v) * t); A.push(m); B.push(m); E.push(m); } (e > 0 ? A : B).push(q); p = q; d = e; });
  return [A.length > 2 ? A : null, B.length > 2 ? B : null, E];
}
/* 大きな三角形を、軸 k に沿って幅 s の帯に刻む。帯の中ではぎざぎざの線がまっすぐなので、切り口が両側でぴったり合う */
function strips(L, k, s) {
  const R = []; for (let q of L) { let lo = 1e9, hi = -1e9; for (const v of q) { lo = Math.min(lo, v[k]); hi = Math.max(hi, v[k]); } if (hi - lo < s * 1.3) { R.push(q); continue; } for (let i = Math.floor(lo / s) + 1; i * s < hi && q; i++) { const [a, b] = halve(q, v => v[k] - i * s); if (b) R.push(b); q = a; } if (q) R.push(q); } return R;
}
const zig = (rnd, step, amp) => { const H = {}; for (let i = -90; i <= 90; i++) H[i] = (rnd() * 2 - 1) * amp * (rnd() < .22 ? 1.7 : 1); return t => { const u = t / step, i = Math.floor(u), k = u - i; return (H[i] ?? 0) * (1 - k) + (H[i + 1] ?? 0) * k; }; };

/* 色の付いた三角形をためる器。桁や枠、切り口の内側に使う */
function clay() {
  const P = [], N = [], C = [], M = {
    tri(a, b, c, ca, cb = ca, cc = ca) { const n = norm(cross(sub(b, a), sub(c, a))); P.push(...a, ...b, ...c); for (const q of [ca, cb, cc]) { N.push(...n); C.push(...q); } },
    quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca) { M.tri(a, b, c, ca, cb, cc); M.tri(a, c, d, ca, cc, cd); },
    /* a から b への角材。u, v は太さの半分のベクトル。先は欠けている */
    bar(a, b, u, v, ca, cb) { const S = [[1, 1], [-1, 1], [-1, -1], [1, -1]], p = (o, i, k = 1) => add(o, add(mul(u, S[i][0] * k), mul(v, S[i][1] * k))), d = sub(b, a); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; M.quad(p(a, i), p(a, j), add(p(b, j, .8), mul(d, j & 1 ? -.12 : .05)), add(p(b, i, .8), mul(d, i & 1 ? -.12 : .05)), ca, ca, cb, cb); } M.quad(...[0, 1, 2, 3].map(i => add(p(b, i, .8), mul(d, i & 1 ? -.12 : .05))), cb); },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); return g; }
  };
  return M;
}
const TORN = [.34, .34, .33], DARK = [.010, .010, .011], GREENISH = [.105, .12, .055], STEEL = [.085, .080, .075], BRIGHT = [.52, .52, .50];

/* めくれて残った外板を1枚。a, b は切り口の線の2点、l は長さ。push が外へ押し出す */
function flap(lip, a, b, l, rnd, push) { const k = rnd() * .9 - .15, mix = (t, q) => { const c = a.map((v, j) => v + (b[j] - v) * t); push(c, l * q, k); return c; }, c = mix(.12 + rnd() * .3, .55 + rnd() * .5), d = mix(.60 + rnd() * .3, .45 + rnd() * .6); lip.push(a, b, c, b, d, c); }
/* 翼の切り口。前縁から後縁まで、上と下の皮の線をたどる。複葉では上の翼と下の翼を別々に塞ぐ。[機体側, 翼側] を返す */
function wingCut(seg, s, rnd, Z = 1, bi) {
  const n = 28, m = Math.round(n * .45), layer = seg => {
    if (seg.length < 4) return null; let x0 = 1e9, x1 = -1e9; for (const [p, q] of seg) { x0 = Math.min(x0, p[0], q[0]); x1 = Math.max(x1, p[0], q[0]); } const top = Array(n), bot = Array(n), dx = (x1 - x0) / (n - 1);
    for (const [p, q] of seg) { const [a, b] = p[0] < q[0] ? [p, q] : [q, p]; for (let i = Math.max(0, Math.ceil((a[0] - x0) / dx - 1e-6)); i < n; i++) { const x = x0 + dx * i; if (x > b[0] + 1e-6) break; const t = (x - a[0]) / (b[0] - a[0] || 1), v = a.map((k, j) => k + (b[j] - k) * t); if (!top[i] || v[1] > top[i][1]) top[i] = v; if (!bot[i] || v[1] < bot[i][1]) bot[i] = v; } }
    for (const L of [top, bot]) for (let i = 0; i < n; i++) if (!L[i]) { let j = 1; while (!(L[i - j] || L[i + j]) && j < n) j++; const q = L[i - j] || L[i + j]; if (!q) return null; L[i] = q.slice(); L[i][0] = x0 + dx * i; }
    return { top, bot, deep: Array.from({ length: n }, () => [(.08 + rnd() * .16) * Z, (.10 + rnd() * .20) * Z]), bars: [[.18, .020], [.40, .014], [.66, .018]].map(([k, w]) => ({ k, w: w * Z, out: [.06 + rnd() * .5, .05 + rnd() * .34, .08 + rnd() * .5, .06 + rnd() * .36].map(v => v * Z), a: rnd() * .3 - .15 })) };
  }, high = e => e[0][1] + e[1][1] > 2 * bi, LY = (bi === undefined ? [seg] : [seg.filter(high), seg.filter(e => !high(e))]).map(layer).filter(Boolean); if (!LY.length) return null;
  const xyz = v => [v[0], v[1], v[2]], side = (dir, no) => {
    const M = clay(), lip = []; for (const { top, bot, deep, bars } of LY) {
      let E0, A0, B0, F0; for (let i = 0; i < n; i++) { const t = top[i], b = bot[i], E = xyz(t), F = xyz(b), A = [t[0], lerp(t[1], b[1], .10), t[2] + dir * deep[i][0]], B = [b[0], lerp(t[1], b[1], .90), b[2] + dir * deep[i][1]]; if (i) { M.quad(E0, E, A, A0, TORN, TORN, DARK, DARK); M.quad(A0, A, B, B0, DARK); M.quad(B0, B, F, F0, DARK, DARK, TORN, TORN); } [E0, A0, B0, F0] = [E, A, B, F]; }
      for (const q of bars) {                 // 桁:上下の縁材と、その間の板。両側で違う長さに残る
        const i = Math.round(q.k * (n - 1)), t = top[i], b = bot[i], h = t[1] - b[1], y0 = b[1] + h * .10, y1 = t[1] - h * .10, z0 = t[2] + dir * .34 * Z, x = t[0], e = no ? 1 : 0, L1 = q.out[e], L2 = q.out[e + 2];
        M.bar([x, y1, z0], [x + q.a * L1, y1 + (rnd() - .4) * .10, t[2] - dir * L1], [q.w * 2.2, 0, 0], [0, q.w * .8, 0], GREENISH, BRIGHT); M.bar([x, y0, z0], [x + q.a * L2, y0 + (rnd() - .6) * .10, b[2] - dir * L2], [q.w * 2.2, 0, 0], [0, q.w * .8, 0], GREENISH, BRIGHT);
        const z1 = t[2] - dir * Math.min(L1, L2) * .8, zm = t[2] + dir * .05; M.quad([x, y0, z0], [x, y0, z1], [x, (y0 + y1) / 2, zm], [x, y1, z0], GREENISH, TORN, TORN, GREENISH); M.tri([x, y1, z0], [x, (y0 + y1) / 2, zm], [x, y1, t[2] - dir * L1 * .55], GREENISH, TORN, TORN);
      }
      for (const [L, up] of [[top, 1], [bot, -1]]) for (let i = 0; i < n - 1; i++) if (rnd() < .5) flap(lip, L[i], L[i + 1], (.05 + rnd() * rnd() * .42) * Z, rnd, (c, l, k) => { c[2] -= dir * l; c[1] += up * l * k; });      // めくれた外板
    } return { cap: M.done(), lip };
  };
  const { top, bot } = LY[0]; return { a: side(-s, 0), b: side(s, 1), hinge: [top[m][0], (top[m][1] + bot[m][1]) / 2, top[m][2]], ax: [1, 0, 0] };
}
/* 胴の切り口。中心から見た角度ごとに、いちばん外の皮を拾う。dirA: 機体側の奥の向き */
function hullCut(seg, dirA, rnd, S, tail, prop, Z = 1) {
  let y0 = 1e9, y1 = -1e9; for (const s of seg) for (const p of s) if (Math.abs(p[2]) > .16) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } if (y1 < y0) return null; const cy = (y0 + y1) / 2, m = 40, rim = Array(m), far = Array(m).fill(0), R0 = (y1 - y0) / 2;
  const ang = v => Math.atan2(v[2], v[1] - cy) / (2 * PI) * m; for (const [p, q] of seg) {      // 線分がまたぐ角度だけを見る
    let a0 = ang(p), a1 = ang(q); if (a1 - a0 > m / 2) a0 += m; else if (a0 - a1 > m / 2) a1 += m; if (a0 > a1) [a0, a1] = [a1, a0];
    for (let k = Math.ceil(a0); k <= a1; k++) { const i = (k % m + m) % m, a = i / m * 2 * PI, c = Math.cos(a), s = Math.sin(a), d0 = (p[1] - cy) * s - p[2] * c, d1 = (q[1] - cy) * s - q[2] * c, t = d0 === d1 ? 0 : clamp(d0 / (d0 - d1), 0, 1), v = p.map((k, j) => k + (q[j] - k) * t), r = (v[1] - cy) * c + v[2] * s; if (r > far[i]) { far[i] = r; rim[i] = v; } }
  }
  for (let i = 0; i < m; i++) if (!rim[i]) { let j = 1; while (j < m && !rim[(i + j) % m] && !rim[(i - j + m) % m]) j++; const q = rim[(i + j) % m] || rim[(i - j + m) % m]; if (!q) return null; rim[i] = q; far[i] = far[(i + j) % m] || far[(i - j + m) % m]; }
  const deep = Array.from({ length: m }, () => [(.05 + rnd() * .20) * Z, (.22 + rnd() * .30) * Z]), poke = Array.from({ length: m }, () => rnd()), ex = [.15 + rnd() * .35, .15 + rnd() * .5], cx = rim.reduce((s, v) => s + v[0], 0) / m;
  const side = (dir, no) => {
    const M = clay(), lip = [], at = (i, k, d) => { const v = rim[i % m]; return [v[0] + dir * d, cy + (v[1] - cy) * k, v[2] * k]; };
    for (let i = 0; i < m; i++) {
      const j = i + 1, a = deep[i], b = deep[j % m], fin = far[i] > R0 * 1.35 || far[j % m] > R0 * 1.35; if (fin) { M.quad(at(i, 1, 0), at(j, 1, 0), at(j, .55, .05), at(i, .55, .05), DARK); continue; }
      M.quad(at(i, 1, 0), at(j, 1, 0), at(j, .91, b[0]), at(i, .91, a[0]), TORN, TORN, DARK, DARK); M.quad(at(i, .91, a[0]), at(j, .91, b[0]), at(j, .60, b[1]), at(i, .60, a[1]), DARK); M.quad(at(i, .60, a[1]), at(j, .60, b[1]), at(j, .02, .42 * Z), at(i, .02, .42 * Z), DARK);
      if (poke[i] > .20) M.quad(at(i, .955, .10), at(j, .955, .10), at(j, .845, .12), at(i, .845, .12), GREENISH);      // 枠(円い骨)
      if (i % 3 === 0 && !few) { const l = ((no ? 1 - poke[i] : poke[i]) * .48 + .03) * Z, p = at(i, .95, .30), q = at(i, .95 + (poke[(i + 5) % m] - .4) * .16, -l), u = norm([0, p[1] - cy, p[2]]); M.bar(p, q, mul(u, .016 * Z), mul(cross(u, [1, 0, 0]), .012 * Z), GREENISH, BRIGHT); }      // 縦通材
    }
    const eng = !prop && (tail ? S.eng : S.duct); if (eng) for (const z of eng[1] ? [eng[1], -eng[1]] : [0]) {      // エンジンの筒。片側は突き出し、片側は引っ込む
      const r = eng[2], X0 = cx + dir * .55, X1 = cx - dir * (tail ? ex[no] : .02), k = 16; for (let i = 0; i < k; i++) { const p = (a, x, q) => [x, eng[0] + Math.cos(a / k * 2 * PI) * r * q, z + Math.sin(a / k * 2 * PI) * r * q], w = i % 4 < 2 ? STEEL : [.055, .052, .05]; M.quad(p(i, X0, 1), p(i + 1, X0, 1), p(i + 1, X1 + ((i + 1) * 7 % 5) * .02, 1), p(i, X1 + (i * 7 % 5) * .02, 1), DARK, DARK, w, w); M.quad(p(i, X1 + (i * 7 % 5) * .02, 1), p(i + 1, X1 + ((i + 1) * 7 % 5) * .02, 1), p(i + 1, X1 + dir * .10, .72), p(i, X1 + dir * .10, .72), TORN, TORN, DARK, DARK); M.tri(p(i, X1 + dir * .10, .72), p(i + 1, X1 + dir * .10, .72), [X1 + dir * .06, eng[0], z], DARK); }
    }
    if (prop) for (const [y, z] of [[.22, .24], [.22, -.24], [-.28, .22], [-.28, -.22]]) M.bar([cx + dir * .3, cy + y, z], [cx - dir * (no ? .06 : .18 + rnd() * .35), cy + y * .9 + (rnd() - .5) * .08, z * .85], [0, .020, 0], [0, 0, .020], STEEL, BRIGHT);      // 発動機架
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, r = R0 * (.25 + rnd() * .5), p = [cx + dir * .3, cy + Math.cos(a) * r, Math.sin(a) * r * .8], c = [[.30, .05, .03], [.26, .22, .05], [.05, .05, .05], [.20, .20, .19]][i % 4]; M.bar(p, [cx - dir * (rnd() * .35), p[1] - .06 - rnd() * .16, p[2] + (rnd() - .5) * .2], [0, .007, 0], [0, 0, .007], c, c); }      // 垂れた配線と管
    for (let i = 0; i < m; i++) if (rnd() < .5 && far[i] < R0 * 1.35) flap(lip, rim[i], rim[(i + 1) % m], (.05 + rnd() * rnd() * .46) * Z, rnd, (c, l, k) => { const o = norm([0, c[1] - cy, c[2]]); c[0] -= dir * l; c[1] += o[1] * l * k; c[2] += o[2] * l * k; });
    return { cap: M.done(), lip };
  };
  return { a: side(dirA, 0), b: side(-dirA, 1), hinge: [cx, tail ? y0 : y1, 0], ax: [0, 0, 1] };
}

/* 裏を向いて張られた網を表へ直す。元の表示は両面とも描くので見た目は変わらないが、裂けた時に表と裏を塗り分けるのに要る
   つながった面ごと、左右ごとに体積の符号を見る。main では翼と尾翼だけを調べる(吸気口の奥などは内向きで正しい) */
function outward(g, main) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, n = P.length / 3, up = new Int32Array(n), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < n; i++) up[i] = i;
  for (let i = 0; i < I.length; i += 3) { const a = top(I[i]); up[top(I[i + 1])] = a; up[top(I[i + 2])] = a; }
  const wide = new Float32Array(n), T = I.length / 3, key = new Int32Array(T), Q = new Float32Array(T * 6), sum = new Float64Array(n * 8), vol = new Float64Array(n * 2);
  for (let t = 0; t < T; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ex = P[b] - P[a], ey = P[b + 1] - P[a + 1], ez = P[b + 2] - P[a + 2], fx = P[c] - P[a], fy = P[c + 1] - P[a + 1], fz = P[c + 2] - P[a + 2], mx = ey * fz - ez * fy, my = ez * fx - ex * fz, mz = ex * fy - ey * fx, r = top(I[t * 3]), x = (P[a] + P[b] + P[c]) / 3, y = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3, k = key[t] = r * 2 + (z > 0 ? 1 : 0), w = Math.sqrt(mx * mx + my * my + mz * mz), q = t * 6, s = k * 4; if (Math.abs(z) > wide[r]) wide[r] = Math.abs(z);      // 数万回まわるので、配列を作らずに計算する
    Q[q] = x; Q[q + 1] = y; Q[q + 2] = z; Q[q + 3] = mx; Q[q + 4] = my; Q[q + 5] = mz; sum[s] += x * w; sum[s + 1] += y * w; sum[s + 2] += z * w; sum[s + 3] += w;
  }
  for (let t = 0; t < T; t++) { const k = key[t], w = sum[k * 4 + 3] || 1; for (let j = 0; j < 3; j++) vol[k] += (Q[t * 6 + j] - sum[k * 4 + j] / w) * Q[t * 6 + 3 + j]; }
  const done = new Uint8Array(n); for (let t = 0; t < T; t++) { const k = key[t]; if (vol[k] >= 0 || (main && wide[k >> 1] < 1.2)) continue; const b = I[t * 3 + 1]; I[t * 3 + 1] = I[t * 3 + 2]; I[t * 3 + 2] = b; for (let j = 0; j < 3; j++) { const v = I[t * 3 + j]; if (!done[v]) { done[v] = 1; for (let q = 0; q < 3; q++) N[v * 3 + q] *= -1; } } }
}

/* 裂け目のきわに残った、どこにも続いていない小さなかけらを捨てる。L は三角形の番号、room はかけらと見なす面積(m²) */
function* tidy(L, P, X, n0, room) {
  const n = L.length, id = new Int32Array(n), up = [], M = new Map(), at = i => i < n0 ? [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] : X[i - n0], top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < n; t++) { const v = at(L[t]), k = Math.round((v[0] + 40) * 400) * 536870912 + Math.round((v[1] + 15) * 400) * 32768 + Math.round((v[2] + 35) * 400); let i = M.get(k); if (i === undefined) { i = up.length; up.push(i); M.set(k, i); } id[t] = i; if (t % 3 === 2) { const a = top(id[t - 2]); up[top(id[t - 1])] = a; up[top(i)] = a; } if (t % 600 === 0 && performance.now() > due) yield 'tidy1'; }
  const area = new Float32Array(up.length), torn = new Uint8Array(up.length); for (let t = 0; t < n; t += 3) { const [a, b, c] = [at(L[t]), at(L[t + 1]), at(L[t + 2])], r = top(id[t]); area[r] += len(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])) / 2; if (L[t] >= n0) torn[r] = 1; if (t % 600 === 0 && performance.now() > due) yield 'tidy2'; }
  const R = []; for (let t = 0; t < n; t += 3) { const r = top(id[t]); if (!torn[r] || area[r] > room) R.push(L[t], L[t + 1], L[t + 2]); } return R;
}
/* 天蓋。ガラスを切れ目で分け、[残るガラス, 天蓋1, 天蓋2…] を返す。ガラスに沿った枠と、上に載った鏡も探して、一緒に飛ぶ物に LID の印を付ける */
function* hood(kit, lids, tag) {
  const G = kit.geo.glass, M = kit.geo.main, g = G.attributes.position.array, gn = G.attributes.normal, gi = G.index.array, P = M.attributes.position.array, I = M.index.array, n = P.length / 3, pick = (x, y) => lids.findIndex(([f, r = -99, k = 0, y0 = 0]) => x < f + k * (y - y0) && x > r);
  const cell = .06, H = new Map(), key = (x, y, z) => ((x / cell | 0) + 300) * 1048576 + ((y / cell | 0) + 300) * 1024 + (z / cell | 0) + 300, lo = [99, 99, 99], hi = [-99, -99, -99], V = i => [g[i * 3], g[i * 3 + 1], g[i * 3 + 2]];
  for (let t = 0; t < gi.length; t += 3) {    // ガラスの面を細かい点で写しておく
    const a = V(gi[t]), u = sub(V(gi[t + 1]), a), v = sub(V(gi[t + 2]), a), m = Math.ceil(Math.max(len(u), len(v), len(sub(u, v))) / .035); for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const q = [a[0] + (u[0] * i + v[0] * j) / m, a[1] + (u[1] * i + v[1] * j) / m, a[2] + (u[2] * i + v[2] * j) / m], k = key(...q); if (!H.has(k)) H.set(k, [q]); else if (H.get(k).length < 6) H.get(k).push(q); for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], q[e]); hi[e] = Math.max(hi[e], q[e]); } } if (t % 60 === 0 && performance.now() > due) yield 'hood1';
  }
  const up = new Int32Array(n), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, box = i => P[i * 3] > lo[0] - .15 && P[i * 3] < hi[0] + .15 && P[i * 3 + 1] > lo[1] - .1 && P[i * 3 + 1] < hi[1] + .2 && Math.abs(P[i * 3 + 2]) < hi[2] + .1; for (let i = 0; i < n; i++) up[i] = i;
  for (let i = 0; i < I.length; i += 3) { if (tag[i / 3]) continue; const a = top(I[i]); up[top(I[i + 1])] = a; up[top(I[i + 2])] = a; } yield 'hood2';
  const W = new Map(); for (let i = 0; i < n; i++) if (box(i)) { const k = Math.round(P[i * 3] * 500) * 67108864 + Math.round(P[i * 3 + 1] * 500 + 2000) * 8192 + Math.round(P[i * 3 + 2] * 500 + 2000); if (W.has(k)) up[top(i)] = top(W.get(k)); else W.set(k, i); }      // 箱の面どうしは同じ点でつながる
  // 塊ごとに、ガラスに沿っているか(st: 0 まだ、1 全部が沿う、2 触れている、3 遠い)
  const S = new Map(); for (let i = 0; i < n; i++) {
    const r = top(i); let q = S.get(r); if (!q) S.set(r, q = { on: 1, hit: 0, out: 0, lo: [99, 99, 99], hi: [-99, -99, -99] }); if (q.out) continue; if (!box(i)) { q.out = 1; continue; }
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; let d = 9; for (let a = -1; a < 2 && d > .0004; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const s of H.get(key(p[0] + a * cell, p[1] + b * cell, p[2] + c * cell)) || []) d = Math.min(d, (s[0] - p[0]) ** 2 + (s[1] - p[1]) ** 2 + (s[2] - p[2]) ** 2); if (d > .0027) q.on = 0; else if (d < .0014) q.hit = 1; for (let e = 0; e < 3; e++) { q.lo[e] = Math.min(q.lo[e], p[e]); q.hi[e] = Math.max(q.hi[e], p[e]); } if (i % 40 === 0 && performance.now() > due) yield 'hood3';
  }
  for (let i = 0; i < I.length; i += 3) { if (tag[i / 3]) continue; const q = S.get(top(I[i])); if (q.out || !q.on && !(q.hit && q.lo[1] > hi[1] - .25 && q.hi[0] - q.lo[0] < .5)) continue; const y = q.on ? (P[I[i] * 3 + 1] + P[I[i + 1] * 3 + 1] + P[I[i + 2] * 3 + 1]) / 3 : (q.lo[1] + q.hi[1]) / 2, x = q.on ? (P[I[i] * 3] + P[I[i + 1] * 3] + P[I[i + 2] * 3]) / 3 : (q.lo[0] + q.hi[0]) / 2, j = pick(x, y); if (j >= 0) tag[i / 3] = LID + j; } yield 'hood4';
  const un = gn.normalized ? 1 / 127 : 1, out = [[], ...lids.map(() => [])]; for (let t = 0; t < gi.length; t += 3) {
    let rest = [[0, 1, 2].map(j => { const i = gi[t + j]; return [...V(i), gn.array[i * 3] * un, gn.array[i * 3 + 1] * un, gn.array[i * 3 + 2] * un]; })]; lids.forEach(([f, r = -99, k = 0, y0 = 0], j) => { const next = []; for (const q of rest) { const [a, b] = halve(q, v => f + k * (v[1] - y0) - v[0]); if (b) next.push(b); if (!a) continue; const [c, d] = halve(a, v => v[0] - r); if (c) out[1 + j].push(c); if (d) next.push(d); } rest = next; }); out[0].push(...rest); if (t % 90 === 0 && performance.now() > due) yield 'hood5';
  }
  return out.map(L => { if (!L.length) return null; const A = [], N = []; for (const q of L) for (let i = 2; i < q.length; i++) for (const v of [q[0], q[i - 1], q[i]]) { A.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A), 3)); o.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); o.computeBoundingBox(); o.boundingSphere = (G.boundingSphere || (G.computeBoundingSphere(), G.boundingSphere)).clone(); return o; });
}

/* 型ごとの下ごしらえ。途中で何度も止まれる */
let due = 0;                                  // この時刻を過ぎたら、いったん手を止める
function* carve(kit) {
  const S = SNAP[kit.id] || kit.snap, G = kit.geo.main, [gp, gn, gt] = ['position', 'normal', 'uv'].map(k => G.attributes[k]), P = gp.array, I = G.index.array, un = gn.normalized ? 1 / 127 : 1, ut = gt.normalized ? 1 / 65535 : 1, n0 = gp.count, rnd = seeded(kit.id.length * 97 + kit.id.charCodeAt(1) * 7 + 3);
  const A_ = AIRCRAFT[kit.id], aft = S.as || 0, len0 = Math.min(A_.ward ? 9 : 1.12, Math.max(1, A_.len / 12) ** .8), Z = A_.ward ? len0 : 1, step = .20 * len0, amp = .13 * len0, band = amp * 2.1 + .01, X = [], ix = Array.from({ length: LID + 2 }, () => []), cut = { tail: [], nose: [], wingL: [], wingR: [] }, look = LOOK[kit.id];
  const wing = { wingL: [zig(rnd, step, amp), zig(rnd, step, amp)], wingR: [zig(rnd, step, amp), zig(rnd, step, amp)] }, hull = { tail: [0, 1, 2, 3].map(() => zig(rnd, step, amp * .6)), nose: [0, 1, 2, 3].map(() => zig(rnd, step, amp * .5)) }, tilt = (rnd() - .5) * .2, slant = S.sl ?? tilt, lx = S.lx ?? S.n + 3, [fh, fx_, fz = 0] = S.fin || [], HW = AIRCRAFT[kit.id].hull.wing, wx = (HW[0] + HW[2] + (HW[1] + HW[3]) * S.w) / 2, hasW = S.w < 90;
  const zoneOf = (x, y, z) => {
    const az = Math.abs(z), W = S.w + slant * (x - wx) * (hasW ? 1 : 0), e = x - S.a - aft * az; if (e > -.01 && az > W - band && !(y < S.low)) return e > .01 && az > W + band ? z > 0 ? WR : WL : -1; if (S.fin && y > fh - .01 && x < fx_ + .01 && az > fz - .01) return y > fh + .01 && x < fx_ - .01 && (!fz || az > fz + .01) ? TAIL : -1;
    if (S.tw && e > -.01 && az > S.tw - .01) return e > .01 && az > S.tw + .01 ? CORE : -1; if (x < S.t + band) return x < S.t - band ? TAIL : -1; const free = x > lx + .01; if (x > S.n - band && (free || !(az > S.lim + .01))) return x > S.n + band && (free || !(az > S.lim - .01)) ? NOSE : -1; return CORE; };
  const zone = new Int8Array(n0); yield 'zig'; for (let i = 0; i < n0; i++) { zone[i] = zoneOf(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (i % 500 === 499 && performance.now() > due) yield 'zone'; }
  /* 乗員と座席、天蓋。脱出した後は描かない。types.js の型は計器盤と内壁が同じ色の段にあるので、体と座席の入る狭い箱と、すねの箱で選んで、残りは残す。座った視点の目と模型の席がずれている型は look.eye1、二人乗りの後ろの席は look.eye2 */
  const uv = gt.array, tag = new Uint8Array(I.length / 3), kin = !!TYPES[kit.id] || REMADE.has(kit.id), W_ = !kit.byHand, near = (i, a, b) => Math.abs(uv[i * 2] / 65535 - a) < .004 && Math.abs(uv[i * 2 + 1] / 65535 - b) < .004, low_ = i => uv[i * 2 + 1] / 65535 > .9595;
  const dress = kit.crew.filter(([a]) => ![.074, .354].some(q => Math.abs(a - q) < .004)), chip = i => dress.some(([a, b]) => near(i, a, b)), limb = (i, [ex, ey]) => { const x = P[i * 3] - ex, y = P[i * 3 + 1] - ey; return S.suit.some(a => near(i, a, .782)) && x > -.5 && x < 1.05 && y > -1 && y < .3 && Math.abs(P[i * 3 + 2]) < .42; };      // dress: 機体の貼り絵にある人と座席の色。暗い床と計器盤(.074 と .354)は残す。limb: 手で作った型の、箱からはみ出す手足
  for (const [E, part] of [[look.eye1 || look.eye, CREW], [look.eye2, BACK]]) { if (!E) continue; const [ex, ey] = E, inn = i => { const x = P[i * 3] - ex, y = P[i * 3 + 1] - ey, z = Math.abs(P[i * 3 + 2]); return kin ? low_(i) && (x > -.62 && x < .47 && y > -.95 && y < .28 && z < .34 || x > .1 && x < .70 && y > -1.02 && y < -.5 && z < .25) : W_ ? x > -1.1 && x < 1.25 && y > -1.3 && y < .28 && z < .46 : x > -.46 && x < .30 && y > -.9 && y < .32 && z < .30; }; for (let i = 0; i < I.length; i += 3) if (inn(I[i]) && inn(I[i + 1]) && inn(I[i + 2]) && (kin || !W_ || chip(I[i])) || S.suit && limb(I[i], E) && limb(I[i + 1], E) && limb(I[i + 2], E)) tag[i / 3] = part; yield 'crew'; }
  /* 操縦席の穴が彫られていない型は、暗い床の上に外板がかぶさっている。脱出の後、床の広さだけ外板を開ける [中心 x, 半分の長さ, 半幅, これより上だけ] */
  let pit = null; if (W_ && !kin && kit.crew.length && look.eye) { const [ex, ey] = look.eye, dim = kit.crew.filter(([a]) => [.074, .354].some(q => Math.abs(a - q) < .004)), floor = i => Math.abs(P[i * 3] - ex) < 1.25 && P[i * 3 + 1] < ey + .1 && P[i * 3 + 1] > ey - .8 && Math.abs(P[i * 3 + 2]) < .46 && dim.some(([a, b]) => near(i, a, b)); let x0 = 1e9, x1 = 1e9, y0 = 1e9, z1 = 0; for (let v = 0; v < n0; v++) { if (v % 3000 === 2999 && performance.now() > due) yield 'pit'; if (!floor(v)) continue; const x = P[v * 3]; x0 = Math.min(x0, x); y0 = Math.min(y0, P[v * 3 + 1]); z1 = Math.max(z1, Math.abs(P[v * 3 + 2])); if (gn.array[v * 3] * un < -.9 && x > ex + .2) x1 = Math.min(x1, x); } if (x1 < 1e8) pit = [(x0 + x1) / 2 + .04, (x1 - x0) / 2 - .02, z1 - .02, y0]; yield 'pit'; }
  const glass = kit.geo.glass ? S.lid ? yield* hood(kit, S.lid, tag) : [null, kit.geo.glass] : [];
  const vert = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], gn.array[i * 3] * un, gn.array[i * 3 + 1] * un, gn.array[i * 3 + 2] * un, gt.array[i * 2] * ut, gt.array[i * 2 + 1] * ut], put = (part, q) => { if (q === now3) return void ix[part].push(...now3.ix); const b = n0 + X.length; for (const v of q) X.push(v); for (let i = 2; i < q.length; i++) ix[part].push(b, b + i - 1, b + i); };
  /* 弾の当たった所の外板を引くための見本 */
  const skin = {}, sample = (a, b, c) => { const x = (P[a * 3] + P[b * 3] + P[c * 3]) / 3, k = Math.floor(x * 2); (skin[k] || (skin[k] = [])).push(x, (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3, a); };
  let now3 = null; const wide = (q, k) => { let lo = 1e9, hi = -1e9; for (const v of q) { lo = Math.min(lo, v[k]); hi = Math.max(hi, v[k]); } return hi - lo > band * 3; }, split = tri => {
    let rest = [now3 = tri]; const up = tri[0][4] + tri[1][4] + tri[2][4] > 0 ? 0 : 1;
    if (hasW) for (const [s, k, part] of [[1, 'wingR', WR], [-1, 'wingL', WL]]) { const next = []; for (const q of rest) { if (!q.some(v => s * v[2] > S.w + slant * (v[0] - wx) - band && v[0] > S.a + aft * Math.abs(v[2])) || q.some(v => v[1] < S.low)) { next.push(q); continue; } const long = wide(q, 2), [mid, low] = long ? halve(q, v => s * v[2] - S.w - slant * (v[0] - wx) + band) : [q]; if (low) next.push(low); if (!mid) continue; const [far, thin] = long ? halve(mid, v => s * v[2] - S.w - slant * (v[0] - wx) - band) : [null, mid]; if (far) { const [w, back] = halve(far, v => v[0] - S.a - aft * Math.abs(v[2])); if (back) next.push(back); if (w) put(part, w); }
      if (thin) for (const c of strips([thin], 0, step)) { const [o, i, e] = halve(c, v => s * v[2] - S.w - slant * (v[0] - wx) - wing[k][up](v[0])); if (i) next.push(i); if (!o) continue; const [w, back] = halve(o, v => v[0] - S.a - aft * Math.abs(v[2])); if (back) next.push(back); if (w) { put(part, w); if (e.length === 2 && e[0][0] > S.a + aft * Math.abs(e[0][2])) cut[k].push(e); } } } rest = next; }
    const side = q => q.reduce((t, v) => t + v[2], 0) > 0 ? 1 : -1; if (S.fin) { const next = []; for (const q of rest) { const [f, a] = halve(q, v => v[1] - fh); if (a) next.push(a); if (!f) continue; const [front, back] = halve(f, v => v[0] - fx_); if (front) next.push(front); if (!back) continue; const s = side(back), [o, i] = fz ? halve(back, v => s * v[2] - fz) : [back]; if (o) put(TAIL, o); if (i) next.push(i); } rest = next; }
    if (S.tw) { const next = []; for (const q of rest) { const s = side(q), [o, i] = halve(q, v => s * v[2] - S.tw); if (i) next.push(i); if (!o) continue; const [w, back] = halve(o, v => v[0] - S.a - aft * Math.abs(v[2])); if (w) put(CORE, w); if (back) next.push(back); } rest = next; }
    for (const [k, part, s] of [['tail', TAIL, -1], ['nose', NOSE, 1]]) { const next = []; for (const q of rest) { if (!q.some(v => s * (v[0] - S[k[0]]) > -band)) { next.push(q); continue; } let L = [q]; if (part === NOSE && S.lim) { const [far, c] = halve(q, v => v[0] - lx); if (far) put(NOSE, far); L = c ? [c] : []; for (const g of [1, -1]) L = L.flatMap(c => { const [o, i] = halve(c, v => g * v[2] - S.lim); if (o) next.push(o); return i ? [i] : []; }); }
      L = L.flatMap(c => { if (!wide(c, 0)) return [c]; const [mid, low] = halve(c, v => s * (v[0] - S[k[0]]) + band); if (low) next.push(low); if (!mid) return []; const [far, thin] = halve(mid, v => s * (v[0] - S[k[0]]) - band); if (far) put(part, far); return thin ? [thin] : []; });
      for (const c of strips(strips(L, 1, step), 2, step)) { const o = c.reduce((t, v) => t + v[2], 0) > 0 ? 0 : 2, [a, b, e] = halve(c, v => s * (v[0] - S[k[0]] - hull[k][o](v[1]) - hull[k][o + 1](v[2]))); if (b) next.push(b); if (a) { put(part, a); if (e.length === 2) cut[k].push(e); } } } rest = next; }
    for (const q of rest) put(CORE, q);
  };
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2]; if (i % 60 === 0 && performance.now() > due) yield 'tri'; if (tag[i / 3]) { ix[tag[i / 3]].push(a, b, c); continue; } if (i % 2 === 0) sample(a, b, c);
    const z = zone[a]; if (z >= 0 && z === zone[b] && z === zone[c]) ix[z].push(a, b, c); else { const t = [vert(a), vert(b), vert(c)]; t.ix = [a, b, c]; split(t); }
  }
  for (const p of [CORE, NOSE, TAIL, WL, WR]) { ix[p] = yield* tidy(ix[p], P, X, n0, A_.ward ? .3 : .1); yield 'tidy'; } yield 'end'; const caps = {}; if (hasW) for (const [k, s] of [['wingR', 1], ['wingL', -1]]) { caps[k] = cut[k].length > 3 ? wingCut(cut[k], s, rnd, Z, S.bi) : null; yield 'wcap'; }
  caps.tail = cut.tail.length > 3 ? hullCut(cut.tail, 1, rnd, S, true, false, Z) : null; yield 'tcap'; caps.nose = cut.nose.length > 3 ? hullCut(cut.nose, -1, rnd, S, false, A_.engine === 'prop' && !A_.ward, Z) : null; yield 'ncap';
  const lips = {}; for (const k of CUTS) if (caps[k]) for (const s of ['a', 'b']) { const L = caps[k][s].lip, b = n0 + X.length; for (const v of L) X.push(v); lips[k + s] = L.map((_, i) => b + i); } yield 'lips';
  // 元の頂点に、切ってできた頂点を足した1組を、全部の破片で使う
  const total = n0 + X.length, at = {}; for (const [name, a, w, k, off] of [['position', gp, 3, 1, 0], ['normal', gn, 3, gn.normalized ? 127 : 1, 3], ['uv', gt, 2, gt.normalized ? 65535 : 1, 6]]) {
    const o = new a.array.constructor(total * w); o.set(a.array); at[name] = new THREE.BufferAttribute(o, w, a.normalized); yield 'copy';
    for (let i = 0; i < X.length; i++) { const v = X[i], q = (n0 + i) * w; for (let j = 0; j < w; j++) o[q + j] = k === 1 ? v[off + j] : Math.round(Math.max(-1, Math.min(1, v[off + j])) * k); if (i % 400 === 399 && performance.now() > due) yield 'fill'; }
  } if (!G.boundingSphere) G.computeBoundingSphere();
  const shape = L => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(total > 65535 ? new Uint32Array(L) : new Uint16Array(L), 1)); g.boundingSphere = G.boundingSphere; return g; };
  const K = { id: kit.id, kit, S, glass, pit, part: [], cap: {}, lip: {}, mid: [], hinge: {}, ax: {}, skin }; for (const L of ix) { K.part.push(L.length ? shape(L) : null); const p = at.position.array, c = [0, 0, 0]; let n = 0; for (let i = 0; i < L.length; i += 5) { for (let j = 0; j < 3; j++) c[j] += p[L[i] * 3 + j]; n++; } K.mid.push(mul(c, 1 / (n || 1))); yield 'part'; }
  for (const k of CUTS) if (caps[k]) { for (const s of ['a', 'b']) { K.cap[k + s] = caps[k][s].cap; K.lip[k + s] = lips[k + s].length ? shape(lips[k + s]) : null; } K.hinge[k] = caps[k].hinge; K.ax[k] = caps[k].ax; }
  // 破片の色。貼り絵を小さく写して読む
  createImageBitmap(kit.skin.map.image, { resizeWidth: 64, resizeHeight: 64, resizeQuality: 'medium' }).then(b => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(b, 0, 0); K.tint = q.getImageData(0, 0, 64, 64).data; b.close?.(); }).catch(() => {}); K.uv = i => [gt.array[i * 2] * ut, gt.array[i * 2 + 1] * ut]; K.nor = i => [gn.array[i * 3] * un, gn.array[i * 3 + 1] * un, gn.array[i * 3 + 2] * un]; K.pos = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  return K;
}

/* ---------- 傷んだ外板 ---------- */
/* 弾の穴、煤、裸になった金属、裂け目のまわりの焼け。裏側は塗っていない骨組みの色にする */
const SCAR_HEAD = `uniform vec4 uHit[${NHIT}]; uniform int uHitN; uniform vec4 uTear,uCutA; uniform vec3 uFin; uniform float uHot; uniform vec4 uPit; uniform sampler2D uSpeck; float gBurn,gBare,gHot;
  float speck(vec3 p){ return texture2D(uSpeck,p.xz*.61+p.y*.37).a*.6+texture2D(uSpeck,p.xy*1.37+p.z*.83).a*.4; }
  void scars(){ vec3 p=vOp; if(uPit.y>0.&&p.y>uPit.w&&vMapUv.y<.94){ vec2 k=abs(vec2((p.x-uPit.x)/uPit.y,p.z/uPit.z)); k*=k; if(k.x*k.x*k.x+k.y*k.y<1.) discard; } float n=speck(p),n2=speck(p.yzx*2.7+.3); gBurn=0.; gBare=0.; gHot=0.; float hole=0.;
    for(int i=0;i<${NHIT};i++){ if(i>=uHitN) break; vec4 h=uHit[i]; vec3 d=p-h.xyz; float R=abs(h.w); if(abs(d.x)>R*3.4||abs(d.y)>R*1.7||abs(d.z)>R*1.7) continue; float r=length(d),big=step(0.,h.w); vec3 q=d; q.x*=d.x<0.?.40:1.2;      // 煤は後ろへ流れる
      gBurn=max(gBurn,smoothstep(1.12,.12,length(q)/R+(n-.5)*1.5)*mix(.62,1.,big)); float a=R*mix(.17,.30,big),e=r+(n2-.5)*a*1.5; hole=max(hole,step(e,a)); gBare=max(gBare,smoothstep(a*1.75,a*1.1,e)*mix(1.,.55,big)); gHot=max(gHot,smoothstep(a*1.7,a,e)*big); }
    if(hole>.5) discard;
    float t=9.; if(((p.z<0.&&uTear.x>.5)||(p.z>0.&&uTear.y>.5))&&p.x>uCutA.y) t=abs(abs(p.z)-uCutA.x); if(uTear.z>.5) t=min(t,p.y>uFin.x&&abs(p.z)>=uFin.z?(p.x>uCutA.z&&p.x<uFin.y+.3?p.y-uFin.x:9.):abs(p.x-uCutA.z)); if(uTear.w>.5) t=min(t,abs(p.x-uCutA.w));
    gBurn=max(gBurn,smoothstep(.80,.02,t+(n-.5)*1.25+(n2-.5)*.35)); gBare=max(gBare,smoothstep(.16,.02,t+(n2-.5)*.22)*.8); gHot=max(gHot,smoothstep(.45,.0,t+(n2-.5)*.6));
    if(uPit.y>0.&&vMapUv.y>.94&&p.y<uPit.w+.09&&abs(p.x-uPit.x)<uPit.y+.1&&abs(p.z)<uPit.z+.1) gBurn=max(gBurn,.82); }`;      // 開けた操縦席の床は、深く見えるように暗くする
function scarMat(kit, S) {
  const k = kit.skin, m = skinMat(kit.id, k.map, k.roughnessMap, k.bumpMap), base = m.onBeforeCompile, u = m.userData.scar = { uHit: { value: Array.from({ length: NHIT }, () => new THREE.Vector4(0, 0, 0, 0)) }, uHitN: { value: 0 }, uTear: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutA: { value: new THREE.Vector4(S.w, S.a + (S.as || 0) * S.w, S.t, S.n) }, uFin: { value: new THREE.Vector3(...(S.fin || [99, 0]), ...(S.fin?.[2] ? [] : [0])) }, uHot: { value: 0 }, uPit: { value: new THREE.Vector4(0, 0, 0, 0) }, uSpeck: { value: world.noise } };
  m.onBeforeCompile = s => {
    base(s); Object.assign(s.uniforms, u); const put = (a, b) => { s.fragmentShader = s.fragmentShader.replace(a, b); };
    put('void main() {', SCAR_HEAD + '\nvoid main() {'); put('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nscars();');
    put('#include <color_fragment>', '#include <color_fragment>\n{ vec3 c=diffuseColor.rgb; c=mix(c,vec3(.50,.51,.52),gBare); c=mix(c,vec3(.016,.014,.013),gBurn*.94*(1.-gBare*.55)); if(!gl_FrontFacing){ float rib=step(.86,fract(vOp.x*2.6))+step(.90,fract(vOp.z*2.1)); c=mix(vec3(.030,.034,.020),vec3(.075,.085,.045),min(rib,1.)); } diffuseColor.rgb=c; }');
    put('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.38,gBare),.95,gBurn*(1.-gBare*.6)); metalnessFactor=mix(mix(metalnessFactor,.85,gBare),0.,gBurn*(1.-gBare*.6)); if(!gl_FrontFacing){ roughnessFactor=.85; metalnessFactor=.2; }');
    put('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.24,.035)*uHot*gHot*gHot*3.2;');
  }; m.customProgramCacheKey = () => 'airyscar'; return m;
}

/* ---------- 壊れ方の筋 ---------- */
/* 壊れ方を決める賽。撃墜の間は機体ごとの種(o.fate.seed)から出すので、記録の再生でも同じ所が同じ向きへ壊れる。煙や火花の揺らぎは Math.random のまま
   owner: いま壊している機体、hush: 音も煙も出さずに時間だけを進めている */
let dice = Math.random, owner = null, hush = false;
const roll = (a, b) => a + (b - a) * dice(), way = () => { const z = roll(-1, 1), a = roll(0, 6.283), r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; };
const under = (W, f) => { dice = W.dice; owner = W.c; try { f(); } finally { dice = Math.random; owner = null; } };
const quiet = f => { const keep = bits; hush = true; bits = []; try { f(); } finally { hush = false; bits = keep; } }, heard = () => !hush && mode !== 'review' && mode !== 'clip';
/* 遠くから見る記録では機体を大きく描く(review.js の growPlanes が c.grow 倍にする)。離れた破片・火・傘も同じ倍率にし、機体からの隔たりも、近くでは倍率どおりに広げる */
const big = c => c?.grow > 1 ? c.grow : 1, grown = (c, p) => { const k = big(c); if (k < 1.01) return p; const d = sub(p, seen[c.slot_].pos), l = len(d), R = AIRCRAFT[c.id].len * 3; return l < .01 ? p : mad(p, d, (k - 1) * R * Math.tanh(l / R) / l); };

/* ---------- 飛び散る板 ---------- */
let shards = null; const chips = [];
function shardMesh() {
  if (shards) return shards; const g = new THREE.BufferGeometry(), O = FIFTY ? [[-.55, -.10], [-.36, -.34], [-.20, -.20], [.04, -.42], [.22, -.24], [.50, -.30], [.40, -.04], [.58, .16], [.22, .20], [.10, .44], [-.10, .22], [-.40, .36], [-.34, .10]] : [[-.5, -.22], [-.28, -.5], [.18, -.40], [.52, -.16], [.36, .30], [.02, .50], [-.44, .26]], n = O.length, P = [], N = [], I = [], y = (x, z) => .20 * x * x - .10 * z * z + .06 * x; P.push(0, y(0, 0), 0); N.push(0, 1, 0); for (const [x, z] of O) { P.push(x, y(x, z), z); N.push(...norm([-.4 * x - .06, 1, .2 * z])); } for (let i = 0; i < n; i++) I.push(0, 1 + (i + 1) % n, 1 + i);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const m = airy(new THREE.MeshStandardMaterial({ roughness: .42, metalness: .45, side: THREE.DoubleSide }), { key: 'shard', edit: s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(!gl_FrontFacing && vColor.b<1.2) diffuseColor.rgb=vec3(.10,.105,.075);'); } });      // 裏は下地の色。明るい氷のかけらだけは裏も白い
  shards = new THREE.InstancedMesh(g, m, NSHARD); shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shards.setColorAt(0, new THREE.Color(1, 1, 1)); shards.instanceColor.setUsage(THREE.DynamicDrawUsage); shards.frustumCulled = false; shards.castShadow = shards.receiveShadow = false; shards.count = 0; scene.add(shards); return shards;
}
/* 板を1枚。size は長い辺の m、col は塗装の色 */
function shard(p, v, size, col, hot) { shardMesh(); const c = { p, v, s: [size, size * roll(.6, 1.1), size * roll(.28, .85)], q: new THREE.Quaternion().set(...way(), roll(-1, 1)).normalize(), ax: new THREE.Vector3(...way()), w: roll(7, 24), k: roll(.8, 1.5) * G0 / (roll(15, 27) ** 2), t: 0, life: roll(5, 9), col, hot: hot || 0, e: 0, own: owner }; if (chips.length < NSHARD) chips.push(c); else chips[Math.random() * NSHARD | 0] = c; }
const DQ = new THREE.Quaternion(), QV = new THREE.Vector3(), QS = new THREE.Vector3(), QM = new THREE.Matrix4(), QC = new THREE.Color();
function flyChips(dt, only) {
  for (let i = chips.length - 1; i >= 0; i--) {
    const c = chips[i]; if (only && c.own !== only) continue; c.t += dt; const V = len(c.v), d = Math.exp(-c.k * V * dt); c.v = [c.v[0] * d, c.v[1] * d - G0 * dt, c.v[2] * d]; if (V < 60) { c.v[0] += Math.sin(c.t * 3.1 + c.w) * 9 * dt; c.v[2] += Math.cos(c.t * 2.6 + c.w) * 9 * dt; } c.p = mad(c.p, c.v, dt); c.q.multiply(DQ.setFromAxisAngle(c.ax, c.w * dt)); c.w *= Math.exp(-.12 * dt);
    if (c.hot && !hush && (c.e -= dt) < 0 && c.t < c.hot) { c.e = .04; const k = big(c.own); bit({ boom: 1, p: grown(c.own, c.p), v: mul(c.v, .1), r: .45 * k, grow: 1.6 * k, life: .9, f0: 24, f1: 35, fire: 0, rot: rand(0, 6.28), spin: 0, col: [.08, .075, .07], a: .5 * (1 - c.t / c.hot), drag: 1.5 }); }
    if (c.t > c.life || c.p[1] < groundAt(c.p[0], c.p[2])) { if (!hush && c.t < c.life && len(sub(c.p, view.pos)) < 900) splashAt(c.p, groundAt(c.p[0], c.p[2]) < 1, .6); chips.splice(i, 1); }
  }
}
function drawChips() {
  if (!shards) return; const n = shards.count = chips.length; if (!n) { shards.visible = false; return; } shards.visible = true;
  for (let i = 0; i < n; i++) { const c = chips[i], k = Math.min(1, (c.life - c.t) * 2) * big(c.own); QM.compose(QV.fromArray(grown(c.own, c.p)), c.q, QS.set(c.s[0] * k, c.s[1] * k, c.s[2] * k)); shards.setMatrixAt(i, QM); shards.setColorAt(i, QC.setRGB(c.col[0], c.col[1], c.col[2])); } shards.instanceMatrix.needsUpdate = shards.instanceColor.needsUpdate = true;
}
/* 貼り絵の色。uv は 0..1 */
function tintAt(K, uv, coat) { const T = coat?.tint || K?.tint; if (!T) return [.4, .4, .4]; const i = (clamp(uv[1] * 64 | 0, 0, 63) * 64 + clamp(uv[0] * 64 | 0, 0, 63)) * 4, l = v => Math.pow(v / 255, 2.2); return [l(T[i]), l(T[i + 1]), l(T[i + 2])]; }
/* 当たった所にいちばん近い外板の点 */
function skinAt(K, q, coat) { let best = null, top = 4; const k0 = Math.floor(q[0] * 2); for (let k = k0 - 1; k <= k0 + 1; k++) { const L = K.skin[k]; if (L) for (let i = 0; i < L.length; i += 4) { const a = L[i] - q[0], b = L[i + 1] - q[1], c = L[i + 2] - q[2], d = a * a + b * b + c * c; if (d < top) { top = d; best = L[i + 3]; } } } return best === null ? null : { p: K.pos(best), n: K.nor(best), c: tintAt(K, K.uv(best), coat) }; }

/* ---------- 準備 ---------- */
const plans = new Map(), jobs = []; let warmed = false, keeper = null;      // keeper: 傷の材質の手順(シェーダー)が捨てられないように1つ残しておく
/* 型の下ごしらえを頼む。何度呼んでもよい。まだ出ていない型(次の組の機体)は、いまいる機体の用意が全部済んでから進む */
function prep(kit) { if (!kit || plans.has(kit) || !(SNAP[kit.id] || kit.snap)) return; plans.set(kit, null); jobs.push({ kit, run: carve(kit) }); }
const plan = kit => plans.get(kit) || null, warmQ = [], here = k => { for (const s in craft) if (s !== 'star' && craft[s]?.kit === k) return true; return false; };      // star は表紙だけの機体(front.js)。壊れないので、壊れた形は用意しない
const meshesOf = K => [...K.part, ...Object.values(K.lip)].map(g => [g, 0]).concat(K.glass.map(g => [g !== K.kit.geo.glass && g, K.kit.glass]), Object.values(K.cap).map(g => [g, 1])).filter(q => q[0]);
/* 手放した型の下ごしらえも捨てる */
const forget = kit => { plans.delete(kit); const i = jobs.findIndex(j => j.kit === kit); if (i >= 0) jobs.splice(i, 1); };
/* 舞台を降りた型の形を GPU から下ろす。また出てきた時に送り直す */
function rest(kit) { const K = plans.get(kit); if (K?.sent) { K.sent = 0; for (const [g] of meshesOf(K)) g.dispose(); } }
/* 傷の材質の見本。自分の機体が替わったら、貼り絵だけを差し替える */
const model = k => { if (!keeper) keeper = scarMat(k, SNAP[k.id]); else if (keeper.map !== k.skin.map) for (const n of ['map', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap']) keeper[n] = k.skin[n]; return keeper; };
function work(j, ms) { const t = performance.now(); due = t + ms; do { const r = j.run.next(); if (r.done) { plans.set(j.kit, r.value); jobs.splice(jobs.indexOf(j), 1); break; } } while (performance.now() - t < ms); }
/* 出撃の最中に初めて要る材質(年の字、撃墜の星、落下傘、傷、破片)。表紙のうちに、見えない大きさの三角で1度描いてシェーダーを作っておく。1回に1つ */
let early = null;
function first() {
  if (!early) early = [...FIRST]; if (!early.length || !craft.me) return false; const m = early.shift()(); if (!m) return true; show(tri_(), m); return true;
}
const FIRST = [() => wordMat(.95)[0], () => starSkin(), () => BAIL.stuff(), () => SNAP[craft.me.kit.id] && model(craft.me.kit), () => seeShards()];
const tri_ = () => { const g = new THREE.BufferGeometry(); for (const [n, k, L] of [['position', 3, [0, 0, 0, 1, 0, 0, 0, 1, 0]], ['normal', 3, [0, 0, 1, 0, 0, 1, 0, 0, 1]], ['uv', 2, [0, 0, 1, 0, 0, 1]], ['color', 3, [1, 1, 1, 1, 1, 1, 1, 1, 1]]]) g.setAttribute(n, new THREE.Float32BufferAttribute(L, k)); return g; };
/* 上の材質と、人や傘の見本を、まとめて渡す。土地が替わると光の数え方が変わって作り直しになるので、war.js が出撃のたびに暗いうちに描く */
const samples = () => { seeShards(); return [...FIRST.map(f => f()).filter(Boolean).map(m => [tri_(), m]), ...BAIL.all()]; };
/* 次に出そうな型の絵。強化の札を選んでいて時間がほとんど止まっている間に、1回に1枚ずつ GPU へ送る。現れた瞬間にまとめて送ると、そこで画面が引っ掛かる */
const sendQ = [], send = k => { for (const t of [k.skin.map, k.skin.roughnessMap, k.skin.bumpMap]) if (t) sendQ.push(t); };
function seeShards() { if (warmed) return; warmed = true; shardMesh(); shards.count = 1; shards.visible = true; shards.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)); }
function show(g, m) { warmer?.removeFromParent(); warmer = new THREE.Mesh(g, m); warmer.frustumCulled = false; warmer.scale.setScalar(1e-5); warmer.position.fromArray(view.pos); scene.add(warmer); }
/* 1フレームに ms ミリ秒まで進める */
function idle(ms = 1.5) {
  if (first() || STANCE.soon() || HALO.warm(6)) return; if (RU.pick && sendQ.length) return void renderer.initTexture(sendQ.shift()); if (mode === 'menu') sendQ.length = 0;
  for (const s in craft) if (s !== 'star' && craft[s] && !plans.has(craft[s].kit)) prep(craft[s].kit); const j = jobs.find(j => here(j.kit)); if (j) return work(j, ms);
  for (const s in craft) { const K = s !== 'star' && craft[s] && plans.get(craft[s].kit); if (K && !K.sent) { K.sent = 1; warmQ.push(...meshesOf(K)); } }
  // 壊れた姿の部品も、隠したまま先に並べておく。撃墜の瞬間は表に出すだけ
  if ((mode === 'fight' || mode === 'review') && !warmQ.length && fight) for (const o of fight.all) { const c = craft[o.slot]; if (c && (mode === 'review' ? o.fate : o.alive) && !c.hulk && plans.get(c.kit)) { bodyOf(c); return; } }
  // できた形を1つずつ、見えない大きさで1度描いて GPU へ送っておく
  if (warmer) { warmer.removeFromParent(); warmer = null; } if (!warmQ.length && craft.me && craft.foe) warmQ.push(...BAIL.stock()); const q = warmQ.shift(); if (!q) { if (jobs.length) work(jobs[0], ms); return; } if (craft.me) { show(q[0], q[1]?.isMaterial ? q[1] : q[1] ? armPaint() : model(craft.me.kit)); seeShards(); }
}
let warmer = null;
/* 今すぐ要る時は残りを一気に済ませる */
function rush(kit) { prep(kit); const i = jobs.findIndex(j => j.kit === kit); if (i >= 0) { let r; due = Infinity; do r = jobs[i].run.next(); while (!r.done); plans.set(kit, r.value); jobs.splice(i, 1); } return plan(kit); }

/* ---------- 1機ぶんの傷 ---------- */
const hurt = new Set(), pieces = [];
const scarFor = c => { if (!c.scar) { c.scar = lineUp(scarMat(c.kit, SNAP[c.id] || c.kit.snap), c); hurt.add(c); } return c.scar; };
const skinned = c => [c.main, ...Object.values(c.parts).map(p => p.h.children[0])];
function dressScar(c) { const m = scarFor(c); for (const q of skinned(c)) if (q && q.material === skinOf(c)) q.material = m; }
/* 壊れた胴体に入れ替える。部品ごとの網を機体の中へ並べる */
function bodyOf(c) {
  if (c.hulk) return c.hulk; const K = rush(c.kit); if (!K) return null; const m = scarFor(c), g = new THREE.Group(), part = K.part.map(q => { if (!q) return null; const o = new THREE.Mesh(q, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; }), edge = {};
  for (const k in K.cap) if (k.endsWith('a')) { const L = [new THREE.Mesh(K.cap[k], armPaint())]; if (K.lip[k]) L.push(new THREE.Mesh(K.lip[k], m)); for (const o of L) { o.castShadow = o.receiveShadow = true; o.visible = false; g.add(o); } edge[k.slice(0, -1)] = L; }
  const glass = K.glass.map(q => { if (!q) return null; const o = new THREE.Mesh(q, c.kit.glass); o.renderOrder = 2; g.add(o); return o; });      // 0 は風防の正面、1 からは天蓋
  g.visible = false; c.root.add(g); hurt.add(c); return c.hulk = { K, g, part, glass, edge, gone: {}, hid: [], q: new THREE.Quaternion(), w: [0, 0, 0], fires: [] };
}
/* 部品 k を機体から外して、独りで飛ぶ破片にする */
/* 翼 k に吊ってあるレールとミサイル。切れ目より内側のパイロンや胴に付いた分は残る */
const armsOn = (c, k) => { const w = (SNAP[c.id] || c.kit.snap).w, B = c.arms.both[k === 'wingR' ? 0 : 1]; return c.arms.spots.flatMap(([z, d], j) => z + (d > 0 ? 0 : d < 0 ? .16 : -.16) > w ? B.slice(j * 2, j * 2 + 2) : []); };
/* 壊れた姿を表に出す */
const showHulk = c => { c.main.visible = false; if (c.pane) c.pane.visible = false; c.hulk.g.visible = true; };
const NODES = { wingL: /^ail.*L$/, wingR: /^ail.*R$/, tail: /^(rudder|elev|stab)/, nose: /^prop$/ };
function sever(c, k, opt = {}) {
  const B = bodyOf(c); if (!B || B.gone[k] || !B.part[OF[k]] || !B.K.cap[k + 'b']) return null; const K = B.K, m = c.scar, g = new THREE.Group(), mid = K.mid[OF[k]], put = (geo, mat, at) => { const o = new THREE.Mesh(geo, mat); o.position.set(-mid[0] + (at ? at.x : 0), -mid[1] + (at ? at.y : 0), -mid[2] + (at ? at.z : 0)); o.castShadow = mat !== c.kit.glass; o.receiveShadow = o.castShadow; g.add(o); return o; };
  B.gone[k] = 1; showHulk(c); B.part[OF[k]].visible = false; for (const o of B.edge[k] || []) o.visible = true; const T = m.userData.scar.uTear.value; if (k === 'wingL') T.x = 1; if (k === 'wingR') T.y = 1; if (k === 'tail') T.z = 1; if (k === 'nose') T.w = 1;
  put(K.part[OF[k]], m); put(K.cap[k + 'b'], armPaint()); if (K.lip[k + 'b']) put(K.lip[k + 'b'], m); const hide = o => { if (o && o.visible) { o.visible = false; B.hid.push(o); return true; } return false; };
  for (const n in c.parts) if (NODES[k].test(n) && hide(c.parts[n].h)) put(c.kit.geo[n], m); if (k === 'nose') for (const n of ['prop']) { const o = c.root.children.find(q => q.userData.node === n); if (hide(o)) put(c.kit.geo[n], m); }
  if (c.arms && k[0] === 'w') for (const o of armsOn(c, k)) if (c.arms.g.visible && hide(o)) put(o.geometry, o.material, o.position);
  if (c.discs && k[0] === 'w') for (const d of c.root.children.slice()) if (d.material?.uniforms?.uN && d.position.z * (k === 'wingR' ? 1 : -1) > K.S.w && hide(d)) { const o = new THREE.Mesh(d.geometry, d.material); o.position.set(d.position.x - mid[0], d.position.y - mid[1], d.position.z - mid[2]); o.rotation.copy(d.rotation); o.renderOrder = 3; g.add(o); }
  const S = K.S, front = c.look?.eye && c.look.eye[0] > S.n; if (k === 'nose') { const d = c.root.children.find(q => q.material?.uniforms?.uN); if (d && hide(d)) { const o = new THREE.Mesh(d.geometry, d.material); o.position.set(d.position.x - mid[0], d.position.y - mid[1], d.position.z - mid[2]); o.rotation.copy(d.rotation); o.renderOrder = 3; g.add(o); } if (front) { if (c.marks) { c.marks.position.set(-mid[0], -mid[1], -mid[2]); g.add(c.marks); } for (const o of [CREW, BACK, LID, LID + 1].map(i => B.part[i]).concat(B.glass)) if (o && o.visible) { o.visible = false; const q = put(o.geometry, o.material); if (o.renderOrder) q.renderOrder = 2; } } }
  c.root.updateMatrixWorld(true); const p = c.root.localToWorld(QV.set(...mid)).toArray(); g.position.fromArray(p); g.quaternion.setFromRotationMatrix(QM.extractRotation(c.root.matrixWorld)); scene.add(g);
  const q = { g, k, c, slot: c.slot_, p, v: [0, 0, 0], q: g.quaternion, w: [0, 0, 0], vt: 60, t: 0, e: 0, span: k[0] === 'w' ? Math.abs(mid[2]) : 1.5, mid, ...opt }; pieces.push(q); if (pieces.length > MAXP) drop(pieces[0]); return q;
}
function drop(q) { const i = pieces.indexOf(q); if (i >= 0) pieces.splice(i, 1); q.g.removeFromParent(); q.dead = 1; }
/* 席が空になった時。体と座席を隠し、操縦席の穴を開ける。q: 折れた機首の中にいた時の、その破片 */
function vacate(c, k, q) { const B = c.hulk; if (!B) return; const o = (q ? q.g : B.g).children.find(o => o.geometry === B.K.part[k ? BACK : CREW]); if (o) o.visible = false; if (B.K.pit) scarFor(c).userData.scar.uPit.value.set(...B.K.pit); }
/* 動翼が1枚もげる */
function shed(c, n, v) {
  const p = c.parts[n]; if (!p || !p.h.visible) return; const geo = c.kit.geo[n]; if (!geo.boundingBox) geo.computeBoundingBox(); const mid = geo.boundingBox.getCenter(new THREE.Vector3()), g = new THREE.Group(), o = new THREE.Mesh(geo, scarFor(c)); o.position.copy(mid).negate(); o.castShadow = true; g.add(o); c.root.updateMatrixWorld(true); const at = c.root.localToWorld(mid.clone()).toArray(); p.h.visible = false; (c.lost || (c.lost = [])).push(p.h); g.position.fromArray(at); g.quaternion.copy(c.root.quaternion); scene.add(g); hurt.add(c);
  pieces.push({ g, k: 'flap', c, p: at, v: add(v, mul(anyDir(), 8)), q: g.quaternion, w: [rand(-6, 6), rand(-6, 6), rand(-16, 16)], vt: 24, t: 0, e: 0, span: 1 }); if (pieces.length > MAXP) drop(pieces[0]);
}

/* ---------- 火と煙 ---------- */
const flameAt = (p, v, r, a = .95) => boom(p, v, r, { grow: r * 1.25, life: rand(.16, .38), f0: rand(5, 9), f1: 21, fire: 1.45, a, drag: 1.4 });
const sootAt = (p, v, r, a = .85, g = rand(.03, .055)) => boom(p, v, r, { grow: r * rand(4.5, 7), life: rand(2.2, 3.3), f0: rand(20, 27), fire: 0, col: [g, g, g * 1.04], a, drag: 1.5 });
const hazeAt = (p, v, r, a = .6, g = rand(.05, .075)) => bit({ p, v, r, grow: r * 2.7, life: rand(1.3, 1.9), col: [g, g, g * 1.03], a, drag: 1.5, spin: rand(-.3, .3) });      // 粒の間を埋めて、煙をひとつながりに見せる柔らかい煙
const mistAt = (p, v, r, a = .30) => bit({ p, v, r, grow: r * 6, life: rand(.5, 1.1), col: [.86, .88, .90], a, drag: 2.6 });
/* 1950年代編の煙。粒の大きさと置き場所と流れ方をばらす。同じ大きさで並べると、後ろから見た時に節のある虫のように見える */
const ragged = (p, v, r, k, gap) => { const z = rand(.55, 1.45), side = mul(anyDir(), r * rand(.1, .9)); sootAt(add(p, side), add(mul(v, rand(.03, .19)), add(mul(anyDir(), rand(1.5, 5)), mul(side, 1.2))), 1.4 * r * z, k * rand(.62, .9)); hazeAt(add(mad(p, v, -gap * Math.random()), mul(anyDir(), r * rand(.2, 1.1))), add(mul(v, rand(.04, .16)), mul(anyDir(), rand(1, 4))), r * rand(1.4, 3), .6 * k); };
const world_ = (g, q) => g.localToWorld(QV.set(q[0], q[1], q[2])).toArray();
/* 火元。g の中の点 at から出る。c: 持ち主の機体。kind: fire 炎と黒煙 / smoke 煙だけ / fuel 燃料の霧 */
function burnAt(g, F, v, dt, c) {
  F.t = (F.t || 0) + dt; if (hush || F.life && F.t > F.life) return; F.e = (F.e || 0) - dt; if (F.e > 0 || !dt) return; const gap = F.gap || (few ? .034 : .026), n = Math.min(4, 1 + Math.floor(-F.e / gap)), r = F.r * big(c), p = grown(c, world_(g, F.at)), k = F.life ? clamp((F.life - F.t) / .8, 0, 1) : 1, late = -F.e; F.e = Math.max(0, F.e + n * gap);
  for (let i = 0; i < n; i++) {               // 1コマが長い時は、通ってきた間に数を分けて置く。コマの速さで煙が途切れないように。炎は、描く前に1コマぶん前へ動くので、その分を引いておく
    const back = mad(p, v, -Math.min(dt, Math.max(0, late - i * gap)) - gap * .2 * Math.random()); if (F.kind === 'fuel') { for (let q = 0; q < 2; q++) mistAt(mad(back, v, -gap * q * .5), mul(v, .55), rand(.28, .50) * r, .26 * k); continue; } if (FIFTY) ragged(back, v, r, k, gap); else { sootAt(back, add(mul(v, .10), mul(anyDir(), 2.2)), 1.5 * r, .85 * k); hazeAt(mad(back, v, -.5 * gap), mul(v, .10), 2.2 * r, .7 * k); } if (F.kind !== 'fire') continue;
    if (!i) boom(mad(p, v, -dt - .001), v.slice(), rand(.5, .85) * r, { grow: .5 * r, life: .075, f0: rand(5, 9), f1: 19, fire: 1.6, a: .95 * k, drag: 0 });      // 火元に張り付いている炎
    flameAt(mad(i ? back : p, v, -rand(.002, .016) - .80 * dt), add(mul(v, .80), mul(anyDir(), 3)), rand(.7, 1.25) * r); if (F.long) flameAt(mad(i ? back : p, v, -rand(.018, .045) - .72 * dt), add(mul(v, .72), mul(anyDir(), 4)), rand(1.3, 2.3) * r);
  }
}

/* ---------- 撃墜 ---------- */
/* o.fate に残すのは、撃墜の時刻・壊れ方・折れる側・賽の種・脱出の時刻(jump)。F: 記録の再生では、その控えを渡して同じ壊れ方をさせる */
function kill(o, F) {
  const c = craft[o.slot]; if (!c || o.sunk) return false; const B = bodyOf(c); if (!B) return false; const again = !!F, f = o.fit; c.slot_ = o.slot; o.popped = 1;
  if (!F) { let why = o.why || 'blast'; if (why === 'msl') why = Math.min(f.wingL, f.wingR) < .25 ? 'wing' : f.tail < .25 ? 'tail' : f.engine < .3 && Math.random() < .5 ? 'engine' : 'blast'; F = o.fate = { now: fight.now, why, side: f.wingL < f.wingR ? 'wingL' : f.wingR < f.wingL ? 'wingR' : Math.random() < .5 ? 'wingL' : 'wingR', seed: Math.random() * 1e9 | 0 }; }
  const S = B.K.S, { why, side } = F, s = side === 'wingR' ? 1 : -1, E = o.p.hull.eng, tank = [clamp((E[0] + E[1]) / 2, S.t + .4, 9), o.p.hull.body[2], 0], W = o.wreck = c.wreck = { o, c, B, F, again, why, side, s, t: 0, at: [], fires: [], V: mul(o.f, o.V), p0: o.pos, tank, root: B.K.hinge[side] || [0, 0, s * 2], dice: seeded(F.seed) };
  showHulk(c); dressScar(c); under(W, () => o.ward && !(S.light || o.type === 'mig19') ? heavyKill(W) : script(W)); return true;
}
/* 爆発。遠くから見る記録では、機体の倍率に合わせて大きくする */
const swollen = c => big(c) ** .8, bang = (c, p, v, k) => { if (!hush) blast(grown(c, p), v, k * swollen(c)); }, pop = (c, p, v, k) => { if (!hush) burstAt(grown(c, p), v, k * swollen(c)); };
/* どう壊れるかの筋書き。[秒, すること] の並びで、秒は撃墜からの時間 */
function script(W) {
  const { o, c, B, why, side, s, V, at, tank, root } = W, S = B.K.S, E = o.p.hull.eng, ey = tank[1], v = vis(o), off = s > 0 ? 'wingL' : 'wingR', fire = (p, r, kind, life, long) => W.fires.push({ at: p, r: mine ? r * .5 : r, kind, life, long, gap: mine ? clamp(1.3 * r / Math.max(60, o.V), .0045, .026) : 0 }), J = o.p.engine !== 'prop' ? LOOK[o.type].jets : [], j = J[J.length > 1 && s < 0 ? 1 : 0], hot = x => j ? [x, j[1], j[2]] : [x, ey, 0], mine = FIFTY && o === fight.me,      // mine: 1950年代の編で自分が落ちる時は横から近くで見るので、初めの玉を小さくして機体を見せる。hot: 発動機の通っている所。双発は折れる翼の側
    rootAt = () => local(vis(o), root);
  if (why === 'wing') {                       // 翼が付け根から跳ね上がって折れ、切り口から燃料が燃える
    fold(W, side, .22); pop(c, rootAt(), V, mine ? .26 : .5); panels(c, o, side, few ? 4 : 9, V); fire(root, 1, 'fire', 0, 1); if (dice() < .4) at.push([roll(1.5, 2.3), () => { snap(W, off); pop(c, local(vis(o), B.K.hinge[off]), mul(o.f, o.V), .7); }]); B.w = [s * roll(5.5, 7.5) - (s < 0 ? 2.4 : 0), roll(-.4, .4), roll(-.5, .5)];
  } else if (why === 'tail') {                // 尾部が曲がって離れ、残りは前へつんのめる
    fold(W, 'tail', .16); pop(c, local(v, B.K.hinge.tail), V, mine ? .26 : .5); panels(c, o, 'tail', few ? 4 : 8, V); fire(S.eng ? hot(S.t + .3) : [S.t + .3, ey, 0], 1, S.eng ? 'fire' : 'smoke', 0); at.push([roll(1.3, 2.1), () => { snap(W, side); pop(c, rootAt(), mul(o.f, o.V), .6); }]); B.w = [roll(-1.5, .5), roll(-.7, .7), -roll(2.6, 3.6)];
  } else if (why === 'crash' || why === 'blast') {      // 胴がいくつにも割れる
    bang(c, local(v, tank), V, why === 'crash' ? 1.15 : .95); snap(W, 'nose'); snap(W, side); if (why === 'crash' || dice() < .75) snap(W, 'tail'); if (why === 'crash') snap(W, off); panels(c, o, 'body', few ? 12 : 30, V, 1.5); fire(tank, 1.05, 'fire', 0, 1); B.w = [roll(-4, 4), roll(-1.6, 1.6), roll(-3.4, 3.4)];
  } else if (why === 'pilot') {               // 機体は無傷に近いまま、ゆっくり裏返って落ちる
    if (!hush) glassBurst(c, o, V); fire(hot(E[0]), .5, 'smoke', 0); B.w = [roll(-.3, .3), 0, 0];
  } else {                                    // 長い炎を引いて落ち、後で折れる
    pop(c, local(v, tank), V, mine ? .3 : .75); panels(c, o, 'body', few ? 3 : 7, V); fire(hot(lerp(E[0], E[1], .3)), 1.25, 'fire', 0, 1); fire(root.map((k, i) => i === 2 ? k * .55 : k), .7, 'fire', 0); const T = roll(2.3, 3.2); at.push([T, () => { const p = local(vis(o), tank), U = mul(o.f, o.V); bang(c, p, U, .8); snap(W, dice() < .5 ? 'tail' : side); if (dice() < .6) snap(W, side); panels(c, o, 'body', few ? 6 : 14, U, 1.2); B.w = [roll(-3, 3), roll(-1, 1), roll(-2.6, 2.6)]; view.shake = Math.max(view.shake, .3 * loud(o.pos)); boomSnd(p, .9); }]); W.late = T; W.level = 1; W.roll = 0; B.w = [0, 0, 0];
  }
  if (BAIL.seated(o)) BAIL.plan(o); else if (why !== 'blast' || dice() < .6) BAIL.crew(o, 2); const at_ = W.level ? hot(tank[0]) : tank; spots(c, [...at_, 1.5]); if (why !== 'pilot') spots(c, [at_[0] - 1, at_[1] + .3, at_[2] + .3, 1.2]); c.scar.userData.scar.uHot.value = why === 'pilot' ? 0 : 1;
  if (!heard()) return; const q = loud(o.pos), k = why === 'pilot' ? .3 : why === 'blast' || why === 'crash' ? 1 : .75; view.shake = o === fight.me ? 1 : Math.max(view.shake, .4 * q); shot(420, 1.2, 2.2 * q * k, 'lowpass'); shot(120, 1.9, 3.6 * q * k, 'lowpass'); if ((why === 'wing' || why === 'tail') && !sndHas('fx2', 'rip')) shot(900, .28, 1.6 * q);
}
/* 付け根を軸に折れ曲がってから離れる。T 秒かけて曲がる */
function fold(W, k, T) {
  const { B, c } = W, q = sever(c, k, { hold: { T, t: 0 } }); if (!q) return; q.hinge = B.K.hinge[k]; q.ax = k === 'tail' ? [0, 0, 1] : [k === 'wingR' ? -1 : 1, 0, 0]; q.top = k === 'tail' ? roll(.35, .6) : roll(.9, 1.35); W.last = q; loose(W, q, k); }
const ripAt = (p, v) => { if (heard()) snd('rip', { at: p, v }); };
function snap(W, k) { const q = sever(W.c, k); if (q && W.t > .1) ripAt(vis(W.o).pos, .9); if (q) { W.last = q; loose(W, q, k); } return q; }
/* 離れる時の速さと回り方、破片から出る煙 */
function loose(W, q, k) {
  const { o } = W, U = mul(o.f, o.V), v = vis(o), out = k === 'wingR' ? v.r : k === 'wingL' ? mul(v.r, -1) : k === 'tail' ? mul(v.n, -1) : v.n; q.v = add(U, add(mul(out, roll(4, 11)), add(mul(v.u, k === 'nose' ? roll(-3, 3) : roll(7, 15)), mul(way(), 3)))); const wing = k[0] === 'w'; q.wing = wing;
  if (wing) { q.vt = 46; q.w = [roll(-3, 3), roll(-2.5, 2.5), (dice() < .5 ? -1 : 1) * roll(7, 11)]; q.fires = [{ at: sub(W.B.K.hinge[k], q.mid), r: .30, kind: dice() < .5 ? 'fire' : 'smoke', life: roll(1.4, 3.0) }]; }
  else if (k === 'tail') { q.vt = 62; q.w = [roll(-2, 2), roll(-3, 3), roll(2, 5)]; q.fires = [{ at: sub(W.B.K.hinge.tail, q.mid), r: .6, kind: 'smoke', life: 3.5 }]; } else { q.vt = 105; q.w = [roll(-3, 3), roll(-1.4, 1.4), roll(-4, 4)]; q.fires = [{ at: [W.B.K.S.n - q.mid[0], -q.mid[1], 0], r: .6, kind: dice() < .5 ? 'fire' : 'smoke', life: 3 }]; }
}
/* 小さめの爆発。burst は missile.js にあるので名を分けた */
function burstAt(p, v, k) { const far = len(sub(p, view.pos)); bit({ p, v: mul(v, .9), r: Math.max(2 * k, far * .009), grow: Math.max(5 * k, far * .022), life: .10, col: [1, .84, .58], a: calm.matches ? .35 : 1, glow: 1 }); boom(p, mul(v, .74), 12 * k, { life: 1.9 }); boom(mad(p, anyDir(), 3 * k), mul(v, .62), 9 * k, { life: 1.6, wait: .05 }); for (let i = 0; i < 5; i++) mistAt(p, add(mul(v, .7), mul(anyDir(), 14)), 1.4 * k, .4); for (let i = 0; i < (few ? 8 : 18); i++) bit({ line: 1, p, v: mad(mul(v, .85), anyDir(), rand(20, 80)), r: .09, life: rand(.3, 1.1), col: [1, .66, .28], a: 1, fall: 9.8, drag: .7 }); }
/* 外板のかけらを散らす。where: 翼や尾部のまわり、または胴 */
function panels(c, o, where, n, V, k = 1) {
  const K = plan(c.kit), S = K.S, H = o.p.hull, v = vis(o); for (let i = 0; i < n; i++) { const at = where === 'wingL' || where === 'wingR' ? [roll(H.wing[2], H.wing[0] - 1), H.wing[5], (where === 'wingR' ? 1 : -1) * (S.w + roll(-.6, .8))] : where === 'tail' ? [S.t + roll(-.6, .6), roll(-.5, .6), roll(-.6, .6)] : [roll(H.body[0], H.body[1]), roll(-.6, .7), roll(-1, 1)], q = skinAt(K, at, c.coat), p = local(v, q ? q.p : at), out = norm(add(mul(sub(p, v.pos), .25), way())); shard(p, add(mul(V, roll(.86, 1)), mul(out, roll(5, 34) * k)), roll(.25, 1.0) * k ** .5, q ? q.c : [.4, .4, .4], dice() < .35 ? roll(.6, 1.8) : 0); }
}
function glassBurst(c, o, V) { const E = c.look.eye || [0, .6], v = vis(o); for (let i = 0; i < (few ? 6 : 14); i++) bit({ line: 1, p: local(v, [E[0] + rand(-.4, .8), E[1] + rand(-.1, .3), rand(-.35, .35)]), v: add(mul(V, .8), mul(anyDir(), rand(8, 30))), r: .05, life: rand(.3, .8), col: [.8, .9, 1], a: .9, fall: 9.8, drag: 1 }); mistAt(local(v, [E[0], E[1], 0]), mul(V, .7), .6, .5); }

/* ばらの部品を1つ飛ばす。L = [[形, 材質], …]、mid: その真ん中(機体や座席の座標)、from: 今ある所の入れ物、off: その中での原点のずれ */
function toss(c, L, mid, from, off, v, vt = 30, w = [rand(-3, 3), rand(-3, 3), rand(5, 11)]) {
  const g = new THREE.Group(); for (const [geo, mat] of L) { const o = new THREE.Mesh(geo, mat); o.position.set(-mid[0], -mid[1], -mid[2]); if (mat === c.kit.glass) o.renderOrder = 2; else o.castShadow = o.receiveShadow = true; g.add(o); } from.updateMatrixWorld(true); const p = from.localToWorld(QV.set(...(off ? sub(mid, off) : mid))).toArray(); g.position.fromArray(p); g.quaternion.copy(from.quaternion); scene.add(g);
  const q = { g, k: 'flap', c, p, v, q: g.quaternion, w, vt, t: 0, e: 0, span: 1 }; pieces.push(q); if (pieces.length > MAXP) drop(pieces[0]); return q;
}
/* 天蓋 j を枠ごと飛ばす。q: 機首が折れていれば、その破片 */
function lidOff(c, q, j, v, w) {
  const { K, g } = c.hulk, L = [K.part[LID + j], K.glass[1 + j]].map(o => o && (q ? q.g : g).children.find(m => m.geometry === o && m.visible)).filter(Boolean); if (!L.length) return; for (const o of L) o.visible = false; const B = (K.glass[1 + j] || K.kit.geo.glass); if (!B.boundingBox) B.computeBoundingBox(); toss(c, L.map(o => [o.geometry, o.material]), B.boundingBox.getCenter(new THREE.Vector3()).toArray(), q ? q.g : c.root, q ? q.mid : null, v, 27, w);
}
/* 録音があれば録音で、なければ合成の低い音で */
const boomSnd = (p, v) => { if (!heard()) return; if (sndHas('fx', 'boom1')) sndBoom(p, v); else shot(130, 1.6, 3 * v * loud(p), 'lowpass'); };
/* 海か地面にぶつかった時。水柱・冠・泡、陸なら土煙と火柱 */
function impact(o) {
  const y = Math.max(0, groundAt(o.pos[0], o.pos[2])), wet = groundAt(o.pos[0], o.pos[2]) < 1, c = craft[o.slot], k = (o.ward ? 1.9 : 1) * Math.min(2.4, big(c) ** .5), p = [o.pos[0], y + .6, o.pos[2]], n = few ? .5 : 1, far = len(sub(p, view.pos)), H = mul(horiz(o.f), Math.min(20, o.V * .12)), q = loud(p);
  bit({ p, v: [0, 4, 0], r: Math.max(7 * k, far * .012), grow: Math.max(18 * k, far * .03), life: .15, col: [1, .84, .58], a: 1, glow: 1 }); bit({ ring: 1, p: add(p, [0, 2, 0]), v: [0, 0, 0], r: 5, grow: 170 * k, life: .6, a: .8, drag: 0 });
  if (wet) {
    boom(add(p, [0, 4 * k, 0]), [H[0] * .3, 10, H[2] * .3], 13 * k, { life: 2.0, a: .9 });
    for (let i = 0; i < 26 * n; i++) { const a = rand(0, 6.28), r = rand(0, 3.5) * k; bit({ p: add(p, [Math.cos(a) * r, 0, Math.sin(a) * r]), v: [H[0] * .35 + Math.cos(a) * rand(0, 5), rand(16, 44) * Math.sqrt(k), H[2] * .35 + Math.sin(a) * rand(0, 5)], r: rand(1.6, 3) * k, grow: rand(5, 10) * k, life: rand(2.0, 3.6), col: [.62, .67, .70], a: .82, fall: 11, drag: .35 }); }
    for (let i = 0; i < 26 * n; i++) { const a = i / 26 / n * 6.28 + rand(-.1, .1), s = rand(13, 26) * Math.sqrt(k); bit({ p, v: [Math.cos(a) * s + H[0], rand(9, 19) * Math.sqrt(k), Math.sin(a) * s + H[2]], r: rand(1, 2) * k, grow: rand(4, 7) * k, life: rand(1.3, 2.2), col: [.66, .71, .74], a: .72, fall: 13, drag: .4 }); }
    for (let i = 0; i < 20 * n; i++) { const a = rand(0, 6.28), s = rand(10, 34); bit({ p: add(p, [0, .4, 0]), v: [Math.cos(a) * s, .2, Math.sin(a) * s], r: 2 * k, grow: 9 * k, life: rand(2.6, 4.2), col: [.70, .75, .77], a: .42, drag: 1.5 }); }
    for (let i = 0; i < 6 * n; i++) boom(add(p, mul(anyDir(), 3)), [rand(-3, 3), rand(8, 18), rand(-3, 3)], 5 * k, { grow: 16 * k, life: rand(3, 4.6), f0: rand(18, 25), fire: 0, wait: rand(.2, .7), col: [.16, .155, .15], a: .7, drag: .8 });
  } else if (FIFTY) SCENE.smash(p, H); else {
    blast(p, [H[0], 7, H[2]], 1.25 * k); for (let i = 0; i < 22 * n; i++) { const a = rand(0, 6.28), s = rand(4, 24); bit({ p, v: [Math.cos(a) * s + H[0], rand(8, 30), Math.sin(a) * s + H[2]], r: rand(1, 2.4) * k, grow: rand(4, 9) * k, life: rand(1.6, 3), col: [.42, .34, .24], a: .85, fall: 10, drag: .6 }); }
    for (let i = 0; i < 12 * n; i++) boom(add(p, [rand(-3, 3), 1, rand(-3, 3)]), [rand(-2, 2) + H[0] * .3, rand(7, 20), rand(-2, 2) + H[2] * .3], 6 * k, { grow: 20 * k, life: rand(3.2, 5), f0: rand(16, 25), fire: rand(0, .3), wait: rand(.1, 1.3), col: [.05, .048, .046], a: .92, drag: .6 });
  }
  owner = c; for (let i = 0; i < (few ? 6 : 18); i++) shard(add(p, [0, 1, 0]), add(H, [rand(-24, 24), rand(12, 40), rand(-24, 24)]), rand(.4, 1.3), [.2, .2, .19], rand(.3, 1.2)); owner = null; if (!heard()) return; view.shake = Math.max(view.shake, clamp(160 / far, 0, 1) * .8); if (!sndHas('fx', 'boom1')) shot(120, 1.6, 3.4 * q, 'lowpass'); else { snd(wet ? 'splash' : 'crash', { at: p, v: 1.3 }); sndBoom(p, wet ? .7 : 1); }
}
/* 飛ばした時間のぶんの煙を、通ってきた道に置く。at(t) は t 秒前の位置、T は撃墜からの秒数。機体の近くほど煙が細いので、間を詰めて並べる */
function trailOf(W, at, T = 9) {
  if (!W || !W.fires.length) return; const { o, c } = W, r = W.fires[0].r * big(c), L = Math.min(T, 2.7), n = Math.ceil((few ? 38 : 76) * L / 2.7), V = mul(o.f, o.V);
  for (let i = 1; i <= n; i++) { const t = L * Math.pow((i - Math.random() * .6) / n, 1.8), g = rand(.03, .055); boom(at(t), mul(anyDir(), 2), 1.5 * r, { t, grow: 1.5 * r * rand(4.5, 7), life: rand(2.3, 3.2), f0: rand(20, 27), fire: 0, col: [g, g, g * 1.04], a: .85, drag: 1.5 }); }
  c.root.updateMatrixWorld(true); const k = bits.length; for (const f of W.fires) for (let i = 0; i < 5; i++) { f.e = 0; burnAt(c.root, f, V, .01, c); } for (let i = bits.length - 1; i >= k; i--) if (bits[i].fire) bits[i].t = bits[i].life * rand(.08, .7); else bits.splice(i, 1);      // 止めたままでも炎が見えるように、燃えている途中から始める
}
/* 傷を1つ足す。[x, y, z, 半径]。半径が負なら小さな弾の跡 */
function spots(c, h) {
  const u = scarFor(c).userData.scar, L = u.uHit.value, n = u.uHitN.value; for (let i = 0; i < n; i++) { const q = L[i]; if (Math.hypot(q.x - h[0], q.y - h[1], q.z - h[2]) < Math.max(Math.abs(q.w), Math.abs(h[3])) * .42) { const R = Math.min(1.7, Math.abs(q.w) + Math.abs(h[3]) * .22); q.w = q.w > 0 || h[3] > 0 ? R : -R; return; } }
  if (n < NHIT) { L[n].set(...h); u.uHitN.value++; } else { let j = 0; for (let i = 1; i < n; i++) if (Math.abs(L[i].w) < Math.abs(L[j].w)) j = i; if (Math.abs(h[3]) > Math.abs(L[j].w) * .8) L[j].set(...h); } dressScar(c);
}
/* 大きな機体。発動機の火が燃料に回り、しばらくして翼が折れる。乗員は続けて飛び降りる */
function heavyKill(W) {
  const { o, c, B, why, side, s, root, V, at } = W, E = o.p.engines || [[0, 0, o.p.b * .12]], k = o.p.len / 14, L = E.map(([x, y, z]) => [x - .8, y, z * s]), now = why === 'crash' || why === 'blast' && dice() < .5, T = now ? .1 : roll(1.1, 1.7); c.scar.userData.scar.uHot.value = 1;
  L.forEach((p, i) => { W.fires.push({ at: p, r: (i ? 1.1 : 1.5) * Math.min(1.6, k ** .5), kind: 'fire', long: 1 }); spots(c, [...p, 1.6]); }); pop(c, local(vis(o), L[0]), V, 1.3); panels(c, o, side, few ? 5 : 12, V, 1.6);
  at.push([T, () => { const U = mul(o.f, o.V), P = local(vis(o), root); bang(c, P, U, 1.25); fold(W, side, .42); W.fires.push({ at: root.map((v, i) => i === 2 ? v * .9 : v), r: 1.5, kind: 'fire', long: 1 }); panels(c, o, side, few ? 8 : 20, U, 1.8); B.w = [s * roll(.5, .9), 0, -roll(.10, .22)]; view.shake = Math.max(view.shake, .5 * loud(o.pos)); boomSnd(P, 1.1); ripAt(P, 1.1); }]);
  at.push([T + roll(2.4, 3.6), () => { const U = mul(o.f, o.V); snap(W, 'tail'); pop(c, local(vis(o), B.K.hinge.tail || root), U, 1.6); boomSnd(vis(o).pos, .7); panels(c, o, 'tail', few ? 6 : 14, U, 1.6); B.w = [s * roll(.6, 1.1), roll(-.2, .2), -roll(.3, .6)]; }]); BAIL.crew(o, few ? 2 : 4);
  if (!heard()) return; const q = loud(o.pos); view.shake = Math.max(view.shake, .4 * q); shot(300, 1.4, 2.4 * q, 'lowpass'); shot(110, 2.2, 3.6 * q, 'lowpass');
}

/* ---------- 毎フレーム ---------- */
const turn = (q, w, dt) => { const a = len(w) * dt; if (a > 1e-6) q.multiply(DQ.setFromAxisAngle(QV.set(w[0], w[1], w[2]).normalize(), a)); };
function stepBody(c, dt) {
  const W = c.wreck; if (!W) { if (c.scar && !c.seated && c.main.material === skinOf(c) && c.scar.userData.scar.uHitN.value) dressScar(c); return; } const { o, B } = W; W.t += dt; if (o.sunk) { if (c.root.visible) c.root.visible = false; return; }
  for (let i = W.at.length - 1; i >= 0; i--) if (W.t >= W.at[i][0]) under(W, W.at.splice(i, 1)[0][1]); if (W.level) {      // 燃えている間は、操縦者がまだ水平を保とうとしている。脱出したら手を離す
    const v = vis(o), r = norm(cross(v.n, UP)), u = cross(r, v.n), a = Math.atan2(dot(v.u, r), dot(v.u, u)); let d = -a + .32 * Math.sin(W.t * 1.7) - W.roll; d -= Math.round(d / (2 * PI)) * 2 * PI; W.roll += d * (1 - Math.exp(-dt * 5)); B.q.setFromAxisAngle(QV.set(1, 0, 0), W.roll); if (W.t > W.late) W.level = 0; if (!W.level) under(W, () => { B.w = [roll(1.5, 3.5), 0, 0]; });
  } else turn(B.q, B.w, dt); const k = Math.exp(-.16 * dt); B.w = mul(B.w, k); if (c.arms) for (const k of ['wingR', 'wingL']) if (B.gone[k]) for (const q of armsOn(c, k)) q.visible = false;
  c.root.quaternion.multiply(B.q); c.root.updateMatrixWorld(true); const V = mul(o.f, o.V); for (const f of W.fires) burnAt(c.root, f, V, dt, c); c.scar.userData.scar.uHot.value *= Math.exp(-.12 * dt);
}
function stepPiece(q, dt) {
  if (q.big) { q.big = 0; q.g.scale.setScalar(1); } q.t += dt; if (q.hold) { const h = q.hold, W = q.c.wreck, r = q.c.root; h.t += dt; const a = q.top * clamp(h.t / h.T, 0, 1) ** 2, H = q.hinge; DQ.setFromAxisAngle(QV.set(...q.ax), a); const d = new THREE.Vector3(q.mid[0] - H[0], q.mid[1] - H[1], q.mid[2] - H[2]).applyQuaternion(DQ); q.p = r.localToWorld(d.add(QV.set(...H))).toArray(); q.q.copy(r.quaternion).multiply(DQ); if (h.t >= h.T || W.o.sunk) { q.hold = null; const T = mul(W.o.f, W.o.V); q.v = add(q.v, sub(T, W.V)); } }
  else {                                      // 落ち方。広い板は強く減速し、翼は長い軸で回りながらひらひらと流れる
    const V = len(q.v), k = G0 / (q.vt * q.vt), d = Math.exp(-k * V * dt); q.v = [q.v[0] * d, q.v[1] * d - G0 * dt, q.v[2] * d]; if (q.wing && V > 8) { const ax = QS.set(0, 0, 1).applyQuaternion(q.q), side = cross([ax.x, ax.y, ax.z], mul(q.v, 1 / V)); q.v = mad(q.v, side, Math.sign(q.w[2]) * G0 * .75 * Math.min(1.6, V / q.vt) * dt); } q.p = mad(q.p, q.v, dt); turn(q.q, q.w, dt); q.w = mul(q.w, Math.exp(-.10 * dt)); }
  q.g.position.fromArray(q.p); q.g.updateMatrixWorld(true); for (const f of q.fires || []) burnAt(q.g, f, q.v, dt, q.c);
  const y = groundAt(q.p[0], q.p[2]); if (q.p[1] < y + .4) { const wet = y < 1, k = q.k === 'flap' ? .5 : q.wing ? 1.5 : 2.4; if (!hush) { splashAt([q.p[0], y, q.p[2]], wet, k * 2.4); if (!wet && k > 1) sootAt([q.p[0], y + 1, q.p[2]], [0, 5, 0], 2.4 * k, .7); } drop(q); } else if (q.t > 45) drop(q);
}
function step(dt) { for (const c of hurt) stepBody(c, dt); for (let i = pieces.length - 1; i >= 0; i--) stepPiece(pieces[i], dt); flyChips(dt); drawChips(); }
/* 1機ぶんだけを進める。記録の再生(relive.js)で使う */
function stepOne(c, dt) { stepBody(c, dt); for (let i = pieces.length - 1; i >= 0; i--) if (pieces[i]?.c === c) stepPiece(pieces[i], dt); flyChips(dt, c); }
/* 進め終わってから、離れた破片を機体と同じ倍率にして置き直す */
function swell(c) { const k = big(c); if (k > 1.01) for (const q of pieces) if (q.c === c) { q.big = 1; q.g.scale.setScalar(k); q.g.position.fromArray(grown(c, q.p)); } }
/* ずっと先へ飛ぶ時。破片はもう落ちきっているので捨て、胴体の向きだけをまとめて回す */
function leap(c, T) { const W = c.wreck, k = Math.exp(-.16 * T); turn(W.B.q, W.B.w, (1 - k) / .16); W.B.w = mul(W.B.w, k); W.t += T; litter(c); }
/* その機体から出た破片と板を片づける */
function litter(c) { for (let i = pieces.length - 1; i >= 0; i--) if (pieces[i].c === c) drop(pieces[i]); for (let i = chips.length - 1; i >= 0; i--) if (chips[i].own === c) chips.splice(i, 1); }

/* ---------- 元に戻す ---------- */
/* 網と材質は残したまま、見かけだけを壊れる前に戻す。記録の再生では何度も行き来する */
function unbreak(c) {
  const B = c.hulk; if (B) { B.g.visible = false; for (const o of B.hid) o.visible = true; B.hid = []; B.gone = {}; for (const o of [...B.part, ...B.glass]) if (o) o.visible = true; for (const k in B.edge) for (const o of B.edge[k]) o.visible = false; B.q.identity(); B.w = [0, 0, 0]; }
  for (const h of c.lost || []) h.visible = true; c.lost = c.wreck = null; c.marked = 0; if (c.marks && c.marks.parent !== c.root) { c.marks.position.set(0, 0, 0); c.root.add(c.marks); } c.main.visible = true; if (c.pane) c.pane.visible = true; if (c.scar) { const u = c.scar.userData.scar; u.uHitN.value = 0; u.uTear.value.set(0, 0, 0, 0); u.uPit.value.set(0, 0, 0, 0); u.uHot.value = 0; } litter(c);
}
function mend(c) { unbreak(c); if (c.hulk) { c.hulk.g.removeFromParent(); c.hulk = null; } c.leaks = c.hot = null; if (c.scar) { for (const q of skinned(c)) if (q && q.material === c.scar) q.material = skinOf(c); c.scar.dispose(); c.scar = null; } }
/* 当たった跡ともげた動翼。記録の再生のために、時刻と一緒に機体へ控えておく */
const note_ = (o, h) => (o.scars || (o.scars = [])).push([fight.now, h]), scar = (o, h) => { spots(craft[o.slot], h); note_(o, h); }, lose = (o, n, v) => { shed(craft[o.slot], n, v); note_(o, n); };
let skip = false;
/* 連続出撃で次の組へ移る時。自分の機体の傷だけを、残りの耐久に合わせて残す。すぐ後に来る reset は1度だけ見送る */
function carry(w) {
  const c = craft.me, u = fight.me.slot === 'me' && c?.scar && !c.wreck ? c.scar.userData.scar : null, L = u ? u.uHit.value.slice(0, u.uHitN.value).map(v => v.toArray()) : [], n = Math.round(L.length * clamp((103 - w.me.hp) / 60, 0, 1)); reset(); w.me.scars = L.sort((a, b) => Math.abs(b[3]) - Math.abs(a[3])).slice(0, n).map(h => [-1, h]); for (const [, h] of w.me.scars) spots(c, h); skip = true;
}
function reset() { if (skip) { skip = false; return; } BAIL.reset(); KC.stop(); HITFX.clear(); while (pieces.length) drop(pieces[0]); chips.length = 0; if (shards) shards.count = 0; for (const c of hurt) mend(c); hurt.clear(); if (fight) for (const o of fight.all) o.wreck = null; for (const s in craft) if (craft[s]) { craft[s].grow = 0; prep(craft[s].kit); } }

/* 結果の空(finale.js)を見せている間は、戦いで散った破片と落下傘を隠しておく */
function veil(on) { for (const q of pieces) q.g.visible = !on; if (shards) shards.visible = !on; for (const m of BAIL.men) if (m.g) m.g.visible = !on && m.stage !== 'wait'; }

/* 試験用。シミュレーションと同じ手順で、その機体を決まった壊れ方で落とす */
window.__wreck = (slot = 'foe', why = 'wing', part) => {
  const w = fight, o = w && w.all.find(q => q.slot === slot); if (!o || !o.alive) return false; const F = o.fit; if (why === 'wing') F[part || 'wingR'] = 0; else if (why === 'tail') F.tail = 0; else if (why === 'pilot') F.pilot = 0; else if (why === 'engine') F.engine = .1; else if (why === 'fire') o.fire = 1;
  o.hp = 0; o.why = why; o.hitBy = { by: o.team ? w.me : w.foe, how: why === 'msl' ? 'msl' : why === 'crash' ? 'crash' : 'gun', t: w.t }; return true;
};

return { samples, outward, carve, panels, prep, send, forget, rest, idle, rush, plan, kill, step, stepOne, swell, leap, drawChips, quiet, heard, big, grown, reset, mend, unbreak, sever, shed, spots, scar, lose, burnAt, toss, lidOff, vacate, impact, trailOf, carry, veil, shard, skinAt, bodyOf, pieces, chips, hurt, SNAP, flameAt, sootAt, mistAt, burstAt, busy: () => jobs.length + warmQ.length, PART: { CORE, NOSE, TAIL, WL, WR, CREW, BACK, LID } };
})();
