'use strict';
/* ==================================================================
   表紙の空。夕方の남해の上に、題 CHECK SIX が立体の字で立っている。I だけは空いていて、KF-21 が下から飛び込み、煙で書きながら CHECK の下をくぐって抜ける
   抜けた後は、左へ배럴롤で1回転しながらふくらんで題の上へ出て、翼の先に筋を引いて右へ大きく回り、機首の向く方へまっすぐ近付いて右上に止まる
   カメラは初めから終わりまで動かない。空も海も題も、画面の中で止まったまま。動くのは機体と煙と、風を受けた字だけ
   長さは m、場所はカメラから見た [右, 上, 手前]。画面の形が変わっても場面は同じで、写す大きさと真ん中の置き場所だけを変える(frame)
   S.t: 場面の時計(秒)。0 に飛び始め、END で止まる。よその画面から戻った時と、動きを減らす設定の時は、止まった姿から見せる
   ================================================================== */
const FRONT = (() => {
const STAR = 'kf21', EXP = 1.45, G0 = 9.81, END = 9.9, LEAD = .45, S = { t: -9, n: 0, slow: 0, asked: 0, sun: 1, haze: [0, 0, 1, 1], hold: null, fix: null };      // EXP: この場面だけの明るさ。日を画面に入れるので、ふだんの夕方より絞る  LEAD: 飛び始めるまでの間  sun: 日の眩しさ  haze: 機体にかぶる眩しさ [横, 縦, 半径, 強さ](どちらも game.js の paint)  hold, fix: 決めた時刻と割りで止める(tools/pics.py)
const EYE = { at: [-9603, 2900, 7257], az: 228, el: -17, roll: -.12 }, LENS = .86603, rad = PI / 180, bump = (t, a, b, c, d) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));      // LENS: 場面の高さを1とした焦点距離(縦の画角60度)

/* ---------- 画面の割り ---------- */
/* hi: 場面の高さにあたる px  cx, cy: カメラの向いている先が来る所。題と機体は、cx の左へ .40、右へ .69、上へ .56、下へ .40(hi を1として)に収まる
   横長とタブレットでは右の端に寄せ、左の一覧に重なる時だけ縮める。縦長では真ん中に置く。読み込み中の絵も同じ寄せ方で置いてある(index.html の #poster) */
const look = { cx: null }; let sized = '';
function frame() {
  if (S.fix) return Object.assign(look, S.fix); const key = [W, H, SL, SR].join(); if (key === sized) return look; sized = key; const wide = W / H >= 1.75, e = $('cvNav'), shut = getComputedStyle(e).display === 'none'; if (shut) e.style.display = 'grid'; const left = PAGE.box(e).right; if (shut) e.style.display = '';
  if (W / H < .85) { const hi = Math.min(W * .9, H * .48); return Object.assign(look, { hi, cx: W / 2 - .1435 * hi, cy: H * .06 + .56 * hi }); }
  const hi = Math.min(wide ? H : W * .49, left > W * .62 ? 1e9 : (W - left - 8) / 1.09); return Object.assign(look, { hi, cx: W - .686 * hi, cy: (wide ? .56 : .62) * hi });      // 一覧が画面の下いっぱいに広がる時は、横では重ならない
}

/* ---------- 題 ---------- */
/* p: 立っている所  rise: そこから字の真ん中までの高さ  lean: 寝かせる角  h: 高さ  up: 縦の伸び  gap: 字の間  deep: 厚み  fine: 丸みの細かさ。S と X は大きく寝かせ、CHECK と副題は立てる。CHECK の幅は、下の SIX の上の端にそろう。副題は CHECK の左の端にそろえる(右には機体の翼が来る)
   CHECK と副題は SIX より手前に立っていて、機体と煙はその後ろをくぐる */
