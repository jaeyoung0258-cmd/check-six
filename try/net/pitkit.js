'use strict';
/* ==================================================================
   操縦席を組み立てる道具。形はすべて1つの頂点の列に書き足し、1回の描画で済ませる
   座標: 目の位置が原点で x=前, y=上, z=右。計器板や横の台の上では (u=右, v=上, w=手前) で部品を置く
   頂点ごとに持つ物: 色(sRGBのまま)と空の見え方、粗さ・金属・はげ具合・灯りの番号、図版の座標、面の中での位置と半分の大きさ(縁のはげに使う)
   ================================================================== */
const PIT_LAMP = 28;                          // 灯りの数。0 は光らない、1 は夜の計器の照明
const pq = few ? .52 : 1, seg = n => Math.max(5, Math.round(n * pq));

/* 作業用の列は使い回す(乗り換えのたびに確保しない) */
const pitPad = {};
function pitMesh(name, cap) {
  const w = pitPad[name] || (pitPad[name] = { P: new Float32Array(cap * 3), N: new Float32Array(cap * 3), C: new Uint8Array(cap * 4), S: new Uint8Array(cap * 4), U: new Float32Array(cap * 2), D: new Float32Array(cap * 4), A: new Float32Array(cap * 4), I: new Uint32Array(cap * 4) }), { P, N, C, S, U, D, A, I } = w;
  let n = 0, k = 0, M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], col = [90, 90, 90], sur = [150, 0, 0, 0], pin = [0, 0, 0, 0]; const st = [];
  const mul_ = (a, b) => { const r = new Array(12); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[j] * b[i * 3] + a[3 + j] * b[i * 3 + 1] + a[6 + j] * b[i * 3 + 2] + (i === 3 ? a[9 + j] : 0); return r; };
  const vert = (x, y, z, a, b, c, u = .0005, v = .0005, du = 0, dv = 0, hu = 9, hv = 9) => {
    const i = n * 3, j = n * 4; if (n >= cap) return cap - 1;
    P[i] = M[0] * x + M[3] * y + M[6] * z + M[9]; P[i + 1] = M[1] * x + M[4] * y + M[7] * z + M[10]; P[i + 2] = M[2] * x + M[5] * y + M[8] * z + M[11];
    N[i] = M[0] * a + M[3] * b + M[6] * c; N[i + 1] = M[1] * a + M[4] * b + M[7] * c; N[i + 2] = M[2] * a + M[5] * b + M[8] * c;
    C[j] = col[0]; C[j + 1] = col[1]; C[j + 2] = col[2]; C[j + 3] = 255; S[j] = sur[0]; S[j + 1] = sur[1]; S[j + 2] = sur[2]; S[j + 3] = sur[3]; U[n * 2] = u; U[n * 2 + 1] = v; D[j] = du; D[j + 1] = dv; D[j + 2] = hu; D[j + 3] = hv; A[j] = pin[0]; A[j + 1] = pin[1]; A[j + 2] = pin[2]; A[j + 3] = pin[3]; return n++;
  };
  const tri = (a, b, c) => {                   // 法線と逆向きに並んでいたら入れ替える
    const x = a * 3, y = b * 3, z = c * 3, e = P[y] - P[x], f = P[y + 1] - P[x + 1], g = P[y + 2] - P[x + 2], h = P[z] - P[x], i = P[z + 1] - P[x + 1], j = P[z + 2] - P[x + 2], s = (f * j - g * i) * (N[x] + N[y] + N[z]) + (g * h - e * j) * (N[x + 1] + N[y + 1] + N[z + 1]) + (e * i - f * h) * (N[x + 2] + N[y + 2] + N[z + 2]);
    I[k++] = a; I[k++] = s < 0 ? c : b; I[k++] = s < 0 ? b : c;
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const b = {
    get tris() { return k / 3; }, get verts() { return n; },
    /* 今の座標系を取り出す / 借りた座標系で書く */
    get here() { return M; }, by(m, f) { st.push(M); M = m; f(b); M = st.pop(); },
    /* 座標系。at は平行移動と回転(y→x→z の順)、on は面 [原点, u軸, v軸] */
    at(x, y, z, rx, ry, rz, f) { if (typeof rx === 'function') { f = rx; rx = 0; } if (typeof ry === 'function') { f = ry; ry = 0; } if (typeof rz === 'function') { f = rz; rz = 0; } const a = Math.cos(rx || 0), s = Math.sin(rx || 0), c = Math.cos(ry || 0), t = Math.sin(ry || 0), e = Math.cos(rz || 0), g = Math.sin(rz || 0); st.push(M); M = mul_(M, [c * e + t * s * g, a * g, -t * e + c * s * g, -c * g + t * s * e, a * e, t * g + c * s * e, t * a, -s, c * a, x, y, z]); f(b); M = st.pop(); },
    on(o, u, v, f) { const w = cross(u, v); st.push(M); M = mul_(M, [...u, ...v, ...w, ...o]); f(b); M = st.pop(); },
    flipZ(f) { st.push(M); M = mul_(M, [1, 0, 0, 0, 1, 0, 0, 0, -1, 0, 0, 0]); f(b); M = st.pop(); },
    pt: q => [M[0] * q[0] + M[3] * q[1] + M[6] * q[2] + M[9], M[1] * q[0] + M[4] * q[1] + M[7] * q[2] + M[10], M[2] * q[0] + M[5] * q[1] + M[8] * q[2] + M[11]],
    dir: q => [M[0] * q[0] + M[3] * q[1] + M[6] * q[2], M[1] * q[0] + M[4] * q[1] + M[7] * q[2], M[2] * q[0] + M[5] * q[1] + M[8] * q[2]],
    /* 塗り。p = [色, 粗さ, 金属, はげ]、lamp は灯りの番号 */
    ink(p, lamp = 0) { const h = p[0]; col = [h >> 16 & 255, h >> 8 & 255, h & 255]; sur = [p[1] * 255 | 0, p[2] * 255 | 0, (p[3] || 0) * 255 | 0, lamp]; return b; },
    pin(x, y, z, i) { pin = [...b.pt([x, y, z]), i]; return b; },      // 針の軸(計器の針だけに使う)
    vert, tri, quad,
    /* 四角。uv = [左, 上, 右, 下] */
    rect(x, y, z, w, h, uv, e = 1) { const a = w / 2, c = h / 2, [l, t, r, d] = uv || [.0005, .0005, .0005, .0005], q = e ? [a, c] : [9, 9]; quad(vert(x - a, y - c, z, 0, 0, 1, l, d, -a, -c, ...q), vert(x + a, y - c, z, 0, 0, 1, r, d, a, -c, ...q), vert(x + a, y + c, z, 0, 0, 1, r, t, a, c, ...q), vert(x - a, y + c, z, 0, 0, 1, l, t, -a, c, ...q)); },
    /* 4点の面 */
    face(p, q, r, s, uv) { const n_ = norm(cross(sub(q, p), sub(s, p))), [l, t, e, d] = uv || [.0005, .0005, .0005, .0005], a = len(sub(q, p)) / 2, c = len(sub(s, p)) / 2; quad(vert(...p, ...n_, l, d, -a, -c, a, c), vert(...q, ...n_, e, d, a, -c, a, c), vert(...r, ...n_, e, t, a, c, a, c), vert(...s, ...n_, l, t, -a, c, a, c)); },
    /* 箱。o.b = 面取り、o.uv = 手前の面の図版、o.no = 省く面(x X y Y z Z) */
    box(x, y, z, a, b_, c, o = 0) {
      const v = o.b && pq === 1 ? o.b : 0, h = [a / 2, b_ / 2, c / 2], no = o.no || '';
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
        if (no.includes('xyz'[i]) && s < 0 || no.includes('XYZ'[i]) && s > 0) continue; const p = (i + 1) % 3, q = (i + 2) % 3, N_ = [0, 0, 0]; N_[i] = s; const uv = i === 2 && s > 0 && o.uv, e = [];
        for (const [f, g] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const t = [x, y, z], fu = i === 2 ? f : f, gu = g; t[i] += s * h[i]; t[p] += fu * (h[p] - v); t[q] += gu * (h[q] - v); e.push(vert(...t, ...N_, uv ? f < 0 ? uv[0] : uv[2] : .0005, uv ? g < 0 ? uv[3] : uv[1] : .0005, f * (h[p] - v), g * (h[q] - v), h[p] - v, h[q] - v)); } quad(...e);
      }
      if (v) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const p = (i + 1) % 3, q = (i + 2) % 3, N_ = [0, 0, 0]; N_[p] = s * .7071; N_[q] = t * .7071; const L = [];
        for (const [e, f] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const r = [x, y, z]; r[i] += e * (h[i] - v); r[p] += s * (h[p] - (f ? v : 0)); r[q] += t * (h[q] - (f ? 0 : v)); L.push(vert(...r, ...N_, .0005, .0005, 0, 0, 0, 0)); } quad(...L); }
    },
    /* 2点を結ぶ丸棒 */
    rod(p, q, r0, r1 = r0, m = 10, cap_ = 3) {
      m = seg(m); const d = sub(q, p), L = len(d) || 1e-6, w = mul(d, 1 / L), u = norm(cross(w, Math.abs(w[1]) < .9 ? UP : [1, 0, 0])), v = cross(w, u), sl = (r0 - r1) / L, a = [], c = [];
      for (let i = 0; i <= m; i++) { const t = i / m * 2 * PI, s = Math.sin(t), e = Math.cos(t), o = add(mul(u, e), mul(v, s)), nn = norm(add(o, mul(w, sl))); a.push(vert(...add(p, mul(o, r0)), ...nn, .0005, .0005, t * r0, -L / 2, 9, L / 2)); c.push(vert(...add(q, mul(o, r1)), ...nn, .0005, .0005, t * r1, L / 2, 9, L / 2)); }
      for (let i = 0; i < m; i++) quad(a[i], a[i + 1], c[i + 1], c[i]);
      for (const [f, o, r, s] of [[1, p, r0, -1], [2, q, r1, 1]]) if (cap_ & f && r > .0004) { const e = []; for (let i = 0; i < m; i++) { const t = i / m * 2 * PI; e.push(vert(...add(o, add(mul(u, Math.cos(t) * r), mul(v, Math.sin(t) * r))), ...mul(w, s), .0005, .0005, 0, r, 9, r)); } const z = vert(...o, ...mul(w, s), .0005, .0005, 0, 0, 9, r); for (let i = 0; i < m; i++) tri(z, e[i], e[(i + 1) % m]); }
    },
    /* 回転体。prof = [[半径, 高さ], …]。角の立った所は法線を分ける。uv は平らな面だけに貼る円の図版 */
    turn(x, y, z, prof, m = 16, o = 0) {
      m = seg(m); const T = []; for (let i = 0; i <= m; i++) { const t = i / m * 2 * PI + (o.t || 0); T.push([Math.cos(t), Math.sin(t), t]); }
      for (let j = 0; j + 1 < prof.length; j++) {
        const [r0, h0] = prof[j], [r1, h1] = prof[j + 1], L = Math.hypot(r1 - r0, h1 - h0) || 1, nr = (h1 - h0) / L, nh = -(r1 - r0) / L, soft = (p, q) => { if (!p || !q) return [nr, nh]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, a = (q[1] - p[1]) / l, c = -(q[0] - p[0]) / l; if (a * nr + c * nh < .72) return [nr, nh]; const e = Math.hypot(a + nr, c + nh); return [(a + nr) / e, (c + nh) / e]; }, n0 = soft(prof[j - 1], prof[j]), n1 = soft(prof[j + 1], prof[j + 2]), s = o.in ? -1 : 1;
        const A_ = [], B = []; for (const [c, t, a] of T) { A_.push(vert(x + c * r0, y + t * r0, z + h0, c * n0[0] * s, t * n0[0] * s, n0[1] * s, .0005, .0005, a * r0, -L / 2, 9, L / 2 + (o.e || 0))); B.push(vert(x + c * r1, y + t * r1, z + h1, c * n1[0] * s, t * n1[0] * s, n1[1] * s, .0005, .0005, a * r1, L / 2, 9, L / 2 + (o.e || 0))); }
        for (let i = 0; i < m; i++) { if (r1 > 1e-5) tri(A_[i], B[i + 1], B[i]); if (r0 > 1e-5) tri(A_[i], A_[i + 1], B[i + 1]); }
      }
    },
    /* 円い図版。dome は縁の法線の傾き(ガラスの丸み) */
    disc(x, y, z, r, uv, m = 24, dome = 0) { m = seg(m); const [l, t, e, d] = uv || [.0005, .0005, .0005, .0005], cu = (l + e) / 2, cv = (t + d) / 2, c = vert(x, y, z, 0, 0, 1, cu, cv, 0, 0, 9, 9), L = []; for (let i = 0; i <= m; i++) { const a = i / m * 2 * PI, s = Math.sin(a), q = Math.cos(a), n_ = norm([q * dome, s * dome, 1]); L.push(vert(x + q * r, y + s * r, z, ...n_, cu + q * (e - l) / 2, cv + s * (t - d) / 2, q * r, s * r, 9, 9)); } for (let i = 0; i < m; i++) tri(c, L[i], L[i + 1]); },
    /* 管。r は数か t(0..1) の関数。n で点を補間して滑らかにする */
    tube(pts, r, m = 8, o = 0) {
      m = seg(m); let L = pts; if (o.n) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); L = c.getPoints(Math.max(3, Math.round(o.n * (o.keep ? 1 : pq)))).map(p => [p.x, p.y, p.z]); }
      const R = typeof r === 'function' ? r : () => r; let u = null, s = 0; const rows = [];
      const ends = [[], []]; L.forEach((p, i) => { const w = norm(sub(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)])); if (i) s += len(sub(p, L[i - 1])); u = u ? flat(u, w) : norm(cross(w, Math.abs(w[1]) < .9 ? UP : [1, 0, 0])); const v = cross(w, u), t = i / (L.length - 1), q = R(t), q1 = R(Math.min(1, t + .5 / L.length)), q0 = R(Math.max(0, t - .5 / L.length)), step = len(sub(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)])) / 2 || 1e-4, sl = clamp((q0 - q1) / step, -2, 2), row = [], E = i === 0 ? ends[0] : i === L.length - 1 ? ends[1] : null; for (let j = 0; j <= m; j++) { const a = j / m * 2 * PI, d = add(mul(u, Math.cos(a) * (o.flat || 1)), mul(v, Math.sin(a))), d2 = norm(add(add(mul(u, Math.cos(a) / (o.flat || 1)), mul(v, Math.sin(a))), mul(w, sl))), at = add(p, mul(d, q)); if (E) E.push(at); row.push(vert(...at, ...d2, .0005, .0005, a * q, s, 9, 9)); } rows.push(row); });
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < m; j++) quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
      if (o.cap !== 0) for (const [e, i, f] of [[0, 0, 1], [1, L.length - 1, L.length - 2]]) { const w = norm(sub(L[i], L[f])), c = vert(...L[i], ...w), E = ends[e].map(q => vert(...q, ...w)); for (let j = 0; j < m; j++) tri(c, E[j], E[j + 1]); }
    },
    /* 断面の列に皮を張る。rings[i] は同じ数の点。法線は周りの点から求める。o.open: 輪を閉じない */
    loft(rings, o = 0) {
      const R = rings.length, m = rings[0].length, id = [], at = (i, j) => rings[clamp(i, 0, R - 1)][o.open ? clamp(j, 0, m - 1) : (j + m) % m], W = o.open ? m : m + 1, cen = rings.map(r => mul(r.reduce(add, [0, 0, 0]), 1 / m)); let s = 0;
      for (let i = 0; i < R; i++) { if (i) s += len(sub(cen[i], cen[i - 1])); const row = []; let a = 0; for (let j = 0; j < W; j++) { if (j) a += len(sub(at(i, j), at(i, j - 1))); let n_ = cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j))); if (len(n_) < 1e-9) n_ = sub(at(i, j), cen[i]); n_ = norm(n_); const out = sub(at(i, j), o.mid || cen[clamp(i, 0, R - 1)]); if (dot(n_, out) * (o.in ? -1 : 1) < 0) n_ = mul(n_, -1); row.push(vert(...at(i, j), ...n_, .0005, .0005, a, s, 9, 9)); } id.push(row); }
      for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < W; j++) quad(id[i][j], id[i][j + 1], id[i + 1][j + 1], id[i + 1][j]);
      if (!o.open) for (const [i, e, on] of [[0, 1, 1], [R - 1, R - 2, 2]]) if ((o.cap ?? 3) & on) { const w = norm(sub(cen[i], cen[e])), c = vert(...cen[i], ...w), E = []; for (let j = 0; j <= m; j++) E.push(vert(...at(i, j), ...w)); for (let j = 0; j < m; j++) tri(c, E[j], E[j + 1]); }
    },
    /* 楕円体 */
    ball(x, y, z, a, b_, c, m = 12, o = 0) { m = seg(m); const h = Math.max(4, Math.round(m * .6)), id = [], v0 = o.from ?? 0, v1 = o.to ?? 1; for (let i = 0; i <= h; i++) { const p = lerp(v0, v1, i / h) * PI, s = Math.sin(p), q = Math.cos(p), row = []; for (let j = 0; j <= m; j++) { const t = j / m * 2 * PI, d = [s * Math.cos(t), s * Math.sin(t), q]; row.push(vert(x + d[0] * a, y + d[1] * b_, z + d[2] * c, ...norm([d[0] / a, d[1] / b_, d[2] / c]), .0005, .0005, t * a, p * c, 9, 9)); } id.push(row); } for (let i = 0; i < h; i++) for (let j = 0; j < m; j++) quad(id[i][j], id[i][j + 1], id[i + 1][j + 1], id[i + 1][j]); },
    /* 板。輪郭(u,v)を w0..w1 に押し出す。縁に細い帯を作り、そこだけ塗装がはげるようにする。o.uv = [左上u, 左上v, 幅, 高さ, 図版] */
    slab(pts, w0, w1, o = 0) {
      const m = pts.length; let ar = 0; for (let i = 0; i < m; i++) { const p = pts[i], q = pts[(i + 1) % m]; ar += p[0] * q[1] - q[0] * p[1]; } const L = ar < 0 ? pts.slice().reverse() : pts, e = o.rim ?? .004, map = (x, y) => { if (!o.uv) return [.0005, .0005]; const [a, c, w, h, r] = o.uv; return [lerp(r[0], r[2], (x - a) / w), lerp(r[1], r[3], (c - y) / h)]; };
      const nor = i => { const p = L[i], q = L[(i + 1) % m]; const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / d, -(q[0] - p[0]) / d]; }, T = L.map((p, i) => { const a = nor((i + m - 1) % m), c = nor(i), k_ = 1 + a[0] * c[0] + a[1] * c[1], f = e / Math.max(.35, k_); return [p[0] - (a[0] + c[0]) * f, p[1] - (a[1] + c[1]) * f]; });
      const id = T.map(p => vert(p[0], p[1], w1, 0, 0, 1, ...map(...p))); for (const t of THREE.ShapeUtils.triangulateShape(T.map(p => new THREE.Vector2(...p)), [])) tri(id[t[0]], id[t[1]], id[t[2]]);
      for (let i = 0; i < m; i++) { const j = (i + 1) % m, p = L[i], q = L[j], s = T[i], t = T[j], c = nor(i), l = Math.hypot(q[0] - p[0], q[1] - p[1]); quad(vert(p[0], p[1], w1, 0, 0, 1, ...map(...p), 0, e, 9, e), vert(q[0], q[1], w1, 0, 0, 1, ...map(...q), l, e, 9, e), vert(t[0], t[1], w1, 0, 0, 1, ...map(...t), l, 0, 9, e), vert(s[0], s[1], w1, 0, 0, 1, ...map(...s), 0, 0, 9, e)); if (!o.flat) { const h = (w1 - w0) / 2; quad(vert(p[0], p[1], w0, c[0], c[1], 0, .0005, .0005, 0, -h, 9, h), vert(q[0], q[1], w0, c[0], c[1], 0, .0005, .0005, l, -h, 9, h), vert(q[0], q[1], w1, c[0], c[1], 0, .0005, .0005, l, h, 9, h), vert(p[0], p[1], w1, c[0], c[1], 0, .0005, .0005, 0, h, 9, h)); } }
    },
    /* 図版を貼った、向きのある帯。pts = 中心線, out = 各点の外向き, w = 幅方向(単位), a = 幅の半分, t = 厚み */
    band(pts, out, side, a, t) {
      const S_ = typeof side === 'function' ? side : () => side, row = pts.map((p, i) => { const s = S_(i), o = out[i], d = (x, y) => add(add(p, mul(s, x)), mul(o, y)); return [d(-a, 0), d(a, 0), d(a, t), d(-a, t)]; }); let l = 0;
      for (let i = 0; i + 1 < pts.length; i++) { const A_ = row[i], B = row[i + 1], L = len(sub(pts[i + 1], pts[i])); for (let e = 0; e < 4; e++) { const f = (e + 1) % 4, n0 = e === 0 ? mul(out[i], -1) : e === 2 ? out[i] : mul(S_(i), e === 1 ? 1 : -1), n1 = e === 0 ? mul(out[i + 1], -1) : e === 2 ? out[i + 1] : mul(S_(i + 1), e === 1 ? 1 : -1), h = (e & 1 ? Math.abs(t) : a * 2) / 2, g = t < 0 && !(e & 1) ? -1 : 1; quad(vert(...A_[e], ...mul(n0, g), .0005, .0005, l, -h, 9, h), vert(...A_[f], ...mul(n0, g), .0005, .0005, l, h, 9, h), vert(...B[f], ...mul(n1, g), .0005, .0005, l + L, h, 9, h), vert(...B[e], ...mul(n1, g), .0005, .0005, l + L, -h, 9, h)); } l += L; }
    },
    /* 出来た頂点を取り出す。plain: 針の軸が要らない物 */
    done(o = 0) {
      const g = new THREE.BufferGeometry(), nn = new Int8Array(n * 4); for (let i = 0; i < n; i++) { const l = 127 / (Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1); nn[i * 4] = N[i * 3] * l; nn[i * 4 + 1] = N[i * 3 + 1] * l; nn[i * 4 + 2] = N[i * 3 + 2] * l; }
      g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C.slice(0, n * 4), 4, true)); g.setAttribute('aS', new THREE.BufferAttribute(S.slice(0, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U.slice(0, n * 2), 2)); g.setAttribute('aD', new THREE.BufferAttribute(D.slice(0, n * 4), 4)); if (o.pin) g.setAttribute('aP', new THREE.BufferAttribute(A.slice(0, n * 4), 4));
      g.setIndex(new THREE.BufferAttribute(n > 65535 ? I.slice(0, k) : Uint16Array.from(I.subarray(0, k)), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(.2, -.4, 0), 2.2); return g;
    },
    raw: () => ({ P, N, C, I, n, k })
  };
  return b;
}

