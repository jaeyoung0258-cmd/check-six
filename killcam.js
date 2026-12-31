'use strict';
/* ==================================================================
   撃墜の場面。最後の1機は、2〜3カットを場合に合わせて選んでつなぐ(5〜7秒)。途中の撃墜は、一瞬ゆっくりになるだけ
   カットごとに、置き場所の候補を出し、見通し(地形と雲)と日の当たり方で選ぶ。画角は、相手の大きさが画面の決まった割合になるように決める
   海や地面に落ちる場面は、落下の計算(sim.js の tumble)を写しの機体で先回りして求め、そこまで時間を飛ばす。元の機体と記録には触れない
   ================================================================== */
const KC = (() => {
const K = { on: false, hold: false, full: false, lost: false, t: 0, i: -1, list: [], C: null, nudge: 0, push: 0, past: [], hint: 0 };
const sunDir = () => [SUN.x, SUN.y, SUN.z], sizeOf = o => o.p.len * .62 + o.p.b * .38, room = () => Math.min(.81, W / H), tall = () => W < H;
/* 距離 d にある大きさ size の物が、画面の frac を占める画角(度) */
const lens = (d, size, frac, lo = 3, hi = 72) => clamp(2 * Math.atan(size / (2 * d * frac * room())) / DEG, lo, hi);
const above = (p, h = 3.5) => { const y = groundAt(p[0], p[2]) + h; return p[1] < y ? [p[0], y, p[2]] : p; };
/* a から b がどれだけ見えるか。1 = さえぎる物なし */
function sight(a, b) { let v = 1 - .9 * clouds.inside(a); for (let i = 1; i < 8; i++) { const p = [0, 1, 2].map(k => lerp(a[k], b[k], i / 8)); if (p[1] < groundAt(p[0], p[2]) + 1) return 0; v -= .35 * clouds.inside(p); } return Math.max(0, v); }
/* 置き場所の候補から選ぶ。at は、その場面で見ていたい点の並び */
function choose(L, at, bias) { let best = null, top = .55; for (let p of L) { p = above(p); let v = 0; for (const q of at) v += sight(p, q); v = v / at.length; if (v < .5) continue; v = v * 2 + dot(norm(sub(p, at[0])), sunDir()) * .8 + rand(0, .2) + (bias ? bias(p) : 0); if (v > top) { top = v; best = p; } } return best; }
/* p から at を見る。sx, sy は at を置く画面の位置(中央 0、端 ±1) */
function look(p, at, fov, sx = 0, sy = 0, up = UP) {
  let f = norm(sub(at, p)); const a = Math.tan(fov * DEG / 2), r = norm(cross(f, up)), u = cross(r, f); f = norm(mad(mad(f, r, -sx * a * W / H), u, -sy * a)); CX = W / 2; CY = H / 2; view.f = f; view.u = up; view.fov = fov; view.look = 0; view.shake = Math.min(view.shake, fov / 60); cam.pit = cam.zoom = 0; aimCamera(p, f, up, fov, true);
}
const hand = (p, k, t) => [p[0] + Math.sin(t * 2.3) * k, p[1] + Math.sin(t * 3.1 + 1) * k * .7, p[2] + Math.sin(t * 1.9 + 2) * k];

/* ---------- 落ちる先 ---------- */
/* 写しの機体で落下を先に進める。STEP ごとに同じ計算をするので、元の機体とぴったり同じ道をたどる */
function foresee(C, n) { const g = C.g; for (; n > 0 && !g.crashed && C.steps < 9000; n--) { if (C.steps % 4 === 0) C.trail.push({ pos: g.pos, f: g.f, u: g.u, V: g.V, w: g.w, fall: g.fall }); tumble(g, STEP); C.steps++; } if (g.crashed && !C.hitT) { C.hitT = C.steps * STEP; C.hitAt = g.pos; } }
const pathAt = (C, t) => { const L = C.trail, x = clamp(t * 30, 0, L.length - 1.001), i = Math.floor(x), k = x - i, a = L[i].pos, b = (L[i + 1] || L[i]).pos; return a.map((v, j) => lerp(v, b[j], k)); };

/* ---------- カット ---------- */
/* dur: 実時間の秒、rate(u): 時間の速さ、start(C): 置き場所を決める(だめなら false)、cam(C, s): 毎フレーム */
const ease = (a, b, x) => lerp(a, b, smooth(x));
const SHOTS = {
  /* 撃った機体の肩越し。手前に撃った機体、奥に崩れる相手 */
  shoulder: { dur: 2.0, rate: u => u < .6 ? .22 : ease(.22, .75, (u - .6) / .4),
    start(C) { const b = C.by; if (!b || !b.alive || b.ward || C.how === 'crash') return false; const B = vis(b).pos, Q = C.at(), D = len(sub(Q, B)); if (D < 70 || D > 1100 || between(b.nose, norm(sub(Q, B))) > .7) return false; C.ds = clamp(D * .9, 2.2 * b.p.len, 420); let top = 0; for (const s of [1, -1]) { const p = this.spot(C, s)[0], v = sight(p, Q) + dot(norm(sub(p, Q)), sunDir()) * .2 + rand(0, .2) + (p[1] < groundAt(p[0], p[2]) + 4 ? -2 : 0); if (v > top) { top = v; C.side = s; } } return top > .6; },
    spot(C, s) { const B = vis(C.by).pos, Q = C.at(), d0 = sub(Q, B), D = len(d0), d = mul(d0, 1 / D), r = norm(cross(d, UP)), u = cross(r, d), fov = lens(C.ds + D, C.size, tall() ? .36 : .37, 1.5, 40), h = 2 * C.ds * Math.tan(fov * DEG / 2); return [add(mad(B, d, -C.ds), add(mul(u, h * (tall() ? .30 : .25)), mul(r, s * h * (tall() ? .05 : .30)))), fov]; },
    cam(C, s) { const [p, fov] = this.spot(C, C.side); look(hand(p, .10, s.t), C.at(), fov, C.side * (tall() ? 0 : -.14), tall() ? .34 : .20); } },
  /* 撃った側から望遠で追う */
  lens: { dur: 2.0, rate: (u, first) => first ? u < .55 ? .26 : ease(.26, .9, (u - .55) / .45) : .85,
    start(C) { const Q = C.at(), b = C.by && C.by.alive ? C.by : null, B = b ? vis(b).pos : mad(Q, C.o.f, -260), d0 = sub(B, Q), D = len(d0), d = mul(d0, 1 / (D || 1)), R = clamp(D, 90, 340), r = norm(cross(d, UP)), L = []; for (const s of [1, -1]) for (const h of [.10, -.05, .28]) L.push(add(mad(Q, d, R), add(mul(r, s * R * .16), [0, R * h, 0]))); C.p = choose(L, [Q, pathAt(C, C.T + 1)]); C.v = b ? mul(b.f, b.V * .92) : mul(C.o.f, C.o.V * .8); return !!C.p; },
    cam(C, s) { C.p = above(mad(C.p, C.v, s.sim), 6); const Q = C.at(), d = len(sub(Q, C.p)); look(C.p, hand(Q, .35, s.t), lens(d, C.size, tall() ? ease(.44, .62, s.u) : ease(.34, .52, s.u)), 0, 0); } },
  /* 落ちていく道のそばで待ち、すぐ横を通り過ぎるのを振り向いて追う */
  pass: { dur: 2.0, rate: u => u < .35 ? .62 : u < .7 ? .34 : .7,
    start(C) { const S = .52 * 2.0 * .52, a = pathAt(C, C.T), m = pathAt(C, C.T + S), z = pathAt(C, C.T + S * 2), f = norm(sub(z, a)), r = norm(cross(f, UP)), k = C.size / 12, L = []; for (const s of [1, -1]) for (const h of [-6, 3, 8]) L.push(add(mad(m, r, s * (tall() ? 24 : 17) * k), [0, h * k, 0])); C.p = choose(L, [m, a, z]); return !!C.p; },
    cam(C, s) { const Q = C.at(), d = len(sub(Q, C.p)); look(C.p, mad(Q, C.o.f, 1.5), lens(d, C.size, tall() ? .62 : .46, 14, 64)); } },
  /* もげた翼を追う。奥に燃える胴体 */
  wing: { dur: 1.9, rate: () => .42,
    start(C) { const q = C.piece(); if (!q || q.hold) return false; const away = norm(add(norm(sub(q.p, C.at())), [0, .28, 0])), r = norm(cross(away, UP)), R = 13 + q.span; C.q = q; const L = [.5, -.5, 1, -1].map(s => add(mad(q.p, away, R), mul(r, s * R * .5))), p = choose(L, [q.p, C.at()]); if (!p) return false; C.off = sub(p, q.p); C.r_ = q.p; return true; },
    cam(C, s) { const q = C.q; C.r_ = q.dead ? C.r_ : q.p; const p = above(add(C.r_, mul(C.off, 1 - .18 * s.u))), Q = C.at(), d = len(sub(C.r_, p)); look(p, [0, 1, 2].map(k => lerp(C.r_[k], Q[k], clamp(3 / len(sub(Q, C.r_)), 0, .3))), lens(d, 3 + q.span * .9, tall() ? .52 : .40, 16, 60), 0, -.12); } },
  /* 翼に付けたカメラ。胴と炎、後ろへ流れる煙 */
  mount: { dur: 1.7, rate: () => .45,
    start(C) { if (!['engine', 'fire', 'pilot'].includes(C.why) || !C.c || C.o.ward) return false; const h = C.o.p.hull.wing, z = h[4] * .86, W2 = q => C.c.root.localToWorld(V3.set(q[0], q[1], q[2])).toArray(); C.n = [C.o.p.hull.body[0] * .55, .5, 0]; let top = .55; C.m = null; for (const s of [1, -1]) { const m = [h[0] + h[1] * z + 1.1, h[5] + 1.5 * clamp(C.size / 11, 1, 1.6), z * s], k = dot(norm(sub(W2(C.n), W2(m))), sunDir()) + rand(0, .1); if (k < top) { top = k; C.m = m; } } if (!C.m) return false;      /* 太陽をまともに見る側には付けない */ C.u_ = C.c.root.up.clone().set(0, 1, 0).applyQuaternion(C.c.root.quaternion).toArray(); return true; },
    cam(C, s) { const R = C.c.root, w = q => R.localToWorld(V3.set(q[0], q[1], q[2])).toArray(), u = V3.set(0, 1, 0).applyQuaternion(R.quaternion).toArray(); C.u_ = norm(add(mul(C.u_, .90), mul(u, .10))); look(w(C.m), w(C.n), tall() ? 74 : 60, 0, 0, C.u_); } },
  /* 後ろから火の玉をくぐって追いかける */
  chase: { dur: 1.9, rate: (u, first) => first ? u < .5 ? .30 : ease(.30, .9, (u - .5) / .5) : .8,
    start(C) { C.r_ = norm(cross(C.o.f, UP)); C.side = Math.random() < .5 ? 1 : -1; const p = mad(C.at(), C.o.f, -60); return sight(above(p), C.at()) > .6 && p[1] > groundAt(p[0], p[2]) + 20; },
    cam(C, s) { const Q = C.at(), d = lerp(74, 24, smooth(s.u * 1.15)) * C.size / 12, f = C.f_ = norm(add(mul(C.f_ || C.o.f, .92), mul(C.o.f, .08))); look(above(add(mad(Q, f, -d), add(mul(C.r_, C.side * d * .16), [0, d * .14, 0]))), Q, lens(d, C.size, tall() ? .52 : .34, 20, 62), 0, .06); } },
  /* 操縦者が飛び出すところ。操縦席の横に並んで飛び、最後の1人が出たら、その人を追う。二人乗りは少し引いて、少し長くする
     機体は回りながら落ちるので、席が抜ける頃に背中がどちらを向くかを先読みし、腹の陰に入らない側に置く */
  bail: { dur: 2.2, two: .9, rate: (u, first, C) => u < .75 ? C.two ? .46 : .36 : .8,
    start(C) {
      if (!C.eject()) return false; const o = C.o, f = o.f, r = norm(cross(f, UP)), k = clamp(C.size / 12, 1, 1.2) * (C.two ? 1.2 : 1), A = C.seat(), L = []; for (const s of [1, -1]) for (const x of [8, -5]) L.push(add(A, add(mul(r, s * 14 * k), add(mul(f, x * k), [0, 4.5 * k, 0]))));
      const T = C.trail, U = (C.two ? [.3, .65, 1] : [.16, .4]).map(t => T[clamp(Math.round((C.T + t) * 30), 0, T.length - 1)]?.u || o.u), p = choose(L, [A], q => { const d = norm(sub(q, A)); return 2.4 - 1.8 * U.reduce((v, u) => v + Math.abs(dot(d, u) - .3), 0) / U.length; }); if (!p) return false; C.off = sub(p, A); C.sw = 0; return true; },
    cam(C, s) {
      const A = C.seat(), L = C.men(), a = L[0] ? sub(L[0].p, A) : [0, 0, 0], la = len(a), t0 = mul(a, Math.min(.5, 9 / (la || 1))), m = L[L.length - 1], g = m ? sub(m.p, A) : [0, 0, 0], l = len(g), k = smooth((l - 5) / 24), c = smooth(C.sw = BAIL.waiting(C.o) ? 0 : Math.min(1, C.sw + (s.dt || 0) / .35)), size = lerp((C.two ? 12 : 10) + clamp(la - 7, 0, 18) * .3, Math.max(10, l * 1.15 + 6), c);      // t0: まだ席に人がいる間は、操縦席と先に出た人の両方を入れる
      const t = add(A, add(mul(t0, 1 - c), mul(g, lerp(.5, 1, k) * c))), p = above(add(mad(A, g, k * c), mul(C.off, lerp(1, .72, k * c)))), d = len(sub(t, p)); look(hand(p, .08, s.t), t, lens(d, lerp(size, 2.8, k * c), tall() ? lerp(.74, .46, k * c) : lerp(.66, .34, k * c), 8, 66)); } },
  /* 落下傘の上から見下ろす。二人なら少し離れて望遠にし、手前の傘と奥の傘を並べる(縦長の画面では上下に) */
  chute: { dur: 2.4, two: .4, rate: () => .9, stay: true,
    start(C) {
      const m = BAIL.rush(C.o); if (!m) return false; C.m_ = m; const Q = C.at();
      for (const M of [BAIL.men.find(q => q !== m && q.o === C.o && q.open > .9), null]) {      // 2つを入れる場所がなければ、手前の1つだけを撮る
        if (M === undefined) continue; C.M_ = M; const e = norm(horiz(M ? sub(M.p, m.p) : [Q[0] - m.p[0] || 1, 0, Q[2] - m.p[2]])), r = cross(e, UP), L = [];
        if (M) { const D = clamp(len(sub(M.p, m.p)) * .36, 15, 46); for (const s of [.12, -.12, .26, -.26, .42, -.42, .62, -.62]) for (const h of [.12, .32, .6]) L.push(add(m.p, add(mul(e, -D), add(mul(r, s * D), [0, h * D + 4, 0])))); } else for (const s of [3.6, -3.6, 8, -8]) L.push(add(m.p, add(mul(e, -10), add(mul(r, s), [0, 15.5, 0]))));
        const p = choose(L, [m.p, M ? M.p : Q], M && (q => { const [x, y] = this.pair(C, q); return 1.2 - (tall() ? Math.abs(Math.abs(y) - .62) + Math.max(0, Math.abs(x) - .6) : Math.abs(Math.abs(x) - .72) + Math.max(0, Math.abs(y) - .5)) * 2.5; })); if (p) { C.off = sub(p, m.p); return true; }
      } return false; },
    /* q から見た2つの傘の、画面の中での離れ方(端から端で 2)と画角 */
    pair(C, q) { const a = sub(add(C.m_.p, [0, 3.6, 0]), q), b = norm(sub(add(C.M_.p, [0, 3.6, 0]), q)), n = norm(a), f = norm(add(n, b)), r = norm(cross(f, UP)), u = cross(r, f), v = lens(len(a), 10, tall() ? .30 : .60, 6, 66), k = Math.tan(v * DEG / 2), X = d => dot(d, r) / dot(d, f) / k * H / W, Y = d => dot(d, u) / dot(d, f) / k; return [X(b) - X(n), Y(b) - Y(n), v, f]; },
    cam(C, s) { const m = C.m_, a = s.t * (C.M_ ? .03 : .10), o = [C.off[0] * Math.cos(a) - C.off[2] * Math.sin(a), C.off[1], C.off[0] * Math.sin(a) + C.off[2] * Math.cos(a)], p = above(add(m.p, o)); if (C.M_) { const [, , v, f] = this.pair(C, p); return look(p, add(p, f), v, 0, 0); } const g = norm(sub(C.at(), p)), h = norm(sub(add(m.p, [0, 3.6, 0]), p)); look(p, add(p, norm(add(mul(h, .90), mul(g, .10)))), tall() ? 66 : 50, tall() ? 0 : -.16, 0); } },
  /* 海や地面に落ちる瞬間を、岸の高さから */
  sea: { dur: 3.0, rate: u => u < .30 ? .8 : u < .52 ? .45 : .8, stay: true,
    start(C) {
      if (!C.hitT) return false; const H = C.hitAt, L = [], k = C.o.ward ? 1.7 : 1, before = pathAt(C, C.hitT - .9); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, R = (i % 2 ? 105 : 150) * k, p = [H[0] + Math.cos(a) * R, 0, H[2] + Math.sin(a) * R], y = groundAt(p[0], p[2]); if (y > H[1] + 70) continue; p[1] = Math.max(y, 0) + (y > .5 ? 5 : 7); L.push(p); }
      C.p = choose(L, [add(H, [0, 8, 0]), before], p => (groundAt(p[0], p[2]) > .5 ? .5 : 0)); if (!C.p) return false; C.leap(C.hitT - 1.0); /* 低い所の家と木は上から見る用の簡単な形なので、この場面では隠す */ if (world.town) world.town.group.visible = false; return true;
    },
    cam(C, s) {                               // 落ちてくる間は機体に寄り、ぶつかったら引いて水柱の全体を見せる
      const H = C.hitAt, Q = C.g2 && !C.g2.crashed ? C.g2.pos : H, k = C.hit2 ? smooth((s.t - C.hit2) / .9) : 0, d = len(sub(H, C.p)), D = len(sub(Q, C.p)), near = clamp(1 - (Q[1] - H[1]) / 60, 0, 1), at = C.hit2 ? add(H, [0, lerp(3, d * .15, k), 0]) : add(mul(Q, 1 - .35 * near), mul(add(H, [0, 5, 0]), .35 * near));
      if (!C.hit2) C.f0 = lens(D, C.size, tall() ? .40 : lerp(.21, .28, s.u)); look(C.p, at, C.hit2 ? lerp(C.f0 || 30, lens(d, d * .46, .62, 14, 60), k) : C.f0, 0, C.hit2 ? 0 : .10); } },
  /* 自分から地面へ突っ込んだ時。燃えている所を、少し離れて見る */
  site: { dur: 4.0, rate: () => .9, stay: true,
    start(C) { const H = C.hitAt = C.o.pos; C.hit2 = .01; const L = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, R = i % 2 ? 110 : 160, p = [H[0] + Math.cos(a) * R, 0, H[2] + Math.sin(a) * R]; p[1] = Math.max(0, groundAt(p[0], p[2])) + 16; if (p[1] < H[1] + 120) L.push(p); } C.p = choose(L, [add(H, [0, 10, 0])]) || add(H, [70, 60, 70]); if (world.town) world.town.group.visible = false; return true; },
    cam(C, s) { SHOTS.sea.cam(C, s); } },
  /* ゆっくり回りながら見る。動きを抑える設定の時は、これだけ */
  orbit: { dur: 2.4, rate: () => .9,
    start(C) { C.a0 = Math.atan2(SUN.z, SUN.x) + rand(-.7, .7); return true; },
    cam(C, s) { const a = C.a0 + s.t * .16, R = C.size * 2.3 + 8, p = above(add(C.at(), [Math.cos(a) * R, R * .26, Math.sin(a) * R]), 5); look(p, C.at(), lens(len(sub(p, C.at())), C.size, tall() ? .66 : .56, 16, 66)); } }
};