const LAY = { S: { s: 'S', p: [-14.57, -12.82, -60], rise: 0, lean: -.84, h: 25.63, up: 1.1, gap: .03, deep: .22, fine: 14 }, X: { s: 'X', p: [12.83, -12.82, -60], rise: 0, lean: -.84, h: 25.63, up: 1.1, gap: .03, deep: .22, fine: 2 }, C: { s: 'CHECK', p: [0, 1.505, -53.69], rise: 5.698, lean: -.36, h: 11.06, up: 1.03, gap: .035, deep: .20, fine: 12 }, K: { s: SUBTITLE, p: [0, 1.505, -53.69], rise: 15.54, lean: -.36, h: 3.01, up: 1, gap: .20, deep: .03, fine: 4 } }; let words = null;
/* 丸い側面を、角の立たない面にする。向きの近い面どうしで、同じ点の法線をならす。広い面ほど重く数えるので、平らな側面は平らなまま、面取りだけがそちらへなじむ */
function soften(g) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, at_ = new Map(), A = i => { const o = i - i % 9, a = [0, 1, 2].map(k => P[o + 3 + k] - P[o + k]), b = [0, 1, 2].map(k => P[o + 6 + k] - P[o + k]); return len(cross(a, b)); }, key = i => `${Math.round(P[i] * 2e3)},${Math.round(P[i + 1] * 2e3)},${Math.round(P[i + 2] * 2e3)}`; for (let i = 0; i < P.length; i += 3) { const k = key(i), L = at_.get(k), q = [i, A(i)]; L ? L.push(q) : at_.set(k, [q]); }
  const M = N.slice(); for (const L of at_.values()) for (const [i] of L) { let x = 0, y = 0, z = 0; for (const [j, a] of L) if (N[i] * N[j] + N[i + 1] * N[j + 1] + N[i + 2] * N[j + 2] > .82) { x += N[j] * a; y += N[j + 1] * a; z += N[j + 2] * a; } const l = Math.hypot(x, y, z); if (l > 1e-9) { M[i] = x / l; M[i + 1] = y / l; M[i + 2] = z / l; } } g.attributes.normal.array.set(M);
}
function build() {
  const sun = [wordSkin(0xf6f3ee, 0xffffff, .05), wordSkin(0xe9e4dc, 0xffffff, .03)], navy = [wordSkin(0, 0x0a1a3c, .42), wordSkin(0, 0x0a1a3c, .24)]; for (const m of navy) m.metalness = 1;      // 副題は、光の当たり方によらず同じ濃い紺。黒い金属にして、照り返しを消す
  words = { sun }; sun[0].env = 1; sun[1].env = .5; for (const m of sun) m.base = m.color.clone();      // env: 側面は少し陰らせて、厚みを見せる
  for (const k in LAY) { const q = LAY[k], small = k === 'K', g = new THREE.ExtrudeGeometry(wordShapes(q.s, LATIN, q.gap).S, { depth: q.deep, curveSegments: q.fine, bevelEnabled: !small, bevelSegments: 2, bevelSize: .012, bevelThickness: .014, bevelOffset: -.004 }); g.deleteAttribute('uv'); if (!small) soften(g); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -.5, 0); const m = words[k] = new THREE.Mesh(g, small ? navy : sun); m.wide = (b.max.x - b.min.x) * q.h; m.frustumCulled = false; m.visible = false; scene.add(m); }
  LAY.K.p[0] = (words.K.wide - words.C.wide) / 2 - 1.2;
}
/* 機体が間を抜けた風で、S と X が傾いて戻る */
function stand(t) {
  const x = view.r, s = t - .40, ring = s < 0 ? 0 : .26 * Math.exp(-s * 2.7) * Math.sin(s * 10.5), push = s < 0 ? 0 : 1.28 * Math.exp(-s * 3.4) * Math.sin(Math.min(s * 7, PI)), hop = s < .06 ? 0 : Math.exp(-(s - .06) * 3) * Math.sin((s - .06) * 9) * .096;
  for (const k in LAY) { const q = LAY[k], m = words[k], e = k === 'S' ? -1 : k === 'X' ? 1 : 0, y = norm(spin(view.up, x, q.lean - (e ? 0 : hop))), a = e ? norm(spin(x, y, e * ring)) : x; m.visible = true; m.position.fromArray(mad(out([q.p[0] + e * push, q.p[1], q.p[2]], view), y, q.rise)); orient(m, a, y, cross(a, y)); m.scale.set(q.h, q.h * q.up, q.h); }
  const hot = bump(t, .24, .34, .50, .74), side = words.sun[1]; side.emissive.setRGB(1, 1 - .42 * hot, 1 - .74 * hot); side.emissiveIntensity = .03 + .22 * hot;      // 噴き出す炎が、字の側面を照らす
  shade = 1 - .88 * bump(t, 3.4, 4, 5.5, 7); for (const m of words.sun) { m.color.copy(m.base).multiplyScalar(1 / shade); m.envMapIntensity = m.env * shade; }      // 機体に当てる光を落としても、同じ光に照らされている字の明るさは変えない
}

