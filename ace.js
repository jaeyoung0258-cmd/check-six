'use strict';
/* ==================================================================
   1950年代の山場。1952年1月15日の朝、승호리 の鉄橋を落とした帰り道、F-51D 1機と MiG-15 1機の一騎打ち。画面には依存しない(絵と音は fifty.js)
   ふつうの空戦は相手も sim.js の決まりで飛ぶが、ここの相手だけは、見せたい間合いを作れるように決めた道を飛ぶ(o.rail)。弾と当たりは同じ決まり
   w.play.beat
     wait   始まる前。雲海の上をまっすぐ
     in     相手が太陽の側から撃ち下ろし、脇を抜けていく
     one    雲の上。後ろから来て、撃って、前へ抜ける(run → past → hook)。前にいる間が、こちらの番
     dive   煙を引いて雲の中へ。後を追う。雲の中で、谷の入口へ置き直す
     gorge  凍った川の上を追う。途中で雪崩
     rise   峠を越えて、雲を突き抜ける
     joust  太陽を背に、正面から。当てきれなければ、もう1度
     kill   空中で砕ける     after  静かになる     dead 落とされた(同じ所から、すぐやり直す)
   相手の残り armor は 100。雲の上では 64、谷では 28 より下へは減らない。早く減らしても、道は最後まで飛ぶ
   ================================================================== */
