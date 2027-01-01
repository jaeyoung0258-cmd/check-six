'use strict';
/* ==================================================================
   光る画面と鏡。最近の機体のカラー表示器の頁、動く地図、窓枠の鏡、迎角の指示灯
   絵は小さな画布に毎秒8〜14回だけ描き直す。どの頁も、いまの戦いの状態をそのまま出す
   ================================================================== */
const GLOW = { w: '#e9f2ec', g: '#52ee80', c: '#5cd3ec', y: '#ffd04a', r: '#ff5a44', o: '#ff9a3c', d: 'rgba(160,190,196,.55)', k: '#05090b' };
const glowFont = (c, px, w = 600) => { c.font = `${w} ${px}px ${DIAL_FONT}`; };
const word_ = (c, t, x, y, px, col, al = 'center', w = 600) => { glowFont(c, px, w); c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x, y); };
/* 頁の枠。中だけに描き、原点を頁の中央に移す */
function pageIn(c, x, y, w, h, f, back = GLOW.k) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = back; c.fillRect(x, y, w, h); c.translate(x + w / 2, y + h / 2); f(); c.restore(); }

/* ---------- 動く地図 ----------
   まわり44kmの海と陸を、北を上にして小さな画布に描いておき、画面では回して貼る。自機が離れたら少しずつ描き直して差し替える */
const chart = { n: 112, span: 44000, cv: null, at: null, job: null };
function chartTick(me) {
  const q = chart, n = q.n, X = me.pos[0], Z = me.pos[2], st = q.span / n; if (!q.cv) { q.cv = document.createElement('canvas'); q.cv.width = q.cv.height = n; }
  if (!q.job && (!q.at || Math.hypot(X - q.at[0], Z - q.at[1]) > q.span * .12)) q.job = { x: X, z: Z, row: 0, img: q.cv.getContext('2d').createImageData(n, n) };
  const J = q.job; if (!J) return; const D = J.img.data, end = Math.min(n, J.row + (q.at ? 7 : 28));
  for (; J.row < end; J.row++) { let was = 0; for (let i = 0; i < n; i++) { const h = groundAt(J.x + (i + .5 - n / 2) * st, J.z + (J.row + .5 - n / 2) * st), k = (J.row * n + i) * 4, a = Math.min(1, h / 520), s = 1 + clamp((h - was) / 260, -.35, .45); was = h; if (h > 1) { D[k] = (46 + 78 * a) * s; D[k + 1] = (70 + 40 * a) * s; D[k + 2] = (42 + 26 * a) * s; } else { D[k] = 8; D[k + 1] = 30; D[k + 2] = 50; } D[k + 3] = 255; } }
  if (J.row === n) { q.cv.getContext('2d').putImageData(J.img, 0, 0); q.at = [J.x, J.z]; q.job = null; }
}

