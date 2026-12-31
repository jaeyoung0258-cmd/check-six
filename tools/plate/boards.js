/* 칠판 세 장. 4096×2048 이 2.4m×1.2m */
const BW = 4096, BH = 2048;
const oval = (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, rot = 0, n = 28, wob = 0, r = rnd(5)) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, k = 1 + (r() - .5) * wob, x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; });
/* 덕수 낙서: 잠자리 */
function dragonfly(b, x, y, s, rot = -.35) { const R = (px, py) => [x + (px * Math.cos(rot) - py * Math.sin(rot)) * s, y + (px * Math.sin(rot) + py * Math.cos(rot)) * s], P = L => L.map(p => R(...p)), w = 9 * s ** .3, o = { press: .74 };
  line(b, P([[-52, 2], [-20, 0], [40, 3], [118, 10]]), w * 1.25, o); for (const [cx, cy, a] of [[-6, -62, 1.30], [-6, 62, -1.30], [24, -56, 1.02], [24, 58, -1.02]]) line(b, P(oval(cx + 8, cy, 60, 17, 0, 6.2, a, 24, .06, rnd(cx * 9 + cy))), w * .8, o); line(b, P(oval(-60, -10, 10, 9)), w, o); line(b, P(oval(-60, 12, 10, 9)), w, o); for (let i = 0; i < 5; i++) line(b, P([[40 + i * 15, -5 + i], [41 + i * 15, 10 + i]]), w * .55, o); }
/* 덕수 낙서: 감. 넓적한 몸은 주황 분필, 꼭지 잎 넷은 흰 분필 */
const RED = [255, 158, 92];
function gam(b, x, y, s) { const P = L => L.map(p => [x + p[0] * s, y + p[1] * s]), w = 11 * s ** .4, o = { press: .78, col: RED }, q = { press: .78 };
  line(b, P([[0, -48], [-40, -58], [-84, -42], [-104, -4], [-94, 38], [-58, 62], [0, 68], [58, 62], [94, 38], [104, -4], [84, -42], [40, -58], [0, -48]]), w * 1.1, o); line(b, P([[-82, 6], [-76, 28], [-56, 44]]), w * .7, o); line(b, P([[66, -30], [80, -8]]), w * .7, o);
  const leaf = (a, L_, W_) => { const c = Math.cos(a), n = Math.sin(a), g = (u, v) => [u * c - v * n, -38 + (u * n + v * c) * .74]; line(b, P([g(4, 0), g(L_ * .42, -W_), g(L_ * .86, -W_ * .55), g(L_, 0), g(L_ * .86, W_ * .55), g(L_ * .42, W_), g(4, 0)]), w * .85, q); }; leaf(Math.PI * .93, 62, 22); leaf(Math.PI * .07, 62, 22); leaf(Math.PI * .62, 50, 20); leaf(Math.PI * .38, 50, 20); line(b, P([[0, -44], [1, -66], [10, -80]]), w * 1.5, q); }
