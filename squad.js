'use strict';
/* ==================================================================
   編隊戦の画面。味方と相手の印、無線、僚機への命令、結果の数字
   誰を狙うか・どう助けるかは team.js、振り返りは teamlog.js
   ================================================================== */
const SKY = '#7cc0ff', PINK = '#ffb3bb';
let feed = [], markT = 0, cry = null;          // 無線の行、表的が替わった直後の秒数、助けを呼んだ僚機
const tellFeed = (s, c = INK, t = 4.5) => { s = wayOf(s); if (feed.length && feed[feed.length - 1].s === s) return; feed.push({ s, c, t }); if (feed.length > (H < 480 ? 3 : 5)) feed.shift(); };
const targets = () => fight.prey?.[0] || fight.them, many = () => fight?.team && targets().length > 1, mates = () => fight?.team ? fight.us.filter(o => o !== fight.me && o.alive && !o.net) : [];      // mates: 命令できる僚機。人(o.net)は入らない
/* 守りの機動は、表的ではなく自分を追っている相手に合わせる */
function rival() { const { me, foe, team } = fight, c = me.chaser; return team && c && c.alive && c !== foe && me.chaseT > .3 && len(sub(c.pos, me.pos)) < 1700 ? c : foe; }

/* ---------- 知らせ ---------- */
function radio(e) {
  voiceFor(e);
  const w = fight, me = w.me, n = o => whoIs(w, o); if (e.k === 'mark') { markT = .35; shot(2200, .04, .3); return; }
  if (e.k === 'down') {
    const k = e.kill, o = k.of; if (k.me) return; const mine = k.tag === 'me' && k.how !== 'crash';
    if (o.team) { const did = onSurf(o) ? sunkWord(o) : $t('squad_1'); if (mine && !w.run && !o.ward) medalKill(w, o, k.how, k.d); if (mine) { if (!w.run) pop([did, 0, 'kill'], 1, 0, w.kills.filter(k => k.of.team && k.tag === 'me' && k.how !== 'crash').length); shot(1300, .12, .7); shot(1900, .20, .6); } if (!(w.run && mine)) tellFeed(k.how === 'crash' ? $t('squad_2', n(o)) : mine ? $t('squad_3', n(o), did) : k.by ? $t('squad_4', n(k.by), n(o), did) : `${n(o)} ${onSurf(o) ? did : $t('squad_5')}`, mine ? GOLD : SKY, 6); }
    else { tellFeed(k.how === 'crash' ? $t('squad_2', n(o)) : k.how === 'ground' ? $t('squad_6', n(o)) : $t('squad_7', n(o)), PINK, 6); shot(300, .25, .8); }
    return showOrder();
  }
  const o = e.who; if (e.what === 'wave') { const a = o || fight.them.find(q => q.alive), d = a && norm(sub(a.pos, me.pos)); shot(1300, .10, .5); return tellFeed($t('squad_9', d ? $t('squad_8', clockOf(me, d)) : ''), PINK, 6); }
  if (e.what === 'aa') { shot(1300, .10, .5); voiceGround('aa'); return tellFeed($t('squad_10'), PINK, 5); }
  if (e.what === 'lume') { voiceGround('lume'); return tellFeed($t('squad_11'), SKY, 4); }
  if (e.what === 'ward') { cry = { o, on: e.on, t: fight.now }; shot(1600, .06, .5); return tellFeed($t('squad_13', o.p.name, touch || !many() ? '' : $t('squad_12')), GOLD, 7); }
  const s = n(o); if (!me.alive && e.what === 'six') return; if (e.what === 'pair') { const q = sayPair(e); return q ? tellFeed(`${s}: ${q}`, SKY, 3.4) : undefined; }
  if (e.what === 'engage') return tellFeed(mates().length > 1 ? $t('squad_14') : $t('squad_15', s), SKY, 3);
  if (e.what === 'help') { shot(1600, .06, .5); cry = { o, t: fight.now }; return tellFeed(o.net ? $t('squad_16', s) : $t('squad_17', s, touch || !many() ? '' : $t('squad_12')), GOLD, o.net ? 4 : 7); }
  if (e.what === 'safe') return tellFeed($t('squad_18', s), SKY, 3);
  if (e.what === 'six') { const d = norm(sub(e.on.pos, me.pos)); shot(1600, .06, .5); return tellFeed($t('squad_21', s, clockOf(me, d), dot(d, cross(horiz(me.f), UP)) < 0 ? $t('squad_19') : $t('squad_20')), PINK, 4); }
}
/* 命令に従う機体の呼び名。各自で戦わせている時は全員 */
const wing = () => { const o = fight.order === 'free' ? null : guardOf(fight); return o && mates().length > 1 ? $t('squad_22', o.no) : $t('squad_23'); };
/* 命令と表的。キーでもボタンでも同じ所を通る */
function orderTeam(k) {
  if (mode !== 'fight' || !fight.team || fight.over) return; if (paused) pause(false); if (k === 'mine' && fight.dry && AMMO.hand(fight)) return tellFeed($t('squad_24'), INK, 2.8); if (!giveOrder(fight, k)) return say($t('squad_25'), INK, 1.6);
  voiceOrder(k);
  tellFeed($t('squad_26', ORDER[k].say), INK, 2.6); tellFeed($t('squad_27', mates()[0].no, ORDER[k].back), SKY, 3.4); shot(1800, .05, .4); showOrder();
}
/* 助けを呼んでいて、まだ追われている僚機 */
const caller = () => { const o = cry && fight.now - cry.t < 8 ? cry.o : null; return o && o.alive && o !== fight.me && fight.all.includes(o) && hunterOf(o)?.alive ? o : null; }, hunterOf = o => o.ward ? cry?.on : o.net ? o.hunted : o.chaser;
function swapFoe() {                           // 僚機が助けを呼んだ直後なら、その後ろの相手を選ぶ。落とされて見守っている間は、見る機体を替える
  if (mode === 'fight' && fight.net && !fight.me.alive && MEET.peek()) return;
  if (mode !== 'fight' || !many() || fight.over || fight.cleared || !fight.me.alive) return; const o = caller(), e = o && hunterOf(o); cry = null;
  if (e && e.alive && e !== fight.foe) voice('me', 'coming', { pri: 2, ttl: 1.2 });
  if (e && e.alive && e !== fight.foe) { setFoe(fight, e, 9); return tellFeed($t('squad_28', o.ward ? o.p.name : whoIs(fight, o)), INK, 2.8); }
  if (!nextFoe(fight)) say($t('squad_29'), INK, 1.4); }
