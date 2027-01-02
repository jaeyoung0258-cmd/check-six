'use strict';
/* ==================================================================
   画面に重ねる計器と印(2D)。速度は実機の計器と同じ指示対気速度(IAS)
   ================================================================== */
const HOME_ = LANG === 'ja' ? '"Hiragino Sans", "Yu Gothic UI", "Noto Sans JP", sans-serif' : '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';      // 端末にある書体。自前の書体に無い字(人が付けた名前)に使う
const NUM = `"Six Num", "Six Text", "Roboto Condensed", ${HOME_}`;           // 書体は tools/fonts.py で作る
const KR = `"Six Text", ${HOME_}`;
const HUD = '"Six Hud", "Six Num", "Six Text", monospace';      // 計器の数字と記号。エアバスの操縦席の表示装置のために作られた B612
const BIG = `"Six Lat", "Six Title", "Six Text", ${HOME_}`;
const RED = '#ff4a52', INK = '#f2fff4', GOLD = '#ffc83a', GREEN = '#7dffa0', DIM = 'rgba(4,14,32,.42)';
const iasOf = (V, h) => V * Math.sqrt(density(h) / 1.225);                                   // 真対気速度 → 指示対気速度
/* 単位。prefs.unit = 'km' | 'kt'。操縦席にいる間は、その機体の計器と同じ単位にそろえる。前方の表示と、相手の札や字とで単位が食い違わないように */
const seatU = () => typeof cam !== 'undefined' && cam.pit > .5 && fight?.me ? LOOK[fight.me.type]?.pit?.unit : null, inFt = () => { const u = seatU(); return u ? u.a > 1 : prefs.unit === 'kt'; };
const U = {
  k: () => { const u = seatU(); return u ? 3.6 * u.k : prefs.unit === 'kt' ? 1.94384 : 3.6; }, name: () => { const u = seatU(); return u ? u === MPH ? 'mph' : u === KT ? 'kt' : 'km/h' : prefs.unit === 'kt' ? 'kt' : 'km/h'; },
  num: (V, h = 0) => Math.round(iasOf(V, h) * U.k() / 10) * 10, spd: (V, h = 0) => U.num(V, h) + U.name(),
  alt: m => inFt() ? (Math.round(m * 3.28084 / 100) * 100).toLocaleString('en-US') + 'ft' : (Math.round(m / 50) * 50).toLocaleString('en-US') + 'm',
  more: m => inFt() ? (Math.ceil(m * 3.28084 / 50) * 50).toLocaleString('en-US') + 'ft' : (Math.ceil(m / 10) * 10).toLocaleString('en-US') + 'm',      // あとどれだけ上がるか。切り上げる
  high: m => inFt() ? Math.round(m * 3.28084 / 10) * 10 : Math.round(m / 10) * 10, unitH: () => inFt() ? 'ft' : 'm',
  dist: d => inFt() ? (d < 1852 ? `${Math.round(d * 3.28084 / 50) * 50}ft` : `${(d / 1852).toFixed(1)}nm`) : d < 1000 ? `${Math.round(d / 10) * 10}m` : `${(d / 1000).toFixed(1)}km`
};

/* 字の下に敷く、ぼけた影。縁取りだと字が太って見えるので、外へ行くほど薄くなる影を字ごとに1度だけ描いておき、毎コマはそれを貼る
   FALL: 字の縁からの距離(字の大きさに対する割合)と、そこでの濃さ */
