'use strict';
/* ==================================================================
   맨몸판。遊びだけを先に試す版。いまある機体と海だけで、言葉も演出も新しい絵も無い
     RAW.start(番号)   7 뒤에 붙기  9 낮게 숨기  10 사진 찍기  12 조명탄  14 마주 보기      RAW.stop()  日誌へ戻る
   勝っても負けても、同じ長の初めへ戻る(負けた時は1秒以内)。決まりと数は、시안 の play.js(K と step)を、3D の距離と速さに直した物
   1つの遊び = { me, foe, hour, sky, fire 引き金, brake 減速, K 数, make() 試合を作る, step(w, R, dt) 決まり, mind(w, o, dt) 相手の飛ばし方, ride(o, w, dt) 決めた道筋, busy(w, R) 何か起きている時か,
              keys pace cam hud paint tap event mood  空の上の見せ方(無ければ、ふだんのまま) }
   R = w.raw は、その1回だけの様子。R.over が付いたら終わり
   ================================================================== */
const RAW = (() => {
const GOLD_ = '#ffc61a', RED_ = '#ff5a62', DIM = 'rgba(255,255,255,.55)', SHADE_ = 'rgba(4,14,32,.42)', TAU = 2 * Math.PI;
const put = (o, P, f, V) => { o.pos = P; o.f = o.nose = norm(f); o.u = o.cu = flat(UP, o.f); Object.assign(o, { V, n: 1, w: 0, aoa: 0, stall: 0, trace: [], rail: null, move: null, sunk: false }); };
const park = o => { o.job = 'park'; o.rail = { k: 'park' }; o.sunk = true; o.trigger = false; o.pos = [o.pos[0], 9000 + o.no * 200, o.pos[2]]; }, off = o => o.sunk || o.job === 'park', far = (a, b) => len(sub(a.pos, b.pos));
const rel = (me, o) => { const f = horiz(me.f), r = cross(f, UP), P = sub(o.pos, me.pos); return [dot(P, f), P[1], dot(P, r)]; }, tell = (w, what, more) => w.fx.push({ k: 'leaf', what, ...more }), rnd = (a, b) => a + (b - a) * Math.random();
const fresh_ = o => { showPlane(o.slot, o, 0, true); trails[o.slot] = []; soot[o.slot] = []; paths[o.slot] = []; };
/* 引き金の音ではなく、短い合図の音 */
const tone = (f, d = .06, v = .5) => shot(f, d, v), buzz = p => { try { navigator.vibrate?.(p); } catch {} };
/* 大きな機体を1機。撃っても落ちない */
function heavy_(w, type, P, f, V, team) { const o = makePlane(type, P, f, V); Object.assign(o, { team, no: 1, skill: '', slot: 'ward', tag: 'ward', ward: true, soft: 0, thr: .8, nAv: 1.6, nSus: 1.2, route: { head: Math.atan2(f[0], -f[2]), V, h: P[1], climb: 0, ph: 2, amp: .02 } }); o.guard = () => 0; w.wards.push(o); w.all.push(o); arm(o, false); return o; }
const fightOf = (D, them, at, alt, more) => newFight({ me: D.me, foe: D.foe, us: 1, them, skill: 'rookie', start: 'front', alt, arms: false, seed: (Math.random() * 1e9) | 0, at, ...more });
/* 終わり。red は赤い字(쐈다.) */
function end(w, win, red = '') { const R = w.raw; if (R.over) return; R.over = { win, t: 0, red }; buzz(win ? [14, 40, 14] : [60, 40, 90]); if (!win && !red) tone(170, .5, .9); }

/* ---------- 画面の部品 ---------- */
const ring_ = (p, r, a, b, w, c) => { arcAt(p.x, p.y, r, a, b, w + 2.6, SHADE_); arcAt(p.x, p.y, r, a, b, w, c); }, fill_ = (p, r, k, w, c) => { if (k > 0) ring_(p, r, -PI / 2, -PI / 2 + TAU * Math.min(1, k), w, c); };
const inPage = p => p.on && p.x > 24 && p.x < W - 24 && p.y > 24 && p.y < H - 24;
const dot_ = (x, y, r, c) => { g.fillStyle = SHADE_; g.beginPath(); g.arc(x, y, r + 1.4, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, bar_ = (x, y, w, h, c) => { g.fillStyle = SHADE_; g.fillRect(x - 1.4, y - 1.4, w + 2.8, h + 2.8); g.fillStyle = c; g.fillRect(x, y, w, h); };
/* 機体の外にある物の向き */
const point_ = (P, c, pad = 0) => { const e = edgeOf(spot(P), 34 + pad, 44, H - 36); SCENE.chevron(e, 0, c); return e; };

/* ==================================================================
   7  뒤에 붙기。B-52 へ寄ってくる미그の後ろに付いていれば、翼を振って帰っていく。미그は急に減速して、こちらを前へ押し出す。撃てば終わり
   ================================================================== */
const TAG = {
  me: 'f5e', foe: 'mig21', hour: 'late', fire: true, brake: true, chase: true,
  K: { near: 30, far: 430, cone: .36, fill: 2.7, go: 64, lose: 3, six: 1.7, gap: 125, waves: [[.2, 1], [9, 2], [23, 3], [40, 3]] },
  make() {
    const w = fightOf(this, 3, [-2500, 5200], 3400), me = w.me, f = [Math.sin(.7), 0, -Math.cos(.7)], r = cross(f, UP); put(me, [-2500, 3400, 5200], f, 205); const b = heavy_(w, 'b52', add(me.pos, add(mul(f, 330), add(mul(r, 70), [0, 26, 0]))), f, 190, 0); w.hot = true; w.foe = w.them[0];
    w.raw = { b, wave: 0, queue: 0, gap: 0, got: 0, miss: 0, side: rnd(0, 1) < .5 ? -1 : 1, six: null, caught: 0, n: 0 }; me.guard = () => 0; for (const o of w.them) { o.guard = () => 0; park(o); } return w;
  },
  enter(w, R, o) {
    const b = R.b, f = horiz(b.f), r = cross(f, UP), s = R.side = -R.side, n = R.n++; o.fill = o.tr = o.hold = o.at = 0; o.cut = rnd(.6, 1.5); o.cuts = 0; o.side = s; o.lane = n % 2; o.pos = w.me.pos;
    /* 後ろの半分では、1機がまっすぐ自分の後ろへ来る */
    if (n === 5) { const me = w.me; put(o, add(me.pos, add(mul(me.f, -520), [0, 60, 0])), me.f, me.V); fresh_(o); return this.behind(w, R, o, 520); }
    put(o, add(b.pos, add(mul(f, -(540 + 120 * (n % 3))), add(mul(r, s * rnd(200, 380)), [0, rnd(-90, 130), 0]))), norm(add(f, mul(r, -s * .18))), b.V + 56); o.job = 'come'; fresh_(o); tone(520, .05, .3);
  },
  behind(w, R, o, d0 = 200) { const me = w.me; o.job = 'six'; o.hold = 0; R.six = { o, t: 0, T: this.K.six, done: 0 }; R.sixes = (R.sixes || 0) + 1; o.rail = { k: 'six', t: 0, b: norm(sub(o.pos, me.pos)), d0, d1: 150, T: 1.1, up: .10, side: rnd(-.12, .12) }; tone(420, .10, .9); tone(300, .22, .8); buzz(30); },
  step(w, R, dt) {
    const K = this.K, me = w.me, b = R.b; while (R.wave < K.waves.length && R.t > K.waves[R.wave][0]) R.queue += K.waves[R.wave++][1]; R.gap -= dt; if (R.queue > 0 && R.gap <= 0) { const o = w.them.find(off); if (o) { R.queue--; R.gap = .7; this.enter(w, R, o); } }
    if (me.fired) { SCENE.white.style.opacity = 0; return end(w, false, 'pen_shot'); }
    let T = null, top = 1e9; for (const o of w.them) { if (o.job !== 'come') { o.on = 0; continue; } const a = aimAt(me, o, 0), r = far(o, me), in_ = r > K.near && r < K.far && between(me.nose, a.dir) < K.cone && dot(me.f, o.f) > .5; o.on = in_ ? Math.min(1, (o.on || 0) + dt * 6) : 0; const q = r * (1 + 2.2 * between(me.nose, a.dir)); if (a.off < 1.1 && r < 1300 && q < top) { top = q; T = o; } }
    if (T) { R.tgt = T; w.foe = T; } else if (!R.tgt || R.tgt.job !== 'come') { R.tgt = w.them.find(o => o.job === 'come') || null; if (R.tgt) w.foe = R.tgt; }
    for (const o of w.them) if (o.job === 'come') {
      if (o.on) { o.fill += dt / K.fill; o.tr += dt; if (o.tr > o.cut && !(o.hold > 0) && o.cuts < 2 && far(o, me) < 260) { o.hold = 1.05; o.cuts++; o.cut = o.tr + rnd(1.0, 1.7); tell(w, 'cut', { o }); } } else o.fill = Math.max(0, o.fill - dt * .16);
      const [x] = rel(me, o); if (x < 6 && x > -160 && far(o, me) < 190 && (o.hold > 0 || o.tr > .2) && !R.six) { this.behind(w, R, o, far(o, me)); R.over_ = R.t; continue; }
      if (o.fill >= 1) { R.got++; o.job = 'home'; o.at = 0; o.rock = 1.5; tell(w, 'got', { o }); continue; }
      const d = far(o, b); o.near = clamp(1 - (d - 130) / 900, 0, 1); if (d < 135) { R.miss++; o.job = 'home'; o.at = 1.4; tell(w, 'miss', { o }); if (R.miss >= K.lose) return end(w, false); }
    }
    const S = R.six; if (S) { S.t += dt; if (!S.done && S.t > S.T) { S.done = 1; S.ok = JUKE.sway(me) > .42 || Math.abs(me.sx) > .8; if (S.ok) tell(w, 'slip', { o: S.o }); else { R.caught++; tell(w, 'caught', { o: S.o }); } } if (S.done && S.t > S.T + (S.ok ? .1 : 1.5)) { const o = S.o; o.rail = { k: 'by', t: 0, K: s => [[0, rel(me, o)], [.6, [-30, 9, 34 * s]], [1.2, [90, 12, 42 * s]], [2.0, [230, 16, 30 * s]]], side: Math.random() < .5 ? -1 : 1 }; o.job = 'pass'; o.at = 0; R.six = null; } }
    for (const o of w.them) if (o.job === 'pass' && !o.rail) { o.job = 'come'; o.cut = o.tr + rnd(.8, 1.6); }
    if (R.t > K.go && !R.queue && (w.them.every(o => o.job === 'park' || o.job === 'home') || R.t > K.go + 9)) end(w, true);
  },
  mind(w, o, dt) {
    const R = w.raw, me = w.me, b = R.b, f = horiz(b.f), r = cross(f, UP); if (o.rock > 0) o.rock -= dt; if (o.job === 'home') { o.at += dt; const D = norm(add(add(mul(r, o.side * (o.at > 1.2 ? .8 : .1)), mul(f, .7)), [0, o.at > 1.2 ? .22 : 0, 0])); if (o.at > 7 || o.at > 2.4 && far(o, me) > 700) park(o); o.V += clamp(me.V + 60 - o.V, -20, 30) * dt; return { L: toward(o, D, 4.5), thr: 1, fire: false }; }
    if (o.job !== 'come') return { L: mad(UP, o.f, -o.f[1]), thr: .7, fire: false };
    const S = add(b.pos, add(mul(r, o.side * (74 + 34 * o.lane)), [0, 6, 0])), d = sub(S, o.pos), L = dot(d, f); let V = b.V + clamp(L * .075, 12, 52); if (o.on) V = Math.min(V, b.V + 26); if (o.hold > 0) { o.hold -= dt; V = o.hold > .1 ? b.V - 74 : V; } o.V += clamp(V - o.V, -105 * dt, 30 * dt);
    const sw = Math.sin(w.t * 1.7 + o.no * 2.1) * (o.on ? .30 : .07), D = norm(add(add(mul(f, 380), mul(sub(d, mul(f, L)), .9)), mul(r, sw * 380))); return { L: toward(o, D, 5.4), thr: .7, fire: false, brake: o.hold > 0 ? 1 : 0 };
  },
  keys(w, R, k) {
    const me = w.me, t = R.tgt && R.tgt.job === 'come' ? R.tgt : null, b = R.b; let V = b.V + clamp(rel(me, b)[0] * .10 - 14, -22, 60); if (t) { const a = aimAt(me, t, 0); if (a.off < 1.2) V = t.hold > 0 ? me.V : t.V + clamp((a.r - this.K.gap) * .17, -24, 62); } if (k.brake) V = me.V - 60;
    const d = V - me.V; k.thr = clamp(.62 + d / 20, .05, 1); k.brake = k.brake || d < -20; me.V += clamp(d, k.brake ? -34 : -12, 16) * STEP * 2; return k;
  },
  event(w, R, e) { const o = e.o; if (e.what === 'cut') { tone(900, .10, .55); fx_puffs(o, 5); view.shake = Math.max(view.shake, .25); } if (e.what === 'got') { tone(1050, .07, .5); setTimeout(() => tone(1400, .09, .5), 90); buzz(20); R.slow = .35; } if (e.what === 'miss') { tone(240, .35, .9); buzz([40, 40, 40]); } if (e.what === 'caught') { tone(200, .4, .8); view.shake = .7; } if (e.what === 'slip') { R.slow = .3; view.shake = .4; } },
  pace(w, R, dt) { if (R.slow > 0) { R.slow -= dt; return .5; } return 1; },
  mood: w => w.raw.six ? 'danger' : w.raw.t > 20 ? 'fight' : 'calm',
  busy: (w, R) => !!R.six || w.them.some(o => o.job === 'come' && o.on),
  hud(w, R) {
    const me = w.me, K = this.K, b = R.b; { const p = spot(vis(b).pos || b.pos); if (inPage(p)) { const r = clamp(28 * focal() / p.z, 16, 90); corners(p.x, p.y, r, r * .3, 4, SHADE_); corners(p.x, p.y, r, r * .3, 1.8, DIM); for (let i = 0; i < K.lose; i++) dot_(p.x + (i - 1) * 13, p.y - r - 13, 4, i < R.miss ? RED_ : '#fff'); } else if (far(b, me) > 60) { const e = point_(b.pos, '#fff'); for (let i = 0; i < K.lose; i++) dot_(clamp(e.x, 40, W - 40) + (i - 1) * 11, clamp(e.y + 20, 30, H - 30), 3.4, i < R.miss ? RED_ : '#fff'); } }
    for (const o of w.them) if (o.job === 'come') { const p = spot(vis(o).pos || o.pos), on = o === R.tgt; if (!inPage(p)) { point_(o.pos, o.near > .5 ? RED_ : on ? GOLD_ : '#fff'); continue; } const r = clamp(8.5 * focal() / p.z, 15, 78) + 7; ring_(p, r, 0, TAU, on ? 1.8 : 1.2, o.near > .55 && Math.sin(w.t * 14) > 0 ? RED_ : on ? '#fff' : DIM); fill_(p, r, o.fill, 4.2, GOLD_); if (o.near > 0) ring_(p, r + 7, PI / 2 - PI * o.near, PI / 2 + PI * o.near, 1.6, RED_); if (o.hold > 0) ring_(p, r + 13, 0, TAU, 2.6, '#fff'); }
    if (R.six) closeOn(w.me, R.six); { const x = W / 2 - 90, n = 9; bar_(x, 16, 180, 3, 'rgba(255,255,255,.35)'); bar_(x, 16, 180 * clamp(R.t / K.go, 0, 1), 3, '#fff'); for (let i = 0; i < n; i++) dot_(x + 6 + i * 21, 30, 3.6, i < R.got ? GOLD_ : i < R.got + R.miss ? RED_ : 'rgba(255,255,255,.35)'); }
  }
};
/* 自分へ閉じてくる輪。横へ振っていれば白くなる */
function closeOn(me, S) { const p = spot(vis(me).pos); if (!p.on) return; const k = clamp(1 - S.t / S.T, 0, 1), R0 = clamp(me.p.b * .5 * focal() / p.z, 40, 90), ok = JUKE.sway(me) > .42 || Math.abs(me.sx) > .8, c = ok ? '#fff' : RED_; ring_(p, R0, 0, TAU, 1.4, c); if (!S.done) ring_(p, R0 + clamp(H * .34, 90, 190) * k, 0, TAU, k < .4 ? 4 : 2.8, c); }
/* 翼から、白い筋をひと吹き。急に減速した合図 */
function fx_puffs(o, n) { const v = vis(o); if (!v?.pos) return; for (let i = 0; i < n; i++) for (const s of [-1, 1]) bit({ p: local(v, [-1.5 - i * .5, .3, s * 2.4]), v: mul(o.f, o.V * .75), r: .6, grow: 6, life: .55, col: [.92, .94, .98], a: .5 }); }

/* ==================================================================
   9  낮게 숨기。レーダーが10拍で一回りし、最後の拍に線より上にいれば見つかる。低い所は遅く、後ろから追い付かれる。終わりでは、逆に高く上がって翼を振る
   ================================================================== */
const HUSH = {
  me: 'mig19s', foe: 'mig19s', hour: 'noon', fire: false, chase: false,
  K: { line: 58, chase: 245, burn: 17, gap: 1000, seen: 330, L: 9300, hits: 3, rest: [.45, .8], beat: [[.30, .30], [.38, .38], [.23, .23], [.36, .19], [.18, .36], [.27, .27]], show: 260, T: 15 },
  make() {
    const w = fightOf(this, 2, [564, 4227], 150), me = w.me, f = [Math.sin(5.526), 0, -Math.cos(5.526)]; put(me, [564, 165, 4227], f, 236); w.hot = true; w.raw = { gap: this.K.gap, dist: 0, seen: 0, hits: 0, b: null, rest: .5, n: 0, st: 'run', rolls: 0, rs: 0, flash: 0, shotT: 0, last: me.pos };
    w.them.forEach((o, i) => { put(o, add(me.pos, mul(f, -this.K.gap - 60 * i)), f, 233); o.job = 'chase'; o.rail = { k: 'chase', t: 0, i }; o.guard = () => 0; }); return w;
  },
  agl: me => me.pos[1] - Math.max(0, groundAt(me.pos[0], me.pos[2])),
  /* 島の陰か。レーダーは、来た方の海岸の高い所にある */
  shaded(w) { const me = w.me, a = [564 + 2600, 210, 4227 + 2300], d = sub(me.pos, a); for (let i = 6; i < 40; i++) { const p = mad(a, d, i / 40); if (groundAt(p[0], p[2]) > p[1] + 2) return true; } return false; },
  step(w, R, dt) {
    const K = this.K, me = w.me, h = this.agl(me), end_ = R.st === 'show'; R.h = h; const V = lerp(192, 268, smooth((h - 40) / 170)); me.V += clamp(V - me.V, -15, 12) * dt; R.dist += len(sub(me.pos, R.last)); R.last = me.pos; R.flash = Math.max(0, R.flash - dt * 2.2);
    if (!me.alive || me.crashed) return end(w, false);
    if (R.st === 'run') {
      R.gap += (me.V - K.chase - (R.burn ? K.burn : 0)) * dt; R.gap = Math.min(R.gap, 1900); if (!R.burn && R.dist > K.L * .52) { R.burn = 1; tell(w, 'burn'); } let b = R.b;
      if (!b) { if ((R.rest -= dt) <= 0) { const q = K.beat[R.n % 2 && Math.random() < .5 ? 3 + (Math.random() * 3 | 0) : Math.random() * 6 | 0]; R.b = { i: 0, t: 0, q, late: Math.random() < .4 && R.n > 1 ? rnd(.6, 1.3) : 0 }; R.n++; } }
      else { b.t += dt; const wait = (b.i === 9 ? b.q[1] + b.late : b.q[b.i < 5 ? 0 : 1]) * (R.burn ? .82 : 1); if (b.t >= wait) { b.t -= wait; b.i++; if (b.i < 10) tone(420 + 22 * b.i, .035, .42); else { R.b = null; R.rest = rnd(...K.rest); tone(1250, .10, .6); const bad = h > K.line && !this.shaded(w); R.flash = 1; R.bad = bad; if (bad) { R.seen++; R.gap -= K.seen; tone(620, .16, .9); setTimeout(() => tone(620, .16, .9), 210); buzz([50, 40, 50]); } } } }
      if (R.gap < 460) { if (R.shotT <= 0) { R.shotT = 1.5; R.duck = { t: 0, T: 1.0, o: w.them[0] }; } } R.shotT -= dt; if (R.duck) { R.duck.t += dt; if (R.duck.t >= R.duck.T) { const ok = JUKE.sway(me) > .5 || Math.abs(me.sx) > .8; if (!ok) { R.hits++; me.took.wingR = (me.took.wingR || 0) + 1; w.fx.push({ k: 'hit', pos: add(me.pos, [0, .5, 0]), on: me, by: w.them[0], he: .8, zone: 'wingR', at: [0, 0, 2.5] }); } R.duck = null; if (R.hits >= K.hits) return end(w, false); } }
      for (const o of w.them) o.trigger = !!R.duck && R.duck.t > .55;
      if (R.gap < 110) return end(w, false); if (R.dist > K.L) { R.st = 'show'; R.t0 = R.t; R.b = null; R.duck = null; for (const o of w.them) o.trigger = false; tone(1050, .1, .5); }
    }
    /* 高く上がり、翼を3回振る */
    if (end_) { const r = cross(horiz(me.f), UP), b = dot(me.u, r), s = b > .36 ? 1 : b < -.36 ? -1 : 0; if (h > K.show && s && s !== R.rs) { R.rs = s; R.rolls++; tone(700 + 120 * R.rolls, .06, .5); } if (R.rolls > 3) return end(w, true); if (R.t - R.t0 > K.T) return end(w, false); }
  },
  mind: (w, o) => ({ L: mad(UP, o.f, -o.f[1]), thr: .8, fire: !!o.trigger }),
  ride(o, w, dt) { const me = w.me, R = w.raw, f = horiz(me.f), r = cross(f, UP), i = o.rail.i, g_ = R.gap + 70 * i, P = add(me.pos, add(mul(f, -g_), add(mul(r, (i ? -46 : 38) + Math.sin(w.t * .7 + i) * 16), [0, 26 + 10 * i, 0]))); P[1] = Math.max(P[1], groundAt(P[0], P[2]) + 40); const q = add(mul(o.pos, 1 - Math.min(1, dt * 3)), mul(P, Math.min(1, dt * 3))); o.f = o.nose = norm(add(sub(me.pos, q), [0, 4, 0])); o.pos = R.st === 'show' ? mad(o.pos, o.f, 150 * dt) : P; o.u = o.cu = flat(UP, o.f); o.V = me.V; o.n = 1; o.w = 0; o.thr = R.burn ? 1 : .8; },
  event(w, R, e) { if (e.what === 'burn') { tone(180, .5, .8); setTimeout(() => tone(240, .5, .8), 160); buzz([40, 60, 40]); R.flare = 1.6; } },
  /* 海に当たらない高さで、下げる手を受け止める。低く飛ぶほど遅いので、推力は触らない */
  keys(w, R, k) { const me = w.me, h = this.agl(me), a = mad(me.pos, me.f, me.V * 1.6), h2 = a[1] - Math.max(0, groundAt(a[0], a[2])); if (h < 90 && me.f[1] < .02) { const lim = clamp((h - 17) / 60, 0, 1) * .16; if (-me.f[1] > lim) k.y = Math.max(k.y, clamp((-me.f[1] - lim) * 9, .1, 1)); } if (h2 < 14 && h < 140) k.y = Math.max(k.y, .55); k.thr = .85; k.brake = false; return k; },
  mood: w => w.raw.gap < 600 ? 'danger' : 'calm',
  busy: (w, R) => !!R.b || !!R.duck || R.st === 'show' || R.gap < 1200,
  hud(w, R) {
    const K = this.K, me = w.me, x = 34, y0 = H * .20, y1 = H * .80, at_ = h => lerp(y1, y0, clamp(h / 250, 0, 1)), yl = at_(K.line), hot = R.st === 'run' && R.h > K.line; bar_(x - 1.5, y0, 3, y1 - y0, 'rgba(255,255,255,.4)');
    if (R.st === 'run') { bar_(x - 12, yl - 1, 24, 2.4, R.flash > .1 && R.bad ? RED_ : '#fff'); const n = R.b ? R.b.i : 0; for (let i = 0; i < 10; i++) dot_(W / 2 + (i - 4.5) * 24, 26, i === 9 ? 6 : 4, i < n ? hot ? RED_ : '#fff' : R.flash > 0 && !R.b ? R.bad ? RED_ : '#fff' : 'rgba(255,255,255,.28)'); if (R.flash > 0) { g.globalAlpha = R.flash * .8; g.fillStyle = R.bad ? RED_ : '#fff'; const q = spot(add(add(me.pos, mul(horiz(view.fwd), 900)), [0, K.line + Math.max(0, me.ground || 0) - me.pos[1], 0])); if (q.on) g.fillRect(0, q.y - 1.2, W, 2.4); g.globalAlpha = 1; } }
    else { const p = spot(vis(me).pos), u = R.h > K.show; if (p.on) { if (!u) SCENE.chevron({ x: p.x, y: p.y - 74 - 8 * Math.sin(w.t * 6), a: -PI / 2 }, 0, GOLD_); else for (let i = 0; i < 4; i++) dot_(p.x + (i - 1.5) * 18, p.y - 74, 5, i < R.rolls ? GOLD_ : 'rgba(255,255,255,.4)'); } bar_(x - 12, at_(K.show > 250 ? 250 : K.show) - 1, 24, 2.4, GOLD_); fill_({ x: W / 2, y: 26 }, 12, 1 - (R.t - R.t0) / K.T, 3, '#fff'); }
    dot_(x, at_(R.h || 0), 6, hot ? RED_ : '#fff');
    if (R.st === 'run') { const L = Math.min(260, W * .32), xx = W / 2 - L / 2, k = clamp(1 - R.gap / 1900, 0, 1); bar_(xx, H - 22, L, 3, 'rgba(255,255,255,.35)'); dot_(xx + L, H - 20.5, 5, '#fff'); { const f = R.flare > 0 ? (R.flare -= 1 / 60) : 0; if (f > 0) ring_({ x: xx + L * k, y: H - 20.5 }, 6 + 26 * (1.6 - f) / 1.6, 0, TAU, 2, RED_); } dot_(xx + L * k, H - 20.5, R.burn ? 6 : 5, R.gap < 600 || R.burn ? RED_ : GOLD_); for (let i = 0; i < K.hits; i++) dot_(xx + L + 20 + i * 13, H - 20.5, 4, i < R.hits ? RED_ : '#fff'); bar_(xx, H - 12, L * clamp(R.dist / K.L, 0, 1), 2, '#fff'); } if (R.duck) closeOn(me, R.duck);
  }
};

/* ==================================================================
   14  마주 보기。正面から近付き、先に曲がった方の負け。翼の端が震えたら、もうすぐ曲がる人。震えない人は最後まで曲がらない。震えるふりをする人もいる
   ================================================================== */
const CHICK = {
  me: 'f15k', foe: 'mig29', hour: 'late', fire: true, chase: false,
  K: { from: 3.9, v: [.80, .86, .92, .96, 1.0], crash: .12, tell: .62, rest: 1.15, lose: 3 },
  make() {
    const w = fightOf(this, 1, [-3000, 9000], 2500), me = w.me, f = norm([Math.sin(.5), -.075, -Math.cos(.5)]); put(me, [-3000, 2500, 9000], f, 290); me.guard = () => 0; me.rail = { k: 'duel', t: 0 }; const o = w.foe; put(o, mad(me.pos, f, 3900), mul(f, -1), 400); o.guard = () => 0; o.rail = { k: 'duel', t: 0 }; o.job = 'duel'; w.hot = true;
    w.raw = { r: 0, line: 0, won: 0, st: 'wait', wait: .45, d: 3.9, f, wob: 0, B: this.plan(), best: 9, slow: 0, y: 0, z: 0 }; return w;
  },
  /* 5人の曲がる距離(km)。-1 は最後まで曲がらない。震えるふりは4人目、いちばん遅いのは5人目 */
  plan: () => [rnd(1.15, 1.45), rnd(.70, 1.0), Math.random() < .7 ? -1 : rnd(.55, .8), rnd(.34, .50), Math.random() < .6 ? rnd(.25, .32) : -1],
  step(w, R, dt) {
    const K = this.K, me = w.me; if (me.fired) return end(w, false, 'pen_shot3'); const v = K.v[R.r], b = R.B[R.r];
    if (R.st === 'wait') { if ((R.wait -= dt) <= 0) { R.st = 'run'; R.lie = R.r === 3 ? rnd(1.5, 1.9) : -1; R.tick = 0; } return; }
    if (R.st === 'run') {
      R.d -= v * dt; const soon = b > 0 && R.d < b + v * K.tell, sham = R.lie > 0 && R.d < R.lie && R.d > R.lie - v * K.tell; R.wob += ((soon || sham ? 1 : 0) - R.wob) * Math.min(1, dt * 16); if ((R.tick -= dt) <= 0) { R.tick = clamp(R.d * .16, .07, .5); tone(260 + 340 * (1 - R.d / 3.9), .035, .30); }
      if (R.turn) { R.st = 'me'; R.line++; R.side = R.turn; R.wait = K.rest; R.pass = R.d; tone(210, .3, .8); if (R.line >= K.lose) R.lost = 1; return; }
      if (b > 0 && R.d <= b) { R.st = 'he'; R.won++; R.side = Math.random() < .5 ? -1 : 1; R.wait = K.rest + (b < .5 ? .5 : 0); R.pass = b; R.best = Math.min(R.best, b); if (b < .6) { R.slow = .55; view.shake = 1; } else view.shake = .5; sfxBy(w.foe, b < .6 ? 1 : .5); buzz(b < .5 ? [30, 30, 60] : 20); return; }
      if (R.d <= K.crash) { w.fx.push({ k: 'boom', pos: w.foe.pos }); R.boom = 1; return end(w, false); }
    } else { R.d = R.d - v * dt * (R.st === 'he' ? 1 : .9); if ((R.wait -= dt) <= 0) { if (R.lost) return end(w, false); if (++R.r >= 5) return end(w, true); R.st = 'wait'; R.wait = .4; R.d = K.from; R.wob = 0; R.turn = 0; const o = w.foe; put(o, mad(me.pos, R.f, 3900), mul(R.f, -1), 400); o.rail = { k: 'duel', t: 0 }; put(me, me.pos, R.f, 290); me.rail = { k: 'duel', t: 0 }; R.y = R.z = 0; fresh_(o); } }
  },
  mind: (w, o) => ({ L: UP, thr: .9, fire: false }),
  ride(o, w, dt) {
    const R = w.raw, me = w.me, f = R.f, r = cross(f, UP), mine = o === me, G = mine ? R.st === 'me' : R.st === 'he'; o.rail.g = G ? (o.rail.g || 0) + dt : 0; const t = o.rail.g, s = R.side || 1; o.thr = .95; o.n = G ? 6 : 1; o.w = 0; o.aoa = 0; o.stall = 0;
    if (mine) { const q = smooth(t / .3) * 1.35 * s, F = norm(add(f, add(mul(r, s * Math.min(1.1, t * t * .55 + t * .12)), [0, Math.min(.35, t * .22), 0]))); o.pos = mad(o.pos, G ? F : f, 290 * dt); o.f = o.nose = G ? F : f; o.u = o.cu = flat(spin(UP, o.f, q), o.f); o.V = 290; }
    else { const v = this.K.v[Math.min(4, R.r)] * 1000 - 290, F = norm(add(mul(f, -1), add(mul(r, s * Math.min(1.2, t * .75)), [0, Math.min(.5, t * .30), 0]))); if (!G && R.st !== 'me') { o.pos = add(mad(me.pos, f, R.d * 1000), mul(o.u, 1.2)); o.f = o.nose = mul(f, -1); } else { o.pos = mad(o.pos, F, v * dt); o.f = o.nose = F; } const w_ = R.wob * Math.sin(w.t * 58) * .13; o.u = o.cu = flat(spin(spin(UP, o.f, w_), o.f, G ? smooth(t / .22) * 1.5 * s : 0), o.f); o.V = v; }
  },
  keys(w, R, k) { const m = Math.hypot(k.x, k.y); R.push = m > .72 ? (R.push || 0) + 1 : 0; if (R.st === 'run' && !R.turn && R.push > 2) R.turn = k.x < 0 ? -1 : 1; return { ...k, x: 0, y: 0 }; },
  /* 相手がいつも見える大きさになるよう、遠い間は望遠にする。自機は写さない */
  cam(w, R, dt) {
    const me = w.me, v = vis(me), o = vis(w.foe).pos; if (!v.pos || !o) return false; const p = add(v.pos, add(mul(v.n, 9), mul(v.u, 1.2))), d = sub(o, p), L = len(d), dir = mul(d, 1 / Math.max(1, L)), tele = k => clamp(2 * Math.atan(k / Math.max(40, L)) * 180 / PI, 1.3, 62), run = R.st === 'run' || R.st === 'wait', he = R.st === 'he' && between(dir, v.n) < .9, want = run ? tele(24) : he ? tele(62) : 62;
    R.fov = run ? want : (R.fov || 62) + (want - (R.fov || 62)) * Math.min(1, dt * (he ? 9 : 14)); const f = he ? norm(add(mul(v.n, .30), mul(dir, .70))) : v.n, wob = clamp(1.4 - R.d, 0, 1) * .006 * R.fov / 62; cam.pit = 0; CX = W / 2; CY = H * .5; view.look = 0; view.f = f; view.u = v.u; view.fov = wideFov(R.fov); view.shake = R.fov > 30 ? Math.max(0, view.shake - dt * 1.6) : 0;
    aimCamera(p, norm(add(f, [Math.sin(w.t * 31) * wob, Math.sin(w.t * 27) * wob, 0])), flat(v.u, f), view.fov, true); if (craft.me) craft.me.root.visible = false; return true;
  },
  pace(w, R, dt) { if (R.slow > 0) { R.slow -= dt; return .30; } return 1; },
  mood: () => 'danger', busy: () => true,
  hud(w, R) {
    const p = spot(vis(w.foe).pos); if (p.on && R.st === 'run') { const r = clamp(7 * focal() / p.z, 30, 150) + 12; ring_(p, r + 60 * clamp(R.d / 3.9, 0, 1), 0, TAU, 2.2, R.d < 1 ? RED_ : '#fff'); }
    const x = W / 2; for (let i = 0; i < 5; i++) dot_(x + (i - 2) * 22, 26, 5, i < R.r || i === R.r && (R.st === 'he' || R.st === 'me') ? (R.hist ||= [])[i] === undefined && i <= R.r ? (R.hist[i] = R.st === 'he' ? GOLD_ : R.st === 'me' ? RED_ : R.hist[i]) || '#fff' : R.hist[i] || '#fff' : 'rgba(255,255,255,.3)');
    bar_(x - 80, H - 24, 160, 3, 'rgba(255,255,255,.4)'); for (let i = 0; i <= this.K.lose; i++) bar_(x - 80 + 160 * i / this.K.lose - 1, H - 28, 2, 11, '#fff'); dot_(x + 80 - 160 * R.line / this.K.lose, H - 22.5, 6, R.line >= this.K.lose - 1 ? RED_ : GOLD_);
  }
};
/* すれ違う音 */
function sfxBy(o, k) { if (!ac || !prefs.loud) return; const c = sndClip(sndEng(o.type), 'pass'); if (!c) return; const s = ac.createBufferSource(), v = gain(1.1 * k, bus.fx); s.buffer = c.buf; s.playbackRate.value = 1.25; s.connect(v); s.start(ac.currentTime, c.a + Math.max(0, c.at - .35)); s.onended = () => v.disconnect(); }

/* ==================================================================
   10  사진 찍기。폭격기 의 まわりを、寄ったり離れたりしながら4か所を撮る。寄るほど大きく写り、そのぶん揺れる。雲が間に入ると白く写る。フィルムは8枚
   自機は폭격기 と同じ速さで飛び、操縦桿は、폭격기 から見た上下左右のずれを動かす
   ================================================================== */
const PHOTO = {
  me: 'f4e', foe: 'mig21', hour: 'sunset', fire: true, chase: false,
  K: { film: 8, T: 85, lens: 9.5, min: .78, big: 2.3, cool: .55, blur: 10.5 },
  /* 폭격기 の機体座標での場所、写る大きさ(m)、そこを撮る時の自機の前後 */
  SUB: [{ p: [-15.6, 4.4, 0], r: 2.3, x: -30, ok: (x, y, z) => Math.abs(z) > 8 && Math.abs(y - 3) < Math.abs(z) * 1.1 }, { p: [-4.4, -.5, 5.75], r: 2.1, x: -16, ok: (x, y, z) => y < .5 && Math.abs(z) > 5, side: 1 }, { p: [10.6, -1.4, 0], r: 1.8, x: -1, ok: (x, y, z) => y < -6 && Math.abs(z) < -y * 1.5 }, { p: [-19.2, .5, 0], r: 1.8, x: -42, ok: (x, y, z) => x < -26 && Math.hypot(y, z) < 16 }],
  make() {
    const w = fightOf(this, 1, [2500, 9500], 4300), me = w.me, f = [Math.sin(-.4), 0, -Math.cos(-.4)]; put(me, [2500, 4300, 9500], f, 205); park(w.foe); me.guard = () => 0; me.rail = { k: 'slide', t: 0 }; const b = heavy_(w, 'tu16', me.pos, f, 205, 1); w.hot = true; w.foe = w.them[0];
    w.raw = { b, P: [-34, 4, 46], V: [0, 0, 0], sub: 0, film: this.K.film, got: [null, null, null, null], shot: null, cool: 0, fog: 0, next: rnd(6, 9), gust: 0, ang: [0, 0], near: 40, back: 0, wave: 0, rs: 0, rolls: [], both: 0, side: 1 }; return w;
  },
  at(R, p) { const v = vis(R.b); return v.pos ? local(v, p) : R.b.pos; }, spotOf(R, i) { const q = this.SUB[i].p; return [q[0], q[1], this.SUB[i].side ? q[2] * (R.P[2] < 0 ? -1 : 1) : q[2]]; },
  step(w, R, dt) {
    const K = this.K, P = R.P, me = w.me, B_ = R.b, q_ = sub(me.pos, B_.pos), x = P[0], y = dot(q_, B_.u), z = dot(q_, cross(B_.nose, B_.u)); /* 傾いている時も、翼までの近さを正しく測る */ R.cool -= dt; const q = Math.hypot(y, z), body = x > -21 && x < 16 ? q - 1.8 : Math.hypot(q, x < -21 ? -21 - x : x - 16), wing = x > -10 && x < 9 && Math.abs(z) < 19 ? Math.abs(y + .6) : 99, tail = x > -22 && x < -11 && Math.abs(z) < 7.5 && y > -1 && y < 9 ? Math.min(Math.abs(z), 7) : 99; R.near = Math.min(body, wing + 1, tail + 1);
    if (R.near < 2.4) { w.fx.push({ k: 'boom', pos: me.pos }); return end(w, false); }
    R.next -= dt; if (R.next < 0) { R.bank = { t: 0, T: rnd(1.6, 2.6) }; R.next = rnd(5, 8); } if (R.bank) { R.bank.t += dt; R.fog = Math.sin(clamp(R.bank.t / R.bank.T, 0, 1) * PI) ** .6; if (R.bank.t > R.bank.T) { R.bank = null; R.fog = 0; } }
    /* 尾の人。近くに居続けると手を振る。翼を振って返せば、両手で答える */
    if (x < -24 && x > -64 && q < 12) R.back += dt; else R.back = Math.max(0, R.back - dt * 2); if (R.back > 1.4 && !R.hello) { R.hello = 1; R.wave = 3.4; tell(w, 'wave'); } R.wave = Math.max(0, R.wave - dt); R.both = Math.max(0, R.both - dt); { const s = R.V[2] > 9 ? 1 : R.V[2] < -9 ? -1 : 0; if (s && s !== R.rs) { R.rs = s; R.rolls.push(R.t); R.rolls = R.rolls.filter(t => R.t - t < 2.6); if (R.hello && R.rolls.length > 2 && !R.did) { R.did = 1; R.both = 3; tell(w, 'wave'); } } }
    if (!R.lean && (R.got.filter(Boolean).length >= 2 || R.t > 32)) R.lean = { t: -.6, s: Math.sign(R.P[2]) || 1 }, tone(300, .4, .5); if (R.lean) { const q = R.lean; q.t += dt; R.b.route.turn = q.t > 0 && q.t < 7 ? -q.s * .024 * Math.min(1, q.t * .6, 7 - q.t) : 0; }
    if (R.got.every(Boolean) && !R.shot) return end(w, true); if (!R.film && !R.shot || R.t > K.T) end(w, false);
  },
  mind: (w, o) => ({ L: UP, thr: .7, fire: false }),
  ride(o, w, dt) {
    const R = w.raw, b = R.b, f = b.f, r = cross(horiz(f), UP), S = this.SUB[R.sub], k = R.stick || { x: 0, y: 0 }, P = R.P, V = R.V, near = clamp(18 / (R.near + 4), 0, 1.5), t = w.t; const slow = clamp(R.near / 34, .30, 1), vy = k.y * 14 * slow, vz = k.x * 17 * slow, xt = R.sub === 3 ? -20 - 9 - .85 * Math.hypot(P[1], P[2]) : S.x, wait_ = P[0] < -10 && xt > -11.5 && Math.abs(P[1] + .6) < 5.5 && Math.abs(P[2]) < 23, vx = clamp(((wait_ ? -12 : xt) - P[0]) * .7, -8, 8);      // 翼と同じ高さの間は、前へ出さない
    for (const [i, q] of [[0, vx], [1, vy], [2, vz]]) V[i] += clamp(q - V[i], -20 * dt, 20 * dt); const g_ = near ** 1.5 * (P[0] < -22 && Math.hypot(P[1], P[2]) < 9 ? 1.4 : 1) * (.35 + 1.15 * (.5 + .5 * Math.sin(t * 1.55 + Math.sin(t * .61) * 1.7)) ** 1.4); R.gust = g_; const n = (a, p) => Math.sin(t * a + p) * .6 + Math.sin(t * a * 2.3 + p * 3) * .4; R.P = [P[0] + V[0] * dt, clamp(P[1] + (V[1] + n(3.1, 1) * 2.6 * g_) * dt, -70, 60), clamp(P[2] + (V[2] + n(2.7, 2) * 3.0 * g_ - (R.lean && R.lean.t > 0 && R.lean.t < 7 ? -R.lean.s * 5.5 * Math.min(1, R.lean.t, 7 - R.lean.t) : 0)) * dt, -95, 95)]; const a0 = R.ang; R.ang = [n(9.1, .3) * 1.30 * g_, n(11.3, 2.1) * 1.05 * g_]; R.blur = Math.hypot(R.ang[0] - a0[0], R.ang[1] - a0[1]) / dt;
    o.pos = add(b.pos, add(mul(f, R.P[0]), add(mul(r, R.P[2]), [0, R.P[1], 0]))); const F = norm(add(mul(f, 205), add(mul(r, V[2] * .7), [0, V[1] * .8, 0]))); o.f = o.nose = F; R.roll = (R.roll || 0) + (clamp(V[2] * .034 + n(5, 4) * .10 * g_, -1, 1) - (R.roll || 0)) * Math.min(1, dt * 6); o.u = o.cu = flat(spin(UP, F, R.roll), F); o.V = 205; o.n = 1; o.w = 0; o.aoa = 0; o.stall = 0; o.thr = .72; o.shake = g_ * 3;
  },
  keys(w, R, k) { R.stick = k; const down_ = k.fire; if (down_ && !R.held && R.cool <= 0 && R.film > 0 && !R.shot) this.click(w, R); R.held = down_; return { ...k, x: 0, y: 0, fire: false }; },
  click(w, R) {
    const K = this.K, i = R.sub, S = this.SUB[i], p = this.at(R, this.spotOf(R, i)), e = add(vis(w.me).pos, [0, 1.6, 0]), d = len(sub(p, e)), half = Math.tan(K.lens * PI / 360), size = S.r / (d * half), off_ = Math.hypot(...R.ang) / (K.lens / 2), ok = S.ok(...R.P) && size > K.min && size < K.big && off_ < .62 && R.blur < K.blur && R.fog < .5;
    R.film--; R.cool = K.cool; R.shot = { t: 0, n: 0, ok, i, e, p, b0: vis(R.b).pos, ang: R.ang, fog: R.fog, blur: clamp((R.blur - K.blur * .7) / 14, 0, 1), size }; tone(2600, .018, .8); setTimeout(() => tone(1700, .03, .7), 60); buzz(12);
  },
  cam(w, R, dt) {
    const me = w.me, v = vis(me), b = vis(R.b), Q = R.shot; cam.pit = 0; view.look = 0; CX = W / 2; CY = H * .5; if (!v.pos || !b.pos) return false;
    if (Q && Q.t < .46) { const E_ = add(Q.e, sub(b.pos, Q.b0)), F = norm(sub(Q.p, Q.e)), r = cross(F, UP), D = norm(add(F, add(mul(norm(r), Math.tan(Q.ang[0] * PI / 180)), [0, Math.tan(Q.ang[1] * PI / 180), 0]))); view.f = D; view.u = UP; view.fov = this.K.lens; view.shake = 0; aimCamera(E_, D, UP, this.K.lens, true); if (craft.me) craft.me.root.visible = false; return true; }
    const f = horiz(R.b.f), r = cross(f, UP), z = R.P[2], s = R.side += (clamp(z / 9, -1, 1) - R.side) * Math.min(1, dt * 2.5), tail = R.sub === 3 ? 1 : 0; R.tl = (R.tl || 0) + (tail - (R.tl || 0)) * Math.min(1, dt * 2); const C = add(v.pos, add(mul(r, s * lerp(24, 7, R.tl)), add(mul(f, -lerp(24, 27, R.tl)), [0, lerp(R.P[1] < -3 ? 2.5 : 7, 7.5, R.tl), 0]))), T_ = this.at(R, this.spotOf(R, R.sub)), A = add(mul(v.pos, .46), mul(T_, .54)), D = norm(sub(A, C)); R.cf = R.cf ? swing(R.cf, D, 1 - Math.exp(-dt * 6)) : D; view.f = R.cf; view.u = UP; view.fov = wideFov(56); view.shake = Math.min(.8, R.gust * .42); aimCamera(C, R.cf, UP, view.fov, true); return true;
  },
  /* 描いた直後。写した絵を小さくして取っておく */
  after(w, R, dt) {
    const Q = R.shot; if (!Q) return; Q.t += dt; Q.n++; if (Q.n === 2) { const c = document.createElement('canvas'), a = renderer.domElement, k = Math.max(192 / a.width, 128 / a.height), x = c.getContext('2d'); c.width = 192; c.height = 128; if (Q.blur > .02) x.filter = `blur(${(Q.blur * 5).toFixed(1)}px)`; x.drawImage(a, (192 - a.width * k) / 2, (128 - a.height * k) / 2, a.width * k, a.height * k); x.filter = 'none'; if (Q.fog > .05) { x.fillStyle = `rgba(236,236,238,${Math.min(.93, Q.fog * 1.1)})`; x.fillRect(0, 0, 192, 128); } R.last = { c, t: 0, ok: Q.ok }; if (Q.ok) R.got[Q.i] = c; }
    if (Q.t > .62) { R.shot = null; post.cut(); if (Q.ok) { tone(1200, .06, .5); const n = [0, 1, 2, 3].map(i => (Q.i + 1 + i) % 4).find(i => !R.got[i]); if (n !== undefined) R.sub = n; } else tone(300, .12, .5); }
  },
  tap(w, R, x, y) { for (let i = 0; i < 4; i++) if (x < 122 && Math.abs(y - (H * .5 + (i - 1.5) * 70)) < 34) { R.sub = i; tone(1500, .03, .3); return true; } },
  mood: () => 'calm', busy: () => true,
  /* 尾の窓の人。手だけが見える */
  paint() { const w = fight, R = w.raw, v = vis(R.b); if (!v.pos || !(R.wave > 0 || R.both > 0)) return; for (const s of R.both > 0 ? [-1, 1] : [1]) { const a = Math.sin(w.t * 8 + s) * .55, p = local(v, [-19.7, 1.0, s * .22]), q = local(v, [-19.8, 1.0 + .62 * Math.cos(a), s * .22 + .62 * Math.sin(a)]); fx.streak(p, q, .13, 0, [.30, .32, .28], 1); fx.puff(q, .13, 0, 0, [.92, .74, .60], 1, 1, 0); } },
  hud(w, R) {
    const K = this.K, Q = R.shot; SCENE.white.style.opacity = R.over ? 0 : Q && Q.t < .46 ? Q.fog * .9 : R.fog * .82; if (Q && Q.t < .46) { const k = Math.max(0, 1 - Q.t / .10); if (k > 0) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H * .5 * k); g.fillRect(0, H - H * .5 * k, W, H * .5 * k); } corners(W / 2, H / 2, H * .34, H * .08, 2, Q.ok ? GOLD_ : '#fff'); return; }
    const T_ = this.at(R, this.spotOf(R, R.sub)), p = spot(T_), S = this.SUB[R.sub], e = vis(w.me).pos, d = len(sub(T_, e)), size = S.r / (d * Math.tan(K.lens * PI / 360)), ok = S.ok(...R.P), r = clamp(S.r * 1.5 * focal() / p.z, 12, 90), full = ok && size > K.min, calm_ = R.still = (R.still || 0) + ((R.blur < K.blur * .8 ? 1 : 0) - (R.still || 0)) * .3; if (inPage(p)) { corners(p.x + R.ang[0] * 9, p.y - R.ang[1] * 9, r, r * .32, 4.4, SHADE_); corners(p.x + R.ang[0] * 9, p.y - R.ang[1] * 9, r, r * .32, full ? 1.6 + 2 * calm_ : 1.6, full && calm_ > .5 ? GOLD_ : ok ? '#fff' : DIM); fill_(p, r * 1.5 + 6, size / K.min, 2.2, full ? GOLD_ : '#fff'); } else point_(T_, '#fff');
    for (let i = 0; i < 4; i++) { const y = H * .5 + (i - 1.5) * 70 - 29, on = i === R.sub; g.fillStyle = 'rgba(10,20,38,.42)'; g.fillRect(22, y, 87, 58); if (R.got[i]) g.drawImage(R.got[i], 22, y, 87, 58); else this.plan(22, y, i); g.strokeStyle = on ? GOLD_ : 'rgba(255,255,255,.55)'; g.lineWidth = on ? 2.4 : 1.2; g.strokeRect(22, y, 87, 58); }
    for (let i = 0; i < K.film; i++) dot_(W / 2 + (i - (K.film - 1) / 2) * 15, 24, 4, i < R.film ? '#fff' : 'rgba(255,255,255,.25)'); fill_({ x: W / 2 + 84, y: 24 }, 9, 1 - R.t / K.T, 2.6, '#fff'); if (R.last && (R.last.t += 1 / 60) < 1.6 && !R.last.ok) { const a = R.last.t < 1.2 ? 1 : (1.6 - R.last.t) / .4; g.globalAlpha = a; g.drawImage(R.last.c, W / 2 - 66, 42, 132, 88); g.strokeStyle = RED_; g.lineWidth = 2; g.strokeRect(W / 2 - 66, 42, 132, 88); g.globalAlpha = 1; }
  },
  /* まだ撮っていない所。横から見た形の線と、場所の点 */
  plan(x, y, i) { const X = v => x + 43 + v * 2.05, Y = v => y + 32 - v * 2.6, P = [[-19, 0], [-19, 7], [-14.500, 7], [-11, 1.6], [12, 1.7], [15, 0], [12, -1.5], [-14, -1.2]]; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.3; g.beginPath(); P.forEach(([a, b], j) => j ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))); g.closePath(); g.moveTo(X(5), Y(-.6)); g.lineTo(X(-4), Y(-2.6)); g.lineTo(X(-7), Y(-2.4)); g.stroke(); const q = [[-16, 4.4], [-4.4, -2.6], [10.2, -2.6], [-20.5, .4]][i]; dot_(X(q[0]), Y(q[1]), 4, GOLD_); }
};

