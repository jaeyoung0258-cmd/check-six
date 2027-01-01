'use strict';
/* ==================================================================
   遠い戦い(radar.js)の見た目。レーダーミサイルの形
   ================================================================== */
/* 中射程のミサイルは、胴の真ん中と後ろに翼が4枚ずつ。ミーティアは真ん中の翼が無く、胴の下の左右に空気の取り入れ口が付く(tube) */
Object.assign(SHAPE, {
  aim120c: { body: [[0, 0, 'skin'], [.012, .18, 'skin'], [.045, .50, 'skin'], [.09, .80, 'skin'], [.14, 1, 'skin'], [.141, 1, 'grey'], [.395, 1, 'grey'], [.396, 1.01, 'yellow'], [.406, 1.01, 'yellow'], [.407, 1, 'grey'], [.63, 1, 'grey'], [.631, 1.01, 'brown'], [.641, 1.01, 'brown'], [.642, 1, 'grey'], [.985, 1, 'grey'], [1, .80, 'burnt']], fins: [[.50, .612, .585, .612, 1, 'grey'], [.90, .985, .945, .985, 1, 'grey']] },
  meteor: { body: [[0, 0, 'skin'], [.012, .18, 'skin'], [.045, .50, 'skin'], [.09, .80, 'skin'], [.14, 1, 'skin'], [.141, 1, 'grey'], [.33, 1, 'grey'], [.331, 1.01, 'yellow'], [.341, 1.01, 'yellow'], [.342, 1, 'grey'], [.985, 1, 'grey'], [1, .82, 'burnt']], fins: [[.885, .985, .925, .985, 1, 'grey']], tube: [[.53, .97, -1.35, -.25, .78, 1.72, 'grey'], [.522, .532, -1.30, -.30, .83, 1.67, 'dark']] },
  nkmrm: { body: [[0, 0, 'nose'], [.012, .18, 'nose'], [.045, .50, 'nose'], [.09, .80, 'nose'], [.14, 1, 'nose'], [.141, 1, 'skin'], [.43, 1, 'skin'], [.431, 1.01, 'dark'], [.441, 1.01, 'dark'], [.442, 1, 'skin'], [.985, 1, 'skin'], [1, .80, 'burnt']], fins: [[.49, .610, .575, .610, .94, 'skin'], [.89, .985, .940, .985, 1, 'skin']] }
});

/* ==================================================================
   遠い戦いの画面。2010~20년대 の맞대결で、まだ離れている間だけ出る(近付いたら消えて、いつもの画面に戻る)
     左の扇  自機が下の真ん中、扇の幅がレーダーの首振り(±RADAR.GIM)。破線の弧までなら届く、黄色い弧の中なら、背を向けて逃げても届く
             赤い三角は相手。塗ってあればこちらのレーダーが捉えている。相手から赤い線が来ていれば、向こうにも捉えられている
             自分のミサイルは白、自分で探し始めたら黄色。相手のミサイルは、探し始めて警報が鳴ってから赤で出る
     言葉    state 撃つまでと撃った後  warn 避ける時  cue 釦と菱形の色(arms.js の cue と同じ段)
   ================================================================== */
