'use strict';
/* ==================================================================
   操縦席の部品。計器板と台の上の物は (u=右, v=上, w=手前) の面に、機体に付く物は目を原点とする機体座標に置く
   K: 組み立て中の操縦席 { b 固定の部品, m 動く部品, pin 針, gl ガラス, art 図版, P 設定 }
   ================================================================== */
const PAINT = {                                // [色, 粗さ, 金属, はげ具合]
  black: [0x17181a, .55, .05, .35], matte: [0x1b1c1d, .82, 0, .15], crinkle: [0x1a1b1d, .68, .05, .5], rubber: [0x131313, .74, 0, 0], bake: [0x141313, .30, 0, .1], steel: [0x8d9296, .36, .9, 0], alu: [0xa9adb0, .42, .85, .2], dull: [0x6d7276, .55, .7, .2], brass: [0x9a7a38, .42, .8, .2],
  red: [0xa8231b, .46, 0, .3], yellow: [0xc99a1e, .52, 0, .3], white: [0xd8d6cc, .5, 0, .2], ivory: [0xcfc8b0, .38, 0, .1], leather: [0x33261d, .56, 0, .14], canvas: [0x7a6d4c, .88, 0, 0], olive: [0x4a4f33, .85, 0, 0], web: [0x6b6748, .9, 0, 0], glassy: [0x050608, .08, 0, 0], wood: [0x5a4630, .7, 0, .2], green: [0x2f7a45, .4, 0, 0]
};
const ink = (b, k, lamp) => b.ink(typeof k === 'string' ? PAINT[k] : k, lamp);