/* ---------- 光の回り方 ----------
   部品を 6cm の升目に置き、空から来る光がどれだけ残るかを向きごとに調べる。底の暗さや、ひさしの下の陰はここから出る */
function* pitShade(list) {
  const c = .06, k1 = 1 / c, X0 = -.78, Y0 = -1.14, Z0 = -.60, NX = 38, NY = 26, NZ = 20, PX = NX + 4, PY = NY + 4, G = PX * PY * (NZ + 4), sy = PX, sz = PX * PY, F = pitPad.F || (pitPad.F = { d: new Float32Array(G), t: new Float32Array(G), a: new Float32Array(G * 4) }), { d, t, a } = F;      // 升目の外側に2つずつ余白を置く。余白はいつも明るい
  d.fill(0); a.fill(0); t.fill(1); const put = (x, y, z, w) => { const i = (x - X0) * k1 | 0, j = (y - Y0) * k1 | 0, k = (z - Z0) * k1 | 0; if (x > X0 && y > Y0 && z > Z0 && i < NX && j < NY && k < NZ) d[(k + 2) * sz + (j + 2) * sy + i + 2] += w; };
  const soot = (P, I, q0, q1) => { for (let q = q0; q < q1; q += 3) {
    const A = I[q] * 3, B = I[q + 1] * 3, C = I[q + 2] * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2], e = uy * vz - uz * vy, f = uz * vx - ux * vz, g = ux * vy - uy * vx, ar = Math.sqrt(e * e + f * f + g * g) / 2; if (ar < 6e-6) continue;
    if (ar < .0016) { put(P[A] + (ux + vx) / 3, P[A + 1] + (uy + vy) / 3, P[A + 2] + (uz + vz) / 3, ar * k1 * k1 * 2.5); continue; }
    const m = Math.min(24, Math.ceil(Math.sqrt(ar) / .045)), w = ar / (m * m) * k1 * k1 * 2.5; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { let s = (i + .5) / m, r = (j + .5) / m; if (s + r > 1) { s = 1 - s; r = 1 - r; } put(P[A] + ux * s + vx * r, P[A + 1] + uy * s + vy * r, P[A + 2] + uz * s + vz * r, w); }
  } };
  for (const { P, I, k } of list) for (let q = 0; q < k; q += 36000) { soot(P, I, q, Math.min(k, q + 36000)); yield 'soot'; }
  for (let i = 0; i < G; i++) if (d[i] > 3) d[i] = 3;
  const D = []; for (const [el, n, o, w] of [[.22, 6, 0, .065], [.75, 6, .5, .085], [1.571, 1, 0, .10]]) for (let i = 0; i < n; i++) { const h = (i + o) / n * 2 * PI + .11; D.push([Math.cos(el) * Math.cos(h), Math.sin(el), Math.cos(el) * Math.sin(h), w]); }
  const sweep = v => {                         // 向きごとに、光の来る側から升目を順にたどる。一つ手前の層の値を補間して受け取る
    const ax = Math.abs(v[0]) > Math.max(v[1], Math.abs(v[2])) ? 0 : Math.abs(v[2]) > v[1] ? 2 : 1, dm = Math.abs(v[ax]), up = v[ax] > 0 ? 1 : -1, S = [1, sy, sz], N3 = [NX, NY, NZ], u = ax === 0 ? 1 : 0, w = ax === 2 ? 1 : 2, su = v[u] / dm, sw = v[w] / dm, u0 = Math.floor(su), w0 = Math.floor(sw), fu = su - u0, fw = sw - w0, o = up * S[ax] + u0 * S[u] + w0 * S[w], o1 = o + S[u], o2 = o + S[w], o3 = o2 + S[u], k0 = (1 - fu) * (1 - fw), k1_ = fu * (1 - fw), k2 = (1 - fu) * fw, k3 = fu * fw, l = 1 / dm, W_ = v[3], wx = W_ * v[0], wy = W_ * v[1], wz = W_ * v[2];
    for (let g = 0; g < N3[ax]; g++) { const h = ((up > 0 ? N3[ax] - 1 - g : g) + 2) * S[ax]; for (let e = 0; e < N3[w]; e++) { let i = h + (e + 2) * S[w] + 2 * S[u]; for (let f = 0; f < N3[u]; f++, i += S[u]) { const p = t[i + o] * k0 + t[i + o1] * k1_ + t[i + o2] * k2 + t[i + o3] * k3, j = i * 4, q = d[i]; a[j] += p * W_; a[j + 1] += p * wx; a[j + 2] += p * wy; a[j + 3] += p * wz; t[i] = q > 0 ? p * Math.exp(-q * l) : p; } } }
  };
  for (let i = 0; i < D.length; i++) { sweep(D[i]); if (i % 3 === 2) yield 'sky'; }
  const shade = (P, N, C, i0, i1) => { for (let i = i0; i < i1; i++) {   // 頂点ごとに、面の向きと合わせて明るさを決める
    const q = i * 3, nx = N[q], ny = N[q + 1], nz = N[q + 2], x = Math.min(NX - .001, Math.max(-.999, (P[q] + nx * .05 - X0) * k1 - .5)) + 2, y = Math.min(NY - .001, Math.max(-.999, (P[q + 1] + ny * .05 - Y0) * k1 - .5)) + 2, z = Math.min(NZ - .001, Math.max(-.999, (P[q + 2] + nz * .05 - Z0) * k1 - .5)) + 2, i0 = x | 0, j0 = y | 0, k0 = z | 0, fx = x - i0, fy = y - j0, fz = z - k0; let e = 0, o = (k0 * sz + j0 * sy + i0) * 4;
    for (let s = 0; s < 8; s++) { const w = (s & 1 ? fx : 1 - fx) * (s & 2 ? fy : 1 - fy) * (s & 4 ? fz : 1 - fz), j = o + ((s & 1) + (s & 2 ? sy : 0) + (s & 4 ? sz : 0)) * 4, l = a[j]; e += w * (l === 0 ? .9 + .85 * ny : l + 1.6 * (a[j + 1] * nx + a[j + 2] * ny + a[j + 3] * nz)); }
    C[i * 4 + 3] = Math.min(1, Math.max(.02, e * .5)) * 255;
  } };
  for (const { P, N, C, n } of list) for (let i = 0; i < n; i += 9000) { shade(P, N, C, i, Math.min(n, i + 9000)); yield 'shade'; }
}

