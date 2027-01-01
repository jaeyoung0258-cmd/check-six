'use strict';
/* ==================================================================
   地上と海の標的の形。coast.js の whittle と同じ積み木を、もう少し細かくして使う
   機体座標と同じく x=前, y=上, z=右(m)、原点は水面か地面。色は頂点に持たせる(光の計算の前の値)
   turret: 回る砲。[形, 軸の位置, 銃口の並び]。砲身は +x を向けて作り、groundfx.js が狙いの向きへ回す
   ================================================================== */
const SURFKIT = (() => {
const C = { hull: [.030, .052, .060], red: [.150, .030, .022], white: [.50, .50, .46], deck: [.115, .105, .085], glass: [.012, .016, .022], steel: [.085, .092, .095], dark: [.022, .024, .026], rust: [.13, .060, .030], olive: [.058, .066, .036], olive2: [.075, .083, .046], canvas: [.115, .110, .070], tyre: [.018, .018, .019], wood: [.140, .095, .055], sand: [.235, .195, .130], earth: [.150, .115, .075], khaki: [.120, .105, .060], navy: [.095, .108, .115], navy2: [.130, .145, .150], rubber: [.017, .018, .020], brass: [.30, .19, .05], conc: [.27, .26, .235], ballast: [.115, .105, .098], skin: [.32, .20, .13] };
const jit = (c, k) => c.map(v => v * k);
/* whittle に、斜めの円柱・船体・人・車輪を足した物 */
function carve() {
  const K = whittle();
  K.rod = (a, b, r0, r1, n, col, cap = col) => { const d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : UP)), v = cross(d, u), p = (o, r, t) => add(o, add(mul(u, Math.cos(t) * r), mul(v, Math.sin(t) * r))); for (let i = 0; i < n; i++) { const s = i / n * 2 * PI, t = (i + 1) / n * 2 * PI; K.quad(p(a, r0, s), p(a, r0, t), p(b, r1, t), p(b, r1, s), col); if (cap) { if (r0 > .001) K.tri(a, p(a, r0, t), p(a, r0, s), cap); if (r1 > .001) K.tri(b, p(b, r1, s), p(b, r1, t), cap); } } return K; };
  /* 六面体。底の4点と上の4点(どちらも 後左, 前左, 前右, 後右 の順) */
  K.hexa = (L, U, col, top = col) => { const [a, b, c, d] = L, [e, f, g, h] = U; K.quad(e, f, g, h, top); K.quad(a, d, c, b, col); K.quad(a, b, f, e, col); K.quad(b, c, g, f, col); K.quad(c, d, h, g, col); return K.quad(d, a, e, h, col); };
  K.block = (x0, x1, y0, y1, z0, z1, col, top = col, tx0 = 0, tx1 = 0, tz = 0) => K.hexa([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x0 + tx0, y1, z0 + tz], [x1 - tx1, y1, z0 + tz], [x1 - tx1, y1, z1 - tz], [x0 + tx0, y1, z1 - tz]], col, top);
  /* 船体。断面 [x, 舷側の半幅, 舷側の高さ, 腰の半幅, 腰の高さ, 船底] を船尾から並べる。band: 水線の色 */
  K.hull = (S, col, band, deck, rim = .22) => {
    for (const s of [-1, 1]) for (let i = 0; i < S.length - 1; i++) { const p = (q, k) => k === 0 ? [q[0], q[5], 0] : k === 1 ? [q[0], q[4], q[3] * s] : [q[0], q[2], q[1] * s], A = S[i], B = S[i + 1]; for (const k of [0, 1]) { const a = p(A, k), b = p(B, k), c = p(B, k + 1), d = p(A, k + 1), q = k ? col : band; s > 0 ? K.quad(a, b, c, d, q) : K.quad(d, c, b, a, q); } }
    for (let i = 0; i < S.length - 1; i++) { const A = S[i], B = S[i + 1]; K.quad([A[0], A[2] - rim, -A[1] * .96], [A[0], A[2] - rim, A[1] * .96], [B[0], B[2] - rim, B[1] * .96], [B[0], B[2] - rim, -B[1] * .96], deck); }
    const Z = S[0]; K.quad([Z[0], Z[4], -Z[3]], [Z[0], Z[4], Z[3]], [Z[0], Z[2], Z[1]], [Z[0], Z[2], -Z[1]], col); return K;
  };
  K.wheel = (x, z, r, w, y = r, n = 10, hub = C.olive2) => { K.rod([x, y, z - w / 2], [x, y, z + w / 2], r, r, n, C.tyre, C.tyre); return K.rod([x, y, z + Math.sign(z) * w * .5], [x, y, z + Math.sign(z) * (w * .5 + .02)], r * .52, r * .48, Math.max(8, n * .7 | 0), hub); };
  K.man = (x, y, z, col = C.khaki, sit) => { const h = sit ? .55 : .95; K.block(x - .13, x + .13, y, y + h, z - .20, z + .20, jit(col, .8)); K.block(x - .15, x + .15, y + h, y + h + .55, z - .25, z + .25, col, col, .02, .02, .04); return K.rod([x, y + h + .55, z], [x, y + h + .80, z], .125, .10, 6, C.skin, jit(col, .9)); };
  return K;
}
/* 砲塔の形。銃身 n 本、長さ L、太さ r、間 gap */
function mount(n, L, r, gap, o = {}) {
  const K = carve(), c = o.col || C.steel; K.rod([0, -.55, 0], [0, .05, 0], .42, .34, 8, jit(c, .8)); K.block(-.55, .42, -.12, .42, -gap * n * .42 - .16, gap * n * .42 + .16, c, jit(c, 1.15), .1, .1, .04);
  const two = n === 4, rows = two ? 2 : 1, per = n / rows; for (let i = 0; i < n; i++) { const z = (i % per - (per - 1) / 2) * gap, y = .22 + (two ? (i / per | 0) * .30 - .12 : 0); K.rod([.2, y, z], [L * .45, y, z], r * 1.7, r * 1.7, 6, C.dark); K.rod([L * .45, y, z], [L, y, z], r, r, 6, C.dark); K.rod([L, y, z], [L + .16, y, z], r * 1.9, r * 1.9, 6, C.dark); }
  if (o.shield) K.quad([.62, -.35, -o.shield], [.62, -.35, o.shield], [.38, .95, o.shield * .82], [.38, .95, -o.shield * .82], jit(c, 1.05)); if (o.seat !== 0) { K.block(-1.05, -.55, -.35, -.22, -.25, .25, jit(c, .7)); K.man(-.82, -.30, 0, o.crew || C.khaki, 1); } if (o.box) for (const s of [-1, 1]) K.block(-.25, .35, -.05, .42, s * (gap * per * .5 + .20) - .13, s * (gap * per * .5 + .20) + .13, jit(c, .75)); return K.geo();
}
const SHAPES = {
  /* 工作船。漁船に見せかけた船体に、高い操舵室と網。船尾に14.5mm の連装 */
  spy() {
    const K = carve(); K.hull([[-14.6, 1.95, 1.75, 1.75, .10, -.9], [-10, 2.25, 1.65, 2.0, .05, -1.1], [-2, 2.35, 1.70, 2.1, .05, -1.2], [5, 2.20, 2.05, 1.75, .15, -1.2], [10.4, 1.35, 2.75, .85, .45, -1.0], [13.4, .35, 3.45, .18, 1.1, -.4], [14.7, .02, 3.75, .02, 2.4, 1.2]], C.hull, C.red, C.deck);
    K.block(-3.6, 3.4, 1.4, 3.55, -1.45, 1.45, C.white, jit(C.white, .85), .1, .45, .08); K.block(-1.4, 3.0, 3.55, 5.05, -1.18, 1.18, C.white, jit(C.white, .9), .12, .35, .08); K.block(2.45, 2.92, 4.05, 4.65, -1.05, 1.05, C.glass); for (const s of [-1, 1]) { K.block(-.9, 2.3, 4.10, 4.62, s * 1.16 - .03, s * 1.16 + .03, C.glass); for (const x of [-2.6, -1.2, .2, 1.6]) K.block(x, x + .5, 2.35, 2.85, s * 1.44 - .03, s * 1.44 + .03, C.glass); }
    K.rod([-.6, 5.0, 0], [-.6, 9.2, 0], .09, .05, 5, C.steel); K.rod([-.6, 8.0, -1.1], [-.6, 8.0, 1.1], .04, .04, 4, C.steel); K.rod([-.6, 9.0, 0], [13.4, 3.6, 0], .015, .015, 3, C.dark, null); K.rod([-.6, 9.0, 0], [-14.2, 2.0, 0], .015, .015, 3, C.dark, null); K.rod([.6, 5.05, 0], [.6, 5.5, 0], .45, .45, 8, C.white); K.block(-3.4, -2.2, 3.55, 4.75, -.45, .45, C.steel, C.dark, .1, .1, .05);
    K.block(-12.8, -9.6, 1.45, 2.05, -1.4, 1.4, C.rust, jit(C.rust, 1.3), .2, .2, .2); K.block(4.4, 6.6, 1.8, 2.45, -1.0, 1.0, [.045, .085, .07], [.06, .11, .09], .2, .3, .2); for (const [x, z] of [[7.4, .5], [7.9, -.5], [-5, 1.6], [-5, -1.6]]) K.rod([x, 1.6, z], [x, 2.4, z], .30, .30, 7, C.rust); for (let x = -13; x < 12; x += 3.1) for (const s of [-1, 1]) { const w = x < 5 ? 2.2 : x < 9 ? 1.75 : 1.0; K.rod([x, 1.2, s * w * 1.05], [x + .02, .75, s * w * 1.08], .28, .28, 6, C.tyre); }
    K.man(-8.6, 1.5, .9); K.man(3.9, 1.8, -.8); return K.geo();
  },
  /* 半潜水艇。水面すれすれの船体と、小さな司令塔 */
  semi() {
    const K = carve(), g = [.040, .060, .052]; K.hull([[-6.4, .95, .42, 1.0, .0, -.8], [-3.5, 1.35, .50, 1.4, .0, -1.0], [0, 1.45, .52, 1.45, .0, -1.0], [3.2, 1.15, .55, 1.1, .05, -.9], [5.4, .45, .62, .4, .15, -.5], [6.4, .03, .68, .03, .4, .1]], g, jit(g, .7), jit(g, 1.35), -.02);
    K.block(-2.2, 1.3, .5, 1.05, -.78, .78, g, jit(g, 1.3), .35, .7, .22); K.block(.55, .95, .72, 1.0, -.45, .45, C.glass); K.rod([-1.2, 1.0, .3], [-1.2, 2.6, .3], .035, .02, 4, C.dark); K.rod([-1.6, 1.0, -.3], [-1.6, 1.9, -.3], .06, .05, 5, C.dark); K.rod([-4.6, .45, .55], [-3.2, .95, .55], .10, .10, 5, C.dark); K.man(-1.9, .62, 0, C.dark, 1); return K.geo();
  },
  /* 火力支援艇。前後に14.5mm の連装、艦橋の後ろに122mm の40連装ロケット */
  chaho() {
    const K = carve(), g = C.navy; K.hull([[-13.7, 2.85, 1.75, 2.7, .1, -.8], [-8, 3.05, 1.85, 2.85, .1, -1.0], [0, 3.05, 2.05, 2.75, .15, -1.1], [6, 2.6, 2.35, 2.0, .3, -1.0], [10.6, 1.6, 2.75, .95, .7, -.7], [13.2, .5, 3.05, .25, 1.4, -.1], [14.0, .02, 3.15, .02, 2.2, 1.4]], g, C.red, jit(g, .8), .12);
    K.block(.6, 6.4, 1.95, 3.6, -1.9, 1.9, C.navy2, jit(C.navy2, .85), .2, .9, .18); K.block(1.6, 5.2, 3.6, 4.7, -1.45, 1.45, C.navy2, jit(C.navy2, .8), .25, .5, .14); K.block(4.45, 4.95, 3.85, 4.35, -1.25, 1.25, C.glass); for (const s of [-1, 1]) K.block(2.2, 4.4, 3.9, 4.35, s * 1.36 - .04, s * 1.36 + .04, C.glass);
    K.rod([2.2, 4.7, 0], [2.0, 8.3, 0], .16, .07, 6, C.navy2); K.block(1.6, 2.5, 6.2, 6.5, -.9, .9, C.navy); K.rod([2.1, 7.2, -.8], [2.1, 7.2, .8], .05, .05, 4, C.dark); K.block(-5.9, -1.9, 2.9, 4.2, -1.35, 1.35, jit(g, .9), jit(g, 1.1)); K.block(-5.1, -2.7, 1.95, 2.9, -.8, .8, C.steel); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) K.rod([-1.9, 3.08 + j * .30, -1.12 + i * .32], [-1.82, 3.08 + j * .30, -1.12 + i * .32], .12, .12, 6, C.dark);
    K.rod([9.4, 2.4, 0], [9.4, 3.3, 0], .95, .85, 10, g); K.rod([-9.8, 1.7, 0], [-9.8, 3.3, 0], .95, .85, 10, g); for (const s of [-1, 1]) { for (let x = -13; x < 11; x += 2.4) { const w = x < 5 ? 2.95 : 2.95 - (x - 5) * .28; K.rod([x, 1.9, s * w], [x, 2.8, s * w * .98], .03, .03, 3, C.dark, null); } K.block(-12.6, -11.4, 1.8, 2.5, s * 1.9 - .4, s * 1.9 + .4, C.steel); } K.man(-1.0, 2.0, 1.9, C.navy2); K.man(7.4, 2.4, -1.1, C.navy2); return K.geo();
  },
  /* 空気浮揚艇。黒いゴムの裾の上に平らな船体、後ろに2基の送風機 */
  lcac() {
    const K = carve(), n = 24, R = (a, k, y) => { const c = Math.cos(a), s = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** .34 * 10.4 * k, z = Math.sign(s) * Math.abs(s) ** .34 * 4.5 * k; return [x, y, z]; }; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + .001, b = (i + 1) / n * 2 * PI + .001; K.quad(R(a, .97, .0), R(a, 1.03, .75), R(b, 1.03, .75), R(b, .97, .0), C.rubber); K.quad(R(a, 1.03, .75), R(a, .96, 1.45), R(b, .96, 1.45), R(b, 1.03, .75), jit(C.rubber, 1.5)); K.quad(R(a, .96, 1.45), R(a, .93, 1.95), R(b, .93, 1.95), R(b, .96, 1.45), C.navy); K.tri([0, 1.95, 0], R(b, .93, 1.95), R(a, .93, 1.95), jit(C.navy, .85)); }
    K.block(-4.6, 5.4, 1.95, 3.35, -2.0, 2.0, C.navy2, jit(C.navy2, .82), .3, .9, .22); K.block(3.0, 6.6, 1.95, 4.05, -1.35, 1.35, C.navy2, jit(C.navy2, .85), .5, .8, .16); K.block(5.55, 6.15, 3.15, 3.75, -1.15, 1.15, C.glass); for (const s of [-1, 1]) { K.block(4.0, 5.6, 3.2, 3.75, s * 1.22 - .05, s * 1.22 + .05, C.glass); for (const x of [-3.4, -1.6, .2]) K.block(x, x + .7, 2.5, 2.95, s * 1.88 - .06, s * 1.88 + .06, C.glass); }
    for (const s of [-1, 1]) { const m = 16; for (let i = 0; i < m; i++) { const a = i / m * 2 * PI, b = (i + 1) / m * 2 * PI, q = (x, r, t) => [x, 3.75 + Math.sin(t) * r, s * 2.15 + Math.cos(t) * r]; K.quad(q(-6.0, 1.62, a), q(-6.0, 1.62, b), q(-7.5, 1.55, b), q(-7.5, 1.55, a), C.navy2); K.quad(q(-6.0, 1.42, a), q(-6.0, 1.42, b), q(-7.5, 1.40, b), q(-7.5, 1.40, a), C.dark); K.quad(q(-6.0, 1.42, a), q(-6.0, 1.62, a), q(-6.0, 1.62, b), q(-6.0, 1.42, b), C.navy); K.quad(q(-7.5, 1.40, a), q(-7.5, 1.55, a), q(-7.5, 1.55, b), q(-7.5, 1.40, b), C.navy); } K.rod([-7.2, 3.75, s * 2.15], [-5.7, 3.75, s * 2.15], .34, .16, 7, C.steel); K.block(-7.0, -6.4, 1.95, 3.75, s * 2.15 - .10, s * 2.15 + .10, C.steel); for (const z of [-.7, 0, .7]) K.block(-8.7, -7.7, 2.45, 5.05, s * 2.15 + z - .05, s * 2.15 + z + .05, C.navy2); for (let i = 0; i < 4; i++) { const a = i / 4 * 2 * PI + .4; K.quad([-6.7, 3.75 + Math.sin(a) * .3, s * 2.15 + Math.cos(a) * .3], [-6.8, 3.75 + Math.sin(a) * 1.36, s * 2.15 + Math.cos(a) * 1.36], [-6.65, 3.75 + Math.sin(a + .22) * 1.36, s * 2.15 + Math.cos(a + .22) * 1.36], [-6.6, 3.75 + Math.sin(a + .6) * .3, s * 2.15 + Math.cos(a + .6) * .3], C.dark); } }
    K.rod([2.0, 3.3, 0], [2.0, 5.9, 0], .07, .04, 5, C.steel); K.rod([.4, 3.3, 0], [.4, 3.75, 0], .55, .5, 8, C.navy); return K.geo();
  },
  /* GAZ-51 トラック。幌つき */
  truck(o = {}) {
    const K = carve(), g = C.olive; K.block(-2.75, 2.65, .62, .80, -.42, .42, C.dark); K.block(1.05, 2.55, .82, 1.55, -.46, .46, g, jit(g, 1.15), .05, .18, .06); K.block(2.55, 2.66, .85, 1.42, -.40, .40, C.dark); for (const s of [-1, 1]) { K.block(1.15, 2.55, .82, 1.08, s * .74 - .28, s * .74 + .28, jit(g, .85), g, .3, .3); K.rod([2.42, 1.22, s * .72], [2.56, 1.22, s * .72], .11, .11, 7, C.white); }
    K.block(.0, 1.12, .82, 1.62, -.95, .95, g, g); K.block(.05, 1.02, 1.62, 2.18, -.88, .88, g, jit(g, 1.2), .05, .16, .05); K.block(.90, 1.06, 1.66, 2.06, -.76, .76, C.glass); for (const s of [-1, 1]) K.block(.2, .78, 1.66, 2.05, s * .87 - .03, s * .87 + .03, C.glass);
    K.block(-2.85, -.12, .92, 1.08, -1.05, 1.05, C.wood); for (const s of [-1, 1]) K.block(-2.85, -.12, 1.08, 1.52, s * 1.03 - .03, s * 1.03 + .03, C.wood); K.block(-2.88, -2.82, 1.08, 1.52, -1.03, 1.03, C.wood); K.block(-.18, -.12, 1.08, 1.60, -1.03, 1.03, C.wood);
    if (!o.open) { const n = 6, p = (x, i) => { const a = i / n * PI; return [x, 1.50 + Math.sin(a) ** .7 * .92, -Math.cos(a) * 1.03]; }; for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) K.quad(p(-2.82 + j * .665, i), p(-2.82 + j * .665, i + 1), p(-2.82 + (j + 1) * .665, i + 1), p(-2.82 + (j + 1) * .665, i), jit(C.canvas, j % 2 ? 1 : .9)); K.tri([-2.82, 1.5, 0], p(-2.82, i + 1), p(-2.82, i), C.dark); K.tri([-.16, 1.5, 0], p(-.16, i), p(-.16, i + 1), jit(C.canvas, .8)); } } else { for (const [x, z] of [[-2.4, .7], [-2.4, -.7], [-.5, .75]]) K.block(x - .25, x + .25, 1.08, 1.4, z - .2, z + .2, C.olive2); K.man(-.55, 1.08, -.55); }
    for (const s of [-1, 1]) { K.wheel(1.85, s * .82, .43, .24); K.wheel(-1.65, s * .86, .43, .42); } return K.geo();
  },
  /* 油槽車。荷台の代わりに、寝かせた円い槽 */
  tanker() {
    const K = carve(), g = C.olive, t = jit(C.olive2, 1.05); K.block(-2.95, 2.65, .62, .80, -.42, .42, C.dark); K.block(1.05, 2.55, .82, 1.55, -.46, .46, g, jit(g, 1.15), .05, .18, .06); K.block(2.55, 2.66, .85, 1.42, -.40, .40, C.dark); for (const s of [-1, 1]) { K.block(1.15, 2.55, .82, 1.08, s * .74 - .28, s * .74 + .28, jit(g, .85), g, .3, .3); K.rod([2.42, 1.22, s * .72], [2.56, 1.22, s * .72], .11, .11, 7, C.white); }
    K.block(.0, 1.12, .82, 1.62, -.95, .95, g, g); K.block(.05, 1.02, 1.62, 2.18, -.88, .88, g, jit(g, 1.2), .05, .16, .05); K.block(.90, 1.06, 1.66, 2.06, -.76, .76, C.glass); for (const s of [-1, 1]) K.block(.2, .78, 1.66, 2.05, s * .87 - .03, s * .87 + .03, C.glass);
    K.rod([-3.0, 1.62, 0], [-.12, 1.62, 0], .82, .82, 14, t, jit(t, .8)); for (const x of [-2.9, -1.95, -1.0, -.22]) K.rod([x, 1.62, 0], [x + .07, 1.62, 0], .86, .86, 14, jit(t, .7)); K.rod([-1.55, 2.38, 0], [-1.55, 2.58, 0], .30, .28, 9, jit(t, .85)); K.block(-3.02, -.12, .80, 1.0, -.62, .62, C.dark); K.block(-2.9, -2.5, .80, 1.10, .9, 1.02, C.steel);
    for (const s of [-1, 1]) { K.wheel(1.85, s * .82, .43, .24); K.wheel(-1.65, s * .86, .43, .42); } return K.geo();
  },
  zpu() { return SHAPES.truck({ open: 1 }); },
  /* T-34-85 */
  t34() {
    const K = carve(), g = C.olive; K.hexa([[-3.0, .42, -.95], [2.7, .42, -.95], [2.7, .42, .95], [-3.0, .42, .95]], [[-3.0, .95, -.95], [3.05, .95, -.95], [3.05, .95, .95], [-3.0, .95, .95]], jit(g, .7)); K.hexa([[-3.05, .95, -1.48], [3.05, .95, -1.48], [3.05, .95, 1.48], [-3.05, .95, 1.48]], [[-2.55, 1.62, -1.02], [1.55, 1.62, -1.02], [1.55, 1.62, 1.02], [-2.55, 1.62, 1.02]], g, jit(g, 1.18));
    K.block(1.7, 2.35, 1.25, 1.50, .15, .70, jit(g, 1.1), jit(g, 1.2), .05, .25); K.rod([2.2, 1.30, -.55], [2.75, 1.28, -.55], .10, .06, 6, C.dark); K.block(-2.4, -.9, 1.62, 1.70, -.8, .8, C.dark); for (const s of [-1, 1]) { K.rod([-3.05, 1.12, s * .55], [-3.35, 1.05, s * .55], .12, .12, 6, C.dark);
      const T = [[-2.55, 1.02], [2.35, 1.02], [2.95, .72], [2.62, .28], [2.1, .06], [-2.1, .06], [-2.75, .32], [-3.0, .70]], z0 = s * 1.0, z1 = s * 1.50; T.forEach((p, i) => { const q = T[(i + 1) % 8]; K.quad([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], C.tyre); }); for (let i = 0; i < 5; i++) { K.rod([-1.95 + i * .98, .47, s * 1.18], [-1.95 + i * .98, .47, s * 1.53], .41, .41, 12, jit(g, .9)); K.rod([-1.95 + i * .98, .47, s * 1.53], [-1.95 + i * .98, .47, s * 1.56], .15, .12, 7, C.dark); } K.rod([2.62, .68, s * 1.2], [2.62, .68, s * 1.5], .27, .27, 9, g); K.rod([-2.68, .66, s * 1.2], [-2.68, .66, s * 1.5], .30, .30, 9, g); K.block(-2.9, 2.75, 1.02, 1.07, s * 1.0 + (s > 0 ? 0 : -.5), s * 1.0 + (s > 0 ? .5 : 0), jit(g, 1.05)); K.rod([-1.9, 1.30, s * 1.36], [-.7, 1.30, s * 1.36], .15, .15, 7, g); } for (const [x, z] of [[-1.4, .9], [-1.8, -.8]]) K.man(x, 1.62, z, C.khaki, 1); return K.geo();
  },
  /* 砲塔だけ */
  t34t() { const K = carve(), g = C.olive, L = [[-1.25, .0, .62], [-.6, .0, 1.02], [.85, .0, .98], [1.35, .0, .52]], a = L.map(p => [p[0], 0, p[2]]), U = [[-1.05, .92, .45], [-.55, .98, .70], [.55, .92, .66], [.98, .80, .36]]; const lo = [...a, ...a.slice().reverse().map(p => [p[0], p[1], -p[2]])], up = [...U, ...U.slice().reverse().map(p => [p[0], p[1], -p[2]])]; lo.forEach((p, i) => { const j = (i + 1) % 8; K.quad(p, lo[j], up[j], up[i], jit(g, .92 + .1 * (i % 3))); K.tri([0, .96, 0], up[i], up[j], jit(g, 1.2)); }); K.rod([1.0, .42, 0], [1.55, .42, 0], .34, .24, 9, g); K.rod([1.5, .42, 0], [5.15, .42, 0], .085, .062, 8, jit(g, .9)); K.rod([-.35, .95, -.36], [-.35, 1.25, -.36], .34, .31, 9, g); return K.geo(); },
  /* 対空砲の陣地。土のうの輪、弾薬箱、兵 */
  flak(o = {}) {
    const K = carve(), n = 22, R = o.R || 3.5, rnd = i => Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { if (i === 11 && r > 0 || i === 10 && r > 1) continue; const a = (i + (r % 2) * .5) / n * 2 * PI, q = R + (r === 0 ? .12 : -.02 * r) + (rnd(i + r * 31) - .5) * .10, c = Math.cos(a), s = Math.sin(a), w = .50, d = .27, y = r * .30 - .06, p = (u, v, h) => [c * (q + v) - s * u, y + h, s * (q + v) + c * u], col = jit(C.sand, .75 + .4 * rnd(i * 7 + r)); K.hexa([p(-w, -d, 0), p(w, -d, 0), p(w, d, 0), p(-w, d, 0)], [p(-w * .8, -d * .7, .32), p(w * .8, -d * .7, .32), p(w * .8, d * .7, .32), p(-w * .8, d * .7, .32)], col, jit(col, 1.15)); }
    for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, b = (i + 1) / 14 * 2 * PI, q = (r, t, y) => [Math.cos(t) * r, y, Math.sin(t) * r]; K.tri([0, .03, 0], q(R, b, .03), q(R, a, .03), C.earth); K.quad(q(R, a, .1), q(R, b, .1), q(R + 1.7, b, -.12), q(R + 1.7, a, -.12), jit(C.earth, 1.1 + .1 * (i % 2))); }
    for (const [x, z, h] of [[-2.4, 1.5, .32], [-2.5, .9, .32], [-1.7, -2.3, .55], [-2.3, -1.9, .32]]) K.block(x - .35, x + .35, .03, h, z - .24, z + .24, C.olive2, jit(C.olive2, 1.2)); K.block(-1.5, 1.5, .28, .46, -.16, .16, C.olive); K.block(-.16, .16, .28, .46, -1.4, 1.4, C.olive); for (const [x, z] of [[1.4, 0], [-1.4, 0], [0, 1.3], [0, -1.3]]) K.rod([x, .03, z], [x, .32, z], .20, .16, 7, C.dark); K.rod([0, .4, 0], [0, 1.0, 0], .45, .36, 9, C.olive); K.man(-1.6, .03, 1.5); K.man(-1.9, .03, -1.0); K.man(1.7, .03, 1.7, jit(C.khaki, .85)); return K.geo();
  },
  heavy() { return SHAPES.flak({ R: 4.0 }); },
  /* 鉄橋の1径間。下路トラス、長さ 36m。原点は軌条の高さ */
  span() {
    const K = carve(), g = [.105, .085, .070], L = 18, W = 2.5, H = 7.2, n = 6, X = i => -L + i * L * 2 / n; for (const s of [-1, 1]) { const z = s * W; K.block(-L, L, -1.25, -.72, z - .22, z + .22, g, jit(g, 1.2)); K.block(X(1) - .2, X(5) + .2, H - .42, H, z - .20, z + .20, g, jit(g, 1.25)); const bar = (a, b, w) => { const d = norm(sub(b, a)), u = norm(cross(d, [0, 0, 1])), p = (o, i, j) => add(o, add(mul(u, i * w), [0, 0, j * w * .8])); K.hexa([p(a, -1, -1), p(a, 1, -1), p(a, 1, 1), p(a, -1, 1)], [p(b, -1, -1), p(b, 1, -1), p(b, 1, 1), p(b, -1, 1)], g); }; bar([X(0), -1, z], [X(1), H - .2, z], .22); bar([X(6), -1, z], [X(5), H - .2, z], .22); for (let i = 1; i < 6; i++) bar([X(i), -1, z], [X(i), H - .2, z], .13); for (const [i, j] of [[1, 2], [2, 3], [5, 4], [4, 3]]) bar([X(i), H - .3, z], [X(j), -.9, z], .15); }
    for (let i = 0; i <= n; i++) { K.block(X(i) - .22, X(i) + .22, -1.25, -.75, -W, W, g); if (i > 0 && i < n) K.block(X(i) - .13, X(i) + .13, H - .38, H - .05, -W, W, g); } for (let i = 1; i < 5; i++) for (const s of [-1, 1]) K.rod([X(i), H - .15, -W * s], [X(i + 1), H - .15, W * s], .07, .07, 4, g, null); K.block(-L, L, -.75, -.45, -.95, -.65, g); K.block(-L, L, -.75, -.45, .65, .95, g); for (let x = -L + .3; x < L; x += .62) K.block(x - .11, x + .11, -.45, -.28, -1.3, 1.3, [.055, .042, .032]); for (const s of [-1, 1]) K.block(-L, L, -.28, -.13, s * .72 - .04, s * .72 + .04, [.16, .12, .10], [.30, .28, .26]); return K.geo();
  },
  /* 橋脚。高さ 1 を引き伸ばして使う。原点は上端 */
  pier() { const K = carve(), n = 14, R = (a, k) => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** .8 * 1.35 * k, Math.sign(s) * Math.abs(s) ** .6 * 3.3 * k]; }; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, p = (t, k, y) => { const [x, z] = R(t, k); return [x, y, z]; }; K.quad(p(a, 1.28, -13), p(b, 1.28, -13), p(b, 1, 0), p(a, 1, 0), jit(C.conc, .85 + .1 * (i % 2))); K.quad(p(a, 1.12, 0), p(b, 1.12, 0), p(b, 1.12, .55), p(a, 1.12, .55), C.conc); K.tri([0, .55, 0], p(b, 1.12, .55), p(a, 1.12, .55), jit(C.conc, 1.1)); } return K.geo(); }
};
/* 回る砲。[形を作る関数, 軸の位置, 仰角の下限] */
const TURRET = {
  spy: [[() => mount(2, 2.1, .045, .5, { box: 1 }), [-6.6, 2.15, 0]]], semi: [[() => mount(1, .95, .025, .3, { seat: 0 }), [-2.2, 1.05, 0]]], chaho: [[() => mount(2, 2.1, .045, .5, { shield: .95, col: C.navy2, box: 1 }), [9.4, 3.75, 0]], [() => mount(2, 2.1, .045, .5, { shield: .95, col: C.navy2, box: 1 }), [-9.8, 3.75, 0]]],
  lcac: [[() => mount(2, 1.9, .045, .5, { col: C.navy2, box: 1 }), [.4, 4.15, 0]]], zpu: [[() => mount(4, 2.0, .045, .36, { col: C.olive2, box: 1 }), [-1.75, 1.85, 0]]], flak: [[() => mount(1, 2.9, .06, .5, { shield: 1.05, col: C.olive2 }), [0, 1.35, 0]]], heavy: [[() => mount(1, 4.7, .095, .7, { shield: 1.25, col: C.olive2 }), [0, 1.65, 0]]], t34: [[SHAPES.t34t, [.25, 1.60, 0]]]
};
const stock = {}, geoOf = k => stock[k] || (stock[k] = SHAPES[k]()); let mats = null;
/* 塗装した時と、焼けた後の材質 */
const paints = () => mats || (mats = [0, 1].map(b => airy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: b ? .95 : .62, metalness: .08, side: THREE.DoubleSide, color: b ? new THREE.Color(.20, .17, .15) : new THREE.Color(1, 1, 1) }), { key: 'surf', edit: s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 for(int i=0;i<2;i++) if(uLamp[i].w>0.){ vec3 l=(viewMatrix*vec4(uLamp[i].xyz-vWp,0.)).xyz; float q=dot(l,l); reflectedLight.directDiffuse+=diffuseColor.rgb*.3183*uLampC[i]*(max(dot(geometryNormal,l)/sqrt(q),0.)*.9+.1)/(q+uLamp[i].w); }`); } })));
/* 影。日の反対側へ少し伸びた、ぼけた楕円を地面に置く */
let blotM = null; const blotG = new THREE.PlaneGeometry(1, 1);
function blot() { if (!blotM) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), G = g.createRadialGradient(32, 32, 4, 32, 32, 32); G.addColorStop(0, 'rgba(0,0,0,1)'); G.addColorStop(.55, 'rgba(0,0,0,.72)'); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); blotM = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: .55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40 }); } const m = new THREE.Mesh(blotG, blotM); m.rotation.x = -PI / 2; m.renderOrder = 3; return m; }
/* 標的1つ分の表示物。makeAircraft が返す物と同じ顔ぶれにそろえる */
function craftOf(type) {
  const root = new THREE.Group(), body = new THREE.Group(), main = new THREE.Mesh(geoOf(type), paints()[0]), guns = []; body.add(main); root.add(body); for (const [f, at] of TURRET[type] || []) { const k = f.key || (f.key = 't' + Math.random()), g = stock[k] || (stock[k] = f()), yaw = new THREE.Group(), tip = new THREE.Group(), m = new THREE.Mesh(g, paints()[0]); yaw.position.fromArray(at); tip.add(m); yaw.add(tip); body.add(yaw); guns.push({ yaw, tip, m }); }
  const S = AIRCRAFT[type], shade = S.surf === 'land' && type !== 'span' ? blot() : null; if (shade) root.add(shade); if (S.big) body.scale.setScalar(S.big); root.userData.land = 1; return { root, body, main, guns, shade, surf: 1, id: type, parts: {}, pane: null, kit: { geo: {}, surf: 1 }, look: LOOK[type], surfaces() {} };
}
for (const id of Object.keys(SURF_TYPES)) LOOK[id] = { tip: [0, 0, 0], jets: [], smoke: 0, hum: 'merlin', eye: null };
return { craftOf, geoOf, paints, SHAPES, carve, C, blot };
})();
