'use strict';
/* ==================================================================
   1권 의 3장과 6장。선생님 の야크。枠は tale.js
   ================================================================== */
{
const L_ = LEAVES, { live, off, far, axes, set, once, go, tell, rel, park } = L_, rnd = (a, b) => a + (b - a) * Math.random(), later = (t, f) => LEAF.later(t, () => { if (SCENE.S.on) f(); }, true), jot = (k, wait = 0, ...v) => later(wait, () => SCENE.jot(k, ...v));

/* ==================================================================
   3장  1950年8月28日。雲の中で편대とはぐれた。勝てない相手から1分50초
     後ろの야크が、連射を2度わざと外してから、3度目で当ててくる。3つの間は同じ長さ。その3つ目に「지금」と声がする。左へ切れば外れ、야크は右を前へ抜けていく。抜けた後の数秒だけ、こちらが撃てる
     声が呼ぶのは、いつも左。早く切れば付いてくる。右へ切れば、そこに弾がある
     最後の30초は声が無い。同じ間を、自分で数える
   C.beat: cloud(雲の中) → bait(前に1機) → chase(追う) → gap → six(後ろ) → chase … → side(隣に来て、撃たずに行く)
   C.R いまの1回 { q 連射の間  v 声があるか  help 案内を出すか  look 始めに振り返って見せるか  twice 2度続けて切らせるか }
   ================================================================== */
const BASE = 1150, TOP = 1720, STRATA = { cover: .90, base: BASE, top: TOP, haze: 26000, lift: 1500, thin: 8, wind: [5, 2] };
/* 声のある5回。2回目から後の順は、飛ぶたびに替わる */
const plan = () => { const a = [{ q: 1.28 }, { q: .74 }, { q: 1.02 }], i = Math.random() * 3 | 0, L = [a[i], a[(i + 1) % 3], a[(i + 2) % 3]]; L.splice(1 + (Math.random() * 2 | 0), 0, { q: 1, twice: 1 }); return [{ q: .95, help: 1, look: 1 }, ...L]; };
const SILENT = 74, LAST = 101;
/* 雲の面は、戦いが下がるのに合わせてゆっくり沈む。いつも面のすぐ上で戦わせるため。C.top に置いて、12초 전へ戻った時も合うようにする */
const THICK = TOP - BASE, level = (me, C) => me.pos[1] > C.top - 200 ? Math.max(C.top - 30, me.pos[1] - 60) : me.pos[1] + 20;
const sink = (C, me, dt) => { if (C.beat && C.beat !== 'cloud') C.top += clamp(clamp(me.pos[1] - 330, 820, 1900) - C.top, -19 * dt, 9 * dt); };

const BEAT = {
  cloud(w, C, me) {
    if (C.t > .8 && once(w, 'lost')) tell(w, 'radio', { id: 'lost' }); if (C.t > 3.3 && once(w, 'alone')) tell(w, 'jot', { id: 'pen_3a' }); if (C.t > 4.6 && me.pos[1] > C.top + 60 || C.t > 8) { C.T0 = C.T; go(w, 'bait'); }
  },
  /* 雲から前へ出てくる1機。気付いていないように見える。近づくか撃つかすると、左へ切って雲へ入る */
  bait(w, C, me, o) {
    if (!C.k) { C.k = 1; const [f, r] = axes(me), s = C.way, p = add(me.pos, add(mul(f, 760), mul(r, 170 * s))); p[1] = level(me, C); set(o, p, norm(add(spin(horiz(f), UP, s * .20), [0, .12, 0])), me.V); o.job = 'lure'; o.ft = 0; w.foe = o; tell(w, 'bring', { o }); }
    if (C.t > 1.5 && once(w, 'see')) tell(w, 'jot', { id: 'pen_3b' }); const d = far(o, me); if (C.t > 2.4 && (d < 400 || me.firing && d < 950) || C.t > 8) { o.job = 'fox'; o.ft = .32; go(w, 'chase'); }
  },
  chase(w, C, me, o, dt) {
    const d = far(o, me), hid = w.mist ? w.mist(o.pos) : 0; C.fog = hid > .4 ? (C.fog || 0) + dt : 0; if (C.fog > .5 || C.t > 8.5 || d > 1100 || C.t > (me.ammo > 0 ? 5.6 : 3.2) && (L_.unseen(w, o.pos) || rel(me, o)[0] < 0)) { park(o); o.trigger = false; C.fog = 0; go(w, 'gap'); }
  },
  gap(w, C, me) {
    if (!C.k) { C.k = 1; C.wait = rnd(.6, 1.3) + (C.scared ? 2.4 : 0); C.scared = 0; } if (C.t < C.wait) return; const t = C.T - C.T0; if (t > LAST) return go(w, 'side'); const n = ++C.n, quiet = t > SILENT || !!C.mum; C.R = quiet ? { q: rnd(.78, 1.22), v: 0 } : { ...C.plan[Math.min(n, C.plan.length) - 1], v: 1 }; if (!quiet && n > C.plan.length) C.R.q = rnd(.72, 1.3); go(w, 'six');
  },
  six(w, C, me, o, dt) {
    const R = C.R; if (!C.k) {
      C.k = 1; const d = R.look ? 260 : 430; set(o, add(me.pos, add(mul(me.f, -d), [0, 46, 0])), me.f, me.V); o.job = 'fox'; o.rail = { k: 'trail', t: 0, b: norm([-me.f[0], .14, -me.f[2]]), d0: d, d1: 150, T: 1.1, side: .10 }; w.foe = o; if (me.move) endMove(w, me, o, 'next');
      C.look = R.look ? 1.4 : 0; beatFrom(C, C.look + (R.v ? 1.0 : .8), R.q); C.miss = [11, 3]; tell(w, 'bring', { o }); tell(w, 'six', { look: R.look });
    }
    if (C.look > 0 && (C.look -= dt) <= 0) tell(w, 'seat');
    if (C.k === 1) {
      if (R.v && !R.again && C.t > C.t0 - .66 && once(w, 'L' + C.n)) tell(w, 'say', { id: 'left' });
      if (C.shot < 2 && C.t >= C.t0 + C.shot * C.q) { C.miss = C.shot ? [5.2, 1.4] : [11, 3]; C.shot++; o.trigger = true; o.offT = .26; tell(w, 'burst', { n: C.shot }); }
      if (C.t >= C.now && once(w, 'N' + C.n + (R.again ? 'b' : ''))) { if (R.v) tell(w, 'say', { id: 'now' }); if (R.help) tell(w, 'left'); }
      if (C.free > w.t) { C.free = 0; return good(w, C, me, o); } const A = C.turn, soon = L_.ease(.36, .27, .21), lag = L_.ease(.82, .64, .52) * (R.help || C.aided ? 1.6 : 1) * (w.slip === 'light' ? 1.3 : 1); if (A && A.t < C.now - soon) return hit(w, C, me, o, 'early'); if (A) return A.side < 0 ? good(w, C, me, o) : hit(w, C, me, o, 'wrong'); if (C.t > C.now + lag) return hit(w, C, me, o, C.held ? 'early' : 'late'); return;
    }
    const t = C.t - C.at;
    if (C.k === 2) {
      if (R.twice && !R.again) { if (t > 1.05) { R.again = 1; if (me.move) endMove(w, me, o, 'done'); C.k = 1; C.turn = null; C.mid = 0; beatFrom(C, C.t + .22, .62); } return; }
      if (t > .85 && once(w, 'by' + C.n)) { o.rail = { k: 'by', t: 0, K: s => [[0, [-140, 14, 4 * s]], [.42, [-40, 9, 30 * s]], [.80, [40, 11, 36 * s]], [1.25, [185, 14, 22 * s]]], side: 1 }; o.ft = 0; tell(w, 'by', { o }); }
      if (t > 1.45 && me.move) endMove(w, me, o, 'done'); if (t > 2.1) go(w, 'chase');
    }
    if (C.k === 3) {
      if (C.left > 0 && (C.gun -= dt) <= 0) { C.gun = .15; C.left--; CHAP.kit.pierce(w, o, L_.ease(18, 25, 33) * (C.aided ? .6 : 1) / C.hurt); if (!C.left) tell(w, 'jot', { id: 'pen_d2', v: [C.S.holes], wait: 900 }); }
      if (t > 1.0 && once(w, 'by' + C.n)) { const a = rel(me, o); o.trigger = false; o.rail = { k: 'by', t: 0, K: s => [[0, a], [.45, [-60, 14, 16 * s]], [.85, [30, 16, 22 * s]], [1.3, [180, 18, 14 * s]]], side: 1 }; o.ft = .3; tell(w, 'by', { o }); }
      if (t > 2.3) go(w, 'chase');
    }
  },
  /* 弾はもう無い。隣へ来て、こちらを見て、雲へ降りていく */
  side(w, C, me, o) {
    if (!C.k) { C.k = 1; C.hush = 1; C.go = 0; o.trigger = false; tell(w, 'side', { o }); } if (C.pass && C.t > 3.4 && once(w, 'snap')) tell(w, 'snap'); if (C.pass && C.t > 6.1) C.go = 1; if (C.go && !C.gone) { C.gone = C.t; C.hush = 0; if (!off(o)) park(o); } if (C.gone && C.t - C.gone > 1.3) { C.over = true; C.t = 0; tell(w, 'home'); }
  }
};
/* 連射2つと、当てにくる3つ目。t0 から q ごと */
function beatFrom(C, t0, q) { C.t0 = t0; C.q = q; C.now = t0 + 2 * q; C.shot = 0; C.turn = null; C.mid = 0; C.held = 0; }
/* 「그렇지」は、初めてうまくいった時と、声が消える前の最後にだけ言う(mum: そこから先は、もう呼ばない) */
function good(w, C, me, o) { const two = C.R.twice && !C.R.again; C.k = 2; C.at = C.t; if (C.R.v) C.S.trust++; else C.S.alone_++; if (!two) { o.trigger = true; o.offT = .5; o.rail.free = 1; } startMove(w, me, o, 'break', { x: -1, y: 0 }); const end = C.T - C.T0 > SILENT - 11, said = C.R.v && !two && (!C.praise || end); if (said) { C.praise = 1; if (end) C.mum = 1; } tell(w, 'good', { v: C.R.v && !two, said }); }
function hit(w, C, me, o, how) { C.k = 3; C.at = C.t; C.left = C.hurt = how === 'early' ? 2 : 3; C.gun = .06; C.miss = [0, 0]; o.trigger = true; o.offT = .6; C.S.doubt += C.R.v ? 1 : 0; tell(w, 'miss', { how, v: C.R.v }); }

/* 始めの少しの間だけ、振り返って見せる。T はその長さ */
function glimpse(w, C, dt, T) {
  if (!(C.look > 0)) return false; const me = w.me, v = vis(me), o = w.foe, q = vis(o).pos || o.pos, f = horiz(v.n), r = cross(f, UP), t = T - C.look, pos = add(v.pos, add(mul(v.n, 17 - t * 1.2), add(mul(r, -5.2), [0, 2.5, 0]))), a = norm(sub(add(v.pos, [0, .9, 0]), pos)), b = norm(sub(q, pos)), F = norm(add(mul(a, .62), mul(b, .38))); CX = W / 2; CY = H / 2; cam.pit = 0; view.f = F; view.u = UP; view.fov = wideFov(46); view.shake = Math.max(0, view.shake - dt * 2.2); aimCamera(pos, F, UP, view.fov, true); return true;
}
/* ---------- 飛ばし方。3장と6장で同じ ---------- */
const FLY = {
  /* まっすぐ、ゆるく上がっていく */
  lure(w, o, me) { const [f, r] = axes(me), [d, , z] = rel(me, o); return { L: toward(o, norm(add(f, add(mul(r, clamp((30 * w.chap.way - z) / 700, -.2, .2)), [0, clamp((level(me, w.chap) + 90 - o.pos[1]) / 900, -.05, .14), 0]))), 2.4), thr: clamp(.6 + (me.V + clamp((520 - d) * .10, -40, 20) - o.V) / 16, .05, 1), brake: 0, fire: false }; },
  /* 前にいる間の逃げ方。必ず左から切り、右へ返し、雲へ降りる。狙いが合うと、すぐに切り返す */
  fox(w, o, me, dt) {
    if (o.rail) return { L: UP, fire: !!o.trigger, thr: 1 };
    o.ft = (o.ft || 0) + dt; const t = o.ft, s = aimAt(me, o, 0), [d, y, z] = rel(me, o), [f, r] = axes(me), fo = horiz(o.f), ro = cross(fo, UP); o.hot = s.r < 700 && s.err < 9 / s.r + .008 ? (o.hot || 0) + dt : 0;
    let side = t < .32 ? 0 : t < 1.8 ? -1 : t < 3.1 ? 1 : t < 4.2 ? -1 : 0, g = 4.9; if (o.hot > .20 && t > .3 && t > (o.snapT || 0)) { o.snapT = t + 1.1; o.snap = t < 1.8 ? -1 : -(o.snap || 1); } if (o.snapT && t < o.snapT - .35) { side = o.snap; g = 6.9; } if (t < (o.lastT || 0)) o.snapT = 0; o.lastT = t;
    const low = o.pos[1] < (w.chap.floor || 0), down = !low && (t > 4.2 || !(me.ammo > 0) && t > 2.0), D = low ? norm(add(fo, add(mul(ro, side * .8), [0, .16, 0]))) : side ? norm(add(fo, add(mul(ro, side * .85), [0, down ? -.34 : (o.pos[1] < w.chap.top + 90 ? .10 : -.02), 0]))) : t < .32 ? norm(add(f, add(mul(r, clamp((8 - z) / 280, -.3, .3)), [0, clamp((5 - y) / 320, -.14, .14), 0]))) : norm(add(fo, add(mul(ro, Math.sin(t * 3.1 + 1) * .62), [0, o.pos[1] > w.chap.top - THICK ? -.44 : -.06, 0])));
    const V = me.V + clamp((250 - d) * .13, -24, 30); return { L: toward(o, D, g), thr: clamp(.6 + (V - o.V) / 14, .05, 1), brake: o.V > V + 14 ? 1 : 0, fire: false };
  }
}, TRACK = {
  /* 自分の後ろに付く。C.miss は、わざと外す分(右と上へ m) */
  trail(o, w, dt, R) {
    const me = w.me, f = me.f, u = JUKE.roof(me, f), r = cross(f, u), m = w.chap.miss || [0, 0]; if (R.free) { JUKE.place(o, mad(o.pos, o.f, o.V * dt), dt); o.nose = o.f; o.u = flat(norm(add(o.u, mul(UP, dt * 2))), o.f); return; }
    const back = norm(add(mul(f, -1), add(mul(u, .085), mul(r, R.side)))); R.d = lerp(R.d0, R.d1, smooth(R.t / R.T)); R.b = JUKE.turnTo(R.b, back, 1.9 * dt); JUKE.place(o, add(me.pos, mul(R.b, R.d)), dt, me.V * 1.4 + 60); const a = aimAt(o, me, 0), q = cross(a.a, UP); o.nose = norm(add(a.a, add(mul(q, m[0] / R.d), [0, m[1] / R.d + Math.sin(w.t * 2.3) * .002, 0]))); o.u = flat(norm(add(UP, mul(me.u, .5))), o.nose); o.cu = o.u; o.n = 1.2; o.w = 0; o.thr = 1;
  }
};

L_.add(3, {
  me: 'p51', foe: 'yak9p', old: 1, hour: 'sunset', sky: STRATA, vox: ['rad_lost', 'say_left', 'say_now', 'say_late', 'say_good'],
  lay: [{ at: [2600, -3000], alt: 1590, head: -122, hour: 'sunset', sky: STRATA }, { at: [-4200, 5200], alt: 1590, head: -64, hour: 'dusk', sky: { ...STRATA, cover: .84 } }, { at: [6200, 800], alt: 1590, head: 168, hour: 'sunset', sky: { ...STRATA, cover: .96, lift: 1900 } }],
  make(lay) {
    const h = lay.head * PI / 180, f = norm([Math.sin(h), .24, -Math.cos(h)]), w = newFight({ me: 'p51', foe: 'yak9p', us: 1, them: 1, skill: 'rookie', start: 'front', alt: lay.alt, arms: false, seed: Math.random() * 1e9 | 0, at: lay.at }), me = w.me, o = w.them[0];
    L_.base(w, { way: Math.random() < .5 ? -1 : 1, n: 0, plan: plan(), dry: 1, T0: 0, top: TOP, S: { trust: 0, doubt: 0, alone_: 0, held: 0, hits: 0, left: 1 } }); set(me, [lay.at[0], lay.alt, lay.at[1]], f, 138); me.soft = o.soft = 1; o.hardy = 5; o.tracer = 1; park(o); w.foe = o; for (const G of me.guns) G.ammo = 820; me.ammo = 820; return w;
  },
  step(w, C, me, dt) {
    const o = w.them[0]; me.safe = o.safe = w.t + .4; me.sure = 1; o.sure = far(o, me) > 175 ? 1 : 0; o.hp = Math.max(o.hp, 84); o.fire = 0; o.smoke_ = 0; o.fit.engine = 1; if (o.offT > 0 && (o.offT -= dt) <= 0) o.trigger = false;
    if (C.beat === 'six' && C.k === 1 && me.pos[1] < 1500) me.pos[1] += 11 * dt; C.S.hits = me.hits; C.S.left = me.ammo; if (C.T0) C.S.held = C.T - C.T0; if (!(me.ammo > 0) && once(w, 'dry')) tell(w, 'jot', { id: 'pen_3c', wait: 300 }); sink(C, me, dt); if (!C.beat) go(w, 'cloud'); BEAT[C.beat](w, C, me, o, dt);
  },
  JOB: FLY, RAIL: TRACK,
  /* 横へ倒したか。始めから倒したままの物は、早すぎた事にする */
  keys(w, C, k) {
    if (C.beat === 'side' && !C.pass || C.look > 0) { k.x = k.y = 0; k.fire = false; k.quick = 10; return k; } if (C.beat !== 'six' || C.k !== 1) return k; const x = Math.abs(k.x); if (x < .3) { C.mid = 1; C.held = 0; } else if (x > .55 && C.mid && !C.turn) { C.turn = { side: Math.sign(k.x), t: C.t }; C.mid = 0; } else if (x > .55 && !C.mid) C.held = 1; k.fire = false; return k;
  },
  event(e, w, C) {
    const S = SCENE; switch (e.what) {
      case 'jot': jot(e.id, e.wait || 0, ...e.v || []); return true; case 'say': S.speak(e.id, 1); return true;
      case 'six': S.help(''); GRIP.drop(); S.sting(); document.documentElement.classList.toggle('gaze', !!e.look); if (e.look) post.cut(); return true;
      case 'seat': document.documentElement.classList.remove('gaze'); S.reseat(); return true;
      case 'burst': view.shake = Math.max(view.shake, .10 + .08 * e.n); S.buzz(12); return true;
      case 'left': S.help('left'); LEAF.later(1700, () => { if (S.S.aid === 'left') S.help(''); }, true); return true;
      case 'good': S.help(''); STORE.mark(e.v ? 'trust' : 'dodge'); S.S.slow = Math.max(S.S.slow, .34); S.buzz([14, 30, 14]); if (e.said) later(620, () => S.speak('good', 1)); return true;
      case 'miss': S.help(''); STORE.mark(e.how); if (e.how === 'late' && e.v) later(420, () => S.speak('late', 1)); else if (e.how === 'early') jot('pen_3e', 1900); else if (e.how === 'wrong') jot('pen_3f', 1900); return true;
      case 'by': S.pass(e.o); return true; case 'snap': S.S.snap = 1; return true;
      case 'side': { const ok = () => { C.go = 1; }; if (!S.film('fox', ok)) { C.pass = 1; const o = e.o, me = w.me, [f, r] = axes(me), s = sunSide(me.f) >= 0 ? -1 : 1; set(o, add(me.pos, add(mul(f, -260), add(mul(r, 30 * s), [0, -30, 0]))), me.f, me.V + 40); o.rail = { k: 'by', t: 0, K: q => [[0, [-260, -30, 30 * q]], [1.7, [-9, -1, 15 * q]], [2.5, [1, .5, 13.4 * q]], [4.4, [2, .5, 13.4 * q]], [6.2, [50, -60, 70 * q]]], side: s }; S.fresh(o); } return true; }
    } return false;
  },
  end() { SCENE.over(true); },
  mood: (w, C) => C.beat === 'cloud' ? 'calm' : C.beat === 'side' ? 'hush' : C.beat === 'six' ? 'danger' : 'fight',
  busy: (w, C) => C.beat === 'six' || C.beat === 'side',
  cam(w, C, dt) { return glimpse(w, C, dt, 1.4); },
  tap: (w, C) => C.beat === 'six' || C.beat === 'side',
  after(w, C) { const W_ = WX.S.now; if (W_.cover > .5) { W_.top = C.top; W_.base = C.top - THICK; } },
  /* 後ろに付かれている間は、向きの印を出さない。声だけが頼り */
  hud(w, C) { if (C.beat !== 'six' && C.beat !== 'side') return false; if (C.beat === 'six' && !(C.look > 0)) SCENE.sight(w.me, null); return true; },
  red(q) { const L = [], ev = k => q.ev.filter(e => e[1] === k), E = ev('early')[0], T = ev('late')[0], X = ev('wrong')[0]; if (E) L.push([E[0], 'me', 'red_31']); if (T) L.push([T[0], 'me', 'red_32']); if (X) L.push([X[0], 'me', 'red_33']); for (const n of VERSO.common?.(q) || []) if (L.length < 3) L.push(n); if (!L.length) L.push([q.ts[q.ts.length - 1] * .4, 'me', 'red_7']); return L.sort((a, b) => a[0] - b[0]); }
});

/* ==================================================================
   6장  1953年6月。朝の霧の海。선생님 と1対1
     3장 で教わったとおり左へ切ると、向こうが先に左へ切っていて、後ろから離れない。教わっていないこと(右へ切る、引き起こす)をすれば、前へ抜けていく
     前と同じ事をもう1度しても、覚えられている(C.did)
     3度目に追うと、霧の中へ降りて、見えない丘へ連れていかれる。直前に「당겨라. 땅이다.」と声がする
     最後は煙を引いて、まっすぐ飛ぶ
   C.beat: meet(正面からすれ違う) → six → chase → six → hill(霧の丘) → six → last → sea(落ちた海) → home    C.stage 何度目か
   ================================================================== */
/* 霧の面は起伏があり、盛り上がった所が 170m あまり(日によって 155、185)、くぼんだ所は 110m ほど。丘はその上へ出る */
const PEAK = [9100, -7025], MORN = { cover: 1, base: -50, top: 153, fold: .35, low: 1, fog: 360, fogTop: 150, lumpy: .12, haze: 0, lift: 900, thin: 60, mist: [2.35, 2.50, 2.45], wind: [3, 1] };
const NEXT = ['chase', 'chase', 'hill', 'last'];
const BEAT6 = {
  meet(w, C, me, o) {
    if (!C.k) { C.k = 1; const [f, r] = axes(me); set(o, add(me.pos, add(mul(f, 1750), add(mul(r, 60 * C.way), [0, 24, 0]))), mul(f, -1), 128); o.job = 'meet'; o.rail = null; w.foe = o; tell(w, 'bring', { o }); } if (C.t > 1.2 && once(w, 'see')) tell(w, 'jot', { id: 'pen_3b' });
    if (C.k === 1 && (rel(me, o)[0] < 70 || C.t > 11)) { C.k = 2; C.at = C.t; tell(w, 'by', { o }); tell(w, 'say', { id: 'you' }); } if (C.k === 2 && C.t - C.at > 1.5) { park(o); go(w, 'gap'); }
  },
  gap(w, C) { if (!C.k) { C.k = 1; C.wait = rnd(.5, 1.0) + (C.scared ? 2.0 : 0); C.scared = 0; } if (C.t > C.wait) { C.n++; C.fail = 0; go(w, 'six'); } },
  six(w, C, me, o, dt) {
    if (!C.k) {
      if (C.stage === 2) { const P = [PEAK[0] + 1560, 560, PEAK[1] + 1960], f = norm([PEAK[0] - P[0], 0, PEAK[1] - P[2]]); set(me, P, spin(f, UP, -.55), 124); tell(w, 'bring', { o: me }); } else if (me.pos[1] < 430) { const P = [me.pos[0], 520, me.pos[2]]; set(me, P, horiz(me.f), 124); tell(w, 'bring', { o: me }); }
      C.k = 1; set(o, add(me.pos, add(mul(me.f, -250), [0, 44, 0])), me.f, me.V); o.job = 'fox'; o.rail = { k: 'trail', t: 0, b: norm([-me.f[0], .14, -me.f[2]]), d0: 250, d1: 145, T: 1.1, side: .10 }; w.foe = o; if (me.move) endMove(w, me, o, 'next'); C.look = 1.3; beatFrom(C, 1.3 + .8, [1.02, .84, 1.16, .95][C.stage]); C.miss = [11, 3]; tell(w, 'bring', { o }); tell(w, 'six', { look: 1 });
    }
    if (C.look > 0 && (C.look -= dt) <= 0) tell(w, 'seat'); const t = C.t - C.at;
    if (C.k === 1) {
      if (C.shot < 2 && C.t >= C.t0 + C.shot * C.q) { C.miss = C.shot ? [5.2, 1.4] : [11, 3]; C.shot++; o.trigger = true; o.offT = .26; tell(w, 'burst', { n: C.shot }); }
      if (C.free > w.t) { C.free = 0; return good6(w, C, me, o, { side: 1, move: 'T' }); } const A = C.turn, soon = L_.ease(.40, .30, .22), lag = L_.ease(.80, .60, .48) * (w.slip === 'light' ? 1.3 : 1); if (A && A.t < C.now - soon) return hit6(w, C, me, o, 'early'); if (A) return A.move === 'L' || A.move === C.did ? hit6(w, C, me, o, 'known', A) : good6(w, C, me, o, A); if (C.t > C.now + lag) return hit6(w, C, me, o, C.held ? 'early' : 'late'); return;
    }
    if (C.k === 2) { if (t > .85 && once(w, 'by' + C.n)) { const s = C.side ? -C.side : 1; o.rail = { k: 'by', t: 0, K: C.did === 'L' || C.did === 'R' ? q => [[0, [-140, 14, 4 * q]], [.42, [-40, 9, 30 * q]], [.80, [40, 11, 36 * q]], [1.25, [185, 14, 22 * q]]] : q => [[0, [-140, -10, 4 * q]], [.42, [-40, -26, 12 * q]], [.80, [40, -30, 14 * q]], [1.25, [185, -20, 12 * q]]], side: s }; o.ft = 0; tell(w, 'by', { o }); } if (t > 1.45 && me.move) endMove(w, me, o, 'done'); if (t > 2.1) go(w, NEXT[C.stage]); }
    if (C.k === 3) {
      if (C.left > 0 && (C.gun -= dt) <= 0) { C.gun = .15; C.left--; CHAP.kit.pierce(w, o, L_.ease(12, 18, 25) / C.hurt); if (!C.left) tell(w, 'jot', { id: 'pen_d2', v: [C.S.holes], wait: 1500 }); }
      if (C.fail < 3) { if (t > 1.5) { if (me.move) endMove(w, me, o, 'done'); C.k = 1; beatFrom(C, C.t + .75, rnd(.8, 1.15)); C.miss = [11, 3]; } return; }
      if (t > 1.0 && once(w, 'by' + C.n)) { const a = rel(me, o); o.trigger = false; o.rail = { k: 'by', t: 0, K: q => [[0, a], [.45, [-60, 14, 16 * q]], [.85, [30, 16, 22 * q]], [1.3, [180, 18, 14 * q]]], side: 1 }; o.ft = .3; tell(w, 'by', { o }); } if (t > 2.3) go(w, NEXT[C.stage]);
    }
  },
  chase(w, C, me, o) { o.hp = Math.max(o.hp, 62); if (C.t > 8.5 || C.t > 5 && (L_.unseen(w, o.pos) || rel(me, o)[0] < 0) || far(o, me) > 1100) { C.stage++; park(o); o.trigger = false; go(w, 'gap'); } },
  /* 霧の中を、見えない丘へ。ついて来ていれば、ぶつかる前に声を掛ける */
  hill(w, C, me, o) {
    if (!C.k) { C.k = 1; o.job = 'guide'; o.ft = 0; } o.hp = Math.max(o.hp, 48); if (C.t > 2.4 && far(o, me) < 1000 && once(w, 'away')) tell(w, 'say', { id: 'away' });
    const d = Math.hypot(PEAK[0] - me.pos[0], PEAK[1] - me.pos[2]), D = horiz([PEAK[0] - me.pos[0], 0, PEAK[1] - me.pos[2]]); if (!C.pull && me.pos[1] < 285 && d < me.V * 6.4 && between(horiz(me.f), D) < .55) { C.pull = C.t; tell(w, 'say', { id: 'pull' }); tell(w, 'up'); }
    const q = Math.hypot(PEAK[0] - o.pos[0], PEAK[1] - o.pos[2]); C.min = Math.min(C.min ?? 9e9, q); if (q > C.min + 260 && C.min < 420 || C.t > 34 || C.t > 5 && far(o, me) > 1150) { C.stage = 3; C.min = 9e9; park(o); go(w, 'gap'); }
  },
  /* 煙を引いて、まっすぐ */
  last(w, C, me, o) {
    if (!C.k) { C.k = 1; o.job = 'spent'; o.hp = 40; o.hardy = 3.4; o.smoke_ = 1; o.fit.engine = .5; o.ft = 0; tell(w, 'spent', { o }); }
    if (C.k === 1 && (o.hp < 17 || !o.alive || C.t > 16)) { C.k = 2; C.at = C.t; o.hp = Math.max(o.hp, 8); o.alive = true; o.fire = 1; o.trigger = false; C.S.done = C.t > 16 ? 0 : 1; tell(w, 'say', { id: 'done' }); } if (C.k === 2) { o.hp = Math.max(o.hp, 6); o.job = 'sink'; if (C.t - C.at > 2.3) go(w, 'sea'); }
  },
  sea(w, C, me, o) { if (!C.k) { C.k = 1; C.hush = 1; C.go = 0; tell(w, 'sea', { o }); } if (C.short && C.t > 3.4) C.go = 1; if (C.go && !C.gone) { C.gone = C.t; C.hush = 0; } if (C.gone && C.t - C.gone > 1.6) { C.over = true; C.t = 0; tell(w, 'home'); } }
};
function good6(w, C, me, o, A) { const side = A.side; C.k = 2; C.at = C.t; C.side = side; C.did = A.move; C.S.dodge++; o.trigger = true; o.offT = .5; o.rail.free = 1; if (side) startMove(w, me, o, 'break', { x: side, y: 0 }); tell(w, 'good', { move: A.move }); }
function hit6(w, C, me, o, how, A) { C.k = 3; C.at = C.t; C.fail++; C.left = C.hurt = how === 'early' ? 1 : 2; C.gun = how === 'known' ? .55 : .06; C.miss = [0, 0]; o.trigger = true; o.offT = how === 'known' ? 1.0 : .5; if (A?.side) startMove(w, me, o, 'break', { x: A.side, y: 0 }); tell(w, 'miss', { how, move: A?.move }); }

L_.add(6, {
  me: 'p51', foe: 'yak9p', old: 1, hour: 'dawn', sky: MORN, vox: ['say_you', 'say_away', 'say_pull', 'say_done'],
  lay: [{ at: [12600, -2900], alt: 620, head: -52, hour: 'dawn', sky: MORN }, { at: [11900, -7600], alt: 640, head: 200, hour: 'dawn', sky: { ...MORN, base: -65, top: 137, fogTop: 134 } }, { at: [12800, -5200], alt: 600, head: -90, hour: 'late', sky: { ...MORN, base: -40, top: 165, fogTop: 162, mist: [1.40, 1.47, 1.50] } }],
  make(lay) {
    const h = lay.head * PI / 180, f = [Math.sin(h), 0, -Math.cos(h)], w = newFight({ me: 'p51', foe: 'yak9p', us: 1, them: 1, skill: 'rookie', start: 'front', alt: lay.alt, arms: false, seed: Math.random() * 1e9 | 0, at: lay.at }), me = w.me, o = w.them[0];
    L_.base(w, { way: Math.random() < .5 ? -1 : 1, n: 0, stage: 0, fail: 0, dry: 1, top: 230, floor: 330, S: { dodge: 0, time: 0, done: 0 } }); set(me, [lay.at[0], lay.alt, lay.at[1]], f, 128); me.soft = o.soft = 1; o.hardy = 5; o.tracer = 1; park(o); w.foe = o; return w;
  },
  step(w, C, me, dt) {
    const o = w.them[0]; me.safe = w.t + .4; me.sure = 1; me.fire = 0; if (C.beat !== 'last' && C.beat !== 'sea') { o.safe = w.t + .4; o.sure = far(o, me) > 190 ? 1 : 0; o.fire = 0; o.smoke_ = C.stage > 1 ? 1 : 0; } else o.safe = 0; if (o.offT > 0 && (o.offT -= dt) <= 0) o.trigger = false; if (C.beat === 'six' && C.k === 1 && me.pos[1] < 700) me.pos[1] += 9 * dt;
    C.S.time = C.T; if (!C.beat) go(w, 'meet'); BEAT6[C.beat](w, C, me, o, dt);
  },
  JOB: {
    ...FLY,
    meet(w, o, me) { const p = add(me.pos, add(mul(axes(me)[1], 24 * w.chap.way), [0, 7, 0])), d = sub(p, o.pos), k = len(d); return { L: toward(o, k > 160 ? mul(d, 1 / k) : o.f, 3), thr: .8, brake: 0, fire: false }; },
    /* 丘へ。海の上 95m を進み、手前で引き起こす */
    guide(w, o, me, dt) {
      if (o.rail) return { L: UP, fire: false, thr: 1 }; o.ft = (o.ft || 0) + dt; const D = [PEAK[0] - o.pos[0], 0, PEAK[1] - o.pos[2]], q = Math.hypot(D[0], D[2]), f = mul(D, 1 / Math.max(1, q)), r = cross(f, UP), up_ = q < 760 || dot(f, horiz(o.f)) < 0, want = up_ ? 420 : 105, d = far(o, me), lean = q > 1100 ? Math.sin(o.ft * 1.7) * .34 : 0, y = clamp((want - o.pos[1]) / 330, -.46, up_ ? .62 : .3);
      const V = clamp(me.V + clamp((240 - d) * .12, -22, 26), 105, 165); return { L: toward(o, norm(add(dot(f, horiz(o.f)) < 0 && q < 700 ? horiz(o.f) : f, add(mul(r, lean), [0, y, 0]))), up_ ? 6 : 4.4), thr: clamp(.6 + (V - o.V) / 14, .05, 1), brake: o.V > V + 14 ? 1 : 0, fire: false };
    },
    spent(w, o, me, dt) { if (o.rail) return { L: UP, fire: false, thr: .6 }; o.ft = (o.ft || 0) + dt; const [f, r] = axes(me), [d, y, z] = rel(me, o), fo = horiz(o.f), k = clamp(o.ft / 2.5, 0, 1); return { L: toward(o, norm(add(add(mul(f, 1 - k), mul(fo, k * 1.4)), add(mul(r, clamp((10 - z) / 420, -.16, .16) * (1 - k * .5)), [0, clamp((Math.max(330, me.pos[1]) - 14 - o.pos[1]) / 420, -.09, .09), 0]))), 2.4), thr: clamp(.5 + (me.V + clamp((205 - d) * .10, -26, 14) - o.V) / 16, .05, .9), brake: o.V > me.V + 10 ? 1 : 0, fire: false }; void y; },
    sink(w, o, me) { const f = horiz(o.f), r = cross(f, UP); return { L: toward(o, norm(add(f, add(mul(r, -.55), [0, -.42, 0]))), 2.2), thr: .1, brake: 0, fire: false }; void me; }
  },
  RAIL: TRACK,
  keys(w, C, k) {
    if (C.beat === 'sea' || C.look > 0) { k.x = k.y = 0; k.fire = false; k.quick = 10; return k; } if (C.beat !== 'six' || C.k !== 1) return k; const x = Math.abs(k.x), y = Math.abs(k.y); if (x < .3 && y < .4) { C.mid = 1; C.held = 0; } else if ((x > .55 || y > .75) && C.mid && !C.turn) { const side = x > .45 ? Math.sign(k.x) : 0; C.turn = { side, move: side ? side < 0 ? 'L' : 'R' : k.y > 0 ? 'U' : 'D', t: C.t }; C.mid = 0; } else if (x > .55 && !C.mid) C.held = 1; k.fire = false; return k;
  },
  event(e, w, C) {
    const S = SCENE; switch (e.what) {
      case 'jot': jot(e.id, e.wait || 0, ...e.v || []); return true; case 'say': S.speak(e.id, e.id !== 'done'); return true;
      case 'six': S.help(''); GRIP.drop(); S.sting(); document.documentElement.classList.add('gaze'); post.cut(); return true; case 'seat': document.documentElement.classList.remove('gaze'); S.reseat(); return true;
      case 'burst': view.shake = Math.max(view.shake, .10 + .08 * e.n); S.buzz(12); return true; case 'by': S.pass(e.o); return true;
      case 'good': STORE.mark('dodge'); S.S.slow = Math.max(S.S.slow, .34); S.buzz([14, 30, 14]); if (e.move !== 'T' && once(w, 'told' + e.move)) jot({ R: 'pen_6b', U: 'pen_6c', D: 'pen_6e' }[e.move], 1700); return true;
      case 'miss': STORE.mark(e.how); if (e.how === 'known') jot(e.move === 'L' ? 'pen_6a' : 'pen_6d', 1300); else if (e.how === 'early') jot('pen_3e', 1300); return true;
      case 'up': S.buzz([40, 30, 80]); return true; case 'spent': return true;
      case 'sea': { S.help(''); GRIP.drop(); const ok = () => { C.go = 1; }; if (!S.film('sea', ok)) { C.short = 1; const o = e.o; o.rail = { k: 'fall', t: 0 }; o.fall = .3; o.spin = .9; } return true; }
      case 'down': return true;
    } return false;
  },
  end() { SCENE.over(!!SCENE.S.pic); },
  mood: (w, C) => C.beat === 'sea' ? 'hush' : C.beat === 'six' || C.beat === 'hill' ? 'danger' : C.beat === 'meet' && C.t < 4 ? 'calm' : 'fight',
  busy: (w, C) => C.beat === 'six' || C.beat === 'sea',
  cam(w, C, dt) { return glimpse(w, C, dt, 1.3); }, red: 0, tap: (w, C) => C.beat === 'six' || C.beat === 'sea',
  hud(w, C) { if (C.beat !== 'six' && C.beat !== 'sea') return false; if (C.beat === 'six' && !(C.look > 0)) SCENE.sight(w.me, null); return true; }
});
}