/* ==================================================================
   12  조명탄。달 없는 바다. 逃げる船は、明かりの中でだけ見える。行く先を指せば、半拍遅れて灯がともる。8秒照らせば함정 が撃つ
   ================================================================== */
const LAMP = {
  me: 'f5e', foe: 'mig21', hour: 'night', sky: 'moonless', fire: false, chase: false, free: true,
  K: { n: 9, R: 82, life: 4.8, delay: .5, need: 9, v: 24, dash: 46, turn: 1.25, think: [1.3, 2.7], wake: 2.0, area: 540, eye: [830, 540] },
  make() {
    const w = fightOf(this, 1, [-9819, 4816], 640), me = w.me; put(me, [-9819, 540, 4816 + 830], [1, 0, 0], 150); me.nolamp = true; park(w.foe); me.guard = () => 0; me.rail = { k: 'orbit', t: 0 }; w.hot = true; w.foe = w.them[0]; const a = rnd(0, TAU), s = this.K.area * .80;
    w.raw = { C: [-9819, 0, 4816], a: rnd(0, TAU), boat: { x: Math.cos(a) * -s, z: Math.sin(a) * -s, h: a + rnd(-.35, .35), next: 2.5, turn: 0, V: 27, lit: 0 }, n: this.K.n, fl: [], lit: 0, wake: [], shots: [], end_: null, far: [0, 1, 2, 3].map(i => { const q = rnd(0, TAU), d = rnd(120, 460); return { x: Math.cos(q) * d, z: Math.sin(q) * d, h: rnd(0, TAU) }; }), cur: [0, 0], gun: 2 }; w.raw.fl.push({ x: w.raw.boat.x + Math.cos(a) * 60, z: w.raw.boat.z + Math.sin(a) * 60, t: -.2, first: 1 }); return w;
  },
  light: (R, x, z, K) => R.fl.reduce((s, q) => q.t > 0 ? Math.max(s, clamp((1.12 - Math.hypot(q.x - x, q.z - z) / K.R) * 3.2, 0, 1) * Math.min(1, q.t * 6) * clamp((K.life - q.t) / .9, 0, 1)) : s, 0),
  step(w, R, dt) {
    const K = this.K, b = R.boat; for (const q of R.fl) q.t += dt; R.fl = R.fl.filter(q => q.t < K.life); const L = b.lit = this.light(R, b.x, b.z, K);
    if (R.end_) { const E = R.end_; E.t += dt; while (E.i < 3 && E.t > .5 + E.i * .75) { const o = [[70, -40], [-34, 26], [0, 0]][E.i++], P = add(R.C, [b.x + o[0], 0, b.z + o[1]]); splash_(P, E.i === 3); if (E.i === 3) { w.fx.push({ k: 'boom', pos: add(P, [0, 3, 0]) }); b.sunk = 1; } } if (E.t > 3.6) end(w, true); return; }
    if ((b.next -= dt) <= 0) { b.next = rnd(...K.think); b.turn = rnd(-1, 1) * K.turn; if (L > .2) b.turn = Math.sign(b.turn || 1) * K.turn; } const out = Math.hypot(b.x, b.z) > K.area * .8, home = Math.atan2(b.z, b.x); b.turn *= Math.exp(-dt * .7); b.h += b.turn * dt; b.V += ((L > .25 ? K.dash : K.v) - b.V) * Math.min(1, dt * 1.6); b.x += Math.cos(b.h) * b.V * dt; b.z += Math.sin(b.h) * b.V * dt; if (L > .25) R.lit += dt; void out; void home;
    if (!R.wake.length || Math.hypot(R.wake[0].x - b.x, R.wake[0].z - b.z) > 6) R.wake.unshift({ x: b.x, z: b.z, t: 0 }); for (const q of R.wake) q.t += dt; while (R.wake.length && R.wake[R.wake.length - 1].t > 6) R.wake.pop();
    if ((R.gun -= dt) <= 0) { R.gun = rnd(2.2, 3.6); R.flash = .35; } R.flash = Math.max(0, (R.flash || 0) - dt); for (const q of R.far) { q.x += Math.cos(q.h) * 2.2 * dt; q.z += Math.sin(q.h) * 2.2 * dt; }
    if (R.lit >= K.need) { R.end_ = { t: 0, i: 0 }; tone(900, .08, .5); R.fl.push({ x: b.x, z: b.z, t: 0, first: 1 }); R.fl.splice(0, Math.max(0, R.fl.length - 2)); } if (Math.hypot(b.x, b.z) > K.area) return end(w, false); if (!R.n && !R.fl.length) end(w, false);
  },
  drop(R, x, z) { const K = this.K; if (R.end_ || R.over || R.n <= 0 || Math.hypot(x, z) > K.area * 1.15) return; R.n--; while (R.fl.length > 1) { const q = R.fl.reduce((a, b) => a.t > b.t ? a : b); R.fl.splice(R.fl.indexOf(q), 1); } R.fl.push({ x, z, t: -K.delay }); tone(480, .05, .5); setTimeout(() => tone(1500, .22, .35), K.delay * 1000); },
  mind: () => ({ L: UP, thr: .6, fire: false }),
  ride(o, w, dt) { const R = w.raw; R.a += dt * .085; const r = [Math.cos(R.a), 0, Math.sin(R.a)], f = [-r[2], 0, r[0]]; o.pos = add(R.C, add(mul(r, this.K.eye[0]), [0, this.K.eye[1], 0])); o.f = o.nose = f; o.u = o.cu = flat(spin(UP, f, -.4), f); o.V = 150; o.n = 1.1; o.w = 0; o.thr = .5; o.aoa = 0; o.stall = 0; },
  keys(w, R, k) { const s = 420 * STEP * 2; if (Math.hypot(k.x, k.y) > .1) { const f = horiz(view.fwd), r = cross(f, UP); R.cur = [clamp(R.cur[0] + (r[0] * k.x + f[0] * k.y) * s, -this.K.area, this.K.area), clamp(R.cur[1] + (r[2] * k.x + f[2] * k.y) * s, -this.K.area, this.K.area)]; R.keyed = 1; } if (k.fire && !R.held && R.keyed) this.drop(R, ...R.cur); R.held = k.fire; return { ...k, x: 0, y: 0, fire: false }; },
  cam(w, R) {
    const p = vis(w.me).pos; if (!p) return false; cam.pit = 0; view.look = 0; CX = W / 2; CY = H * .5; const C = add(p, [0, 6, 0]), A = add(R.C, [0, 0, 0]), F = norm(sub(A, C)); view.f = F; view.u = UP; view.fov = wideFov(42); view.shake = R.end_ && R.end_.i === 3 && R.end_.t < 2.6 ? .7 : 0; aimCamera(C, F, flat(UP, F), view.fov, true); if (craft.me) craft.me.root.visible = false;
    GLIM.sky.length = 0; for (const q of R.fl) if (q.t > 0) { const k = Math.min(1, q.t * 6) * clamp((this.K.life - q.t) / .9, 0, 1) * (.9 + .1 * Math.sin(q.t * 31)); GLIM.sky.push({ p: add(R.C, [q.x, 95 - q.t * 4, q.z]), s: 6.5e4 * k, c: [1, .86, .66], w: 2600 }); } hull_(R, this.K); return true;
  },
  paint() {
    const w = fight, R = w.raw, K = this.K, b = R.boat, y = .5; for (const q of R.fl) { const P = add(R.C, [q.x, 95 - Math.max(0, q.t) * 4, q.z]); if (q.t <= 0) continue; const k = Math.min(1, q.t * 6) * clamp((K.life - q.t) / .9, 0, 1); fx.puff(P, 3.4, 0, 0, [1, .95, .8], k, 1, 1); fx.puff(P, 13, 0, 0, [1, .82, .5], .30 * k, 1, 1); fx.puff(P, 46, 0, 0, [1, .78, .46], .06 * k, 1, 1); if (Math.random() < .3) bit({ p: P, v: [1, 3, 0], r: 2, grow: 12, life: 2.2, col: [.5, .45, .4], a: .16 * k }); }
    for (let i = 0; i + 1 < R.wake.length; i++) { const p = R.wake[i], q = R.wake[i + 1], L = this.light(R, p.x, p.z, K), a = Math.max(L * .8 * clamp(1 - p.t / 6, 0, 1), .30 * clamp(1 - p.t / K.wake, 0, 1) * (L > .1 ? 1 : .55)); if (a > .02) fx.streak(add(R.C, [p.x, y, p.z]), add(R.C, [q.x, y, q.z]), 2.2 + p.t * 1.6, 0, [.8, .86, .9], a * .7); }
    if (R.flash > 0 && !b.sunk) { const P = add(R.C, [b.x + rnd(-2, 2), 3, b.z]); fx.puff(P, 3, 0, 0, [1, .6, .25], R.flash > .2 ? .9 : .3, 1, 1); fx.puff(P, 14, 0, 0, [1, .5, .2], .22, 1, 1); }
    for (const q of R.far) { const P = add(R.C, [q.x, 6, q.z]); fx.puff(P, 2.2, 0, 0, [1, .93, .78], .95, 1, 1); fx.puff(P, 13, 0, 0, [1, .9, .7], .13, 1, 1); }
  },
  busy: () => true, mood: (w) => w.raw.lit > 5 ? 'danger' : 'calm',
  touch(w, R, x, y) { const P = seaAt(x, y); if (!P) return; const q = sub(P, R.C); R.mark = { x: q[0], z: q[2], t: 0 }; this.drop(R, q[0], q[2]); },
  hud(w, R) {
    const K = this.K, at_ = (x, z) => spot(add(R.C, [x, 0, z])), rad = (x, z, r) => { const a = at_(x, z); return a.on ? [a, r * focal() / a.z] : null; }; for (const q of R.fl) if (q.t < 0 && !q.first) { const e = rad(q.x, q.z, 24); if (e) { ring_(e[0], e[1] + 40 * -q.t, 0, TAU, 1.6, '#fff'); } }
    if (R.keyed) { const e = rad(R.cur[0], R.cur[1], 30); if (e) corners(e[0].x, e[0].y, e[1], e[1] * .35, 2, '#fff'); } for (let i = 0; i < K.n; i++) dot_(W / 2 + (i - (K.n - 1) / 2) * 16, 24, 4.4, i < R.n ? GOLD_ : 'rgba(255,255,255,.22)'); const b = at_(R.boat.x, R.boat.z), L = Math.min(300, W * .36); bar_(W / 2 - L / 2, H - 24, L, 4, 'rgba(255,255,255,.3)'); bar_(W / 2 - L / 2, H - 24, L * clamp(R.lit / K.need, 0, 1), 4, GOLD_); if (R.boat.lit > .25 && b.on && !R.boat.sunk) ring_(b, 16, 0, TAU, 1.6, GOLD_);
  }
};
/* 画面の点が指す海面 */
function seaAt(x, y) { const F = focal(), d = norm(add(view.fwd, add(mul(view.r, (x - CX) / F), mul(view.up, (CY - y) / F)))); return d[1] > -.03 ? null : mad(view.pos, d, -view.pos[1] / d[1]); }
/* 船。明かりの中でだけ見える、ただの箱 */
let boat = null; function hull_(R, K) { if (!boat) { boat = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0 }), a = new THREE.Mesh(new THREE.BoxGeometry(17, 1.7, 3.6), m), b = new THREE.Mesh(new THREE.BoxGeometry(5, 1.8, 2.4), m); b.position.set(-2, 1.5, 0); boat.add(a, b); boat.m = m; scene.add(boat); } const b = R.boat, l = b.lit; boat.visible = !b.sunk; boat.position.set(R.C[0] + b.x, .6, R.C[2] + b.z); boat.rotation.y = -b.h; boat.m.color.setRGB(.004 + .95 * l, .005 + .88 * l, .007 + .74 * l); }
/* 水柱 */
function splash_(P, big) { for (let i = 0; i < 26; i++) bit({ p: add(P, [rnd(-4, 4), 0, rnd(-4, 4)]), v: [rnd(-7, 7), rnd(24, 52) * (big ? 1.2 : 1), rnd(-7, 7)], r: 2, grow: 14, life: rnd(1, 1.9), col: [.55, .55, .52], a: .55 }); GLIM.flash(add(P, [0, 5, 0]), [0, 0, 0], big ? 1.4 : .5); if (typeof snd === 'function') snd(big ? 'boom1' : 'boom3', { at: P, v: big ? 1.3 : .8 }); }