function showOrder() { const m = (mates().length > 0 || AMMO.lends(fight)) && !fight.drill && !shadowOn(); $('order').hidden = !m; $('swap').hidden = !many() || targets().filter(o => o.alive).length < 2; if (m) { $('orderN').textContent = fight.dry && !fight.mop ? $t('squad_30') : TELL[fight.order][0]; $('order').setAttribute('aria-label', $t('squad_31', TELL[fight.order][0])); } else openOrders(false); }

/* ---------- 印 ---------- */
const corners = (x, y, z, q, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.moveTo(x + a * z, y + b * (z - q)); g.lineTo(x + a * z, y + b * z); g.lineTo(x + a * (z - q), y + b * z); } g.stroke(); };
function drawTeam(me, foe) {                   // 表的以外の機体。味方は青い三角と番号、相手は細い角かっこ
  const low = H - (touch ? H > W ? 230 : 40 : 60), used = [], glass = inside() && LOOK[me.type].pit.sight === 'hud'; { const p = spot(vis(foe).pos), z = clamp(extentOf(foe) * focal() / p.z * .72, 13, 130); if (p.on && foe.alive) used.push([clamp(p.x, 62, W - 62), p.y - z > 150 ? p.y - z - 28 : p.y + z + 32, 62, 46]); const T = faceoff(fight) ? MEET.title() : titleBox(); if (T) used.push(T); }
  const free = (x, y, w, h) => { if (used.some(q => Math.abs(q[0] - x) < q[2] + w && Math.abs(q[1] - y) < q[3] / 2 + h / 2)) return false; used.push([x, y, w, h]); return true; };      // 文字が重なる時は、近い機体の分だけ出す
  const clear = (x, y, w) => x - w > 4 && x + w < W - 4 && !onPad(x - w, y - 8, x + w, y + 8) && !underPop(x, y) && (glass || Math.abs(Math.abs(x - CX) - tapeX()) > 56 + w || y < CY - tapeH() - 26 || y > CY + tapeH() + (x < CX ? 80 : 50));      // 速さと高さの数字、ボタン、撃墜の字の上には書かない
  for (const o of nearFirst(fight.all)) {
    if (o === me || o === foe || o.ward || !o.alive) continue; const v = vis(o), p = spot(v.pos), d = len(sub(o.pos, me.pos)), sos = !o.team && (o.net ? o.huntT > 0 : o.chaser && o.chaseT > 1), c = o.team ? RED : sos ? GOLD : SKY; if (!p.on || p.x < 12 || p.x > W - 12 || p.y < 50 || p.y > low) continue;
    const size = extentOf(o) * focal() / p.z, z = clamp(size * .66, 8, 90);
    if (o.team) { if (size < 70) { corners(p.x, p.y, z, z * .42, 3, 'rgba(4,14,32,.32)'); corners(p.x, p.y, z, z * .42, 1.1, c); } const s = `${o.nick || o.no}  ${U.dist(d)}`; let n = 27; if (o.nick) { g.font = `700 12px ${KR}`; n = g.measureText(s).width / 2 + 4; } if (d < 3000 && clear(p.x, p.y + z + 11, n) && free(p.x, p.y + z + 11, n, 13)) text(s, p.x, p.y + z + 11, 12, { c: '#ffc2c9', h: .5, ...(o.nick && { f: KR }) }); continue; }
    const y = p.y - clamp(size * .36, 8, 70) - 7, blink = sos && !calm.matches && Math.sin(clock * 11) < -.2; g.beginPath(); g.moveTo(p.x, y + 5); g.lineTo(p.x - 6.5, y - 5); g.lineTo(p.x + 6.5, y - 5); g.closePath(); g.lineWidth = 3; g.strokeStyle = 'rgba(4,16,52,.55)'; g.stroke(); if (!blink) { g.fillStyle = c; g.fill(); }
    if (d > 4500) continue; const put = (s, w, big, f) => { const q = [y - 15, p.y + clamp(size * .36, 8, 70) + 14].find(q => clear(p.x, q, w) && free(p.x, q, w, 14)); if (q) text(s, p.x, q, big, { c, f }); return q; }; if (o.net) { g.font = `700 14px ${KR}`; put(sos ? $t('squad_32', o.nick) : o.nick, g.measureText(o.nick).width / 2 + (sos ? 26 : 6), 14, KR); continue; } if (!sos || !put($t('squad_33', o.no), 42, 13, KR)) put(o.no, 9, 14, NUM);
  }
}
/* 画面の外から自分を狙っている相手(表的は drawFoeTag が別に示す) */
function drawHunters(me, foe) {
  for (const e of fight.them) { if (e === foe || !e.alive) continue; const t = aimAt(e, me, 0); if (t.r > 1600 || t.off > .42) continue; const p = spot(vis(e).pos); if (p.on && p.x > 40 && p.x < W - 40 && p.y > 80 && p.y < H - 40) continue;
    const E = edgeOf(p, slimW() ? 22 : 40, 104, soleY() - 6), a = E.a, [x, y] = keepOff(E.x, E.y, 24, 17, true);
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = RED; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(14, 0); g.lineTo(-7, -11); g.lineTo(-2, 0); g.lineTo(-7, 11); g.closePath(); g.stroke(); g.fill(); g.restore(); text(e.no, x - Math.cos(a) * 21, y - Math.sin(a) * 21, 13, { c: PINK }); }
}
/* 画面の端に出す矢印が表的の矢印と重なる時は、横へずらす */
function besideFoe(x, y, foe, bottom) {
  const q = spot(vis(foe).pos), side = Math.abs(x - CX) > W / 2 - 60; if (!foe.alive || q.on && q.x > 40 && q.x < W - 40 && q.y > 84 && q.y < bottom) return [x, y]; const e = edgeOf(q, slimW() ? 24 : 46, 100, bottom), d = side ? y - e.y : x - e.x;
  if (Math.abs(x - e.x) < 130 && Math.abs(y - e.y) < 74) side ? y = e.y + (d < 0 && e.y > 190 || e.y > bottom - 90 ? -74 : 74) : x = e.x + (d < 0 ? -130 : 130); return [x, y];
}
/* 編隊の機動の間と編隊の訓練、동반 출격 では、画面の外にいる僚機の方向も出す。何人もいれば、名前と距離はいちばん近い1人だけに付け、ほかは小さな矢印だけ */
function drawMate(me, foe) {
  const bottom = H - (touch && H > W ? 230 : 60), far = o => len(sub(o.pos, me.pos)), L = (fight.net?.duo ? fight.net.mates : [fight.pair?.b || (fight.drill?.pair ? fight.us.find(o => o !== me) : null)]).filter(o => o?.alive && caller() !== o).map(o => ({ o, p: spot(vis(o).pos), d: far(o) })).filter(({ p }) => !(p.on && p.x > 12 && p.x < W - 12 && p.y > 50 && p.y < bottom)).sort((a, b) => b.d - a.d);
  L.forEach(({ o, p, d }, i) => {
    const near = i === L.length - 1, k = near ? 1 : .72; let { a, x, y } = edgeOf(p, slimW() ? 20 : 36, 100, bottom); [x, y] = keepOff(...besideFoe(x, y, foe, bottom), 13, 13); g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.globalAlpha = near ? 1 : .8; g.fillStyle = SKY; g.strokeStyle = 'rgba(4,16,52,.6)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(13, 0); g.lineTo(-7, -10); g.lineTo(-2, 0); g.lineTo(-7, 10); g.closePath(); g.stroke(); g.fill(); g.restore(); if (!near) return;
    const s = o.net ? o.nick : $t('squad_23'); g.font = `700 14px ${KR}`; const n = Math.max(26, g.measureText(s).width / 2 + 2), X = clamp(x - Math.cos(a) * (24 + n), 24 + n, W - 24 - n), [tx, ty] = keepOff(X, offGauge(X, clamp(y - Math.sin(a) * 32, 104, bottom)), n, 17, true), F = foeTagWas; if (F && tx + n > F[0] && tx - n < F[2] && ty + 17 > F[1] && ty - 17 < F[3]) return; text(s, tx, ty - 8, 14, { f: KR, c: SKY }); text(U.dist(d), tx, ty + 8, 13, { c: SKY });      // 相手の札に重なる時は矢印だけ
  });
}
/* 画面の外で助けを呼んでいる僚機。その間は표적の釦が灯り、押すと追っている敵が表的になる */
let crying = false;
function drawCry(me, foe) {
  const o = caller(); if (crying !== !!o) { crying = !!o; $('swap').classList.toggle('now', crying); label($('swap'), crying ? $t('squad_34') : $t('squad_35')); } if (!o) return; const off = q => !(q.on && q.x > 12 && q.x < W - 12 && q.y > 50 && q.y < bottom), bottom = H - (touch && H > W ? 230 : 60), p = spot(vis(o).pos); if (!off(p)) return;
  let { a, x, y } = edgeOf(p, slimW() ? 22 : 40, 100, bottom); [x, y] = keepOff(...besideFoe(x, y, foe, bottom), 16, 16);
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = GOLD; g.strokeStyle = 'rgba(4,16,52,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(16, 0); g.lineTo(-8, -12); g.lineTo(-2, 0); g.lineTo(-8, 12); g.closePath(); g.stroke(); g.fill(); g.restore();
  const d = sub(o.pos, me.pos), r = len(d), X = clamp(x - Math.cos(a) * 58, 58, W - 58), [tx, ty] = keepOff(X, offGauge(X, clamp(y - Math.sin(a) * 38, 100, bottom)), 42, 19, true); text(o.ward ? o.p.name : o.net ? o.nick : $t('squad_22', o.no), tx, ty - 9, 15, { f: KR, c: GOLD }); text($t('squad_36', clockOf(me, mul(d, 1 / (r || 1))), U.dist(r)), tx, ty + 9, 13, { f: KR, w: 600, c: GOLD });
}
/* 残っている機体を、上の時計の両側に小さな機影で並べる。狭い画面では左上に2段 */
const PLANE = [[0, -7], [1.3, -2.5], [7, 2], [7, 3.6], [1.2, 2.2], [1, 4.8], [3, 6.4], [3, 7.4], [0, 6.6]];
function icon(x, y, c, dead, big = 1) {
  g.beginPath(); PLANE.forEach(([a, b], i) => i ? g.lineTo(x + a * big, y + b * big) : g.moveTo(x + a * big, y + b * big)); for (let i = PLANE.length - 2; i > 0; i--) g.lineTo(x - PLANE[i][0] * big, y + PLANE[i][1] * big); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 2.4; g.strokeStyle = DIM; g.stroke();
  if (dead) { g.lineWidth = 1; g.strokeStyle = 'rgba(242,255,244,.45)'; g.stroke(); } else { g.fillStyle = c; g.fill(); }
}
const rosterY = () => fight.run ? slimW() || H < 480 ? 71 : 92 : slimW() ? 52 : 30;
function drawRoster() {
  const w = fight, slim = W < 520; if (slim && w.drill || faceoff(w)) return; const tint = o => o === w.me ? '#fff' : o.team ? RED : o.hp < 45 ? GOLD : SKY, k = slim ? .82 : 1, gap = 19 * k, y = rosterY(); let x = SL + (slim ? 21 : 34); for (const L of shadowOn() ? [w.us] : GROUND.on() && !w.run ? [w.us, w.wards.filter(o => o.key)] : [w.us, w.them]) { for (const o of L) { onSurf(o) ? GROUND.icon(x, y, o, tint(o), k) : icon(x, y, tint(o), !o.alive, k); if (o === w.foe && o.alive && L.length > 1) board_(x - 5, x + 5, y + 13 * k, 1.8, RED); x += gap; } x += 9; }
}
let feedBox = null;                             // 無線の文が出ている所。hud.js の keepOff が避ける
function drawFeed() {
  const slim = W < 520, x = SL + (touch && H < 480 && mates().length ? 130 : 16), D = fight.drill; if (tiny() && !D) { feedBox = null; return; }      // 狭い画面では hud.js が知らせの行に出す
  let y = D && (D.wait || !slim) ? slim ? 206 : D.wait ? 130 : 76 : slim ? fight.run ? 128 + runTop() + MEET.rowsH() : fight.duty ? 146 : 118 : fight.run ? fight.net ? 182 + MEET.rowsH() / 5 : 156 : 62; if (!touch && mates().length && prefs.hud && !D && !shadowOn()) { text(`${wing()}: ${ORDER[fight.order].name}`, x, y, 16, { a: 'left', f: KR, c: SKY }); text($t('squad_37'), x, y + 21, 13.5, { a: 'left', f: KR, w: 600, c: '#e8eeff' }); y += 45; }
  feedBox = feed.length ? [x - 16, y - 12, 0, y + 21 * feed.length - 9] : null;
  for (const f of feed) { g.globalAlpha = clamp(f.t / .6, 0, 1); { const z = slim ? 12.5 : 14.5; g.font = `600 ${z}px ${KR}`; const w_ = g.measureText(f.s).width; feedBox[2] = Math.max(feedBox[2], x + w_ + 8); board_(x - 7, x + w_ + 8, y, z * 1.62, 'rgba(6,16,34,.42)'); if (f.c !== INK) board_(x - 7, x - 5, y, z * 1.62, f.c); } text(f.s, x, y + .5, slim ? 12.5 : 14.5, { a: 'left', f: KR, w: 600, c: f.c === '#ff8a96' ? '#ffc4ca' : f.c, h: 0 }); g.globalAlpha = 1; y += slim ? 21 : 24; }
}
/* いちばん危ない相手。警告の文に使う */
function worst(me) { let b = null, top = 0; for (const e of fight.them) { if (!e.alive) continue; const t = aimAt(e, me, 0); if (t.r < 1000 && t.off < .22) { const v = 1.2 - t.off - t.r / 1400; if (v > top) { top = v; b = e; } } } return b; }

