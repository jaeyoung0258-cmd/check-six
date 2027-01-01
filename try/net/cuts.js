'use strict';
/* ==================================================================
   비행 일지 の短い場面。どれもゲームの中で、その場の機体、塗装、弾の跡のまま描く(作り置きの動画は使わない)
   CUTS.play(名前, w, 終わったら)   1つを始める。押せばその場で終わる。1度見た物は、次からは出ない(SCENE が決める)
     title  自機が題の I になり、その真後ろ(6時)に덕수が付く。3秒
     one    덕수 が隣へ来て、指を1本立てる。5秒
     left   いつも덕수がいた左を見る。3秒
     sea    그が落ちた海を、終わりまで映す。7秒
     fox    선생님の야크が、操縦席が見えるほど近くを並び、こちらを見て、撃たずに雲へ降りる。6秒
   場面の間、機体は決めた所を飛ぶ(w.play.ride の hold と by)。終われば、始まる前の速さと向きのまま操縦を返す
   場面 = { T 長さ, cam(t, dt) カメラ, step(t, dt) 毎コマ, end() 片付け }
   ================================================================== */
const CUTS = (() => {
const { lim, soft } = LEAF, out = t => 1 - (1 - lim(t, 0, 1)) ** 3, both = t => { t = lim(t, 0, 1); return t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; };
const level = o => { const f = horiz(o.f); return [f, cross(f, UP)]; }, near = (me, [x, y, z]) => { const [f, r] = level(me); return add(vis(me).pos, add(mul(f, x), add(mul(r, z), [0, y, 0]))); };
/* 場面の間、まっすぐ飛ばせておく。返す物を呼ぶと、始まる前の姿勢に戻る */
function hold(o) { const was = { f: o.f, u: o.u, cu: o.cu, nose: o.nose, V: o.V, n: o.n, w: o.w, aoa: o.aoa, thr: o.thr, rail: o.rail, job: o.job }; o.rail = { k: 'hold', t: 0, f: norm(add(horiz(o.f), [0, lim(o.f[1], -.12, .12), 0])), from: o.f, u: o.u, V: o.V, was }; return () => { if (!o.alive) return; Object.assign(o, was, { rail: null }); showPlane(o.slot, o, 0, true); }; }

/* ---------- 題 ---------- */
function title(w) {
  const me = w.me, m = w.chap?.mate, back = hold(me), [f] = level(me), V0 = { p: view.pos, f: view.f, u: view.u, fov: view.fov, cx: CX, cy: CY }, rel0 = sub(view.pos, vis(me).pos), C = W < H * .85 ? COVER.tall : COVER.wide, fov = LANE.fov, tan = Math.tan(fov * PI / 360), k = Math.min(W / C.w, H / C.h) * 1.04, D = H * me.p.len / (C.len * k * 2 * tan), px = d => 2 * d * tan / H, low = D + 1.7, B = { r: cross(f, UP), up: f, fwd: [0, -1, 0] }, at0 = m && rail_(w, m, () => [-(C.foe * k * px(D * 1.22)), -(D * .22), 0], .85), IN = .55, OUT = .45, T = 3.1, x0 = W / 2, y0 = C === COVER.tall ? C.y * k : H * .44;
  return {
    T, cam(t) {
      const a = both(t / IN), b = both((t - T + OUT) / OUT), e = lim(a - b, 0, 1), P = vis(me).pos, top = add(P, [0, D, 0]); view.look = 0; view.shake = 0; cam.pit = 0; CX = lerp(V0.cx, x0, e); CY = lerp(V0.cy, y0, e);
      const p = lift(add(P, rel0), top, P, e), F = swing(V0.f, B.fwd, e), U = norm(add(mul(V0.u, 1 - e), mul(f, e))); view.f = F; view.u = flat(U, F); view.fov = lerp(V0.fov, fov, e); aimCamera(p, F, view.u, view.fov, true);
      const s = out((t - IN * .55) / .55), q = both((t - T + OUT) / OUT), at = (x, y) => add(P, add([0, -1.7, 0], add(mul(B.r, x * px(low)), mul(B.up, y * px(low))))), wide = W * .7; if (s <= 0 || q >= .98) return hideTitle(); layTitle(C, k, at, px(low), { ...B, slide: (1 - s) * wide + q * wide });
    },
    end() { hideTitle(); back(); if (at0) at0(); if (m?.alive) { m.job = 'wing'; part(w, m); } view.f = V0.f; view.u = V0.u; view.fov = V0.fov; moveCamera(0, true); }
  };
}
/* 題の間は真後ろに付いているので、終わったら横へ開かせる。離れるまでは道筋に乗せておく。すぐ放すと、自機が引いた時に背中へぶつかる */
function part(w, m) { const P = sub(m.pos, w.me.pos), [f, r] = level(w.me); m.rail = { k: 'beside', t: 0, T: .9, end: 1.15, from: [dot(P, f), P[1], dot(P, r)], at: () => [-40, 6, dot(P, r) > 3 ? 30 : -30] }; }
/* 自機の周りを、弧を描いて持ち上がる */
function lift(a, b, c, e) { const p = sub(a, c), q = sub(b, c), P = len(p), Q = len(q); return add(c, mul(swing(mul(p, 1 / P), mul(q, 1 / Q), e), lerp(P, Q, e))); }
/* 自機から見た [前, 上, 右] の所へ、T 秒で寄せて、付いて行かせる */
function rail_(w, o, at, T) { const me = w.me, P = sub(o.pos, me.pos), [f, r] = level(me), a = [dot(P, f), P[1], dot(P, r)], far = Math.hypot(...a) > 260 || o.sunk || o.job === 'park', from = far ? [-150, -30, a[2] > 0 ? 46 : -46] : a; if (far) { o.sunk = false; o.job = 'wing'; } o.rail = { k: 'beside', t: 0, T, from, at }; o.V = me.V; if (far) { o.pos = add(me.pos, add(mul(f, from[0]), add(mul(r, from[2]), [0, from[1], 0]))); o.f = o.nose = f; o.u = o.cu = UP; showPlane(o.slot, o, 0, true); trails[o.slot] = []; } return () => { o.rail = null; }; }

/* ---------- 덕수 の手振り ---------- */
/* 操縦者。原点は目の所、前は +x。手は、5本の指を1本ずつ動かせる */
const TONE = { skin: [.47, .29, .19], cap: [.085, .045, .024], cap2: [.055, .030, .018], suit: [.105, .108, .055], vest: [.62, .30, .030], scarf: [.62, .61, .56], strap: [.30, .28, .19], dark: [.012, .012, .014], glass: [.030, .042, .046], rim: [.16, .14, .11], lip: [.26, .11, .08] };
/* 北の操縦者。茶の革の服 */
/* 3권 の操縦者。緑の飛行服と手袋。頭は機体に作り付けの物(ヘルメット)を使う */
const JET = { skin: [.135, .150, .100], suit: [.085, .105, .060], vest: [.060, .066, .048], scarf: [.085, .105, .060], strap: [.045, .048, .040] };
const RED = { cap: [.052, .030, .018], cap2: [.034, .020, .013], suit: [.088, .050, .028], vest: [.088, .050, .028], scarf: [.20, .19, .17], strap: [.060, .036, .022] };
let man = null; const men = {};
function crew(kind = 'us') {
  if (men[kind]) { if (man && man !== men[kind]) man.G.visible = false; return man = men[kind]; } if (man) man.G.visible = false; const mat = airy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 }), { key: 'man' }), G = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  const shine = airy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .07, metalness: .25, envMapIntensity: 1.4 }), { key: 'man' }), put = (L, to, mt = mat) => { for (const [g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1] of L) { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(col, i * 3); const h = g.clone(); h.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(h, mt); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; to.add(m); } };
  const S = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b), K = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 12), Q = (x, y, z) => new THREE.BoxGeometry(x, y, z), Y = (a, b, l) => new THREE.CylinderGeometry(a, b, l, 16), O = (r, t) => new THREE.TorusGeometry(r, t, 8, 24);
  const { skin, cap, cap2, suit, vest, scarf, strap, dark, glass, rim, lip } = kind === 'red' ? { ...TONE, ...RED } : kind === 'jet' ? { ...TONE, ...JET } : TONE;
  put([[S(1), skin, .022, -.016, 0, 0, 0, 0, .092, .118, .080], [S(1), skin, .050, -.078, 0, 0, 0, 0, .056, .046, .054], [S(1), cap, -.018, .016, 0, 0, 0, 0, .110, .122, .099], [S(1), cap, -.028, -.050, 0, 0, 0, 0, .080, .086, .092], [S(1), skin, .112, -.022, 0, 0, 0, 0, .017, .024, .014], [S(1), skin, .104, -.004, 0, 0, 0, 0, .012, .026, .010],
    ...[-1, 1].flatMap(s => [[Y(.040, .040, .030), cap2, -.010, -.022, s * .094, PI / 2], [K(.006, .090), cap2, .034, -.082, s * .072, .20, 0, .42]]), [K(.0042, .030), lip, .1015, -.068, 0, PI / 2], [Q(.014, .014, .030), rim, .104, .010, 0], [O(.108, .0095), cap2, -.018, .010, 0, PI / 2 - .04, 0, 0, 1.02, .94, 1]], head);
  /* 防風眼鏡。日の下を飛ぶので掛けている */
  put([-1, 1].flatMap(s => [[S(1), glass, .086, .008, s * .037, 0, s * .22, 0, .022, .027, .034]]), head, shine); put([-1, 1].map(s => [new THREE.TorusGeometry(.0315, .0066, 8, 20), rim, .095, .008, s * .037, 0, PI / 2 + s * .22, 0, 1, .82, 1]), head);
  for (const s of [-1, 1]) put([[S(.0042, 8, 6), lip, .0985, -.0635, s * .0215]], head);      // 口の端を少し上げる
  put([[O(.066, .030), scarf, -.026, -.158, 0, PI / 2, 0, 0, 1.1, 1, 1], [S(1), scarf, .040, -.186, 0, 0, 0, .5, .034, .030, .040], [S(1), suit, -.060, -.330, 0, 0, 0, 0, .125, .185, .205], [K(.10, .22), suit, -.07, -.48, 0], [K(.047, .16), vest, .052, -.305, .070, 0, 0, .12], [K(.047, .16), vest, .052, -.305, -.070, 0, 0, .12], [O(.074, .030), vest, -.030, -.205, 0, PI / 2 + .25], [Q(.012, .34, .038), strap, .098, -.33, .118, 0, 0, .10], [Q(.012, .34, .038), strap, .098, -.33, -.118, 0, 0, .10]], body);
  /* 手。掌は +z を向き、指は +y へ伸びる。指の付け根を原点に、折り曲げる */
  const hand = s => { const H_ = new THREE.Group(), F = []; put([[S(1), skin, 0, .044, 0, 0, 0, 0, .043, .050, .0175], [S(1), skin, s * .026, .030, .004, 0, 0, 0, .021, .034, .017], [K(.031, .05), suit, 0, -.052, 0], [O(.031, .008), suit, 0, -.012, 0, PI / 2]], H_); const at_ = [[s * .040, .030, .004, -s * .78, .034, .0112], [s * .030, .084, 0, -s * .12, .042, .0098], [s * .0105, .091, 0, -s * .03, .047, .0100], [-s * .0095, .088, 0, s * .06, .043, .0096], [-s * .0285, .078, 0, s * .17, .033, .0086]]; for (const [x, y, z, a, l, r] of at_) { const A = new THREE.Group(), B_ = new THREE.Group(); A.position.set(x, y, z); A.rotation.z = a; put([[K(r, l * .62), skin, 0, l * .40, 0]], A); B_.position.set(0, l * .84, 0); put([[K(r * .93, l * .55), skin, 0, l * .30, 0]], B_); A.add(B_); H_.add(A); F.push({ A, B: B_, a, k: 1, thumb: F.length === 0, s }); } return { g: H_, F }; };
  const arm = s => { const g = new THREE.Group(), h = hand(s); put([[K(.047, .20), suit, 0, -.155, 0]], h.g); h.g.scale.setScalar(1.28); g.add(h.g); return { g, ...h }; };
  G.add(body, head); const A = arm(1), Z = arm(-1); G.add(A.g, Z.g); scene.add(G); G.visible = false; return man = men[kind] = { G, body, head, hands: [A, Z] };
}
/* 指の曲げ。k: 0 握る 〜 1 伸ばす */
function bend(f, k) { const q = 1 - k; if (f.thumb) { f.A.rotation.set(q * .55, 0, f.a + f.s * q * 1.15); f.B.rotation.set(q * .8, 0, f.s * q * .5); } else { f.A.rotation.set(q * 1.62, 0, f.a * k); f.B.rotation.set(q * 1.70, 0, 0); } }
/* 機体の形に作り付けの操縦者。色の段(u)で見分けて、頭と、それ以外(消して crew の胴と腕に替える所)に分ける */
const SEWN = { p51: { u: { head: [.376, .397, .419], dark: .462, gone: [.333, .354, .440] }, neck: [.02, -.155] },
  kf21: { u: { head: [.266, .328, .234], dark: -1, gone: [.141, .203, .172] }, v: [.985, .995], neck: [-.05, -.17] },
  /* 丸ごと消して、crew の頭と胴に替える */
  yak9p: { all: [.182, .225], v: [.960, .975] } };
