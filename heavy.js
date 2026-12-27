'use strict';
/* ==================================================================
   任務に出てくる大きな機体。C-54, B-29, Tu-2, An-2, RB-47H, B-52D, Tu-16, RC-135S, Il-28 を式から組み立てる。帰順する MiG-19 だけは、戦闘機の MiG-19S の形を借りる(duty.js)
   機体座標は x=前, y=上, z=右(m)、実寸。胴は断面を並べてつなぎ、翼は翼型を並べてつなぐ
   貼り絵も読み込まずにここで描く。色・陰と粗さと金属・継ぎ目の高さの3枚で、使い方は planes.js の外板と同じ
   heavyKit(id) が makeAircraft にそのまま渡せる形を返す。型ごとに初めて要る時に1度だけ作る
   ================================================================== */
Object.assign(LOOK, {
  /* @full */
  c54: { tip: [-2.2, .75, 17.6], jets: [], smoke: 0, hum: 'merlin', props: [[4.95, -.86, 4.05, 2.0, 3], [4.75, -.34, 8.6, 2.0, 3]] },
  b29: { tip: [-2.4, 1.70, 21.2], jets: [], smoke: 0, hum: 'merlin', props: [[5.05, .20, 4.55, 2.52, 4], [4.60, .62, 9.75, 2.52, 4]] },
  /* @end */
  tu2: { tip: [-1.0, .62, 9.2], jets: [], smoke: 0, hum: 'klimov', props: [[3.62, -.12, 2.85, 1.85, 3]] },
  an2: { tip: [-.3, 1.72, 9.0], jets: [], smoke: 0, hum: 'klimov', props: [[2.98, -.02, 0, 1.78, 4]] },
  /* @full */
  b52: { tip: [-13.4, 2.30, 28.0], jets: [1, -1].flatMap(s => [[1.15, -.42, 10.4], [-4.75, -.02, 18.3]].flatMap(([x, y, z]) => [[x, y, s * (z - .62), .34], [x, y, s * (z + .62), .34]])), smoke: .75, hum: 'jet' },
  rb47: { tip: [-8.0, 1.82, 17.6], jets: [1, -1].flatMap(s => [[.35, -.20, s * 5.95, .29], [.35, -.20, s * 7.15, .29], [-5.9, .74, s * 14.25, .29]]), smoke: .45, hum: 'jet' },
  tu16: { tip: [-8.8, -.88, 16.4], jets: [1, -1].map(s => [-6.8, -.06, s * 1.92, .50]), smoke: .55, hum: 'jet' },
  /* @end */
  il28: { tip: [.2, .66, 10.6], jets: [1, -1].map(s => [-4.2, -.24, s * 3.25, .33]), smoke: .35, hum: 'jet' },
  /* @full */
  rc135: { tip: [-11.2, 1.30, 19.8], jets: [1, -1].flatMap(s => [[1.10, -2.05, s * 8.3, .52], [-3.45, -1.35, s * 14.1, .52]]), smoke: .10, hum: 'jet' }
  /* @end */
});

LOOK.mig19 = LOOK.mig19s;

/* 中の名前がほかのファイルとぶつからないように、まるごと包む */
const heavyKit = (() => {
/* ---------- 形 ---------- */
/* 点列 x→値 を、行き過ぎずになめらかにつなぐ(単調な三次式) */
function curve(X, Y) {
  const n = X.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i])); for (let i = 0; i < n; i++) { const a = d[i - 1], b = d[i]; m.push(a === undefined ? b : b === undefined ? a : a * b <= 0 ? 0 : 2 * a * b / (a + b)); }
  return x => { let i = 0; while (i < n - 2 && (x - X[i + 1]) * (X[1] - X[0]) > 0) i++; const h = X[i + 1] - X[i], t = clamp((x - X[i]) / h, 0, 1), a = t * t, b = a * t; return (2 * b - 3 * a + 1) * Y[i] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * Y[i + 1] + (b - a) * h * m[i + 1]; };
}
/* 面を積んでいく器。格子の点から法線を出し、外向きにそろえる */
function mould() {
  const P = [], N = [], T = [], I = [];
  const V = { P, N, T, I,
    /* G[i][j] の点から法線。wrap: j が一周する、dir: 外側の向き(なければ各行の中心から外へ) */
    normals(G, wrap, dir) {
      const n = G.length, m = G[0].length, C = G.map(r => { const k = wrap ? m - 1 : m; let c = [0, 0, 0]; for (let j = 0; j < k; j++) c = add(c, r[j]); return mul(c, 1 / k); }), R = G.map((r, i) => r.map((p, j) => {
        const a = sub(G[Math.min(n - 1, i + 1)][j], G[Math.max(0, i - 1)][j]), b = wrap ? sub(r[(j + 1) % (m - 1)], r[(j - 1 + m - 1) % (m - 1)]) : sub(r[Math.min(m - 1, j + 1)], r[Math.max(0, j - 1)]); let k = cross(a, b), l = len(k);
        if (l < 1e-7) { k = i < n / 2 ? sub(C[0], C[Math.min(n - 1, 2)]) : sub(C[n - 1], C[Math.max(0, n - 3)]); l = len(k) || 1; k = mul(k, 1 / l); k.pole = 1; return k; } return mul(k, 1 / l);
      }));
      let s = 0; R.forEach((r, i) => r.forEach((k, j) => { if (!k.pole) s += dir ? dot(k, dir) : dot(k, sub(G[i][j], C[i])); })); if (s < 0) for (const r of R) r.forEach((k, j) => { if (!k.pole) r[j] = mul(k, -1); }); return R;
    },
    /* 格子を三角形にする。uv(i, j) は貼り絵の升目(1024) */
    put(G, R, uv, j0 = 0, j1 = G[0].length - 1) {
      const n = G.length, w = j1 - j0 + 1, b = P.length / 3; for (let i = 0; i < n; i++) for (let j = j0; j <= j1; j++) { const p = G[i][j], k = R[i][j], t = uv(i, j); P.push(p[0], p[1], p[2]); N.push(k[0], k[1], k[2]); T.push(t[0] / 1024, t[1] / 1024); }
      const at = k => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]], tri = (a, c, d) => { const A = at(a), k = cross(sub(at(c), A), sub(at(d), A)); if (len(k) < 1e-8) return; const q = [N[a * 3] + N[c * 3] + N[d * 3], N[a * 3 + 1] + N[c * 3 + 1] + N[d * 3 + 1], N[a * 3 + 2] + N[c * 3 + 2] + N[d * 3 + 2]]; dot(k, q) > 0 ? I.push(a, c, d) : I.push(a, d, c); };
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < w - 1; j++) { const a = b + i * w + j, c = a + 1, d = a + w, e = d + 1; tri(a, c, e); tri(a, e, d); }
    },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(T), 2)); g.setIndex(P.length / 3 > 65535 ? I : new THREE.BufferAttribute(new Uint16Array(I), 1)); return g; }
  };
  return V;
}
/* 断面を並べた胴。S の1行は [x, 上端, 下端, 半幅, 丸み上, 丸み下, 広い所の高さ]。丸み 2 で楕円、大きいほど角ばる。ox/oz で横へずらす */
function hullOf(S, step, m, oz = 0, oy = 0) {
  const X = S.map(s => s[0]), f = k => curve(X, S.map(s => s[k] ?? [0, 0, 0, 0, 2, 2, (s[1] + s[2]) / 2][k])), F = [0, 1, 2, 3, 4, 5, 6].map(f), xs = [X[0]]; for (let i = 1; i < X.length; i++) { const k = Math.max(1, Math.round(Math.abs(X[i] - X[i - 1]) / step)); for (let j = 1; j <= k; j++) xs.push(X[i - 1] + (X[i] - X[i - 1]) * j / k); }
  const at = x => { const [, t, b, w, n1, n2, y] = F.map(q => q(x)); return { t, b, w, n1, n2, y }; }, G = xs.map(x => { const s = at(x), r = []; for (let j = 0; j <= m; j++) { const a = j / m * 2 * PI, c = Math.cos(a), d = Math.sin(a), n = 2 / (c > 0 ? s.n1 : s.n2); r.push([x, s.y + oy + Math.sign(c) * Math.abs(c) ** n * (c > 0 ? s.t - s.y : s.y - s.b), oz + Math.sign(d) * Math.abs(d) ** n * s.w]); } return r; });
  return { G, xs, at, m, x0: X[0], x1: X[X.length - 1] };
}
/* 翼型の厚み(NACA 4字系、後縁は閉じる)と反り */
const foil = (x, t, c) => { const y = 5 * t * (.2969 * Math.sqrt(x) - .1260 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4); return [4 * c * x * (1 - x) + y, 4 * c * x * (1 - x) - y]; };
/* 翼の断面を並べる。S の1行は [前縁x, y, z, 翼弦, 厚み比, 反り, 取り付け角]、端は tip の割合だけ丸める */
function wingOf(S, strips, o = {}) {
  const D = [0]; for (let i = 1; i < S.length; i++) D.push(D[i - 1] + Math.hypot(S[i][1] - S[i - 1][1], S[i][2] - S[i - 1][2])); const L = D[D.length - 1], tip = o.tip ?? .03, K = o.k || 11, raw = s => { const d = clamp(s, 0, 1) * L; let i = 0; while (i < S.length - 2 && d > D[i + 1]) i++; const t = clamp((d - D[i]) / (D[i + 1] - D[i]), 0, 1); return S[i].map((v, k) => lerp(v, S[i + 1][k] ?? v, t)); };
  const at = s => { const q = raw(s), e = (s - 1 + tip) / tip; if (tip && e > 0) { const f = Math.sqrt(Math.max(0, 1 - e * e)) * .86 + .14, c = q[3]; q[0] -= c * (1 - f) * (o.lean ?? .45); q[3] = c * f; q[4] *= Math.max(.12, Math.sqrt(Math.max(0, 1 - e * e))) / Math.max(.3, f); } return q; };
  const cut = new Set(); for (let i = 0; i <= strips; i++) cut.add(+(i / strips * (1 - tip)).toFixed(5)); if (tip) for (const e of [.35, .62, .82, .94, 1]) cut.add(+(1 - tip + tip * e).toFixed(5)); for (const d of D) if (d / L < 1 - tip) cut.add(+(d / L).toFixed(5)); const ss = [...cut].sort((a, b) => a - b), xs = []; for (let k = 0; k <= K; k++) xs.push((1 - Math.cos(PI * k / K)) / 2);
  const row = (s, up) => { const q = at(s), e = .01, a = raw(Math.max(0, s - e)), b = raw(Math.min(1, s + e)), dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dy, dz) || 1, n = [dz / l, -dy / l], i = (q[6] || 0) * DEG; return xs.map(x => { const h = foil(x, q[4], q[5] || 0)[up ? 0 : 1] * q[3] - x * q[3] * Math.sin(i); return [q[0] - x * q[3], q[1] + n[0] * h, q[2] + n[1] * h]; }); };
  return { top: ss.map(s => row(s, true)), bot: ss.map(s => row(s, false)), ss, xs, at, raw, L };
}
/* 輪郭を軸のまわりに回す。L = [x, 半径, 貼り絵の升目u, v または null] */
const spun = (L, m, y, z, sy = 1, sz = 1) => L.map(([x, r]) => { const R = []; for (let j = 0; j <= m; j++) { const a = j / m * 2 * PI; R.push([x, y + Math.cos(a) * r * sy, z + Math.sin(a) * r * sz]); } return R; });

/* ---------- 貼り絵 ----------
   0-150 右側面, 150-300 左側面(どちらも見たままの向き。上端が背、下端が腹), 300-460 翼の上面, 460-620 翼の下面(下から見たまま)
   620-780 垂直尾翼の左 0-256・右 256-512、水平尾翼の上 512-768・下 768-1024, 780-900 ナセル 0-512・もう1種 512-1024, 900- 単色の見本と気筒の円板
   見本の0番は、日が直に当たっても光らない穴の黒(金属100%で黒) */
