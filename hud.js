'use strict';
/* ==================================================================
   画面に重ねる計器と印(2D)。速度は実機の計器と同じ指示対気速度(IAS)
   ================================================================== */
const NUM = '"Six Num", "Six Text", "Roboto Condensed", "Apple SD Gothic Neo", sans-serif';           // 書体は tools/fonts.py で作る
const KR = '"Six Text", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
const BIG = '"Six Lat", "Six Title", "Six Text", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const RED = '#ff3b4e', INK = '#ffffff', GOLD = '#ffc61a', GREEN = '#7dffa0';
const iasOf = (V, h) => V * Math.sqrt(density(h) / 1.225);                                   // 真対気速度 → 指示対気速度
/* 単位。prefs.unit = 'km' | 'kt' */
const U = {
  k: () => prefs.unit === 'kt' ? 1.94384 : 3.6, name: () => prefs.unit === 'kt' ? 'kt' : 'km/h',
  num: (V, h = 0) => Math.round(iasOf(V, h) * U.k() / 10) * 10, spd: (V, h = 0) => U.num(V, h) + U.name(),
  alt: m => prefs.unit === 'kt' ? (Math.round(m * 3.28084 / 100) * 100).toLocaleString('en-US') + 'ft' : (Math.round(m / 50) * 50).toLocaleString('en-US') + 'm',
  high: m => prefs.unit === 'kt' ? Math.round(m * 3.28084 / 10) * 10 : Math.round(m / 10) * 10, unitH: () => prefs.unit === 'kt' ? 'ft' : 'm',
  dist: d => prefs.unit === 'kt' ? (d < 1852 ? `${Math.round(d * 3.28084 / 50) * 50}ft` : `${(d / 1852).toFixed(1)}nm`) : d < 1000 ? `${Math.round(d / 10) * 10}m` : `${(d / 1000).toFixed(1)}km`
};