/* ---------- 頁 ---------- */
/* レーダーと地図の目盛り。2010~20년대 の맞대결は 40km から始まるので、遠い間だけ先まで映す */
const pitFar = (S, near) => !S.foe || S.foe.r < near * 1.05 ? near : S.foe.r < 21500 ? 24000 : 44000;
/* 上から見た戦場。機首が上。o.map: 地図を敷く  o.low: 自機の位置(下からの割合) */
function tacPage(c, x, y, w, h, S, me, L, o = 0) {
  pageIn(c, x, y, w, h, () => {
    const R = Math.min(w, h) * (o.r || .60), oy = h * (.5 - (o.low ?? .34)), near = S.foe ? S.foe.r : 9e9, want = near < 2300 ? 3000 : near < 5600 ? 7000 : pitFar(S, 14000); L.reach = !L.reach || want > L.reach * 1.2 || near < L.reach * .30 ? want : L.reach; const ppm = R / L.reach, u = Math.min(w, h) / 100; c.translate(0, oy);
    if (o.map !== 0) { chartTick(me); if (chart.at) { const st = chart.span / chart.n, k = st * ppm; c.save(); c.rotate(-S.head); c.scale(k, k); c.globalAlpha = .92; c.drawImage(chart.cv, (chart.at[0] - me.pos[0]) / st - chart.n / 2, (chart.at[1] - me.pos[2]) / st - chart.n / 2); c.restore(); } }
    c.lineWidth = Math.max(1, u * .8); c.strokeStyle = GLOW.d; for (const q of [.5, 1]) { c.beginPath(); c.arc(0, 0, R * q, 0, 7); c.stroke(); }
    const hd = S.head * 180 / PI; for (let a = 0; a < 360; a += 10) { const t = (a - hd) * PI / 180, s = Math.sin(t), k = -Math.cos(t), big = a % 30 === 0; if (k * R + oy > h * .5) continue; c.strokeStyle = GLOW.w; c.beginPath(); c.moveTo(s * R, k * R); c.lineTo(s * R * (big ? .93 : .965), k * R * (big ? .93 : .965)); c.stroke(); if (big) word_(c, { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[a] || a / 10, s * R * .86, k * R * .86, u * 6.2, a % 90 ? GLOW.w : GLOW.y); }
    word_(c, (L.reach / 1852).toFixed(L.reach < 5000 ? 1 : 0), R * .72, -R * .80, u * 6, GLOW.c);
    for (const e of fight.all) if (e !== me && e.alive) { const dx = e.pos[0] - me.pos[0], dz = e.pos[2] - me.pos[2], d = Math.hypot(dx, dz), a = Math.atan2(dx, -dz) - S.head, k = Math.min(d * ppm, R * 1.02), px = Math.sin(a) * k, py = -Math.cos(a) * k, b = Math.atan2(e.f[0], -e.f[2]) - S.head, foe = e.team !== me.team, col = foe ? GLOW.r : GLOW.g, z = u * (e === fight.foe ? 5.4 : 4.2);
      c.strokeStyle = c.fillStyle = col; c.lineWidth = u * 1.3; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(b) * z * 2.6, py - Math.cos(b) * z * 2.6); c.stroke(); c.beginPath(); if (foe) { c.moveTo(px, py - z); c.lineTo(px + z * .9, py + z * .7); c.lineTo(px - z * .9, py + z * .7); c.closePath(); } else c.arc(px, py, z * .7, 0, 7); c.fill(); if (e === fight.foe) { word_(c, Math.round(e.pos[1] * FT / 1000), px + z * 1.4, py + z * .9, u * 6, col, 'left'); } }
    for (const m of fight.missiles || []) if (m.tgt === me && clock % .24 < .14) { const dx = m.pos[0] - me.pos[0], dz = m.pos[2] - me.pos[2], a = Math.atan2(dx, -dz) - S.head, k = Math.min(Math.hypot(dx, dz) * ppm, R); c.fillStyle = GLOW.y; c.beginPath(); c.arc(Math.sin(a) * k, -Math.cos(a) * k, u * 3.2, 0, 7); c.fill(); }
    c.strokeStyle = GLOW.w; c.lineWidth = u * 1.5; c.beginPath(); c.moveTo(0, -u * 6); c.lineTo(0, u * 6); c.moveTo(-u * 6, 0); c.lineTo(u * 6, 0); c.moveTo(-u * 2.8, u * 5.4); c.lineTo(u * 2.8, u * 5.4); c.stroke();
    const ty = -h * .5 - oy + u * 6.5; c.fillStyle = 'rgba(4,8,10,.8)'; c.fillRect(-u * 9.5, ty - u * 4.8, u * 19, u * 9.6); word_(c, String(Math.round((hd % 360 + 360) % 360)).padStart(3, '0'), 0, ty + u * .3, u * 8.6, GLOW.w);
  });
}
/* 姿勢の頁。左に速度、右に高度 */
function adiPage(c, x, y, w, h, S, me, L, o = 0) {
  pageIn(c, x, y, w, h, () => {
    const u = Math.min(w, h) / 100, ppr = u * 118; c.save(); c.rotate(-S.roll); const y0 = S.pitch * ppr; c.fillStyle = '#2f78b8'; c.fillRect(-w, y0 - h * 4, w * 2, h * 4); c.fillStyle = '#6d4a2c'; c.fillRect(-w, y0, w * 2, h * 4); c.strokeStyle = '#fff'; c.lineWidth = u * 1.1; c.beginPath(); c.moveTo(-w, y0); c.lineTo(w, y0); c.stroke();
    for (let a = -80; a <= 80; a += 10) { if (!a) continue; const q = y0 - a * PI / 180 * ppr; if (Math.abs(q) > u * 52) continue; const l = a % 20 ? u * 9 : u * 17; c.beginPath(); c.moveTo(-l, q); c.lineTo(l, q); c.stroke(); if (a % 20 === 0) word_(c, Math.abs(a), l + u * 6, q, u * 6.4, '#fff'); } c.restore();
    c.strokeStyle = '#111'; c.lineWidth = u * 4.4; const W_ = () => { c.beginPath(); c.moveTo(-u * 26, 0); c.lineTo(-u * 10, 0); c.lineTo(-u * 5, u * 6); c.lineTo(0, 0); c.lineTo(u * 5, u * 6); c.lineTo(u * 10, 0); c.lineTo(u * 26, 0); c.stroke(); }; W_(); c.strokeStyle = GLOW.y; c.lineWidth = u * 2.2; W_();
    const tag = (t, X, Y, s, al, col = GLOW.w) => { glowFont(c, s); const k = c.measureText(t).width + u * 5; c.fillStyle = 'rgba(4,8,10,.78)'; c.fillRect(al === 'left' ? X : X - k, Y - s * .62, k, s * 1.24); word_(c, t, al === 'left' ? X + u * 2.5 : X - u * 2.5, Y + s * .04, s, col, al); }, s = u * (o.big || 9.5), X = w * .5 - u * 1.5;
    tag(Math.round(S.ias * KTS), -X, 0, s, 'left'); tag((Math.round(S.alt * FT / 10) * 10).toLocaleString('en-US'), X, 0, s, 'right'); tag(`M ${S.mach.toFixed(2)}`, -X, h * .5 - s, s * .78, 'left', GLOW.g); tag(`${S.g.toFixed(1)}G`, X, h * .5 - s, s * .78, 'right', S.g > 7 ? GLOW.o : GLOW.g);
  });
}
/* 機体を上から見た形。半分だけ持ち、左右に写す [部位, 点の列]。単位は頁の高さの百分の一 */
const PLAN = {
  f15: [['body', [[0, -44], [4, -34], [6, -18], [13, -12], [14, 30], [3, 33], [0, 33]]], ['wing', [[14, -9], [42, 14], [42, 20], [34, 24], [14, 22]]], ['tail', [[14, 26], [29, 38], [28, 43], [14, 39]]]],
  kf21: [['body', [[0, -43], [4, -32], [8, -16], [13, -8], [14, 30], [3, 34], [0, 34]]], ['wing', [[12, -12], [40, 12], [40, 18], [14, 22]]], ['tail', [[14, 25], [28, 36], [27, 42], [14, 38]]]],
  f35: [['body', [[0, -43], [4, -31], [8, -19], [10, -12], [10, 26], [5, 33], [0, 33]]], ['wing', [[10, -8], [29, 12], [29, 20], [10, 25]]], ['tail', [[9, 27], [20, 34], [20, 42], [9, 39]]]],
  t50: [['body', [[0, -44], [4, -30], [6, -14], [8, 0], [8, 32], [3, 36], [0, 36]]], ['wing', [[5, -18], [9, -6], [36, 12], [36, 18], [8, 20]]], ['tail', [[7, 26], [21, 35], [20, 41], [7, 38]]]],
  f16: [['body', [[0, -44], [4, -30], [6, -12], [8, 2], [8, 33], [3, 36], [0, 36]]], ['wing', [[6, -14], [9, -2], [34, 14], [34, 20], [8, 21]]], ['tail', [[8, 26], [20, 34], [19, 40], [8, 38]]]]
};
/* 兵装と機体の状態。壊れた部位は黄、赤に変わる */
function storePage(c, x, y, w, h, S, me, L, o = 0) {
  pageIn(c, x, y, w, h, () => {
    const u = Math.min(w, h) / 100, F = S.fit, tone = v => v > .7 ? GLOW.g : v > .3 ? GLOW.y : GLOW.r; c.save(); c.translate(0, u * (o.dy ?? 5)); const k = u * .92; c.lineWidth = u * 1.1; c.lineJoin = 'round';
    for (const [part, L_] of PLAN[o.plan || 'f16']) for (const g of [-1, 1]) { const v = part === 'body' ? F.engine : part === 'tail' ? F.tail : g < 0 ? F.wingL : F.wingR; c.beginPath(); L_.forEach(([a, b], i) => i ? c.lineTo(g * a * k, b * k) : c.moveTo(g * a * k, b * k)); c.strokeStyle = tone(v); if (v < .7) { c.fillStyle = v > .3 ? 'rgba(255,208,74,.35)' : 'rgba(255,90,68,.45)'; c.fill(); } c.stroke(); }
    const A = me.msl, n = A ? A.n : 0, st = [[-1, 1.0], [1, 1.0], [-1, .72], [1, .72], [-1, .46], [1, .46]]; for (let i = 0; i < Math.max(n, 2) && i < 6; i++) { const [g, f] = st[i], X = g * 40 * k * f, Y = 14 * k * f + u * 1; c.strokeStyle = i < n ? A.on && !i ? GLOW.y : GLOW.w : 'rgba(150,170,175,.35)'; c.lineWidth = u * 1.6; c.beginPath(); c.moveTo(X, Y - u * 7); c.lineTo(X, Y + u * 5); c.moveTo(X - u * 2, Y + u * 5); c.lineTo(X + u * 2, Y + u * 5); c.stroke(); } c.restore();
    word_(c, me.ammo, 0, -h * .5 + u * 9, u * 11, me.ammo / me.p.ammo < .2 ? GLOW.o : GLOW.w); word_(c, 'GUN', -u * 20, -h * .5 + u * 9.5, u * 6.5, GLOW.c); if (A) { word_(c, `${A.K.name} ${n}`, -w * .5 + u * 4, h * .5 - u * 7, u * 7.4, n ? GLOW.w : GLOW.d, 'left'); word_(c, `FLR ${me.flares}`, w * .5 - u * 4, h * .5 - u * 7, u * 7.4, GLOW.w, 'right'); } word_(c, fight.hot ? 'ARM' : 'SAFE', w * .5 - u * 4, -h * .5 + u * 9, u * 7.4, fight.hot ? GLOW.o : GLOW.g, 'right');
  });
}
/* 前方のレーダー。横が方位、縦が距離 */
function rdrPage(c, x, y, w, h, S, me, L, o = 0) {
  pageIn(c, x, y, w, h, () => {
    const u = Math.min(w, h) / 100, A = 1.05, X = a => clamp(a / A, -1, 1) * w * .42, top = -h * .40, bot = h * .42, far = pitFar(S, 12000), Y = r => lerp(bot, top, clamp(r / far, 0, 1)), col = o.col || GLOW.g; c.strokeStyle = 'rgba(120,200,150,.38)'; c.lineWidth = u * .7; c.beginPath(); for (const q of [-.5, 0, .5]) { c.moveTo(q * w * .84, top); c.lineTo(q * w * .84, bot); } for (const q of [.25, .5, .75]) { c.moveTo(-w * .42, lerp(bot, top, q)); c.lineTo(w * .42, lerp(bot, top, q)); } c.stroke(); c.strokeRect(-w * .42, top, w * .84, bot - top);
    c.save(); c.rotate(-S.roll); c.strokeStyle = col; c.lineWidth = u * 1.1; const y0 = clamp(S.pitch * u * 60, -u * 34, u * 34); c.beginPath(); c.moveTo(-u * 26, y0); c.lineTo(-u * 8, y0); c.moveTo(u * 8, y0); c.lineTo(u * 26, y0); c.stroke(); c.restore();
    const sw = Math.sin(clock * 3.4) * w * .42; c.fillStyle = 'rgba(120,255,160,.22)'; c.fillRect(sw - u * .8, top, u * 1.6, bot - top); for (const e of [S.foe, ...(S.foes || [])]) if (e && Math.abs(e.az) < A) { const main = e === S.foe; c.fillStyle = main ? GLOW.w : col; const a = X(e.az), b = Y(e.r); c.fillRect(a - u * 3, b - u * 2, u * 6, u * 4); if (main) { c.strokeStyle = GLOW.w; c.lineWidth = u; c.beginPath(); c.arc(a, b, u * 6, 0, 7); c.stroke(); } }
    word_(c, 'A-A', -w * .40, -h * .5 + u * 5.5, u * 6.4, GLOW.c, 'left'); word_(c, 'HI', 0, -h * .5 + u * 5.5, u * 6.4, col); word_(c, S.foe && Math.abs(S.foe.az) < A ? `${(S.foe.r / 1852).toFixed(1)}` : '--', w * .40, -h * .5 + u * 5.5, u * 6.4, GLOW.w, 'right'); word_(c, `${Math.round(S.ias * KTS)}`, -w * .40, h * .5 - u * 4.5, u * 6.4, col, 'left'); word_(c, `${(S.alt * FT / 1000).toFixed(1)}`, w * .40, h * .5 - u * 4.5, u * 6.4, col, 'right');
  });
}
/* 発動機。2基なら2列。弧が回転数、下に温度と燃料の流れ */
function engPage(c, x, y, w, h, S, me, L, o = 0) {
  pageIn(c, x, y, w, h, () => {
    const u = Math.min(w, h) / 100, n = o.n || 2, col = S.engine < .35 ? GLOW.r : S.engine < .7 ? GLOW.y : GLOW.g, r = Math.min(h * .27, w / n * .34); for (let i = 0; i < n; i++) { const X = n > 1 ? (i - .5) * w * .5 : 0, v = clamp((S.rpm - i * .4) / 110, 0, 1), Y = -h * .14, a0 = PI * .75, a1 = a0 + PI * 1.35; c.strokeStyle = 'rgba(150,175,180,.35)'; c.lineWidth = r * .20; c.beginPath(); c.arc(X, Y, r, a0, a1); c.stroke(); c.strokeStyle = S.power > .9 && me.p.engine === 'ab' ? GLOW.o : col; c.beginPath(); c.arc(X, Y, r, a0, lerp(a0, a1, v)); c.stroke(); word_(c, Math.round(S.rpm - i * .4), X, Y, r * .74, GLOW.w); word_(c, Math.round((S.engine < .35 ? 880 : 420) + 340 * S.power - i * 4), X, h * .24, r * .54, col); word_(c, (.8 + 7.2 * S.power * S.power).toFixed(1), X, h * .39, r * .54, GLOW.w); }
    if (n > 1) for (const [t, v] of [['RPM', -.14], ['FTIT', .24], ['FF', .39]]) word_(c, t, 0, h * v, r * .38, GLOW.c);
  });
}