/* ---------- 飛ぶ道 ---------- */
/* I を書く所はまっすぐな上昇(RUN)。その先は、節(NODE)を5次の B スプラインでつないだなめらかな線。JOIN からは REST へ向かう一本の直線で、近付くほどゆっくりになって止まる
   姿勢は、その線を飛ぶのに要る揚力の向きから決める。題を越える所では背面になって下へ引き、右へ回る所では内へ深く傾く。引きは最大で 13G ほど
   回り終える所(OUT)からは、機首も傾きも、止まる時の姿へ一方向にだけ寄せる。直線に入った後は姿勢が変わらない。行き過ぎて戻る動きが少しでもあると、揺れて見える */
const RUN = { p: [-1.75, -20.07, -45], d: norm([-.0035, .766, -.6428]), t: .30, v: 118, ink: [-24, 40] }, REST = { p: [5.93, 6.23, -16.6], n: norm([-.62, -.15, .77]), way: norm([-.55, -.13, .825]), bank: .38 }, AOA = .05;      // ink: 煙を出している間(m)。0 が S と X の足元で、それより下は画面の外から上がって来る分。23 から先は E の後ろに入る  way: 近付いてくる向き。機首はそれより少し横を向く  AOA: 1G あたりの迎え角
const T0 = .28, GAP = .32, OUT = 4, JOIN = 5.4, EASE = 2.1, NODE = [-18.97, 55.03, -99.58, -42.84, 62.11, -110.89, -62.78, 64.99, -126.98, -71.64, 68.88, -152.78, -63.82, 72.66, -179.08, -42.31, 75, -197.52, -13.55, 73.64, -202.23, 13.75, 68.17, -194.14, 37.5, 59.9, -179.74, 57.83, 49.37, -161.43, 70.54, 35.93, -137.34, 69.01, 21.14, -111.22, 57.18, 18.34, -93.48, 45.89, 15.67, -76.54, 35.87, 13.31, -61.51, 26.92, 11.19, -48.08];
const basis = a => { const b = a * a, c = b * a, d = c * a, e = d * a; return [(1 - a) ** 5, 26 - 50 * a + 20 * b + 20 * c - 20 * d + 5 * e, 66 - 60 * b + 30 * d - 10 * e, 26 + 50 * a + 20 * b - 20 * c - 20 * d + 10 * e, 1 + 5 * a + 10 * b + 10 * c + 5 * d - 5 * e, e].map(v => v / 120); }; let way = null;
function plot() {
  const h = .025, n = Math.round((END - T0) / h), up = [Math.cos(EYE.el * rad) * Math.sin(-EYE.roll), Math.cos(EYE.el * rad) * Math.cos(EYE.roll), -Math.sin(EYE.el * rad)], line = t => mad(RUN.p, RUN.d, (t - RUN.t) * RUN.v), node = i => i < 5 ? line(T0 + (i - 2) * GAP) : NODE.slice(i * 3 - 15, i * 3 - 12);
  const bend = t => { const x = Math.max(0, (t - T0) / GAP), k = Math.floor(x + 1e-9), B = basis(x - k); let p = [0, 0, 0]; for (let j = 0; j < 6; j++) p = mad(p, node(k + j), B[j]); return p; }, left = t => len(sub(REST.p, bend(t))), s0 = left(JOIN - 1e-6), v0 = (left(JOIN - h) - s0) / h, at = t => t < JOIN ? bend(t) : mad(REST.p, REST.way, -(s0 + (EASE * s0 - v0) * (t - JOIN)) * Math.exp(-EASE * (t - JOIN)));
  const u9 = spin(flat([0, 1, 0], REST.n), REST.n, REST.bank), r9 = cross(REST.n, u9), f1 = spin(REST.n, r9, -AOA), u1 = spin(u9, r9, -AOA), side = cross(REST.way, f1), yaw = Math.asin(len(side)), P = Array.from({ length: n + 2 }, (_, i) => at(T0 + i * h)), L = [];
  for (let i = 1; i <= n; i++) { const t = T0 + i * h, a = add(mul(add(sub(P[i + 1], P[i]), sub(P[i - 1], P[i])), 1 / (h * h)), mul(up, G0)), v = sub(P[i + 1], P[i - 1]), d = t < JOIN ? norm(v) : REST.way, lift = mad(a, d, -dot(a, d)), f = spin(d, norm(side), yaw * smooth((t - OUT - .1) / 1.5)); L.push({ t, p: P[i], f, u: flat(lift, f), g: len(lift) / G0 }); }
  /* 傾きは、止まる時の姿との差を、行き過ぎずに縮めていく */
  const ref = q => flat(u1, q.f), lean = q => { const r = ref(q); return Math.atan2(dot(cross(r, q.u), q.f), dot(r, q.u)); }, k0 = L.findIndex(q => q.t >= OUT), a0 = lean(L[k0]), a1 = (a0 - lean(L[k0 - 2])) / (2 * h); for (const q of L.slice(k0)) { const x = q.t - L[k0].t; q.u = spin(ref(q), q.f, (a0 + (a1 + 3.2 * a0) * x) * Math.exp(-3.2 * x)); }
  const g = L.map(q => Math.min(q.g, 7.5)), tip = LOOK[STAR].tip; L.forEach((q, i) => {
    let s = 0; for (let j = -6; j <= 6; j++) s += g[clamp(i + j, 0, L.length - 1)] * (7 - Math.abs(j)) / 49; const r = cross(q.f, q.u), k = AOA * lerp(s, 1, smooth((q.t - OUT + .6) / 1.9)); q.n = spin(q.f, r, k); q.u = spin(q.u, r, k); q.tips = [-1, 1].map(s => add(q.p, add(mul(q.n, tip[0]), add(mul(q.u, tip[1]), mul(r, s * tip[2])))));
    if (i) { const o = L[i - 1], c = cross(o.n, q.n), a = len(c), w = a > 1e-9 ? spin(o.u, mul(c, 1 / a), Math.asin(Math.min(1, a))) : o.u; q.w = Math.atan2(dot(cross(w, q.u), q.n), dot(w, q.u)) / h; } else q.w = 0;
  }); return { L, h, t0: L[0].t, line, top: flat([0, .745, .667], RUN.d) };
}
/* 時刻 t の姿 */
function pose(t) {
  way ||= plot(); const { L, h, t0 } = way, k1 = smooth((t - .34) / .22); if (t < t0) return { p: way.line(t), n: RUN.d, u: way.top, g: 1, w: 0, i: -1 };
  const x = Math.min(L.length - 1, (t - t0) / h), i = Math.min(L.length - 2, Math.floor(x)), k = x - i, a = L[i], b = L[i + 1], m = q => add(mul(a[q], 1 - k), mul(b[q], k)), n = norm(add(mul(RUN.d, 1 - k1), mul(m('n'), k1))), u = m('u'); return { p: m('p'), n, u: k1 < 1 ? flat(add(mul(way.top, 1 - k1), mul(u, k1)), n) : flat(u, n), g: lerp(a.g, b.g, k), w: lerp(a.w, b.w, k), i };
}