function text(s, x, y, size, o = {}) {
  g.font = `${o.w || 700} ${size}px ${o.f || NUM}`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle';
  if (o.h !== 0) { g.lineWidth = Math.max(2.4, size * .13); g.lineJoin = 'round'; g.strokeStyle = `rgba(4,16,52,${(o.h ?? .62) * .72})`; g.strokeText(s, x, y); } g.fillStyle = o.c || INK; g.fillText(s, x, y);
}
const LEAN = 0, BLU = '#0c2f6e', REDD = '#e4263a', SHADE = 'rgba(5,16,42,.62)';      // 板も字もまっすぐ。紺は味方、赤は敵
/* 大きな見出し。白い字に、にじんだ影を敷く。o.c 色  o.a 揃え  o.w 収める幅  o.f 書体。使った大きさを返す */
function big(s, x, y, size, o = {}) {
  const f = o.f || BIG, w0 = o.f ? 700 : 400; g.font = `${w0} ${size}px ${f}`; if (o.w) { const w = g.measureText(s).width; if (w > o.w) g.font = `${w0} ${size *= o.w / w}px ${f}`; } g.textAlign = o.a || 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; for (const [w, a] of [[.30, .045], [.19, .06], [.09, .10]]) { g.lineWidth = Math.max(2, size * w); g.strokeStyle = `rgba(4,14,38,${a})`; g.strokeText(s, x, y); }
  g.fillStyle = o.d === REDD && (o.c || '#fff') === '#fff' ? '#ff4458' : o.c || '#fff'; g.fillText(s, x, y); return size;      // d に赤を渡した言葉は、敵の側の知らせ
}
/* 斜めの板に載せた短い知らせ。o.bg 板の色  o.c 字の色  o.big 見出しの書体 */
function board_(x0, x1, y, h, c) { const k = h / 2 * LEAN; g.fillStyle = c; g.beginPath(); g.moveTo(x0 + k, y - h / 2); g.lineTo(x1 + k, y - h / 2); g.lineTo(x1 - k, y + h / 2); g.lineTo(x0 - k, y + h / 2); g.closePath(); g.fill(); }
function plate(s, x, y, size, o = {}) {
  g.font = o.big ? `400 ${size}px ${BIG}` : `${o.w || 700} ${size}px ${KR}`; const w = g.measureText(s).width, pad = size * .80, h = size * 1.75, x0 = o.a === 'left' ? x + pad : o.a === 'right' ? x - w - pad : x - w / 2;
  board_(x0 - pad, x0 + w + pad, y, h, o.bg || SHADE); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = o.c || '#fff'; g.fillText(s, x0, y + size * .05); return h;
}
/* 危険は赤い板、それ以外は紺の板 */
const alarm = c => c === '#ff8a96' || c === '#ffb3bb';
/* 長い知らせは、狭い画面では2行に分ける。文の切れ目、なければ真ん中に近い空白で折る */
function lines2(s, x, y, size, o) {
  g.font = `700 ${size}px ${KR}`; const P = { bg: alarm(o.c) ? REDD : SHADE, c: alarm(o.c) ? '#fff' : o.c }, room = W - 20 - size * 1.7, w = g.measureText(s).width; if (w < room) return plate(s, x, y, size, P); const mid = s.length / 2; let at = -1, top = 1e9; for (let i = 1; i < s.length; i++) if (s[i] === ' ') { const v = Math.abs(i - mid) - (/[.,]/.test(s[i - 1]) ? 4 : 0); if (v < top) { top = v; at = i; } }
  if (at < 0) return plate(s, x, y, size * room / w, P); const L = [s.slice(0, at), s.slice(at + 1)], z = Math.min(size, size * room / Math.max(...L.map(q => g.measureText(q).width))); L.forEach((q, i) => plate(q, x - i * z * 1.75 * LEAN, y + i * z * 1.75, z, P));
}
const clockOf = (me, dir) => { const f = horiz(me.f), r = cross(f, UP), h = Math.round(Math.atan2(dot(dir, r), dot(dir, f)) / (PI / 6)); return (h + 12) % 12 || 12; };
const line = (a, b, c, d, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
const arcAt = (x, y, r, a, b, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
let hitMark = 0, note = null;

const gaugeR = () => clamp(Math.min(W * .235, H * .345), 88, 290);
const keysOn = () => fight.t < 8 && !fight.run?.no && !touch && H > 420 && !(hint.id && hint.since > .2 && !fight.me.move && !fight.drill?.D?.wait), keysY = () => H - (prefs.tips || fight.drill ? 56 : 26);      // 始めの数秒だけ、キーの案内を出す
function drawGauges(me, foe) {                // 左=速度とG、右=高度、下=残弾
  if (me.flung) return;                       // 前へ飛ばされている間の速さは、本当の速さではない
  const x = CX, y = CY, R = gaugeR(), arc = (a, b, r, w2, col) => arcAt(x, y, r, a, b, w2, col), h = me.pos[1], q = Math.sqrt(density(h) / 1.225) * 3.6;
  const v = me.V * q, vs = me.Vs * q, top = Math.min(me.p.vne, know.me.vmax * q * 1.08), A = 2.56, B = 3.72, toV = s => lerp(A, B, clamp((s - vs * .7) / (top - vs * .7), 0, 1)), back = 'rgba(4,16,52,.42)';
  const bare = inside(), slow = v < vs * 1.3, slim = slimW(); g.lineCap = 'butt';                         // 操縦席では本物の計器があるので、数字だけ出す
  if (!bare) {
  arc(A, B, R, 5, back); arc(toV(me.best.vs * q * .90), toV(me.best.vs * q * 1.10), R + 6, 3, 'rgba(255,255,255,.9)'); arc(A, toV(vs * 1.08), R, 5, RED);
  const wd = 7 / R; arc(Math.max(A, toV(v) - wd * .5), toV(v) + wd * .5, R, 16, slow ? GOLD : '#fff'); arc(A, toV(v), R, 3, slow ? GOLD : '#fff');
  const C = PI - A, D = PI - B, roof = Math.max(6000, (fight.alt || 3000) * 1.7), toH = m => lerp(C, D, clamp(m / roof, 0, 1));
  arc(D, C, R, 5, back); arc(toH(Math.max(120, me.ground + 250)), C, R, 5, RED); arc(toH(h) - wd * .5, toH(h) + wd * .5, R, 16, '#fff'); arc(toH(h), C, R, 3, '#fff');
  if (foe.alive) arc(toH(foe.pos[1]) - wd * .4, toH(foe.pos[1]) + wd * .4, R + 9, 8, RED);     // 相手の高度
  const q1 = me.ammo / me.p.ammo; if (!touch) { arc(1.30, 1.84, R, 7, back); arc(1.84 - .54 * q1, 1.84, R, 4, q1 < .2 ? RED : '#fff'); }     // タッチでは射撃ボタンの中に出す
  }
  const left = me.ammo / me.p.ammo;
  const z = Math.round(clamp(R * .19, 27, 46)), rise = me.f[1] > .07 ? ' ▲' : me.f[1] < -.07 ? ' ▼' : '', room = h - me.ground, dy = z * .70, xl = x - R - 12, xr = x + R + 13, ink = { a: 'right', h: .8 }, lnk = { a: 'left', h: .8 };
  text(Math.round(iasOf(me.V, h) * U.k()), xl, y - 5, z, { ...ink, c: slow ? GOLD : INK }); text(U.name(), xl - 1, y + dy, 15, ink); text(me.n.toFixed(1) + 'G', xl - 3, y + dy + 21, 20, { ...ink, c: me.n > me.p.tol ? GOLD : INK });
  if (Math.abs(me.ps) > 12) text(me.ps > 0 ? '에너지 ▲' : '에너지 ▼', xl - 6, y + dy + 42, 13, { ...ink, f: KR, c: me.ps < 0 ? '#ffb3bb' : '#b9f5c9' });
  text(U.high(h).toLocaleString('en-US'), xr, y - 5, z, { ...lnk, c: room < 500 ? '#ff9aa5' : INK }); text(U.unitH() + rise, xr - 1, y + dy, 15, lnk); if (!slim || me.M > .7) text('M' + me.M.toFixed(2).replace('0.', '.'), xr - 3, y + dy + 21, 20, lnk);
  if (keysOn() && !bare && y + R + 46 > keysY() - 30) return;      // 低い窓では、案内と重なる残弾の数字を後にする
  if (!touch && bare) text(me.ammo ? `탄 ${me.ammo}` : '탄 없음', xr, y + dy + 37, 14, { a: 'left', f: KR, w: 600, c: left < .2 ? '#ff9aa5' : INK }); else if (!touch) text(me.ammo || '탄 없음', x, y + R + 19, me.ammo ? 26 : 16, { c: left < .2 ? '#ff9aa5' : INK, f: me.ammo ? NUM : KR });
  if (!touch && me.msl) { const a = `${me.msl.K.name} ${me.msl.n || '없음'}`, b = `플레어 ${me.flares || '없음'}`, ca = me.msl.n ? INK : '#d5defa', cb = me.flares > 5 ? INK : '#ff9aa5'; if (bare) { text(a, xr, y + dy + 55, 14, { a: 'left', f: KR, w: 600, c: ca }); text(b, xr, y + dy + 73, 14, { a: 'left', f: KR, w: 600, c: cb }); } else { text(a, x - 10, y + R + 43, 15, { a: 'right', f: KR, w: 600, c: ca }); text(b, x + 10, y + R + 43, 15, { a: 'left', f: KR, w: 600, c: cb }); } }
}
/* 相手がこちらを狙っている方向 */
const tight = () => inside() || H < 560;
function drawThreat(me, foe) {
  if (tight()) return;                                    // 狭い時と操縦席では文字と重なるので、矢印の方を大きくして知らせる
  if (!fight.hot) return; const R = gaugeR(); for (const e of fight.them) {
  const th = aimAt(e, me, 0); if (!e.alive || th.r > 1600 || th.off > .42) continue;
  const s = spot(e.pos), hot = clamp(1.25 - th.r / 1600, .25, 1), wide = lerp(.10, .30, hot), a = s.on ? Math.atan2(s.y - CY, s.x - CX) : Math.atan2(-s.vy, s.vx);
  if (!s.on || Math.hypot(s.x - CX, s.y - CY) > R * .75) { g.lineCap = 'round'; arcAt(CX, CY, Math.min(R - 15, CY - 113), a - wide, a + wide, 4 + hot * 5, `rgba(255,70,40,${.45 + hot * .55})`); g.lineCap = 'butt'; } }      // 正面に見えている時は出さない
}
/* 傷んだ所を上から見た形で示す */
function drawBody(me) {
  if (me.hp >= 99.5) return; const h = me.p.hull, k = 44 / me.p.len, x = touch ? 46 : 58, y = H - (touch ? H * .5 : 74), f = me.fit, P = (x0, z) => [x + z * k, y - x0 * k];
  const col = v => v > .75 ? 'rgba(255,255,255,.9)' : v > .35 ? GOLD : RED, poly = (pts, c) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.strokeStyle = 'rgba(4,16,52,.6)'; g.lineWidth = 3; g.stroke(); g.fillStyle = c; g.fill(); }, [l, ls, t, ts, b] = h.wing;
  for (const s of [1, -1]) poly([P(l, 0), P(l + ls * b, s * b), P(t + ts * b, s * b), P(t, 0)], col(s > 0 ? f.wingR : f.wingL)); const [s0, s1, sb] = h.stab; poly([P(s1, 0), P(s0 + (s1 - s0) * .4, sb), P(s0, sb), P(s0, -sb), P(s0 + (s1 - s0) * .4, -sb)], col(f.tail));
  const [b0, b1, , , bz] = h.body; poly([P(b1, 0), P(b1 * .6, bz), P(b0, bz * .8), P(b0, -bz * .8), P(b1 * .6, -bz)], col(clamp(me.hp / 100, 0, 1))); const [e0, e1] = h.eng; if (f.engine < .97) poly([P(e1, bz * .7), P(e0, bz * .7), P(e0, -bz * .7), P(e1, -bz * .7)], col(f.engine));
  text(`${Math.max(1, Math.ceil(me.hp))}%`, x, y + me.p.len * .5 * k + 15, 14, { c: me.hp < 40 ? '#ff9aa5' : INK });
}

function drawSight(me, foe) {                 // 機首の十字と照準。照準を敵機に重ねて撃つ
  const s = aimAt(me, foe, 0), S = LOOK[me.type].pit.sight, near = foe.alive && fight.hot && s.r < 1300 && s.off < .9 && me.ammo, green = inside() && S === 'hud', ink = green ? GREEN : '#fff', shade = green ? 'rgba(0,30,12,.35)' : 'rgba(4,16,52,.45)';
  const c = spot(mad(vis(me).pos, vis(me).n, near ? Math.max(300, s.r) : 1000)), q = near ? 5 : 9;
  if (c.on) for (const [w, k] of [[4.5, shade], [2, near && !green ? 'rgba(255,255,255,.65)' : ink]]) { line(c.x - q - 5, c.y, c.x - 4, c.y, w, k); line(c.x + 4, c.y, c.x + q + 5, c.y, w, k); line(c.x, c.y + 4, c.x, c.y + q + 3, w, k); }
  if (!near) return;
  const reach = me.p.sight.v * 1.05, p = spot(add(vis(foe).pos, mul(sub(me.nose, s.a), s.r))), ok = s.err < me.p.sight.gate / s.r + .002 && s.r < reach; if (!p.on) return;
  const R = clamp(wingOf(foe) * .55 * focal() / p.z, 15, 76), old = S === 'k14' || S === 'own' || S === 'asp3' || S === 'asp', col = ok ? RED : ink;
  if (old) for (const [w, k] of [[5, shade], [2.6, col]]) { g.fillStyle = k; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, x = p.x + Math.cos(a) * (R + 4), y = p.y + Math.sin(a) * (R + 4); g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-w * 1.5, 0); g.lineTo(0, -w * .8); g.lineTo(w * 1.5, 0); g.lineTo(0, w * .8); g.fill(); g.restore(); } }      // ジャイロ照準器の菱形の輪。相手の翼幅に合わせて開閉する
  else { arcAt(p.x, p.y, R + 4, 0, 6.3, 6, shade); arcAt(p.x, p.y, R + 4, 0, 6.3, 2.4, col); }
  const f = clamp(1 - (s.r - 150) / (reach - 150), 0, 1); if (f > 0) arcAt(p.x, p.y, R + 11, -PI / 2, -PI / 2 + f * 2 * PI, 3.5, col);    // 近いほど長くなる距離の弧
  g.fillStyle = shade; g.beginPath(); g.arc(p.x, p.y, 4.4, 0, 6.3); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(p.x, p.y, 2.6, 0, 6.3); g.fill();
  if (HITFX.S.kind < 2) HITFX.mark(p.x, p.y);
}