const HALO = (() => {
  const Z = 32, P = 15, TALL = 68, S = 1024, MOST = LANG === 'ja' ? 6 : 4, FALL = [[.40, .02], [.34, .05], [.28, .11], [.22, .19], [.17, .28], [.12, .38], [.08, .47], [.045, .56]], M = new Map(), sheets = []; let x = null, px = 0, py = 0, left = null;
  /* 紙は足りなくなったら足す(漢字の多い日本語は多めに)。使い切った時と、書体が届いた時は、初めから作り直す */
  const sheet = () => { const c = document.createElement('canvas'); c.width = c.height = S; x = c.getContext('2d'); x.textBaseline = 'middle'; x.lineJoin = 'round'; px = py = 0; sheets.push(c); };
  const wipe = () => { M.clear(); left = null; sheets.length = x = 0; };
  function cell(L, face, ch) {
    if (!x) sheet(); x.font = face; const a = x.measureText(ch).width, w = Math.ceil(a) + P * 2; if (px + w > S) { px = 0; py += TALL; } if (py + TALL > S) { if (sheets.length >= MOST) { wipe(); return null; } sheet(); x.font = face; }
    let was = 0; for (const [r, t] of FALL) { x.lineWidth = r * 2 * Z; x.strokeStyle = `rgba(4,14,32,${1 - (1 - t) / (1 - was)})`; x.strokeText(ch, px + P, py + TALL / 2 + 1); was = t; } const q = { c: sheets[sheets.length - 1], x: px, y: py, w, a }; px += w; L.set(ch, q); return q;
  }
  /* face: 32px の書体の指定  al: 揃え  k: 32px に対する大きさ */
  function lay(face, s, X, Y, k, al) {
    let L = M.get(face); if (!L) M.set(face, L = new Map()); let w = 0; const Q = []; for (const ch of s) { const q = L.get(ch) || cell(L, face, ch); if (!q) return; Q.push(q); w += q.a; } let at = al === 'left' ? X : al === 'right' ? X - w * k : X - w * k / 2;
    for (let i = 0; i < Q.length; i++) { const q = Q[i]; if (q.a > 0 && s[i] !== ' ') g.drawImage(q.c, q.x, q.y, q.w, TALL, at - P * k, Y - TALL / 2 * k, q.w * k, TALL * k); at += q.a * k; }
  }
  /* 戦いでよく出る字。表紙や幕の間に作っておく。撃墜の瞬間にまとめて作ると、そこで画面が引っ掛かる。n 字まで作り、まだあれば true */
  const OFTEN = [[`700 32px ${HUD}`, $t('hud_often_1')], [`400 32px ${HUD}`, $t('hud_often_2')], [`600 32px ${KR}`, $t('hud_often_3')], [`700 32px ${KR}`, $t('hud_often_4')]];
  function warm(n) { left ||= OFTEN.flatMap(([f, s]) => [...s].map(ch => [f, ch])); if (!left.length) return false; while (n > 0 && left?.length) { const [f, ch] = left.shift(); let L = M.get(f); if (!L) M.set(f, L = new Map()); if (!L.has(ch)) { cell(L, f, ch); n--; } } return true; }
  document.fonts?.addEventListener?.('loadingdone', wipe); return { lay, wipe, warm, Z };
})();
/* 計器の字。書体を指定しなければ HUD。o.b 太字  o.h 0 なら影を敷かない */
function text(s, x, y, size, o = {}) {
  s = tidy(String(s)); const hud = !o.f || o.f === NUM; if (hud) size *= .8; size = Math.max(11, size); const w = hud ? o.b || size > 15 ? 700 : 400 : Math.min(o.w || 600, 700), f = hud ? HUD : o.f, a = o.a || 'center'; if (o.h !== 0) HALO.lay(`${w} 32px ${f}`, s, x, y, size / 32, a);
  g.font = `${w} ${size}px ${f}`; g.textAlign = a; g.textBaseline = 'middle'; g.fillStyle = o.c || INK; g.fillText(s, x, y);
}
const HUD_ = undefined, LEAN = 0, BLU = '#0c2f6e', REDD = '#e4263a', SHADE = 'rgba(5,16,42,.62)';      // 板も字もまっすぐ。紺は味方、赤は敵
/* 見出し。大きさは、字を太らせずに間を空けて見せる。o.c 色  o.a 揃え  o.w 収める幅  o.f 書体。使った大きさを返す。d に赤を渡した言葉は、敵の側の知らせ */
function big(s, x, y, size, o = {}) {
  s = tidy(s); size *= .62; const f = o.f || (/^[\x20-\x60\x7b-\x7e]+$/.test(s) ? HUD : KR); g.font = `700 ${size}px ${f}`; if (o.w) { const w = g.measureText(s).width; if (w > o.w) g.font = `700 ${size *= o.w / w}px ${f}`; } g.textAlign = o.a || 'center'; g.textBaseline = 'middle';
  HALO.lay(`700 32px ${f}`, s, x, y, size / 32, o.a || 'center');
  g.fillStyle = o.d === REDD && (o.c || '#fff') === '#fff' ? '#ff6a72' : (o.c || '#fff') === '#fff' ? INK : o.c; g.fillText(s, x, y); return size;
}
/* 斜めの板に載せた短い知らせ。o.bg 板の色  o.c 字の色  o.big 見出しの書体 */
function board_(x0, x1, y, h, c) { const k = h / 2 * LEAN; g.fillStyle = c; g.beginPath(); g.moveTo(x0 + k, y - h / 2); g.lineTo(x1 + k, y - h / 2); g.lineTo(x1 - k, y + h / 2); g.lineTo(x0 - k, y + h / 2); g.closePath(); g.fill(); }
function plate(s, x, y, size, o = {}) {       // 短い知らせ。薄い板の左に、色の線を1本だけ立てる
  s = tidy(s); size *= .94; g.font = `600 ${size}px ${KR}`; const w = g.measureText(s).width, pad = size * .72, h = size * 1.72, x0 = o.a === 'left' ? x + pad : o.a === 'right' ? x - w - pad : x - w / 2, solid = o.bg === GOLD || o.bg === '#fff';
  board_(x0 - pad, x0 + w + pad, y, h, solid ? o.bg : 'rgba(6,16,34,.52)'); if (!solid) board_(x0 - pad, x0 - pad + 2.5, y, h, o.bg && o.bg !== SHADE ? '#ff4a52' : o.c && o.c !== '#fff' ? o.c : INK); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = solid ? '#0a1730' : (o.c || INK) === '#fff' ? INK : o.c || INK; g.fillText(s, x0, y + size * .05); return h;
}
/* 危険は赤い板、それ以外は紺の板 */
const NOWC = '#ffd45e', alarm = c => c === '#ff8a96' || c === '#ffb3bb' || c === NOWC;      // NOWC: フレアのまき時
/* 長い知らせは、狭い画面では2行に分ける。文の切れ目、なければ真ん中に近い空白で折る。空白のない日本語は、句読点の後か、ひらがなからほかの字に替わる所 */
function foldAt(s) { const mid = s.length / 2; let at = -1, top = 1e9; for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i], mark = /[.,。、！？]/.test(a), ja = LANG === 'ja' && (mark || /[ぁ-ん]/.test(a) && !/[ぁ-んー。、！？）」]/.test(b)); if (b !== ' ' && !ja) continue; const v = Math.abs(i - mid) - (mark ? 4 : 0); if (v < top) { top = v; at = i; } } return at; }
function lines2(s, x, y, size, o) {
  s = tidy(s); g.font = `700 ${size}px ${KR}`; const P = o.c === NOWC ? { bg: GOLD } : { bg: alarm(o.c) ? REDD : SHADE, c: alarm(o.c) ? '#fff' : o.c }, room = W - 20 - size * 1.7, w = g.measureText(s).width; if (w < room) return plate(s, x, y, size, P); const at = foldAt(s);
  if (at < 0) return plate(s, x, y, size * room / w, P); const L = [s.slice(0, at), s.slice(at).trimStart()], z = Math.min(size, size * room / Math.max(...L.map(q => g.measureText(q).width))); L.forEach((q, i) => plate(q, x - i * z * 1.75 * LEAN, y + i * z * 1.75, z, P));
}
const clockOf = (me, dir) => { const f = horiz(me.f), r = cross(f, UP), h = Math.round(Math.atan2(dot(dir, r), dot(dir, f)) / (PI / 6)); return (h + 12) % 12 || 12; };
const line = (a, b, c, d, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
const arcAt = (x, y, r, a, b, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
const wordy = k => k.length > 1 && !/^[\x21-\x7e]+$/.test(k);      // キーの名前が計器の書体に無い字を含むか
/* キーの案内。[キー, 言葉] を、キーの形の枠と字で横に並べる。入りきらない時は2段に折る */
function keyRow(L, y, z = 14) {
  const cap = k => { g.font = `400 ${z * .88}px ${HUD}`; if (wordy(k)) g.font = `600 ${z * .9}px ${KR}`; return Math.max(z * 1.55, g.measureText(k).width + z * .8); }, Q = L.map(([k, s]) => { const a = cap(k); g.font = `600 ${z}px ${KR}`; return [k, s, a, s ? g.measureText(s).width + 6 : 0]; }), gap = z * 1.15, wide = R => R.reduce((n, q) => n + q[2] + q[3] + (q[1] ? gap : 4), -gap), rows = wide(Q) < W - 60 ? [Q] : [Q.slice(0, Math.ceil(Q.length / 2)), Q.slice(Math.ceil(Q.length / 2))];
  rows.forEach((R, i) => { let x = W / 2 - wide(R) / 2; const yy = y - (rows.length - 1 - i) * z * 2; for (const [k, s, a, b] of R) { g.beginPath(); g.roundRect ? g.roundRect(x, yy - z * .78, a, z * 1.56, 3) : g.rect(x, yy - z * .78, a, z * 1.56); g.fillStyle = 'rgba(6,16,34,.58)'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(242,255,244,.55)'; g.stroke(); const kr = wordy(k); text(k, x + a / 2, yy + .5, kr ? z * .9 : z * 1.1, { f: kr ? KR : undefined, h: 0 }); if (s) text(s, x + a + 6, yy, z, { a: 'left', f: KR }); x += a + b + (s ? gap : 4); } });
}
let hitMark = 0, note = null, sayBox = null, foeTagBox = null, foeTagWas = null, boardBox = null, shootY = null;      // sayBox: 上の知らせが出ている所。相手の札が避ける  foeTagWas: 1コマ前の相手の札。それより先に置く僚機の名前が避ける

const gaugeR = () => clamp(Math.min(W * .235, H * .345), 88, 290);
const flat_ = () => touch && !slimW() && H < 480;      // 横にした電話。左右の端は親指の物なので、計器は内側に寄せる
const tapeX = () => slimW() ? W / 2 - 44 : flat_() ? clamp(gaugeR() + (H < 380 ? 4 : 18), 108, Math.max(108, W / 2 - 165)) : clamp(gaugeR() + (H < 480 ? 18 : 44), 130, 360), tapeH = () => clamp(H * .108, H < 350 ? 42 : 50, 108);      // 目盛りの線までの距離と、上下の長さ
const keysOn = () => fight.t < 8 && !fight.run?.no && !touch && H > 420 && !(hint.id && hint.since > .2 && !fight.me.move && !fight.drill?.D?.wait), keysY = () => H - (prefs.tips || fight.drill ? 56 : 26);      // 始めの数秒だけ、キーの案内を出す
/* 縦の目盛り。値が動くと目盛りの方が流れ、いまの値は枠の中に出す(実機の前方表示装置と同じ)
   side: -1 左 1 右  v: いまの値  k: 1px あたりの量  step: 細かい目盛り  every: 数字を添える間隔  o.band [下, 上, 色]の帯  o.lead この先5秒の変化  o.bug [値, 色]の印 */
function tape(side, v, k, step, every, name, show, o) {
  const x = CX + side * tapeX(), y = CY, h = tapeH(), slim = slimW(), Y = q => y - (q - v) / k, big_ = !slim && H > 560, z = big_ ? 13 : 10.5, T = [];
  g.save(); g.beginPath(); g.rect(side < 0 ? 0 : x - 14, y - h - 1, side < 0 ? x + 14 : W - x + 14, h * 2 + 2); g.clip(); g.lineCap = 'butt';
  for (const [a, b, c] of o.band || []) { const y0 = clamp(Y(b), y - h, y + h), y1 = clamp(Y(a), y - h, y + h); if (y1 > y0) { g.fillStyle = c; g.fillRect(x - (side < 0 ? 0 : 4), y0, 4, y1 - y0); } }
  g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y + h); for (let q = Math.ceil((v - h * k) / step) * step; q <= v + h * k; q += step) { if (o.min !== undefined && q < o.min) continue; const m = Math.abs(q / every - Math.round(q / every)) < 1e-6, yy = Y(q); g.moveTo(x, yy); g.lineTo(x + side * (m ? 9 : 5), yy); if (m && Math.abs(yy - y) > (big_ ? 21 : 16) && Math.abs(yy - y) < h - 3) T.push([q, yy]); }
  g.lineWidth = 3; g.strokeStyle = 'rgba(4,14,32,.28)'; g.stroke(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(242,255,244,.85)'; g.stroke();
  for (const [q, yy] of T) text(name(q), x + side * 13, yy, z / .8, { a: side < 0 ? 'right' : 'left' });
  if (o.bug) { const yy = clamp(Y(o.bug[0]), y - h + 5, y + h - 5); g.fillStyle = o.bug[1]; g.strokeStyle = DIM; g.lineWidth = 2; g.beginPath(); g.moveTo(x - side, yy); g.lineTo(x - side * 9, yy - 5); g.lineTo(x - side * 9, yy + 5); g.closePath(); g.stroke(); g.fill(); }
  if (o.lead) { const yy = clamp(Y(v + o.lead), y - h + 2, y + h - 2); if (Math.abs(yy - y) > 3) { const xx = x - side * 4; line(xx, y, xx, yy, 3.6, 'rgba(4,14,32,.35)'); line(xx, y, xx, yy, 1.8, INK); line(xx - 4, yy, xx + 4, yy, 1.8, INK); } }
  g.restore();
  const w = side > 0 ? big_ ? 78 : 57 : big_ ? 66 : 48, b = big_ ? 14 : 11, x0 = x - side * 3, x1 = x - side * 10, x2 = x - side * (10 + w); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y - 6); g.lineTo(x1, y - b); g.lineTo(x2, y - b); g.lineTo(x2, y + b); g.lineTo(x1, y + b); g.lineTo(x1, y + 6); g.closePath(); g.fillStyle = 'rgba(6,16,34,.52)'; g.fill(); g.lineWidth = 1.3; g.strokeStyle = o.c || INK; g.stroke();
  text(show, side < 0 ? x1 + w - 6 : x1 - 6, y + .5, (big_ ? 20 : 15.5) / .8, { a: 'right', b: 1, h: 0, c: o.c });
}
const spare = d => { const v = Math.min(9990, U.high(Math.abs(d))); return `E ${!v ? '±' : d < 0 ? '−' : '+'}${v.toLocaleString('en-US')}`; };
/* 操縦席で、前方表示装置の無い機体の数字。照準器の両わき、風防の内側に1組だけ置く。左が速さ、右が高さ。ほかの数字は計器板の針で見る */
function pitSet(me) {
  const F = focal(), c = spot(mad(vis(me).pos, vis(me).n, 1000)); if (!c.on) return; const w = Math.max(F * .155, 84), h = me.pos[1], room = h - me.ground, slow = me.V < me.Vs * 1.3, low = room < 500, col = 'rgba(255,214,150,.95)', L = { a: 'right', h: .35 }, R = { a: 'left', h: .35 }, xl = c.x - w * .80, xr = c.x + w * .80, z = H < 480 ? 17 : 19, Y = c.y + F * .062;
  pitBox = [xl - 46, Y - z * .7, xr + 58, Y + z * 1.4, xl + 4, xr - 4];
  text(Math.round(iasOf(me.V, h) * U.k()), xl, Y, z, { ...L, c: slow ? '#ff9a7a' : col }); text(U.name(), xl, Y + z * .92, 11, { ...L, c: col }); text(U.high(h).toLocaleString('en-US'), xr, Y, z, { ...R, c: low ? '#ff9a7a' : col }); text(U.unitH(), xr, Y + z * .92, 11, { ...R, c: col });
  if (me.n > 3 || me.n > me.p.tol * .8) text(`${me.n.toFixed(1)}G`, xl, Y - z * 1.25, z * .84, { ...L, c: me.n > me.p.tol ? '#ff9a7a' : col }); if (!touch) { text(`GUN ${me.ammo}`, xr, Y + z * 2.05, z * .74, { ...R, c: me.ammo < me.p.ammo * .2 ? '#ff9a7a' : col }); if (me.msl) text(`${me.msl.K.name} ${me.msl.n}`, xr, Y + z * 2.95, z * .74, { ...R, c: col }); }
}
function drawGauges(me, foe) {                // 左=速度、右=高度。その上下に G とマッハ、余剰推力、地面までの高さ
  if (inside()) return pitSet(me); if (me.flung) return;                       // 行き過ぎて前へ抜ける間の速さは、本当の速さではない(versus.js)
  const h = me.pos[1], ias = Math.sqrt(density(h) / 1.225) * U.k(), v = me.V * ias, vs = me.Vs * ias, kt = prefs.unit === 'kt', slim = slimW(), big_ = !slim && H > 560, slow = me.V < me.Vs * 1.3, x = tapeX(), th = tapeH(), room = h - me.ground, z = (big_ ? 14 : 11.5) / .8, gap = big_ ? 21 : 16;
  const hi = kt ? 3.28084 : 1, xl = CX - x - (big_ ? 9 : 0), xr = CX + x + (big_ ? 9 : 0), vNow = Math.round(v), hNow = kt ? Math.round(h * hi / 10) * 10 : Math.round(h / 10) * 10;
  const acc = me.ps / me.V - me.f[1];       // 進む向きの加速(G)
  tape(-1, v, (kt ? 55 : 100) / (th * .52), kt ? 10 : 20, kt ? 50 : 100, q => q, vNow, { min: 0, c: slow ? GOLD : null, band: [[-999, vs * 1.08, RED], [me.best.vs * ias * .92, me.best.vs * ias * 1.08, '#6fe39a']], lead: clamp(acc * G0 * 5 * ias, -999, 999), bug: foe.alive && !foe.pup && !(foe.bits_ & 8) ? [foe.V * ias, RED] : null });
  tape(1, h * hi, (kt ? 1000 : 300) / (th * .52), kt ? 200 : 50, kt ? 1000 : 200, q => (q / 1000).toFixed(1), hNow.toLocaleString('en-US'), { c: room < 500 ? '#ff9aa5' : null, band: [[-9e4, Math.max(0, me.ground) * hi, 'rgba(255,74,82,.9)']], lead: clamp(me.f[1] * me.V * 5 * hi, -9e3, 9e3), bug: foe.alive ? [foe.pos[1] * hi, RED] : null });
  const dE = foe.alive && !foe.pup && !(foe.bits_ & 8) && fight.hot && !fight.drill ? HUNT.energy(me) - HUNT.energy(foe) : null;      // 相手より余っているエネルギー。速さを高さに直して足した物の差
  const top = CY - th - 13, low = CY + th + 15, L = { a: 'left' }, R = { a: 'right' }, xa = slim ? 12 : xl - 40, xb = slim ? W - 12 : xr + 40;
  const hush = !slim && H < 480 && fight.drill?.wait, under = x => foeTagBox && x + 34 > foeTagBox[0] && x - 4 < foeTagBox[2] && top + 6 > foeTagBox[1] && top - 6 < foeTagBox[3]; if (!hush && !under(xa)) text(U.name().toUpperCase(), xa, top, z * .8, L);      // 訓練の始めの説明や、相手の札が掛かる所では、単位の字を出さない
  const agl = room < (kt ? 1219 : 1200) ? `R ${U.high(room).toLocaleString('en-US')}` : '', warn = room < 500; if (slim && agl) text(agl, xb, top, z * .92, { ...R, b: warn, c: warn ? '#ff9aa5' : INK }); else if (!hush && !under(xb - 20)) text(kt ? 'FT' : 'M', xb, top, z * .8, R);
  const few = flat_() && W < 620, xg = few ? xl + 9 : flat_() ? xl - 3 : xa; if (flat_() && !few) L.a = 'right';           // 横にした電話では、自機の左の翼にも左の親指にも掛からないように、目盛りの線の外側へそろえる。小さい電話では、親指の上に収まる G と E だけにする
  text(`G ${me.n.toFixed(1)}`, xg, low, z, { ...L, b: me.n > me.p.tol, c: me.n > me.p.tol ? GOLD : INK }); if (!few) { text(`M ${me.M.toFixed(2).replace(/^0/, '')}`, xg, low + gap, z, L); text(`PS ${me.ps > 0 ? '+' : '−'}${Math.min(999, Math.abs(Math.round(me.ps)))}`, xg, low + gap * 2, z, { ...L, c: me.ps < -8 ? '#ffb3bb' : INK }); }
  if (!slim && agl) text(agl, flat_() ? xr : xb, low, z, { ...R, b: warn, c: warn ? '#ff9aa5' : INK }); if (dE !== null && touch) text(spare(dE), xg, low + gap * (few ? 1 : 3), z, { ...L, c: dE < -120 ? '#ffb3bb' : INK });
  if (GRIP.showing && !touch) text(`THR ${GRIP.word(GRIP.p)}`, xa, low + gap * 3, z, L); if (!touch) { let y = low + (room < 1200 ? gap : 0); if (dE !== null) { text(spare(dE), xb, y, z, { ...R, c: dE < -120 ? '#ffb3bb' : INK }); y += gap; } const out = me.ammo < me.p.ammo * .2; text(`GUN ${me.ammo}`, xb, y, z, { ...R, c: out ? '#ff9aa5' : INK }); if (me.msl) { text(`${me.msl.K.name} ×${me.msl.n}`, xb, y + gap, z, { ...R, c: me.msl.n ? INK : '#c9d6cc' }); text(decoysOf(me), xb, y + gap * 2, z, { ...R, c: me.flares > 5 ? INK : '#ff9aa5' }); } }
}
/* 相手がこちらを狙っている方向 */
const tight = () => inside() || H < 560;
function drawThreat(me, foe) {
  if (tight()) return;                                    // 狭い時と操縦席では文字と重なるので、矢印の方を大きくして知らせる
  if (!fight.hot) return; const R = gaugeR(); for (const e of fight.them) {
  if (!e.alive || fight.rush?.hunter?.o === e) continue; const th = aimAt(e, me, 0); if (th.r > 1600 || th.off > .42) continue;      // 後ろに付いた相手は rush.js の tailed が示す

  const s = spot(e.pos), hot = clamp(1.25 - th.r / 1600, .25, 1), wide = lerp(.10, .30, hot), a = s.on ? Math.atan2(s.y - CY, s.x - CX) : Math.atan2(-s.vy, s.vx);
  if (e !== foe && (!s.on || Math.hypot(s.x - CX, s.y - CY) > R * .75)) { g.lineCap = 'round'; arcAt(CX, CY, Math.min(R - 15, CY - 113), a - wide, a + wide, 2 + hot * 2.5, `rgba(255,74,82,${.45 + hot * .55})`); g.lineCap = 'butt'; } }      // 正面に見えている時は出さない
}
/* 傷んだ所を上から見た形で示す */
const hurtSpot = () => FIFTY && flat_() ? [SL + 48, 46] : slimW() ? [96, CY + tapeH() + 27] : flat_() ? W < 620 ? [SL + 34, H - 50] : [SL + (fight.run ? Math.max(168, 67 + (fight.us.length + fight.them.length) * 19) : Math.max(168, faceoff(fight) && fight.team ? 166 + fight.us.length * 19 : 67 + fight.all.length * 19)), fight.net?.duo ? 68 : 33] : H < 480 ? [34, H * .60] : [58, H - 92];
function drawBody(me) {
  if (me.hp >= 99.5) return; const slim = slimW(), h = me.p.hull, k = (slim ? 28 : 42) / me.p.len, [x, y] = hurtSpot(), f = me.fit, P = (x0, z) => [x + z * k, y - x0 * k];
  const col = v => v > .75 ? 'rgba(242,255,244,.80)' : v > .35 ? GOLD : RED, poly = (pts, c) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.strokeStyle = 'rgba(4,14,32,.5)'; g.lineWidth = 2.4; g.stroke(); g.fillStyle = c; g.fill(); }, [l, ls, t, ts, b] = h.wing;
  for (const s of [1, -1]) poly([P(l, 0), P(l + ls * b, s * b), P(t + ts * b, s * b), P(t, 0)], col(s > 0 ? f.wingR : f.wingL)); const [s0, s1, sb] = h.stab; poly([P(s1, 0), P(s0 + (s1 - s0) * .4, sb), P(s0, sb), P(s0, -sb), P(s0 + (s1 - s0) * .4, -sb)], col(f.tail));
  const [b0, b1, , , bz] = h.body; poly([P(b1, 0), P(b1 * .6, bz), P(b0, bz * .8), P(b0, -bz * .8), P(b1 * .6, -bz)], col(clamp(me.hp / 100, 0, 1))); const [e0, e1] = h.eng; if (f.engine < .97) poly([P(e1, bz * .7), P(e0, bz * .7), P(e0, -bz * .7), P(e1, -bz * .7)], col(f.engine));
  text(`${Math.max(1, Math.ceil(me.hp))}%`, x, y + me.p.len * .5 * k + (slim ? 10 : 12), slim ? 13 : 14, { b: 1, c: me.hp < 40 ? '#ff9aa5' : INK });
}

function drawSight(me, foe) {                 // 機首の十字と照準。照準を敵機に重ねて撃つ
  const s = aimAt(me, foe, 0), S = LOOK[me.type].pit.sight, near = foe.alive && fight.hot && s.r < 1300 && s.off < .9 && me.ammo, green = inside() && S === 'hud', ink = green ? GREEN : INK, shade = green ? 'rgba(0,30,12,.35)' : 'rgba(4,14,32,.40)';
  const c = spot(mad(vis(me).pos, vis(me).n, near ? Math.max(300, s.r) : 1000)), q = near ? 5 : 9;
  if (c.on) for (const [w, k] of [[3.2, shade], [1.3, near && !green ? 'rgba(242,255,244,.75)' : ink]]) { line(c.x - q - 5, c.y, c.x - 4, c.y, w, k); line(c.x + 4, c.y, c.x + q + 5, c.y, w, k); line(c.x, c.y + 4, c.x, c.y + q + 3, w, k); }
  if (!near) return;
  const reach = me.p.sight.v * 1.05, p = spot(add(vis(foe).pos, mul(sub(me.nose, s.a), s.r))), ok = s.err < me.p.sight.gate / s.r + .002 && s.r < reach; if (!p.on) return;
  const R = clamp(wingOf(foe) * .55 * focal() / p.z, 15, 76), old = S === 'k14' || S === 'own' || S === 'asp3' || S === 'asp', col = ok ? GOLD : ink;
  if (old) for (const [w, k] of [[4, shade], [2, col]]) { g.fillStyle = k; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, x = p.x + Math.cos(a) * (R + 4), y = p.y + Math.sin(a) * (R + 4); g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-w * 1.5, 0); g.lineTo(0, -w * .8); g.lineTo(w * 1.5, 0); g.lineTo(0, w * .8); g.fill(); g.restore(); } }      // ジャイロ照準器の菱形の輪。相手の翼幅に合わせて開閉する
  else { arcAt(p.x, p.y, R + 4, 0, 6.3, 3.4, shade); arcAt(p.x, p.y, R + 4, 0, 6.3, 1.4, col); }
  const f = clamp(1 - (s.r - 150) / (reach - 150), 0, 1); if (f > 0) { arcAt(p.x, p.y, R + 9, -PI / 2, -PI / 2 + f * 2 * PI, 4.4, shade); arcAt(p.x, p.y, R + 9, -PI / 2, -PI / 2 + f * 2 * PI, 2.4, col); }    // 近いほど長くなる距離の弧
  g.fillStyle = shade; g.beginPath(); g.arc(p.x, p.y, 3.4, 0, 6.3); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(p.x, p.y, 1.8, 0, 6.3); g.fill(); if (ok) { GRIP.cueShoot(); const y0 = p.y - R - 23, y = foeTagBox && p.x + 34 > foeTagBox[0] && p.x - 34 < foeTagBox[2] && y0 + 9 > foeTagBox[1] && y0 - 9 < foeTagBox[3] ? p.y + Math.max(R + 23, me.msl?.on ? clamp(wingOf(foe) * .8 * focal() / p.z, 24, 120) * 1.12 + 14 : 0) : y0; shootY = y; const L = fight.net?.lock, said = L && L.st !== 'wind' && (!HANDS.on() || !prefs.auto); if (!said && (calm.matches || Math.sin(clock * 34) > -.5) && !underTitle(p.x, y)) text('SHOOT', p.x, y, slimW() ? 18 : 21, { b: 1, c: GOLD }); }      // 札が上にある時は、輪の下に出す。対戦の輪が「지금」を出している間(meet.js の target)は、重ねない
  if (HITFX.S.kind < 2) HITFX.mark(p.x, p.y);
}

/* 画面の外にいる機体を指す矢印の置き場所。m は左右の余白 */
const edgeOf = (p, m, top, bottom) => { const a = Math.atan2(-p.vy, p.vx), k = Math.min((W / 2 - m) / Math.max(.001, Math.abs(Math.cos(a))), (Math.sin(a) < 0 ? CY - top : bottom - CY) / Math.max(.001, Math.abs(Math.sin(a)))); return { a, x: CX + Math.cos(a) * k, y: CY + Math.sin(a) * k }; };
/* 端の矢印の文字が、速さ・高さの数字に重なる時は上か下へ逃がす(縦長の画面) */
const offGauge = (x, y) => { const h = tapeH(); return Math.abs(Math.abs(x - CX) - tapeX()) < 92 && y > CY - h - 26 && y < CY + h + 76 ? CY + (y < CY + 10 ? -h - 34 : h + 84) : y; };
/* 指で押すボタンの下に矢印や文字が隠れないように、重なったら一番近い空きへずらす。gauge は、速さと高さの数字も避ける */
const PADS = ['order', 'duo', 'tip', 'swap', 'move', 'boom', 'look', 'chase', 'brake', 'fire', 'msl', 'flare', 'redo', 'top'], slimW = () => W < 520, tiny = () => W < 520 || H < 480; let padBox = [], padAt = -9, tagBox = [], pitBox = null;      // tagBox: このコマで先に置いた文字。後から置く物が避ける
const pads_ = () => { if (!touch || $('pad').hidden) return []; if (Math.abs(clock - padAt) > .2) { padAt = clock; padBox = PADS.map(k => PAGE.box($(k))).filter(r => r.width).map(r => [r.left, r.top, r.right, r.bottom]); } return padBox; }, onPad = (x0, y0, x1, y1) => pads_().some(b => x1 > b[0] - 2 && x0 < b[2] + 2 && y1 > b[1] - 2 && y0 < b[3] + 2);
function keepOff(x, y, w, h, gauge) { const q = clearOf(x, y, w, h, gauge); if (gauge) tagBox.push([q[0] - w, q[1] - h, q[0] + w, q[1] + h]); return q; }
function clearOf(x, y, w, h, gauge) {
  if (!touch || $('pad').hidden) return [x, y]; pads_();
  const R = tapeX(), th = tapeH(), box = [...padBox, ...(fight?.me.hp < 99.5 && tiny() ? [(([x, y]) => [x - 24, y - 20, x + 24, y + 34])(hurtSpot())] : []), ...(faceoff(fight) ? [[0, 0, SL + 158, tiny() ? 92 : 112]] : slimW() && fight?.rush ? [[W - 92, 46, W, 84]] : []), ...(feed.length && feedBox ? [feedBox] : []), ...(sayBox ? [sayBox] : []), ...(RUSH.S.box ? [RUSH.S.box] : []), ...(gauge ? tagBox : [])], B = gauge && !cam.pit ? [...box, [CX - R - 46, CY - th - 22, CX - R + 62, CY + th + 74], [CX + R - 62, CY - th - 22, CX + R + 46, CY + th + 24]] : box, on = (x, y) => B.some(b => x + w > b[0] - 3 && x - w < b[2] + 3 && y + h > b[1] - 3 && y - h < b[3] + 3); if (!on(x, y)) return [x, y];
  let best = null, top = 1e9; for (const b of B) for (const [a, c] of [[x, b[1] - h - 4], [x, b[3] + h + 4], [b[0] - w - 4, y], [b[2] + w + 4, y]]) { const d = Math.hypot(a - x, c - y); if (d < top && a > w && a < W - w && c > 76 + h && c < H - h - 6 && !on(a, c)) { top = d; best = [a, c]; } } if (best) return best;
  for (const b of B) for (const q of B) for (const a of [b[0] - w - 4, b[2] + w + 4]) for (const c of [q[1] - h - 4, q[3] + h + 4]) { const d = Math.hypot(a - x, c - y); if (d < top && a > w && a < W - w && c > 76 + h && c < H - h - 6 && !on(a, c)) { top = d; best = [a, c]; } } return best || [x, y];
}
/* 端の矢印を置く下の限り */
const soleY = () => flat_() && !cam.pit ? H - 28 : H - (touch && H > W ? 230 : 60);
function drawFoeTag(me, foe, plain) {      // plain: 距離だけ(첫 비행)
  if (!foe.alive) return;
  if (foe.pup && (foe.pup.k !== 'stalk' || foe.ace)) return RUSH.mark(foe);
  const p = spot(vis(foe).pos), d = len(sub(foe.pos, me.pos)), no = foe.nick ? `${foe.nick}  ` : foe.ward ? `${foe.p.name}  ` : many() ? `${foe.no}  ` : '', dh = foe.pos[1] - me.pos[1], m = 40, low = foe.V < foe.Vs * 1.5;
  const bottom = H - (touch ? (H > W ? 230 : 60) : 60);
  if (p.on && p.x > m && p.x < W - m && p.y > 84 && p.y < bottom) {
    if (shadowOn() && d < 340) return;
    const size = extentOf(foe) * focal() / p.z, z = clamp(size * .72, 13, 130) + 46 * smooth(markT / .35), q = Math.min(12, z * .5);
    if (size < 60 || (!fight.hot || many()) && !shadowOn()) for (const [w, k] of [[3.4, 'rgba(4,14,32,.36)'], [1.5, RED]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.moveTo(p.x + a * z, p.y + b * (z - q)); g.lineTo(p.x + a * z, p.y + b * z); g.lineTo(p.x + a * (z - q), p.y + b * z); } g.stroke(); }
    const up = !plain && p.y - z > 150, slim = slimW(), sz = slim ? 15 : 17, tx_ = tapeX(), line = `${no}${fight.mixed && !foe.nick && !foe.ward ? `${foe.p.name}  ` : ''}${U.dist(d)}${d > 700 && fight.hot && !onSurf(foe) && STANCE.facing(me, foe, d) ? `  ${STANCE.facing(me, foe, d)}` : ''}`; g.font = `700 ${sz * .8}px ${HUD}`; const hw = Math.max(46, g.measureText(line).width / 2 + 5); let lx = clamp(p.x, hw + 12, W - hw - 12), zt = me.msl?.on && foe === fight.foe ? Math.max(z, 28) : z, t = up ? p.y - zt - (slim ? 26 : 30) : p.y + zt + 16; if (!plain && !cam.pit && Math.abs(Math.abs(lx - CX) - tx_) < 62 + hw && t + 8 - CY > -tapeH() - 34 && t + 8 - CY < tapeH() + (lx < CX ? 98 : 38)) t = CY - tapeH() - (slim ? 44 : 50);       // 目盛りに重なる時は上へ逃がす
    const col = onSurf(foe) && GROUND.S.col; if (col && lx + 54 > col[0] && lx - 54 < col[2] && t - 10 < col[3] && t + sz * 1.9 > col[1]) t = col[1] - sz - 13;      // 着弾点の印と重なる時は、その上に置く
    if (boardBox && lx - hw < boardBox[2] && t - 10 < boardBox[3]) t = p.y + zt + 16;      // 맞대결の点と残り時間に重なる時は、相手の下へ
    if (sayBox && lx + hw > sayBox[0] && lx - hw < sayBox[2] && t - 10 < sayBox[3] && t + sz * 1.9 > sayBox[1]) t = sayBox[3] + 13;
    if (cam.pit && pitBox && t - 10 < pitBox[3] && t + sz * 1.9 > pitBox[1] && lx + hw > pitBox[0] && lx - hw < pitBox[2] && (lx - hw < pitBox[4] || lx + hw > pitBox[5])) t = pitBox[1] - sz * 1.9 - 3;      // 操縦席の速さと高さの数字に掛かる時は、その上へ
    { const G = RUSH.S.tier; if (G && lx + hw > G[0] && lx - hw < G[2] && t - 10 < G[3] && t + sz * 1.9 > G[1]) t = G[3] + 13; }      // 右上の「기세」の目盛りと重なる時は、その下へ
    if (onPad(lx - hw, t - 9, lx + hw, t + sz + 9)) { const q = clearOf(lx, t + sz / 2, hw + 2, sz / 2 + 9, true); if (Math.abs(q[0] - lx) < 140 && Math.abs(q[1] - t) < 120) { lx = q[0]; t = q[1] - sz / 2; } else return; }      // 相手がボタンの下を通る時は、札だけを脇へ寄せる。寄せる所がなければ、その間は出さない
    if (underTitle(lx, t + 8) || underPop(lx, t + 8)) return; foeTagBox = [lx - hw - 4, t - 9, lx + hw + 4, t + sz + 9]; const vc = fight.hot && d < 4000 ? -dot(sub(mul(foe.f, foe.V), mul(me.f, me.V)), mul(sub(foe.pos, me.pos), 1 / (d || 1))) * U.k() : 0;      // 近づく速さ
    text(line, lx, t, sz, { b: 1 }); if (!plain) text(`${Math.abs(dh) < 75 ? '±0' : `${dh > 0 ? '+' : '−'}${U.alt(Math.abs(dh))}`}${Math.abs(vc) > 15 ? `  VC ${vc > 0 ? '+' : '−'}${Math.round(Math.abs(vc) / 10) * 10}` : ''}`, lx, t + sz, sz * .82, { c: low ? GOLD : INK });
    const P = RUSH.S.ploy, called = P && P.o === foe; if (called) { g.globalAlpha = clamp((1.9 - P.t) / .3, 0, 1); text(MOVE[P.id].name, lx, up ? t - (foe.hp < 99 ? 27 : 17) : t + sz * 2 + 8, sz * .95, { f: KR, w: 700, c: '#ff9aa2' }); g.globalAlpha = 1; } else if (foe.refit_) text($t('hud_refit'), lx, up ? t - (foe.hp < 99 ? 27 : 17) : t + sz * 2 + 8, sz * .95, { f: KR, w: 700, c: GOLD });      // 相手がいま始めた機動。なければ、弾を受け取っている知らせ
    if (foe.hp < 99) { const by = up ? t - 13 : t + sz * 2 - 3; g.fillStyle = DIM; g.fillRect(lx - 23, by - 1, 46, 4.5); g.fillStyle = RED; g.fillRect(lx - 22, by, 44 * clamp(foe.hp / 100, 0, 1), 2.5); }
    return;
  }
  // 画面の外:端に矢印。何時方向かも出す
  const E = edgeOf(p, slimW() ? 24 : 46, slimW() ? 126 : 100, soleY()), a = E.a, [px, py] = keepOff(E.x, E.y, 18, 18), row = soleY() > bottom && Math.sin(a) > .5;      // row: 横にした電話で真後ろの相手。自分の機体に重ならないよう、矢印は下の端に、字はその横に置く
  const th = fight.hot ? aimAt(foe, me, 0) : null, hot = th && th.r < 1600 && th.off < .42 ? 1 + .30 * clamp(1.25 - th.r / 1600, .25, 1) : 1;
  g.save(); g.translate(px, py); g.rotate(a); g.scale(hot, hot); g.lineJoin = 'miter'; for (const [w, c] of [[5, DIM], [2.4, hot > 1 ? '#fff' : RED]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-7, -13); g.lineTo(9, 0); g.lineTo(-7, 13); g.stroke(); } if (hot > 1) { g.fillStyle = RED; g.beginPath(); g.moveTo(-8, -10); g.lineTo(5, 0); g.lineTo(-8, 10); g.closePath(); g.fill(); } g.restore();
  if (fight.rush?.hunter?.o === foe) return;                 // 後ろに付いた相手の距離は、機体の下の知らせ(rush.js の tailed)が出す
  const z = slimW() ? 13 : 15, s = $t('hud_1', no, clockOf(me, mul(sub(foe.pos, me.pos), 1 / d)), U.dist(d)); g.font = `600 ${z}px ${KR}`; const hw = Math.max(52, g.measureText(s).width / 2 + 5), ca = Math.cos(a), sa = Math.sin(a), k = Math.min((hw + 17) / Math.max(.001, Math.abs(ca)), 37 / Math.max(.001, Math.abs(sa))), away = ca < 0 ? px - 2 * hw - 30 < 0 ? 1 : -1 : px + 2 * hw + 30 > W ? -1 : 1, x0 = clamp(row ? px + away * (hw + 20) : px - ca * k, hw + 10, W - hw - 10); tagBox.push([px - 15, py - 15, px + 15, py + 15]);
  const [tx, ty] = row ? keepOff(x0, py - 1, hw, 15, true) : keepOff(x0, offGauge(x0, clamp(py - sa * k, 100, bottom)), hw, 20, true);
  if (underTitle(tx, ty) || underPop(tx, ty)) return;
  text(s, tx, ty - 7, z, { f: KR }); text(Math.abs(dh) < 75 ? '±0' : `${dh > 0 ? '+' : '−'}${U.alt(Math.abs(dh))}`, tx, ty + 9, z);
}

/* KF-16・MiG-29 の前方表示装置。緑の線で、方位、速さ、高さ、姿勢の目盛り、進行方向を出す。操縦席で見える数字は、この中の1組だけ
   並べる幅は、内装(pits.js の hudAt)に置いたガラスの大きさから決め、ガラスの外へは描かない */
function drawGlass(me) {
  const D = vis(me), kt = LOOK[me.type].pit.unit === KT, k = kt ? 1.94384 : 3.6, F = focal(), c = spot(mad(D.pos, D.n, 1000)), v = spot(mad(D.pos, me.f, 1000)); if (!c.on) return;
  const pane = hulk(me)?.pit?.K.pane[0], E = LOOK[me.type].eye, S = pane ? pane.w / 2 / pane.x * F : F * .17, q = clamp(S / 118, .72, 1.5), sq = Math.sqrt(q), tilt = Math.atan2(dot(view.r, UP), dot(view.up, UP)), pitch = Math.asin(clamp(me.nose[1], -1, 1)), h = me.pos[1], fnt = n => `600 ${Math.max(11, n * q)}px ${HUD}`;
  const draw = f => { for (const [col, lw] of [['rgba(0,34,14,.34)', 3.4], [GREEN, 1.5]]) { g.strokeStyle = g.fillStyle = col; g.lineWidth = lw * sq; g.beginPath(); f(); g.stroke(); } };      // 明るい雲の上でも読めるように、まず薄い影、次に緑
  let yb = 1e9, yt = -1e9; g.save(); if (pane) { g.beginPath(); for (const [u, w] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const p = spot(local(D, [E[0] + pane.x + Math.sin(pane.t) * w * pane.h * .485, E[1] + pane.y + Math.cos(pane.t) * w * pane.h * .485, u * pane.w * .485])); g.lineTo(p.x, p.y); if (w < 0) yb = Math.min(yb, p.y); else yt = Math.max(yt, p.y); } g.closePath(); if (!GLIM.on()) { g.fillStyle = 'rgba(2,24,20,.20)'; g.fill(); } g.clip(); } g.textBaseline = 'middle';
  /* 姿勢の目盛り */
  g.save(); g.translate(c.x, c.y); g.rotate(-tilt); g.beginPath(); g.rect(-S * .47, -F * .085, S * .94, F * .190); g.clip();
  for (let a = -90; a <= 90; a += 5) { const y = (pitch - a * DEG) * F; if (y < -F * .10 || y > F * .12) continue; const L = S * (a ? .15 : .28), G = S * .12, e = a ? Math.sign(a) * S * .035 : 0; g.setLineDash(a < 0 ? [S * .045, S * .03] : []); draw(() => { g.moveTo(-L - G, y + e); g.lineTo(-L - G, y); g.lineTo(-G, y); g.moveTo(G, y); g.lineTo(L + G, y); g.lineTo(L + G, y + e); }); if (a) { g.setLineDash([]); g.font = fnt(9.5); g.fillStyle = GREEN; g.textAlign = 'left'; g.fillText(Math.abs(a), L + G + 3 * q, y); } } g.setLineDash([]); g.restore();
  if (v.on) { const r = 4.6 * q; draw(() => { g.moveTo(v.x + r, v.y); g.arc(v.x, v.y, r, 0, 6.3); g.moveTo(v.x - r * 2.6, v.y); g.lineTo(v.x - r, v.y); g.moveTo(v.x + r, v.y); g.lineTo(v.x + r * 2.6, v.y); g.moveTo(v.x, v.y - r); g.lineTo(v.x, v.y - r * 2); }); }      // 実際に進んでいる向き
  draw(() => { const r = 5.5 * q; g.moveTo(c.x - r, c.y); g.lineTo(c.x + r, c.y); g.moveTo(c.x, c.y - r); g.lineTo(c.x, c.y + r); });
  /* 方位。5度ごとの目盛りが流れ、真ん中の印の上が機首の向き */
  { const y = Math.min(c.y + F * .122, yb - 8 * q - 8), H0 = (Math.atan2(me.f[0], -me.f[2]) / DEG + 360) % 360, px = S * .034; draw(() => { for (let a = Math.ceil((H0 - 14) / 5) * 5; a <= H0 + 14; a += 5) { const x = c.x + (a - H0) * px; g.moveTo(x, y); g.lineTo(x, y - (a % 10 ? 3 : 5.5) * q); } g.moveTo(c.x - 3.5 * q, y - 14 * q); g.lineTo(c.x, y - 8 * q); g.lineTo(c.x + 3.5 * q, y - 14 * q); }); g.font = fnt(10); g.textAlign = 'center'; g.fillStyle = GREEN; for (let a = Math.ceil((H0 - 14) / 10) * 10; a <= H0 + 14; a += 10) g.fillText(String(((a + 360) % 360) / 10).padStart(2, '0'), c.x + (a - H0) * px, y + 8 * q); }
  /* 左が速さ、右が高さ */
  const z = 14.5 * q / .8, z2 = 11.5 * q / .8, bh = 9.5 * sq, y0 = c.y + F * .018, a0 = Math.max(S * .37, 26), a1 = Math.max(S * .44, 34), xl = c.x - Math.min(S * .47, pane ? S - a0 - 8 : 1e9), xr = c.x + Math.min(S * .47, pane ? S - a1 - 8 : 1e9), row = Math.max(F * .024, 11.6), yU = y0 - bh - 7 * sq, low_ = yU - 11.6 < yt + 7, s = { c: GREEN, h: .35, a: 'right' }, lf = { ...s, a: 'left' }, x0 = xl - a0 + 2, x1 = xr + a1 - 3 * q;
  draw(() => { for (const [x, d, w] of [[xl, 1, a0], [xr, -1, a1]]) { g.moveTo(x + d * 6 * q, y0); g.lineTo(x, y0 - 4 * q); g.lineTo(x, y0 - bh); g.lineTo(x - d * w, y0 - bh); g.lineTo(x - d * w, y0 + bh); g.lineTo(x, y0 + bh); g.lineTo(x, y0 + 4 * q); g.closePath(); } });
  const high = m => (kt ? Math.round(m * 3.28084 / 10) * 10 : Math.round(m / 10) * 10).toLocaleString('en-US'), room = h - me.ground; text(Math.round(iasOf(me.V, h) * k), xl - 4 * q, y0 + .5, z, s); text(high(h), x1, y0 + .5, z, s); if (!low_) { text(kt ? 'KT' : 'KM/H', x0, yU, 11, lf); text(kt ? 'FT' : 'M', x1, yU, 11, s); }
  text(me.n.toFixed(1) + 'G', x0, low_ ? yU : Math.min(c.y - F * .058, yU - 11.6), z2, lf); text('M ' + me.M.toFixed(2).replace(/^0/, ''), x0, y0 + bh + row * .72, z2, lf); if (!touch) { text(`GUN ${me.ammo}`, x0, y0 + bh + row * 1.62, z2, lf); if (me.msl) { text(`${me.msl.K === MISSILES.aim9m ? 'SRM' : me.msl.K.name} ${me.msl.n}`, x0, y0 + bh + row * 2.52, z2, lf); text(decoysOf(me), x1, y0 + bh + row * 2.52, z2, s); } } if (room < 460) text(`R ${high(room)}`, x1, y0 + bh + row * .72, z2, s);      // 触る画面では、弾とミサイルの残りは釦に出ているので、小さなガラスには書かない。背の低いガラス(low_)では、単位の字の所に G を書く
  g.restore();
}

let ammoShown = -1;
const inside = () => cam.pit > .5;
const say = (s, c, t = 2.2) => { note = { s: wayOf(s), c, t }; };
function drawHud() {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H); tagBox = []; foeTagWas = foeTagBox; foeTagBox = shootY = null; if (!fight?.net) boardBox = null; if (mode === 'review') return labelReview(); if (mode === 'drill') return labelCase(); if (mode === 'demo') return labelDemo(); if (mode === 'reel') return REEL.hud(); if (mode !== 'fight' || paused || RU.pick || !SLIM && PICK.S.over) return; if (fight.play) return SCENE.hud();
  if (KC.on && KC.K.full) return KC.hud();
  if (ACEIN.on) return ACEIN.hud();
  if (RUSH.cut) return RUSH.hud();
  if (!SLIM && fight.school && SCHOOL.bare()) return SCHOOL.hud();      // 첫 비행 の、実戦より前
  if (prefs.hud && fight.me.alive && !fight.over && !(faceoff(fight) && fight.now < DUEL.READY)) STANCE.frame(fight.me, fight.foe);      // 遠い相手の輪郭と進む向き(stance.js)
  HITFX.draw();
  const { me, foe } = fight;
  const glass = inside() && LOOK[me.type].pit.sight === 'hud';
  if (view.open > .5) { if (prefs.hud) drawTeam(me, foe); if (fight.run) runOpening(); else if (fight.duty) drawOpening(); else if (!SLIM && !fight.net && !fight.drill) freeOpening(); return; }                // 隊形を見せている間は計器を出さない
  if (me.alive && !fight.over) { if (glass) drawGlass(me); if (prefs.hud && fight.team && !(faceoff(fight) && fight.now < DUEL.READY)) { drawTeam(me, foe); if (fight.wards?.length) drawWards(me); if (fight.hot && tight()) drawHunters(me, foe); drawCry(me, foe); drawMate(me, foe); } if (prefs.hud && !(faceoff(fight) && fight.now < DUEL.READY)) drawFoeTag(me, foe); if (shadowOn()) drawSlot(me); else if (!GROUND.hud(me, foe) && !FLAIR.aside) drawSight(me, foe); if (prefs.hud || glass) drawSeeker(me, foe); if (prefs.hud) { drawThreat(me, foe); if (!glass && !(shadowOn() && BESIDE.k > .5)) { g.globalAlpha = 1 - .72 * smooth(FLAIR.S.w); drawGauges(me, foe); g.globalAlpha = 1; } drawBody(me); drawInbound(me); if (!SLIM) SCOPE.draw(me); } }
  if (prefs.hud || fight.rush) RUSH.draw();
  const D = fight.drill, left = Math.max(0, Math.ceil(D ? D.D.T - fight.now : fight.limit - fight.t)); if (fight.run) drawRun(); else if (!fight.net && !fight.school) text(D ? $t('hud_2', left) : `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`, slimW() ? D ? W / 2 - 26 : 14 : W / 2, slimW() ? 27 : 30, D ? 20 : slimW() ? 21 : 26, { a: slimW() && !D ? 'left' : 'center', b: 1, c: left <= (D ? 3 : 15) ? GOLD : INK, f: D ? KR : HUD_ });
  const task = fight.duty && !fight.run && !fight.over ? drawDuty() : null, top_y = (W < 520 ? 90 : H < 480 ? 60 : 80) + (task ? H < 480 ? 36 : 26 : 0) + (fight.run ? W < 520 ? (fight.net?.duo ? 30 + MEET.rowsH() : 8) + runTop() : runTop() : 0); if (task && !(H < 480 && RU.pops.some(p => p.big && p.t >= 0))) text(task[0], task[2], task[3] + (W < 520 ? 30 : 38), W < 520 ? 15 : 17, { f: KR, c: task[1] });
  if (!fight.run) drawPops(); if (fight.team) { drawRoster(); drawFeed(); if (!fight.over && !me.alive) { const n = fight.us.find(o => o.alive), y = top_y; if (fight.net) MEET.watching(y); else if (n) lines2($t('hud_4', n.no), W / 2, y, W < 520 ? 16 : 19, { c: PINK }); } }
  if (fight.over || !me.alive) return;
  const bad = fight.team ? worst(me) : foe, th = bad ? aimAt(bad, me, 0) : { r: 9e9, off: 9 }, danger = fight.hot && th.r < 1000 && th.off < .22, s = aimAt(me, foe, 0), edge = me.V < me.Vs * 1.16, q = ALERT.st, mv = FLAIR.busy() ? '' : moveNow(me), arms = fight.hot && !onSurf(foe) ? armState(me) : null, ground = GROUND.on() && !fight.run ? GROUND.advise(me, foe) : null;
  const m = !SLIM && fight.school && SCHOOL.talks() ? null : D?.res ? drillSay() : D?.wait ? note ? [note.s, note.c] : drillSay() : me.stall ? [$t('hud_5'), GOLD] : me.save && !ground ? [$t('hud_6'), GOLD] : q && (q !== 'lock' || !FLAIR.loud() && !note?.safe) ? ALERT.radar ? SCOPE.warn(me, ALERT.radar) : ALERT.turn ? q === 'now' ? [$t('hud_39'), NOWC] : ALERT.done ? [$t('hud_41'), GOLD] : [$t('hud_40', clockOf(me, ALERT.dir)), '#ff8a96'] : q === 'now' ? [wayOf($t('hud_38')), NOWC] : [$t(q === 'lock' ? ALERT.flare ? 'hud_35' : 'hud_36' : ALERT.flare && !ALERT.done ? 'hud_37' : 'hud_9', clockOf(me, ALERT.dir)), q === 'lock' ? '#ffb3bb' : '#ff8a96'] : FLAIR.busy() ? ['', GOLD, 'flair'] : once.msl > 0 && arms?.[0] && !me.msl.on ? [arms[0], GOLD] : mv ? [mv, GOLD] : note ? [note.s, note.c] : GRIP.dryLine() || (edge ? [$t('hud_10'), GOLD] : me.strain > .55 ? [$t('hud_11'), GOLD]
    : ground ? ground : shadowOn() ? shadowSay() : !fight.hot ? [(faceoff(fight) || fight.meet > 7) && fight.t < DUEL.MEET - 5 ? $t('hud_33') : $t('hud_12'), INK] : danger ? [$t('hud_13', clockOf(me, mul(th.dir, -1))), '#ffb3bb', 'aim'] : faceoff(fight) && DUEL.diving(fight) ? [$t('moves_53'), GOLD] : faceoff(fight) && DUEL.outrun(fight) ? [$t('hud_34'), INK] : fight.t < (fight.meet || 6.8) + 2.2 && s.off < .5 && s.r < 1300 ? [HANDS.on() && prefs.auto && !byHand(fight) ? $t('hud_14') : $t('hud_15'), INK] : arms);
  if (m && fight.rush) RUSH.retell(m);
  if (crawl > 0 && !touch) text($t('hud_16'), W / 2, H - 104, 14, { f: KR, w: 600 });
  const heard = tiny() && !D && (!m || !m[0] || m[1] === INK) && !(m && m[2] === 'flair' && FLAIR.loud()) && feed.length ? feed[feed.length - 1] : null, out = heard ? [heard.s, heard.c] : m, loud_ = RU.pops.some(p => p.big && p.t >= 0) || fight.run && RU.big, sole = out && loud_ && flat_() && W >= 560 && (heard || alarm(out[1])), line_y = !sole ? top_y : heard || !fight.run || fight.them.some(o => o.ace) ? H - 20 : 36;      // 狭い画面では、無線も同じ1行に出す。急ぎの知らせがある間は、そちらを優先する。大きな字が出ている間の無線は、字幕のように下の真ん中へ移す。急ぎの知らせは、空いていれば大きな字の上へ
  if (out && out[0] && (sole || !heard && alarm(out[1]) || !loud_)) { let z = (tiny() ? heard ? 14.5 : 16 : 19) * (out[1] === NOWC ? 1.2 : 1); g.font = `700 ${z}px ${KR}`; let w = g.measureText(out[0]).width; const two = w > W - 20 - z * 1.7, left = !sole && flat_() && W >= 620 && me.hp < 99.5 ? hurtSpot()[0] + 26 : 0, edge_ = W - (H < 380 ? 66 : 12), room = edge_ - 28 - left;      // 横向きの電話では、傷の図の右へよける。入りきらなければ字を少し小さくする
    if (left && !two && w > room) { z *= room / w; w = room; } const half = (two ? w * .56 : w) / 2 + 14, cx = left ? Math.min(Math.max(W / 2, left + half), edge_ - half) : W / 2;
    lines2(out[0], cx, line_y, z, { c: out[1] }); sayBox = [cx - half, line_y - z, cx + half, line_y + z * (two ? 2.8 : 1)]; } else sayBox = m && m[2] === 'flair' && !loud_ ? FLAIR.draw(W / 2, line_y) : null;      // 大きな字が出ている間は、急ぎの知らせだけを出す
  if (!SLIM && fight.school) sayBox ||= SCHOOL.area();      // 첫 비행 の板
  if (D?.wait) drillLines();
  drawMoves(me);
  if (keysOn()) keyRow(shadowOn() ? [[$t('hud_17'), $t('hud_18')], ['X', $t('hud_19')], ['C', $t('hud_20', foe.p.name)], ['V', $t('hud_21')]] : [...(prefs.ctl === 'auto' && !inside() ? [[$t('hud_17'), $t('hud_18')]] : [['←', ''], ['→', $t('hud_22')], [(prefs.ctl === 'direct') !== prefs.flip ? '↓' : '↑', $t('hud_23')]]), ['Space', $t('hud_24')], ...(me.ord ? [['F', me.ord.L[0].K.word]] : me.msl ? [['F', $t('hud_25')]] : []), ...(me.flares ? [['G', chaffNow() ? $t('scope_20').toLowerCase() : $t('hud_26')]] : []), ...(fight.drill || byHand(fight) ? [] : [['Shift', fight.dry?.left || fight.dry?.out ? $t('hud_27') : $t('hud_28')], ...(mayDive() ? [['B', $t('moves_54')]] : [])]), ...(byHand(fight) ? [] : [['1~' + (band === 'pair' ? PAIRS.length : 0), $t('hud_29')]]), ['C', $t('hud_30')], ...(many() ? [['T', $t('hud_31')]] : []), ['Esc', $t('hud_32')]], keysY());
  if (stick.id === 'mouse') { arcAt(stick.x0, stick.y0, 58 * ringZ(), 0, 6.3, 3.4, 'rgba(4,14,32,.28)'); arcAt(stick.x0, stick.y0, 58 * ringZ(), 0, 6.3, 1.4, 'rgba(242,255,244,.55)'); g.beginPath(); g.arc(stick.x0 + stick.dx, stick.y0 + stick.dy, 15, 0, 7); g.fillStyle = 'rgba(242,255,244,.24)'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = INK; g.stroke(); }
}