/* ---------- 始める ---------- */
function open(o, lost, ace) {
  const h = o.hitBy, C = { o, c: craft[o.slot], W: o.wreck, why: o.wreck?.why || o.why, by: h && h.by !== o ? h.by : null, how: h?.how, size: sizeOf(o), T: 0, g: { ...o }, trail: [], steps: 0, hitT: 0,
    at: () => C.g2 ? C.g2.pos : vis(o).pos, piece: () => WRECK.pieces.filter(q => q.c === C.c && !q.dead && q.k !== 'flap').sort((a, b) => (b.k[0] === 'w') - (a.k[0] === 'w') || b.t - a.t)[0], men: () => BAIL.men.filter(m => m.o === o && m.stage !== 'wait'), seat: () => BAIL.seatAt(o) || vis(o).pos, two: !!craft[o.slot].look.eye2 && o.wreck?.why !== 'pilot', eject: () => BAIL.go(o),
    /* 落下の途中 T 秒の姿まで飛ばす。ここからは写しの機体を見せる */
    leap(T) { const L = C.trail, i = clamp(Math.floor(T * 30), 0, L.length - 1), q = L[i]; C.g2 = { ...o, ...q, ghost: 1, crashed: false, sunk: false, nose: q.f }; C.T = i / 30; if (C.W) { C.W.o = C.g2; C.W.at.length = 0; } o.sunk = true; bits = []; showPlane(o.slot, C.g2, 0, true); WRECK.trailOf(C.W, t => pathAt(C, C.T - t)); } };
  if (!o.sunk) foresee(C, 260); K.C = C; K.age = 0; K.on = true; K.hold = false; K.lost = !!lost; K.full = !lost; K.t = 0; K.i = -1; K.hint = 0; K.list = o.sunk ? [lead(.12), ['site', lost ? 2.6 : 0]] : ace && !calm.matches ? brief(C) : lost ? [lead(.10), [pickOne([['bail', BAIL.may(o) ? 3 : 0], ['pass', 1.5], ['chase', 1]], [])[0], 2.75]] : calm.matches ? [['orbit', 4.6]] : story(C); if (K.full && fight.over) overT = 0; next();
}
const lead = d => ['', d];                    // 自分の画面のまま、ゆっくりにするだけの時間
function pickOne(P, used) { let sum = 0; const L = P.filter(([k, w]) => w > 0 && !used.includes(k)).map(([k, w]) => { w *= K.past.includes(k) ? .35 : 1; sum += w; return [k, w]; }); let r = Math.random() * sum; for (const [k, w] of L) if ((r -= w) <= 0) return [k, 0]; return L.length ? [L[0][0], 0] : ['orbit', 0]; }
/* 場合に合わせて、最初・次・最後のカットを選ぶ */
function story(C) {
  if (K.want) { if (K.want.includes('bail') && C.o.wreck) C.o.wreck.jumpAt = 0; return [lead(.2), ...K.want.map(k => [k, 0])]; }      // 試験で順番を決める時
  const { o, why } = C, mine = o === fight.me, jump = BAIL.may(o), burning = ['engine', 'fire', 'pilot'].includes(why) && !o.ward, low = o.pos[1] - o.ground < 5200, used = [], A = pickOne([['shoulder', C.by && C.by !== fight.me && mine ? 1.2 : 3.4], ['lens', 1.3], ['chase', 1.5], ['pass', mine ? 2 : 1.2]], used); used.push(A[0]);
  if (!BAIL.seated(o)) { const B = pickOne([['pass', 2], ['chase', 1.2]], used); used.push(B[0]); return [lead(.26), A, B, pickOne([['wing', 2.4], ['sea', low ? 2 : 0], ['orbit', 1.4]], used)]; }      // 大きな機体は、火が回ってから翼が折れる
  const B = pickOne([['wing', WRECK.pieces.some(q => q.c === C.c) ? 2.8 : 0], ['bail', jump ? mine ? 5 : 2.6 : 0], ['mount', burning ? 2.2 : 0], ['pass', 1.4], ['chase', .9]], used); used.push(B[0]); const Z = pickOne([['sea', low ? 2.1 : 0], ['chute', jump ? B[0] === 'bail' ? 2.4 : 1.3 : 0], ['wing', WRECK.pieces.some(q => q.c === C.c) ? 1.2 : 0], ['orbit', .5], ['lens', .7]], used); K.past = [A[0], B[0], Z[0]]; if (used.includes('bail')) o.wreck.jumpAt = 0; return [lead(mine ? .12 : .26), A, B, Z];
}
/* 連続出撃のエース。札が出るまでの3.4秒に収める */
function brief(C) { const A = pickOne([['shoulder', 3.4], ['lens', 1.2], ['chase', 1.2]], []), B = pickOne([['wing', WRECK.pieces.some(q => q.c === C.c) ? 2.4 : 0], ['bail', BAIL.may(C.o) ? 2 : 0], ['pass', 1.4], ['chase', .8]], [A[0]]); K.past = [A[0], B[0]]; if (B[0] === 'bail') C.o.wreck.jumpAt = 0; return [lead(.2), [A[0], 1.5], [B[0], 1.55]]; }
function next() {
  const C = K.C; for (;;) {
    if (++K.i >= K.list.length) return close(); partClouds(); const [k, d] = K.list[K.i]; K.t = 0; K.S = null; if (!k) { K.dur = d; return; } let S = SHOTS[k], name = k; if (!S.start(C)) { S = null; for (const q of ['pass', 'lens', 'chase', 'orbit']) if (!K.list.some(l => l[0] === q) && SHOTS[q].start(C)) { S = SHOTS[q]; name = q; K.list[K.i][0] = q; break; } } if (!S) { S = SHOTS.orbit; S.start(C); name = 'orbit'; } K.S = S; K.kind = name; K.dur = d || S.dur + (C.two && S.two || 0); post.cut(); return;
  }
}
function close() {
  { const W = K.C?.W, o = K.C?.o; if (W && W.jump && !W.jumpAt && !o.sunk && !BAIL.of(o)) W.jumpAt = W.t + .1; }      // 脱出のカットを待たせたまま飛ばされた時も、操縦者は出す
  const S = K.S; if (!(S && S.stay) && world.town) world.town.group.visible = true; K.on = false; if (fight.over) { K.hold = !!(S && S.stay); overT = Math.max(overT, 99); } else { K.hold = false; const c = K.C; if (c.g2 && c.W) c.W.o = c.o; view.fov = wideFov(60); moveCamera(0, true); post.cut(); } }