const MIG52 = (() => {
const START = [-8700, 1800, -4420], HEAD = 117.5, D2 = PI / 180, dirOf = (az, el = 0) => [Math.sin(az * D2) * Math.cos(el * D2), Math.sin(el * D2), -Math.cos(az * D2) * Math.cos(el * D2)], SUNWARD = dirOf(125.5, 7.7);
const FLOOR = { one: 64, dive: 64, gorge: 28, rise: 28, joust: 0 }, WORTH = { one: 1.5, dive: 1.5, gorge: 1.1, joust: 2.5 };
const BEND = 4060, PASS_S = 7440, SLIDE = { s: 3560, side: -1, from: 3050 };
const tell = (w, what, more) => w.fx.push({ k: 'k50', what, ...more }), far = (a, b) => len(sub(a.pos, b.pos)), rnd = (w, a, b) => a + (b - a) * w.rnd();
const go = (w, beat) => { const P = w.play; P.beat = beat; P.t = 0; P.k = 0; P.log.push([beat, +w.t.toFixed(1), Math.round(P.armor), Math.round(w.me.hp)]); tell(w, 'beat', { beat }); };
const axes = me => { const f = horiz(me.f); return [f, cross(f, UP)]; };
const rel = (me, o) => { const [f, r] = axes(me), d = sub(o.pos, me.pos); return [dot(d, f), d[1], dot(d, r)]; };
const place = (o, P, f, V) => { o.pos = P; o.f = o.nose = norm(f); o.u = o.cu = flat(UP, o.f); Object.assign(o, { V, n: 1, w: 0, aoa: 0, stall: 0, trace: [], move: null, sunk: false, crashed: false }); };

/* ---------- 決めた道を飛ばす ---------- */
/* 速さと向きを少しずつ替えて D の方へ。rate: 1秒に回れる角度(rad)。傾きは、曲がり方から決める */
function steer(o, D, rate, V, dt, roll = 0) {
  const R = o.rail, a = between(o.f, D), want = Math.min(a * 3.2, rate); R.w = (R.w || 0) + clamp(want - (R.w || 0), -rate * 3 * dt, rate * 2.4 * dt); const f0 = o.f, f1 = a < 1e-4 ? o.f : JUKE.turnTo(o.f, D, R.w * dt);
  o.V += clamp(V - o.V, -95 * dt, 70 * dt); lean(o, f0, f1, dt, roll); o.pos = mad(o.pos, o.f, o.V * dt); o.ground = groundAt(o.pos[0], o.pos[2]); const low = o.ground + 34; if (o.pos[1] < low) o.pos[1] += (low - o.pos[1]) * Math.min(1, dt * 5);
}
/* 機首と、傾き。roll は足して回す角(ロール) */
function lean(o, f0, f1, dt, roll = 0) {
  const R = o.rail, k = mul(sub(f1, f0), o.V / Math.max(dt, 1e-4)); R.a = R.a ? add(mul(R.a, 1 - Math.min(1, dt * 7)), mul(k, Math.min(1, dt * 7))) : k; const up = norm(add(add(R.a, [0, G0, 0]), mul(o.u, 2))); let u = flat(up, f1); if (roll) u = spin(u, f1, roll); const q = 1 - Math.exp(-dt * (roll ? 16 : 6.5)); o.u = flat(add(mul(o.u, 1 - q), mul(u, q)), f1); o.f = f1; o.nose = norm(add(f1, mul(o.u, clamp(len(R.a) * .0011, 0, .07)))); o.cu = o.u; o.n = clamp(len(add(R.a, [0, G0, 0])) / G0, .4, 8); o.w = 0; o.aoa = 0; o.M = o.V / soundV(o.pos[1]);
}
/* [時刻, 自分から見た位置(前 上 右)] の点をなめらかに。JUKE.glide と同じ */
function curve(K, t) { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1], h = b - a, x = clamp((t - a) / h, 0, 1), y = x * x, z = y * x, m = j => { const A = K[Math.max(0, j - 1)], B = K[Math.min(K.length - 1, j + 1)]; return mul(sub(B[1], A[1]), h / (B[0] - A[0])); }; return add(add(mul(p, 2 * z - 3 * y + 1), mul(m(i), z - 2 * y + x)), add(mul(q, 3 * y - 2 * z), mul(m(i + 1), z - y))); }
/* 自分のそばを抜ける。もとになる向きは、始めた時の自分の向き */
function slip(o, w, dt) { const R = o.rail, me = w.me; R.t += dt; if (!R.f) [R.f, R.r] = axes(me); const q = curve(R.K, R.t), P = add(me.pos, add(add(mul(R.f, q[0]), mul(R.r, q[2])), [0, q[1], 0])), v = sub(P, o.pos), V = len(v) / Math.max(dt, 1e-4), f0 = o.f, f1 = V > 20 ? norm(v) : o.f; o.V = clamp(V, 60, 420); lean(o, f0, f1, dt); o.pos = P; o.ground = groundAt(P[0], P[2]); return R.t >= R.K[R.K.length - 1][0]; }

/* ---------- 用意 ---------- */
function make(at = 'wait', keep) {
  const w = newFight({ me: 'p51', foe: 'mig15', us: 1, them: 1, skill: 'vet', start: 'front', alt: 1800, arms: false, seed: (Math.random() * 1e9) | 0, at: [START[0], START[2]] }), me = w.me, o = w.foe, f = dirOf(HEAD);
  place(me, START.slice(), f, 138); place(o, add(START, [-900, 500, -600]), f, 200); me.ammo = 1880; w.hot = true; w.limit = 9e9; me.thr = .8; me.grip = 1.55; me.soft = .5; o.guard = 0; o.rail = { k: 'park' }; o.sunk = true; o.tracer = 1; me.skim = q => dodgeWall(w, q);
  const P = w.play = { beat: '', t: 0, k: 0, armor: 100, log: [], n: 0, hits: 0, view: {}, off: q => q === o && (o.sunk || o.rail?.k === 'park'), step, mind, ride, count, slide: null, tries: 0, sm: 0, wall: 0, hurt: 0, time: 0, seen: 0, ...keep };
  if (at === 'wait') go(w, 'wait'); else set(w, at); void P; return w;
}
/* 途中から。落とされた後もここから始める */
function set(w, at) {
  const P = w.play, me = w.me, o = w.foe; me.hp = 100; me.fire = 0; me.alive = true; me.crashed = false; for (const k in me.fit) me.fit[k] = 1; if (at === 'one') { place(me, add(START, mul(dirOf(HEAD), 900)), dirOf(HEAD), 140); wake_(o); place(o, add(me.pos, add(mul(dirOf(HEAD), 250), [0, 26, 0])), dirOf(HEAD), 190); P.n = 0; P.hp0 = 100; go(w, 'one'); turnTo_(w, 'past'); }
  P.hp0 = 100; if (at === 'gorge') enterGorge(w); if (at === 'bend') enterGorge(w, BEND); if (at === 'joust') { const d = dirOf(122, 3), p = PEAKS.at(PASS_S).p; place(me, add(p, [d[0] * 1500, 620, d[2] * 1500]), d, 142); wake_(o); go(w, 'joust'); }
  tell(w, 'cut');
}
const wake_ = o => { o.sunk = false; o.trigger = false; o.offT = 0; tellFresh(o); }, tellFresh = o => { o.fresh = 1; };

/* ---------- 毎ステップ ---------- */
function step(w, dt) {
  const P = w.play, me = w.me, o = w.foe; P.t += dt; if (P.beat !== 'wait' && P.beat !== 'after' && P.beat !== 'kill') P.time += dt; if (o.offT > 0 && (o.offT -= dt) <= 0) o.trigger = false; tally(w); if (me.alive) { near(w, dt); spare(w); } BEAT[P.beat]?.(w, P, me, o, dt);
}
/* 当てた数を、相手の残りへ */
function tally(w) { const P = w.play, L = w.hitLog; for (; P.seen < L.length; P.seen++) { const h = L[P.seen]; if (h.by !== 'me' || h.on !== w.foe) continue; P.hits++; const was = P.armor, fl = P.beat === 'joust' && far(w.foe, w.me) > 640 ? 1 : FLOOR[P.beat] ?? 0, k = (WORTH[P.beat] || 0) * (h.zone === 'engine' || h.zone === 'pilot' ? 1.5 : 1); P.armor = Math.max(Math.min(was, fl), was - k); for (const q of [86, 74, 64, 50, 40, 28, 14]) if (was > q && P.armor <= q) tell(w, 'torn', { at: q, zone: h.zone }); } }
/* 地面。まともに当たれば終わり、浅ければ機体を削って滑る */
function near(w, dt) {
  const P = w.play, me = w.me, g = groundAt(me.pos[0], me.pos[2]), h = me.pos[1] - g; P.wall = Math.max(0, P.wall - dt); if (h > 7) return; const e = 6, n = norm([groundAt(me.pos[0] - e, me.pos[2]) - groundAt(me.pos[0] + e, me.pos[2]), 2 * e, groundAt(me.pos[0], me.pos[2] - e) - groundAt(me.pos[0], me.pos[2] + e)]), into = -dot(me.f, n);
  if (P.beat === 'rise') { me.pos[1] = Math.max(me.pos[1], g + 7); return; } if (into > .60) { if (h < 3) { me.hp = 0; me.why = 'crash'; me.pos[1] = g + 3; } return; } me.pos[1] = Math.max(me.pos[1], g + 4.2); if (into > -.02) { me.f = norm(mad(me.f, n, into + .05)); me.nose = me.f; me.u = flat(me.u, me.f); } if (P.wall <= 0) { P.wall = .55; harm(w, 9 + 40 * Math.max(0, into)); me.V *= .965; tell(w, 'scrape', { pos: [me.pos[0], g + 1, me.pos[2]] }); }
}
/* 1回の攻撃で減るのは CAP まで。舵や発動機の傷は、飛べなくなる手前で止める */
const CAP = 36; function spare(w) { const P = w.play, me = w.me; if (me.hp < (P.hp0 ?? 100) - CAP) me.guard = 0; else if (P.beat !== 'kill' && P.beat !== 'after') me.guard = .85; for (const k in me.fit) if (me.fit[k] < .74) me.fit[k] = .74; me.fire = 0; }
function harm(w, d) { const me = w.me; me.hp -= d; w.play.hurt += d; if (me.hp <= 0) { me.hp = 0; me.why = me.why || 'blast'; } }
/* 谷では、当たる直前にだけ、壁から身をかわす。ふだんの操縦(sim.js の saveFrom)は早く引き起こしすぎて、谷を飛べない */
function dodgeWall(w, o) {
  const f = o.f, a = mul(sub(mul(o.u, o.n), mad(UP, f, -f[1])), G0 * .5); for (const t of [.3, .6, .9, 1.25, 1.7, 2.2]) { const q = add(mad(o.pos, f, o.V * t), mul(a, t * t)), g = groundAt(q[0], q[2]), room = t < .7 ? 9 : t < 1.5 ? 15 : 10; if (q[1] - g > room) continue; const e = 14, n = norm([groundAt(q[0] - e, q[2]) - groundAt(q[0] + e, q[2]), 2.2 * e, groundAt(q[0], q[2] - e) - groundAt(q[0], q[2] + e)]), d = add(n, [0, .35, 0]), l = mad(d, f, -dot(d, f)); if (len(l) < .1) return mul(flat(UP, f), Math.max(1.2, o.nAv)); return mul(norm(l), Math.max(1.4, o.nAv * (t < .7 ? 1 : t < 1.5 ? .86 : .62))); }
  return null;
}
/* 後を追わせる手助け。何も倒していない時ほど強く、D の方へ機首を向ける */
function lead(w, D, rate, dt, all) { const me = w.me, free = all ? 1 : 1 - Math.min(1, Math.hypot(me.sx, me.sy)) * .8; me.f = JUKE.turnTo(me.f, D, rate * free * dt); me.nose = me.f; me.u = flat(me.u, me.f); me.cu = flat(me.cu, me.f); }

/* 見せ場の間は、遅くなりすぎないように速さを少し足す。推力を絞れば、その分は落ちる */
const push = (me, V, dt) => { if (me.V < V) me.V += (V - me.V) * .7 * dt; };

/* 谷に沿わせる手助け。1.5秒後に壁へ寄りすぎる向きの時だけ、川の方へ少し回す */
function hug(w, P, me, dt) { const p1 = mad(me.pos, me.f, me.V * 1.5), q = PEAKS.near(p1, P.sp), over = Math.abs(q.d) - 82; if (over <= 0) return; const at = PEAKS.at(q.s + 40), T = add(at.p, mul(at.r, Math.sign(q.d) * 45)), D = norm([T[0] - me.pos[0], 0, T[2] - me.pos[2]]); lead(w, norm([D[0], me.f[1], D[2]]), .34 * clamp(over / 90, 0, 1), dt, 1); }

const BEAT = {
  wait(w, P, me) { me.pos[1] += (START[1] - me.pos[1]) * .002; },
  /* 太陽の側から撃ち下ろして、すぐ脇を抜ける */
  in(w, P, me, o, dt) {
    if (P.k === 0 && P.t > 3.1) { P.k = 1; wake_(o); const [f, r] = axes(me); place(o, add(me.pos, add(mul(f, -1050), add(mul(r, 230), [0, 470, 0]))), mul(f, 1), 300); o.rail = { k: 'by', t: 0, K: [[0, [-1050, 470, 230]], [.95, [-420, 190, 100]], [1.55, [-60, 30, 26]], [1.75, [40, 14, 15]], [2.25, [160, 18, -6]], [3.0, [200, 24, -24]], [3.9, [225, 26, -34]]] }; tell(w, 'come', { o }); }
    if (P.k === 1 && o.rail.t > .35 && o.rail.t < 1.45) { o.trigger = true; o.wild = 1; } else o.trigger = false; if (P.k === 1 && o.rail.t > 1.58) { P.k = 2; tell(w, 'by', { o, near: 1 }); } if (P.k === 2 && o.rail.t > 2.9) { go(w, 'one'); turnTo_(w, 'past'); } void dt;
  },
  one(w, P, me, o, dt) {
    void o; push(me, 124, dt); if (P.armor <= FLOOR.one && P.n > 0 && P.mode === 'past' && P.mt > 1.6 || P.n > 1 && P.mode === 'hook') { P.armor = Math.min(P.armor, FLOOR.one); go(w, 'dive'); turnTo_(w, 'sink'); }
  },
  dive(w, P, me, o, dt) {
    lead(w, norm(sub(add(o.pos, [0, -30, 0]), me.pos)), P.t < 1 ? .25 : .75, dt); P.k = PEAKS.inSea(me.pos) > .5 || P.t > 4.6 ? P.k + dt : 0; if (P.k > .55) enterGorge(w);
  },
  gorge(w, P, me, o, dt) {
    const q = PEAKS.near(me.pos, P.sp); P.sp = q.s; P.d = q.d; P.high = me.pos[1] - q.y; if (P.slide) slide(w, P, me, dt); else if (P.sm > SLIDE.from && !P.slid) { P.slid = 1; P.slide = { t: 0, hit: 0 }; o.trigger = true; o.offT = .7; o.wild = 2; tell(w, 'slide'); }
    push(me, 118 + 60 * me.thr, dt); hug(w, P, me, dt); if (P.high > 520) lead(w, norm(sub(add(o.pos, [0, -60, 0]), me.pos)), .8, dt);      // 谷から出てしまったら、引き戻す
    if (q.s > BEND && !P.save) P.save = P.armor; if (q.s > PASS_S - 260) go(w, 'rise');
  },
  /* 峠を越え、雲を突き抜けて太陽の中へ */
  rise(w, P, me, o, dt) {
    const D = dirOf(P.t < 1.3 ? 116 : 123, P.t < .9 ? 15 : P.t < 3.6 ? 30 : 8); lead(w, D, 1.15, dt, 1); push(me, 165, dt);
    if (P.k === 0 && P.t > 3.1) { P.k = 1; o.rail = { k: 'park' }; } if (P.k === 1 && (P.t > 4.4 && me.pos[1] > 1290 || P.t > 6.5)) go(w, 'joust');
  },
  joust(w, P, me, o, dt) {
    if (P.k === 0) { P.k = 1; P.pass = (P.pass || 0) + 1; const first = P.pass === 1, D = first ? SUNWARD : norm(add(me.f, [0, .12, 0])); P.hp0 = me.hp; P.armor = Math.min(P.armor, 40); wake_(o); place(o, add(me.pos, add(mul(D, first ? 2350 : 2050), first ? [0, 40, 0] : mul(cross(me.f, UP), rnd(w, -260, 260)))), mul(D, -1), 205); o.rail = { k: 'joust' }; P.t = 0; tell(w, 'joust', { o, first }); if (me.ammo < 520) { me.ammo = 520; for (const G of me.guns) G.ammo = Math.round(520 / me.guns.length); } }
    const d = sub(o.pos, me.pos), x = dot(d, me.f), D = len(d); if (first_(P) && P.t < 1.6) lead(w, norm(d), .55, dt); if (P.k === 1) { o.trigger = D < 1250 && D > 230 && (P.t * 2.4 | 0) % 3 < 2; o.wild = 0; } if (P.armor <= 0) return burst(w);
    if (P.k === 1 && (x < 0 || D < 40)) { P.k = 2; P.at = P.t; o.trigger = false; tell(w, 'by', { o, near: D < 60 }); } if (P.k === 2 && P.t - P.at > 3.1) { P.k = 0; P.t = 0; }
  },
  kill(w, P, me, o, dt) { void o; if (P.t < 3) lead(w, dirOf(124, 5), .25, dt); if (P.t > 8.5) go(w, 'after'); if (me.V < 130) me.V += 12 * dt; },
  after(w, P, me, o, dt) { lead(w, dirOf(124, 1.5), .2, dt); if (me.V < 128) me.V += 12 * dt; }
};
const first_ = P => P.pass === 1;
function burst(w) { const P = w.play, o = w.foe, me = w.me; for (let i = w.shots.length - 1; i >= 0; i--) if (w.shots[i].by === o) w.shots.splice(i, 1); o.trigger = false; o.hp = 0; o.alive = false; o.why = 'blast'; o.hitBy = { by: me, how: 'gun', t: w.t }; P.win = P.time; P.kpos = o.pos; P.kvel = mul(o.f, o.V); me.guard = 0; go(w, 'kill'); tell(w, 'kill', { o }); }
function enterGorge(w, s0 = 260) {
  const P = w.play, me = w.me, o = w.foe, late = s0 > 1000, q = PEAKS.at(s0); place(me, add(q.p, [0, late ? 120 : 520, 0]), norm(add(q.f, [0, late ? 0 : -.20, 0])), Math.max(162, Math.min(me.V, 185))); wake_(o); P.sm = s0 + (late ? 220 : 300); P.sp = s0; P.slid = late ? 1 : 0; P.slide = null; P.gap = 300; o.rail = { k: 'road', j: 0, jt: 0 }; const m = PEAKS.at(P.sm), [mu, mh] = line(P.sm); place(o, add(m.p, add(mul(m.r, mu), [0, mh, 0])), m.f, 180); if (me.hp < 100) me.hp = Math.min(100, me.hp + 35); P.hp0 = me.hp; go(w, 'gorge'); tell(w, 'enter');
}

/* ---------- 雪崩 ---------- */
/* 左の斜面から落ちてくる。t 秒後の先頭の、川の中心からの横位置と、雲の高さ */
const FRONT = t => { const x = lerp(-300, 60, clamp((t - .5) / 3.4, 0, 1) ** 1.35); return { x, top: 60 + 95 * smooth((t - .8) / 2.6) }; };
function slide(w, P, me, dt) { const L = P.slide; L.t += dt; if (L.t > 11) { P.slide = null; return; } const F = FRONT(L.t), on = Math.abs(P.sp - SLIDE.s) < 185 && L.t > .8 && P.d < F.x && P.high < F.top; if (on) { if (!L.hit) tell(w, 'powder'); L.hit += dt; harm(w, 26 * dt); me.V -= 22 * dt; } else L.hit = Math.max(0, L.hit - dt * .5); }

/* ---------- 相手の飛び方 ---------- */
const turnTo_ = (w, m) => { const P = w.play, o = w.foe; P.mode = m; P.mt = 0; P.dealt = P.armor; P.hp0 = Math.min(P.hp0 ?? 100, w.me.hp); o.rail = { k: m === 'hook' || m === 'run' || m === 'past' || m === 'sink' ? 'free' : 'park', a: o.rail?.a }; if (m === 'run') { P.n++; P.fired = 0; P.next = 0; P.hp0 = w.me.hp; tell(w, 'run', { o }); } if (m === 'past') { P.way = w.rnd() < .5 ? -1 : 1; P.trick = P.n > 1 && w.rnd() < .6 ? 1 : 0; } if (m === 'hook') P.side = w.rnd() < .5 ? -1 : 1; };
function mind(w, o) { return { L: UP, thr: 1, fire: !!o.trigger }; }
function ride(o, w, dt) {
  const R = o.rail, P = w.play, me = w.me; o.thr = 1; if (R.k === 'park') { o.sunk = true; return; } if (R.k === 'by') return void slip(o, w, dt); if (R.k === 'road') return road(o, w, dt); if (R.k === 'joust') return charge(o, w, dt); P.mt += dt; const [f, r] = axes(me), [x, y, z] = rel(me, o), d = far(o, me), t = P.mt;
  if (P.mode === 'hook') {                    // 上へ回り込んで見えなくなり、後ろの上から出てくる
    const a = t < 1.1 ? add(mul(f, 1), add(mul(r, .95 * P.side), [0, .55, 0])) : sub(add(me.pos, add(mul(f, -700), add(mul(r, 420 * P.side), [0, 260, 0]))), o.pos); steer(o, norm(a), 1.7, t < 1.1 ? me.V + 85 : 330, dt); const hid = !P.view.sees?.(o);
    if (t > 2.1 && hid || t > 4.5) { place(o, add(me.pos, add(mul(f, -590), add(mul(r, 250 * P.side), [0, 215, 0]))), norm(add(f, add(mul(r, -.38 * P.side), [0, -.33, 0]))), me.V + 130); o.rail.a = null; tellFresh(o); turnTo_(w, 'run'); } return;
  }
  if (P.mode === 'run') {                     // 撃ちながら詰める。狙いは少し遅れるので、曲がり続けていれば外れる
    const s = aimAt(o, me, .24), aim = norm(add(s.a, mul(cross(s.a, UP), Math.sin(w.t * 2.7) * .007))), ahead = d < 230; steer(o, ahead ? norm(add(f, mul(add(mul(r, z > 0 ? 1 : -1), [0, .55, 0]), clamp(30 / Math.max(d, 40), 0, .4)))) : aim, 1.8, me.V + 128, dt); o.nose = d < 640 && !ahead ? aim : o.nose; o.wild = 0;
    if (!ahead && d < 600 && t > .55 && t > P.next && P.fired < 3) { o.trigger = true; o.offT = .36; P.next = t + .82; P.fired++; tell(w, 'shot', { o }); } if (x > 6 || t > 6.5) { o.trigger = false; turnTo_(w, 'past'); tell(w, 'by', { o, near: d < 90 }); } return;
  }
  if (P.mode === 'past') {                    // 前へ抜けた後。振り切ろうと左右へ切り返しながら、雲の上へ降りていく。ここがこちらの番
    const hurt = P.dealt - P.armor, T = 6.6 - Math.min(1.6, hurt * .06), gap = 168 + 36 * Math.sin(t * .9), V = t < .7 && P.n ? me.V + 78 : me.V + clamp((gap - d) * .55, -26, 60), w1 = 1.45 + P.n * .17, sw = Math.sin(t * w1 + (P.way > 0 ? .3 : 3.44)), low = PEAKS.SEA.base + 360, y = clamp((Math.max(low, me.pos[1] - 46 - t * 13) - o.pos[1]) / 280, -.26, .30), D = norm(add(mul(f, 1), add(mul(r, (.24 + P.n * .06) * sw - clamp(z / 620, -.45, .45)), [0, y + .07 * Math.sin(t * 1.9), 0]))), roll = P.trick && t > 2.6 && t < 3.7 ? (t - 2.6) / 1.1 * 2 * PI * P.way : 0;
    steer(o, D, 1.15, V, dt, roll); if (t > T || x < -30 && t > 1.6) turnTo_(w, 'hook'); return;
  }
  if (P.mode === 'sink') { const D = norm(add(mul(f, 1), add(mul(r, .12 * Math.sin(t * 1.4)), [0, t < .8 ? .12 : -.62, 0]))); steer(o, D, 1.3, me.V + clamp((330 - d) * .3, -20, 70), dt, t < .9 ? t / .9 * PI : t < 1.7 ? PI * (1 - (t - .9) / .8) : 0); if (o.pos[1] < 760) o.pos[1] = 760; }
}
/* 谷の道。前もって決めた [道のり, 川の中心からの横のずれ, 川からの高さ]。撃たれれば、小さく切り返す */
const LINE = [[0, 0, 330], [700, 8, 240], [1000, -20, 130], [1350, 34, 84], [1700, -30, 70], [2050, -18, 64], [2450, -12, 60], [2800, 30, 84], [3150, 20, 92], [3560, 62, 120], [3950, 10, 84], [4300, -28, 60], [4650, -30, 62], [5000, -24, 64], [5350, 32, 92], [5700, 38, 70], [6050, -22, 62], [6400, -16, 64], [6800, -8, 72], [7150, -6, 88], [PASS_S, 0, 96], [PASS_S + 260, 0, 210], [PASS_S + 700, 0, 620], [PASS_S + 1200, 0, 1250]];      // 切り返しと、まっすぐ飛ぶ所を交互に
const line = s => { let i = 0; while (i < LINE.length - 2 && s > LINE[i + 1][0]) i++; const q = curve(LINE.map(([a, u, h]) => [a, [0, h, u]]), s); return [q[2], q[1]]; };
function road(o, w, dt) {
  const P = w.play, R = o.rail, me = w.me, gap = P.sm - (P.sp ?? 0), rest = clamp((P.sm - 700) / 500, 0, 1), want = P.gap = lerp(270, 186 + 36 * Math.sin(P.sm / 520), rest), Vf = P.beat === 'rise' ? 215 : clamp(me.V * clamp(dot(me.f, PEAKS.at(P.sp ?? 0).f), .5, 1) + (want - gap) * .62, 96, 240); R.v = (R.v ?? 170) + clamp(Vf - (R.v ?? 170), -75 * dt, 55 * dt); P.sm += R.v * dt; R.jt -= dt; const hot = P.hits > (R.h || 0); R.h = P.hits; if (hot && R.jt <= 0) { R.jt = 1.5; R.jw = w.rnd() < .5 ? -1 : 1; R.j0 = 1; }
  R.j = (R.j || 0) + ((R.jt > .5 ? (R.jw || 0) * 18 : 0) - (R.j || 0)) * Math.min(1, dt * 2.6); const q = PEAKS.at(P.sm), [u, h] = line(P.sm), T = add(q.p, add(mul(q.r, u + R.j), [0, h, 0])), g = groundAt(T[0], T[2]) + 24; if (T[1] < g) T[1] = g; const f0 = o.f, v = sub(T, o.pos), l = len(v), f1 = l > .05 ? JUKE.turnTo(o.f, mul(v, 1 / l), 3.2 * dt) : o.f; o.V = l / Math.max(dt, 1e-4); lean(o, f0, f1, dt); o.pos = T; o.ground = g - 24; if (P.beat === 'rise' && P.sm > 8650) o.rail = { k: 'park' };
}
/* 正面から */
function charge(o, w, dt) { const me = w.me, P = w.play, d = sub(me.pos, o.pos), D = len(d), past = P.k === 2, [f, r] = axes(o), s = aimAt(o, me, .1), A = past ? norm(add(o.f, [0, .3, 0])) : norm(add(s.dir, mul(add(mul(r, .55), [0, .35, 0]), clamp(26 / Math.max(D, 60), 0, .16)))); steer(o, A, past ? .5 : 1.1, past ? 260 : 212, dt); if (!past && D < 1500) o.nose = norm(add(s.a, mul(r, Math.sin(w.t * 5.1) * .010 + Math.sin(w.t * 1.7) * .006))); void f; }
function count(w) { const P = w.play, me = w.me; if (me.hp <= 0 && P.beat !== 'dead' && P.beat !== 'kill' && P.beat !== 'after') { me.alive = false; me.hitBy = me.hitBy || { by: w.foe, how: 'gun', t: w.t }; P.from = { in: 'one', dive: 'one', rise: 'joust', gorge: P.save ? 'bend' : 'gorge' }[P.beat] || P.beat; w.foe.trigger = false; go(w, 'dead'); } }
return { make, set, go, rel, FRONT, SLIDE, PASS_S, SUNWARD, dirOf, FLOOR, START, line };
})();