/* ---------- 画面を置く ---------- */
/* 1枚の画面に頁を並べる。pages = [[関数, 左, 上, 幅, 高さ(割合), 設定], …] */
function glowAt(K, u, v, z, w, h, px, pages, o = 0) { screenAt(K, u, v, z, w, h, px, (c, S, me, L) => { const a = c.canvas.width, d = c.canvas.height; for (const [f, x, y, p, q, s] of pages) f(c, Math.round(x * a), Math.round(y * d), Math.round(p * a), Math.round(q * d), S, me, L, s || 0); }, { every: o.every || .11, gain: o.gain || 1.15 }); }
/* 押しボタンに囲まれた四角い表示器。s = 画面の一辺 */
function bezelAt(K, u, v, s, pages, o = 0) {
  const { b } = K, k = s / .112, f = .164 * k, e = .0715 * k; ink(b, o.ink || [0x1b1d1f, .55, .05, .35]); b.box(u, v, .009, f, f, .018, { b: .005 }); ink(b, 'black'); b.box(u, v, .0185, .122 * k, .122 * k, .003, { no: 'z' }); glowAt(K, u, v, .0204, s, s, o.px || 256, pages, o);
  ink(b, o.key || [0x55595c, .5, 0, .2]); for (let i = -2; i < 3; i++) for (const g of [-1, 1]) { b.box(u + i * .0215 * k, v + g * e, .020, .0125 * k, .0085 * k, .007, { b: .0013, no: 'z' }); b.box(u + g * e, v + i * .0215 * k, .020, .0085 * k, .0125 * k, .007, { b: .0013, no: 'z' }); } if (pq === 1) { ink(b, 'bake'); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(u + x * e, v + y * e, .021, .010 * k, .010 * k, .008, { b: .0013, no: 'z' }); }
}