function stop() { PIP.hide(); if (world?.town) world.town.group.visible = true; K.on = K.hold = false; K.C = null; K.S = null; K.nudge = K.push = 0; }
/* 途中でやめる。押しっぱなしの射撃では飛ばさない */
function skip(e) { if (!K.on || !K.full || mode !== 'fight' || paused) return false; const fire = e.type === 'keydown' && KEYS[e.code]; if (e.repeat || K.age < (fire ? 1.3 : .7)) return true; K.i = K.list.length; K.S = K.S && K.S.stay && K.t > .6 ? K.S : null; close(); return true; }

/* ---------- 毎フレーム ---------- */
/* 今の時間の速さ。null なら口を出さない */
const rate = () => K.on ? !K.S ? calm.matches ? 1 : .24 : calm.matches ? 1 : Math.max(K.lost ? .5 : 0, K.S.rate(K.t / K.dur, K.i <= 1, K.C)) : K.nudge > 0 ? K.nudge > .15 ? .35 : lerp(1, .35, K.nudge / .15) : null;
/* 時間を飛ばした後の写しの機体を進めて、機体の網をそこへ置く。火や煙を出す前に呼ぶ */
function ghost(sim) {
  const C = K.C; if (!C || !(K.on || K.hold)) return; C.T += sim; const g = C.g2; if (!g) return; if (g.crashed) { craft[g.slot].root.visible = false; return; }
  C.acc = (C.acc || 0) + sim; while (C.acc >= STEP && !g.crashed) { C.acc -= STEP; tumble(g, STEP); } showPlane(g.slot, g, 0, true); if (g.crashed) { C.hit2 = K.t || .01; WRECK.impact(g); g.sunk = true; craft[g.slot].root.visible = false; }
}
function tick(dt, sim) {
  K.age = K.on ? (K.age || 0) + dt : 0; K.nudge = Math.max(0, K.nudge - dt); K.push = Math.max(0, K.push - dt); K.sim = sim; if (!K.C) return; const C = K.C; if (!C.hitT && !C.o.sunk && K.age > .04) foresee(C, few ? 160 : 260); if (!K.on && !K.hold) return;
  document.body.classList.toggle('cine', K.on && K.i > 0);
  if (!K.on) { K.t += dt; return; } K.t += dt; if (K.t >= K.dur) next();
}
/* moveCamera の代わり。true を返したら、そちらは何もしない */
function camera_(dt, snap) { if (!(K.on || K.hold) || !K.S || !K.C) return false; cam.pit = 0; view.shake = calm.matches ? 0 : Math.max(0, view.shake - dt * 2.2); K.S.cam(K.C, { t: K.t, u: K.t / K.dur, dt, sim: K.sim || 0 }); K.far = len(sub(view.pos, K.C.at())) > 60; partClouds(K.C.at()); return true; }
/* カメラを決めた後。場面の間は日差しの影を落ちる機体に合わせる。途中の撃墜では、一瞬ゆっくりにして少し寄る */
function after() { if ((K.on || K.hold) && K.S && K.C) return light(K.C.at()); if (K.push <= 0 || calm.matches) return; const k = smooth(K.push / .35) * smooth((.75 - K.push) / .12 + .2); camera.fov *= 1 - .09 * k; camera.updateProjectionMatrix(); }
/* 機体が落ちた時に、壊れ方が決まった後で呼ばれる */
function fell(o) {
  const w = fight, me = w.me; if (w.play || w.drill || mode !== 'fight') return; const ace = w.run && o.ace, by = o.hitBy;
  if (w.over && w.over.t < w.limit) { if (K.on && K.full) return; const v = w.over; if (!w.team && !v.both && o !== (v.win ? w.foe : me)) return; return open(o); }
  if (w.over) return; if (o === me) return open(o, true); if (ace && !w.them.some(q => q.alive)) return open(o, false, true);
  if (by?.by === me && !K.on && !calm.matches) { K.nudge = .45; K.push = .75; PIP.show(o); }
}
function hud() {
  if (!fight.run) { const x = CX, y = CY; CY = H * (tall() ? .40 : .46) + Math.max(128, gaugeR() * .86); CX = W / 2; if (K.i > 0) drawPops(); CX = x; CY = y; }
  if (fight.run && !fight.over) { const x = CX, y = CY; CY = H * (tall() ? .70 : .52) + Math.max(112, gaugeR() * .72); CX = tall() ? W / 2 : Math.max(130, W * .13); drawRun(); CX = x; CY = y; }      // 点の札は、相手に重ならない所へ
  if (K.full && K.age > .9 && K.i > 0) { const a = clamp((K.age - .9) / .4, 0, 1) * .8; g.globalAlpha = a; text(touch ? $t('killcam_1') : $t('killcam_2'), W - 18, H - H * .095 / 2, W < 520 ? 14 : 15, { a: 'right', f: KR, w: 700, c: '#fff', h: .4 }); g.globalAlpha = 1; } }
addEventListener('keydown', e => { if (K.on && K.full && e.code !== 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey && skip(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
addEventListener('pointerdown', e => { if (K.on && K.full && !e.target.closest?.('#top') && skip(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

return { K, SHOTS, fell, rate, ghost, tick, cam: camera_, after, hud, stop, open, get on() { return K.on; }, get far() { return (K.on || K.hold) && K.far; } };      // far: 望遠で追っている間。動きのぶれを掛けると、追っている機体までぼける
})();