/* ---------- 盤面に付く小物 ---------- */
/* 倒しスイッチ。o.dn: 下向き  o.cap: 赤い覆い('shut' | 'open')  o.big */
function toggleAt(b, u, v, z = 0, o = 0) {
  const s = o.big ? 1.35 : 1, r = .0052 * s; ink(b, 'steel'); b.turn(u, v, z, [[r, 0], [r, .0028], [r * .72, .0034], [r * .72, .0052], [0, .0056]], 6); const t = o.dn ? -.42 : .42; ink(b, o.tip ? PAINT[o.tip] : 'alu'); b.rod([u, v, z + .004], [u, v + Math.sin(t) * .017 * s, z + .004 + Math.cos(t) * .017 * s], .0015 * s, .0024 * s, 7); if (pq === 1) b.ball(u, v + Math.sin(t) * .017 * s, z + .004 + Math.cos(t) * .017 * s, .0024 * s, .0024 * s, .0024 * s, 7);
  if (o.cap) { ink(b, 'red'); if (o.cap === 'shut') { b.box(u, v + .001, z + .011, .013 * s, .030 * s, .018 * s, { b: .002 }); b.box(u, v + .018 * s, z + .004, .015 * s, .004, .006); } else { b.at(u, v + .016 * s, z + .010, -1.1, 0, 0, () => b.box(0, .013 * s, 0, .013 * s, .028 * s, .014 * s, { b: .002 })); } }
}
/* つまみ。t: 'flute' 溝付き / 'bar' 指し棒 / 'cap' 金属 */
function knobAt(b, u, v, z, r, h, t = 'flute', a = .6, col = 'bake') {
  ink(b, col); if (t === 'bar') { b.turn(u, v, z, [[r, 0], [r * .96, h * .35], [0, h * .38]], 16); b.at(u, v, z, 0, 0, -a, () => { b.box(0, 0, h * .6, r * .62, r * 1.9, h * .8, { b: .001 }); ink(b, 'white'); b.rect(0, r * .55, h * 1.0 + .0003, r * .14, r * .7, null, 0); }); return; }
  b.turn(u, v, z, [[r * 1.08, 0], [r * 1.08, h * .16], [r, h * .2], [r * .93, h * .92], [r * .82, h], [0, h]], 16); if (t === 'flute' && pq === 1) { ink(b, [0x050505, .6, 0, 0]); for (let i = 0; i < 9; i++) { const q = i / 9 * 2 * PI; b.at(u + Math.cos(q) * r * .97, v + Math.sin(q) * r * .97, z + h * .58, 0, 0, q, () => b.box(0, 0, 0, r * .10, r * .16, h * .66, { no: 'zZx' })); } } ink(b, t === 'cap' ? 'steel' : 'white'); b.at(u, v, z + h + .0003, 0, 0, -a, () => b.rect(0, r * .5, 0, r * .13, r * .72, null, 0));
}
function pushAt(b, u, v, z, r, col = 'black', h = .005) { ink(b, 'dull'); b.turn(u, v, z, [[r * 1.35, 0], [r * 1.35, .0022], [r * 1.06, .003], [r * 1.02, .001]], 12); ink(b, col); b.turn(u, v, z, [[r, 0], [r * .96, h], [r * .7, h + .0008], [0, h + .001]], 12); }
/* 灯り。name が同じ物は一緒に点く */
function lampAt(K, u, v, z, r, col, name) { const { b } = K; ink(b, 'black'); b.turn(u, v, z, [[r * 1.45, 0], [r * 1.45, .003], [r * 1.12, .0046], [r * 1.02, .002]], 12); b.ink([col, .22, 1, 0], K.lamp(name)); b.turn(u, v, z, [[r, .002], [r * .86, .0052], [r * .5, .0070], [0, .0076]], 12); }
/* 文字の付いた四角い灯り。日なたで消えている時に点いて見えないよう、塗りは暗くして、点いた時の光を7倍にする(金属の値 .4 がその印) */
function signAt(K, u, v, z, w, h, text, col, name, o = 0) { const { b, art } = K, k = K.ppm * 1.25, uv = art.put(w * k, h * k, (c, a, d) => { c.fillStyle = o.bg || '#1c1c1c'; c.fillRect(0, 0, a, d); c.fillStyle = o.fg || '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const L = [].concat(text); L.forEach((t, i) => { let s = d / L.length * (o.fs || .66); c.font = `700 ${s}px ${DIAL_FONT}`; const q = c.measureText(t).width; if (q > a * .92) { s *= a * .92 / q; c.font = `700 ${s}px ${DIAL_FONT}`; } c.fillText(t, a / 2, d * (i + .54) / L.length); }); }); if (!o.bare) { ink(b, 'black'); b.box(u, v, z + .002, w + .005, h + .005, .004, { no: 'z', b: .0008 }); } b.ink([col === 0xffffff ? 0x6a6a6a : col, .3, .4, 0], K.lamp(name)); b.rect(u, v, z + .0045, w, h, uv, 0); }
/* 板に刷った白い字 */
function wordAt(K, u, v, z, h, t, o = 0) { const { b, art } = K, k = K.ppm * (o.k || 1.1), px = h * k, c0 = art.c; c0.font = `600 ${px}px ${DIAL_FONT}`; const w = c0.measureText(t).width / k + h * .3, uv = art.put(w * k, h * 1.25 * k, (c, a, d) => { c.fillStyle = o.bg || K.P.panel; c.fillRect(0, 0, a, d); c.fillStyle = o.fg || '#dcdad0'; c.font = `600 ${px}px ${DIAL_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, a / 2, d * .53); }, 'w' + t + (o.bg || '') + (h * 1e4 | 0)); b.ink([0xffffff, .7, 0, 0], o.lit === 0 ? 0 : 1); b.at(u, v, z + .0004, 0, 0, o.a || 0, () => b.rect(0, 0, 0, w, h * 1.25, uv, 0)); }
/* 盤面を1枚の板として描き、四隅をねじで留める。draw(c, 横, 縦, 画素/m) */
function plateAt(K, u, v, z, w, h, draw, o = 0) {
  const { b, art } = K, k = K.ppm * (o.k || .62), base = o.bg || '#191a1c', uv = draw ? art.put(w * k, h * k, (c, a, d) => { c.fillStyle = base; c.fillRect(0, 0, a, d); c.strokeStyle = c.fillStyle = o.fg || '#d6d4ca'; c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c, a, d, k); }) : null, t = o.t ?? .004;
  const e_ = o.b ?? .0012; b.ink([parseInt(base.slice(1), 16), o.rough || .60, .05, .55]); b.box(u, v, z + t / 2, w, h, t, { no: uv ? 'zZ' : 'z', b: e_ }); if (uv) { b.ink([0xffffff, o.rough || .60, .05, .40], o.dark ? 0 : 1); b.rect(u, v, z + t, w - (pq === 1 ? e_ * 2 : 0), h - (pq === 1 ? e_ * 2 : 0), uv); } if (o.sc !== 0) { const e = .0055; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) screwAt(b, u + x * (w / 2 - e), v + y * (h / 2 - e), z + t, .0028); }
}
/* 盤面に字を書く小さな助け。位置は板の中心からの m */
const lay = (c, a, d, k) => ({ t(x, y, s, str, al = 'center') { c.textAlign = al; c.font = `600 ${s * k}px ${DIAL_FONT}`; c.fillText(str, a / 2 + x * k, d / 2 - y * k); }, line(...p) { c.lineWidth = Math.max(1, k * .0009); c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](a / 2 + x * k, d / 2 - y * k)); c.stroke(); }, box(x, y, w, h, f) { const q = [a / 2 + (x - w / 2) * k, d / 2 - (y + h / 2) * k, w * k, h * k]; c.lineWidth = Math.max(1, k * .0009); f ? c.fillRect(...q) : c.strokeRect(...q); }, arc(x, y, r, a0, a1) { c.lineWidth = Math.max(1, k * .0009); c.beginPath(); c.arc(a / 2 + x * k, d / 2 - y * k, r * k, a0 - PI / 2, a1 - PI / 2); c.stroke(); } });
/* 遮断器の列 */
function fuses(b, u, v, z, nu, nv, du, dv, o = 0) { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const x = u + (i - (nu - 1) / 2) * du, y = v + (j - (nv - 1) / 2) * dv; ink(b, 'dull'); b.turn(x, y, z, [[.0058, 0], [.0040, .003]], 8); ink(b, o.col || 'bake'); b.turn(x, y, z, [[.0036, .002], [.0036, .0094], [0, .010]], 8); if (pq === 1) { ink(b, 'white'); b.disc(x, y, z + .0103, .0016, null, 6); } } }
const wire = (b, pts, r, col = 'rubber', n = 12) => { ink(b, col); b.tube(pts, r, 6, { n, cap: 0 }); };
/* じゃばらのホース */
function hoseAt(b, pts, r, col = [0x23271f, .78, 0, 0], step = .0085) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), L = c.getLength(), n = Math.round(L / step * pq), q = c.getSpacedPoints(n * 2).map(p => [p.x, p.y, p.z]); b.ink(col); b.tube(q, t => r * (Math.round(t * n * 2) & 1 ? .86 : 1), 9, { cap: 0 }); }
/* 帯(ベルト) */
function strap(b, pts, up, w, col = 'web') { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), q = c.getPoints(Math.max(4, Math.round(12 * pq))).map(p => [p.x, p.y, p.z]); ink(b, col); b.band(q, q.map(() => up), i => { const d = norm(sub(q[Math.min(q.length - 1, i + 1)], q[Math.max(0, i - 1)])); return norm(cross(d, up)); }, w / 2, .003); }
/* 規則正しく並んだ鋲。L は [始, 終, 間隔] の線の列、n は面の法線 */
function rivets(b, p, q, step, nrm, r = .0032, col = 'dull') { if (pq < 1) return; const d = sub(q, p), L = len(d), n = Math.max(1, Math.round(L / step)), u = norm(d), v = cross(nrm, u); ink(b, col); for (let i = 0; i <= n; i++) b.on(add(p, mul(d, i / n)), u, v, () => b.turn(0, 0, 0, [[r * 1.05, 0], [0, r * .62]], 6)); }

/* ---------- 風防の枠 ---------- */
/* 外形のガラスを x の面で切り、角度ごとの半径を返す。枠はこの内側に沿わせる */
function glassAt(K, x) {
  const c = K.cut || (K.cut = {}), id = Math.round(x * 1000); if (c[id]) return c[id]; const g = K.kit.geo.glass, p = g.attributes.position.array, ix = g.index.array, [ex, ey] = K.look.eye, S = [], cutAt = X => {
  for (let t = 0; t < ix.length; t += 3) { let a = null, b = null; for (let k = 0; k < 3; k++) { const i = ix[t + k] * 3, j = ix[t + (k + 1) % 3] * 3; if ((p[i] - X) * (p[j] - X) < 0) { const f = (X - p[i]) / (p[j] - p[i]), q = [p[i + 1] + (p[j + 1] - p[i + 1]) * f - ey, p[i + 2] + (p[j + 2] - p[i + 2]) * f]; a ? b = q : a = q; } } if (a && b) S.push([a, b]); } return S.length; };
  for (let d = 0; d < .05 && !cutAt(x + ex - d) && !cutAt(x + ex + d); d += .004);      // 風防と天蓋の継ぎ目に当たると、切り口が無い。いちばん近いガラスの所で切る
  const cy = K.P.mid ?? -.12, R = a => { const dy = Math.sin(a), dz = Math.cos(a); let r = 0; for (const [p, q] of S) { const ay = p[0] - cy, az = p[1], by = q[0] - cy, bz = q[1], m = (by - ay) * dz - (bz - az) * dy; if (Math.abs(m) < 1e-9) continue; const s = (az * dy - ay * dz) / m; if (s < -.02 || s > 1.02) continue; const h = (ay + (by - ay) * s) * dy + (az + (bz - az) * s) * dz; if (h > r) r = h; } return r; };
  return c[id] = { cy, R, top: z => { let y = -9; for (const [p, q] of S) if ((p[1] - z) * (q[1] - z) <= 0 && p[1] !== q[1]) y = Math.max(y, p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])); return y; }, at: (a, inn = 0) => { const r = R(a) - inn; return [x, cy + Math.sin(a) * r, Math.cos(a) * r]; }, down: y => { let lo = -1.2, hi = .8; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2, r = R(m); r < .02 || cy + Math.sin(m) * r < y ? lo = m : hi = m; } return hi + .004; } };
}
/* 輪の枠。x の位置、a = 前後の幅の半分、t = 厚み、in = ガラスからの隙間、y = 足元の高さ
   rake: 上端が x にあって、下へ 1m 行くごとに後ろへずれる量。寝た枠はガラスを何枚かに切り、その間を補って沿わせる */
function hoopAt(K, x, o) {
  const { b } = K, G = glassAt(K, x), rk = o.rake || 0, top = G.at(PI / 2)[1], cut = rk ? [0, 1, 2, 3, 4, 5, 6].map(i => glassAt(K, x - rk * .11 * i)) : null, near = (a, inn = 0) => { let X = x, p; for (let i = 0; i < 6; i++) { const q = clamp((x - X) / (rk * .11), 0, 5.999), j = q | 0, ra = cut[j].R(a), rb = cut[j + 1].R(a), r = ra < .02 || rb < .02 ? 0 : lerp(ra, rb, q - j) - inn; p = [X, G.cy + Math.sin(a) * r, Math.cos(a) * r]; X = x - rk * Math.max(0, top - p[1]); } return p; },
    foot = () => { let lo = -1.2, hi = .8; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2, p = near(m); Math.hypot(p[1] - G.cy, p[2]) < .02 || p[1] < (o.y ?? sillOf(K, p[0])[0]) ? lo = m : hi = m; } return hi + .004; }, g = rk ? { cy: G.cy, at: near } : G, a0 = rk ? foot() : g.down(o.y ?? sillOf(K, x)[0]), n0 = Math.round((o.n || 26) * pq) * 2, pts = [], out = []; for (let i = 0; i <= n0; i++) { const a = lerp(a0, PI - a0, i / n0), p = g.at(a, o.in ?? .004); if (Math.hypot(p[1] - g.cy, p[2]) > .03) pts.push(p); } const n = pts.length - 1; if (n < 1) return { pts: [], out: [] }; for (let i = 0; i <= n; i++) { const d = sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]); let q = norm([0, d[2], -d[1]]); if (dot(q, sub([0, g.cy, 0], [0, pts[i][1], pts[i][2]])) < 0) q = mul(q, -1); out.push(q); }
  if (o.lean) for (const p of pts) p[0] += o.lean * (p[1] - g.cy);
  ink(b, o.ink || K.P.frame); b.band(pts, out, [1, 0, 0], o.a, o.t ?? .012); if (o.lip) { const e = o.lip > 0 ? 1 : -1; b.band(pts.map(p => [p[0] + e * (o.a - .003), p[1], p[2]]), out, [1, 0, 0], .0028, Math.abs(o.lip)); } if (o.seal) { ink(b, 'rubber'); b.tube(pts.map((p, i) => add(add(p, mul(out[i], (o.t ?? .012) * .5)), [o.seal * o.a, 0, 0])), .006, 6, { cap: 0 }); }
  if (o.bolt && pq === 1) { const m = Math.round(o.bolt); ink(b, 'dull'); for (let i = 1; i < m; i++) { const f = i / m * n, j = f | 0, p = mix3(pts[j], pts[Math.min(n, j + 1)], f - j), q = out[j]; b.on(add(p, mul(q, o.t ?? .012)), [1, 0, 0], cross(q, [1, 0, 0]), () => { b.turn((i & 1 ? .5 : -.5) * (o.bz ?? 1) * o.a, 0, 0, [[.0042, 0], [.0034, .0018], [0, .0022]], 7); }); } }
  return { pts, out };
}
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/* 縁の線 P.sill = [[x, y, z], …] を x で読む → [y, z] */
function sillOf(K, x) { const L = K.P.sill; if (x <= L[0][0]) return [L[0][1], L[0][2]]; for (let i = 0; i + 1 < L.length; i++) if (x <= L[i + 1][0]) { const t = (x - L[i][0]) / (L[i + 1][0] - L[i][0]); return [lerp(L[i][1], L[i + 1][1], t), lerp(L[i][2], L[i + 1][2], t)]; } const e = L[L.length - 1]; return [e[1], e[2]]; }
/* 左右の縁の枠。h = 高さ、t = 内側への厚み、dy = 縁からの上下 */
function railAt(K, x0, x1, o) {
  const { b } = K, n = Math.max(3, Math.round((x1 - x0) / .09 * pq)); for (const g of [-1, 1]) { const pts = [], out = []; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), [y, z] = sillOf(K, x); pts.push([x, y + (o.dy || 0), g * (z - (o.in ?? .004))]); out.push([0, 0, -g]); } ink(b, o.ink || K.P.frame); b.band(pts, out, [0, 1, 0], o.h / 2, o.t); if (o.pad) { ink(b, 'rubber'); b.tube(pts.map(p => [p[0], p[1] + o.h / 2 * .7, p[2] - g * o.t * .6]), o.pad, 7, { cap: 3, flat: 1 }); } if (o.bolt) for (let i = 0; i < pts.length - 1; i++) rivets(b, add(pts[i], [0, 0, -g * o.t]), add(pts[i + 1], [0, 0, -g * o.t]), o.bolt, [0, 0, -g], .0036); }
}
/* 前の風防の柱。a, c は右側の両端の [x, z]。高さはガラスの面から求める。左右対称 */
function postAt(K, a, c, w, t, col) {
  const { b } = K, n = few ? 3 : 5, P_ = [], O = []; for (let i = 0; i <= n; i++) { const x = lerp(a[0], c[0], i / n), z = lerp(a[1], c[1], i / n), g = glassAt(K, x); let lo = g.down(-9), hi = PI / 2; for (let j = 0; j < 14; j++) { const m = (lo + hi) / 2; Math.cos(m) * g.R(m) > z ? lo = m : hi = m; } const p = g.at(hi, .004); P_.push(p); O.push(norm([-.55, -(p[1] - g.cy) * .9 - .02, -p[2]])); }
  for (const g of [-1, 1]) { const f = v => [v[0], v[1], v[2] * g], Q = P_.map(f), N = O.map(f); ink(b, col || K.P.frame); b.band(Q, N, i => norm(cross(norm(sub(Q[Math.min(n, i + 1)], Q[Math.max(0, i - 1)])), N[i])), w / 2, t); if (pq === 1) { ink(b, 'rubber'); b.tube(Q.map((p, i) => add(p, mul(N[i], t * .5))), w * .36, 6, { cap: 0, flat: 1 }); } }
}

/* 平らな正面ガラスの柱。a, c は右側の両端の [x, z]。その z でのガラスの上の面に沿わせ、目の方へ向ける */
function sparAt(K, a, c, w, t, col) {
  const { b } = K, n = few ? 3 : 6, P_ = []; for (let i = 0; i <= n; i++) { const x = lerp(a[0], c[0], i / n), z = lerp(a[1], c[1], i / n); P_.push([x, glassAt(K, x).top(z) - .005, z]); }
  for (const g of [-1, 1]) { const Q = P_.map(p => [p[0], p[1], p[2] * g]), N = Q.map(p => norm(mul(p, -1))); ink(b, col || K.P.frame); b.band(Q, N, i => norm(cross(norm(sub(Q[Math.min(n, i + 1)], Q[Math.max(0, i - 1)])), N[i])), w / 2, t); if (pq === 1) { ink(b, 'rubber'); b.tube(Q.map((p, i) => add(p, mul(N[i], t * .3))), w * .58, 6, { cap: 0, flat: .5 }); } }
}

/* ---------- 胴体の中 ---------- */
/* 側壁と床と背中と足元の隔壁。P.tub = [[y, 縁からの幅の差], …] を上から順に */
function tubAt(K) {
  const { b, P } = K, T = P.tub, fl = P.floor ?? -1.04, xs = [P.back0 ?? -.62, -.44, -.24, -.04, .16, .36, .56, P.fwd ?? 1.02], n = few ? 1 : 2, X = []; xs.forEach((x, i) => { if (i) for (let k = 1; k < n; k++) X.push(lerp(xs[i - 1], x, k / n)); X.push(x); });
  const zAt = (x, y) => { const [sy, sz] = sillOf(K, x); let a = [sy, 0]; for (const t of T) { if (y >= t[0]) { const k = (y - t[0]) / ((a[0] - t[0]) || 1); return sz + lerp(t[1], a[1], clamp(k, 0, 1)); } a = t; } return sz + a[1]; }; K.zAt = zAt;
  for (const g of [-1, 1]) { ink(b, P.wall_); b.loft([null, ...T].map(t => X.map(x => { const [sy, sz] = sillOf(K, x); return t ? [x, t[0], g * (sz + t[1])] : [x, sy - .004, g * (sz - .010)]; })), { open: 1, mid: [.2, P.ledge ? .5 : -.6, 0], in: 1 });      // ledge: 縁のすぐ下に水平な棚がある。棚の面が上を向くよう、基準の点を上に置く
    /* 縦の骨と横の筋。骨は L 形の断面 */
    if (P.ribs) for (const x of P.ribs) { ink(b, P.rib_ || P.wall_); const ys = [sillOf(K, x)[0] - .03, ...T.map(t => t[0])].filter(y => y > fl); const p = ys.map(y => [x, y, g * (zAt(x, y) - .001)]); if (p.length > 1) { b.band(p, p.map(() => [0, 0, -g]), [1, 0, 0], .010, .004); b.band(p.map(q => [q[0] + .008, q[1], q[2]]), p.map(() => [0, 0, -g]), [1, 0, 0], .0016, .022); for (let i = 0; i + 1 < p.length; i++) rivets(b, add(p[i], [-.005, 0, -g * .004]), add(p[i + 1], [-.005, 0, -g * .004]), .034, [0, 0, -g]); } }
    for (const y of P.strings || []) { ink(b, P.rib_ || P.wall_); const p = X.filter(x => x > -.5 && x < .8).map(x => [x, y, g * (zAt(x, y) - .001)]); b.band(p, p.map(() => [0, 0, -g]), [0, 1, 0], .008, .008); }
  }
  ink(b, P.floor_ || 'matte'); { const z = zAt(.2, fl + .02) - .004, a = X[0], c = P.fwd ?? 1.02; b.box((a + c) / 2, fl - .01, 0, c - a, .02, z * 2, { no: 'y' }); if (P.tread) { ink(b, P.tread); for (const g of [-1, 1]) for (let i = 0; i < 9; i++) b.box(.36 + i * .055, fl + .002, g * .15, .008, .004, .15, { no: 'y' }); } }
  ink(b, P.wall_); { const f = P.fwd ?? 1.02, z = zAt(f, -.6); const t = P.fwdTop ?? -.40; b.box(f, (fl + t) / 2, 0, .012, t - fl, z * 2 + .10, { no: 'X' }); }      // 足元の隔壁
  { const x = P.back0 ?? -.62, y1 = Math.min(P.back1 ?? -.30, sillOf(K, x)[0] - .004), z = zAt(x, -.55) + .01; b.box(x, (fl + y1) / 2, 0, .02, y1 - fl, z * 2); }
  shelfAt(K, P.shelf);
}
/* 座席の後ろ、風防の終わりまでの棚。無線機の箱と、風防を動かす筋交いを載せる */
function shelfAt(K, o = 0) {
  const { b, P } = K, x1 = P.back0 ?? -.62, x0 = P.sill[0][0] - .02, m = Math.max(6, Math.round(12 * pq)), up = o.up ?? .02, dy = o.dy ?? -.012, R = [0, .33, .66, 1].map(t => { const x = lerp(x1 + .01, x0, t), [y, z] = sillOf(K, x); return Array.from({ length: m + 1 }, (_, i) => { const u = i / m * 2 - 1; return [x, y + dy + up * (1 - u * u), u * (z + .004)]; }); });
  ink(b, o.ink || P.hood_ || PAINT.matte); b.loft(R, { open: 1, mid: [-.8, -1.6, 0] }); if (x1 - x0 > .24 && o.box !== 0) { const x = lerp(x1, x0, .42), y = sillOf(K, x)[0] + dy + up; ink(b, 'crinkle'); b.box(x, y + (o.h ?? .05) / 2, 0, (x1 - x0) * .46, o.h ?? .05, Math.min(.34, sillOf(K, x)[1] * 1.1), { b: .008 }); ink(b, 'dull'); for (const g of [-1, 1]) b.rod([x1 - .01, y + .01, g * .10], [x - .10, y + .01, g * .05], .008, .008, 8); }
}
/* 計器板の上のひさしと、風防の下まで続く甲板。P.deck = [[x, 中央の高さ], …]、一番手前がひさしの先 */
function deckAt(K) {
  const { b, P } = K, D = P.deck, m = Math.max(8, Math.round(22 * pq)), pw_ = P.crown || 2.6, row = ([x, c, w, e]) => { const [sy, sz] = sillOf(K, x), hw = w ?? sz + .006, ey = e ?? Math.min(sy - .010, c), r = []; for (let i = 0; i <= m; i++) { const t = i / m * 2 - 1; r.push([x + (P.sweep || 0) * t * t * (x < P.box[0] ? 1 : 0), ey + (c - ey) * (1 - Math.pow(Math.abs(t), pw_)), t * hw]); } return r; }, R = D.map(row);
  ink(b, P.hood_ || PAINT.matte); b.loft(R, { open: 1, mid: [.8, -1.6, 0] }); b.loft(R.slice(0, 2).map(r => r.map(p => [p[0], p[1] - .010, p[2]])), { open: 1, mid: [.8, 1.6, 0], in: 0 });
  ink(b, P.lip_ || PAINT.rubber); b.tube(R[0].map(p => [p[0], p[1] - .005, p[2]]), P.lip ?? .0085, 8, {}); K.lipRow = R[0];
}
/* 計器板の面。P.box = [目からの距離, 上端, 幅, 高さ], 上が少し奥へ倒れる */
function onPanel(K, f) { const { P } = K, [bx, top] = P.box, t = P.tilt ?? .16; K.b.on([bx, top, 0], [0, 0, 1], [Math.sin(t), Math.cos(t), 0], f); }
/* 計器板そのもの。line は (u, v) の輪郭。v は上端が 0 */
function boardAt(K, line, o = 0) { const { b, P } = K, w = o.w ?? 0; ink(b, o.ink || P.board_); b.slab(line, w - (o.t ?? .005), w, { rim: o.rim ?? .003 }); }
/* 台の面。原点は台の上面の中心。u=右(+z), v=前(+x), w=上。a は前後の傾き(前上がり+)、r は内側への傾き */
function onDesk(K, b, x, y, z, a, f, r = 0) { const c = Math.cos(a), s = Math.sin(a), v = [c, s, 0], w0 = [-s, c, 0], u = norm(add(mul([0, 0, 1], Math.cos(r)), mul(w0, Math.sin(r) * (z > 0 ? 1 : -1)))); b.on([x, y, z], u, v, f); }
/* 側壁の面。side -1 = 左。原点は壁の上の点 */
function onWall(K, b, side, x, y, f, off = 0) { const z = side * ((K.zAt ? K.zAt(x, y) : .36) - .002 - off); side < 0 ? b.on([x, y, z], [1, 0, 0], [0, 1, 0], f) : b.on([x, y, z], [-1, 0, 0], [0, 1, 0], f); }
/* 横の台の箱。x0..x1, 上面 y, 内側の面 z0。外側は壁まで */
function deskAt(K, g, x0, x1, y0, y1, z0, o = 0) { const { b, P } = K, d = o.d ?? .16; ink(b, o.ink || P.desk_ || PAINT.crinkle); const zi = g * z0, f = (x, y) => g * (K.zAt(x, y) + .004), a = [x0, y0, zi], c = [x1, y1, zi], e = [x1, y1, f(x1, y1)], h = [x0, y0, f(x0, y0)]; const q = (p, r, s, t, n) => { const id = [p, r, s, t].map((v, i) => b.vert(...v, ...n, .0005, .0005, [0, 1, 1, 0][i] * len(sub(r, p)), [0, 0, 1, 1][i] * len(sub(t, p)), 9, 9)); b.quad(...id); }; q(a, c, e, h, norm([-(y1 - y0), x1 - x0, 0])); q(a, c, [x1, y1 - d, zi], [x0, y0 - d, zi], [0, 0, -g]); q(a, h, [x0, y0 - d, f(x0, y0 - d)], [x0, y0 - d, zi], [-1, 0, 0]); q(c, e, [x1, y1 - d, f(x1, y1 - d)], [x1, y1 - d, zi], [1, 0, 0]); ink(b, 'dull'); b.rod([x0, y0, zi], [x1, y1, zi], .0022, .0022, 5, 0); }

/* ---------- 手と腕と脚 ----------
   手は、握る棒の軸を +y、棒の中心を原点とする座標で作る(右手。手首は後ろ・右)。o.r 棒の半径、o.trig 人差し指を引き金に掛ける */
function handAt(b, o = 0) {
  const r = o.r || .019, col = o.ink || PAINT.leather, pal = o.palm || col, F = .0098 * (o.fat || 1), P2 = (a, q, y) => [Math.sin(a) * q, y, Math.cos(a) * q];      // a: 右(+z)から前(+x)へ
  const finger = (y, a0, a1, L, k = 1, lift = 0) => { const n = Math.max(6, Math.round(11 * pq)), pts = []; for (let i = 0; i <= n; i++) { const t = i / n, a = lerp(a0, a1, t), q = r + F * k * (1.05 - .1 * t) + (1 - t) * (1 - t) * .010 + lift * t; pts.push(P2(a, q, y + (L || 0) * t)); } ink(b, col); b.tube(pts, t => F * k * (1.02 - .22 * t * t + .07 * Math.exp(-Math.pow((t - .30) * 9, 2)) + .06 * Math.exp(-Math.pow((t - .66) * 9, 2))) * (t > .985 ? .45 : t > .93 ? .82 : 1), 9, { flat: 1 }); };
  if (o.tip) return finger(.032, .80, 2.75, -.004, .98, .012);      // 引き金に掛けた人差し指だけ。引き金と一緒に動かす
  finger(-.034, .62, 4.2, .003, .90); finger(-.0125, .70, 4.35, .001, .98); finger(.0095, .72, 4.35, 0, 1.02); if (!o.trig) finger(.0315, .72, 4.2, -.002, .97);
  /* 手の甲と手のひら。手首から指の付け根へ断面をつなぐ */
  { const m = Math.max(8, Math.round(14 * pq)), up = [0, 1, 0], Q = [[-1.05, .105, -.012, .026, .021], [-.95, .078, -.010, .029, .020], [-.72, .056, -.006, .036, .0185], [-.30, .044, -.002, .041, .0165], [.15, .0405, .000, .0425, .0150], [.55, .0395, .000, .042, .0125], [.78, .0370, .000, .0385, .0095]], cen = Q.map(([a, q, y]) => P2(a, r - .019 + q, y)), S = Q.map(([, , , h, d], i) => { const T = norm(sub(cen[Math.min(6, i + 1)], cen[Math.max(0, i - 1)])), ux = norm(cross(T, up)), R = []; for (let j = 0; j < m; j++) { const t = j / m * 2 * PI, e = Math.cos(t), s = Math.sin(t); R.push(add(cen[i], add(mul(up, Math.pow(Math.abs(e), .84) * Math.sign(e) * h), mul(ux, Math.pow(Math.abs(s), .84) * Math.sign(s) * d)))); } return R; }); ink(b, col); b.loft(S, { cap: 3 }); void pal;
    ink(b, col); b.ball(...P2(-1.0, r + .024, .000), .0185, .0235, .0175, 12); const Y = o.thumb ?? 0; b.tube([P2(-1.02, r + .034, .002), P2(-1.48, r + .0215, .021 + Y * .4), P2(-2.02, r + .0125, .037 + Y * .8), P2(-2.52, r + .0095, .047 + Y)], t => .0122 * (1.06 - .24 * t + .05 * Math.exp(-Math.pow((t - .62) * 8, 2))) * (t > .985 ? .45 : t > .93 ? .82 : 1), 10, { n: 11 }); }
  const w = P2(-1.05, r - .019 + .105, -.012), d = norm(sub(w, P2(-.86, r - .019 + .068, -.008))); if (o.cuff !== 0) { ink(b, o.cuffInk || col); b.tube([add(w, mul(d, -.012)), add(w, mul(d, .012)), add(w, mul(d, .040)), add(w, mul(d, .066))], t => lerp(.0270, .0385, t) * (1 + .03 * Math.sin(t * 9)), 12, { flat: 1.18, n: 8 }); ink(b, [0x15120f, .7, 0, 0]); b.tube([add(w, mul(d, .010)), add(w, mul(d, .017))], .0300, 12, { flat: 1.18, cap: 0 }); }
  return { wrist: add(w, mul(d, .052)), dir: d };
}
/* 袖。手首から肘へ。布のしわを太さの揺れで出す */
function sleeveAt(b, w, e, o = 0) {      // o.dir: 手首の向き。袖口はその向きで始まり、肘へ曲がる
  const col = o.ink || PAINT.olive, L = len(sub(e, w)), c = o.dir ? add(w, mul(o.dir, L * .24)) : mix3(w, e, .5), z0 = Math.min(w[2], e[2]) - .004, z1 = Math.max(w[2], e[2]) + .004; c[2] = clamp(c[2], z0, z1);      // 横へふくらんで壁に埋まらないように
  const at = t => add(add(mul(w, (1 - t) * (1 - t)), add(mul(c, 2 * t * (1 - t)), mul(e, t * t))), [0, -.010 * Math.sin(t * PI), 0]), n = Math.round(26 * pq); b.ink(col);
  b.tube(Array.from({ length: n + 1 }, (_, i) => at(i / n)), t => lerp(.0425, .056, Math.pow(t, .7)) * (1 + .045 * Math.sin(t * 31 + 1) * (1 - t * .5) + .03 * Math.sin(t * 57)), 14, { flat: 1.10 }); if (o.cuff !== 0) { b.ink([col[0], .9, 0, 0]); b.tube([at(-.008), at(.03), at(.07)], .0465, 14, { flat: 1.10 }); }
}
/* 太ももと膝と脛。付け根・膝・足首は右側の位置。左右対称 */
function legsAt(K, hip, knee, foot, o = 0) {
  const { b } = K, col = o.ink || PAINT.olive; for (const g of [-1, 1]) { const f = p => [p[0], p[1], p[2] * g], n = Math.round(22 * pq), A = [], h = f(hip), k = f(knee), a = f(foot); for (let i = 0; i <= n; i++) { const t = i / n; A.push(t < .62 ? add(mix3(h, k, t / .62), [0, .016 * Math.sin(t / .62 * PI), 0]) : mix3(k, a, (t - .62) / .38)); } const S = A.map((p, i) => i > 0 && i < n ? mul(add(add(A[i - 1], A[i + 1]), mul(p, 2)), .25) : p);
    b.ink(col); b.tube(S, t => (t < .62 ? lerp(.088, .067, t / .62) : lerp(.066, .054, (t - .62) / .38)) * (1 + .028 * Math.sin(t * 44 + g) + .022 * Math.sin(t * 83)), 16, { flat: 1.08 });
    if (o.gsuit) { b.ink(o.gsuit); const m = (t, l) => S.slice(Math.round(t * n), Math.round((t + l) * n) + 1).map(p => add(p, [0, .010, 0])); b.tube(m(.10, .36), .084, 14, { flat: .92 }); b.ink([0x23271c, .88, 0, 0]); for (const t of [.17, .30]) { const c = S[Math.round(t * n)], d = norm(sub(S[Math.round(t * n) + 1], c)); b.tube([add(c, add(mul(d, -.009), [0, .012, 0])), add(c, add(mul(d, .009), [0, .012, 0]))], .0862, 14, { cap: 0, flat: .92 }); } }
    if (o.pocket) { b.ink([o.pocket, .9, 0, 0]); const p = S[Math.round(n * .80)]; b.box(p[0] - .02, p[1] + .045, p[2], .10, .10, .055, { b: .006 }); }
    ink(b, o.boot || [0x1c1512, .5, 0, 0]); const an = f(foot); b.tube([add(an, [-.035, .055, 0]), add(an, [0, -.01, 0]), add(an, [.05, -.035, 0]), add(an, [.115, -.035, 0]), add(an, [.15, -.040, 0])], t => .049 * (t < .02 ? .80 : 1 - .35 * t), 10, { flat: 1.0, n: 9 });
  }
  if (TALE) lapAt(K, hip, knee, o); else if (o.map) { const t = mix3(hip, knee, .72); K.b.on(add(t, [0, o.gsuit ? .104 : .085, 0]), [0, 0, 1], norm(sub(knee, hip)), () => { ink(b, 'black'); b.box(0, 0, 0, .115, .155, .006, { b: .002 }); const uv = K.art.put(.108 * K.ppm * .8, .146 * K.ppm * .8, mapArt); b.ink([0xc9c5b8, .34, 0, 0]); b.rect(0, 0, .0045, .108, .146, uv, 0); ink(b, 'web'); b.box(0, -.052, .003, .16, .018, .005); ink(b, 'alu'); b.box(0, .068, .006, .03, .010, .006, { b: .001 }); }); }
}
/* 비행 일지 の地図を留める板。左の太ももに巻いてある。紙は knee.js が、K.lap に残した場所へ載せる
   1권 は薄い金属の板に鉛筆、2권 は黒い板に볼펜、3권 は태블릿 */
function lapAt(K, hip, knee, o) {
  const { b } = K, id = K.kit.id, era = { p51: 0, yak9p: 0, mig15: 0, f86: 0, f5e: 1, f5a: 1, f4d: 1, f4e: 1, mig17: 1, mig19s: 1, mig21: 1 }[id] ?? 2, f = p => [p[0], p[1], -p[2]], h = f(hip), k = f(knee), v = norm(sub(k, h)), u = norm(sub([0, 0, 1], mul(v, v[2]))), at = add(mix3(h, k, .62), mul(cross(u, v), o.gsuit ? .118 : .088)); K.lap = { at, u, v, w: .160, h: era > 1 ? .0062 : .0040, era };
  b.on(at, u, v, () => {
    ink(b, era ? 'web' : 'canvas'); for (const y of [-.062, .058]) for (const s of [-1, 1]) { b.box(s * .0900, y, -.022, .007, .026, .050); b.box(s * .0835, y, .0008, .018, .026, .004); }
    if (era > 1) { b.ink([0x0b0c0d, .30, .1, 0]); b.box(0, 0, 0, .180, .232, .011, { b: .004 }); b.ink([0x2a2d30, .35, .2, 0]); b.box(.0865, 0, .0052, .0045, .020, .0016); return; }
    ink(b, era ? 'black' : [0x4b4f44, .62, .25, .35]); b.box(0, 0, 0, .176, .224, .006, { b: .002 }); ink(b, era ? 'dull' : 'alu'); b.box(0, .1045, .0075, .066, .017, .006, { b: .0015 }); b.rod([-.030, .1125, .0115], [.030, .1125, .0115], .0046, .0046, 10); ink(b, 'steel'); for (const s of [-1, 1]) b.rod([s * .024, .1045, .0095], [s * .024, .1045, .0118], .0024, .0024, 8);
    const x = .0915, z = .0062; ink(b, 'leather'); b.box(x, -.012, z, .012, .013, .011);
    if (era) { b.ink([0xd9d9d4, .30, 0, 0]); b.rod([x, -.078, z], [x, .030, z], .0036, .0036, 10); b.ink([0x1d3a8a, .30, 0, 0]); b.rod([x, -.088, z], [x, -.076, z], .0040, .0038, 10); ink(b, 'steel'); b.rod([x, .030, z], [x, .044, z], .0034, .0008, 10); b.box(x + .0042, -.066, z + .001, .0012, .034, .003); }
    else { b.ink([0x9c6a1c, .48, 0, .1]); b.rod([x, -.070, z], [x, .030, z], .0037, .0037, 6); ink(b, 'brass'); b.rod([x, -.079, z], [x, -.070, z], .0039, .0039, 8); b.ink([0x9a4c44, .85, 0, 0]); b.rod([x, -.087, z], [x, -.079, z], .0035, .0037, 8); b.ink([0xc39a63, .75, 0, 0]); b.rod([x, .030, z], [x, .0425, z], .0037, .0011, 6); b.ink([0x1c1c1e, .5, 0, 0]); b.rod([x, .0425, z], [x, .0465, z], .0011, .0003, 6); }
  });
}
/* 膝の上の航空図。海と島と升目、鉛筆の線 */
function mapArt(c, a, d) { c.fillStyle = '#e8e3cf'; c.fillRect(0, 0, a, d); c.fillStyle = '#b9d3d8'; c.fillRect(0, d * .42, a, d * .58); c.fillStyle = '#e3d9b2'; const R = seeded(7); for (let i = 0; i < 9; i++) { c.beginPath(); const x = R() * a, y = d * (.40 + R() * .5), r = a * (.04 + R() * .10); for (let k = 0; k <= 10; k++) c[k ? 'lineTo' : 'moveTo'](x + Math.cos(k * .628) * r * (.6 + R() * .7), y + Math.sin(k * .628) * r * (.5 + R() * .6)); c.fill(); } c.strokeStyle = 'rgba(60,70,90,.35)'; c.lineWidth = 1; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(a * i / 6, 0); c.lineTo(a * i / 6, d); c.moveTo(0, d * i / 7); c.lineTo(a, d * i / 7); c.stroke(); } c.strokeStyle = '#a33328'; c.lineWidth = Math.max(1, a * .012); c.beginPath(); c.moveTo(a * .15, d * .12); c.lineTo(a * .55, d * .44); c.lineTo(a * .82, d * .80); c.stroke(); c.strokeRect(a * .53, d * .42, a * .04, a * .04); }

/* ---------- 座席 ---------- */
/* 頭当てと背と肩帯、両脇の縁。目の後ろなので、振り向いた時に見える */
function chairAt(K, o = 0) {
  const { b } = K, x = o.x ?? -.30, col = o.ink || PAINT.crinkle, w = o.w ?? .20, t = o.t ?? .02, pan = o.pan ?? -.80; ink(b, col); b.at(x, 0, 0, 0, 0, o.lean ?? .12, () => {
    if (o.armor) { ink(b, o.armor); b.on([-.05, 0, 0], [0, 0, 1], [0, 1, 0], () => b.slab(o.plate || [[-.17, -.62], [.17, -.62], [.19, -.12], [.13, .06], [-.13, .06], [-.19, -.12]], -.008, .008)); }
    ink(b, col); b.box(-.02, -.46, 0, .035, .66, w * 2, { b: .006 }); for (const g of [-1, 1]) b.box(.03, -.52, g * w, .12, .50, .014, { b: .004 });
    ink(b, o.pad || PAINT.leather); b.box(-.005, o.hy ?? -.03, 0, .07, o.hh ?? .13, o.hw ?? .20, { b: .02 }); ink(b, col); b.box(-.045, o.hy ?? -.03, 0, .03, (o.hh ?? .13) + .03, (o.hw ?? .20) + .03, { b: .005 });
    if (o.back !== 0) { ink(b, o.cush || PAINT.olive); b.box(.012, -.44, 0, .05, .50, w * 1.7, { b: .02 }); }
  });
  ink(b, col); b.box(x + .22, pan - .02, 0, .46, .05, w * 2, { b: .01 }); for (const g of [-1, 1]) b.box(x + .22, pan + .055, g * (w + .006), .44, .12, .014, { b: .004 }); ink(b, o.cush || PAINT.olive); b.box(x + .24, pan + .025, 0, .42, .05, w * 1.86, { b: .02 }); void t;
  K.seat = { x, w, pan, lean: o.lean ?? .12, belt: o.belt };
}
/* 胴・肩・二の腕と、体の上を通る帯。座席の背に沿わせる。これが無いと、下を向いた時に手足だけが浮いて見える */
function bodyAt(K) {
  const { b, P, seat: q } = K; if (!q) return; const tl = Math.tan(q.lean), D = [[-.73, .146, .092], [-.63, .146, .098], [-.51, .154, .102], [-.40, .172, .100], [-.32, .174, .088], [-.268, .136, .072], [-.232, .078, .058], [-.206, .062, .052]], n = D.length, back = y => q.x - y * tl + .037, mid = (y, d) => Math.min(back(y) + d * .86, lerp(-.105, -.030, (-.32 - y) / .41));
  const pow = (c, e) => Math.sign(c) * Math.pow(Math.abs(c), e), m = seg(20); b.ink(P.suit); b.loft(D.map(([y, w, d], i) => Array.from({ length: m }, (_, j) => { const t = j / m * 2 * PI, k = 1 + (i < n - 2 ? .022 * Math.sin(t * 3 + i * 2.3) : 0); return [mid(y, d) + pow(Math.cos(t), .84) * d * k, y, pow(Math.sin(t), .88) * w * k]; })), { cap: 3 });
  const skin = (y, z, e = .004) => { let i = 0; while (i < n - 2 && D[i + 1][0] < y) i++; const A_ = D[i], B = D[i + 1], k = clamp((y - A_[0]) / (B[0] - A_[0]), 0, 1), w = lerp(A_[1], B[1], k), d = lerp(A_[2], B[2], k); return [lerp(mid(A_[0], A_[2]), mid(B[0], B[2]), k) + d * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(z) / w), 2.2)), .42) + e, y, z]; };
  /* 体に沿う帯。胸より下では面の傾きに合わせて帯をねじり、片側が体に埋まらないようにする */
  const belt = (pts, w) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), L = c.getPoints(Math.max(8, seg(20))).map(p => [p.x, p.y, p.z]), dir = i => norm(sub(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)])), wide = L.map(([, y, z]) => norm(mix3([0, 0, 1], norm(sub(skin(y, z + .014), skin(y, z - .014))), smooth((-.235 - y) / .06)))), out = L.map((p, i) => { const o = norm(cross(wide[i], dir(i))); return dot(o, sub(p, [mid(p[1], .1), p[1] - .10, 0])) < 0 ? mul(o, -1) : o; }); ink(b, q.belt || 'web'); b.band(L, out, i => norm(cross(dir(i), out[i])), w / 2, .003); };
  for (const g of [-1, 1]) {
    belt([[back(-.12) - .05, -.122, g * .052], [back(-.14) + .004, -.139, g * .056], [back(-.20) + .020, -.192, g * .066], [mid(-.24, .060), -.219, g * .077], ...[-.285, -.325, -.365, -.41, -.455, -.50, -.545].map((y, i) => skin(y, g * [.088, .092, .090, .084, .074, .060, .044][i], .006))], .042);
    strap(b, [[back(q.pan + .1) + .02, q.pan + .10, g * (q.w - .004)], [mid(-.62, .108) + .01, -.615, g * .166], skin(-.585, g * .110, .008), skin(-.572, g * .032, .010)], norm([.62, .78, 0]), .044, q.belt);
  }
  const f = skin(-.572, 0, .012); ink(b, 'alu'); b.on(f, [0, 0, 1], norm([.78, -.62, 0]), () => { b.box(0, 0, .004, .064, .048, .010, { b: .003 }); ink(b, 'steel'); b.box(.006, 0, .012, .032, .020, .006, { b: .002 }); });
  for (const [name, , e] of K.arms || []) { const g = name === 'armR' ? 1 : -1, s = [mid(-.32, .092) - .012, -.322, g * .172]; b.ink(P.suit); b.tube([add(s, [0, .022, g * -.05]), s, add(mix3(s, e, .5), [.012, 0, g * .012]), e], t => lerp(.066, .054, t) * (1 + .035 * Math.sin(t * 26 + 1)), 14, { n: 14 }); }
}
/* 射出座席の引き手。s: 'side' 両脇 / 'mid' 股の間 / 'top' 頭の上 / 'cap' 頭当ての上の、顔を覆う幕の輪 */
function pullAt(K, s, x, y, z, o = 0) {
  const { b } = K, art = K.art; const stripe = () => art.put(48, 12, (c, a, d) => { c.fillStyle = '#d6a719'; c.fillRect(0, 0, a, d); c.fillStyle = '#141414'; for (let i = -1; i < 6; i++) { c.beginPath(); c.moveTo(i * 12, d); c.lineTo(i * 12 + 6, d); c.lineTo(i * 12 + 14, 0); c.lineTo(i * 12 + 8, 0); c.fill(); } }, 'stripe'); b.ink([0xffffff, .5, 0, .2]); const uv = stripe();
  const loop = (pts, r) => { const m = 8, n = pts.length; for (let i = 0; i + 1 < n; i++) { const a = pts[i], c = pts[i + 1], w = norm(sub(c, a)), u = norm(cross(w, Math.abs(w[1]) < .9 ? UP : [1, 0, 0])), v = cross(w, u), k = seg(m); let L = null; for (let j = 0; j <= k; j++) { const t = j / k * 2 * PI, d = add(mul(u, Math.cos(t)), mul(v, Math.sin(t))), q0 = b.vert(...add(a, mul(d, r)), ...d, lerp(uv[0], uv[2], i / (n - 1)), lerp(uv[1], uv[3], j / k)), q1 = b.vert(...add(c, mul(d, r)), ...d, lerp(uv[0], uv[2], (i + 1) / (n - 1)), lerp(uv[1], uv[3], j / k)); if (L) b.quad(L[0], q0, q1, L[1]); L = [q0, q1]; } } };
  if (s === 'mid') loop([[-.030, -.112], [-.036, -.045], [-.038, 0], [-.030, .035], [0, .046], [.030, .035], [.038, 0], [.036, -.045], [.030, -.112]].map(([u, v]) => [x + v * .3, y + v, z + u]), .0065); else if (s === 'cap') loop([[-.030, 0, -.034], [-.008, .040, -.036], [.022, .050, -.030], [.034, .044, 0], [.022, .050, .030], [-.008, .040, .036], [-.030, 0, .034]].map(([p, q, r]) => [x + p, y + q, z + r]), .0062); else if (s === 'side') for (const g of [-1, 1]) loop([[-.03, -.035], [-.02, .0], [.02, .018], [.07, .018], [.085, -.004], [.075, -.03]].map(([u, v]) => [x + u, y + v, g * z]), .0075); else loop([[-.09, .04], [-.085, 0], [-.05, -.03], [0, -.036], [.05, -.03], [.085, 0], [.09, .04]].map(([u, v]) => [x, y + v, z + u]), .007);
}
/* ペダル。part で左右別に動かす */
function pedalsAt(K, x, y, z, o = 0) { for (const g of [-1, 1]) K.part(g < 0 ? 'pedL' : 'pedR', [x, y, g * z], b => { ink(b, o.ink || 'dull'); b.at(x, y, g * z, 0, 0, -.35, () => { b.box(0, 0, 0, .016, .13, .105, { b: .004 }); ink(b, 'black'); for (let i = 0; i < 4; i++) b.box(-.010, -.045 + i * .03, 0, .005, .008, .10); }); ink(b, 'dull'); b.rod([x + .01, y + .02, g * z], [x + .06, y + .34, g * (z + .02)], .011, .011, 8); }); }