const CHIP = [['#070707', .9, 1], ['#3c3b39', .55, .8], ['#17191b', .75, 0], ['#b9bcbd', .32, .85], ['#e6e8e6', .45, 0], ['#8a8f92', .5, 0], ['#a3211a', .5, 0], ['#141d26', .06, .1], ['#6a6257', .6, .7], ['#d9b32c', .55, 0], ['#4d5a3c', .75, 0], ['#8d7a57', .78, 0]];
const chip = k => () => [34 + k * 64, 934];
function easel(few) {
  const n = few ? 512 : 1024, mk = (s, c) => { const e = document.createElement('canvas'); e.width = e.height = s; const g = e.getContext('2d'); g.setTransform(s / 1024, 0, 0, s / 1024, 0, 0); g.fillStyle = c; g.fillRect(0, 0, 1024, 1024); g.lineJoin = g.lineCap = 'round'; return g; }, C = mk(n, '#888'), M = mk(n / 2, 'rgb(255,130,0)'), H = mk(n, 'rgb(198,198,198)'), mat = (r, m, ao = 1) => `rgb(${ao * 255 | 0},${r * 255 | 0},${m * 255 | 0})`, trace = (g, L, open) => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (!open) g.closePath(); };
  const E = { C, M, H, mat, trace, all: [C, M, H],
    fill(L, c, r, m, a = 1, deep) { if (c) { C.globalAlpha = a; C.fillStyle = c; trace(C, L); C.fill(); C.globalAlpha = 1; } if (r !== undefined) { M.globalAlpha = a; M.fillStyle = mat(r, m || 0); trace(M, L); M.fill(); M.globalAlpha = 1; } if (deep) { H.fillStyle = `rgb(${deep},${deep},${deep})`; trace(H, L); H.fill(); } },
    seam(L, w = .8, a = .30, deep = 96, open = true) { C.strokeStyle = `rgba(14,16,18,${a})`; C.lineWidth = w; trace(C, L, open); C.stroke(); H.strokeStyle = `rgb(${deep},${deep},${deep})`; H.lineWidth = w * 1.1; trace(H, L, open); H.stroke(); },
    clip(x, y, w, h, f) { for (const g of E.all) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); } f(); for (const g of E.all) g.restore(); }
  };
  CHIP.forEach(([c, r, m], k) => E.fill([[k * 64, 900], [k * 64 + 64, 900], [k * 64 + 64, 1024], [k * 64, 1024]], c, r, m)); engineFace(E); return E;
}
const seedOf = n => { let s = n; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
/* 側面の絵の置き場所。a は背から腹までの割合。s=1 右、-1 左 */
const sideMap = f => { const k = 1012 / (f.x0 - f.x1); return { k, at: (s, x, a) => [s > 0 ? 6 + (x - f.x1) * k : 1018 - (x - f.x1) * k, (s > 0 ? 0 : 150) + 2 + a * 146] }; };
const wingMap = (w, half) => (up, z, x) => { const s = Math.min(1, Math.abs(z) / half), q = w.raw(s), c = clamp((q[0] - x) / q[3], -.02, 1.02), r = up ? z > 0 : z < 0; return [r ? 512 + s * 508 : 512 - s * 508, (up ? 302 : 462) + c * 156]; };
/* 長い辺を細かく割ってから写す。翼は先へ行くほど絵が縮むので、まっすぐな辺も曲がる */
const bent = (L, map, open) => { const R = []; L.forEach((p, i) => { const q = L[(i + 1) % L.length]; if (open && i === L.length - 1) return R.push(map(...p)); for (let k = 0; k < 6; k++) R.push(map(lerp(p[0], q[0], k / 6), lerp(p[1], q[1], k / 6))); }); return R; };
const star5 = (R, r = R * .382, t = 0) => Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5 + t, q = i % 2 ? r : R; return [Math.sin(a) * q, Math.cos(a) * q]; });
const ring = (R, n = 28) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * 2 * PI) * R, Math.cos(i / n * 2 * PI) * R]);
/* 国籍の印。map(右, 上) は印の中心からの m を升目へ写す */
function starBar(E, map, R, dim) { const p = (L, c) => E.fill(bent(L, map), c, .5, 0), B = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], e = R * .125, navy = dim ? '#1b1e22' : '#1d2b4f', w = dim ? '#5c5f60' : '#eceeea'; p(B(-2 * R - e, 2 * R + e, -.19 * R - e, .31 * R + e), navy); p(ring(R + e), navy); p(B(-2 * R, -R * .92, -.19 * R, .31 * R), w); p(B(R * .92, 2 * R, -.19 * R, .31 * R), w); p(ring(R), navy); if (!dim) { p(B(-2 * R, -R * .97, -.025 * R, .145 * R), '#a8252a'); p(B(R * .97, 2 * R, -.025 * R, .145 * R), '#a8252a'); } p(star5(R), w); }
function redStar(E, map, R, edge) { E.fill(bent(star5(R * 1.26, R * .53), map), edge, .55, 0); E.fill(bent(star5(R), map), '#b01c18', .55, 0); }
const gem = (a, b) => [[a, 0], [0, b], [-a, 0], [0, -b]].flatMap(([x, y], i, L) => { const [u, v] = L[(i + 1) % 4]; return [0, .25, .5, .75].map(t => [lerp(x, u, t), lerp(y, v, t)]); });
function roundel(E, map, R) { if (LITE) { E.fill(bent(gem(R * 1.12, R * .92), map), '#e8e9e4', .5, 0); return E.fill(bent(gem(R * .8, R * .64), map), '#b01c18', .5, 0); }      // ポータル版は、どの国の物でもない菱形(tools/plain_marks.py と同じ)
  for (const [r, c] of [[1, '#24407f'], [.86, '#b01c18'], [.68, '#e8e9e4']]) E.fill(bent(ring(R * r), map), c, .5, 0); E.fill(bent(star5(R * .66), map), '#b01c18', .5, 0); }
