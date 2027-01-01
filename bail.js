'use strict';
/* ==================================================================
   脱出。ジェットは天蓋が飛び、座席がロケットで抜けてから傘が開く。プロペラ機は操縦者が横へ転げ出て、落ちながら傘を開く
   二人乗りは後ろの席が先に出て、.4 秒後に前の席が反対側へ離れていく
   見た目だけで、勝ち負けには関わらない。落下傘は戦いが終わるまで空に残る
   ================================================================== */
const BAIL = (() => {
const men = [], KIT = {};
/* 色を付けた部品を1つの形にまとめる。L = [形, 色, x, y, z, rx, ry, rz] */
function fuse(L) {
  let nv = 0, ni = 0; for (const [g] of L) { nv += g.attributes.position.count; ni += g.index.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint16Array(ni), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1); let v = 0, w = 0;
  for (const [g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of L) { g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), one)); const n = g.attributes.position.count, a = g.index.array; P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); for (let i = 0; i < n; i++) C.set(col, (v + i) * 3); for (let i = 0; i < a.length; i++) I[w++] = a[i] + v; v += n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), ball = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b), pill = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8), rod = (a, b, l) => new THREE.CylinderGeometry(a, b, l, 8);
const DARKG = [.045, .048, .05], WEB = [.16, .17, .10], SKIN_ = [.50, .33, .24], BOOT = [.03, .03, .032];
/* 操縦者。原点は腰、前は +x。hang: 傘に吊られた姿勢、そうでなければ座った姿勢 */
function manShape(suit, hat, hang) {
  const L = [[pill(.155, .36), suit, 0, .30, 0], [box(.10, .34, .30), WEB, .12, .34, 0], [ball(.128), hat, .02, .72, 0], [box(.09, .075, .17), [.02, .022, .026], .108, .725, 0], [box(.07, .09, .10), [.10, .11, .10], .115, .645, 0], [box(.16, .30, .30), WEB, -.17, .30, 0]];
  for (const s of [1, -1]) {
    if (hang) L.push([pill(.052, .26), suit, .03, .62, s * .23, s * .22, 0, -.12], [pill(.045, .24), suit, .06, .90, s * .20, -s * .20, 0, -.10], [ball(.045, 8, 6), SKIN_, .07, 1.06, s * .17], [pill(.075, .30), suit, .07, -.20, s * .10, 0, 0, .38], [pill(.058, .32), suit, .08, -.58, s * .11, 0, 0, -.30], [box(.26, .10, .10), BOOT, .06, -.82, s * .11, 0, 0, -.35]);
    else L.push([pill(.052, .26), suit, .08, .40, s * .22, s * .12, 0, .55], [pill(.045, .22), suit, .26, .36, s * .15, s * .5, 0, 1.45], [ball(.045, 8, 6), SKIN_, .38, .40, s * .09], [pill(.075, .32), suit, .22, .03, s * .10, 0, 0, 1.45], [pill(.058, .30), suit, .44, -.19, s * .10, 0, 0, .12], [box(.26, .10, .10), BOOT, .50, -.40, s * .10]);
  }
  return fuse(L);
}
const seatShape = () => fuse([[box(.10, 1.02, .44), DARKG, -.27, .42, 0, 0, 0, .12], [box(.44, .10, .44), DARKG, .02, -.10, 0], [box(.38, .06, .36), [.14, .15, .09], .03, -.03, 0], [box(.14, .22, .30), [.07, .07, .07], -.24, .92, 0], [box(.46, .20, .03), [.12, .12, .12], .02, .02, .23], [box(.46, .20, .03), [.12, .12, .12], .02, .02, -.23], [box(.06, 1.25, .05), [.30, .31, .31], -.36, .42, .14, 0, 0, .12], [box(.06, 1.25, .05), [.30, .31, .31], -.36, .42, -.14, 0, 0, .12], [rod(.05, .07, .30), [.22, .21, .20], -.26, -.22, 0], [box(.04, .03, .22), [.75, .55, .05], -.10, 1.06, 0]]);
/* 円い傘。縫い目ごとに布がふくらみ、裾が波打つ。頂に穴がある。半径1で作り、開き具合は拡大率で表す */
function clothShape(tint) {
  const G = few ? 20 : 28, S = 3, M = 9, P = [], C = [], I = [], w = G * S + 1;
  for (let j = 0; j <= M; j++) for (let i = 0; i < w; i++) { const v = j / M, a = i / (G * S) * 2 * PI, k = i % S / S, b = Math.sin(k * PI), th = .085 + v * 1.62, r = Math.sin(Math.min(th, 1.60)) * (1 + .055 * b * v) * (v > .86 ? 1 - (v - .86) * .55 : 1), y = Math.cos(th) * .80 + (v === 1 ? .045 * b : 0) + .035 * b * v; P.push(Math.cos(a) * r, y, Math.sin(a) * r); const c = tint(Math.floor(i / S) % G / G, v), e = k === 0 ? .86 : 1; C.push(c[0] * e, c[1] * e, c[2] * e); }
  for (let j = 0; j < M; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* 吊り索。裾から操縦者の肩へ。細い帯で描く */
function lineShape(R, drop) {
  const G = few ? 10 : 14, P = [], N = [], C = []; for (let i = 0; i < G; i++) { const a = i / G * 2 * PI, s = Math.sin(a) > 0 ? 1 : -1, p = [Math.cos(a) * R * .965, -.02, Math.sin(a) * R * .965], q = [.02, -drop, s * .17], t = [-Math.sin(a) * .013, 0, Math.cos(a) * .013]; for (const o of [t, [0, 0, .012]]) { P.push(...sub(p, o), ...add(p, o), ...add(q, o), ...sub(p, o), ...add(q, o), ...sub(q, o)); for (let k = 0; k < 6; k++) { N.push(Math.cos(a), .3, Math.sin(a)); C.push(.62, .63, .60); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
const RAD = 2.9, DROP = 6.2;                   // 開いた傘の半径と、裾から肩までの長さ(m)
const WHITE = [.50, .50, .475], ORANGE = [.82, .24, .04], GREENC = [.13, .19, .08], TAN = [.52, .40, .24];
/* 時代と国で傘の色を分ける。1950年代は白、のちの米式は4色、東側は白と橙 */
const TINTS = { white: () => WHITE, four: a => [WHITE, ORANGE, GREENC, TAN][Math.floor(a * 4) % 4], red: a => Math.floor(a * 14) % 4 === 0 ? ORANGE : WHITE };
/* 飛行服と兜の色 */
const SUITS = { us50: [[.26, .22, .12], [.62, .62, .58]], us: [[.17, .20, .10], [.60, .61, .60]], su50: [[.11, .085, .06], [.12, .08, .05]], su: [[.10, .16, .20], [.74, .75, .74]] };
const kindOf = p => (p.side === 'rok' ? 'us' : 'su') + (p.era < 2 ? '50' : ''), NEED = ['sit', 'hang', 'seat', 'line', 'cloth'];
/* 国と時代ごとの人・座席・傘。座席と吊り索は、どの国でも同じ */
function shapeOf(k, n) { const K = KIT[k] || (KIT[k] = {}); if (!K[n]) K[n] = n === 'seat' ? KIT.seat || (KIT.seat = seatShape()) : n === 'line' ? KIT.line || (KIT.line = lineShape(1, DROP)) : n === 'cloth' ? clothShape(TINTS[k.endsWith('50') ? 'white' : k === 'us' ? 'four' : 'red']) : manShape(...SUITS[k], n === 'hang'); return K[n]; }
/* 薄い布は、日の反対側も透けて明るい */
const stuff = () => KIT.stuff || (KIT.stuff = airy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, side: THREE.DoubleSide }), { key: 'cloth', edit: s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float th=max(dot(-normal,normalize(mat3(viewMatrix)*uSun)),0.); totalEmissiveRadiance+=diffuseColor.rgb*uSunE*th*.055; }'); } }));
function kitOf(o) { stuff(); const k = kindOf(o.p); for (const n of NEED) shapeOf(k, n); return KIT[k]; }
const mesh = (g, m, to) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

/* ---------- 出るかどうか ---------- */
const CHANCE = { blast: .55, crash: .35 };
/* 出る席を、出る順に。0 前(操縦者)、1 後ろ(look.eye2 のある型)。操縦者が倒れた時は、後ろの席だけが自分で出る */
const seats = o => { const two = craft[o.slot].look.eye2, dead = o.wreck.why === 'pilot'; return two ? dead ? [1] : [1, 0] : dead ? [] : [0]; };
/* 操縦席から出る機体か。護衛する相手でも、帰順する MiG-19 は戦闘機なので座席で出る */
const seated = o => !o.ward || !!craft[o.slot].look?.eye;
function may(o) { const W = o.wreck; if (!W || !seated(o) || o.sunk || !seats(o).length) return false; if (W.jump === undefined) W.jump = Math.random() < (CHANCE[W.why] ?? .93); return W.jump; }
/* 撃墜の時に呼ぶ。出る時刻を決めておく。記録の再生では、戦いの中で実際に出た時刻に合わせる */
function plan(o) { const W = o.wreck; if (W.again) { W.jump = W.F.jump > 0; W.jumpAt = W.F.jump || 0; return; } if (!may(o)) return; const why = W.why; W.jumpAt = why === 'wing' ? rand(.8, 1.3) : why === 'tail' ? rand(.7, 1.2) : why === 'blast' || why === 'crash' ? rand(.7, 1.4) : Math.min(rand(1.0, 1.7), (W.late || 9) - .5); }
const of = o => men.find(m => m.o === o);
/* 席 k が今どこにあるか。機首が折れていれば、機首の破片の中。at: 胴の戸口から出る時の場所 */
function seatOf(o, at, k) {
  if (at) { const c = craft[o.slot], g = c.root, W = o.wreck; g.updateMatrixWorld(true); return { c, q: null, g, l: at, p: g.localToWorld(V3.set(...at)).toArray(), v: mul(W.o.f, W.o.V), up: V3.set(0, 1, 0).applyQuaternion(g.quaternion).toArray(), fwd: V3.set(1, 0, 0).applyQuaternion(g.quaternion).toArray() }; }
  const c = craft[o.slot], W = o.wreck, E = k ? c.look.eye2 : c.look.eye1 || c.look.eye, S = W.B.K.S, front = E[0] > S.n && W.B.gone.nose, q = front ? WRECK.pieces.find(q => q.c === c && q.k === 'nose') : null; if (front && !q) return null;
  const g = q ? q.g : c.root, l = q ? sub([E[0], E[1], 0], q.mid) : [E[0], E[1], 0]; g.updateMatrixWorld(true); return { c, q, g, l, p: g.localToWorld(V3.set(...l)).toArray(), v: q ? q.v : mul(W.o.f, W.o.V), up: V3.set(0, 1, 0).applyQuaternion(g.quaternion).toArray(), fwd: V3.set(1, 0, 0).applyQuaternion(g.quaternion).toArray() };
}
/* 今すぐ脱出させる。もう出ていれば、出たばかりの時だけ true */
function go(o) {
  const was = of(o); if (was) return was.t < .5; if (!may(o)) return false; const L = seats(o), W = o.wreck, two = L.length > 1; if (!seatOf(o, null, L[0])) return false; const K = kitOf(o), jet = o.p.engine !== 'prop', P = armPaint(), lids = W.B.K.glass.length - 1; if (!W.F.jump) W.F.jump = Math.max(.01, W.t);
  L.forEach((k, i) => {
    const g = new THREE.Group(), rr = lot(W.F.seed + 5 + k * 31), m = { o, k, jet, t: 0, g, p: vis(o).pos, v: [0, 0, 0], q: g.quaternion, w: [0, 0, 0], open: 0, stage: 'wait', wait: (jet ? two ? .25 : .16 : .10) + i * .4, lid: lids > 1 ? k : i ? -1 : 0, hood: i * .4, lean: two ? k ? -1 : 1 : 0, rr, ph: rr(0, 6), drift: [rr(-3, 3), 0, rr(-3, 3)], K };
    m.sit = mesh(K.sit, P, g); m.sit.position.y = -.62; if (jet) { m.seat = mesh(K.seat, P, g); m.seat.position.y = -.66; } m.hang = mesh(K.hang, P, g); m.hang.visible = false; m.line = mesh(K.line, P, g); m.cloth = mesh(K.cloth, KIT.stuff, g); m.line.visible = m.cloth.visible = g.visible = false; scene.add(g); men.push(m); if (!i) unlid(m);
  }); return true;
}
/* 天蓋を飛ばす。F-4 のように席ごとに分かれていれば自分の分だけ、1枚なら先に出る席が飛ばす */
function unlid(m) {
  const { o, rr, k, lid } = m, A = seatOf(o, null, k); m.lid = -1; if (!A || lid < 0) return; WRECK.lidOff(A.c, A.q, lid, add(A.v, add(mul(A.up, rr(16, 24)), mul(A.fwd, -8))), [rr(-3, 3), rr(-3, 3), rr(5, 11)]);
  if (m.jet && WRECK.heard()) snd('eject', { at: A.p, v: 1 }); if (m.jet) for (let i = 0; i < 3; i++) WRECK.mistAt(A.p, add(A.v, mul(anyDir(), 6)), .5, .5);
}
/* 1人ごとの賽。同じ種なら、記録の再生でも同じ動きになる */
const lot = seed => { const r = seeded(seed); return (a, b) => a + (b - a) * r(); };
/* 大きな機体の乗員。胴の戸口から、間を置いて n 人 */
function crew(o, n) {
  const c = craft[o.slot], H = o.p.hull.body, K = kitOf(o), P = armPaint(); for (let i = 0; i < n; i++) { const g = new THREE.Group(), rr = lot(o.wreck.F.seed + 11 + i), m = { o, jet: false, rr, t: 0, g, p: vis(o).pos, v: mul(o.f, o.V), q: g.quaternion, w: [0, 0, 0], open: 0, stage: 'wait', wait: .5 + i * rr(.55, .95), at: [lerp(H[0], H[1], i % 2 ? .28 : .72), H[2], (i % 2 ? 1 : -1) * H[4]], ph: rr(0, 6), drift: [rr(-3, 3), 0, rr(-3, 3)], K }; m.sit = mesh(K.sit, P, g); m.sit.position.y = -.62; m.hang = mesh(K.hang, P, g); m.line = mesh(K.line, P, g); m.cloth = mesh(K.cloth, KIT.stuff, g); m.hang.visible = m.line.visible = m.cloth.visible = g.visible = false; scene.add(g); men.push(m); }
}
/* 1人ぶんの動き */
function fly_(m, dt) {
  const { o, rr } = m, c = craft[o.slot], G = WRECK.big(c); m.t += dt; if (m.stage === 'down') return;
  if (m.stage === 'wait') {
    if (m.lid >= 0 && (m.hood -= dt) <= 0) unlid(m); if ((m.wait -= dt) > 0) return; const A = seatOf(o, m.at, m.k); if (!A || o.sunk) return drop(m); if (!m.at) { WRECK.vacate(c, m.k, A.q); if (m.k < 1 && m.lean && m.jet && WRECK.heard()) snd('eject', { at: A.p, v: .8, rate: 1.07 }); }      // 模型の中の体と座席を消す
    m.g.visible = true; m.p = A.p; m.q.copy(A.g.quaternion); const side = rr(-1, 1) > 0 ? 1 : -1, r = cross(A.fwd, A.up); m.up = m.lean ? norm(add(A.up, mul(r, m.lean * .28))) : A.up; m.v = m.jet ? add(A.v, add(mul(A.up, 17), add(mul(A.fwd, -2), mul(r, (m.lean || 0) * 5)))) : add(mul(A.v, .97), add(mul(A.up, 5), mul(r, side * 6))); m.w = m.jet ? [0, 0, rr(.6, 1.4)] : [side * rr(2, 4), rr(-1, 1), rr(1, 3)]; m.stage = 'out'; m.t0 = 0; m.t1 = m.t; if (o.wreck) o.wreck.level = 0;
  }
  m.t0 += dt; const y = groundAt(m.p[0], m.p[2]); if (m.p[1] < y + 1) { m.p[1] = Math.max(m.p[1], y + .2); splashAt(m.p, y < 1, 1.2); if (m.open < .5) return drop(m); m.stage = 'down'; m.cloth.scale.y *= .35; m.cloth.position.y *= .25; m.line.visible = false; return; }
  const V = len(m.v), pull = m.stage === 'chute' ? lerp(52, 6.6, Math.pow(m.open, .6)) : 62, k = G0 / (pull * pull), d = 1 / (1 + k * V * dt); m.v = [m.v[0] * d, (m.v[1] - G0 * dt) * d, m.v[2] * d];      // この順なら、刻みの粗さによらず同じ速さに落ち着く
  if (m.jet && m.stage === 'out' && m.t0 < .34) { m.v = mad(m.v, m.up, 95 * dt); const b = WRECK.grown(c, mad(m.p, m.up, -.95)); bit({ p: b, v: mul(m.v, .98), r: .8 * G, grow: .3 * G, life: .05, col: [1, .72, .38], a: .9, glow: 1 }); WRECK.flameAt(b, add(mul(m.v, .9), mul(m.up, -14)), .55 * G); bit({ p: b, v: add(mul(m.v, .35), mul(m.up, -8)), r: .5 * G, grow: 1.6 * G + 1, life: rand(.7, 1.2), col: [.86, .86, .85], a: .6, drag: 2 }); }      // 座席のロケット
  m.p = mad(m.p, m.v, dt); const a = len(m.w) * dt;
  if (m.stage === 'out') {
    if (a > 1e-6) m.q.multiply(new THREE.Quaternion().setFromAxisAngle(V3.set(...m.w).normalize(), a)); const T = m.jet ? .85 : .95;
    if (m.t0 > T) { if (m.seat) { m.seat.visible = false; WRECK.toss(craft[o.slot], [[m.K.seat, armPaint()]], [-.05, .45, 0], m.g, [0, .66, 0], add(m.v, [rr(-3, 3), -6, rr(-3, 3)]), 60, [rr(-3, 3), rr(-3, 3), rr(5, 11)]); } m.sit.visible = false; m.hang.visible = m.line.visible = m.cloth.visible = true; m.stage = 'chute'; m.t0 = 0; m.up = norm(mul(m.v, -1)); if (!m.quiet && WRECK.heard()) snd('chute', { at: m.p, v: .8 }); }
  } else {                                    // 傘。流れに引かれて伸び、ふくらんでから、ゆっくり揺れて降りる
    const u = m.t0; m.open = u < .28 ? .04 + u * .25 : Math.min(1, .11 + smooth((u - .28) / .75) * .89); const over = 1 + .16 * Math.sin(clamp((u - .8) / .7, 0, 1) * PI), br = 1 + .022 * Math.sin(m.t * 2.7 + m.ph), R = RAD * lerp(.10, 1, m.open) * over * br, long = clamp(u / .22, .15, 1);
    m.cloth.scale.set(R, lerp(3.4, RAD, m.open) / br * long, R); m.line.scale.set(R, long, R); m.line.position.y = m.cloth.position.y = .44 + DROP * long;
    // 向き:初めは速さの逆、開いたら上。振り子のように揺れる
    const e = 1 - Math.exp(-dt * (2 + 5 * m.open)), S = Math.exp(-u * .10) * .22 + .045, sw = [Math.sin(m.t * 1.25 + m.ph) * S, Math.cos(m.t * 1.02 + m.ph * 2) * S * .8], want = V > 14 ? norm(mul(m.v, -1)) : norm([sw[0], 1, sw[1]]); m.up = norm(add(mul(m.up, 1 - e), mul(want, e))); const h = horiz([Math.cos(m.ph + m.t * .12), 0, Math.sin(m.ph + m.t * .12)]), f = flat(h, m.up); orient(m.g, f, m.up, cross(f, m.up)); if (m.open > .9) { m.v[0] += (m.drift[0] - m.v[0]) * .4 * dt; m.v[2] += (m.drift[2] - m.v[2]) * .4 * dt; }
  }
}
const drop = m => { const i = men.indexOf(m); if (i >= 0) men.splice(i, 1); m.g.removeFromParent(); };
const time_ = o => { const W = o.wreck; if (W && W.jumpAt && W.t >= W.jumpAt && !of(o)) { W.jumpAt = 0; go(o); } };
/* 表示の位置。記録を遠くから見る時は、機体と同じ倍率で描く */
function place(m) { const c = craft[m.o.slot], k = WRECK.big(c); m.g.position.fromArray(WRECK.grown(c, m.p)); m.g.scale.setScalar(k); m.g.visible = m.stage !== 'wait' && len(sub(m.p, view.pos)) < 9000 * k && !(FIFTY && WAR.S.on && WAR.S.shot); }      // 이야기의 화면에는 남의 낙하산을 넣지 않는다(누가 뛰어내렸는지 헷갈린다)
function step(dt) { if (fight) for (const o of fight.all) time_(o); for (const m of men.slice()) { fly_(m, dt); place(m); } }
/* 1機ぶんだけを進める。記録の再生(relive.js)で使う */
function stepOne(o, dt) { time_(o); for (const m of men.slice()) if (m.o === o) fly_(m, dt); }
/* ずっと先へ飛ぶ時。開いた傘は、同じ速さで降り続ける */
function leap(o, T) { for (const m of men) if (m.o === o && m.stage === 'chute') { const y = Math.max(0, groundAt(m.p[0], m.p[2])), t = Math.min(T, (m.p[1] - y) / Math.max(1, -m.v[1])); m.p = mad(m.p, m.v, t); m.t += T; m.t0 += T; } }
function forget(o) { for (const m of men.slice()) if (m.o === o) drop(m); }
/* 傘が開いて上に来るまで、この機体の人だけ時間を進める(場面が切り替わる時に使う)。初めに出た人を返す */
function rush(o) { if (!of(o) && !go(o)) return null; for (const m of men.slice()) if (m.o === o) { m.quiet = 1; for (let i = 0; i < 160 && (m.open < 1 || m.up[1] < .95) && m.stage !== 'down'; i++) fly_(m, 1 / 30); m.quiet = 0; place(m); } return men.find(m => m.o === o && m.open > .9) || null; }
/* まだ席に残っている人がいるか、二人ぶんの席の真ん中 */
const waiting = o => men.some(m => m.o === o && m.stage === 'wait'), seatAt = o => { if (!o.wreck) return null; const L = [0, 1].slice(0, craft[o.slot].look.eye2 ? 2 : 1).map(k => seatOf(o, null, k)?.p).filter(Boolean); return L.length ? mul(L.reduce(add), 1 / L.length) : null; };
function reset() { while (men.length) drop(men[0]); }
/* 使う前の用意。呼ぶたびに形を1つだけ作り、GPU へ送る物の一覧に入れて返す。全部できていれば空 */
function stock() { for (const s in craft) { const p = s !== 'star' && craft[s] && AIRCRAFT[craft[s].id]; if (p) for (const n of NEED) if (!KIT[kindOf(p)]?.[n]) return [[shapeOf(kindOf(p), n), n === 'cloth' ? stuff() : armPaint()]]; } return []; }

/* いま出ている型の、人と座席と傘の全部。[形, 材質] */
const all = () => [...new Set(Object.keys(craft).filter(s => s !== 'star' && craft[s] && AIRCRAFT[craft[s].id]).map(s => kindOf(AIRCRAFT[craft[s].id])))].flatMap(k => NEED.map(n => [shapeOf(k, n), n === 'cloth' ? stuff() : armPaint()]));
return { stuff, men, may, seated, plan, of, waiting, seatAt, go, crew, step, stepOne, leap, forget, place, rush, reset, stock, all };
})();