/* ---------- 結果 ---------- */
function teamTally(row, shots) {
  const w = fight, K = w.kills, mine = K.filter(k => k.of.team && k.tag === 'me' && k.how !== 'crash').length, theirs = K.filter(k => k.of.team && k.tag === 'mate').length, runs = w.events.filter(e => e.k === 'gun' && e.by === 'me'), n = runs.reduce((s, e) => s + e.n, 0), h = runs.reduce((s, e) => s + e.hits, 0), left = L => `${L.filter(o => o.alive).length}/${L.length}`;
  if (shadowOn()) return shadowTally(row);
  return row($t('squad_38'), `${w.t / 60 | 0}:${String(Math.round(w.t) % 60).padStart(2, '0')}`) + (w.duty?.kind === 'strike' ? row($t('squad_39'), $t('squad_40', mine)) + (w.us.length > 1 ? row($t('squad_41'), $t('squad_40', theirs)) : '') + row($t('squad_42'), left(w.us)) + (w.me.ord ? (O => row($t('squad_43'), O.length ? $t('squad_44', O.filter(m => m.dmg > 0).length, O.length) : $t('squad_45')))(w.tape.ords.filter(m => m.by === w.me)) : '') : row($t('squad_46'), $t('squad_47', mine)) + (w.us.length > 1 ? row($t('squad_48'), $t('squad_47', theirs)) : '') + row($t('squad_42'), left(w.us)) + row($t('squad_49'), left(w.them))) + row($t('squad_50'), n ? $t('squad_51', h, n, (100 * h / n).toFixed(0)) : $t('squad_52')) + (w.me.msl ? row($t('squad_53'), shots('me')) : '');
}
function teamTrack(x, w, h) {                  // 全機の飛んだ跡を上から見る
  const F = shadowOn() ? { ...fight, all: fight.all.filter(o => !fight.them.includes(o)) } : fight, n = Math.ceil(F.over.t / TAPE), P = F.all.map(o => (F.tape[o.slot] || []).slice(0, n)), all_ = P.flat(), lo = i => all_.reduce((m, p) => Math.min(m, p[i]), 1e9), hi = i => all_.reduce((m, p) => Math.max(m, p[i]), -1e9), [x0, x1, z0, z1] = [lo(0), hi(0), lo(2), hi(2)], s = Math.min((w - 20) / Math.max(400, x1 - x0), (h - 20) / Math.max(400, z1 - z0)), X = p => w / 2 + (p[0] - (x0 + x1) / 2) * s, Z = p => h / 2 + (p[2] - (z0 + z1) / 2) * s;
  x.lineJoin = x.lineCap = 'round'; F.all.forEach((o, i) => { const L = P[i]; if (!L.length) return; const me = F.turns.some(q => q.slot === o.slot), c = o.team ? RED : me ? '#fff' : SKY; x.strokeStyle = c; x.globalAlpha = me ? 1 : .75; x.lineWidth = me ? 1.9 : 1.2; x.beginPath(); const end = o.down ? Math.min(L.length, Math.ceil(o.down / TAPE)) : L.length; for (let j = 0; j < end; j += 4) j ? x.lineTo(X(L[j]), Z(L[j])) : x.moveTo(X(L[j]), Z(L[j])); x.stroke(); x.globalAlpha = 1; x.fillStyle = c; x.beginPath(); x.arc(X(L[0]), Z(L[0]), 2.4, 0, 7); x.fill(); if (!o.alive) { const b = L[Math.max(0, end - 1)]; x.lineWidth = 2; x.beginPath(); for (const q of [-1, 1]) { x.moveTo(X(b) - 4.5, Z(b) - 4.5 * q); x.lineTo(X(b) + 4.5, Z(b) + 4.5 * q); } x.stroke(); } });
  const km = s * 1000; x.strokeStyle = 'rgba(201,214,248,.9)'; x.fillStyle = 'rgba(201,214,248,.9)'; x.font = `600 11px ${KR}`; x.textAlign = 'left'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(8, h - 8); x.lineTo(8 + km, h - 8); x.stroke(); x.fillText('1km', 10, h - 13);
}
$('swap').addEventListener('pointerdown', e => { e.preventDefault(); swapFoe(); });