/* 画面の外にいる機体を指す矢印の置き場所。m は左右の余白 */
const edgeOf = (p, m, top, bottom) => { const a = Math.atan2(-p.vy, p.vx), k = Math.min((W / 2 - m) / Math.max(.001, Math.abs(Math.cos(a))), (Math.sin(a) < 0 ? CY - top : bottom - CY) / Math.max(.001, Math.abs(Math.sin(a)))); return { a, x: CX + Math.cos(a) * k, y: CY + Math.sin(a) * k }; };
/* 端の矢印の文字が、速さ・高さの数字に重なる時は上か下へ逃がす(縦長の画面) */
const offGauge = (x, y) => Math.abs(Math.abs(x - CX) - gaugeR() - 38) < 76 && y > CY - 62 && y < CY + 84 ? CY + (y < CY + 10 ? -72 : 96) : y;
/* 指で押すボタンの下に矢印や文字が隠れないように、重なったら一番近い空きへずらす。gauge は、速さと高さの数字も避ける */
const PADS = ['order', 'duo', 'tip', 'swap', 'move', 'look', 'brake', 'fire', 'msl', 'flare', 'redo'], slimW = () => W < 520; let padBox = [], padAt = -9;
function keepOff(x, y, w, h, gauge) {
  if (!touch || $('pad').hidden) return [x, y]; if (Math.abs(clock - padAt) > .2) { padAt = clock; padBox = PADS.map(k => $(k).getBoundingClientRect()).filter(r => r.width).map(r => [r.left, r.top, r.right, r.bottom]); }
  const R = gaugeR(), box = [...padBox, ...(fight?.me.hp < 99.5 ? [[12, H * .5 - 28, 80, H * .5 + 46]] : []), ...(slimW() && fight?.rush && !faceoff(fight) ? [[W - 74, 60, W, 134], [W - 152, 98, W - 74, 118]] : []), ...(feed.length && feedBox ? [feedBox] : [])], B = gauge && !cam.pit ? [...box, [CX - R - 78, CY - 34, CX - R + 8, CY + 60], [CX + R - 8, CY - 34, CX + R + 78, CY + 60]] : box, on = (x, y) => B.some(b => x + w > b[0] - 3 && x - w < b[2] + 3 && y + h > b[1] - 3 && y - h < b[3] + 3); if (!on(x, y)) return [x, y];
  let best = null, top = 1e9; for (const b of B) for (const [a, c] of [[x, b[1] - h - 4], [x, b[3] + h + 4], [b[0] - w - 4, y], [b[2] + w + 4, y]]) { const d = Math.hypot(a - x, c - y); if (d < top && a > w && a < W - w && c > 76 + h && c < H - h - 6 && !on(a, c)) { top = d; best = [a, c]; } } return best || [x, y];
}
function drawFoeTag(me, foe) {
  if (!foe.alive) return;
  if (foe.pup && (foe.pup.k !== 'stalk' || foe.ace)) return RUSH.mark(foe);
  const p = spot(vis(foe).pos), d = len(sub(foe.pos, me.pos)), no = foe.nick ? `${foe.nick}  ` : foe.ward ? `${foe.p.name}  ` : many() ? `${foe.no}  ` : '', dh = foe.pos[1] - me.pos[1], m = 40, low = foe.V < foe.Vs * 1.5;
  const lv = Math.abs(dh) < 75 ? '같은 고도' : `${dh > 0 ? '▲' : '▼'} ${U.alt(Math.abs(dh))}`, bottom = H - (touch ? (H > W ? 230 : 60) : 60);
  if (p.on && p.x > m && p.x < W - m && p.y > 84 && p.y < bottom) {
    if (shadowOn() && d < 340) return;
    const size = wingOf(foe) * focal() / p.z, z = clamp(size * .75, 13, 130) + 46 * smooth(markT / .35), q = Math.min(12, z * .5);
    if (size < 7) { g.fillStyle = 'rgba(24,34,44,.75)'; g.beginPath(); g.arc(p.x, p.y, 1.9, 0, 6.3); g.fill(); }             // 遠くの機影は肉眼と同じく黒い点に見える
    if (size < 60 || (!fight.hot || many()) && !shadowOn()) for (const [w, k] of [[4.5, 'rgba(4,16,52,.4)'], [2, RED]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.moveTo(p.x + a * z, p.y + b * (z - q)); g.lineTo(p.x + a * z, p.y + b * z); g.lineTo(p.x + a * (z - q), p.y + b * z); } g.stroke(); }
    const up = p.y - z > 150, lx = clamp(p.x, 62, W - 62), R = gaugeR(); let t = up ? p.y - z - 38 : p.y + z + 22; if (Math.abs(lx - CX) > R - 30 && Math.abs(t - CY) < 78) t = CY - 92;       // 速度・高度の数字に重なる時は上へ逃がす
    if (underTitle(lx, t + 8)) return;
    text(`${no}${fight.mixed && !foe.nick && !foe.ward ? `${foe.p.name}  ` : ''}${U.dist(d)}`, lx, t, 21, { h: .8 }); text(slimW() ? lv : `${Math.round(iasOf(foe.V, foe.pos[1]) * U.k() / 10) * 10}${U.name()}  ${lv}`, lx, t + 18, 14, { f: KR, c: low ? GOLD : INK });
    if (foe.hp < 99) { const by = up ? t - 15 : t + 30; g.fillStyle = 'rgba(4,16,52,.6)'; g.fillRect(lx - 27, by, 54, 6); g.fillStyle = RED; g.fillRect(lx - 26, by + 1, 52 * clamp(foe.hp / 100, 0, 1), 4); }
    return;
  }
  // 画面の外:端に矢印。何時方向かも出す
  const E = edgeOf(p, slimW() ? 24 : 46, 100, bottom), a = E.a, [px, py] = keepOff(E.x, E.y, 18, 18);
  const th = tight() && fight.hot ? aimAt(foe, me, 0) : null, hot = th && th.r < 1600 && th.off < .42 ? 1 + .30 * clamp(1.25 - th.r / 1600, .25, 1) : 1;
  g.save(); g.translate(px, py); g.rotate(a); g.scale(hot, hot); g.fillStyle = RED; g.strokeStyle = hot > 1 ? '#fff' : 'rgba(4,16,52,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(21, 0); g.lineTo(-10, -16); g.lineTo(-3, 0); g.lineTo(-10, 16); g.closePath(); g.stroke(); g.fill(); g.restore();
  const [tx, ty] = keepOff(clamp(px - Math.cos(a) * 62, 62, W - 62), offGauge(clamp(px - Math.cos(a) * 62, 62, W - 62), clamp(py - Math.sin(a) * 42, 100, bottom)), 52, 20, true);
  if (underTitle(tx, ty)) return;
  text(`${no}${clockOf(me, mul(sub(foe.pos, me.pos), 1 / d))}시 ${U.dist(d)}`, tx, ty - 9, 17, { f: KR, w: 800 }); text(lv, tx, ty + 10, 14, { f: KR });
}