const row = (b, y, x0, x1, seed) => line(b, [[x0, y + 3], [(x0 + x1) / 2, y - 4], [x1, y + 2]], 5, { press: .50, a: .55, seed });
const BRO = { kr: 'Nanum Brush Script', jp: 'Yuji Boku' };
/* 형의 밑줄. 길게 긋고 끝을 되돌린다 */
const flick = (b, x0, x1, y) => line(b, [[x0, y + 14], [(x0 + x1) / 2, y + 4], [x1 - 80, y - 8], [x1, y - 14], [x1 + 14, y - 2], [x1 - 60, y + 22], [x1 - 420, y + 40]], 12, { press: .72 });
function daegu() {
  const b = slate(BW, BH, { base: [25, 29, 27], seed: 40, haze: 34 }), J = 'Yomogi', o = { press: .68, scale: 1.3, bold: 8 }; wipe(b, 11, .15, 5);
  write(b, '四月十八日', 620, 380, 176, J, { ...o, seed: 3 }); write(b, '空中戰鬪　寫眞銃', 1640, 384, 176, J, { ...o, seed: 4 }); row(b, 520, 560, 3560, 1);
  [['七', '咸本元燮', '助教', 690], ['三', '靑松德秀', '', 1000], ['五', '咸本元鎬', '', 1310]].forEach(([n, a, t, y], i) => { write(b, n, 680, y, 190, J, { ...o, seed: 20 + i }); write(b, a, 1010, y, 204, J, { ...o, seed: 30 + i, gap: 14 }); if (t) write(b, t, 1960, y + 14, 134, J, { ...o, bold: 6, seed: 40 + i }); write(b, '〇九〇〇', 2960, y, 160, J, { ...o, seed: 50 + i }); });
  dragonfly(b, 2150, 1000, 1.30); write(b, '速度ヲ捨テルナ', 2030, 1676, 232, BRO.jp, { press: .80, scale: 1.3, seed: 9, gap: 8, bold: 3 }); flick(b, 2060, 3640, 1816); return b;
}
function gangneung() {
  const b = slate(BW, BH, { base: [27, 35, 31], seed: 90, haze: 34 }), K = 'Nanum Pen Script', o = { press: .66, scale: 1.3, bold: 3 }; wipe(b, 11, .14, 31);
  write(b, '1월 12일', 620, 380, 260, K, { ...o, seed: 3 }); write(b, '승호리', 1560, 384, 260, K, { ...o, seed: 4 }); row(b, 540, 560, 3560, 1);
  const Y = [730, 1030, 1330, 1630]; [['1', '함원호'], ['2', ''], ['3', '오기택'], ['4', '남상철']].forEach(([n, a], i) => { write(b, n, 690, Y[i], 280, K, { ...o, seed: 20 + i }); if (a) write(b, a, 1040, Y[i], 290, K, { ...o, seed: 30 + i, gap: 10 }); write(b, '07:40', 2900, Y[i], 250, K, { ...o, seed: 50 + i }); });
  const G = cvs(BW, BH); write(G, '심덕수', 1040, Y[1], 290, K, { ...o, press: .62, seed: 31, gap: 10, dust: 2 }); const x = b.getContext('2d'); x.save(); x.filter = 'blur(5px)'; for (let i = 0; i < 26; i++) { x.globalAlpha = .030 * (1 - i / 30); x.drawImage(G, i * 13, Math.sin(i * .35) * 7); } x.globalAlpha = .13; x.filter = 'blur(1.5px)'; x.drawImage(G, 0, 0); x.restore();
  [[980, -40, 1800, -66, 150, 30], [1760, 6, 960, 40, 160, -34], [990, 74, 1860, 40, 150, 26], [1050, -8, 1980, 14, 190, 10]].forEach(([a, p, c, q, w, e], i) => rub(b, a, Y[1] + p, c, Y[1] + q, w, .30, 40 + i * 3, e)); gam(b, 2170, Y[1] + 6, 1.36); return b;
}
function andong() {
  const b = slate(BW, BH, { base: [26, 28, 28], seed: 150, haze: 34 }), K = 'Nanum Pen Script', o = { press: .64, scale: 1.3, bold: 3 }; wipe(b, 11, .15, 71);
  write(b, '12월 20일', 620, 350, 250, K, { ...o, seed: 3 }); write(b, '요격', 1600, 354, 250, K, { ...o, seed: 4 }); row(b, 500, 560, 3560, 1);
  const Y = [660, 910, 1160, 1410]; [['1', '함원섭'], ['2', '리길남'], ['3', '박춘일'], ['4', '최만복']].forEach(([n, a], i) => { write(b, n, 690, Y[i], 260, K, { ...o, seed: 20 + i }); write(b, a, 1040, Y[i], 270, K, { ...o, seed: 60 + i, gap: 10 }); write(b, '09:10', 2900, Y[i], 230, K, { ...o, seed: 70 + i }); });
  write(b, '속도를 버리지 마라', 2010, 1690, 330, BRO.kr, { press: .80, scale: 1.3, seed: 9, gap: 6, bold: 9 }); flick(b, 2040, 3640, 1836); return b;
}
function hands() { const b = slate(BW, 1500, { base: [26, 29, 28], seed: 12, haze: 30 }); ['Song Myung', 'East Sea Dokdo', 'Nanum Brush Script', 'Gowun Batang', 'Nanum Myeongjo'].forEach((f, i) => write(b, '속도를 버리지 마라', 300, 180 + i * 210, [226, 330, 300, 210, 220][i], f, { press: .80, scale: 1.3, seed: 9, bold: 3 })); ['Yuji Boku', 'Klee One', 'Zen Kurenaido'].forEach((f, i) => write(b, '速度ヲ捨テルナ', 2300, 180 + i * 260, 220, f, { press: .80, scale: 1.3, seed: 9, bold: 3 })); return b; }
const BOARDS = { daegu, gangneung, andong, hands };