const TEAL = '#7fe0c4';
/* 守る機体と止める機体の印。画面の外にいる時は、守る機体の方向だけ端に出す。助けを呼んでいる間は drawCry の金色の矢印に任せる */
function drawWards(me) {
  const guard = fight.duty.kind === 'guard', foe = fight.foe, low = H - (touch ? H > W ? 230 : 40 : 60), F = spot(vis(foe).pos), used = F.on ? [[F.x, F.y]] : [], R = gaugeR(), free = (x, y) => { if (used.some(q => Math.abs(q[0] - x) < 96 && Math.abs(q[1] - y) < 64) || Math.abs(Math.abs(x - CX) - R) < 74 && Math.abs(y - 34 - CY) < 60) return false; used.push([x, y]); return true; };      // 相手の札と、速さ・高さの数字に重なる時は名前を出さない
  let edge = !guard;
  for (const o of nearFirst(fight.wards)) {
    if (!o.alive || o === foe) continue; if (o.p.surf) { const p = spot(add(o.pos, [0, o.p.tall, 0])); if (p.on && p.x > 14 && p.x < W - 14 && p.y > 56 && p.y < low) { edge = true; const z = clamp(o.p.b * .5 * focal() / p.z, 0, 40), y = p.y - 7 - z * .4; for (const [w, c] of [[3.6, DIM], [0, RED]]) { g.beginPath(); g.moveTo(p.x, y + 5); g.lineTo(p.x - 4.5, y - 2.5); g.lineTo(p.x + 4.5, y - 2.5); g.closePath(); if (w) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); } else { g.globalAlpha = o.key ? 1 : .6; g.fillStyle = c; g.fill(); g.globalAlpha = 1; } } } continue; } const v = vis(o), p = spot(v.pos), d = len(sub(o.pos, me.pos)), col = o.team ? RED : TEAL, name = o.p.name;
    if (p.on && p.x > 14 && p.x < W - 14 && p.y > 56 && p.y < low) {
      const z = clamp(wingOf(o) * focal() / p.z * .34, 10, 130), y = p.y - z - 9; if (o.team) { corners(p.x, p.y, z, z * .4, 4, 'rgba(4,16,52,.35)'); corners(p.x, p.y, z, z * .4, 2, col); } else { g.beginPath(); g.moveTo(p.x, y + 6); g.lineTo(p.x - 7, y - 1); g.lineTo(p.x, y - 8); g.lineTo(p.x + 7, y - 1); g.closePath(); g.lineWidth = 3; g.strokeStyle = 'rgba(4,16,52,.55)'; g.stroke(); g.fillStyle = col; g.fill(); }
      edge = true; if (!free(p.x, p.y)) continue; text(`${name}  ${U.dist(d)}`, p.x, o.team ? p.y + z + 13 : y - 18, 13.5, { f: KR, c: o.team ? '#ffc2c9' : col }); if (o.hp < 99) { const by = o.team ? p.y + z + 24 : y - 33; g.fillStyle = 'rgba(4,16,52,.6)'; g.fillRect(p.x - 27, by, 54, 6); g.fillStyle = col; g.fillRect(p.x - 26, by + 1, 52 * clamp(o.hp / 100, 0, 1), 4); }
    } else if (!edge && !caller()?.ward) {
      edge = true; const e = edgeOf(p, slimW() ? 20 : 34, 112, low), [x, y] = keepOff(...besideFoe(e.x, e.y, foe, low), 13, 13); g.save(); g.translate(x, y); g.rotate(e.a); g.fillStyle = col; g.strokeStyle = 'rgba(4,16,52,.6)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(12, 0); g.lineTo(-6, -9); g.lineTo(-6, 9); g.closePath(); g.stroke(); g.fill(); g.restore(); const X = clamp(x - Math.cos(e.a) * 50, 56, W - 56), [tx, ty] = keepOff(X, offGauge(X, clamp(y - Math.sin(e.a) * 32, 104, low)), 36, 17, true); text(name, tx, ty - 8, 14, { f: KR, c: col }); text(U.dist(d), tx, ty + 8, 13, { c: col });
    }
  }
}