Object.assign(WHY_MISS, { notch: $t('scope_15'), chaff: $t('scope_16'), link: $t('scope_17'), gone: $t('scope_18') });
const SCOPE = (() => {
const S = { w: null, on: false, k: 0, R: 44000, zone: 0, lock: false, told: {} }, IN = 8500, OUT = 6500, STEPS = [12000, 24000, 44000], THEIR = '#ffb3bb';
const flying = (w, by) => w.missiles.filter(m => m.K.radar && m.by === by && m.tgt), chased = (w, o) => w.missiles.some(m => m.K.radar && m.awake && m.tgt === o);
const ping = (...F) => F.forEach((f, i) => setTimeout(() => shot(f, .05, .42), i * 90));
/* ミサイルが自分で探し始めるまでの秒。出たばかりは遅いので、乗った後の速さで見込む */
const until = m => { const I = m.idea || { p: m.prey.pos, v: mul(m.prey.f, m.prey.V) }, D = sub(I.p, m.pos), d = len(D); return Math.max(0, d - m.K.live) / Math.max(1050, dot(sub(m.v, I.v), mul(D, 1 / (d || 1)))); };

function tick(dt) {
  const w = fight, me = w.me, A = RADAR.of(me); if (S.w !== w) Object.assign(S, { w, on: false, k: 0, R: 44000, zone: 0, lock: false, told: {} });
  const E = w.them.filter(e => e.alive), near = E.reduce((r, e) => Math.min(r, len(sub(e.pos, me.pos))), 1e9), was = S.on; S.on = !!(w.net?.rule?.gap && A && me.alive && !w.over && E.length && (near > (S.on ? OUT : IN) || flying(w, me).length || chased(w, me)));
  S.k += ((S.on ? 1 : 0) - S.k) * (1 - Math.exp(-dt * 6)); if (S.on !== was || S.pad !== S.on) { S.pad = S.on; $('pad').classList.toggle('afar', S.on); } if (!S.on) return;
  const far = Math.max(len(sub(w.foe.pos, me.pos)), 6000), R = STEPS.find(r => r > far * 1.12) || STEPS[2]; S.R += (R - S.R) * (1 - Math.exp(-dt * 2.2));
  const lock = me.msl === A && A.on, zone = lock ? A.zone : 0; if (lock && !S.lock) ping(1500, 1500); else if (zone > S.zone) ping(...(zone > 1 ? [1900, 2300, 1900, 2300] : [1700, 2000])); S.lock = lock; S.zone = zone;      // 捉えた、届く、逃げても届く、の変わり目だけを音で知らせる
  if (!S.told.spike && RADAR.spiked(w, me).length) { S.told.spike = 1; say($t('scope_11'), THEIR, 2.4); } S.look = (S.look || 0) - dt; if (S.look > 0 || S.told.reach) return; S.look = .5;
  for (const e of RADAR.spiked(w, me)) { const B = RADAR.of(e); if (B && B.n && len(sub(e.pos, me.pos)) < RADAR.reach(B.K, e, me)[0]) { S.told.reach = 1; say($t('scope_12'), THEIR, 2.8); ping(900, 900); break; } }
}
const cue_ = A => { const near = A.r < 900, z = near ? 0 : A.zone, busy = flying(fight, fight.me).some(m => m.prey === A.of); return { ok: busy ? z > 1 ? 1 : 0 : z, why: near ? 'near' : 'far', t: .2 }; };      // 1発が飛んでいる間は、急かさない
/* 撃つまでと、撃った後に、次に何をすればよいか(arms.js の armState の代わり) */
function state(me, asked) {
  const w = fight, A = me.msl, mine = flying(w, me), wait = mine.find(m => !m.awake); if (wait && !asked) return RADAR.tracks(me, wait.prey) ? [$t('scope_1', Math.ceil(until(wait))), INK] : [$t('scope_2'), GOLD]; if (mine.length && !asked) return [$t('scope_3'), INK]; if (!A.n) return [$t('arms_11'), '#d5defa'];
  if (A.on) return cue.ok === 2 ? [$t('arms_13', touch ? $t('arms_12') : 'F'), GOLD] : cue.why === 'near' ? [$t('arms_16'), INK] : A.zone ? [$t('scope_4'), GOLD] : [$t('scope_5', U.dist(Math.max(500, A.r - A.max))), INK];
  return [A.why === 'dim' ? $t('scope_7') : A.why === 'off' ? $t('scope_8') : A.why === 'side' ? $t('scope_9') : groundBetween(me.pos, w.foe.pos) ? $t('arms_45') : $t('scope_6'), INK];
}
/* レーダーミサイルに追われている時の1行。k は、真横を向けた度合い(0〜1)で、플레어 の釦の縁が満ちていく */
const side = (me, m) => { const d = norm(sub(me.pos, m.pos)), lim = RADAR.gate(m.pos, me) * 2.4; return clamp(1 - (RADAR.slide(me, d) - lim) / Math.max(40, me.V - lim), 0, 1); };
const warn = (me, m) => m.hid ? [$t('scope_13'), GOLD] : ALERT.st === 'now' ? [wayOf($t('scope_14')), NOWC] : side(me, m) > .97 ? [$t('scope_21', dot(ALERT.dir, cross(horiz(me.f), UP)) > 0 ? 3 : 9), GOLD] : [$t('scope_10', clockOf(me, ALERT.dir)), '#ff8a96'];
/* いままく物がチャフか(釦の名前と、飛び出す物の見た目) */
const foil = (w, o) => !w.missiles.some(m => m.tgt === o && !m.K.radar) && (chased(w, o) || w.all.every(e => e.team === o.team || !e.alive || len(sub(e.pos, o.pos)) > OUT));
function awake(m) { if (!m.K.radar) return; if (m.by === fight.me) ping(2100, 2500); else if (m.prey === fight.me) { vibe_([40, 40, 60]); S.told.spike = S.told.reach = 1; } }

/* ---------- 扇 ---------- */
function box() {
  const slim = slimW(), low = H < 480, z = slim || low ? 16 : 20, x = SL + (slim ? 14 : low ? 20 : 26), y = (slim || low ? 30 : 38) + z * 3.1 + z * .9 + 4, right = CX - tapeX() - (low || slim ? 46 : 84); let b = y + (low ? 112 : 150);      // 左上の点と残り時間の下
  if (touch && !$('pad').hidden) for (const k of ['chase']) { const e = $(k); if (e.offsetWidth) b = Math.min(b, PAGE.box(e).top - 5); } const h = b - y, w = Math.min(slim ? W * .44 : right - x, h * 1.9); return h < 46 || w < 70 ? null : [x, y, w, h];
}
const mark = (x, y, a, r, col, full) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .78, r * .8); g.lineTo(0, r * .35); g.lineTo(-r * .78, r * .8); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 2.6; g.strokeStyle = 'rgba(4,14,32,.55)'; g.stroke(); if (full) { g.fillStyle = col; g.fill(); } else { g.lineWidth = 1.3; g.strokeStyle = col; g.stroke(); } g.restore(); };
function draw(me) {
  if (S.w !== fight || S.k < .03 || inside()) return; const B = box(); if (!B) return; const [x, y, w, h] = B, W_ = fight, A = RADAR.of(me), cx = x + w / 2, cy = y + h * .84, L = Math.min(h * .80, w / 2 / Math.sin(RADAR.GIM * DEG)), k = L / S.R, f = horiz(me.f), r = cross(f, UP), a0 = -PI / 2 - RADAR.GIM * DEG, a1 = -PI / 2 + RADAR.GIM * DEG, big_ = h > 120;
  const at = p => { const d = sub(p, me.pos); return [cx + dot(d, r) * k, cy - dot(d, f) * k]; }, turn = v => Math.atan2(dot(v, r), dot(v, f)), pie = (q, R, c, n, dash) => { if (R * k > L * 1.02 || R * k < 5) return; g.setLineDash(dash || []); arcAt(cx, cy, R * k, a0, a1, n, c); g.setLineDash([]); };
  g.save(); g.globalAlpha = S.k; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, L, a0, a1); g.closePath(); g.fillStyle = 'rgba(6,16,34,.46)'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(242,255,244,.34)'; g.stroke(); for (let q = 10000; q < S.R; q += 10000) pie(0, q, 'rgba(242,255,244,.14)', 1);
  if (A.n && A.max) { pie(0, A.max, 'rgba(242,255,244,.80)', 1.3, [4, 3]); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, Math.min(L, A.sure * k), a0, a1); g.closePath(); g.fillStyle = 'rgba(255,200,58,.13)'; g.fill(); pie(0, A.sure, GOLD, 1.8); const z = big_ ? 13 : 11.5; for (const [v, c] of [[A.max, INK], [A.sure, GOLD]]) { const R = v * k; if (R > 12 && R < L * 1.02) text(U.dist(v).replace(/\.\d+/, '').replace(/[a-z]+$/, ''), cx + Math.sin(RADAR.GIM * DEG) * R + 4, cy - Math.cos(RADAR.GIM * DEG) * R + 3, z, { a: 'left', c }); } }
  const spin_ = calm.matches ? 1 : .55 + .45 * Math.sin(clock * 7);
  for (const e of W_.them) { if (!e.alive) continue; const [u, v] = at(e.pos), px = clamp(u, x + 6, x + w - 6), py = clamp(v, y + 5, y + h - 5), seen = RADAR.tracks(me, e), on = RADAR.tracks(e, me); if (on) { g.globalAlpha = S.k * spin_; line(px, py, cx, cy, 1.4, RED); g.globalAlpha = S.k; } if (e === W_.foe && W_.them.length > 1) arcAt(px, py, 9, 0, 7, 1.2, INK); mark(px, py, turn(e.f), big_ ? 7.5 : 6, RED, seen); }
  for (const o of W_.us) if (o !== me && o.alive) { const [u, v] = at(o.pos); if (u > x && u < x + w && v > y && v < y + h) mark(u, v, turn(o.f), big_ ? 6 : 5, '#8fd0ff', true); }
  for (const m of W_.missiles) { if (!m.K.radar || !m.tgt && m.by !== me) continue; const mine = m.by.team === me.team; if (!mine && !(m.awake && m.prey === me)) continue; const [u, v] = at(m.pos); if (u < x || u > x + w || v < y || v > y + h) continue; const q = turn(m.v), c = mine ? m.awake ? GOLD : '#fff' : '#ff3a1c'; line(u - Math.sin(q) * 9, v + Math.cos(q) * 9, u, v, 3.2, 'rgba(4,14,32,.5)'); line(u - Math.sin(q) * 9, v + Math.cos(q) * 9, u, v, 1.6, c); g.beginPath(); g.arc(u, v, mine ? 2.2 : 3, 0, 7); g.fillStyle = c; g.fill(); }
  mark(cx, cy, 0, big_ ? 8 : 6.5, INK, true); if (chased(W_, me)) arcAt(cx, cy, big_ ? 13 : 10.5, 0, 7, 2, RED); g.restore();
}
/* チャフ。燃えずに、細かくきらめいて広がる */
function glint(p, t, now, seed) {
  const far = len(sub(p, view.pos)), a = clamp(1.6 - t / 2.2, 0, 1) * Math.min(1, t * 9); if (a < .02) return; fx.puff(p, Math.max(1.6 + t * 3.2, far * .006), 0, 0, [.82, .87, .92], .16 * a, 0, 0); for (let i = 0; i < 6; i++) { const b = seed * 2.3 + i * 1.7, R = .5 + t * (1.6 + i * .5), q = add(p, [Math.sin(b * 3.1) * R, Math.sin(b * 5.3) * R * .7, Math.cos(b * 4.7) * R]), s = Math.sin(now * (23 + i * 7) + b * 9); if (s > .1) fx.puff(q, Math.max(.16, far * .0016), 0, 0, [.95, .98, 1], a * s, 1, 1); }
}
return { S, get on() { return S.on; }, tick, draw, cue: cue_, state, warn, side, foil, awake, glint, flying };
})();