function split(c) {
  const K = c.kit, Q = SEWN[K.id]; if (!Q || K.sewn) return K.sewn; const mk_ = (g, ix, L) => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(ix.BYTES_PER_ELEMENT > 2 ? new Uint32Array(L) : new Uint16Array(L), 1)); return h; };
  if (Q.all) { const g = K.geo.main, uv = g.attributes.uv.array, ix = g.index.array, L = []; for (let i = 0; i < ix.length; i += 3) { const a = ix[i] * 2, u = uv[a] / 65535, v = uv[a + 1] / 65535; if (v > Q.v[0] && v < Q.v[1] && Q.all.some(q => Math.abs(u - q) < .005)) continue; L.push(ix[i], ix[i + 1], ix[i + 2]); } return K.sewn = { rest: mk_(g, ix, L) }; } const g = K.geo.main, p = g.attributes.position.array, uv = g.attributes.uv.array, ix = g.index.array, [ex, ey] = LOOK[K.id].eye, is = (i, L) => L.some(u => Math.abs(uv[i * 2] / 65535 - u) < .006) && uv[i * 2 + 1] / 65535 > (Q.v?.[0] ?? .775) && uv[i * 2 + 1] / 65535 < (Q.v?.[1] ?? .792), head = [], rest = [];
  for (let i = 0; i < ix.length; i += 3) { const a = ix[i], x = (p[a * 3] + p[ix[i + 1] * 3] + p[ix[i + 2] * 3]) / 3 - ex, y = (p[a * 3 + 1] + p[ix[i + 1] * 3 + 1] + p[ix[i + 2] * 3 + 1]) / 3 - ey, z = Math.abs(p[a * 3 + 2]), dark = is(a, [Q.u.dark]); const L = z < .14 && y > -.235 && x < .36 && (is(a, Q.u.head) || dark) ? head : (is(a, Q.u.gone) || is(a, Q.u.head) || dark) && x < .52 && y > -.50 && z < .36 ? null : rest; L?.push(a, ix[i + 1], ix[i + 2]); }
  const mk = L => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(ix.BYTES_PER_ELEMENT > 2 ? new Uint32Array(L) : new Uint16Array(L), 1)); return h; }; return K.sewn = { head: mk(head), rest: mk(rest), at: [ex + Q.neck[0], ey + Q.neck[1]] };
}
let sat = null;
/* 操縦席に座らせ、side(+1 右、-1 左)の窓の外へ顔と手を向ける。turn 顔  up 手  fingers 親指からの5本  wave 手を振る幅 */
function pose(m, side, { t = 0, turn = 1, up = 1, fingers = [0, 1, 0, 0, 0], wave = 0, nod = 0 } = {}) {
  const c = craft[m.slot], v = vis(m), M = crew(AIRCRAFT[m.type].side === 'red' ? 'red' : AIRCRAFT[m.type].engine === 'prop' ? 'us' : 'jet'), E = LOOK[m.type].eye; if (!c) return; if (sat?.c !== c) { rise(); const q = split(c); if (q && c.main && !q.head) { sat = { c, g: null, was: c.main.geometry }; c.main.geometry = q.rest; } else if (q && c.main) { const g = new THREE.Group(), h = new THREE.Mesh(q.head, c.main.material); g.position.set(...q.at, 0); h.position.set(-q.at[0], -q.at[1], 0); h.castShadow = h.receiveShadow = true; g.add(h); c.root.add(g); sat = { c, g, was: c.main.geometry }; c.main.geometry = q.rest; } else sat = { c, g: null }; }
  M.G.visible = true; M.head.visible = !sat.g; const H_ = sat.g || M.head; M.G.position.fromArray(local(v, [E[0], E[1], 0])); orient(M.G, v.n, v.u, v.r); H_.rotation.order = 'YZX'; H_.rotation.set(0, -side * (turn * 1.18 + Math.sin(t * 1.1) * .03), -.05 * turn + nod + .02 * Math.sin(t * 2.2)); M.body.rotation.set(0, -side * turn * .34, 0);
  const [h, off] = M.hands; off.g.visible = false; const sw = Math.sin(t * 9) * wave; h.g.position.set(.262 + sw * .05, lerp(-.52, -.085, up), side * .190); h.g.rotation.set(0, side > 0 ? 0 : PI, -side * .10 + sw * .55 + Math.sin(t * 3) * .02); h.F.forEach((f, j) => { f.k += (fingers[j] - f.k) * .30; bend(f, f.k); });
}
function rise() { if (man) man.G.visible = false; if (!sat) return; sat.g?.removeFromParent(); if (sat.was) sat.c.main.geometry = sat.was; sat = null; }
function one(w) {
  const me = w.me, m = w.chap.mate, s = sunSide(me.f) >= 0 ? -1 : 1, back = hold(me), E = LOOK[m.type].eye, A = 1.9, T = 5, far = 13.1; let shot_ = 0, seen_ = 0; m.sunk = false; const free = rail_(w, m, t => [1.7 + Math.sin(t * .9) * .18, .55 + Math.sin(t * 1.3) * .16, s * (far + Math.sin(t * .7) * .22)], 1.4);
  const side = -s;                              // 덕수 から見て、自分のいる側
  return {
    T, step(t) { const on = t > A + .75; pose(m, side, { t, turn: both((t - .8) / .5), up: both((t - A - .35) / .4), fingers: [0, on ? 1 : 0, 0, 0, 0], nod: -.16 * Math.sin(LEAF.lim((t - A - 1.75) / .55, 0, 1) * PI) }); if (on && !seen_) { seen_ = 1; SCENE.tick?.(); } },
    cam(t) {
      cam.pit = 0; view.look = 0; view.shake = 0; CX = W / 2; CY = H * .5; const wob = [Math.sin(t * 1.7) * .02, Math.sin(t * 2.3 + 1) * .018, 0], v = vis(m), jet = me.p.engine !== 'prop', E1 = LOOK[me.type].eye;
      if (t < A) { const e = soft(t / A), p = jet ? near(me, [E1[0] - 2.6 + e * .5, E1[1] + 1.55 - e * .2, -s * (2.3 - e * .4)]) : near(me, [-4.4 + e * .7, 2.35 - e * .25, -s * (2.0 - e * .5)]), q = jet ? near(me, [E1[0] + 1.2, E1[1] + .1, s * 9.5]) : near(me, [.9, .15, s * 9.5]), F = norm(sub(q, p)), fov = wideFov(43 - e * 3); view.f = F; view.u = UP; view.fov = fov; aimCamera(add(p, wob), F, UP, fov, true); if (!shot_ && t > A * .74) { shot_ = 1; SCENE.S.snap = 1; } return; }
      const e = soft((t - A) / (T - A)), p = local(v, [E[0] + 1.75 - e * .5, E[1] + .60 - e * .1, side * (6.6 - e * .5)]), big = m.p.engine !== 'prop', q = local(v, [E[0] + (big ? .20 : .10), E[1] - (big ? .04 : .12), 0]), F = norm(sub(q, p)), fov = wideFov(big ? 13.5 : 18.5); view.f = F; view.u = UP; view.fov = fov; aimCamera(add(p, mul(wob, .4)), F, UP, fov, true);
    },
    end() { rise(); free(); back(); }
  };
}
/* 선생님。隣へ来て、こちらを見る。撃たない。雲へ降りていく */
function fox(w) {
  const me = w.me, o = w.them[0], s = sunSide(me.f) >= 0 ? -1 : 1, back = hold(me), E = LOOK[o.type].eye, T = 6.6, A = 1.9, B = 4.7, side = -s, off_ = t => both((t - B) / 2.1); let snap_ = 0; o.sunk = false; o.trigger = false;
  const free = rail_(w, o, t => { const k = off_(t); return [1.5 + Math.sin(t * .9) * .18 + k * 16, .4 + Math.sin(t * 1.3) * .15 - k * k * 52, s * (12.6 + Math.sin(t * .7) * .2 + k * 34)]; }, 1.6);
  return {
    T, step(t) { pose(o, side, { t, turn: both((t - 2.25) / .5) * (1 - both((t - 4.15) / .5)), up: 0, fingers: [0, 0, 0, 0, 0] }); },
    cam(t) {
      cam.pit = 0; view.look = 0; view.shake = 0; CX = W / 2; CY = H * .5; const wob = [Math.sin(t * 1.7) * .02, Math.sin(t * 2.3 + 1) * .018, 0], v = vis(o); let p, q, fov;
      if (t < A) { const e = soft(t / A); p = near(me, [-2.9 + e * .6, 2.35 - e * .2, -s * (2.5 - e * .5)]); q = near(me, [.6, .15, s * 9.5]); fov = 46 - e * 3; }
      else if (t < B) { const e = soft((t - A) / (B - A)); p = local(v, [E[0] + 1.9 - e * .5, E[1] + .55 - e * .1, side * (6.2 - e * .5)]); q = local(v, [E[0] + .10, E[1] - .10, 0]); fov = 15.5; if (!snap_ && t > 3.4) { snap_ = 1; SCENE.S.snap = 1; } }
      else { const e = soft((t - B) / (T - B)); p = near(me, [-13.5, 3.4, -s * 3.4]); q = add(mul(near(me, [6, .2, s * 6]), 1 - e * .8), mul(v.pos, e * .8)); fov = 54; }
      const F = norm(sub(q, p)); view.f = F; view.u = UP; view.fov = wideFov(fov); aimCamera(add(p, mul(wob, t < A || t > B ? 1 : .4)), F, UP, view.fov, true);
    },
    end() { rise(); free(); back(); view.f = me.f; view.u = UP; view.fov = wideFov(60); moveCamera(0, true); post.cut(); }
  };
}
/* 5장。いつも덕수がいた左を見る。だれもいない。3秒 */
function left(w) {
  const me = w.me, back = hold(me); let snap_ = 0; return {
    T: 3.3, step() {}, cam(t) { const e = soft(t / 3.3), p = near(me, [-2.5 + e * .3, 1.80 - e * .1, 2.1 - e * .2]), q = near(me, [.5, 2.0, -9.5]), F = norm(sub(q, p)); cam.pit = 0; view.look = 0; view.shake = 0; CX = W / 2; CY = H * .5; p[1] = Math.max(p[1], groundAt(p[0], p[2]) + 2); view.f = F; view.u = UP; view.fov = wideFov(47 - e * 3); aimCamera(add(p, [Math.sin(t * 1.7) * .02, Math.sin(t * 2.3) * .02, 0]), F, UP, view.fov, true); if (!snap_ && t > 1.7) { snap_ = 1; SCENE.S.snap = 1; } },
    end() { back(); view.f = me.f; view.u = UP; view.fov = wideFov(60); moveCamera(0, true); post.cut(); }
  };
}
/* 6장。그が落ちた海を、終わりまで映す。6〜7秒 */
function sea(w) {
  const me = w.me, o = w.them[0], back = hold(me), [f0] = level(me), wet = p => [0, 110, 230].every(R => Array.from({ length: R ? 8 : 1 }, (_, i) => groundAt(p[0] + Math.cos(i * PI / 4) * R, p[2] + Math.sin(i * PI / 4) * R)).every(y => y < .3));
  /* 落ちる所。先に落としてみて、まわりが海の所を選ぶ */
  const fall = (P, f) => { const r = cross(f, UP), q = { ...o, sunk: false, rail: { k: 'fall', t: 0 }, alive: true, hp: 60, fire: 0, smoke_: 0, trigger: false, crashed: false, fall: .3, spin: .9, w: .4, pos: [P[0], 215, P[2]], V: 96 }; q.f = q.nose = norm(add(mul(f, .85), add(mul(r, .3), [0, -.34, 0]))); q.u = q.cu = flat(norm(add(UP, mul(r, .5))), q.f); const s = { ...q }; let n = 0; for (; n < 480 && !s.crashed; n++) tumble(s, 1 / 60); return { q, f, r, at: [s.pos[0], 0, s.pos[2]], hit: n / 60 }; };
  let L = null, spill = 0; for (let k = 0; k < 40 && !L; k++) { const f = spin(f0, UP, (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .32), q = fall(k < 32 ? add(me.pos, mul(f, 500 + 160 * (k / 8 | 0))) : [[11500, 0, -6500], [11300, 0, -5200]][k % 2], f); if (wet(q.at)) L = q; } L = L || fall([11500, 0, -6500], f0); Object.assign(o, L.q); showPlane(o.slot, o, 0, true); trails[o.slot] = []; soot[o.slot] = [];
  const { at, hit, f, r } = L, T = Math.min(8.4, hit + 4.2), P = add(at, add(mul(r, 104), add(mul(f, -70), [0, 21, 0]))); let snap_ = 0; return {
    T, step(t, dt) { if (o.sunk) return; spill += dt; for (; spill > .015; spill -= .015) bit({ p: add(local(vis(o), [1.2, .2, 0]), [Math.random() - .5, Math.random() - .5, Math.random() - .5]), v: mul(o.f, o.V * .12), r: .8, grow: 3.4, life: 2.4, col: [.16, .155, .15], a: .34, drag: 1.1 }); }, cam(t) { const v = o.sunk ? at : vis(o).pos || o.pos, k = soft((t - hit + .3) / 1.1), q_ = add(mul(v, 1 - k), mul(add(at, [0, 4, 0]), k)), p = add(P, add(mul(r, -t * 1.6), [0, t * .35, 0])), F = norm(sub(q_, p)); cam.pit = 0; view.look = 0; view.shake = Math.max(0, view.shake - .02); CX = W / 2; CY = H * .5; view.f = F; view.u = UP; view.fov = wideFov(46 - soft(t / T) * 6); aimCamera(p, F, UP, view.fov, true); if (!snap_ && t > hit + 2.4) { snap_ = 1; SCENE.S.snap = 1; } },
    end() { o.sunk = true; o.alive = false; o.hp = 0; o.popped = 1; o.crashed = true; o.rail = null; back(); view.f = me.f; view.u = UP; view.fov = wideFov(60); moveCamera(0, true); post.cut(); }
  };
}
/* 水柱。火は出ない */
function column(p, f) {
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, r = Math.random() * 3; bit({ p: [p[0] + Math.cos(a) * r, .5, p[2] + Math.sin(a) * r], v: [f[0] * 7 + Math.cos(a) * 4 * Math.random(), 13 + 24 * Math.random(), f[2] * 7 + Math.sin(a) * 4 * Math.random()], r: 1.4 + Math.random(), grow: 5 + 4 * Math.random(), life: 1.9 + 1.4 * Math.random(), col: [.74, .78, .80], a: .8, fall: 11, drag: .35 }); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28, s = 10 + 12 * Math.random(); bit({ p: [p[0], .4, p[2]], v: [Math.cos(a) * s + f[0] * 5, 5 + 8 * Math.random(), Math.sin(a) * s + f[2] * 5], r: 1.2, grow: 5, life: 1.5 + .8 * Math.random(), col: [.78, .82, .84], a: .7, fall: 13, drag: .4 }); } if (typeof snd === 'function') snd('splash', { at: p, v: 1.2 });
}
/* 7장。雲を抜けて降り、미루나무 が1本倒れるのを見る。6秒 */
function tree(w) {
  const me = w.me, back = hold(me), T7 = LEAVES.TREE7, [x, z] = T7.at, y = Math.max(0, groundAt(x, z)), A = 2.0, T = 6.6, B = 3.0; let snap_ = 0, dusty = 0; return {
    T, step(t, dt) { const k = lim((t - B) / 1.75, 0, 1); T7.lean(k ** 2.6); if (k >= 1 && !dusty) { dusty = 1; view.shake = .35; if (typeof sndBoom === 'function') sndBoom([x, y, z], .28); for (let i = 0; i < 26; i++) bit({ p: [x - Math.cos(.5) * (2 + i * .55), y + .3, z + Math.sin(.5) * (2 + i * .55)], v: [(Math.random() - .5) * 5, 1 + 2.6 * Math.random(), (Math.random() - .5) * 5], r: .8, grow: 3.4, life: 1.4 + Math.random(), col: [.44, .37, .27], a: .5, drag: 1.4 }); } },
    cam(t) {
      cam.pit = 0; view.look = 0; CX = W / 2; CY = H * .5; let p, q, fov;
      if (t < A) { const e = soft(t / A) ** 1.4; p = [x + lerp(900, 90, e), y + lerp(3300, 175, e), z + lerp(1250, 118, e)]; q = [x, y + 4, z]; fov = lerp(62, 40, e); } else { const e = soft((t - A) / (T - A)); p = [x + 27 - e * 2.5, y + 5.2 + e * .8, z + 33 - e * 3]; p[1] = Math.max(p[1], groundAt(p[0], p[2]) + 3); const k = lim((t - B) / 1.75, 0, 1) ** 2.6; q = [x - k * 3, y + lerp(8.2, 3.4, k), z]; fov = 42; }
      const F = norm(sub(q, p)); view.f = F; view.u = UP; view.fov = wideFov(fov); view.shake = Math.max(0, view.shake - .012); aimCamera(p, F, UP, view.fov, true); if (t >= A && t - .05 < A) post.cut(); if (!snap_ && t > 5.4) { snap_ = 1; SCENE.S.snap = 1; }
    },
    end() { T7.lean(1); back(); view.f = me.f; view.u = UP; view.fov = wideFov(60); moveCamera(0, true); post.cut(); }
  };
}
/* 다시 4장。最後の1機が、自分の後ろに付く。だれも知らせない。鉛筆の線が、途中で止まる。5秒 */
function quiet(w) {
  const me = w.me, o = w.them[2], back = hold(me); Object.assign(o, { sunk: false, alive: true, job: 'stalk', trigger: false, hp: 100, V: me.V + 40 }); o.rail = { k: 'stalk', t: 0 }; RAIL.stalk(o, w, .001, o.rail); showPlane(o.slot, o, 0, true); trails[o.slot] = []; let line = 0, snap_ = 0; return {
    T: 5.7, step(t) { if (t > 2.9 && !line) { line = 1; SCENE.pencil(); } }, cam(t) {
      const e = soft(t / 5.7), p = near(me, [16.5 - e * 2.6, 1.9 + e * .5, -5.4 + e * .7]), q = near(me, [-46, 5.2, 4.6]), F = norm(sub(q, p)); cam.pit = 0; view.look = 0; view.shake = 0; CX = W / 2; CY = H * .5; p[1] = Math.max(p[1], groundAt(p[0], p[2]) + 2); view.f = F; view.u = UP; view.fov = wideFov(40 - e * 4); aimCamera(add(p, [Math.sin(t * 1.9) * .03, Math.sin(t * 2.6) * .03, 0]), F, UP, view.fov, true); if (!snap_ && t > .4) { snap_ = 1; SCENE.S.snap = 1; } },
    end() { back(); o.rail = null; o.sunk = true; o.job = 'park'; view.f = me.f; view.u = UP; view.fov = wideFov(60); moveCamera(0, true); post.cut(); }
  };
}
/* 場面の間の道筋。hold まっすぐ  beside 自機の隣に、寄って来てから付いて行く */
const RAIL = {
  /* 力を失って落ちていく。海に着いたら水柱を立てて沈む */
  fall(o, w, dt, R) { if (R.done) return; tumble(o, dt); if (o.crashed) { o.crashed = false; o.sunk = true; R.done = 1; column([o.pos[0], 0, o.pos[2]], horiz(o.f)); } },
  /* 自機の真後ろへ、ゆっくり寄る */
  stalk(o, w, dt, R) { const me = w.me, [f, r] = level(me), k = soft(R.t / 4.6), P = add(me.pos, add(mul(f, lerp(-190, -47, k)), add(mul(r, lerp(20, 4, k)), [0, lerp(20, 7.5, k), 0]))), n = norm(sub(me.pos, P)); o.pos = P; o.f = o.nose = n; o.u = o.cu = flat(spin(UP, n, -.10 + .05 * Math.sin(R.t * 1.3)), n); Object.assign(o, { V: me.V, n: 1, w: 0, aoa: 0, stall: 0, thr: .8 }); },
  hold(o, w, dt, R) { const k = soft(R.t / .5), f = norm(add(mul(R.from, 1 - k), mul(R.f, k))); o.pos = mad(o.pos, f, R.V * dt); o.f = o.nose = f; o.u = o.cu = flat(norm(add(mul(R.u, 1 - k), mul(UP, k * 1.02))), f); o.V = R.V; o.n = 1; o.w = 0; o.aoa = 0; o.stall = 0; o.thr = .62; },
  beside(o, w, dt, R) { const [f, r] = level(w.me), k = both(R.t / R.T), q = R.at(R.t), s = R.from, L = [0, 1, 2].map(i => lerp(s[i], q[i], k)), v = R.was ? (L[2] - R.was) / dt : 0; R.was = L[2]; R.b = (R.b || 0) + (lim(v * .035, -.75, .75) - (R.b || 0)) * Math.min(1, dt * 7); const d = norm(add(w.me.f, mul(r, lim(v / Math.max(80, w.me.V), -.3, .3) * .6))); o.pos = add(w.me.pos, add(mul(f, L[0]), add(mul(r, L[2]), [0, L[1], 0]))); o.f = o.nose = d; o.u = o.cu = flat(spin(UP, d, R.b), d); o.V = w.me.V; o.n = 1; o.w = 0; o.aoa = 0; o.stall = 0; o.thr = .66; if (R.end && R.t >= R.end) o.rail = null; }
};
const ALL = { title, one, fox, left, sea, tree, quiet, kid: one };
function play(id, w, done) { const c = ALL[id](w); c.id = id; c.t = 0; c.done = done; for (const h of man?.hands || []) for (const f of h.F) f.k = 0; return c; }
return { play, hold, near, level, crew, pose, rise, both, out, lift, rail: rail_, RAIL, ALL };
})();