/* KF-16・MiG-29 の前方表示装置。緑の線で、姿勢の目盛りと進行方向も出す */
function drawGlass(me) {
  const kt = LOOK[me.type].pit.unit === KT, k = kt ? 1.94384 : 3.6, F = focal(), c = spot(mad(vis(me).pos, vis(me).n, 1000)), v = spot(mad(vis(me).pos, me.f, 1000)); if (!c.on) return;
  const w = F * .155, tilt = Math.atan2(dot(view.r, UP), dot(view.up, UP)), px = F, pitch = Math.asin(clamp(me.nose[1], -1, 1)); g.save(); g.beginPath(); g.rect(c.x - w * 1.25, c.y - w * 1.05, w * 2.5, w * 2.3); g.clip(); g.strokeStyle = g.fillStyle = GREEN; g.lineWidth = 1.7; 
  g.save(); g.translate(c.x, c.y); g.rotate(-tilt); g.font = `600 13px ${NUM}`; g.textBaseline = 'middle'; for (let a = -90; a <= 90; a += 5) { const y = (pitch - a * DEG) * px; if (Math.abs(y) > w * 1.5) continue; const L = a ? w * .34 : w * .9, G = w * .20; g.setLineDash(a < 0 ? [6, 5] : []); g.beginPath(); g.moveTo(-L - G, y + (a ? Math.sign(a) * 6 : 0)); g.lineTo(-L - G, y); g.lineTo(-G, y); g.moveTo(G, y); g.lineTo(L + G, y); g.lineTo(L + G, y + (a ? Math.sign(a) * 6 : 0)); g.stroke(); if (a) { g.textAlign = 'right'; g.fillText(Math.abs(a), -L - G - 5, y); } } g.setLineDash([]); g.restore();
  if (v.on) { g.beginPath(); g.arc(v.x, v.y, 6, 0, 6.3); g.moveTo(v.x - 15, v.y); g.lineTo(v.x - 6, v.y); g.moveTo(v.x + 6, v.y); g.lineTo(v.x + 15, v.y); g.moveTo(v.x, v.y - 6); g.lineTo(v.x, v.y - 12); g.stroke(); }      // 実際に進んでいる向き
  g.restore(); const s = { c: GREEN, h: .35 }, h = me.pos[1], L = { ...s, a: 'right' }, Rt = { ...s, a: 'left' }, xl = c.x - w * .70, xr = c.x + w * .70;
  text(Math.round(iasOf(me.V, h) * k), xl, c.y, 19, L); text(kt ? 'kt' : 'km/h', xl, c.y + 17, 11, L); text((kt ? Math.round(h * 3.28084 / 10) * 10 : Math.round(h / 10) * 10).toLocaleString('en-US'), xr, c.y, 19, Rt); text(kt ? 'ft' : 'm', xr, c.y + 17, 11, Rt);
  text(me.n.toFixed(1) + 'G', xl, c.y - w * .55, 16, L); text(me.M.toFixed(2), xl, c.y + w * .55, 15, L); text(`GUN ${me.ammo}`, xl, c.y + w * .78, 14, L); if (me.msl) { text(`${me.msl.K.name.replace('AIM-9M', 'SRM')} ${me.msl.n}`, xl, c.y + w * .78 + 18, 14, L); text(`FLR ${me.flares}`, xr, c.y + w * .78 + 18, 14, Rt); }
}