/* ---------- 図版 ----------
   文字盤・表札・台の盤面を1枚に詰める。左上の隅は白で、図版の無い面はそこを指す */
function pitArt(w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.fillStyle = '#191a1b'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 8); const room = [{ x: 8, y: 0, w: w - 8, h }], seen = {}; let sum = 0;
  return {
    cv, c, w, h, get used() { return sum / w / h; },
    /* 幅と高さ(画素)の場所を取り、描いて、[左, 上, 右, 下] を返す。空きの中から余りの一番少ない所を選び、残りを二つに分ける */
    put(a, b, draw, key) {
      if (key && seen[key]) return seen[key]; a = Math.max(4, Math.round(a)); b = Math.max(4, Math.round(b)); const W_ = a + 2, H_ = b + 2; let best = -1, top = 1e9; for (let i = 0; i < room.length; i++) { const r = room[i], e = r.w - W_, f = r.h - H_; if (e < 0 || f < 0) continue; const q = Math.min(e, f); if (q < top) { top = q; best = i; } }
      if (best < 0) { console.warn('pit art full', a, b, key || ''); return [.0005, .0005, .0005, .0005]; } const r = room.splice(best, 1)[0], e = r.w - W_, f = r.h - H_, wide = e < f; sum += W_ * H_;
      if (e > 5) room.push({ x: r.x + W_, y: r.y, w: e, h: wide ? H_ : r.h }); if (f > 5) room.push({ x: r.x, y: r.y + H_, w: wide ? r.w : W_, h: f });
      const X = r.x + 1, Y = r.y + 1; c.save(); c.beginPath(); c.rect(X - 1, Y - 1, W_, H_); c.clip(); c.translate(X - 1, Y - 1); c.scale(W_ / a, H_ / b); draw(c, a, b); c.restore(); const u = [(X + .25) / w, (Y + .25) / h, (X + a - .25) / w, (Y + b - .25) / h]; if (key) seen[key] = u; return u;
    }
  };
}

