/* 칠판과 분필. 2D 캔버스에 판을 깔고 글씨를 분필 질감으로 얹는다 */
const rnd = s => { let a = s >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* 이어 붙는 값 노이즈. n: 한 변, f: 첫 주기 */
function field(n, f, oct, seed, gain = .5, ax = 1) {
  const out = new Float32Array(n * n), r = rnd(seed); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++, f *= 2, amp *= gain) { const fx = Math.max(1, Math.round(f / ax)), fy = f, g = new Float32Array(fx * fy).map(() => r()); sum += amp;
    for (let y = 0; y < n; y++) { const v = y / n * fy, j = Math.floor(v), q = v - j, sq = q * q * (3 - 2 * q), j1 = (j + 1) % fy; for (let x = 0; x < n; x++) { const u = x / n * fx, i = Math.floor(u), p = u - i, sp = p * p * (3 - 2 * p), i1 = (i + 1) % fx; const a = g[j * fx + i], b = g[j * fx + i1], c = g[j1 * fx + i], d = g[j1 * fx + i1]; out[y * n + x] += amp * (a + (b - a) * sp + (c - a) * sq + (a - b - c + d) * sp * sq); } } }
  for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
}
const GR = { n: 1024 }; GR.fine = field(1024, 256, 2, 7, .7); GR.mid = field(1024, 64, 4, 11, .6); GR.big = field(1024, 4, 5, 3, .55); GR.rub = field(1024, 128, 3, 23, .6, 24);
const at = (F, x, y) => F[((y & 1023) << 10) | (x & 1023)];
/* 칠해 둔 그림 L 의 농담을 분필 자국으로 바꿔 dst 에 얹는다 */
function lay(dst, L, o = {}) {
  const w = L.width, h = L.height, c = L.getContext('2d', { willReadFrequently: true }), D = c.getImageData(0, 0, w, h), d = D.data, col = o.col || [236, 234, 224], p = o.press ?? .62, k = o.a ?? 1, s = o.scale || 1, ox = o.ox | 0, oy = o.oy | 0;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const a = d[i + 3]; if (!a) continue; const X = ((x + ox) / s) | 0, Y = ((y + oy) / s) | 0, g = at(GR.fine, X, Y) * .55 + at(GR.mid, X, Y) * .45, slow = at(GR.big, X * 2, Y * 2), t = (g - (1 - p) + (slow - .5) * .5) / .20 + .5, e = Math.min(1, Math.max(0, t)), edge = a / 255; const v = edge * (.10 + .90 * e) * (.72 + .5 * (slow - .2)); d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = Math.min(255, 255 * v * k); }
  c.putImageData(D, 0, 0); const x = dst.getContext('2d'); x.save(); x.globalAlpha = .16 * k; x.filter = `blur(${(o.dust || 9) * s}px)`; x.drawImage(L, ox, oy); x.globalAlpha = .22 * k; x.filter = `blur(${2.2 * s}px)`; x.drawImage(L, ox, oy); x.restore(); x.drawImage(L, ox, oy);
}
/* 한 글자씩 조금씩 흔들어 쓴다 */
function write(dst, text, x, y, size, font, o = {}) {
  const pad = size, m = cvs(1, 1).getContext('2d'); m.font = `${o.w || ''} ${size}px "${font}"`; const r = rnd(o.seed || text.length * 97 + size), gap = o.gap || 0, ws = [...text].map(ch => m.measureText(ch).width + gap), W = Math.ceil(ws.reduce((a, b) => a + b, 0)), L = cvs(W + pad * 2, Math.ceil(size * 2)), c = L.getContext('2d'); c.font = m.font; c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineJoin = 'round'; c.textBaseline = 'middle'; let u = pad; const jit = o.jit ?? 1, sk = o.skew || 0;
  [...text].forEach((ch, i) => { c.save(); c.translate(u + ws[i] / 2, size + (r() - .5) * size * .06 * jit + (o.slope || 0) * (u - pad)); c.rotate((r() - .5) * .07 * jit); c.transform(1, 0, sk, 1, 0, 0); const q = 1 + (r() - .5) * .08 * jit; c.scale(q * (o.sx || 1), q); c.textAlign = 'center'; c.fillText(ch, 0, 0); if (o.bold) { c.lineWidth = o.bold; c.strokeText(ch, 0, 0); } c.restore(); u += ws[i]; });
  lay(dst, L, { ...o, ox: Math.round(x - pad), oy: Math.round(y - size) }); return W;
}
/* 선. pts 를 부드럽게 잇는다 */
function line(dst, pts, wd, o = {}) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), P = wd * 4 + 20, x0 = Math.floor(Math.min(...xs) - P), y0 = Math.floor(Math.min(...ys) - P), L = cvs(Math.ceil(Math.max(...xs) - x0 + P), Math.ceil(Math.max(...ys) - y0 + P)), c = L.getContext('2d'); c.lineWidth = wd; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(pts[0][0] - x0, pts[0][1] - y0);
  if (pts.length === 2) c.lineTo(pts[1][0] - x0, pts[1][1] - y0); else { for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; c.quadraticCurveTo(a[0] - x0, a[1] - y0, (a[0] + b[0]) / 2 - x0, (a[1] + b[1]) / 2 - y0); } const e = pts[pts.length - 1]; c.lineTo(e[0] - x0, e[1] - y0); } if (o.close) c.closePath(); if (o.fill) { c.fillStyle = '#fff'; c.fill(); } c.stroke(); lay(dst, L, { ...o, ox: x0, oy: y0 });
}
/* 판. 오래 닦아 쓴 칠판. 분필 가루가 엷게 배어 있다 */
function slate(w, h, o = {}) {
  const c = cvs(w, h), x = c.getContext('2d', { willReadFrequently: true }), D = x.createImageData(w, h), d = D.data, B = o.base || [31, 37, 34], S = o.seed || 0, k = w / 4096, hz = o.haze ?? 26;
  for (let y = 0, i = 0; y < h; y++) for (let X = 0; X < w; X++, i += 4) { const a = at(GR.big, (X / (2.1 * k) + S) | 0, (y / (2.1 * k) + S * 3) | 0), a2 = at(GR.big, (X / (.9 * k) + S * 7) | 0, (y / (.5 * k) + S * 5) | 0), b = at(GR.mid, (X / k) | 0, (y / k) | 0), f = at(GR.fine, X, y), v = 1 + (a - .5) * .5 + (b - .5) * .14 + (f - .5) * .12, z = hz * Math.max(0, a * .6 + a2 * .7 - .42) * (.75 + .5 * f); d[i] = B[0] * v + z; d[i + 1] = B[1] * v + z; d[i + 2] = B[2] * v + z * .96; d[i + 3] = 255; } x.putImageData(D, 0, 0); return c;
}
/* 지우개 자국 하나. 가장자리와 끝이 흐트러지고, 안에 결이 남는다 */
function rub(dst, x0, y0, x1, y1, wd, a, seed = 1, bend = 0) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)), H0 = Math.ceil(wd * 1.5), B = Math.ceil(Math.abs(bend)), H = H0 + B, c = cvs(n, H), g = c.getContext('2d'), D = g.createImageData(n, H), d = D.data, sm = (p, q, t) => { t = Math.min(1, Math.max(0, (t - p) / (q - p))); return t * t * (3 - 2 * t); }, up = bend < 0 ? B : 0;
  for (let x = 0; x < n; x++) { const off = Math.sin(x / n * Math.PI) * bend + up; for (let y = 0; y < H; y++) { const Y = y - off; if (Y < 0 || Y >= H0) continue; const i = (y * n + x) * 4, yi = Y | 0, w1 = at(GR.big, x * .6 + seed * 211, yi * 1.5 + seed * 97), w2 = at(GR.big, x * 1.7 + seed * 31, yi * 2 + seed * 17), s0 = at(GR.rub, x * .43 + seed * 91, yi * 1.6 + seed * 37), s1 = at(GR.rub, x * .29 + seed * 57, yi * .9 + seed * 77), t = at(GR.fine, x, yi + seed * 5); const ex = sm(0, 210, x + (w1 - .5) * 420) * sm(0, 260, n - x + (w1 - .5) * 520), ey = sm(0, wd * .34, Y - (w2 - .5) * wd * .40) * sm(0, wd * .44, H0 - Y - (w2 - .5) * wd * .5); const v = (.25 + 1.5 * Math.max(0, s0 * .55 + s1 * .45 - .40)) * (.35 + 1.1 * w1) * (.6 + .6 * t) * ex * ey; d[i] = 206; d[i + 1] = 209; d[i + 2] = 202; d[i + 3] = 255 * Math.min(1, v) * a; } }
  g.putImageData(D, 0, 0); const x = dst.getContext('2d'); x.save(); x.translate(x0, y0); x.rotate(Math.atan2(y1 - y0, x1 - x0)); x.drawImage(c, 0, -H0 / 2 - up); x.restore();
}
/* 판 전체를 여러 번 닦은 자국 */
function wipe(b, n, a, seed) { const r = rnd(seed); for (let i = 0; i < n; i++) { const y = 200 + r() * 1650, L = r() < .5, len = 1200 + r() * 2300, x = r() * (4096 - len), k = (r() - .5) * 420; rub(b, L ? x : x + len, y, L ? x + len : x, y + k, 210 + r() * 190, a * (.5 + r()), seed + i * 3, (r() - .5) * 260); } }