/* ---------- 始める、終わる ---------- */
const GAMES = { 7: TAG, 9: HUSH, 10: PHOTO, 12: LAMP, 14: CHICK }, S = { no: 0, run: 0, wins: 0, tries: 0 };
const STILL_ = () => ({ x: 0, y: 0, quick: 10, help: 0, fire: false, brake: false, look: false, easy: false, msl: false, flare: false });
function api(D, no) {
  const busy = w => { const me = w.me, R = w.raw; return !!R.over || !!D.busy?.(w, R) || me.firing || w.them.some(o => o.alive && !off(o) && (far(o, me) < 1200 || far(o, me) < 1800 && aimAt(me, o, 0).off < .9)) || w.wards.some(o => far(o, me) < 1200 && aimAt(me, o, 0).off < .9); };
  return {
    no, off, live: o => o.alive && !off(o), rel, busy, step(w, dt) { const R = w.raw; if (R.over) return; R.t += dt; D.step(w, R, dt); }, mind: (w, o, dt) => D.mind(w, o, dt), ride(o, w, dt) { const R = o.rail; if (R.k === 'park') return; if (R.k === 'six' || R.k === 'by') return CHAP.ride(o, w, dt); R.t = (R.t || 0) + dt; D.ride?.(o, w, dt); o.ground = groundAt(o.pos[0], o.pos[2]); o.M = o.V / soundV(o.pos[1]); },
    count(w) { const me = w.me; if (!me.alive && !w.raw.over) end(w, false); },
    view: {
      chase: !!D.chase, keys(k) { const w = fight, R = w.raw; k.thr = undefined; k.msl = k.flare = false; if (!D.fire && !D.free) k.fire = false; if (!D.brake) k.brake = false; if (R.over || !w.me.alive) return STILL_(); return D.keys ? D.keys(w, R, k) : k; },
      pace(dt) { const R = fight.raw; return R.over ? R.over.win ? .7 : .35 : D.pace ? D.pace(fight, R, dt) : 1; }, event(e) { if (e.k === 'mark' || e.k === 'call' || e.k === 'down' || e.k === 'ammo') return true; if (e.k !== 'leaf') return false; D.event?.(fight, fight.raw, e); return true; },
      cam: (dt, snap) => D.cam ? D.cam(fight, fight.raw, dt, snap) : false, paint: () => D.paint?.(), tap: (x, y) => D.tap?.(fight, fight.raw, x, y), mood: () => D.mood?.(fight),
      hud() { const w = fight, R = w.raw; D.hud(w, R); if (R.over?.win) { const k = smooth(R.over.t / .3); fill_({ x: W / 2, y: H * .42 }, 30, k, 5, GOLD_); } },
      after(dt) { const w = fight, R = w.raw; D.after?.(w, R, dt); if (!R.over) return; const O = R.over; O.t += dt; if (O.red && !O.said) { O.said = 1; red.textContent = ''; red.className = 'pen on'; LEAF.write(red, $t(O.red), { ms: 130, wait: 260, keep: true }); } if (!O.win && !O.red) SCENE.white.style.opacity = 0; if (O.t > (O.red ? 2.4 : O.win ? 2.0 : .85)) { S.tries++; if (O.win) S.wins++; start(S.no); } }
    }
  };
}
const red = LEAF.el('p', 'pen'); red.id = 'red_'; document.body.append(red); { const s = LEAF.el('style'); s.textContent = '#red_{position:fixed;left:0;right:0;top:38%;z-index:8;margin:0;text-align:center;font-size:calc(var(--u)*17);line-height:1.2;color:#d8202c;text-shadow:0 1px 14px #0006;-webkit-mask-image:none;mask-image:none;display:none;pointer-events:none}#red_.on{display:block}.tale.brk #pad>#brake:not(#stick){display:grid!important;--x:180;--y:60;--d:74;background:rgba(10,22,44,.26);box-shadow:inset 0 0 0 2px rgba(255,255,255,.78);color:transparent;font-size:0}.tale.brk #pad>#brake.hit{background:rgba(255,255,255,.34)}.tale.brk #pad>#brake::before{content:"";width:30px;height:24px;background:linear-gradient(#fff,#fff) 50% 0/100% 4px,linear-gradient(#fff,#fff) 50% 50%/66% 4px,linear-gradient(#fff,#fff) 50% 100%/32% 4px;background-repeat:no-repeat;opacity:.95}.tale.brk #pad>#brake::after{content:none}'; document.head.append(s); }
function start(no) {
  const D = GAMES[no]; if (!D) return; const my = ++S.run; S.no = no; red.className = 'pen'; if (boat) boat.visible = false; GLIM.sky.length = 0; SCENE.clearAll(); SCENE.white.style.opacity = 0; const h = prefs.hour; SCENE.dress(D.me, D.foe, D.hour); prefs.view = 'out'; if (h !== D.hour) setHour(D.hour);
  const go = () => {
    if (my !== S.run) return; hideTitle(); mode = 'menu'; fight = null; if (WX.S.name !== (D.sky || 'clear')) WX.set(D.sky || 'clear'); const w = D.make(); D.no = no; w.play = api(D, no); w.limit = 9e9; Object.assign(w.raw, { no, t: 0, over: null }); begin(w); airU.uOld.value = 0; const E = SCENE.S; E.on = true; E.no = no; E.film = E.cut = E.hold = E.ring = E.tag = null; E.dead = E.slow = E.ease = E.quiet = 0; E.fire = !!D.fire;
    const c = document.body.classList, q = document.documentElement.classList; c.add('inair'); c.toggle('fing', touch); q.toggle('armed', !!D.fire); q.toggle('brk', !!D.brake); GRIP.drop(); paused = false; overT = 0;
  }; if (craft.me?.id === D.me && craft.foe?.id === D.foe) go(); else SCENE.ready(D.me, D.foe).then(go);
}
function stop() { S.run++; red.className = 'pen'; if (boat) boat.visible = false; GLIM.sky.length = 0; SCENE.white.style.opacity = 0; document.documentElement.classList.remove('brk'); SCENE.clearAll(); mode = 'menu'; fight = null; LOGBOOK.back(); }
addEventListener('pointerdown', e => { const R = fight?.raw, D = R && GAMES[R.no]; if (!D?.touch || mode !== 'fight' || paused || R.over || e.target.closest?.('button')) return; e.preventDefault(); D.touch(fight, R, PAGE.x(e), PAGE.y(e)); }, true);
return { start, stop, GAMES, S, end };
})();