/* ---------- 1コマ ---------- */
const base = { pos: null, r: null, up: null, fwd: null }, out = (p, B) => add(B.pos, turn(p, B)), turn = (p, B) => add(add(mul(B.r, p[0]), mul(B.up, p[1])), mul(B.fwd, -p[2]));      // カメラから見た場所と向きを、世界の物に直す
function eye(F) {
  const a = EYE.az * rad, e = EYE.el * rad, f = [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)], u = spin(flat(UP, f), f, EYE.roll); Object.assign(base, { pos: EYE.at, r: cross(f, u), up: u, fwd: f }); CX = F.cx; CY = F.cy; view.f = f; view.u = u; view.fov = 2 * Math.atan(H / 2 / (LENS * F.hi)) / rad; view.shake = 0; cam.pit = 0; aimCamera(EYE.at, f, u, view.fov, true);
}
/* I の煙。書いた所から順に太り、ほどけていく。上の端は E の後ろで薄れるので、切れ目は見えない。字の足元より下(low)は、下へ行くほどほどけて薄れ、画面の外から続いて来たように見せる。k: 書き直す前に、前の物が薄れて消えた割合 */
function ink(t, k) {
  const I = RUN.ink, tail = (t - RUN.t) * RUN.v - AIRCRAFT[STAR].len * .47, fresh = t >= 0 && !k, end = fresh ? tail - I[0] : 1e9; if (k >= 1 || end <= .3) return SMOKE.hide(); const L = [];
  for (let i = 0; i <= 44; i++) { const s = lerp(I[0], I[1], i / 44), age = fresh ? clamp(t - RUN.t - (s + AIRCRAFT[STAR].len * .47) / RUN.v, 0, 6) : 6, low = smooth(-s / 22), r = lerp(3.22, 2.97, clamp(s / 23.6, 0, 1)) * (.42 + .58 * (1 - Math.exp(-age * 3.6))) * (1 + .014 * age) * (1 + .5 * k + .5 * low); L.push({ p: out(add(mad(RUN.p, RUN.d, s), [.1 * Math.min(1, age * .3) * Math.sin(s * .35 + clock * .5), 0, 0]), view), r, a: lerp(.05, .27, 1 - Math.exp(-age * .30)) + .5 * k + .24 * low, d: (1 - low) * smooth((I[1] - s) / 11) * (1 - k) }); }
  SMOKE.show(L, turn(way.top, view), { R: 3.0, flow: clock * .57, end, knee: -I[0], light: .185, sky: .15, tint: [.98, 1.14, 1.50] });
}
/* 機体と字に当てる光。日はほとんど正面にあるので、手前の右上からの照り返しを足した、撮影の照明にする
   機体が日の近くを回る間は、眩しさを抑え、機体は逆光の影にする。明るい空に紛れて見えなくなるのを防ぐため。近付いて止まる頃には照らされて、日を半分隠す */
