'use strict';
/* ==================================================================
   1권 의 5장。1952年2月6日。枠は tale.js
   ================================================================== */
{
const L_ = LEAVES, { live, off, far, axes, set, once, go, tell, rel, park } = L_, rnd = (a, b) => a + (b - a) * Math.random(), later = (t, f) => LEAF.later(t, () => { if (SCENE.S.on) f(); }, true), jot = (k, wait = 0, ...v) => later(wait, () => SCENE.jot(k, ...v));

/* ==================================================================
   5장  낮을수록 안 맞는다。両岸の砲の間を、水に触れるほど低く抜けて、橋の桁を2つ落とす
     砲は、低い機体の上へ撃ち越す。高さが上がるほど、弾が降りてくる。近道(丘の上)を越えれば早いが、その間は撃たれる
     橋を抜けたら、左を1度見る。いつも덕수がいた所には、だれもいない
     帰りは広い海。後ろに付かれても、だれも知らせない。聞こえてくる音と、水に立つ弾の柱と、自分で振り返ることだけが頼り。2권 からの人は、この長の飛んだ道をそのまま見ることになる(STORE が残す)
   C.beat: in(入る) → left(左を見る) → again(残った桁へもう1度) → sea(帰り道) → home
   ================================================================== */
const HEAD = 105, DEG_ = PI / 180, FB = [Math.sin(HEAD * DEG_), 0, -Math.cos(HEAD * DEG_)], BR = { at: [7300, -7540], head: HEAD, n: 7, up: 8, live: [2, 3, 4] }, SPANS = [-1, 0, 1].map(i => [7300 + FB[0] * 36 * i, -7540 + FB[2] * 36 * i]);
const GUNS = [['flak', 9180, -2950], ['zpu', 7150, -4180], ['flak', 7900, -5330], ['zpu', 7790, -5760], ['zpu', 6860, -6150], ['zpu', 7285, -6540], ['zpu', 8190, -6620], ['flak', 7040, -7400], ['flak', 7770, -7690]];
/* 水面すれすれは安全、上の数を越えると、狙いどおりに当たる(m) */
const low = () => L_.ease(26, 21, 17), high = () => L_.ease(66, 57, 49);
const spans = w => w.wards.filter(o => o.type === 'span'), up = w => spans(w).filter(o => o.alive), H_ = me => me.pos[1] - Math.max(0, me.ground);
const CHILL = { cover: 1, base: 620, top: 1250, haze: 4700, snow: .8, white: .92, tone: [1, 1.01, 1.03], wind: [6, -3] };

const BEAT = {
  in(w, C, me, dt) {
    const T = up(w), t = T.reduce((a, o) => !a || far(o, me) < far(a, me) ? o : a, null), h = H_(me); if (t) w.foe = t; if (C.t > 1.6 && once(w, 'say')) tell(w, 'jot', { id: 'pen_5a' });
    if (!C.lines.rocket && t && far(t, me) < 1500) { once(w, 'rocket'); tell(w, 'rocket'); }
    /* 橋を抜けた。桁の向こう側へ 90m 出たら */
    const past = (me.pos[0] - BR.at[0]) * -FB[2] + (me.pos[2] - BR.at[1]) * FB[0]; if (past < -95 && Math.abs((me.pos[0] - BR.at[0]) * FB[0] + (me.pos[2] - BR.at[1]) * FB[2]) < 900 || C.t > 95) { C.wait = C.wait || C.t; if (C.t - C.wait > (w.ords.length ? 2.4 : 1.1)) { C.S.spans = 3 - up(w).length; C.side = up(w).length < 2 || C.pass > 1 ? 0 : 1; go(w, 'left'); } }
    void h; void dt;
  },
  /* 左を見る。初めの1度は場面、2度目からは、振り返るだけ */
  left(w, C, me) {
    if (!C.k) { C.k = 1; C.hush = 1; C.go = 0; tell(w, 'left'); } if (C.short && C.t > 1.9) C.go = 1; if (!C.go) return; C.hush = 0; const T = up(w); C.pass++;
    if (T.length > 1 && C.pass < 4 && ordLeft(me)) { this.again(w, C, me, T); go(w, 'in'); C.wait = 0; return; } this.out(w, C, me);
  },
  /* 橋の手前へ置き直す。来たのと同じ側から */
  again(w, C, me, T) { const o = T.reduce((p, q) => !p || Math.abs(q.pos[0] - 7336) < Math.abs(p.pos[0] - 7336) ? q : p, null), P = [7700 + rnd(-40, 60), 30, -6540 + rnd(-40, 40)], g = norm(sub([o.pos[0], 24, o.pos[2]], P)); set(me, P, g, 122); w.foe = o; tell(w, 'bring', { o: me }); tell(w, 'seat'); },
  /* 広い海の上へ。ここからは、後ろを自分で見る */
  out(w, C, me) { const f = norm([.86, 0, .52]), P = [9500, 34, -7000]; set(me, P, f, 124); for (const o of w.wards) if (o.type !== 'span') { o.sunk = true; o.pos = [o.pos[0], -500, o.pos[2]]; } w.foe = w.them[0]; tell(w, 'bring', { o: me }); tell(w, 'seat'); C.n = 0; C.T1 = C.T; go(w, 'sea'); C.next = rnd(2.6, 4.2); tell(w, 'eye'); },
  sea(w, C, me, dt) {
    const o = w.them[0]; if (!o.alive) { C.dn = C.dn || C.T; C.S.mig = 1; if (C.T - C.dn > 2.6) go(w, 'home'); return; } if (C.k === 0) { if (C.t < C.next) return; if (C.n > 2 || C.T - C.T1 > 46) return go(w, 'home'); C.n++; C.k = 1; C.at = C.t; C.seen = 0; C.told = 0; set(o, add(me.pos, add(mul(me.f, -1500), [0, 80, 0])), me.f, me.V + 60); o.job = 'jet'; o.rail = { k: 'tail6', t: 0, b: norm([-me.f[0], .055, -me.f[2]]), d0: 1500, d1: 330, T: 5.4, side: rnd(-.10, .10) }; o.trigger = false; C.miss = [rnd(-1, 1) > 0 ? 14 : -14, 2]; w.foe = o; tell(w, 'bring', { o }); tell(w, 'come', { o }); }
    const t = C.t - C.at; me.hot = 0;
    if (C.k === 1) { if (t > 3.9 && !C.told) { C.told = 1; o.trigger = true; o.offT = .34; tell(w, 'burst', { o }); } if (C.seen && !C.ring && t > 2.6) { C.ring = 1; tell(w, 'ring', { o, T: 5.55 - t }); } if (t > 5.5) { C.k = 2; C.ring = 0; C.miss = [0, 0]; o.trigger = true; o.offT = .55; const ok = C.free > w.t || JUKE.sway(me) > L_.ease(.30, .42, .52) * (w.slip === 'light' ? .8 : 1) || !!me.move; C.ok = ok; if (ok) { C.S.dodge++; tell(w, 'slip', { o, again: 1 }); } else { C.left = C.hurt = 2 + (Math.random() * 3 | 0); C.gun = .05; } } }
    if (C.k === 2) { if (C.left > 0 && (C.gun -= dt) <= 0) { C.gun = .14; C.left--; CHAP.kit.pierce(w, o, L_.ease(20, 28, 38) / C.hurt); if (!C.left) tell(w, 'jot', { id: 'pen_d2', v: [C.S.holes], wait: 900 }); }
      if (t > 6.4 && !C.by) { C.by = 1; const a = rel(me, o), s = a[2] > 0 ? 1 : -1; o.trigger = false; o.rail = { k: 'by', t: 0, K: q => [[0, a], [.5, [-40, 16, 22 * q]], [.9, [60, 24, 30 * q]], [1.7, [420, 70, 60 * q]]], side: s }; tell(w, 'by', { o }); } if (C.by && !o.rail) { C.k = 3; o.job = 'zoom'; o.gone = 0; } }
    if (C.k === 3 && t > 11.5 || C.k === 3 && L_.unseen(w, o.pos) && t > 9.5 || C.k === 3 && far(o, me) > 1900) { park(o); C.k = 0; C.by = 0; C.t = 0; C.next = rnd(1.8, 4.6); }
  },
  home(w, C) { if (C.t > 1.6) { C.over = true; C.t = 0; tell(w, 'home'); } }
};

L_.add(5, {
  me: 'p51', foe: 'mig15', old: 1, rocket: 1, hour: 'noon', sky: CHILL,
  lay: [{ at: [8060, -1500], alt: 24, head: -2, hour: 'noon', sky: CHILL }, { at: [8420, -1300], alt: 24, head: -9, hour: 'late', sky: { ...CHILL, haze: 5600, snow: .5 } }, { at: [7700, -1350], alt: 24, head: 4, hour: 'noon', sky: { ...CHILL, haze: 3900, snow: 1, base: 520 } }],
  make(lay) {
    const h = lay.head * DEG_, f = [Math.sin(h), 0, -Math.cos(h)], w = newFight({ me: 'p51', foe: 'mig15', us: 1, them: 1, skill: 'rookie', start: 'front', alt: 200, arms: false, seed: Math.random() * 1e9 | 0, at: lay.at }), me = w.me;
    L_.base(w, { pass: 0, wait: 0, n: 0, hs: 0, ht: 0, S: { spans: 0, mig: 0, looks: 0, high: 0, taken: 0, dodge: 0 } }); set(me, [lay.at[0], lay.alt, lay.at[1]], f, 124); me.soft = L_.ease(.50, .62, .72); me.guard = 1; park(w.them[0]); w.them[0].hardy = 4.5; w.them[0].tracer = 1;
    rig(me, [['gp500', 2, [.45, 2.35]], ['hvar', 6, [.62, 3.05], [.52, 3.50], [.42, 3.95]]]); for (const p of SPANS) plant(w, { type: 'span', at: p, head: HEAD, up: 8, tough: L_.ease(.6, .8, 1.05) }); for (const [type, x, z] of GUNS) plant(w, { type, at: [x, z], head: Math.random() * 360, key: 0, V: 0, aim: 1 });
    w.prey = [[...w.them, ...w.wards], w.us]; w.foe = w.wards[1]; return w;
  },
  marks: w => up(w), pick: () => false,
  why(w, C) { return C.hit === 'bridge' ? 'bridge' : ''; },
  step(w, C, me, dt) {
    const h = H_(me), wet = me.ground < .3, a = low() + (C.aided ? 8 : 0), b = high() + (C.aided ? 14 : 0), k = clamp((h - a) / (b - a), 0, 1), o = w.them[0]; if (o.offT > 0 && (o.offT -= dt) <= 0) o.trigger = false;
    /* 砲の弾は、低い機体の上を越えていく。高さが上がるほど、弾が降りてくる */
    if (C.beat === 'in') { for (const g of w.wards) if (g.aa && g.alive) for (const A of g.aa) if (A.on > 0) { const r = Math.max(200, far(g, me)); A.e0 = [A.e0[0] * .5, 0]; A.e[1] = lerp(17, 0, k) / r; } me.safe = k < L_.ease(1, .95, .85) ? w.t + .2 : 0; me.sure = k < L_.ease(.12, .16, .26) ? 1 : 0; } else { me.safe = w.t + .4; me.sure = 1; }
    me.fire = 0; C.hs += h * dt; C.ht += dt; C.S.high = Math.round(C.hs / Math.max(.1, C.ht)); C.S.spans = 3 - up(w).length; { /* 高さが足りない間に当たった弾は、傷にはならず、穴だけが少し開く。穴は .7秒に1つまで */ const n = Object.values(me.took).reduce((p, q) => p + q, 0), d = n - (C.n0 || 0); C.n0 = n; if (d > 0 && C.beat === 'in') { if (me.safe < w.t) C.S.holes += d; else if (C.T > (C.nx || 0)) { C.S.holes++; C.nx = C.T + .7; } } }
    if (C.beat === 'in' && k > .75) { C.up_ = (C.up_ || 0) + dt; if (C.up_ > .8 && once(w, 'high')) tell(w, 'jot', { id: 'pen_5b' }); } else C.up_ = 0;
    /* 水や地面のすぐ上の、柔らかい支え。浅い角度で触れそうな時だけ、機首をわずかに起こす */
    const floor = wet ? 4.6 : 7, vy = me.f[1] * me.V, need = -(h - floor) / .62; if (h < 34 && vy < need && me.f[1] > -L_.ease(.30, .22, .13)) { const y = Math.max(me.f[1], need / me.V); me.f = norm([me.f[0], lerp(me.f[1], y, Math.min(1, dt * 14)), me.f[2]]); }
    /* 橋にぶつかる。桁は 6m から 16m */
    { const x = (me.pos[0] - BR.at[0]) * FB[0] + (me.pos[2] - BR.at[1]) * FB[2], z = (me.pos[0] - BR.at[0]) * -FB[2] + (me.pos[2] - BR.at[1]) * FB[0], y = me.pos[1]; if (Math.abs(z) < 3.6 && Math.abs(x) < 126 && me.alive) { const i = Math.floor((x + 126) / 36), s = BR.live.indexOf(i), gone = s >= 0 && !spans(w)[s].alive; if (!gone && y > 5.6 && y < 16.2) { C.hit = 'bridge'; me.hp = 0; me.why = 'crash'; w.fx.push({ k: 'boom', pos: me.pos }); } } }
    if (!C.beat) go(w, 'in'); BEAT[C.beat](w, C, me, dt);
  },
  JOB: {
    jet(w, o) { return { L: UP, fire: !!o.trigger, thr: 1 }; },
    /* 前へ抜けた後、しばらく見えている所を上がっていく */
    zoom(w, o, me, dt) { o.gone = (o.gone || 0) + dt; const f = horiz(o.f), r = cross(f, UP), D = norm(add(f, add(mul(r, o.gone > 1.4 ? .5 : 0), [0, o.pos[1] < 260 ? .16 : .02, 0]))); return { L: toward(o, D, 3.4), thr: o.gone < 1.6 ? .35 : 1, brake: 0, fire: false }; }
  },
  RAIL: {
    /* 自分の後ろから近づく。C.miss は、わざと外す分(右と上へ m) */
    tail6(o, w, dt, R) {
      const me = w.me, f = me.f, u = JUKE.roof(me, f), r = cross(f, u), m = w.chap.miss || [0, 0], back = norm(add(mul(f, -1), add(mul(u, .055), mul(r, R.side)))); R.d = lerp(R.d0, R.d1, Math.min(1, R.t / R.T)); R.b = JUKE.turnTo(R.b, back, 1.3 * dt); const p = add(me.pos, mul(R.b, R.d)); p[1] = Math.max(p[1], Math.max(0, groundAt(p[0], p[2])) + 9); JUKE.place(o, p, dt, me.V * 1.6 + 90); const a = aimAt(o, me, 0), q = cross(a.a, UP); o.nose = norm(add(a.a, add(mul(q, m[0] / R.d), [0, m[1] / R.d, 0]))); o.u = flat(norm(add(UP, mul(me.u, .4))), o.nose); o.cu = o.u; o.n = 1.2; o.w = 0; o.thr = 1;
    }
  },
  /* 振り返る。押している間だけ後ろが見える。その間は、まっすぐ飛ぶ */
  keys(w, C, k) {
    if (C.beat === 'left') { k.x = 0; k.y = .10; k.fire = k.msl = false; k.quick = 10; C.back = 0; return k; } const on = C.beat === 'sea' && k.look; if (on && !C.back) { C.S.looks++; tell(w, 'glance'); } C.back = on ? (C.back || 0) + STEP : 0;
    if (on) { const o = w.them[0]; if (C.k === 1 && far(o, w.me) < 1500 && C.back > .12) { if (!C.seen) tell(w, 'found', { o }); C.seen = 1; } k.fire = k.msl = false; if (SCENE.S.aid === 'eye') SCENE.help(''); } k.look = false; if (w.me.ord && C.lines.rocket && SCENE.S.aid === 'rocket' && w.ords.length) SCENE.help(''); return k;
  },
  event(e, w, C) {
    const S = SCENE, R = document.documentElement.classList; switch (e.what) {
      case 'jot': jot(e.id, e.wait || 0, ...e.v || []); return true;
      case 'rocket': R.add('rkt', 'rnew', 'bmb'); if (!touch) S.help('rocket'); LEAF.later(6000, () => { R.remove('rnew'); if (S.S.aid === 'rocket') S.help(''); }, true); return true;
      case 'left': { R.remove('rkt', 'rnew', 'bmb'); S.help(''); GRIP.drop(); const ok = () => { C.go = 1; }; if (!S.film('left', ok)) { C.short = 1; R.add('gaze'); post.cut(); } return true; }
      case 'seat': R.remove('gaze'); R.toggle('rkt', C.beat === 'in' || C.beat === 'left' && ordLeft(w.me) > 0 && up(w).length > 1); S.reseat(); return true;
      case 'eye': R.remove('rkt', 'rnew', 'bmb'); R.add('eyes', 'enew'); if (!touch) S.help('eye'); LEAF.later(7000, () => { R.remove('enew'); if (S.S.aid === 'eye') S.help(''); }, true); return true;
      case 'come': S.whine(e.o); return true; case 'found': S.sting(); S.buzz(20); return true; case 'glance': post.cut(); return true;
      case 'ring': S.S.ring = { o: e.o, t: 0, T: Math.max(.6, e.T) }; return true;
      case 'burst': splash(w, e.o); S.buzz(12); return true; case 'by': S.S.ring = null; S.pass(e.o); return true;
      case 'slip': S.S.ring = null; S.S.slow = Math.max(S.S.slow, .3); STORE.mark('dodge'); return true;
      case 'down': if (e.o.type === 'span') { S.boom(); S.buzz([20, 30, 60]); S.S.slow = Math.max(S.S.slow, .5); jot(3 - up(w).length > 1 ? 'pen_5d' : 'pen_5c', 1200); STORE.mark('span'); } return true;
    } return false;
  },
  end() { SCENE.over(!!SCENE.S.pic); },
  mood: (w, C) => C.beat === 'home' || C.beat === 'left' ? 'calm' : C.beat === 'sea' ? C.k ? 'danger' : 'hush' : 'fight',
  busy: (w, C) => C.beat === 'in' && w.wards.some(o => o.aa && o.alive && far(o, w.me) < 2100) || C.beat === 'left' || C.beat === 'sea' && C.k > 0 || C.beat === 'home',
  dress(w) { if (GROUND.S.scene) GROUND.S.scene.removeFromParent(); GROUND.S.scene = GROUND.bridge(BR); void w; },
  undress() { document.documentElement.classList.remove('eyes', 'enew', 'bmb'); },
  red: 0,
  /* 左を見る短い方と、振り返る方 */
  cam(w, C, dt) {
    const me = w.me, v = vis(me), f = horiz(v.n), r = cross(f, UP); let pos, q, fov; if (C.beat === 'left' && C.short) { pos = add(v.pos, add(mul(f, -4.2), add(mul(r, 2.3), [0, 2.3, 0]))); q = add(v.pos, add(mul(f, 1), mul(r, -12))); fov = 50; }
    else if (C.back > 0) { pos = add(v.pos, add(mul(f, 11.5), [0, 3.4, 0])); q = add(v.pos, add(mul(f, -60), [0, -2 + 5, 0])); fov = 58; } else return false; pos[1] = Math.max(pos[1], Math.max(0, groundAt(pos[0], pos[2])) + 2.2); const F = norm(sub(q, pos)); CX = W / 2; CY = H / 2; cam.pit = 0; view.f = F; view.u = UP; view.fov = wideFov(fov); view.shake = Math.max(0, view.shake - dt * 2.2); aimCamera(pos, F, UP, view.fov, true); if (C.was !== (C.back > 0)) { C.was = C.back > 0; post.cut(); } return true;
  },
  after(w, C) { if (C.was && !(C.back > 0)) { C.was = false; SCENE.reseat(); } },
  hud(w, C) {
    const me = w.me, t = up(w), foe = w.foe, n = ordLeft(me), B = $('msl'); $('mslN').textContent = n; B.classList.toggle('out', !n); if (C.beat === 'left' || C.back > 0) { const o = w.them[0]; if (C.back > 0 && C.k === 1) { const p = spot(vis(o).pos); if (p.on) { arcAt(p.x, p.y, 20, 0, 6.3, 4, 'rgba(4,14,32,.4)'); arcAt(p.x, p.y, 20, 0, 6.3, 2, '#ff5a62'); } } return true; } if (C.beat === 'home') return true;
    if (C.beat === 'sea') { SCENE.sight(me, C.k > 2 ? foe : null); return true; }
    if (foe && foe.alive) { if (!GROUND.hud(me, foe)) SCENE.sight(me, null); const s = n ? bearOn(w, me, foe) : null; B.classList.toggle('good', !!(s?.K && s.fit < 1)); } for (const o of t) { const p = spot(add(vis(o).pos, [0, 9, 0])), d = far(o, me); if (!p.on || p.x < 0 || p.x > W || p.y < 0 || p.y > H) { if (o === foe) SCENE.edge(o, 'rgba(255,255,255,.75)'); continue; } g.globalAlpha = o === foe ? .95 : .5; const y = p.y - 8; g.fillStyle = 'rgba(4,14,32,.5)'; g.beginPath(); g.moveTo(p.x - 6, y - 8.5); g.lineTo(p.x + 6, y - 8.5); g.lineTo(p.x, y + 1.5); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(p.x - 4.5, y - 7.5); g.lineTo(p.x + 4.5, y - 7.5); g.lineTo(p.x, y); g.fill(); g.globalAlpha = 1; void d; } return true;
  },
  tap: () => true
});
/* 弾が水に立てる柱。自分の前の水面に、一列に */
function splash(w, o) { const me = w.me, [f, r] = axes(me), s = Math.sign(w.chap.miss[0]) || 1; for (let i = 0; i < 9; i++) LEAF.later(260 + i * 55, () => { if (!SCENE.S.on) return; const p = add(me.pos, add(mul(f, 40 + i * 16), mul(r, s * (15 - i * .5) + (Math.random() - .5) * 3))); if (groundAt(p[0], p[2]) > .3) return; p[1] = .4; for (let j = 0; j < 4; j++) bit({ p: add(p, [(Math.random() - .5) * 1.2, 0, (Math.random() - .5) * 1.2]), v: [(Math.random() - .5) * 2, 9 + 7 * Math.random(), (Math.random() - .5) * 2], r: .55, grow: 1.5, life: .75, col: [.86, .90, .93], a: .8, fall: 15, drag: .7 }); }, true); void o; }
}