/* ---------- 鏡 ----------
   空と地平線、後ろにいる機体を小さく描く。n は鏡の向き、az, el は映る方向(真後ろからのずれ。右と上が+)、fw は左右に見える幅(rad)。敵が撃つと、その光も映る */
const REAR = { noon: ['#5f93cb', '#c3d8e6', '#7fa6b6', '#357a94'], late: ['#5a83b4', '#dccaa8', '#9c9c90', '#3d6876'], dusk: ['#27304a', '#8a5638', '#4a3a3c', '#161f2e'], night: ['#0b1424', '#1a2940', '#121c2b', '#080d15'] };
function mirrorAt(K, x, y, z, w, h, o = 0) {
  const g = Math.sign(z), yw = o.yaw ?? -g * .34, tp = o.tip ?? .12, n = norm([-Math.cos(yw) * Math.cos(tp), -Math.sin(tp), Math.sin(yw) * Math.cos(tp)]), v = norm(sub(UP, mul(n, n[1]))), u = cross(v, n), az = o.az ?? g * .16, el = o.el ?? .02, fw = o.fw || .56; const { b } = K;
  b.on([x, y, z], u, v, () => {
    ink(b, o.ink || 'black'); b.box(0, 0, -.008, w + .012, h + .012, .014, { b: .003 }); ink(b, 'rubber'); b.box(0, 0, .0004, w + .003, h + .003, .0024, { no: 'z' });
    screenAt(K, 0, 0, .0018, w, h, o.px || 144, (c, S, me) => {
      const W_ = c.canvas.width, H_ = c.canvas.height, ppr = W_ / fw, X0 = W_ / 2 - az * ppr, Y0 = H_ / 2 + el * ppr, C = REAR[prefs.hour] || REAR.noon, q = vis(me), big = (W_ + H_) * 1.6; c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.translate(X0, Y0); c.rotate(-S.roll); const y0 = -S.pitch * ppr, sky = c.createLinearGradient(0, y0 - ppr * .5, 0, y0), sea = c.createLinearGradient(0, y0, 0, y0 + ppr * .35); sky.addColorStop(0, C[0]); sky.addColorStop(1, C[1]); sea.addColorStop(0, C[2]); sea.addColorStop(1, C[3]); c.fillStyle = sky; c.fillRect(-big, y0 - big, big * 2, big); c.fillStyle = sea; c.fillRect(-big, y0, big * 2, big); c.restore();
      for (const e of fight.all) { if (e === me || e.sunk) continue; const d = sub(e.pos, me.pos), a = -dot(d, q.n), r = len(d); if (a < r * .2) continue; const X = X0 + Math.atan2(dot(d, q.r), a) * ppr, Y = Y0 - Math.atan2(dot(d, q.u), a) * ppr, s = Math.max(W_ * .045, e.p.b / r * ppr * 1.7);      // 小さな鏡でも見つけられるよう、本来より大きめに描く
         if (X < -s || X > W_ + s || Y < -s || Y > H_ + s) continue; const er = cross(e.nose, e.u), t = Math.atan2(dot(er, q.u), dot(er, q.r)); c.save(); c.translate(X, Y); c.rotate(-t); c.strokeStyle = c.fillStyle = e.team !== me.team ? '#1a1412' : '#26323a'; c.lineWidth = Math.max(1.2, s * .07); c.beginPath(); c.moveTo(-s / 2, 0); c.lineTo(s / 2, 0); c.moveTo(0, 0); c.lineTo(0, -s * .26 * (dot(e.u, q.u) < 0 ? -1 : 1) * Math.sign(Math.cos(t) || 1)); c.stroke(); c.beginPath(); c.arc(0, 0, Math.max(1.1, s * .10), 0, 7); c.fill(); if (e.fire || !e.alive) { c.fillStyle = '#ff9a3c'; c.beginPath(); c.arc(0, 0, s * .16, 0, 7); c.fill(); } if (e.firing && Math.random() < .7) { c.fillStyle = '#fff2b8'; c.beginPath(); c.arc(0, 0, Math.max(2, s * .2), 0, 7); c.fill(); } c.restore(); }
      for (const m of fight.missiles || []) if (m.tgt === me) { const d = sub(m.pos, me.pos), a = -dot(d, q.n); if (a <= 0) continue; const X = X0 + Math.atan2(dot(d, q.r), a) * ppr, Y = Y0 - Math.atan2(dot(d, q.u), a) * ppr; c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(X, Y, W_ * .022, 0, 7); c.fill(); }
      if (o.fin) { c.fillStyle = o.finInk || '#3a4238'; for (const [f0, wd, up] of o.fin) { c.beginPath(); c.moveTo(X0 + (f0 - wd) * ppr, H_ + 2); c.lineTo(X0 + (f0 - wd * .55) * ppr, Y0 - up * ppr); c.lineTo(X0 + (f0 + wd * .55) * ppr, Y0 - up * ppr); c.lineTo(X0 + (f0 + wd) * ppr, H_ + 2); c.closePath(); c.fill(); } }
      const s = c.createLinearGradient(0, 0, W_, H_); s.addColorStop(0, 'rgba(255,255,255,.16)'); s.addColorStop(.35, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(0,10,20,.30)'); c.fillStyle = s; c.fillRect(0, 0, W_, H_); c.strokeStyle = 'rgba(8,10,12,.75)'; c.lineWidth = W_ * .03; c.strokeRect(0, 0, W_, H_);
    }, { every: .075, gain: o.gain || .78, dusk: 1 });
  });
}

/* ---------- 小物 ---------- */
/* 迎角の指示灯。上の V は迎角が大きすぎ、丸はちょうど良い引き、下の逆 V は余裕 */
function indexerAt(K, p, yaw = 0, o = 0) {
  const { b, art } = K, c_ = Math.cos(yaw), s_ = Math.sin(yaw), k = o.k || 1; b.on(p, [s_, 0, c_], [0, 1, 0], () => { ink(b, 'black'); b.box(0, 0, -.012 * k, .026 * k, .070 * k, .026 * k, { b: .003 }); const sign = (v, key, lamp, draw) => { const uv = art.put(40, 40, (c, a) => { c.fillStyle = '#0d0e0e'; c.fillRect(0, 0, a, a); c.lineWidth = a * .15; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); draw(c, a); c.stroke(); }, key); b.ink([0x6a6a6a, .3, .4, 0], K.lamp(lamp)); b.rect(0, v * k, .0016 * k, .0195 * k, .0195 * k, uv, 0); };
    sign(.0215, 'ixH', 'aoaH', (c, a) => { c.strokeStyle = '#ff6a50'; c.moveTo(a * .2, a * .3); c.lineTo(a * .5, a * .72); c.lineTo(a * .8, a * .3); }); sign(0, 'ixO', 'aoaO', (c, a) => { c.strokeStyle = '#6af08a'; c.arc(a / 2, a / 2, a * .27, 0, 7); }); sign(-.0215, 'ixL', 'aoaL', (c, a) => { c.strokeStyle = '#ffd24a'; c.moveTo(a * .2, a * .7); c.lineTo(a * .5, a * .28); c.lineTo(a * .8, a * .7); }); });
}
/* ガラスの板の細い縁。直前に置いた反射ガラスの周りに回す */
function paneRim(K, r = .0022, col = 'black') { const { b } = K, p = K.pane[K.pane.length - 1], a = p.w / 2, c = p.h / 2, q = Math.min(p.r, a, c), L = []; for (const [x, y, k] of [[a - q, c - q, 0], [-a + q, c - q, 1], [-a + q, -c + q, 2], [a - q, -c + q, 3]]) for (let i = 0; i < 5; i++) { const t = (k + i / 4) * PI / 2; L.push([x + Math.cos(t) * q, y + Math.sin(t) * q, 0]); } L.push(L[0]); ink(b, col); b.on([p.x, p.y, 0], [0, 0, 1], [Math.sin(p.t), Math.cos(p.t), 0], () => b.tube(L, r, 6, { cap: 0 })); }
/* 掛かっている力や向きを、曲がった線の列で出す四角い液晶。lines(S, me) → 文字の列 */
function lcdAt(K, u, v, z, w, h, lines, o = 0) { screenAt(K, u, v, z, w, h, o.px || 200, (c, S, me, L) => { const a = c.canvas.width, d = c.canvas.height, T = lines(S, me, L), n = T.length; c.fillStyle = o.bg || '#040a06'; c.fillRect(0, 0, a, d); c.textBaseline = 'middle'; T.forEach((t, i) => { const y = d * (i + .5) / n, s = d / n * (o.fs || .74); c.font = `600 ${s}px ${o.mono === 0 ? DIAL_FONT : '"Share Tech Mono", Consolas, "Courier New", monospace'}`; c.fillStyle = o.col || '#78f59c'; if (Array.isArray(t)) { c.textAlign = 'left'; c.fillText(t[0], a * .03, y, a * .5); c.textAlign = 'right'; c.fillText(t[1], a * .97, y, a * .5); } else { c.textAlign = 'center'; c.fillText(t, a / 2, y, a * .96); } }); }, { every: o.every || .2, gain: o.gain || 1.15 }); }
