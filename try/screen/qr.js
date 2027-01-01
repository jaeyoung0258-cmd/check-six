'use strict';
/* ==================================================================
   QR コードを作る。バイト型、誤り訂正 L、大きさは中身に合わせて 1〜40。표지 안쪽 の「다른 기기로 옮기기」だけで使う
     QR.make(字) → 真偽の表(行ごと)   QR.draw(画布, 字) 描く。長すぎて入らない時は例外
   ISO/IEC 18004 の手順のとおり
   ================================================================== */
const QR = (() => {
const EC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30], BL = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25];
/* 版 v に入る、機能の模様を除いた画素の数 */
const raw = v => { let n = (16 * v + 128) * v + 64; if (v > 1) { const a = (v / 7 | 0) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n; }, room = v => (raw(v) >> 3) - EC[v] * BL[v];
/* 有限体 GF(256) の掛け算と、誤り訂正の余り */
const mul_ = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
const gen = n => { const r = new Uint8Array(n); r[n - 1] = 1; let q = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = mul_(r[j], q); if (j + 1 < n) r[j] ^= r[j + 1]; } q = mul_(q, 2); } return r; }, rest = (D, G) => { const r = new Uint8Array(G.length); for (const b of D) { const f = b ^ r[0]; r.copyWithin(0, 1); r[r.length - 1] = 0; for (let i = 0; i < r.length; i++) r[i] ^= mul_(G[i], f); } return r; };
const spots = v => { if (v === 1) return []; const n = (v / 7 | 0) + 2, s = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, L = [6]; for (let p = v * 4 + 10; L.length < n; p -= s) L.splice(1, 0, p); return L; };
function make(text) {
  const U = new TextEncoder().encode(text); let v = 1; for (; v <= 40; v++) if (4 + (v < 10 ? 8 : 16) + U.length * 8 <= room(v) * 8) break; if (v > 40) throw new RangeError('長すぎる');
  const bits = [], push = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >>> i & 1); }, cap = room(v) * 8; push(4, 4); push(U.length, v < 10 ? 8 : 16); for (const b of U) push(b, 8); push(0, Math.min(4, cap - bits.length)); push(0, (8 - bits.length % 8) % 8); for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) push(p, 8);
  const D = new Uint8Array(bits.length / 8); bits.forEach((b, i) => { D[i >> 3] |= b << 7 - (i & 7); }); const nb = BL[v], ne = EC[v], all = raw(v) >> 3, short = nb - all % nb, len_ = all / nb | 0, G = gen(ne), B = []; for (let i = 0, k = 0; i < nb; i++) { const d = D.slice(k, k + len_ - ne + (i < short ? 0 : 1)); k += d.length; B.push([d, rest(d, G)]); }
  const W = []; for (let i = 0; i <= len_ - ne; i++) for (const [j, b] of B.entries()) if (i < b[0].length) { void j; W.push(b[0][i]); } for (let i = 0; i < ne; i++) for (const b of B) W.push(b[1][i]);
  const n = v * 4 + 17, M = Array.from({ length: n }, () => new Uint8Array(n)), F = Array.from({ length: n }, () => new Uint8Array(n)), fix = (x, y, on) => { M[y][x] = on ? 1 : 0; F[y][x] = 1; };
  for (let i = 0; i < n; i++) { fix(6, i, i % 2 === 0); fix(i, 6, i % 2 === 0); } for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)), X = cx + x, Y = cy + y; if (X >= 0 && X < n && Y >= 0 && Y < n) fix(X, Y, d !== 2 && d !== 4); }
  const A = spots(v), last = A.length - 1; A.forEach((x, i) => A.forEach((y, j) => { if (i === 0 && j === 0 || i === 0 && j === last || i === last && j === 0) return; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) fix(x + p, y + q, Math.max(Math.abs(p), Math.abs(q)) !== 1); }));
  const form = m => { let r = 1 << 3 | m; const d = r; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const b = (d << 10 | r) ^ 0x5412, at = i => b >>> i & 1; for (let i = 0; i <= 5; i++) fix(8, i, at(i)); fix(8, 7, at(6)); fix(8, 8, at(7)); fix(7, 8, at(8)); for (let i = 9; i < 15; i++) fix(14 - i, 8, at(i)); for (let i = 0; i < 8; i++) fix(n - 1 - i, 8, at(i)); for (let i = 8; i < 15; i++) fix(8, n - 15 + i, at(i)); fix(8, n - 8, 1); }; form(0);
  if (v > 6) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25); const b = v << 12 | r; for (let i = 0; i < 18; i++) { const x = n - 11 + i % 3, y = i / 3 | 0; fix(x, y, b >>> i & 1); fix(y, x, b >>> i & 1); } }
  let i = 0; for (let r = n - 1; r >= 1; r -= 2) { if (r === 6) r = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = r - j, y = (r + 1 & 2) === 0 ? n - 1 - k : k; if (!F[y][x] && i < W.length * 8) { M[y][x] = W[i >> 3] >>> 7 - (i & 7) & 1; i++; } } }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2], flip = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && MASK[m](x, y) === 0) M[y][x] ^= 1; };
  /* 目の細かさの点数。小さいほど読みやすい */
  const cost = () => { let s = 0, dark = 0; for (let y = 0; y < n; y++) for (const T of [0, 1]) { let c = -1, L = 0; for (let x = 0; x < n; x++) { const b = T ? M[x][y] : M[y][x]; if (b === c) { if (++L === 5) s += 3; else if (L > 5) s++; } else { c = b; L = 1; } } } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += M[y][x]; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) s += 3; } return s + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10; };
  let best = 0, low = 1e9; for (let m = 0; m < 8; m++) { flip(m); form(m); const c = cost(); if (c < low) { low = c; best = m; } flip(m); } flip(best); form(best); return M;
}
function draw(c, text) { const M = make(text), n = M.length, q = 4, z = Math.max(2, Math.ceil(330 / (n + q * 2))), g = c.getContext('2d'); c.width = c.height = (n + q * 2) * z; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#15181c'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (M[y][x]) g.fillRect((x + q) * z, (y + q) * z, z, z); return n; }
return { make, draw };
})();
if (typeof module !== 'undefined') module.exports = QR;