/* ---------- 材質 ---------- */
const PIT_HEAD = `uniform sampler2D uNoise; uniform vec3 uSunB,uFlood,uInk,uBounce,uLampA,uLampB,uCan; uniform float uGlow[${PIT_LAMP}]; uniform vec2 uHoop[4]; uniform vec4 uRail,uHood; uniform float uSoft;`;
/* 固定の部品と動く部品で共用する。形ごとの違いは頂点に持たせてある */
function pitMat(U, art, o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: art, roughness: 1, metalness: 1, envMapIntensity: .9, side: o.both ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uNoise: { value: world.noise } }, o.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${PIT_HEAD}\nattribute vec4 aC,aS,aD; ${o.pin ? `attribute vec4 aP; uniform vec3 uPin[${o.pin}]; varying vec3 vBall;` : ''} varying vec4 vC,vS,vD; varying vec3 vGl,vBp;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${o.pin ? 'vec3 pa=uPin[int(aP.w+.5)]; if(aP.w>62.5||(aS.w*255.>2.5&&aS.w*255.<4.5)) pa=vec3(0.);' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.pin ? '{ vec3 ax=normalize(normal),r=transformed-aP.xyz,pu=normalize(cross(vec3(.7071,.7071,0.),ax)); transformed=aP.xyz+r*cos(pa.x)-cross(ax,r)*sin(pa.x)+pu*pa.y+cross(ax,pu)*pa.z; }' : ''}
        vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a); vS=aS; vD=aD; vBp=transformed; vec3 bn=objectNormal; int li=int(aS.w*255.+.5); vGl=li==1?uInk:vec3(uGlow[li]); if(li>4&&aS.y>.2){ vGl*=aS.y>.9?9.:7.; vS.y=0.; }${o.pin ? ' vBall=vec3(aD.xy,li==2?1.:0.); if(li==2) vGl=uInk*.6;' : ''}
        { vec3 a=uLampA-vBp,b=uLampB-vBp; vGl+=uFlood*(max(dot(bn,normalize(a)),0.)/(dot(a,a)+.03)+max(dot(bn,normalize(b)),0.)/(dot(b,b)+.03)+.35*aC.a+.15)*.05; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PIT_HEAD}\nvarying vec4 vC,vS,vD; varying vec3 vGl,vBp; ${o.pin ? 'varying vec3 vBall;' : ''} float pWorn=0.;
      float shut(vec3 p){                      // 影の地図を使わない時の日向と日陰。日差しをさかのぼり、風防の縁と枠に当たるかを見る
        vec3 d=uSunB; if(d.y<=.02) return 0.; float s=1.,t=(uRail.x-p.y)/d.y; if(t>0.){ vec3 q=p+d*t; float k=.012+.05*t; s*=smoothstep(k,-k,abs(q.z)-uRail.y)*smoothstep(-k,k,q.x-uRail.z)*smoothstep(k,-k,q.x-uRail.w); }
        t=(uHood.y-p.y)/d.y; if(t>.004){ vec3 q=p+d*t; float k=.005+.05*t; s*=1.-smoothstep(-k,k,q.x-uHood.x)*smoothstep(-k,k,uHood.x+.45-q.x)*smoothstep(-k,k,uHood.z-abs(q.z)); }      // ひさしの陰
        vec2 o=vec2((p.y-uCan.x)*uCan.y,p.z*uCan.z),e=vec2(d.y*uCan.y,d.z*uCan.z); float a=dot(e,e)+1e-5,b=dot(o,e),h=b*b-a*(dot(o,o)-1.); if(h>0.){ float u=(sqrt(h)-b)/a,x=p.x+d.x*u,k=.004+.03*u; for(int i=0;i<4;i++) s*=1.-.92*smoothstep(uHoop[i].y+k,uHoop[i].y-k,abs(x-uHoop[i].x)); } return s; }`)
      .replace('#include <color_fragment>', `{ vec4 g=texture2D(uNoise,vD.xy*3.1+vC.rg*7.),h=texture2D(uNoise,vD.yx*17.+.37); vec2 e=vD.zw-abs(vD.xy); float ed=min(e.x,e.y); pWorn=vS.z*smoothstep(.0045,-.0005,ed+(g.a-.52)*.011)*smoothstep(.25,.65,h.a+.25*g.b);
        pWorn=max(pWorn,vS.z*.8*smoothstep(.76,.84,g.a*.62+h.a*.42)); diffuseColor.rgb*=vC.rgb; diffuseColor.rgb*=mix(1.,.70+.62*g.a,.75*(1.-vS.y*.6)); diffuseColor.rgb+=.012*smoothstep(.55,.9,h.a)*(1.-vS.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.43,.43)*(.6+.6*h.a),pWorn); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vS.x*(.82+.36*texture2D(uNoise,vD.xy*5.3).a)-pWorn*.18,.08,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(vS.y,.85,pWorn);')
      .replace('#include <normal_fragment_maps>', few ? '' : `{ float n0=texture2D(uNoise,vD.xy*23.).b*.7+texture2D(uNoise,vD.xy*7.).b*.5-pWorn*1.2,hh=n0*.00055*smoothstep(.2,.7,vS.x)*(1.-vS.y*.8)*(1.-.72*smoothstep(.84,.88,vS.x))*smoothstep(.05,.55,dot(normal,normalize(vViewPosition))); vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float dt_=dot(px,r1); vec3 gr=sign(dt_)*(dFdx(hh)*r1+dFdy(hh)*r2); normal=normalize(abs(dt_)*normal-gr*smoothstep(1.3,.3,length(vViewPosition))); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vGl;')
      .replace('#include <aomap_fragment>', `{ float ao=clamp(vC.a,0.,1.); ao=mix(ao,sqrt(ao),.4); if(uSoft>.5){ float sh=shut(vBp); reflectedLight.directDiffuse*=sh; reflectedLight.directSpecular*=sh; } reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*ao+diffuseColor.rgb*(1.-metalnessFactor)*uBounce*(1.-.55*ao); reflectedLight.indirectSpecular*=mix(ao*ao,ao,.35); }`);
    o.edit?.(s);
  };
  m.customProgramCacheKey = () => 'pit' + (o.pin || '') + (o.key || ''); return m;
}