let ammoShown = -1;
const inside = () => cam.pit > .5;
const say = (s, c, t = 2.2) => { note = { s: tidy(s), c, t }; };
function drawHud() {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H); if (mode === 'review') return labelReview(); if (mode === 'drill') return labelCase(); if (mode === 'demo') return labelDemo(); if (mode !== 'fight' || paused || RU.pick) return;
  if (KC.on && KC.K.full) return KC.hud();
  if (ACEIN.on) return ACEIN.hud();
  if (RUSH.cut) return RUSH.hud();
  HITFX.draw();
  const { me, foe } = fight; if (touch && me.ammo !== ammoShown) { ammoShown = me.ammo; $('left').textContent = me.ammo || '탄 없음'; }
  const glass = inside() && LOOK[me.type].pit.sight === 'hud';
  if (view.open > .5) { if (prefs.hud) drawTeam(me, foe); if (fight.run) runOpening(); else if (fight.duty) drawOpening(); return; }                // 隊形を見せている間は計器を出さない
  if (me.alive && !fight.over) { if (glass) drawGlass(me); if (prefs.hud && fight.team) { drawTeam(me, foe); if (fight.wards?.length) drawWards(me); if (fight.hot && tight()) drawHunters(me, foe); drawCry(me, foe); drawMate(me, foe); } if (prefs.hud && !(faceoff(fight) && fight.now < DUEL.READY)) drawFoeTag(me, foe); if (shadowOn()) drawSlot(me); else drawSight(me, foe); if (prefs.hud || glass) drawSeeker(me, foe); if (prefs.hud) { drawThreat(me, foe); if (!glass && !(shadowOn() && BESIDE.k > .5)) drawGauges(me, foe); drawBody(me); drawInbound(me); } }
  if (prefs.hud || fight.rush) RUSH.draw();
  const D = fight.drill, left = Math.max(0, Math.ceil(D ? D.D.T - fight.now : fight.limit - fight.t)); if (fight.run) drawRun(); else if (!fight.net) text(D ? `${left}초` : `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`, slimW() ? D ? W / 2 - 26 : 16 : W / 2, 34, D ? 24 : 36, { a: slimW() && !D ? 'left' : 'center', c: left <= (D ? 3 : 15) ? GOLD : INK, f: D ? KR : NUM, h: .8 });
  const task = fight.duty && !fight.run && !fight.over ? drawDuty() : null, top_y = (W < 520 ? 88 : 80) + (task ? 28 : 0) + (fight.run ? W < 520 ? 48 + runTop() : runTop() : 0); if (task) text(task[0], task[2], task[3] + (W < 520 ? 30 : 38), W < 520 ? 15 : 17, { f: KR, c: task[1] });
  if (!fight.run) drawPops(); if (fight.team) { drawRoster(); drawFeed(); if (!fight.over && !me.alive) { const n = fight.us.find(o => o.alive), y = top_y; if (n) lines2(n.net ? `격추당했습니다. ${n.nick}의 화면을 봅니다` : `격추당했습니다. ${n.no}번기로 이어서 싸웁니다`, W / 2, y, W < 520 ? 16 : 19, { c: PINK }); } }
  if (fight.over || !me.alive) return;
  const bad = fight.team ? worst(me) : foe, th = bad ? aimAt(bad, me, 0) : { r: 9e9, off: 9 }, danger = fight.hot && th.r < 1000 && th.off < .22, s = aimAt(me, foe, 0), edge = me.V < me.Vs * 1.16, q = inbound(fight, me), mv = moveNow(me), arms = fight.hot ? armState(me) : null;
  const m = D?.res ? drillSay() : D?.wait ? note ? [note.s, note.c] : drillSay() : me.stall ? ['실속! 속도가 붙을 때까지 기다리세요', GOLD] : me.save ? ['지면 접근, 자동으로 끌어올리는 중', GOLD] : q ? [`미사일! ${clockOf(me, q.dir)}시 방향, ${me.flares ? touch ? '플레어와 ' : 'G 플레어와 ' : ''}급선회`, '#ff8a96'] : mv ? [mv, GOLD] : note ? [note.s, note.c] : edge ? ['실속 직전, 내려가서 속도를 벌어야 합니다', GOLD] : me.strain > .55 ? ['G를 오래 견뎌 눈앞이 어두워집니다', GOLD]
    : shadowOn() ? shadowSay() : !fight.hot ? ['스쳐 지나가면 사격 개시', INK] : danger ? [`${clockOf(me, mul(th.dir, -1))}시 방향에서 조준 중, 급선회!`, '#ffb3bb'] : fight.t < 9 && s.off < .5 && s.r < 1300 ? [HANDS.on() && prefs.auto ? '조준이 맞으면 저절로 쏩니다' : '조준점을 적기에 겹치고 쏘세요', INK] : arms;
  if (m && fight.rush) RUSH.retell(m, q);
  if (crawl > 0 && !touch) text('화면이 느리면 브라우저의 하드웨어 가속을 켜 보세요', W / 2, H - 104, 14, { f: KR, w: 600 });
  if (m && m[0] && (alarm(m[1]) || !(RU.pops.some(p => p.big && p.t >= 0) || fight.run && RU.big))) lines2(m[0], W / 2, top_y, W < 520 ? 16 : 19, { c: m[1] });      // 大きな字が出ている間は、急ぎの知らせだけを出す
  if (D?.wait) drillLines();
  drawMoves(me);
  if (fight.t < 8 && !fight.run?.no && !touch && H > 420 && !(hint.id && hint.since > .2 && !me.move && !D?.wait)) {            // 始めの数秒だけ、キーの案内を出す
    const a = prefs.ctl === 'auto' && !inside() ? '방향키 기수' : `←→ 롤   ${(prefs.ctl === 'direct') !== prefs.flip ? '↓' : '↑'} 당기기`, L = shadowOn() ? [a, '손을 떼면 옆자리를 지킵니다'] : [a, 'Space 사격', ...(fight.rush ? ['Shift 회피'] : []), ...(me.msl ? ['F 미사일', ...(fight.rush ? [] : ['G 플레어'])] : []), band === 'pair' ? `1~${PAIRS.length} 편대 기동` : '1~9 전투기동'], M = shadowOn() ? ['X 감속', `C ${foe.p.name} 보기`, 'V 시점'] : ['X 감속', 'Z 속도 지키며 선회', 'C 적 보기', ...(many() ? ['T 표적 바꾸기'] : []), 'V 시점'], y = H - (prefs.tips || D ? 56 : 26);
    if (W >= 1100) text([...L, ...M].join('   '), W / 2, y, 15, { f: KR, w: 600 }); else { text(L.join('   '), W / 2, y - 22, 14, { f: KR, w: 600 }); text(M.join('   '), W / 2, y, 14, { f: KR, w: 600 }); }
  }
}