let shade = 1; const dim = k => { if (craft.star) craft.star.main.material.color.setScalar(k); };
function shine(P, t) { light(P); S.sun = lerp(.42, .9, smooth((t - 6.5) / 1.4)); { const k = (shade - .12) / .88, q = pose(clamp(t, 0, END)).p, z = LENS * look.hi / -q[2]; S.haze = [(look.cx + q[0] * z) / W, 1 - (look.cy - q[1] * z) / H, 11 * z / H, lerp(.22, 1, k)]; dim(lerp(.35, 1, k)); } const E = air.sunAt(P[1]), d = norm(add(mul(view.r, .7), add(mul(view.up, .6), mul(view.fwd, -.7)))); sunLight.color.setRGB(E[0] * .736 * shade, E[1] * .944 * shade, E[2] * 1.48 * shade); sunLight.target.position.fromArray(P); sunLight.position.set(P[0] + d[0] * 40, P[1] + d[1] * 40, P[2] + d[2] * 40); }
/* 翼の先の筋。強く引いた所にだけ残り、薄れて消える */
function lines(m, t) {
  if (m.i < 4 || t > OUT + 3.4) return; const L = way.L, LIFE = 1.7, px = pxSize() * 1.7, tip = LOOK[STAR].tip, r = cross(m.n, m.u);
  for (const s of [0, 1]) { let a = out(add(m.p, add(mul(m.n, tip[0]), add(mul(m.u, tip[1]), mul(r, (s ? 1 : -1) * tip[2])))), base); for (let i = m.i; i > 3; i--) { const q = L[i], old = t - q.t, x = old / LIFE; if (x > 1) break; const b = out(q.tips[s], base), k = clamp((q.g - 1.6) / 3, 0, 1) * smooth((q.t - .6) / .35) * (1 - x) ** 1.05; if (k > .004) fx.streak(a, b, Math.max(.07 + old * .30, dot(sub(b, view.pos), view.fwd) * px), 2, [1, .97, .92], .9 * k); a = b; } }
}
/* 読み終わって画面が落ち着いてから飛び始める。描くのが間に合わない端末では、飛ばずに止まった姿から見せる */
function tick(dt) {
  if (S.hold !== null) return S.hold; if (calm.matches) return S.t = END; if (S.t >= -LEAD) return S.t += dt; if (!document.body.classList.contains('ready') || !craft.star) return S.t; S.n++; S.slow = Math.max(S.slow * .8, dt); if (S.n > 6 && S.slow < .05 || S.n > 24) S.t = S.slow > .085 ? END : -LEAD; return S.t;
}
function draw(dt) {
  if (!world) return; if (!words) build(); way ||= plot(); if (!craft.star) load(); const t = tick(dt), F = frame(), c = craft.star; if (t > END - 2) crewSoon(); for (const s in craft) if (s !== 'star' && craft[s]) craft[s].root.visible = false; eye(F); stand(t); ink(t, t < 0 ? smooth((t + LEAD) / .38) : 0);
  const m = pose(clamp(t, 0, END)), v = seen.star, on = !!c && t > 0, P = on ? out(m.p, base) : out(LAY.S.p, view), thr = lerp(1, .82, smooth((t - 4.5) / .6));
  if (c) { c.root.visible = on; stores('star', LOADOUT[STAR]?.n); Object.assign(v, { pos: P, n: turn(m.n, base), u: turn(m.u, base), k: 1 }); v.r = cross(v.n, v.u); if (on) { c.root.position.fromArray(P); orient(c.root, v.n, v.u, v.r); c.surfaces(clamp(m.g / 12, 0, 1) * .6, clamp(m.w / 3.4, -1, 1) * .7, 0, dt || .1); } }
  world.update(camera, dt); shine(P, t); post.hole.w = 0; fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; WX.draw();
  if (on) { const o = { type: STAR, p: AIRCRAFT[STAR] }, mist = clamp((m.g - 3) / 6, 0, 1), wall = bump(t, .32, .40, .56, .80); jets(o, v, thr); if (mist > .03) burn.mist(o, v, mist); if (wall > .02) burn.cone(o, v, wall); if (t > .30 && t < .80) burn.ring(out(mad(RUN.p, RUN.d, 14), view), 4 + 70 * (t - .30), 1 - (t - .30) / .5); lines(m, t); }
  moveBits(dt, fx); fx.end();
}
/* 届かなかった時は、少し間を置いてから頼み直す。それまでは、機体のない表紙のまま */
const load = () => { if (S.asked || craft.star) return; S.asked = 1; seen.star ||= {}; return board('star', STAR).then(() => { S.asked = 0; dirty = true; }, e => { console.warn(e); setTimeout(() => { S.asked = 0; }, 8000); }); };
const hide = () => { if (words) for (const k in LAY) words[k].visible = false; SMOKE.hide(); if (craft.star) { craft.star.root.visible = false; dim(1); } };
/* 表紙を離れる時。次に戻った時は、止まった姿から見せる */
const leave = () => { hide(); if (S.t > -LEAD) S.t = END; for (const s of ['me', 'foe']) if (craft[s]) craft[s].root.visible = true; };
/* 戦いの間は、機体を片付けて場所を空ける */
const drop = () => { if (craft.star) scrap('star'); };
/* 初めの1コマで、この場面に要るシェーダーをそろえておく */
const warm = () => { const was = S.hold; SMOKE.make(); S.hold = .45; draw(0); S.hold = 4.3; draw(0); S.hold = was; };
return { S, STAR, EXP, END, look, draw, load, hide, leave, drop, warm, pose, frame };
})();
