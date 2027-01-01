'use strict';
/* ==================================================================
   当たった手ごたえと、落ちる前の傷。弾の跡・飛び散る外板・漏れる冷却液と燃料、照準の印、壊れた所のひと言、爆発をくぐった時の煤
   機体の網と塗装の側の仕事は wreck.js に頼む
   ================================================================== */
const HITFX = (() => {
const S = { mark: 0, span: 1, kind: 0, word: null, soot: 0, near: new WeakSet(), smear: null };
/* 弾が当たった。e.at は機体座標での位置 */
function hit(e) {
  const o = e.on, c = craft[o.slot], me = fight.me; if (!c || o.sunk || mode !== 'fight') return; const v = vis(o), K = WRECK.plan(c.kit), at = e.at, q = K && WRECK.skinAt(K, at, c.coat), p = q ? q.p : at, n = q ? q.n : [0, 1, 0], V = mul(o.f, o.V), he = e.he, mine = o === me, inside_ = mine && cam.pit, close = len(sub(v.pos, view.pos)) < 1600;
  WRECK.scar(o, [...p, he ? (he > 1.2 ? rand(.85, 1.1) : rand(.50, .68)) * (o.ward ? 1.5 : 1) : -rand(.24, .32) * (o.ward ? 1.6 : 1)]);
  if (close && !inside_) { const P = local(v, p), out = add(mul(v.n, n[0]), add(mul(v.u, n[1]), mul(v.r, n[2]))), k = he ? he > 1.2 ? 5 : few ? 1 : 2 : Math.random() < (few ? .25 : .5) ? 1 : 0; for (let i = 0; i < k; i++) WRECK.shard(P, add(mul(V, rand(.80, .95)), add(mul(out, rand(5, 20)), mul(anyDir(), 6))), rand(.16, he ? .62 : .34) * (FIFTY && mine ? .45 : 1), q ? q.c : [.4, .4, .4], he && Math.random() < .3 ? .5 : 0); }
  // 漏れる物。水冷の発動機は白い蒸気、翼と胴は燃料の霧
  const L = c.leaks || (c.leaks = []); if (o.alive && L.length < 3) { if (e.zone === 'engine' && o.p.engine === 'prop' && !o.ward) { if (!L.some(l => l.k === 'cool')) L.push({ k: 'cool', at: p, t: 0, life: 16 }); } else if (e.zone !== 'pilot' && Math.random() < (he ? .35 : .12)) L.push({ k: 'fuel', at: p, t: 0, life: rand(3, 8) }); }
  parts(o, c, e, V);
}
/* 近くで炸裂したミサイル。破片の跡をまとめて付ける */
function burst(e) { const o = e.on, c = craft[o.slot]; if (!c || o.sunk || !e.d && e.d !== 0 || e.d > 9) return; const H = o.p.hull, v = vis(o), V = mul(o.f, o.V); for (let i = 0; i < (few ? 3 : 6); i++) { const at = [rand(H.body[0], H.body[0] * .1), rand(-.5, .8), rand(-1.4, 1.4)], K = WRECK.plan(c.kit), q = K && WRECK.skinAt(K, at, c.coat), p = q ? q.p : at; WRECK.scar(o, [...p, rand(.35, .7)]); WRECK.shard(local(v, p), add(mul(V, .9), mul(anyDir(), rand(8, 26))), rand(.2, .7), q ? q.c : [.4, .4, .4], .8); } parts(o, c, e, V); }
/* 部位の傷みが深くなったら、動翼がもげ、照準の近くにひと言出す */
function parts(o, c, e, V) {
  const F = o.fit, was = o.fitSeen || { wingL: 1, wingR: 1, tail: 1 }, mineHit = (e.by || e.m?.by) === fight.me && o.team !== fight.me.team; let word = '';
  for (const k of ['wingL', 'wingR', 'tail']) if (F[k] < .42 && was[k] >= .42) { word = k === 'tail' ? $t('hitfx_1') : $t('hitfx_2'); if (!o.ward) WRECK.lose(o, k === 'tail' ? 'rudder' : k === 'wingL' ? 'ailL' : 'ailR', V); }
  if (o.fire && !o.fireSeen) { o.fireSeen = 1; word = $t('hitfx_3'); } if (!word && e.zone === 'pilot' && !(o.pitT > fight.now)) { word = $t('hitfx_4'); o.pitT = fight.now + 1.5; } o.fitSeen = { wingL: F.wingL, wingR: F.wingR, tail: F.tail };
  if (!mineHit) return; if (word) S.word = { s: word, t: 1.1, of: o, hot: word === $t('hitfx_3') }; const hard = word || e.he > 1.2; if (S.kind < 2 || S.mark <= 0) { S.kind = hard ? 1 : Math.max(S.mark > 0 ? S.kind : 0, 0); S.mark = S.span = hard ? .42 : S.kind ? .34 : .24; }
}
/* 落とした時の印とひと言 */
function kill(o) { if (o.hitBy?.by !== fight.me || o.team === fight.me.team) return; S.kind = 2; S.mark = S.span = .75; S.of = o; const w = { wing: $t('hitfx_2'), tail: $t('hitfx_1'), pilot: $t('hitfx_4'), engine: $t('hitfx_5'), fire: $t('hitfx_6'), crash: $t('hitfx_7') }[o.why]; if (w) S.word = { s: w, t: 1.3, of: o, hot: o.why === 'fire' }; }

function step(dt, real) {
  S.mark = Math.max(0, S.mark - real); S.soot = Math.max(0, S.soot - real * .75); if (S.word && (S.word.t -= real) <= 0) S.word = null; const w = fight, me = w.me, n = w.all.length > 4 ? 2 : 1;
  for (const o of w.all) {
    const c = craft[o.slot], L = c?.leaks; if (!L || !L.length || !o.alive) continue; const v = vis(o); if (len(sub(v.pos, view.pos)) > 2600) continue;
    for (let i = L.length - 1; i >= 0; i--) { const l = L[i]; l.t += dt; if (l.t > l.life) { L.splice(i, 1); continue; } l.e = (l.e || 0) - dt; if (l.e > 0) continue; l.e = (few ? .05 : .03) * n; (l.T || (l.T = [])).push({ p: local(v, l.at), t: 0, a: clamp((l.life - l.t) / 1.5, 0, 1) * clamp(l.t * 3, 0, 1) }); if (l.k === 'cool' && Math.random() < .35) bit({ p: local(v, l.at), v: mul(o.f, o.V * .5), r: .4, grow: 2.4, life: rand(.7, 1.2), col: [.84, .87, .89], a: .20, drag: 2.6 }); }
  }
  // 大きな機体は、傷んだ側の発動機から火と煙を引く
  for (const o of w.wards) { if (!o.alive || !(o.fire || o.hp < 55)) continue; const c = craft[o.slot], E = o.p.engines; if (!c || !E) continue; if (!c.hot) { const T = o.took, s = (T.wingL || 0) > (T.wingR || 0) ? -1 : (T.wingR || 0) > (T.wingL || 0) ? 1 : Math.random() < .5 ? 1 : -1; c.hot = E.map(([x, y, z], i) => ({ at: [x - 1, y, z * s], r: i ? .8 : 1.1, kind: 'smoke', gap: few ? .06 : .034 })).sort(() => Math.random() - .5); } c.root.updateMatrixWorld(true); c.hot.forEach((f, i) => { if (i && o.hp > 30) return; f.kind = o.fire || o.hp < 22 ? 'fire' : 'smoke'; f.long = o.hp < 22; WRECK.burnAt(c.root, f, mul(o.f, o.V), dt); }); }
  // 爆発や破片のすぐそばを抜けた
  if (me.alive && !KC.on && !cam.pit) for (const o of w.all) { const W = o.wreck; if (!W || o === me || W.t > 2.6 || S.near.has(W)) continue; const d = Math.min(len(sub(W.o.pos, me.pos)), len(sub(mad(W.p0 || W.o.pos, W.V, Math.min(W.t, .9) * .7), me.pos))); if (d < 62) { S.near.add(W); through(clamp((78 - d) / 45, .35, 1), me); } }
}
function through(k, me) {
  S.soot = Math.max(S.soot, k * (calm.matches ? .4 : 1)); if (!calm.matches) view.shake = Math.max(view.shake, .55 + .5 * k); shot(170, .5, 2.2 * k, 'lowpass'); shot(1400, .16, .5 * k); try { navigator.vibrate?.(40); } catch {}
  const V = mul(me.f, me.V); for (let i = 0; i < (few ? 5 : 13) * k; i++) { const p = add(mad(view.pos, view.fwd, rand(26, 90)), add(mul(view.r, rand(-9, 9)), mul(view.up, rand(-5, 6)))); WRECK.shard(p, add(mul(V, rand(.05, .3)), mul(anyDir(), 6)), rand(.15, .7), [.25, .25, .24], Math.random() < .4 ? 1 : 0); } for (let i = 0; i < 4; i++) WRECK.sootAt(add(mad(view.pos, view.fwd, rand(40, 90)), mul(anyDir(), 6)), mul(V, .15), 2.2, .55);
}

/* 漏れた物の筋。火や煙と同じ所で描く(fx.begin の後) */
function trail(dt) {
  for (const o of fight.all) { const L = craft[o.slot]?.leaks; if (!L || o.sunk) continue; const v = vis(o); for (const l of L) { const T = l.T; if (!T) continue; for (const q of T) q.t += dt; const cool = l.k === 'cool', life = cool ? 1.5 : .8; while (T.length && T[0].t > life) T.shift(); let next = o.alive ? { p: local(v, l.at), t: 0, a: 1 } : null; for (let i = T.length - 1; i >= 0; i--) { const q = T[i], u = q.t / life; if (next) fx.streak(q.p, next.p, (cool ? .14 : .07) + q.t * (cool ? 1.15 : .75), 2, cool ? [.95, .97, 1] : [.80, .84, .88], (cool ? .50 : .30) * q.a * Math.pow(1 - u, 1.3)); next = q; } } }
}

/* ---------- 画面 ---------- */
/* 照準の印。普通は細い4本、深い傷は赤く太く、撃墜は輪も付く */
function mark(x, y) {
  if (S.mark <= 0) return; const u = 1 - S.mark / S.span, k = S.kind, a = Math.min(1, (1 - u) * 2.6), pop_ = calm.matches ? 0 : Math.pow(1 - Math.min(1, u * 4.5), 2), r0 = (k ? k > 1 ? 13 : 11 : 9) + pop_ * (k ? 13 : 6), L = k ? k > 1 ? 15 : 13 : 8, w = k ? k > 1 ? 4 : 3.6 : 2.6, col = k ? k > 1 ? GOLD : RED : '#fff'; g.globalAlpha = a; g.lineCap = 'round';
  for (const [w2, c] of [[w + 2.6, 'rgba(4,16,52,.55)'], [w, col]]) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) line(x + i * r0 * .72, y + j * r0 * .72, x + i * (r0 + L) * .72, y + j * (r0 + L) * .72, w2, c); if (k > 1) { const R = r0 + L + 5 + u * 16; g.globalAlpha = a * .8; arcAt(x, y, R, 0, 6.3, 2, GOLD); } g.lineCap = 'butt'; g.globalAlpha = 1;
}
/* 壊れた所のひと言。相手の右脇に出す */
function words() {                            // 壊れた所の名前。相手の右に置き、目盛りやボタンや撃墜の字と重なる時は、左、上、下の順にずらす。どこも空いていなければ出さない
  const q = S.word; if (!q) return; const v = vis(q.of); if (!v.pos) return; const p = spot(v.pos), on = p.on && p.x > 20 && p.x < W - 20 && p.y > 90 && p.y < H - 60, z = on ? clamp(wingOf(q.of) * focal() / p.z * .62, 16, 110) : 34, s = W < 520 ? 14 : 16, mid = on ? p.x : CX, y0 = on ? p.y : CY - 30, R = tapeX(), th = tapeH() + 26; g.font = `700 ${s}px ${KR}`; const wide = g.measureText(q.s).width + 2;
  const busy = (a, y) => a < 8 || a + wide > W - 8 || y < 44 || prefs.hud && !cam.pit && Math.abs(y - CY) < th && [1, -1].some(k => a < CX + k * R + 64 && a + wide > CX + k * R - 64) || underPop(a + wide / 2, y) || sayBox && a < sayBox[2] && a + wide > sayBox[0] && y + 9 > sayBox[1] && y - 9 < sayBox[3] || onPad(a, y - 9, a + wide, y + 9), at = [[mid + z + 12, y0], [mid - z - 12 - wide, y0], [mid - wide / 2, y0 - z - 20], [mid - wide / 2, y0 + z + 20], [mid + z + 12, y0 + z + 20], [mid - z - 12 - wide, y0 + z + 20]].find(([a, y]) => !busy(a, y)); if (!at) return;
  g.globalAlpha = clamp(q.t / .35, 0, 1); text(q.s, at[0], at[1] - 4 * (1 - smooth(q.t / .3)), s, { a: 'left', f: KR, c: q.hot ? '#ffb27a' : '#ff8a96', h: .7 }); g.globalAlpha = 1;
}
/* 風防に付いた煤。端ほど濃い */
function veil() {
  if (S.soot <= .01) return; if (!S.smear) { const c = S.smear = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, r = 60 + Math.random() * 110, px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r, R = 10 + Math.random() * 38, G = x.createRadialGradient(px, py, 0, px, py, R); G.addColorStop(0, `rgba(14,12,11,${.18 + Math.random() * .34})`); G.addColorStop(1, 'rgba(14,12,11,0)'); x.fillStyle = G; x.fillRect(px - R, py - R, R * 2, R * 2); } }
  g.globalAlpha = smooth(S.soot) * .85; g.drawImage(S.smear, -W * .04, -H * .04, W * 1.08, H * 1.08); g.globalAlpha = 1;
}
function draw() { veil(); PIP.frame(); if (S.kind > 1 && S.mark > 0 && S.of) { const v = vis(S.of), p = v.pos && spot(v.pos); if (p && p.on) mark(p.x, p.y); } words(); }
function clear() { S.mark = S.soot = 0; S.word = null; }

return { S, hit, burst, kill, step, trail, mark, draw, clear };
})();