/* 文字。中心 [px, py]、縦横の升目/m */
function letters(E, s, px, py, kx, ky, size, c, o = {}) { const g = E.C; g.save(); g.translate(px, py); g.scale(kx * size / 100, ky * size / 100); g.font = `700 100px ${o.f || '"Arial Narrow", Arial, sans-serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (o.edge) { g.lineWidth = 16; g.strokeStyle = o.edge; g.strokeText(s, 0, 0); } g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); }
/* 外板の色むらと継ぎ目。cells: 継ぎ目の [横の位置], [縦の位置]。metal は板ごとに明るさと粗さを変える */
function plating(E, X, Y, rnd, o) {
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) { const x = X[i], y = Y[j], w = X[i + 1] - x, h = Y[j + 1] - y, k = rnd(); E.C.fillStyle = k < .5 ? `rgba(20,24,28,${(k * o.tint).toFixed(3)})` : `rgba(255,255,255,${((k - .5) * o.tint).toFixed(3)})`; E.C.fillRect(x, y, w, h); if (o.metal) { E.M.globalAlpha = .55; E.M.fillStyle = E.mat(o.r + (rnd() - .5) * .16, o.metal + (rnd() - .5) * .12); E.M.fillRect(x, y, w, h); E.M.globalAlpha = 1; } }
  for (const x of X.slice(1, -1)) E.seam([[x, Y[0]], [x, Y[Y.length - 1]]], .7, o.line ?? .26, 120); for (const y of Y.slice(1, -1)) E.seam([[X[0], y], [X[X.length - 1], y]], .7, o.line ?? .22, 120);
}
/* 流れに沿った汚れ */
function streaks(E, x, y, w, h, rnd, n, a, tall) { for (let i = 0; i < n; i++) { const px = x + rnd() * w, py = y + rnd() * h, l = (tall ? h : w) * (.04 + rnd() * .16), t = .6 + rnd() * 1.8, G = tall ? E.C.createLinearGradient(0, py, 0, py + l) : E.C.createLinearGradient(px, 0, px + l, 0), k = a * (.3 + rnd() * .7), c = rnd() < .72 ? '24,22,20' : '255,255,255'; G.addColorStop(0, `rgba(${c},${k})`); G.addColorStop(1, `rgba(${c},0)`); E.C.fillStyle = G; tall ? E.C.fillRect(px, py, t, l) : E.C.fillRect(px, py, l, t); } }
/* 排気の煤。翼の上下に、ナセルの後ろへ伸びる */
function soots(E, map, z, x0, x1, w, a) { for (const up of [true, false]) for (const s of [1, -1]) for (let k = 0; k < 5; k++) { const d = (k - 2) / 2 * w * .7, L = [[s * (z + d - w * .22), x0], [s * (z + d + w * .22), x0], [s * (z + d + w * .34), x1], [s * (z + d - w * .34), x1]]; E.fill(bent(L, (q, x) => map(up, q, x)), '#1d1a17', .8, .1, a * (1 - Math.abs(k - 2) * .22)); } }

/* ---------- 部品 ---------- */
/* 胴を左右の絵に分けて貼る */
function skinHull(V, f) { const R = V.normals(f.G, true), M = sideMap(f), h = f.m / 2; V.put(f.G, R, (i, j) => M.at(1, f.xs[i], j / h), 0, h); V.put(f.G, R, (i, j) => M.at(-1, f.xs[i], (f.m - j) / h), h, f.m); return M; }
/* 左右の翼 */
function skinWing(V, w, half) {
  for (const s of [1, -1]) for (const up of [true, false]) { const G = (up ? w.top : w.bot).map(r => r.map(p => [p[0], p[1], p[2] * s])), R = V.normals(G, false, [0, up ? 1 : -1, 0]), r = up ? s > 0 : s < 0; soften(R, w, s, up); V.put(G, R, (i, j) => [r ? 512 + w.ss[i] * 508 : 512 - w.ss[i] * 508, (up ? 302 : 462) + w.xs[j] * 156]); }
}
/* 前縁の法線は上下の面で同じ前向きにして、縁を丸く見せる */
function soften(R, w, s) { for (const r of R) { const k = r[0]; r[0] = norm([Math.max(.8, Math.abs(k[0]) * 3), k[1] * .25, k[2]]); } }
/* 立っている翼(垂直尾翼)。z=0 なら1枚、そうでなければ左右に1枚ずつ */
function skinFin(V, w, z = 0) { for (const q of z ? [z, -z] : [0]) for (const right of [true, false]) { const G = (right ? w.bot : w.top).map(r => r.map(p => [p[0], p[1], p[2] + q])), d = G[0][5][2] - q > 0 ? 1 : -1, R = V.normals(G, false, [0, 0, d]); soften(R); V.put(G, R, (i, j) => [d > 0 ? 510 - w.xs[j] * 252 : 2 + w.xs[j] * 252, 778 - w.ss[i] * 156]); } }
function skinStab(V, w) { for (const s of [1, -1]) for (const up of [true, false]) { const G = (up ? w.top : w.bot).map(r => r.map(p => [p[0], p[1], p[2] * s])), R = V.normals(G, false, [0, up ? 1 : -1, 0]); soften(R); V.put(G, R, (i, j) => [(up ? 514 : 770) + w.ss[i] * 252, 622 + w.xs[j] * 156]); } }
/* ナセル。k=0 左の絵、1 右の絵 */
const skinPod = (V, f, k = 0) => V.put(f.G, V.normals(f.G, true), (i, j) => [(k ? 514 : 2) + 508 * (f.x0 - f.xs[i]) / (f.x0 - f.x1), 782 + 116 * j / f.m]);
const lathe = (V, L, m, y, z, c, sy, sz) => { const G = spun(L, m, y, z, sy, sz); V.put(G, V.normals(G, true), chip(c)); };
/* 内側を向く筒。吸気口や排気口の奥 */
const bore = (V, L, m, y, z, c, sy, sz) => { const G = spun(L, m, y, z, sy, sz), R = V.normals(G, true).map(r => r.map(k => mul(k, -1))); V.put(G, R, chip(c)); };
const lid = (V, x, r, m, y, z, c, front, sy, sz) => { const G = spun([[x, 0], [x, r]], m, y, z, sy, sz); V.put(G, G.map(q => q.map(() => [front ? 1 : -1, 0, 0])), chip(c)); };
function block(V, x0, x1, y0, y1, z0, z1, c) { const f = (A, n) => V.put(A, A.map(r => r.map(() => n)), chip(c)), p = (x, y, z) => [x, y, z]; f([[p(x0, y0, z1), p(x1, y0, z1)], [p(x0, y1, z1), p(x1, y1, z1)]], [0, 0, 1]); f([[p(x0, y0, z0), p(x1, y0, z0)], [p(x0, y1, z0), p(x1, y1, z0)]], [0, 0, -1]); f([[p(x0, y1, z0), p(x1, y1, z0)], [p(x0, y1, z1), p(x1, y1, z1)]], [0, 1, 0]); f([[p(x0, y0, z0), p(x1, y0, z0)], [p(x0, y0, z1), p(x1, y0, z1)]], [0, -1, 0]); f([[p(x1, y0, z0), p(x1, y1, z0)], [p(x1, y0, z1), p(x1, y1, z1)]], [1, 0, 0]); f([[p(x0, y0, z0), p(x0, y1, z0)], [p(x0, y0, z1), p(x0, y1, z1)]], [-1, 0, 0]); }
/* 板状の支柱。前縁と後縁の線を上下に渡す */
function strut(V, top, bot, t, z, c) { const w = wingOf([[bot[0], bot[2], 0, bot[0] - bot[1], t / (bot[0] - bot[1])], [top[0], top[2], 0, top[0] - top[1], t / (top[0] - top[1])]], 1, { tip: 0, k: 5 }); for (const right of [true, false]) { const G = (right ? w.bot : w.top).map(r => r.map(p => [p[0], p[1], p[2] + z])), d = G[0][2][2] - z > 0 ? 1 : -1, R = V.normals(G, false, [0, 0, d]); soften(R); V.put(G, R, typeof c === 'function' ? c : chip(c)); } }
/* a から b へ渡す丸棒(脚柱や張り線)と、横向きの軸で回る車輪 */
function rod(V, a, b, r, c, m = 6) { const d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[1]) > .8 ? [1, 0, 0] : UP)), w = cross(d, u), ring_ = p => Array.from({ length: m + 1 }, (_, j) => { const t = j / m * 2 * PI; return add(p, add(mul(u, Math.cos(t) * r), mul(w, Math.sin(t) * r))); }), G = [ring_(a), ring_(b)]; V.put(G, G.map((R, i) => R.map(p => norm(sub(p, i ? b : a)))), chip(c)); }
function wheel(V, x, y, z, R, w, c = 0, m = 16) { const L = [[-.5, .30], [-.5, .80], [-.36, .96], [0, 1], [.36, .96], [.5, .80], [.5, .30]], G = L.map(([k, r]) => Array.from({ length: m + 1 }, (_, j) => { const t = j / m * 2 * PI; return [x + Math.cos(t) * R * r, y + Math.sin(t) * R * r, z + k * w]; })); V.put(G, G.map((q, i) => q.map(p => { const [k, r] = L[i], e = r > .9 ? 1 : .25; return norm([(p[0] - x) * e / R, (p[1] - y) * e / R, k * 1.6]); })), chip(c)); for (const s of [1, -1]) { const H = [[0], [.32]].map(([r]) => Array.from({ length: m + 1 }, (_, j) => { const t = j / m * 2 * PI; return [x + Math.cos(t) * R * r, y + Math.sin(t) * R * r, z + s * w * .46]; })); V.put(H, H.map(q => q.map(() => [0, 0, s])), chip(5)); } }
const dome = (V, x, y, z, r, h, c, up = 1, sx = 1) => { const G = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2, R = []; for (let j = 0; j <= 14; j++) { const b = j / 14 * 2 * PI; R.push([x + Math.cos(b) * Math.sin(a) * r * sx, y + up * Math.cos(a) * h, z + Math.sin(b) * Math.sin(a) * r]); } G.push(R); } const N = G.map((q, i) => q.map(p => norm([(p[0] - x) / (r * sx) ** 2, (p[1] - y) / h ** 2, (p[2] - z) / r ** 2]))); V.put(G, N, chip(c)); };
/* 空冷エンジンの前面:カウルの内側と、気筒の並びを描いた円板、減速機の覆い。R と sz はカウルの口の縦の半径と横の比 */
function radial(V, x, y, z, R, deep, sz = 1, spin) {
  bore(V, [[x, R * .985], [x - .10, R * .93], [x - deep, R * .92]], 20, y, z, 2, 1, sz); { const G = spun([[x - deep, 0], [x - deep, R * .5], [x - deep, R * .93]], 20, y, z, 1, sz); V.put(G, G.map(r => r.map(() => [1, 0, 0])), (i, j) => { const a = j / 20 * 2 * PI, r = [0, 31, 58][i]; return [832 + Math.sin(a) * r, 962 - Math.cos(a) * r]; }); }
  lathe(V, spin || [[x + .18, 0], [x + .14, R * .12], [x, R * .17], [x - deep * .5, R * .27], [x - deep * .98, R * .34]], 14, y, z, spin ? 5 : 1);
}
function engineFace(E) {                      // 2列の気筒。手前の列が明るい
  const g = E.C, X = 832, Y = 962; E.fill([[768, 900], [896, 900], [896, 1024], [768, 1024]], '#0e0f10', .8, .1); for (const [n, t, r0, r1, w, c] of [[9, .35, 24, 60, 13, '#33352f'], [9, 0, 20, 57, 14, '#5d5f5c']]) for (let k = 0; k < n; k++) { const a = (k + t) / n * 2 * PI; for (const q of [g]) { q.save(); q.translate(X, Y); q.rotate(a); q.fillStyle = c; q.fillRect(-w / 2, -r1, w, r1 - r0); q.fillStyle = 'rgba(0,0,0,.42)'; for (let y = -r1 + 3; y < -r0; y += 4) q.fillRect(-w / 2, y, w, 1.6); q.fillStyle = '#8b8c88'; q.fillRect(-w * .18, -r1 + 6, w * .36, r1 - r0 - 14); q.restore(); } } g.fillStyle = '#74797c'; g.beginPath(); g.arc(X, Y, 23, 0, 7); g.fill(); g.fillStyle = '#4c5053'; g.beginPath(); g.arc(X, Y, 15, 0, 7); g.fill();
}

/* ---------- 機体 ---------- */
const BIRDS = {
  /* @full */
  c54(V, E, rnd) {
    const f = hullOf([[10.65, -.42, -.46, .02], [10.5, -.12, -.78, .38], [10.0, .20, -1.10, .74], [9.2, .52, -1.34, 1.08], [8.75, .72, -1.42, 1.22], [8.05, 1.36, -1.48, 1.38], [7.0, 1.50, -1.50, 1.50], [0, 1.50, -1.50, 1.50], [-5.5, 1.50, -1.48, 1.50], [-9, 1.46, -1.16, 1.34], [-13, 1.32, -.44, .92], [-16.6, 1.06, .20, .38], [-17.9, .82, .46, .06]], .8, 28), M = skinHull(V, f);
    const half = 17.9, w = wingOf([[1.95, -1.18, 0, 5.75, .17, .02, 2], [1.70, -1.10, 4.0, 5.05, .16, .02, 2], [-1.25, .58, 17.9, 1.95, .12, .02, 0]], 15, { tip: .035 }), W = wingMap(w, half); skinWing(V, w, half);
    const fin = wingOf([[-10.2, 1.12, 0, 7.4, .05], [-12.4, 1.75, 0, 5.6, .09], [-13.35, 2.5, 0, 4.85, .11], [-15.3, 5.45, 0, 2.5, .10]], 9, { tip: .16, lean: .6 }), st = wingOf([[-14.0, .78, 0, 3.6, .11], [-15.35, 1.22, 6.0, 1.75, .10]], 7, { tip: .09, lean: .5 }); skinFin(V, fin); skinStab(V, st);
    for (const s of [1, -1]) for (const [z, y, x, back] of [[4.05, -.86, 4.75, -3.3], [8.6, -.34, 4.55, -1.0]]) {
      const n = hullOf([[x, .60, -.60, .60], [x - .12, .69, -.69, .69], [x - .9, .73, -.73, .73], [x - 1.45, .73, -.76, .72], [x - 1.5, .67, -.71, .66], [x - 2.7, .62, -.78, .60], [x - 4.4, .40, -.76, .52], [(x - 4.4 + back) / 2, .10, -.62, .38], [back, -.22, -.34, .04]], .7, 18, s * z, y); skinPod(V, n); radial(V, x, y, s * z, .60, .50);
      lathe(V, [[x - 1.7, .10], [x - 2.25, .12]], 8, y - .42, s * (z + .58), 8);
    }
    // 絵
    const base = '#b7babb'; E.C.fillStyle = base; E.C.fillRect(0, 0, 1024, 900); E.M.fillStyle = E.mat(.36, .78); E.M.fillRect(0, 0, 1024, 900); hullPlates(E, M, f, rnd, { tint: .12, r: .36, metal: .78 }, 1.55, [.16, .33, .50, .68, .84]); surfaces(E, W, w, half, rnd, { tint: .12, r: .36, metal: .78 }, [[.72, 1.6, 9.8], [.74, 10.2, 17.0]]); tails(E, rnd, { tint: .12, r: .36, metal: .78 });
    for (const s of [1, -1]) { for (let i = 0; i < 9; i++) pane(E, M, s, 5.7 - i * 1.22, .44, .44, .11); windscreen(E, M, s, [[8.74, 0], [8.10, 0], [8.0, .15], [8.56, .19]]); windscreen(E, M, s, [[8.46, .21], [7.94, .175], [7.5, .20], [7.5, .30], [8.26, .325]], [[7.95, .175, 7.9, .31]]); door(E, M, s, s < 0 ? -7.0 : 3.6, s < 0 ? 2.3 : .9, .30, .66); const [px, py] = M.at(s, 1.0, .295); letters(E, 'U.S. AIR FORCE', px, py, M.k, 31, .62, '#20262c'); starBar(E, sideMark(M, s, -10.6, .44, 1.28), .66); E.fill(bandOf(M, s, 10.2, 8.76, 0, .07), '#3a3e3b', .85, 0); }
    wingMarks(E, W, 12.4, -1.7, .92, s => 'USAF'); soots(E, W, 4.05, .9, -3.6, .62, .20); soots(E, W, 8.6, .4, -2.6, .55, .18); cowl(E, 0, '#b4b7b8', .36, .78, rnd, { ring: '#3d4247', soot: .5 }); streaks(E, 0, 0, 1024, 300, rnd, 170, .15); streaks(E, 0, 300, 1024, 320, rnd, 150, .15, true);
    for (const right of [0, 1]) letters(E, '2546', right ? 336 : 176, 718, 26, 27, .82, '#1c1f22');
  },
  b29(V, E, rnd) {
    const f = hullOf([[10.6, .02, -.02, .02], [10.52, .36, -.40, .38], [10.25, .72, -.76, .74], [9.75, 1.02, -1.06, 1.04], [9.0, 1.25, -1.28, 1.27], [8.0, 1.41, -1.42, 1.41], [6.6, 1.45, -1.45, 1.45], [0, 1.45, -1.45, 1.45], [-6.2, 1.45, -1.42, 1.45], [-10, 1.33, -1.10, 1.26], [-14, 1.08, -.56, .90], [-17.6, .88, -.14, .56], [-19.1, .80, .06, .47], [-19.55, .60, .20, .30], [-19.6, .44, .34, .05]], .85, 28), M = skinHull(V, f);
    const half = 21.5, w = wingOf([[1.75, -.10, 0, 5.55, .20, .02, 3], [1.35, .12, 3.0, 5.0, .20, .02, 3], [-1.25, 1.60, 21.5, 2.25, .10, .02, 0]], 16, { tip: .035 }), W = wingMap(w, half); skinWing(V, w, half);
    const fin = wingOf([[-8.2, 1.18, 0, 9.4, .025], [-11.8, 1.75, 0, 6.0, .06], [-13.5, 2.6, 0, 4.45, .10], [-14.35, 4.4, 0, 3.6, .11], [-15.1, 6.15, 0, 2.7, .10]], 11, { tip: .16, lean: .62 }), st = wingOf([[-13.7, .82, 0, 4.1, .12], [-14.75, .88, 6.55, 2.05, .10]], 8, { tip: .11, lean: .5 }); skinFin(V, fin); skinStab(V, st);
    for (const s of [1, -1]) for (const [z, y, x, back] of [[4.55, .10, 4.85, -4.9], [9.75, .52, 4.40, -3.0]]) {
      const n = hullOf([[x, .74, -.88, .66], [x - .14, .84, -1.0, .76], [x - 1.0, .88, -1.08, .82], [x - 1.7, .86, -1.10, .82], [x - 1.76, .78, -1.03, .75], [x - 3.2, .66, -1.02, .74], [x - 5.6, .44, -.92, .66], [(x - 5.6 + back) / 2, .18, -.70, .46], [back, -.08, -.24, .05]], .8, 18, s * z, y); skinPod(V, n); radial(V, x, y - .07, s * z, .81, .55, .815);
    }
    for (const [x, y, up] of [[6.1, 1.38, 1], [-7.9, 1.34, 1], [5.2, -1.38, -1], [-11.0, -.98, -1]]) { dome(V, x, y, 0, .62, .42, 1, up); for (const q of [.13, -.13]) block(V, x + (x > 0 ? .3 : -1.35), x + (x > 0 ? 1.35 : -.3), y + up * .24 - .03, y + up * .24 + .03, q - .03, q + .03, 2); } dome(V, -5.9, 1.38, 0, .42, .40, 7, 1); for (const s of [1, -1]) { const G = spun([[0, 0], [0, .3], [0, .42]], 12, 0, 0); const D = []; for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; D.push(Array.from({ length: 13 }, (_, j) => { const b = j / 12 * 2 * PI; return [-6.4 + Math.cos(b) * Math.sin(a) * .42, .22 + Math.sin(b) * Math.sin(a) * .42, s * (1.36 + Math.cos(a) * .32)]; })); } V.put(D, D.map(r => r.map(p => norm([p[0] + 6.4, p[1] - .22, (p[2] - s * 1.36) * 1.6]))), chip(7)); }
    for (const q of [.1, -.1]) block(V, -20.35, -19.4, .27, .33, q - .03, q + .03, 2);
    const o = { tint: .13, r: .34, metal: .80 }; E.C.fillStyle = '#b9bcbe'; E.C.fillRect(0, 0, 1024, 900); E.M.fillStyle = E.mat(.34, .80); E.M.fillRect(0, 0, 1024, 900); hullPlates(E, M, f, rnd, o, 1.5, [.15, .32, .50, .67, .85]); surfaces(E, W, w, half, rnd, o, [[.70, 1.6, 12.6], [.76, 13.2, 20.4]]); tails(E, rnd, o);
    for (const s of [1, -1]) {
      // 機首のガラス。骨組みは明るい金属
      E.fill(bandOf(M, s, 10.62, 8.75, 0, .74), '#1a2730', .07, .05); E.fill(bandOf(M, s, 8.8, 7.75, .05, .44), '#1a2730', .07, .05); for (const x of [10.3, 9.8, 9.25, 8.75, 8.25, 7.75]) frame(E, bandLine(M, s, x, 0, x > 8.7 ? .74 : .46)); for (const a of [.02, .16, .30, .45, .60, .74]) frame(E, longLine(M, s, 10.6, a < .5 ? 7.75 : 8.75, a));
      for (const x of [4.3, 2.2]) pane(E, M, s, x, .42, .34, .09, true); pane(E, M, s, -14.6, .42, .34, .08, true); E.fill(bandOf(M, s, -18.7, -19.62, 0, .52), '#1a2730', .07, .05); frame(E, bandLine(M, s, -19.1, 0, .52)); door(E, M, s, -9.8, .8, .36, .66); starBar(E, sideMark(M, s, -11.4, .44, 1.2), .62);
    }
    bays(E, M, [[3.9, .2], [-1.4, -4.9]]); wingMarks(E, W, 15.2, -1.45, .98, () => 'USAF'); soots(E, W, 4.55, .8, -4.2, .72, .24); soots(E, W, 9.75, .3, -3.6, .70, .24); cowl(E, 0, '#b2b5b6', .36, .78, rnd, { ring: '#4a4d4f', soot: .6 }); streaks(E, 0, 0, 1024, 300, rnd, 200, .16); streaks(E, 0, 300, 1024, 320, rnd, 170, .16, true); for (const right of [0, 1]) letters(E, '294045', right ? 342 : 170, 706, 24, 25, .84, '#17191b');
  },      /* @end */
  tu2(V, E, rnd) {
    const f = hullOf([[5.35, -.02, -.10, .02], [5.25, .18, -.32, .22], [4.9, .36, -.50, .40], [4.2, .50, -.66, .55], [3.45, .60, -.74, .62], [2.75, 1.16, -.78, .62, 2.3], [1.9, 1.24, -.80, .64, 2.3], [.9, 1.18, -.82, .66, 2.3], [-.2, .96, -.82, .66], [-1.1, 1.02, -.80, .63, 2.2], [-2.1, .92, -.74, .57], [-3.4, .72, -.60, .47], [-5.4, .56, -.36, .32], [-7.4, .42, -.06, .17], [-8.45, .28, .12, .03]], .5, 26), M = skinHull(V, f);
    const half = 9.43, w = wingOf([[1.55, -.12, 0, 4.0, .16, .02, 2], [1.35, -.10, 2.9, 3.55, .16, .02, 2], [-.25, .60, 9.43, 1.35, .11, .02, 0]], 13, { tip: .05 }), W = wingMap(w, half); skinWing(V, w, half);
    const fin = wingOf([[-6.75, -.42, 0, 1.55, .09], [-6.55, .45, 0, 1.95, .09], [-6.75, 1.85, 0, 1.45, .09]], 8, { tip: .14, lean: .5 }), st = wingOf([[-6.55, .30, 0, 1.65, .11], [-6.65, .64, 2.75, 1.45, .10]], 5, { tip: 0 }); skinFin(V, fin, 2.75); skinStab(V, st); { const w2 = fin; for (const q of [2.75, -2.75]) { const L = w2.at(0); } }
    for (const s of [1, -1]) { const x = 3.25, y = -.12, n = hullOf([[x, .55, -.55, .55], [x - .10, .63, -.63, .63], [x - .8, .67, -.67, .67], [x - 1.2, .66, -.67, .66], [x - 1.25, .60, -.62, .60], [x - 2.4, .52, -.70, .56], [x - 4.2, .30, -.66, .46], [x - 5.8, .04, -.42, .26], [-3.65, -.14, -.20, .02]], .5, 18, s * 2.85, y); skinPod(V, n); radial(V, x, y, s * 2.85, .55, .42, 1, [[x + .62, 0], [x + .56, .12], [x + .38, .23], [x + .10, .30], [x - .06, .30]]); block(V, x - .75, x - .1, y + .60, y + .80, s * 2.85 - .20, s * 2.85 + .20, 10); }
    for (const [x, y, d] of [[-1.55, .98, -1]]) for (const q of [.07]) block(V, x - 1.05, x, y - .05, y, q - .03, q + .03, 2);
    // 濃い緑と、淡い青の下面。境目は波打つ
    E.C.fillStyle = '#4c5b3c'; E.C.fillRect(0, 0, 1024, 900); E.M.fillStyle = E.mat(.74, .02); E.M.fillRect(0, 0, 1024, 900); const blue = '#8fa9b5'; E.C.fillStyle = blue; E.C.fillRect(0, 460, 1024, 160); E.C.fillRect(768, 620, 256, 160); for (const s of [1, -1]) { const L = []; for (let i = 0; i <= 40; i++) { const x = lerp(f.x0, f.x1, i / 40); L.push(M.at(s, x, .60 + .035 * Math.sin(i * .9) + .02 * Math.sin(i * 2.3))); } L.push(M.at(s, f.x1, 1.02), M.at(s, f.x0, 1.02)); E.fill(L, blue, .74, .02); }
    const o = { tint: .10, line: .30 }; hullPlates(E, M, f, rnd, o, 1.05, [.2, .4, .6, .8]); surfaces(E, W, w, half, rnd, o, [[.74, 1.0, 4.9], [.76, 5.1, 8.9]]); tails(E, rnd, o); for (const s of [1, -1]) {
      E.fill(bandOf(M, s, 5.36, 4.35, .42, 1.0), '#1b2830', .07, .05); for (const x of [5.05, 4.7, 4.35]) frame(E, bandLine(M, s, x, .42, 1.0), '#56654a'); for (const a of [.42, .62, .82]) frame(E, longLine(M, s, 5.3, 4.35, a), '#56654a');
      E.fill(bandOf(M, s, 3.38, .95, 0, .275), '#1b2830', .07, .05); for (const x of [3.38, 2.78, 2.1, 1.5, .95]) frame(E, bandLine(M, s, x, 0, .28), '#56654a'); frame(E, longLine(M, s, 3.38, .95, .275), '#56654a'); frame(E, longLine(M, s, 3.38, .95, .13), '#56654a'); E.fill(bandOf(M, s, -.55, -2.1, 0, .25), '#1b2830', .07, .05); for (const x of [-.55, -1.1, -1.6, -2.1]) frame(E, bandLine(M, s, x, 0, .25), '#56654a'); frame(E, longLine(M, s, -.55, -2.1, .25), '#56654a');
      redStar(E, sideMark(M, s, -3.9, .47, .5), .46, '#e3bb36');
    }
    bays(E, M, [[1.6, -1.9]]); for (const s of [1, -1]) { const c = (up, q, x) => (a, b) => W(up, q + (up ? a : -a), x + b); redStar(E, c(false, s * 6.6, -.95), .58, '#e3bb36'); } for (const right of [0, 1]) redStar(E, (a, b) => [(right ? 384 : 128) + a * 62, 708 - b * 66], .46, '#e3bb36');
    soots(E, W, 2.85, .4, -2.6, .62, .34); cowl(E, 0, '#4a593b', .72, .02, rnd, { ring: '#2c3029', soot: .8, belly: blue }); streaks(E, 0, 0, 1024, 300, rnd, 160, .20); streaks(E, 0, 300, 1024, 320, rnd, 160, .20, true);
  },
  an2(V, E, rnd) {                            // 四枚羽根の星形エンジン、複葉、出っ張った操縦席の窓、出しっぱなしの脚
    const green = '#4d5a40', blue = '#8ea6b2', f = hullOf([[2.55, .60, -.64, .62], [2.48, .67, -.71, .69], [2.1, .71, -.75, .73], [1.42, .72, -.77, .74], [1.36, .66, -.80, .70], [1.05, .74, -.90, .74, 2.1, 2.3], [.55, 1.06, -.98, .80, 2.4, 2.8], [0, 1.18, -1.02, .83, 2.8, 3.2], [-2.6, 1.18, -1.02, .83, 2.8, 3.2], [-4.0, 1.06, -.90, .75, 2.6, 3], [-5.6, .86, -.64, .56, 2.4, 2.6], [-7.4, .64, -.28, .30, 2.2, 2.2], [-8.9, .50, -.02, .10], [-9.3, .44, .08, .02]], .45, 26), M = skinHull(V, f);
    radial(V, 2.55, -.02, 0, .61, .45, 1, [[3.10, 0], [3.06, .09], [2.96, .15], [2.70, .19], [2.50, .22]]);
    const half = 9.09, up = wingOf([[1.02, 1.30, 0, 2.40, .14, .02, 1], [1.02, 1.36, 1.1, 2.40, .14, .02, 1], [1.02, 1.72, 9.09, 2.40, .14, .02, 0]], 14, { tip: .07 }), lo = wingOf([[.66, -.88, 0, 2.0, .14, .02, 1], [.66, -.84, .9, 2.0, .14, .02, 1], [.66, -.34, 7.12, 2.0, .14, .02, 0]], 11, { tip: .07 }), W = wingMap(up, half); skinWing(V, up, half); skinWing(V, lo, 7.12);
    skinFin(V, wingOf([[-6.0, .62, 0, 3.35, .05], [-6.95, 1.15, 0, 2.45, .10], [-7.25, 2.0, 0, 2.15, .11], [-7.55, 2.75, 0, 1.75, .10]], 9, { tip: .16, lean: .6 })); skinStab(V, wingOf([[-7.0, .30, 0, 2.0, .11], [-7.15, .44, 3.6, 1.65, .10]], 6, { tip: .14 }));
    // 操縦席。胴より幅が広く、横と下がのぞける
    const g_ = hullOf([[1.36, .80, .62, .14, 2, 2, .70], [1.22, .95, .44, .58, 2.2, 2.2, .66], [.92, 1.14, .30, .84, 2.4, 2.4, .66], [.50, 1.22, .24, .97, 2.5, 2.4, .66], [.05, 1.22, .26, .97, 2.5, 2.4, .66], [-.30, 1.16, .40, .86, 2.4, 2.4, .70], [-.42, 1.05, .55, .70, 2.2, 2.2, .75]], .16, 24), n = g_.xs.length - 1; V.put(g_.G, V.normals(g_.G, true), (i, j) => [514 + 508 * i / n, 782 + 116 * j / g_.m]);
    for (const s of [1, -1]) {
      strut(V, [.24, -.30, 1.50], [.04, -.44, -.42], .10, s * 5.35, 10); for (const [x0, x1] of [[.30, .06], [-.62, -.30]]) { rod(V, [x0, -.80, s * .84], [x1, 1.46, s * 5.25], .014, 2, 4); rod(V, [x0, 1.28, s * .90], [x1 - .05, -.42, s * 5.25], .014, 2, 4); }
      rod(V, [.95, -.86, s * .70], [.52, -2.30, s * 1.62], .055, 10); rod(V, [-.55, -.90, s * .72], [.50, -2.30, s * 1.62], .045, 10); rod(V, [.42, -.78, s * 1.28], [.52, -2.28, s * 1.60], .085, 5, 8); wheel(V, .52, -2.32, s * 1.78, .40, .26);
      rod(V, [-7.9, -.10, s * .16], [-7.85, .36, s * 2.1], .030, 10);
    }
    rod(V, [-8.0, .02, 0], [-8.38, -.52, 0], .045, 5); wheel(V, -8.42, -.62, 0, .235, .14, 0, 12); lathe(V, [[1.62, .10], [.72, .115]], 8, -.42, .82, 8); block(V, 2.0, 1.42, .60, .79, -.17, .17, 10); block(V, 1.85, .95, -1.02, -.74, -.24, .24, 10);
    // 絵:上は濃い緑、下は淡い青。布張りの翼
    E.C.fillStyle = green; E.C.fillRect(0, 0, 1024, 900); E.M.fillStyle = E.mat(.80, .02); E.M.fillRect(0, 0, 1024, 900); E.C.fillStyle = blue; E.C.fillRect(0, 460, 1024, 160); E.C.fillRect(768, 620, 256, 160);
    for (const s of [1, -1]) { const L = []; for (let i = 0; i <= 40; i++) { const x = lerp(f.x0, f.x1, i / 40); L.push(M.at(s, x, .66 + .02 * Math.sin(i * 1.1))); } L.push(M.at(s, f.x1, 1.02), M.at(s, f.x0, 1.02)); E.fill(L, blue, .80, .02); }
    const o = { tint: .11, line: .28 }; hullPlates(E, M, f, rnd, o, .95, [.16, .34, .52, .70, .86]); surfaces(E, W, up, half, rnd, o, [[.72, 1.2, 4.9], [.74, 5.1, 8.7]]); tails(E, rnd, o); for (const y of [302, 462]) for (let x = 12; x < 1024; x += 17) E.seam([[x, y + 8], [x, y + 116]], .8, .16, 90);
    for (const s of [1, -1]) {
      E.fill(bandOf(M, s, 2.55, 2.40, 0, 1), '#2b2f29', .7, .1); E.seam(bandLine(M, s, 1.40, 0, 1), 2.2, .6, 40); for (let i = 0; i < 5; i++) pane(E, M, s, -.95 - i * .68, .37, .44, .13, true); door(E, M, s, s < 0 ? -3.0 : 0, s < 0 ? 1.5 : .01, .28, .74);
      roundel(E, sideMark(M, s, -5.0, .44, 1.0), .40); const [px, py] = M.at(s, -6.35, .50); letters(E, '531', px, py, M.k, 62, .50, '#d9dcd4');
      E.fill(bandOf(M, s, .7, -2.6, .50, .60), '#1b1815', .85, .05, s > 0 ? .34 : .10); E.fill(bandOf(M, s, .7, -1.2, .52, .58), '#141210', .85, .05, s > 0 ? .30 : 0);
      for (const u of [true, false]) roundel(E, (a, b) => W(u, s * 6.7 + (u ? a : -a) * 1, -.25 + b), .62);
    }
    { const at = x => 514 + 508 * g_.xs.findIndex(q => q <= x) / n, rim = '#56634a', y = v => 782 + 116 * v; E.fill([[512, 780], [1024, 780], [1024, 900], [512, 900]], '#15212a', .06, .05); for (const [a, b] of [[0, .055], [.945, 1]]) E.fill([[at(.62), y(a) - 2], [1024, y(a) - 2], [1024, y(b) + 2], [at(.62), y(b) + 2]], green, .8, .02); E.fill([[at(-.22), 780], [1024, 780], [1024, 900], [at(-.22), 900]], green, .8, .02);
      for (const x of [1.24, .66, .20, -.20]) frame(E, [[at(x), 780], [at(x), 900]], rim, 17); for (const v of [.055, .15, .30, .42, .58, .70, .85, .945]) frame(E, [[at(1.3), y(v)], [at(-.22), y(v)]], rim, 2.2); }
    streaks(E, 0, 0, 1024, 300, rnd, 170, .20); streaks(E, 0, 300, 1024, 320, rnd, 160, .20, true);
  },
  /* @full */
  b52(V, E, rnd) {
    const f = hullOf([[23.6, -.70, -.80, .03], [23.35, -.42, -1.12, .38], [22.6, -.06, -1.45, .74], [21.5, .34, -1.70, 1.06], [20.5, .62, -1.86, 1.27, 2.3, 2.6], [19.9, .96, -1.92, 1.36, 2.4, 2.8], [19.1, 1.50, -1.96, 1.44, 2.5, 3], [17.6, 1.78, -2.0, 1.52, 2.6, 3.2], [14, 1.82, -2.0, 1.53, 2.6, 3.2], [0, 1.82, -2.0, 1.53, 2.6, 3.2], [-7, 1.82, -1.92, 1.53, 2.6, 3.2], [-12.5, 1.70, -1.36, 1.30, 2.5, 2.8], [-18, 1.48, -.56, .92, 2.3, 2.4], [-21.6, 1.28, -.02, .66], [-22.9, 1.12, .14, .54], [-23.15, .80, .40, .20]], 1.1, 28), M = skinHull(V, f);
    const half = 28.2, w = wingOf([[11.2, 1.18, 0, 11.0, .13, .015, 4], [9.2, 1.14, 2.4, 9.35, .13, .015, 4], [2.2, 1.22, 12.0, 7.25, .10, .015, 2], [-4.4, 1.55, 20.4, 5.35, .09, .015, 1], [-10.8, 2.30, 28.2, 3.75, .08, .015, 0]], 18, { tip: .018 }), W = wingMap(w, half); skinWing(V, w, half);
    const fin = wingOf([[-12.6, 1.55, 0, 9.7, .05], [-14.6, 2.3, 0, 7.8, .08], [-20.35, 11.1, 0, 3.95, .08]], 10, { tip: .035, lean: .5 }), st = wingOf([[-14.6, .92, 0, 6.6, .09], [-20.6, .95, 7.95, 2.35, .08]], 8, { tip: .03 }); skinFin(V, fin); skinStab(V, st);
    for (const s of [1, -1]) {
      for (const [z, y, x] of [[10.4, -.42, 6.45], [18.3, -.02, .55]]) {        // 2基ずつの収納筒と支柱
        for (const q of [-.62, .62]) { const n = hullOf([[x, .47, -.47, .47], [x - .10, .54, -.54, .54], [x - .9, .60, -.62, .60], [x - 2.4, .61, -.64, .61], [x - 4.0, .52, -.55, .53], [x - 5.0, .42, -.42, .42]], .8, 18, s * z + q, y); skinPod(V, n); bore(V, [[x, .465], [x - .25, .42], [x - 1.3, .44]], 18, y, s * z + q, 2); lid(V, x - 1.3, .44, 18, y, s * z + q, 1, true); lathe(V, [[x - .75, 0], [x - .95, .13], [x - 1.3, .2]], 10, y, s * z + q, 1); lathe(V, [[x - 4.95, .41], [x - 5.35, .35]], 18, y, s * z + q, 1); bore(V, [[x - 5.35, .34], [x - 4.6, .33]], 18, y, s * z + q, 0); lid(V, x - 4.6, .33, 14, y, s * z + q, 0, false); }
        block(V, x - 4.2, x - .7, y - .34, y + .40, s * z - .34, s * z + .34, 11); const L = w.raw(z / half); strut(V, [L[0] - .35, L[0] - 3.6, L[1] - .05], [x - 1.0, x - 4.9, y + .45], .30, s * z, 11);
      }
      { const z = 22.3, L = w.raw(z / half), y = L[1] - 1.42, x = L[0] + 4.4, n = hullOf([[x, .02, -.02, .02], [x - .5, .34, -.34, .34], [x - 1.8, .64, -.64, .64], [x - 3.6, .76, -.76, .76], [x - 7.2, .76, -.76, .76], [x - 9.6, .50, -.50, .50], [x - 11.4, .05, -.05, .05]], .9, 18, s * z, y); skinPod(V, n, 1); strut(V, [L[0] - .3, L[0] - 3.2, L[1] - .05], [x - 3.6, x - 7.4, y + .66], .20, s * z, 11); }
    }
    for (const q of [.16, -.16]) for (const y of [.48, .74]) block(V, -24.1, -23.0, y - .035, y + .035, q - .035, q + .035, 2);
    // 東南アジア迷彩:黄土色に緑2色の雲形、腹と側面の下半分は黒
    const tan = '#8f7c5a', gr = ['#4e5b3a', '#39452f']; E.C.fillStyle = tan; E.C.fillRect(0, 0, 1024, 900); E.M.fillStyle = E.mat(.78, .02); E.M.fillRect(0, 0, 1024, 900); for (const [x, y, w_, h, n, r] of [[0, 0, 1024, 300, 26, 62], [0, 300, 1024, 160, 24, 64], [512, 620, 256, 160, 7, 46], [0, 620, 512, 160, 12, 46]]) E.clip(x, y, w_, h, () => { for (let i = 0; i < n; i++) blob(E.C, x + rnd() * w_, y + rnd() * h, r * (.55 + rnd() * .9), r * (.4 + rnd() * .5), gr[i % 2], rnd); });
    const black = '#17181a'; for (const s of [1, -1]) { const L = []; for (let i = 0; i <= 60; i++) { const x = lerp(f.x0, f.x1, i / 60); L.push(M.at(s, x, .43 + .03 * Math.sin(i * .55) - .02 * Math.sin(i * 1.7) + (x > 21 ? .12 : 0))); } L.push(M.at(s, f.x1, 1.02), M.at(s, f.x0, 1.02)); E.fill(L, black, .55, .02); } E.fill([[0, 460], [1024, 460], [1024, 620], [0, 620]], black, .55, .02); E.fill([[768, 620], [1024, 620], [1024, 780], [768, 780]], black, .55, .02); E.fill(bandOf(M, 1, 23.7, 22.5, 0, 1), '#121314', .5, 0); E.fill(bandOf(M, -1, 23.7, 22.5, 0, 1), '#121314', .5, 0);
    const o = { tint: .09, line: .34 }; hullPlates(E, M, f, rnd, o, 2.2, [.18, .36, .56, .78]); surfaces(E, W, w, half, rnd, o, [[.74, 2.0, 8.8], [.74, 12.2, 17.2], [.80, 18.9, 26.5]]); tails(E, rnd, o);
    for (const s of [1, -1]) { windscreen(E, M, s, [[20.35, 0], [19.3, 0], [19.1, .15], [20.05, .19]]); windscreen(E, M, s, [[19.92, .205], [19.05, .17], [18.45, .195], [18.45, .285], [19.5, .305]], [[19.05, .17, 19.0, .295]]); starBar(E, sideMark(M, s, -9.0, .33, 1.5), .52, true); const [px, py] = M.at(s, 9.5, .25); letters(E, 'U.S. AIR FORCE', px, py, M.k, 27, .74, '#1a1c1b'); }
    bays(E, M, [[13.2, 9.6], [4.6, -4.0], [-7.6, -11.2]]); { const c = (a, b) => W(true, -20.2 + a, -7.6 + b); starBar(E, c, .75, true); } cowl(E, 0, '#7d6d50', .78, .02, rnd, { ring: '#2b2c2b', soot: .7, belly: black }); podSkin(E, tan, .78, .02, rnd, black); streaks(E, 0, 0, 1024, 300, rnd, 180, .20); streaks(E, 0, 300, 1024, 320, rnd, 180, .20, true); for (const right of [0, 1]) letters(E, '60676', right ? 350 : 162, 742, 13, 13.5, .80, '#121312');
  },
  rb47(V, E, rnd) {                           // 長い胴の先に戦闘機のような風防。内側は2基ずつ、外側は1基ずつ吊るしたエンジン。腹の箱は電子戦士官の部屋
    const f = hullOf([[16.35, -.36, -.46, .02], [16.2, -.02, -.80, .36], [15.7, .28, -1.06, .64], [14.7, .62, -1.26, .88], [13.4, .92, -1.40, 1.04], [12.0, 1.14, -1.48, 1.12], [9.0, 1.34, -1.52, 1.17], [0, 1.42, -1.52, 1.17], [-5, 1.38, -1.30, 1.10], [-9, 1.24, -.86, .92], [-13, 1.04, -.30, .64], [-15.8, .88, .04, .44], [-16.9, .76, .16, .34], [-17.2, .58, .30, .18]], .85, 28), M = skinHull(V, f);
    const half = 17.68, w = wingOf([[6.66, 1.10, 0, 5.28, .12, .01, 3], [1.83, 1.16, 6.5, 4.16, .11, .01, 2], [-3.92, 1.52, 14.25, 2.82, .10, .01, 1], [-6.47, 1.82, 17.68, 2.22, .10, .01, 0]], 16, { tip: .02 }), W = wingMap(w, half); skinWing(V, w, half);
    const fin = wingOf([[-8.6, 1.22, 0, 7.6, .04], [-11.2, 1.75, 0, 5.3, .09], [-14.9, 6.15, 0, 2.45, .09]], 9, { tip: .04, lean: .5 }), st = wingOf([[-12.6, 1.42, 0, 3.15, .09], [-16.3, 1.50, 5.05, 1.45, .08]], 7, { tip: .03 }); skinFin(V, fin); skinStab(V, st);
    for (const s of [1, -1]) {
      const pod = (x, y, z) => { const n = hullOf([[x, .43, -.43, .43], [x - .10, .50, -.50, .50], [x - .9, .56, -.58, .56], [x - 2.6, .56, -.60, .56], [x - 4.0, .44, -.48, .44], [x - 4.6, .37, -.37, .37]], .7, 18, z, y); skinPod(V, n); bore(V, [[x, .425], [x - .25, .39], [x - 1.2, .41]], 18, y, z, 2); lid(V, x - 1.2, .41, 18, y, z, 1, true); lathe(V, [[x - .20, 0], [x - .45, .14], [x - 1.2, .20]], 10, y, z, 1); lathe(V, [[x - 4.55, .36], [x - 4.95, .31]], 18, y, z, 1); bore(V, [[x - 4.95, .30], [x - 4.3, .29]], 18, y, z, 0); lid(V, x - 4.3, .29, 14, y, z, 0, false); };
      for (const q of [-.60, .60]) pod(5.3, -.20, s * 6.55 + q); block(V, 1.4, 4.5, -.46, .22, s * 6.55 - .32, s * 6.55 + .32, 3); { const L = w.raw(6.55 / half); strut(V, [L[0] - .15, L[0] - 3.0, L[1] - .02], [4.7, .9, .20], .30, s * 6.55, 3); }
      { const L = w.raw(14.25 / half), y = L[1] - .78; pod(-.95, y, s * 14.25); strut(V, [L[0] + .10, L[0] - 1.9, L[1] - .02], [-1.7, -5.0, y + .48], .28, s * 14.25, 3); }
    }
    const g_ = hullOf([[12.95, 1.02, .88, .05, 2, 2, .95], [12.3, 1.62, .90, .36, 2.1, 2, 1.06], [11.5, 1.93, .95, .50, 2.1, 2, 1.12], [10.2, 2.02, 1.0, .54, 2.1, 2, 1.18], [9.0, 1.93, 1.05, .50, 2.1, 2, 1.22], [8.0, 1.68, 1.10, .33, 2, 2, 1.28], [7.1, 1.38, 1.15, .05, 2, 2, 1.30]], .26, 20), n_ = g_.xs.length - 1; V.put(g_.G, V.normals(g_.G, true), (i, j) => [514 + 508 * i / n_, 782 + 116 * j / g_.m]);
    { const c = hullOf([[5.3, -1.20, -1.50, .20, 2, 2, -1.34], [4.5, -1.10, -1.88, .74, 2.2, 2.6, -1.36], [2.0, -1.10, -2.00, .86, 2.2, 2.8, -1.38], [-4.0, -1.05, -1.96, .84, 2.2, 2.8, -1.34], [-6.4, -.95, -1.62, .64, 2.2, 2.6, -1.20], [-7.3, -.90, -1.14, .18, 2, 2, -1.02]], .9, 18); V.put(c.G, V.normals(c.G, true), chip(3)); }
    dome(V, 13.5, -1.30, 0, .46, .36, 2, -1, 1.5); dome(V, 9.2, -1.46, 0, .40, .30, 2, -1, 1.4); dome(V, -9.4, -.76, 0, .40, .34, 2, -1, 1.5); for (const q of [.14, -.14]) block(V, -18.0, -17.0, .41, .47, q - .03, q + .03, 2);
    const o = { tint: .13, r: .34, metal: .78, line: .28 }; E.C.fillStyle = '#b8bbbd'; E.C.fillRect(0, 0, 1024, 900); E.M.fillStyle = E.mat(.34, .78); E.M.fillRect(0, 0, 1024, 900); hullPlates(E, M, f, rnd, o, 1.5, [.16, .34, .52, .70, .86]); surfaces(E, W, w, half, rnd, o, [[.72, 1.6, 8.6], [.76, 9.4, 16.4]]); tails(E, rnd, o);
    for (const s of [1, -1]) {
      E.fill(bandOf(M, s, 16.4, 15.05, 0, 1.02), '#17191b', .5, .05); E.fill(bandOf(M, s, -16.35, -17.25, 0, 1.02), '#1b1d1f', .5, .05); for (const [x, a] of [[14.2, .40], [13.5, .40]]) pane(E, M, s, x, a, .42, .13); door(E, M, s, 10.6, .7, .62, .94);
      const [px, py] = M.at(s, 6.4, .34); letters(E, 'U.S. AIR FORCE', px, py, M.k, 31, .86, '#20262c'); starBar(E, sideMark(M, s, -7.4, .42, 1.0), .62);
    }
    bays(E, M, [[8.4, 5.6], [-7.4, -10.2]]); wingMarks(E, W, 11.0, -3.4, .92, () => 'USAF'); soots(E, W, 6.55, .6, -3.4, .8, .12); cowl(E, 0, '#b2b5b7', .36, .76, rnd, { ring: '#6f7476', soot: .35, lip: 1 }); streaks(E, 0, 0, 1024, 300, rnd, 170, .14); streaks(E, 0, 300, 1024, 320, rnd, 160, .14, true); for (const right of [0, 1]) letters(E, '34290', right ? 356 : 156, 712, 20, 22, .92, '#1a1d20');
    { const at = x => 514 + 508 * g_.xs.findIndex(q => q <= x) / n_, y = v => 782 + 116 * v, rim = '#a9acae'; E.fill([[512, 780], [1024, 780], [1024, 900], [512, 900]], '#15212a', .06, .05); E.fill([[512, y(.27)], [1024, y(.27)], [1024, y(.73)], [512, y(.73)]], '#b4b7b9', .36, .76); E.fill([[at(7.75), 780], [1024, 780], [1024, 900], [at(7.75), 900]], '#b4b7b9', .36, .76); for (const x of [12.2, 11.5, 10.1, 8.8, 7.8]) frame(E, [[at(x), 780], [at(x), 900]], rim, 4); for (const v of [.27, .73]) frame(E, [[514, y(v)], [at(7.8), y(v)]], rim, 3); }
  },
  tu16(V, E, rnd) {                           // 胴の両わきに抱いた太いエンジン、内側だけきつい後退角、翼の後ろへ突き出た脚の収納筒
    const f = hullOf([[15.4, -.28, -.38, .02], [15.22, .06, -.72, .40], [14.6, .46, -1.02, .78], [13.4, .84, -1.22, 1.06], [12.2, 1.12, -1.28, 1.20], [10.8, 1.27, -1.28, 1.25], [0, 1.27, -1.28, 1.25], [-6, 1.27, -1.24, 1.22], [-11, 1.22, -.88, 1.05], [-15.4, 1.12, -.36, .74], [-18.0, 1.02, -.10, .56], [-19.0, .86, .02, .47], [-19.4, .62, .18, .28]], .9, 28), M = skinHull(V, f);
    const half = 16.5, w = wingOf([[5.6, -.05, 0, 9.4, .13, .01, 2], [3.7, -.08, 2.2, 8.2, .13, .01, 2], [.05, -.20, 6.6, 5.7, .12, .01, 1], [-7.4, -.88, 16.5, 2.5, .10, .01, 0]], 16, { tip: .025 }), W = wingMap(w, half); skinWing(V, w, half);
    const fin = wingOf([[-8.2, 1.18, 0, 9.4, .04], [-11.2, 2.1, 0, 6.9, .09], [-16.6, 7.35, 0, 3.0, .09]], 10, { tip: .05, lean: .5 }), st = wingOf([[-13.6, 1.08, 0, 4.7, .09], [-17.8, 1.18, 5.87, 1.9, .08]], 7, { tip: .04 }); skinFin(V, fin); skinStab(V, st);
    for (const s of [1, -1]) {
      const x = 6.9, y = -.06, z = s * 1.92, n = hullOf([[x, .66, -.66, .42], [x - .25, .78, -.80, .54], [x - 1.6, .90, -.94, .72], [x - 4, .92, -.98, .82], [x - 8, .90, -.96, .84], [x - 11, .74, -.80, .74], [x - 13.2, .58, -.60, .58]], .8, 20, z, y); skinPod(V, n); bore(V, [[x, .645], [x - .3, .58], [x - 1.6, .56]], 20, y, z, 2, 1, .64); lid(V, x - 1.6, .56, 18, y, z, 0, true, 1, .64); lathe(V, [[x - 13.15, .575], [x - 13.7, .52]], 20, y, z, 1); bore(V, [[x - 13.7, .51], [x - 12.8, .49]], 20, y, z, 0); lid(V, x - 12.8, .49, 16, y, z, 0, false);
      { const q = 5.75, L = w.raw(q / half), yy = L[1] - .10, x0 = L[0] - 2.0, g_ = hullOf([[x0, .10, -.14, .10], [x0 - 1.2, .42, -.52, .44], [x0 - 3.4, .50, -.62, .54], [x0 - 5.8, .44, -.52, .48], [x0 - 7.6, .22, -.26, .24], [x0 - 8.5, .02, -.04, .03]], .7, 18, s * q, yy); skinPod(V, g_, 1); }
    }
    dome(V, 10.9, -1.12, 0, .86, .48, 3, -1, 1.35); for (const [x, y, up] of [[7.6, 1.22, 1], [-9.4, -.94, -1]]) { dome(V, x, y, 0, .52, .34, 1, up, 1.3); for (const q of [.11, -.11]) block(V, x - 1.7, x - .3, y + up * .17 - .03, y + up * .17 + .03, q - .03, q + .03, 2); } for (const q of [.12, -.12]) block(V, -20.5, -19.2, .30, .36, q - .03, q + .03, 2); rod(V, [4.6, 1.26, 0], [4.3, 1.95, 0], .022, 2);
    const o = { tint: .10, r: .40, metal: .70, line: .28 }; E.C.fillStyle = '#b6babb'; E.C.fillRect(0, 0, 1024, 900); E.M.fillStyle = E.mat(.40, .70); E.M.fillRect(0, 0, 1024, 900); hullPlates(E, M, f, rnd, o, 1.7, [.16, .34, .52, .70, .86]); surfaces(E, W, w, half, rnd, o, [[.70, 2.6, 6.0], [.74, 6.8, 15.8]]); tails(E, rnd, o);
    for (const s of [1, -1]) {
      E.fill(bandOf(M, s, 15.42, 14.05, .34, 1.0), '#1b2830', .07, .05); for (const x of [15.0, 14.5, 14.05]) frame(E, bandLine(M, s, x, .34, 1.0), '#a7abac', 2); for (const a of [.34, .54, .76]) frame(E, longLine(M, s, 15.3, 14.05, a), '#a7abac', 2);
      windscreen(E, M, s, [[12.75, 0], [11.9, 0], [11.75, .15], [12.5, .185]]); windscreen(E, M, s, [[12.35, .20], [11.65, .165], [10.95, .185], [10.95, .285], [12.05, .305]], [[11.65, .165, 11.6, .295]]); for (const x of [9.6, -15.6]) pane(E, M, s, x, .36, .46, .15, true);
      E.fill(bandOf(M, s, -18.1, -19.42, 0, .72), '#1b2830', .07, .05); for (const x of [-18.1, -18.75]) frame(E, bandLine(M, s, x, 0, .72), '#a7abac', 2);
      const [px, py] = M.at(s, 12.9, .52); letters(E, '53', px, py, M.k, 40, .92, '#1d3a86', { edge: '#e6e8e6' }); redStar(E, (a, b) => { const y = 4.7 + b, t = (y - 1.18) / 6.17, q = fin.raw(t), c = (q[0] + 16.15 - a * s) / q[3]; return [s > 0 ? 510 - c * 252 : 2 + c * 252, 778 - t * 156]; }, .85, '#eceae0');      // 後退した尾翼の上でも形がゆがまないように、弦の割合に直して描く
    }
    for (const u of [true, false]) for (const s of [1, -1]) redStar(E, (a, b) => W(u, s * 11.6 + (u ? a : -a), -5.7 + b), 1.05, '#eceae0');
    bays(E, M, [[3.4, -3.2], [9.6, 8.0]]); soots(E, W, 2.3, -5.4, -6.6, .7, .30); cowl(E, 0, '#b1b5b6', .42, .66, rnd, { ring: '#6a6f71', soot: .5, lip: 1 }); podSkin(E, '#b3b7b8', .42, .66, rnd, '#a9adae'); streaks(E, 0, 0, 1024, 300, rnd, 170, .14); streaks(E, 0, 300, 1024, 320, rnd, 170, .15, true);
  },      /* @end */
  il28(V, E, rnd) {                           // ガラスの機首、戦闘機のような風防、翼の下の太いナセル、後ろを向いた銃座
    const f = hullOf([[8.05, .06, -.06, .02], [7.92, .34, -.36, .33], [7.4, .60, -.60, .57], [6.4, .80, -.78, .76], [4.8, .90, -.90, .88], [0, .92, -.92, .90], [-4, .88, -.74, .82], [-7, .80, -.34, .58], [-8.5, .76, -.14, .47], [-9.2, .66, -.02, .39], [-9.55, .48, .12, .20]], .5, 26), M = skinHull(V, f);
    const half = 10.72, w = wingOf([[1.95, .44, 0, 3.95, .12, .01, 3], [1.78, .46, 2.2, 3.50, .12, .01, 3], [1.02, .66, 10.72, 1.72, .12, .01, 1]], 13, { tip: .05 }), W = wingMap(w, half); skinWing(V, w, half);
    const fin = wingOf([[-4.6, .78, 0, 4.8, .04], [-6.1, 1.15, 0, 3.5, .10], [-8.35, 4.15, 0, 1.55, .10]], 9, { tip: .08, lean: .6 }), st = wingOf([[-6.35, .84, 0, 2.55, .10], [-8.6, 1.26, 3.56, 1.15, .10]], 7, { tip: .06, lean: .6 }); skinFin(V, fin); skinStab(V, st);
    for (const s of [1, -1]) { const x = 4.15, y = -.24, z = s * 3.25, n = hullOf([[x, .55, -.55, .55], [x - .16, .64, -.64, .64], [x - 1.4, .72, -.76, .71], [x - 3.6, .72, -.80, .72], [x - 5.6, .60, -.68, .60], [x - 7.4, .44, -.48, .44], [x - 8.1, .38, -.38, .38]], .6, 20, z, y); skinPod(V, n); bore(V, [[x, .545], [x - .3, .48], [x - 1.3, .50]], 20, y, z, 2); lid(V, x - 1.3, .50, 18, y, z, 1, true); lathe(V, [[x - .02, 0], [x - .10, .09], [x - .4, .17], [x - 1.3, .25]], 12, y, z, 3); lathe(V, [[x - 8.05, .375], [x - 8.35, .345]], 18, y, z, 1); bore(V, [[x - 8.35, .335], [x - 7.7, .32]], 18, y, z, 0); lid(V, x - 7.7, .32, 14, y, z, 0, false); }
    const g_ = hullOf([[5.05, .78, .62, .05, 2, 2, .70], [4.5, 1.24, .64, .34, 2.1, 2, .76], [3.7, 1.44, .66, .43, 2.1, 2, .80], [2.9, 1.40, .66, .41, 2.1, 2, .82], [2.2, 1.14, .70, .27, 2, 2, .82], [1.6, .90, .74, .05, 2, 2, .82]], .18, 20), n_ = g_.xs.length - 1; V.put(g_.G, V.normals(g_.G, true), (i, j) => [514 + 508 * i / n_, 782 + 116 * j / g_.m]);
    for (const q of [.12, -.12]) block(V, -10.5, -9.35, .28, .34, q - .028, q + .028, 2); for (const q of [.34, -.34]) lathe(V, [[7.35, .03], [6.2, .04]], 6, -.62, q, 2); rod(V, [1.0, .92, 0], [.7, 1.34, 0], .018, 2); dome(V, -2.4, -.84, 0, .34, .24, 2, -1, 1.5);
    const o = { tint: .12, r: .42, metal: .66, line: .30 }; E.C.fillStyle = '#aeb2b2'; E.C.fillRect(0, 0, 1024, 900); E.M.fillStyle = E.mat(.42, .66); E.M.fillRect(0, 0, 1024, 900); hullPlates(E, M, f, rnd, o, 1.0, [.18, .36, .52, .70, .86]); surfaces(E, W, w, half, rnd, o, [[.74, 1.2, 5.6], [.76, 5.9, 10.1]]); tails(E, rnd, o);
    for (const s of [1, -1]) {
      E.fill(bandOf(M, s, 8.06, 6.55, .06, 1.0), '#1b2830', .07, .05); for (const x of [7.75, 7.2, 6.55]) frame(E, bandLine(M, s, x, .04, 1.0), '#a4a8a8', 2); for (const a of [.06, .30, .54, .78]) frame(E, longLine(M, s, 7.95, 6.55, a), '#a4a8a8', 2); pane(E, M, s, 6.05, .30, .34, .14);
      E.fill(bandOf(M, s, -8.45, -9.5, 0, .66), '#1b2830', .07, .05); for (const x of [-8.45, -9.0]) frame(E, bandLine(M, s, x, 0, .66), '#a4a8a8', 2); frame(E, longLine(M, s, -8.45, -9.45, .40), '#a4a8a8', 2);
      roundel(E, sideMark(M, s, -5.0, .46, .78), .42); const [px, py] = M.at(s, 5.15, .50); letters(E, '32', px, py, M.k, 66, .86, '#a01b17', { edge: '#e6e6e1' });
    }
    for (const u of [true, false]) for (const s of [1, -1]) roundel(E, (a, b) => W(u, s * 7.4 + (u ? a : -a), -.15 + b), .62);
    bays(E, M, [[1.5, -2.2], [5.8, 4.4]]); soots(E, W, 3.25, -.6, -2.2, .5, .22); cowl(E, 0, '#a9adad', .42, .64, rnd, { ring: '#5c6162', soot: .5, lip: 1 }); streaks(E, 0, 0, 1024, 300, rnd, 150, .16); streaks(E, 0, 300, 1024, 320, rnd, 150, .16, true);
    { const at = x => 514 + 508 * g_.xs.findIndex(q => q <= x) / n_, y = v => 782 + 116 * v, rim = '#a4a8a8'; E.fill([[512, 780], [1024, 780], [1024, 900], [512, 900]], '#15212a', .06, .05); E.fill([[512, y(.27)], [1024, y(.27)], [1024, y(.73)], [512, y(.73)]], '#aeb2b2', .42, .66); E.fill([[at(2.3), 780], [1024, 780], [1024, 900], [at(2.3), 900]], '#aeb2b2', .42, .66); for (const x of [4.4, 3.9, 3.0, 2.35]) frame(E, [[at(x), 780], [at(x), 900]], rim, 4); for (const v of [.27, .73]) frame(E, [[514, y(v)], [at(2.35), y(v)]], rim, 3); frame(E, [[at(4.4), y(.001)], [at(2.35), y(.001)]], rim, 3); }
  },
  /* @full 任務だけに出る機体。ポータル版の束からは外す(tools/portal.py) */
  rc135(V, E, rnd) {
    const f = hullOf([[19.7, -.62, -.70, .03], [19.45, -.24, -1.06, .42], [18.7, .16, -1.42, .84], [17.6, .56, -1.72, 1.24], [16.7, .92, -1.88, 1.48], [16.1, 1.36, -1.96, 1.60], [15.3, 1.82, -2.02, 1.72], [13.6, 2.08, -2.08, 1.83], [0, 2.10, -2.10, 1.83], [-7, 2.10, -2.08, 1.83], [-11.2, 2.08, -1.62, 1.70], [-15, 1.98, -.66, 1.26], [-18.4, 1.76, .34, .72], [-20.6, 1.46, .92, .26], [-21.2, 1.26, 1.08, .05]], 1.0, 28), M = skinHull(V, f);
    const half = 19.94, w = wingOf([[7.0, -1.36, 0, 11.4, .13, .015, 2], [5.6, -1.30, 1.8, 9.9, .13, .015, 2], [2.05, -.86, 6.4, 6.35, .11, .015, 1], [-8.4, 1.22, 19.94, 2.75, .09, .015, 0]], 16, { tip: .02 }), W = wingMap(w, half); skinWing(V, w, half);
    const fin = wingOf([[-11.4, 1.95, 0, 8.4, .04], [-13.3, 2.6, 0, 6.6, .09], [-18.4, 9.25, 0, 2.95, .09]], 9, { tip: .03 }), st = wingOf([[-14.6, 1.18, 0, 4.9, .09], [-19.6, 1.98, 6.65, 1.95, .08]], 7, { tip: .03 }); skinFin(V, fin); skinStab(V, st); lathe(V, [[-16.6, .012], [-17.7, .05], [-18.8, .08]], 8, 9.05, 0, 3);
    for (const s of [1, -1]) for (const [z, y, x] of [[8.3, -2.05, 5.05], [14.1, -1.35, .5]]) {
      const n = hullOf([[x, .83, -.80, .84], [x - .12, .94, -.90, .95], [x - .8, 1.05, -.98, 1.06, 2, 2.3], [x - 1.7, 1.03, -.97, 1.04, 2, 2.3], [x - 2.55, .86, -.84, .88]], .5, 20, s * z, y); skinPod(V, n); bore(V, [[x, .83], [x - .3, .76], [x - .95, .78]], 20, y, s * z, 5, .97); lid(V, x - .95, .78, 20, y, s * z, 1, true, .97); lathe(V, [[x - .55, 0], [x - .72, .16], [x - .95, .26]], 12, y, s * z, 1);
      lid(V, x - 2.5, .84, 20, y, s * z, 0, false, .97); lathe(V, [[x - 2.4, .62], [x - 3.3, .56], [x - 3.75, .46]], 16, y, s * z, 1); bore(V, [[x - 3.75, .45], [x - 3.3, .44]], 16, y, s * z, 0); lathe(V, [[x - 3.2, .30], [x - 3.75, .24], [x - 4.35, .02]], 12, y, s * z, 1); const L = w.raw(z / half); strut(V, [L[0] - .3, L[0] - 3.6, L[1] - .05], [x - .8, x - 3.6, y + .78], .34, s * z, 4);
    }
    // 背と腹のアンテナ、首の横の張り出し
    for (const [x, h, up] of [[12.6, .34, 1], [4.6, .42, 1], [-6.4, .34, 1], [9.6, .36, -1], [-9.4, .34, -1]]) { const y = up > 0 ? 2.04 : f.at(x).b + .04; strut(V, up > 0 ? [x - .22, x - .46, y + h] : [x, x - .56, y], up > 0 ? [x, x - .56, y] : [x - .22, x - .46, y - h], .05, 0, 5); } for (const s of [1, -1]) { const n = hullOf([[14.6, -.10, -.20, .04], [13.6, .28, -.62, .34], [11.4, .40, -.80, .46], [9.0, .30, -.66, .34], [8.0, -.10, -.22, .04]], .5, 14, s * 1.62, .15); V.put(n.G, V.normals(n.G, true), chip(5)); }
    const white = '#dfe2e1', grey = '#9aa1a4'; E.C.fillStyle = white; E.C.fillRect(0, 0, 1024, 900); E.M.fillStyle = E.mat(.36, .03); E.M.fillRect(0, 0, 1024, 900); for (const s of [1, -1]) { E.fill(bandOf(M, s, 20, -22, .47, 1.02), grey, .42, .03); E.fill(bandOf(M, s, 20, -22, .455, .475), '#2a3036', .45, 0); E.fill(bandOf(M, s, 19.8, 18.5, 0, 1.02), '#1b1d1f', .55, 0); }
    E.C.fillStyle = grey; E.C.fillRect(0, 300, 1024, 320); E.C.fillRect(512, 620, 512, 160); E.fill([[506, 300], [1024, 300], [1024, 460], [506, 460]], '#1a1b1d', .82, 0);                // 右の翼の上面は、観測窓への照り返しを防ぐ黒
    const o = { tint: .06, line: .24 }; hullPlates(E, M, f, rnd, o, 2.0, [.17, .34, .58, .78]); surfaces(E, W, w, half, rnd, o, [[.76, 2.0, 7.4], [.78, 9.2, 13.0], [.80, 13.6, 18.9]]); tails(E, rnd, o);
    for (const s of [1, -1]) { windscreen(E, M, s, [[16.6, 0], [15.8, 0], [15.6, .15], [16.4, .195]]); windscreen(E, M, s, [[16.25, .21], [15.55, .175], [14.95, .20], [14.95, .30], [15.9, .325]], [[15.55, .175, 15.5, .31]]); if (s > 0) for (const x of [7.9, 5.7, 3.5]) pane(E, M, s, x, .37, .78, .17, true); for (const x of [-9.5, 12.7]) door(E, M, s, x, .95, .30, .54); starBar(E, sideMark(M, s, -10.6, .335, 1.7), .60); const [px, py] = M.at(s, s > 0 ? -2.2 : 2.4, .235); letters(E, 'UNITED STATES AIR FORCE', px, py, M.k, 24, .92, '#1f2429'); }
    bays(E, M, [[1.6, -4.0]]); { const c = (a, b) => W(true, -14.6 + a, -5.6 + b); starBar(E, c, .72); const d = (a, b) => W(false, 14.6 - a, -5.6 + b); starBar(E, d, .72); } cowl(E, 0, '#a4abae', .40, .05, rnd, { ring: '#b9bdbf', soot: .15, lip: 1 }); streaks(E, 0, 0, 1024, 300, rnd, 120, .10); streaks(E, 0, 300, 1024, 320, rnd, 130, .10, true); for (const right of [0, 1]) { letters(E, 'OF', right ? 352 : 160, 676, 24, 20, 1.5, '#1d2125'); letters(E, '24128', right ? 366 : 146, 716, 16, 15, .8, '#1d2125'); }
  }      /* @end */
};

/* ---------- 絵の部品 ---------- */
const bandOf = (M, s, x0, x1, a0, a1) => { const L = []; for (let i = 0; i <= 8; i++) L.push(M.at(s, lerp(x0, x1, i / 8), a0)); for (let i = 8; i >= 0; i--) L.push(M.at(s, lerp(x0, x1, i / 8), a1)); return L; };
const bandLine = (M, s, x, a0, a1) => [M.at(s, x, a0), M.at(s, x, a1)], longLine = (M, s, x0, x1, a) => [M.at(s, x0, a), M.at(s, x1, a)];
function frame(E, L, c = '#b3b6b6', w = 2.4) { E.C.strokeStyle = c; E.C.lineWidth = w; E.trace(E.C, L, true); E.C.stroke(); E.M.strokeStyle = E.mat(.45, .5); E.M.lineWidth = w; E.trace(E.M, L, true); E.M.stroke(); E.H.strokeStyle = 'rgb(225,225,225)'; E.H.lineWidth = w; E.trace(E.H, L, true); E.H.stroke(); }
/* 側面の印の座標。r はその場所の胴の半径 */
const sideMark = (M, s, x, a, r) => { const [px, py] = M.at(s, x, a), ky = 146 / (PI * r); return (u, v) => [px + u * M.k, py - v * ky]; };
/* 胴の板。枠の間隔 dx ごとの縦線と、a の横線 */
function hullPlates(E, M, f, rnd, o, dx, A) { const X = []; for (let x = f.x0 - dx * .8; x > f.x1; x -= dx * (.8 + rnd() * .4)) X.push(x); for (const s of [1, -1]) plating(E, [s > 0 ? 0 : 0, ...X.map(x => M.at(s, x, 0)[0]).sort((a, b) => a - b), 1024], [s > 0 ? 0 : 150, ...A.map(a => M.at(s, 0, a)[1]), s > 0 ? 150 : 300], rnd, o); }
/* 翼の板と、動く面の切れ目。F = [[弦の位置, 内, 外], ...] */
function surfaces(E, W, w, half, rnd, o, F) {
  for (const y of [300, 460]) { const X = [0]; let x = 0; while (x < 1024) { x += 30 + rnd() * 34; if (Math.abs(x - 512) > 12) X.push(Math.min(1024, x)); } plating(E, X, [y, y + 24, y + 62, y + 104, y + 160], rnd, o); }
  for (const up of [true, false]) for (const s of [1, -1]) for (const [c, z0, z1] of F) { const at = (z, k) => { const q = w.raw(Math.min(1, z / half)); return W(up, s * z, q[0] - q[3] * k); }, L = [at(z0, 1.02), at(z0, c)]; for (let i = 1; i <= 6; i++) L.push(at(lerp(z0, z1, i / 6), c)); L.push(at(z1, 1.02)); E.seam(L, 1.5, .62, 40); }
  for (const y of [302, 462]) { E.C.fillStyle = 'rgba(28,28,28,.22)'; E.C.fillRect(0, y - 2, 1024, 5); }      // 前縁の汚れ
}
function tails(E, rnd, o) {
  for (const x of [0, 256, 512, 768]) { const X = [x]; for (let k = 1; k < 6; k++) X.push(x + k * 43 + rnd() * 8); X.push(x + 256); const Y = [620, 652, 688, 722, 752, 780]; plating(E, X, Y, rnd, o); }
  for (const [a, b] of [[2, 1], [510, -1]]) E.seam([[a + b * 172, 780], [a + b * 172, 640], [a + b * 252, 640]], 1.6, .62, 40); for (const x of [514, 770]) E.seam([[x + 26, 780], [x + 26, 736], [x + 236, 736], [x + 236, 780]], 1.6, .62, 40);
}
/* 窓。round なら丸窓 */
function pane(E, M, s, x, a, w, h, round) { const [px, py] = M.at(s, x, a), W2 = w * M.k / 2, H2 = h * 146 / 2, L = round ? ring(1, 18).map(([u, v]) => [px + u * W2, py - v * H2]) : [[-1, -.6], [-.7, -1], [.7, -1], [1, -.6], [1, .6], [.7, 1], [-.7, 1], [-1, .6]].map(([u, v]) => [px + u * W2, py + v * H2]); E.fill(L, '#141e26', .06, .05, 1, 150); E.C.strokeStyle = 'rgba(40,44,48,.75)'; E.C.lineWidth = 1; E.trace(E.C, L); E.C.stroke(); }
function windscreen(E, M, s, L, bars = []) { E.fill(L.map(([x, a]) => M.at(s, x, a)), '#141e26', .05, .05, 1, 160); frame(E, [...L, L[0]].map(([x, a]) => M.at(s, x, a)), '#6c7072', 1.6); for (const [x0, a0, x1, a1] of bars) frame(E, [M.at(s, x0, a0), M.at(s, x1, a1)], '#6c7072', 1.8); }
const door = (E, M, s, x, w, a0, a1) => E.seam([[x - w / 2, a0], [x + w / 2, a0], [x + w / 2, a1], [x - w / 2, a1]].map(([x, a]) => M.at(s, x, a)), 1.2, .5, 60, false);
/* 腹の扉。爆弾倉や脚 */
function bays(E, M, L) { for (const [x0, x1] of L) for (const s of [1, -1]) { E.seam([M.at(s, x0, 1), M.at(s, x0, .84), M.at(s, x1, .84), M.at(s, x1, 1)], 1.4, .55, 50); E.seam([M.at(s, x0, .992), M.at(s, x1, .992)], 1.6, .6, 50); } }
/* 翼の印。上は左翼に星、右翼に文字。下は逆 */
function wingMarks(E, W, z, x, R, word) { for (const up of [true, false]) { const q = up ? -z : z; starBar(E, (a, b) => W(up, q + (up ? a : -a), x + b), R); const [px, py] = W(up, -q, x), [p2] = W(up, -q + (up ? 1 : -1), x), [, y2] = W(up, -q, x - 1); letters(E, word(up), px, py, Math.abs(p2 - px), Math.abs(y2 - py), R * 1.75, '#1c232b'); } }
/* ナセルの絵。横は前から後ろ、縦は背から一周 */
function cowl(E, k, c, r, m, rnd, o) {
  const x = k ? 512 : 0; E.C.fillStyle = c; E.C.fillRect(x, 780, 512, 120); E.M.fillStyle = E.mat(r, m); E.M.fillRect(x, 780, 512, 120); if (o.belly) { for (const g of [E.C]) { g.fillStyle = o.belly; g.fillRect(x, 780 + 34, 512, 52); } } plating(E, [x, x + 60, x + 122, x + 128, x + 210, x + 300, x + 390, x + 512], [780, 798, 818, 840, 862, 882, 900], rnd, { tint: .12, r, metal: m > .3 ? m : 0, line: .34 });
  E.C.fillStyle = o.ring; E.C.fillRect(x, 780, o.lip ? 16 : 11, 120); if (!o.lip) { for (let i = 0; i < 26; i++) E.seam([[x + 104, 780 + i * 4.62], [x + 126, 780 + i * 4.62]], .8, .42, 80); E.C.fillStyle = 'rgba(18,16,14,.55)'; E.C.fillRect(x + 126, 780, 4, 120); }
  for (let i = 0; i < 16; i++) { const y = 780 + rnd() * 120, G = E.C.createLinearGradient(x + 128, 0, x + 440, 0), a = o.soot * (.10 + rnd() * .22); G.addColorStop(0, `rgba(22,19,16,${a})`); G.addColorStop(1, 'rgba(22,19,16,0)'); E.C.fillStyle = G; E.C.fillRect(x + 128, y, 330, 2 + rnd() * 5); }
}
function podSkin(E, c, r, m, rnd, belly) { E.C.fillStyle = c; E.C.fillRect(512, 780, 512, 120); E.M.fillStyle = E.mat(r, m); E.M.fillRect(512, 780, 512, 120); E.C.fillStyle = belly; E.C.fillRect(512, 780 + 32, 512, 56); plating(E, [512, 590, 680, 780, 880, 960, 1024], [780, 810, 840, 870, 900], rnd, { tint: .10, line: .34 }); }
/* 迷彩の雲形 */
function blob(g, x, y, a, b, c, rnd) { const t = rnd() * 6.3, n = 9, R = Array.from({ length: n }, () => .72 + rnd() * .5); g.fillStyle = c; g.beginPath(); for (let i = 0; i <= n; i++) { const p = k => { const q = (k % n) / n * 2 * PI + t; return [x + Math.cos(q) * a * R[k % n], y + Math.sin(q) * b * R[k % n]]; }, [x0, y0] = p(i), [x1, y1] = p(i + 1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; i ? g.quadraticCurveTo(x0, y0, mx, my) : g.moveTo(mx, my); } g.fill(); }

/* ---------- 組み立て ---------- */
const heavies = {};
return id => {
  if (heavies[id]) return heavies[id]; const V = mould(), E = easel(few); BIRDS[id](V, E, seedOf(7 + id.length * 131 + id.charCodeAt(0) * 17));
  const tex = (g, srgb) => { const t = new THREE.CanvasTexture(g.canvas); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = few ? 2 : 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; }, geo = { main: V.done() };
  return heavies[id] = { id, geo, skin: skinMat(id, tex(E.C, true), tex(E.M), tex(E.H)), glass: null, pivots: {}, crew: [], byHand: false, tris: V.I.length / 3,
    /* プロペラの円盤を付ける。c.disc.uT.value への代入ひとつで全部が回る */
    dress(c) { const P = LOOK[id].props; if (!P) return; c.discs = P.flatMap(([x, y, z, r, n]) => (z ? [1, -1] : [1]).map(s => { const u = propDisc([x, y, r, n], c.root); c.root.children[c.root.children.length - 1].position.z = s * z; return u; })); c.disc = { uT: { set value(v) { c.discs.forEach((d, i) => { d.uT.value = v * .82 + i * .7; }); } } }; }
  };
};
})();

/* ---------- 並べる ---------- */
const WARDS = ['ward', 'ward2', 'ward3', 'ward4', 'ward5', 'ward6', 'ward7', 'ward8', 'ward9', 'ward10'], heavies = {};
/* 護衛される機体や止める機体を、使う分だけ用意する */
function convoy(L) {
  for (const s of WARDS) { const o = L.find(o => o.slot === s), c = craft[s]; if (c && o && c.id !== o.type) scrap(s); if (o && !craft[s] && AIRCRAFT[o.type].surf) { craft[s] = SURFKIT.craftOf(o.type); scene.add(craft[s].root); seen[s] = {}; } if (o && !craft[s]) { craft[s] = build(heavies[o.type] || (heavies[o.type] = heavyKit(o.type)), o.type); seen[s] = {}; } if (craft[s]) { craft[s].root.visible = !!o; craft[s].root.scale.setScalar(1); } }
}
