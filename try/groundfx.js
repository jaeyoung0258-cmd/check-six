'use strict';
/* ==================================================================
   地上攻撃の見た目と手ごたえ。標的の置き方と砲の向き、炸裂、沈む船と燃える車、立ちのぼる煙、対空砲火、照明弾、着弾点の印
   決まりごとは ground.js、標的の形は groundkit.js
   ================================================================== */
const GROUND = (() => {
const S = { blaze: [], scene: null, racks: [], lights: [], shook: 0, pip: null, near: 0 }, hash = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
/* 戦いの年。書いていなければ、飛んでいる機体の新しい方 */
const yearOf = w => w.run ? eraOf(w.run).year : w.sortie ? w.me.p.year : w.op && BRIEF[w.op] ? dutyYear(w.op) : w.drill || w.net ? 9999 : Math.max(...w.all.filter(o => o.p.year).map(o => o.p.year), 0) || 9999;
const on = () => !!fight?.wards?.some(onSurf), aiming = () => fight?.me.ord && onSurf(fight.foe);

/* ---------- 始まりと終わり ---------- */
function begin(w) {
  clear(); airU.uOld.value = yearOf(w) < 1962 ? 1 : 0; if (!w.wards?.some(onSurf)) return; for (const o of w.us) if (o.ord) rackUp(o); const d = w.duty; if (d?.bridge) S.scene = bridge(d.bridge); if (d?.flares) S.sky = { ...d.flares, t: 0, next: 0 };
}
function clear() { unview(); for (const q of S.racks) q.g.removeFromParent(); S.racks = []; S.blaze = []; S.lights = []; S.sky = null; S.scene?.removeFromParent(); S.scene = null; S.pip = null; if (world?.coast) world.coast.guests.length = 0; GLIM.sky.length = 0; airU.uOld.value = 0; }

/* ---------- 吊り下げた物 ----------
   翼の下面の高さは、下から光線を当てて測る。発射筒は残りの数で、1発ずつ吊る物は1発ずつ消える */
const podG = {};
function pod(K, n) {                          // 発射筒。前と後ろに穴が並ぶ
  const key = K.id + n; if (podG[key]) return podG[key]; const q = SURFKIT.carve(), big = n > 7, D = { ffar: big ? [.20, 1.55] : [.125, 1.35], s5: [.165, 1.65], s8: [.255, 2.55] }[K.id], [r, L] = D, c = K.id === 'ffar' ? [.30, .32, .27] : [.26, .30, .31]; q.rod([-L * .42, 0, 0], [L * .34, 0, 0], r, r, 14, c, c); q.rod([L * .34, 0, 0], [L * .5, 0, 0], r, r * .86, 14, c, [.05, .05, .05]); q.rod([-L * .5, 0, 0], [-L * .42, 0, 0], r * .8, r, 14, c, [.05, .05, .05]);
  const m = n > 7 ? [[0, 1], [.36, 6], [.72, 12]] : [[0, 1], [.62, 6]]; for (const [k, a] of m) for (let i = 0; i < a; i++) { const t = i / a * 2 * PI, y = Math.sin(t) * k * r, z = Math.cos(t) * k * r; q.rod([L * .5 - .01, y, z], [L * .5 + .012, y, z], K.dia * .5, K.dia * .5, 6, [.02, .02, .02]); } q.box(0, r - .02, 0, L * .4, .16, .06, [.34, .36, .36]); return podG[key] = q.geo();
}
function under(c, x, z) { const R = new THREE.Raycaster(new THREE.Vector3(x, -4, z), new THREE.Vector3(0, 1, 0), 0, 8), m = new THREE.Mesh(c.kit.geo.main, SURFKIT.paints()[0]); m.updateMatrixWorld(true); const h = R.intersectObject(m, false)[0]; return h ? h.point.y : -.5; }
function rackUp(o) {
  const c = craft[o.slot]; if (!c?.kit?.geo?.main) return; const g = new THREE.Group(), L = []; for (const A of o.ord.L) {
    const K = A.K, tubes = ['ffar', 's5', 's8'].includes(K.id), per = A.all / (A.at.length * 2); A.at.forEach(([x, z], i) => { const y = under(c, x, z); for (const s of [1, -1]) { const m = new THREE.Mesh(tubes ? pod(K, Math.round(per)) : missileShape(K.id), tubes ? SURFKIT.paints()[0] : armPaint()), r = K.dia / 2, r2 = { ffar: per > 7 ? .20 : .125, s5: .165, s8: .255 }[K.id]; m.position.set(x, tubes ? y - .15 - r2 : y - (K.bomb ? .22 : .10) - r, s * z); g.add(m); const p = shell(); p.box(x - (K.bomb ? .34 : .10), x + (K.bomb ? .34 : .10), y - (K.bomb ? .22 : .11), y + .05, s * z - .035, s * z + .035, 'rail'); if (!tubes) g.add(new THREE.Mesh(p.done(), armPaint())); if (!tubes) L.push({ m, A, i, s }); } });
  }
  c.root.add(g); S.racks.push({ g, o, L });
}
/* 撃った順に消す。loose(ground.js)と同じ、右左、内から外の並び */
function racks() { for (const q of S.racks) { if (q.o.sunk || q.o.wreck) { q.g.visible = false; continue; } for (const l of q.L) { const gone_ = l.A.all - l.A.n, k = l.i * 2 + (l.s < 0 ? 0 : 1); l.m.visible = gone_ <= k; } } }

/* ---------- 標的を置く ---------- */
/* 地面の傾き。前後と左右 */
function lie(p, f, len_, wide) { const r = cross(f, UP), h = q => Math.max(0, groundAt(q[0], q[2])), a = h(mad(p, f, len_)) - h(mad(p, f, -len_)), b = h(mad(p, r, wide)) - h(mad(p, r, -wide)), F = norm([f[0] * 2 * len_, a, f[2] * 2 * len_]), R = norm([r[0] * 2 * wide, b, r[2] * 2 * wide]); return [F, norm(cross(R, F))]; }
function show(side, o, dt, snap) {
  const c = craft[side], v = seen[side] || (seen[side] = {}), P = o.p, t = clock + o.no * 1.7; if (!c) return; if (!o.alive && o.fallT === undefined) o.fallT = 0; if (!o.alive) o.fallT += dt;
  let p = mad(o.pos, o.f, o.alive ? o.V * lag : 0), f = o.f, u = UP; const far = len(sub(p, view.pos)); c.root.visible = far < 14000 && !(o.fallT > 34 && P.surf === 'sea');
  if (P.surf === 'sea') {                    // 波に揺れ、回る時は傾く
    const k = o.alive ? 1 : .4, small = P.len < 16 ? 1.6 : 1, r = cross(f, UP), hop = o.type === 'lcac' ? .05 : .16, pitch = (Math.sin(t * 1.25) * .012 * small + (o.type === 'lcac' ? .008 : .018 * o.V / 15)) * k, roll = (Math.sin(t * .97 + 1) * .035 + (o.yaw || 0) * (o.type === 'lcac' ? .5 : -.9)) * k; p = [p[0], Math.sin(t * 1.1) * hop * k - (o.type === 'semi' ? .08 : 0), p[2]]; f = norm(add(f, [0, pitch, 0])); u = spin(flat(UP, f), f, roll);
    if (!o.alive) { const e = o.fallT, z = smooth((e - 3.5) / 22), s = o.no % 2 ? 1 : -1, side_ = o.sinkS ?? (o.sinkS = s); f = norm(add(f, [0, (P.len > 16 ? .75 : .45) * z * side_, 0])); u = spin(flat(UP, f), f, .55 * smooth(e / 9) * s); p[1] -= P.len * .72 * z + (P.tall + 1) * smooth((e - 19) / 9); }
  } else if (o.type === 'span') { if (!o.alive) {      // 橋脚から外れて、片方の端から水に落ちる
     const e = Math.min(1, o.fallT / 1.15), z = e * e, s = o.no % 2 ? 1 : -1, y0 = o.pos[1], H = y0 - Math.max(0, groundAt(o.pos[0], o.pos[2])) + 1; f = norm(add(f, [0, -s * Math.min(.9, H / 36 * 1.35) * z, 0])); u = spin(UP, f, .26 * s * z); p[1] -= (H * .92 + 1.6) * z; if (e >= 1 && !o.hitW) { o.hitW = 1; surge(add(mad(o.pos, o.f, s * 16), [0, -o.pos[1], 0]), 1.6, true); view.shake = Math.max(view.shake, clamp(240 / far, 0, .5)); } } }
  else { [f, u] = lie(p, f, P.len * .4, P.wide * .5); if (!o.alive) { const e = smooth(o.fallT / .7), k = o.type === 'truck' || o.type === 'zpu' || o.type === 'tanker' ? (o.no % 3 === 0 ? 1.45 : .18) * (o.no % 2 ? 1 : -1) : 0; if (k) { u = spin(u, f, k * e); p = add(p, [0, Math.abs(Math.sin(k)) * P.wide * .42 * e + Math.sin(e * PI) * 1.1, 0]); } } }
  v.pos = add(p, [0, P.tall * .35, 0]); v.n = f; v.u = u; v.r = cross(f, u); c.root.position.fromArray(p); orient(c.root, f, u, v.r);
  if (c.shade) { const L = SUN.y > .02 ? [SUN.x / SUN.y, SUN.z / SUN.y] : [0, 0], h = Math.min(4, P.tall) * .5, x = -(L[0] * f[0] + L[1] * f[2]) * h, z = -(L[0] * v.r[0] + L[1] * v.r[2]) * h; c.shade.position.set(clamp(x, -3, 3), .06, clamp(z, -3, 3)); c.shade.scale.set(P.len * 1.12 + Math.abs(x) * 1.2, P.wide * 1.5 + Math.abs(z) * 1.2, 1); c.shade.visible = o.alive && prefs.hour !== 'night'; }
  c.guns.forEach((G, i) => { const A = o.aa?.[i]; if (!o.alive || !A && o.type !== 't34') return; const D = A ? A.dir : f, x = dot(D, f), y = dot(D, u), z = dot(D, v.r); G.yaw.rotation.y = -Math.atan2(z, x); G.tip.rotation.z = Math.asin(clamp(y, -.1, .99)); if (A?.on > 0) G.m.position.x = -.05 * Math.random(); });
  c.root.updateMatrixWorld();
  // 航跡
  if (P.surf === 'sea' && o.alive && o.V > 3 && world?.coast) { const k = o.type === 'lcac' ? 1.5 : 1, L = clamp(o.V * 9, 60, 210) * (P.len < 16 ? .75 : 1); world.coast.guests.push([p[0] + f[0] * P.len * .42, p[2] + f[2] * P.len * .42, Math.atan2(f[2], f[0]), L, L * .34 * k, prefs.hour === 'night' ? 1.25 : 1.1, o.V]); }
}

/* ---------- 炸裂 ---------- */
/* 水柱。k=1 で 5インチのロケット1発ぶん */
function surge(p, k, big) {
  const n = few ? .55 : 1, far = len(sub(p, view.pos)); for (let i = 0; i < (9 + 8 * k) * n; i++) { const a = rand(0, 6.28), r = rand(0, 1.2) * k, h = rand(.45, 1); bit({ p: add(p, [Math.cos(a) * r, .3, Math.sin(a) * r]), v: [Math.cos(a) * rand(0, 3) * k, 25 * h * Math.sqrt(k), Math.sin(a) * rand(0, 3) * k], r: Math.max(1.1 * k, far * .0012), grow: rand(2.6, 4.6) * Math.sqrt(k) * 1.2, life: rand(1.5, 2.8), col: [.68, .73, .75], a: .8, fall: 12, drag: .35 }); }
  for (let i = 0; i < (8 + 6 * k) * n; i++) { const a = rand(0, 6.28), s = rand(5, 13) * Math.sqrt(k); bit({ p: add(p, [0, .4, 0]), v: [Math.cos(a) * s, rand(1, 6), Math.sin(a) * s], r: .9 * k, grow: 4.2 * Math.sqrt(k), life: rand(1.6, 3), col: [.72, .77, .79], a: .5, fall: big ? 6 : 3, drag: 1.2 }); }
}
/* 土煙 */
function dirt(p, k) {
  const n = few ? .55 : 1, far = len(sub(p, view.pos)); for (let i = 0; i < (8 + 9 * k) * n; i++) { const a = rand(0, 6.28), s = rand(2, 13) * Math.sqrt(k); bit({ p, v: [Math.cos(a) * s, rand(7, 25) * Math.sqrt(k), Math.sin(a) * s], r: Math.max(.9 * k, far * .001), grow: rand(2.6, 5.4) * Math.sqrt(k), life: rand(1.4, 2.7), col: [.36, .29, .20], a: .85, fall: 9.5, drag: .75 }); }
  for (let i = 0; i < (4 + 3 * k) * n; i++) { const a = rand(0, 6.28); boom(add(p, [0, 1, 0]), [Math.cos(a) * rand(2, 7), rand(2, 7), Math.sin(a) * rand(2, 7)], 2.8 * Math.sqrt(k), { grow: 9 * Math.sqrt(k), life: rand(2.6, 4.4), f0: rand(17, 25), fire: 0, wait: rand(0, .2), col: [.20, .165, .12], a: .68, drag: 1 }); }
}
function crump(e) {
  const K = e.K, p = e.pos, k = K.bomb ? 4.2 : clamp(K.dmg / 74, .24, 1), far = len(sub(p, view.pos)), at = add(p, [0, .8, 0]); GLIM.flash(at, [0, 0, 0], .25 + .5 * k); bit({ p: at, v: [0, 3, 0], r: Math.max(3.2 * k ** .6, far * .007), grow: Math.max(8 * k ** .6, far * .018), life: .11, col: [1, .84, .58], a: calm.matches ? .4 : clamp(far / (160 * k ** .6), .2, 1), glow: 1 });
  boom(at, [0, 5 * k ** .5, 0], (e.wet ? 3.6 : 5.2) * k ** .62 * (e.on ? 1.35 : 1), { life: 1.7 + .5 * k ** .5, a: .95 }); if (e.wet && !e.on) surge(p, k * 1.15); else if (!e.on || !onSurf(e.on) || e.on.p.surf === 'land') dirt(p, k); if (e.on) { for (let i = 0; i < (few ? 5 : 10); i++) bit({ line: 1, p: at, v: [rand(-34, 34), rand(8, 46), rand(-34, 34)], r: .10, life: rand(.4, 1.3), col: [1, .66, .28], a: 1, fall: 9.8, drag: .6 }); if (e.on.p.surf === 'sea') surge(p, k * .5); }
  if (K.bomb) { bit({ ring: 1, p: add(p, [0, 1, 0]), v: [0, 0, 0], r: 5, grow: 150, life: .5, a: .9, drag: 0 }); blast(add(p, [0, 4, 0]), [0, 6, 0], .85); }
  if (far < 5200) sndBoom(p, K.bomb ? 1.15 : clamp(.28 + .42 * k, .2, .75)) || shot(170, .6, 2 * k * clamp(500 / far, 0, 1), 'lowpass'); if (e.wet && K.dmg > 40) snd('splash', { at: p, v: .6 }); view.shake = Math.max(view.shake, clamp((K.bomb ? 260 : 70 * k) / far, 0, .7)); if (e.on && e.by === fight.me) { hitMark = .3; HITFX.S.kind = 1; HITFX.S.mark = HITFX.S.span = .42; try { navigator.vibrate?.(22); } catch {} }
}

/* ---------- 壊れる ---------- */
function fell(o) {
  o.popped = 1; const c = craft[o.slot], P = o.p, sea = P.surf === 'sea', at = add(o.pos, [0, P.tall * .4, 0]), k = { truck: .42, tanker: 1.15, zpu: .50, t34: .55, flak: .50, heavy: .60, semi: .55, span: .55 }[o.type] || .95, far = len(sub(o.pos, view.pos)); o.fallT = 0; blast(at, [0, 6, 0], k); view.shake = Math.max(view.shake, clamp(170 * k / far, 0, .6)); sndBoom(o.pos, .75 + .4 * k); if (sea) { surge(o.pos, 1.5 * k); } else if (o.type !== 'span') dirt(o.pos, 1.4 * k);
  if (o.type !== 'span' && c) { const [, b] = SURFKIT.paints(); c.root.traverse(m => { if (m.isMesh && m !== c.shade) m.material = b; }); for (let i = 0; i < (few ? 5 : 13); i++) WRECK.shard(at, [rand(-15, 15), rand(9, 34), rand(-15, 15)], rand(.25, .9), P.surf === 'sea' ? [.10, .12, .13] : [.09, .10, .06], rand(.2, .9)); const G = c.guns[0]; if (o.type === 't34' && G && !calm.matches) o.pop = { v: [rand(-3, 3), rand(11, 16), rand(-3, 3)], w: rand(-3, 3), p: [0, 0, 0], a: 0 }; }
  // 弾薬と燃料がしばらくはじける
  if (o.type === 'span') return; S.blaze.push({ o, t: 0, k: { truck: .75, tanker: 1.5, zpu: .8, t34: .9, flak: .6, heavy: .75, semi: .7 }[o.type] || 1.35, life: sea ? 24 : 1e9, next: rand(.5, 1.2), n: sea ? 3 : 2, seed: rand(0, 99) });
}
/* 壊れた物を元に戻す。見直し(verso.js)で、前の時刻へ戻った時 */
function mend(o) { const c = craft[o.slot], a = SURFKIT.paints()[0]; o.pop = null; o.fallT = 0; S.blaze = S.blaze.filter(q => q.o !== o); if (c) c.root.traverse(m => { if (m.isMesh && m !== c.shade) m.material = a; }); }
/* 燃えている所。炎は根元の数個、煙は風下へ流れながら広がる。粒は生まれた時刻で決まるので、いつ見ても続いている */
const WIND = [3.6, 0, 1.5];
function burnAt_(q, dt, few_) {
  const o = q.o, v = o && seen[o.slot]; if (!q.at && !v?.pos) return; q.t += dt; const sea = o ? o.p.surf === 'sea' : false, fade = sea ? 1 - smooth((q.t - 15) / 8) : 1, base = q.at || (sea ? [v.pos[0], Math.max(.6, v.pos[1] + .8), v.pos[2]] : add(o.pos, [0, o.p.tall * .55, 0])), far = len(sub(base, view.pos)); if (fade <= 0) return;
  if (q.n > 0 && (q.next -= dt) <= 0) { q.next = rand(1.2, 3.4); q.n--; const p = add(base, [rand(-3, 3), rand(0, 1), rand(-3, 3)]); blast(p, [0, 5, 0], .22 * q.k); if (far < 2600) sndBoom(p, .35); }
  if (far > (q.at ? 26000 : 14000)) return; const gap = far > 3800 ? .75 * q.k ** .5 : .42, N = few_ ? 9 : 14, life = gap * N, last = Math.floor(q.t / gap), k = q.k, g = .050, rise = a => 7.4 * k * a ** .88;
  { const G = few_ ? 3.2 : 2.1, M = 11, Z = G * M, n = Math.floor(q.t / G); for (let i = 0; i < M; i++) { const j = n - i; if (j < 0) break; const a = q.t - j * G, x = a / Z, s = q.seed + 500 + j; if (a < 1.6) continue; fx.puff([base[0] + WIND[0] * a * (.75 + .3 * x) + (hash(s + 1) - .5) * 2 * k * (1 + a * .22), base[1] + rise(a), base[2] + WIND[2] * a + (hash(s + 2) - .5) * 2 * k * (1 + a * .22)], (1.6 + 2.0 * a ** .80) * k * (.85 + .3 * hash(s)), j & 3, hash(s + 3) * 6.28 + a * .05, [g + .05 * x, g + .05 * x, g + .055 * x], (sea ? .50 : .62) * fade * smooth((a - 1.6) / 2.5) * (1 - x) ** 1.1, 0, 0); } }
  for (let i = 0; i < N; i++) { const j = last - i; if (j < 0) break; const a = q.t - j * gap, x = a / life, s = q.seed + j, y = rise(a), r = (1.3 + 2.1 * a ** .82) * k * (.85 + .3 * hash(s)); fx.puff([base[0] + WIND[0] * a * (.7 + .3 * x) + (hash(s + 1) - .5) * 1.6 * k * (1 + a * .3), base[1] + y, base[2] + WIND[2] * a + (hash(s + 2) - .5) * 1.6 * k * (1 + a * .3)], r, j & 3, hash(s + 3) * 6.28 + a * .12, [g, g * .96, g * .95], (sea ? .62 : .74) * fade * smooth(a / .5) * (1 - x) ** .9, 0, 0); }
  for (let i = 0; i < (few_ ? 2 : 4); i++) { const T = .55, a = (q.t * 1.3 + i * T / 4 + hash(q.seed + i)) % T, n = Math.floor((q.t * 1.3 + i * T / 4 + hash(q.seed + i)) / T) + i * 31; fx.puff(add(base, [(hash(q.seed + n) - .5) * 1.8 * k, a * 7 * k - .3, (hash(q.seed + n + 5) - .5) * 1.8 * k]), (1.0 + 1.6 * a) * k, n & 3, hash(n) * 6.28, [1, .72 * (1 - a / T), 0], .9 * fade * (1 - (a / T) ** 2), 0, 1); } fx.puff(add(base, [0, 1.4 * k, 0]), Math.max(5 * k, far * .006), 0, 0, [1, .50, .20], .16 * fade * (.8 + .4 * Math.random()), 1, 1);
}
/* 砲塔が飛んで、転がる */
function popTop(o, dt) { const q = o.pop, G = craft[o.slot]?.guns[0]; if (!q || !G) return; if (q.done) return; q.v[1] -= 9.8 * dt; q.p = mad(q.p, q.v, dt); q.a += q.w * dt; if (q.p[1] < -.9 && q.v[1] < 0) { q.p[1] = -.9; q.done = 1; } G.yaw.position.set(.25 + q.p[0], 1.6 + q.p[1], q.p[2]); G.tip.rotation.set(q.a * .7, 0, q.a); }

/* ---------- 対空砲火 ---------- */
function aagun(e) { const far = len(sub(e.pos, view.pos)), k = e.big > .5 ? 3 : e.big > .2 ? 1.5 : .8; bit({ p: add(e.pos, mul(e.dir, 2.2 * k)), v: mul(e.dir, 6), r: Math.max(.7 * k, far * .0021), grow: far * .001, life: .05, col: [1, .78, .42], a: 1, glow: 1 }); if (e.big > .2) { GLIM.flash(e.pos, [0, 0, 0], .05); bit({ p: add(e.pos, mul(e.dir, 3 * k)), v: mul(e.dir, 9), r: .8 * k, grow: 2.4 * k, life: .9, col: [.62, .60, .56], a: .4, drag: 2 }); } const q = clamp(700 / far, 0, 1); if (Math.random() < (e.big > .2 ? 1 : .34)) e.big > .2 ? sndBoom(e.pos, .22) : shot(e.big > .1 ? 420 : 1300, .07, .5 * q); }
function flakpuff(e) {
  const p = e.pos, far = len(sub(p, view.pos)), k = e.big; bit({ p, v: [0, 0, 0], r: Math.max(2.2 * k, far * .004), grow: far * .003, life: .07, col: [1, .70, .36], a: 1, glow: 1 }); GLIM.flash(p, [0, 0, 0], .12 * k); for (let i = 0; i < (few ? 3 : 5); i++) bit({ p: add(p, mul(anyDir(), 1.4 * k)), v: mul(anyDir(), 5 * k), r: 1.9 * k, grow: 4.4 * k, life: rand(4, 6.5), col: [.075, .072, .07], a: .86, drag: 1.6 });
  if (far < 1500) { snd('far' + (1 + (Math.random() * 2 | 0)), { at: p, v: .9 * k, rate: 1.35 }); if (far < 130) { view.shake = Math.max(view.shake, .62 * (1 - far / 150)); try { navigator.vibrate?.(16); } catch {} } }
}

/* ---------- 照明弾 ----------
   duty.flares: { at: [x, z], h: 高さ, every: 落とす間隔(秒), n: 一度の数 }。落下傘でゆっくり降りながら、真昼のように海を照らす */
function heaven(dt) {
  const q = S.sky; if (!q || !fight) return; q.t += dt; const w = fight, foe = w.foe?.alive ? w.foe : w.wards.find(o => o.alive); if (q.t >= q.next && !w.over) { q.next = q.t + (q.every || 42); const c = foe ? foe.pos : q.at ? [q.at[0], 0, q.at[1]] : w.me.pos, a = rand(0, 6.28); for (let i = 0; i < (q.n || 2); i++) S.lights.push({ p: [c[0] + Math.cos(a) * (i - .5) * 760 + rand(-120, 120), (q.h || 620) + i * 40, c[2] + Math.sin(a) * (i - .5) * 760 + rand(-120, 120)], t: -i * 1.4, T: 58 }); w.fx.push({ k: 'call', what: 'lume', t: w.t }); }
  GLIM.sky.length = 0; for (let i = S.lights.length - 1; i >= 0; i--) { const l = S.lights[i]; l.t += dt; if (l.t < 0) continue; if (l.t > l.T) { S.lights.splice(i, 1); continue; } l.p = add(l.p, [1.6 * dt, -4.4 * dt, .7 * dt]); const e = smooth(l.t / 1.2) * (1 - smooth((l.t - l.T + 5) / 5)) * (.93 + .07 * Math.sin(l.t * 31) * Math.sin(l.t * 17)), far = len(sub(l.p, view.pos)); GLIM.sky.push({ p: l.p, s: 1.5e6 * e, c: [1, .87, .66], w: 900 }); fx.puff(l.p, Math.max(3.2, far * .0060), 0, 0, [1, .93, .78], e, 1, 1); fx.puff(l.p, Math.max(26, far * .045), 0, 0, [1, .82, .55], .13 * e, 1, 1); for (let j = 1; j < 9; j++) fx.puff(add(l.p, [-1.6 * j * 1.4, 4.4 * j * 1.4 + 3, -.7 * j * 1.4]), 1.6 + j * .8, j & 3, j, [.7, .69, .66], .28 * e * (1 - j / 9), 0, 0); }
}

/* ---------- 橋の、撃たれない部分 ----------
   b: { at: [x, z] 真ん中, head: 向き(度), n: 径間の数, up: 軌条の高さ, live: 標的になる径間の番号 } */
function bridge(b) {
  const g = new THREE.Group(), M = SURFKIT.paints()[0], a = b.head * DEG, f = [Math.sin(a), 0, -Math.cos(a)], L = 36, at = i => [b.at[0] + f[0] * (i - (b.n - 1) / 2) * L, b.up, b.at[1] + f[2] * (i - (b.n - 1) / 2) * L], put = (geo, p, sy = 1) => { const m = new THREE.Mesh(geo, M); m.position.fromArray(p); orient(m, f, UP, cross(f, UP)); m.scale.set(1, sy, 1); g.add(m); return m; };
  for (let i = 0; i < b.n; i++) if (!b.live.includes(i)) put(SURFKIT.geoOf('span'), at(i)); for (let i = 0; i <= b.n; i++) put(SURFKIT.geoOf('pier'), add(at(i - .5), [0, -1.8, 0]));
  // 取り付けの土手。地面に着くまで伸ばす
  const q = SURFKIT.carve(), C = SURFKIT.C, H = b.up - .3, W = 3.0; for (const s of [-1, 1]) { const x0 = b.n * L / 2 * s; let prev = null; for (let k = 0; k <= 26; k++) { const x = x0 + s * k * 9, p = [b.at[0] + f[0] * x, 0, b.at[1] + f[2] * x], r = cross(f, UP), y = z => Math.max(-1.5, groundAt(p[0] + r[0] * z, p[2] + r[2] * z)) - .4, yl = Math.min(H - .1, y(-W - 9)), yr = Math.min(H - .1, y(W + 9)), wl = W + (H - yl) * 1.5, wr = W + (H - yr) * 1.5, row = [[x, yl, -wl], [x, H, -W], [x, H, W], [x, yr, wr]]; if (prev) for (let j = 0; j < 3; j++) q.quad(prev[j], row[j], row[j + 1], prev[j + 1], j === 1 ? C.ballast : [.105, .115, .060]); if (k < 26) for (const z of [-.72, .72]) q.block(Math.min(x, x + s * 9), Math.max(x, x + s * 9), H + .02, H + .17, z - .04, z + .04, [.16, .12, .10]); if (k < 26) for (let j = 0; j < 9; j++) q.block(x + s * j - .12, x + s * j + .12, H - .06, H + .06, -1.3, 1.3, [.055, .042, .032]); prev = row; } } put(q.geo(), [b.at[0], 0, b.at[1]]); g.userData.land = 1; scene.add(g); return g;
}

/* 走る車が巻き上げる土ぼこり。生まれた時刻で場所が決まるので、道の上に残って薄れていく */
function dust(w) { const now = w.now + lag, G = few ? .42 : .28, M = few ? 6 : 11; for (const o of w.wards) { if (!o.alive || o.sunk || o.p.surf !== 'land' || o.V < 2) continue; const far = len(sub(o.pos, view.pos)); if (far > 5200) continue; const r = cross(o.f, UP), k = clamp(o.V / 9, .4, 1.5); for (let i = 0; i < M; i++) { const a = now % G + i * G, x = a / (G * M), h = hash(Math.floor(now / G) - i + o.no * 31); fx.puff([o.pos[0] - o.f[0] * (4 + o.V * a) + r[0] * (h - .5) * 3 + WIND[0] * a * .5, o.pos[1] + .8 + 1.9 * a ** .7, o.pos[2] - o.f[2] * (4 + o.V * a) + r[2] * (h - .5) * 3 + WIND[2] * a * .5], (1.5 + 2.5 * a ** .7) * k, i & 3, h * 6.28, [.40, .33, .22], .46 * (1 - x) ** 1.2 * smooth(a / .3), 0, 0); } } }
/* ---------- 毎フレーム ---------- */
function step(dt) { racks(); for (const o of fight.wards) if (o.pop) popTop(o, dt); }
/* fx.begin と fx.end の間 */
function draw(dt) {
  const w = fight; heaven(dt); if (w.play) dust(w); for (const q of S.blaze) burnAt_(q, dt, few || S.blaze.length > 5); for (const m of w.ords) { const p = mad(m.pos, m.v, lag); if (m.K.len > .9 || len(sub(p, view.pos)) < 500) flyBird(m, p, m.v); if (!m.K.bomb) motor(p, m.v, m.t, m.K, clock); }
  const now = w.now + lag; for (const m of w.tape.ords) if (!m.K.bomb && now - m.now < m.K.burn + 5) plume(m, now, m.live ? mad(mad(m.pos, m.v, lag), norm(m.v), -m.K.len / 2) : null); if (prefs.hour === 'night' || prefs.hour === 'dusk') for (const o of w.wards) if (o.alive && o.type !== 'span' && o.type !== 'semi' && o.type !== 'flak' && o.type !== 'heavy') { const v = seen[o.slot]; if (v?.pos && o.p.surf === 'land') for (const s of [-1, 1]) fx.puff(add(v.pos, add(mul(v.n, o.p.len * .46), mul(v.r, s * .7))), Math.max(.35, len(sub(v.pos, view.pos)) * pxSize() * 2.2), 0, 0, [1, .9, .7], .5, 1, 1); }
}
function event(e) {
  if (e.k === 'crump') { crump(e); return true; } if (e.k === 'aagun') { aagun(e); return true; } if (e.k === 'flakpuff') { flakpuff(e); return true; }
  if (e.k === 'loose') { if (!fight.play) voiceGround('loose', e); const mine = e.of === fight.me, p = e.m.pos; if (!e.m.K.bomb) { if (!(mine && cam.pit)) bit({ p, v: mul(e.of.f, e.of.V * .9), r: .6, grow: 2, life: .2, col: [1, .8, .5], a: .8, glow: 1 }); snd('fox', { at: mine ? undefined : p, v: mine ? .55 : .5, rate: rand(1.15, 1.4) }) || shot(700, .3, mine ? .8 : .3); } else shot(180, .16, mine ? 1.2 : .3, 'lowpass'); if (mine) { once.msl = 0; view.shake = Math.max(view.shake, e.m.K.bomb ? .3 : .16); } return true; } return false;
}

/* ---------- 着弾点の印 ----------
   進む向きの印から線を下ろし、いま撃てば落ちる所に点を置く(実機の CCIP と同じ見せ方)。輪は武器の効く広さ。標的が輪に入れば赤くなる */
function hud(me, foe) {
  S.pip = S.col = null; if (!onSurf(foe) || !me.alive || fight.over) return false; const s = bearOn(fight, me, foe); if (!s.K || !s.F) return false; const ink = INK, dark = 'rgba(4,14,32,.42)', P = spot(s.F.p), v = spot(mad(vis(me).pos, me.f, 1200)), good = s.fit < 1, col = good && foe.alive ? RED : s.r < (s.K.bomb ? 1700 : 1500) ? GOLD : ink; S.near += ((good ? 1 : 0) - S.near) * .2;
  if (v.on) { for (const [w, k] of [[3.4, dark], [1.4, ink]]) { arcAt(v.x, v.y, 6, 0, 6.3, w, k); line(v.x - 15, v.y, v.x - 6, v.y, w, k); line(v.x + 6, v.y, v.x + 15, v.y, w, k); line(v.x, v.y - 6, v.x, v.y - 12, w, k); } }
  if (!P.on) return true; const low = H - 14, y = Math.min(P.y, low), k = P.y > low ? (low - v.y) / Math.max(1, P.y - v.y) : 1, x = v.on ? lerp(v.x, P.x, k) : P.x, R = clamp(s.K.R * 1.5 * focal() / P.z, 9, 60); if (v.on) { const d = Math.hypot(x - v.x, y - v.y), a = Math.min(1, 8 / Math.max(1, d)), b = Math.max(a, 1 - (P.y > low ? 0 : R) / Math.max(1, d)); for (const [w, c] of [[3.4, dark], [1.3, ink]]) line(lerp(v.x, x, a), lerp(v.y, y, a), lerp(v.x, x, b), lerp(v.y, y, b), w, c); }
  S.col = v.on ? [Math.min(v.x - 17, x - (P.y > low ? 0 : R)) - 2, Math.min(v.y - 13, P.y - R) - 2, Math.max(v.x + 17, x + (P.y > low ? 0 : R)) + 2, Math.max(v.y + 8, Math.min(low, P.y + R)) + 2] : null; if (P.y > low) return true; for (const [w, c] of [[4, dark], [1.8, col]]) { arcAt(P.x, P.y, R, 0, 6.3, w, c); g.fillStyle = c; g.beginPath(); g.arc(P.x, P.y, w * .9, 0, 6.3); g.fill(); } if (good && foe.alive) { const y0 = P.y - R - 14, b = foeTagBox, y1 = b && P.x + 28 > b[0] && P.x - 28 < b[2] && y0 + 9 > b[1] && y0 - 9 < b[3] ? P.y + R + 16 : y0; shootY = y1; if (calm.matches || Math.sin(clock * 34) > -.5) fight.play || text(s.K.bomb ? 'DROP' : 'FIRE', P.x, y1, slimW() ? 17 : 20, { b: 1, c: RED }); } S.pip = P; return true;
}
/* ボタンに出す [武器の名, 言葉, 残り, 段]。標的が地上や海にいる間だけ、미사일 のボタンがこれに替わる */
function button(me) { const q = ordOf(me, fight.foe), A = q || me.ord.L[0], s = q && bearOn(fight, me, fight.foe), good = s?.K && s.fit < 1 && s.r < 1500; return [A.K.name, A.K.word, q ? q.n : 0, !q ? 'out' : good ? 'now' : s?.K && s.r < 1500 ? 'go' : '']; }
/* 上の行に出す助言。引き起こしの時だけは急ぎの色 */
function advise(me, foe) {
  if (me.save) return [$t('groundfx_1'), GOLD]; if (note || !onSurf(foe) || !foe.alive) return null; const s = aimAt(me, foe, 0), q = ordOf(me, foe), jet = me.p.engine !== 'prop', h = me.pos[1] - foe.pos[1]; if (fight.t < 7) return null; if (s.off > 1.2 && s.r < 1500) return [$t('groundfx_2'), INK]; if (s.off < .5 && s.r < (jet ? 2600 : 1900) && s.r > 700 && h < 90) return [$t('groundfx_3'), INK]; if (s.off < .35 && s.r < 1500 && q) return [q.K.bomb ? $t('groundfx_4') : touch ? $t('groundfx_5') : $t('groundfx_6'), INK]; return null;
}
/* ---------- 任務の一覧に出す絵 ----------
   本物の場所で、標的へ浅く降りていく自分の組を後ろから見る。近づき切ったら頭から繰り返す */
const V = { id: '', me: null, g: null, br: null, L: [], C: null, f: null };
function unview() { if (!V.id) return; V.g.removeFromParent(); V.br?.removeFromParent(); V.id = ''; V.me = V.br = null; V.L = []; for (const q of S.racks) q.g.removeFromParent(); S.racks = []; GLIM.sky.length = 0; if (world?.coast) world.coast.guests.length = 0; airU.uOld.value = 0; }
function preview(D, id, dt, r) {
  const d = D.duty, jet = AIRCRAFT[D.me].engine !== 'prop'; if (!craft.me) return;
  if (V.id !== id || V.me !== craft.me) {
    unview(); V.id = id; V.me = craft.me; V.g = new THREE.Group(); V.g.userData.land = 1; scene.add(V.g); if (d.bridge) V.br = bridge(d.bridge); let n = 0; V.C = [0, 0, 0];
    for (const q of d.targets) { const P = AIRCRAFT[q.type], h = (q.head || 0) * DEG, R = q.road && laneOf(q.road).at(q.s), f = R ? R.f : [Math.sin(h), 0, -Math.cos(h)], p = R ? R.p : [q.at[0], 0, q.at[1]], y = P.surf === 'sea' ? 0 : Math.max(0, groundAt(p[0], p[2])) + (q.up || 0), c = SURFKIT.craftOf(q.type), at_ = [p[0], y, p[2]], [n_, u] = P.surf === 'land' && q.type !== 'span' ? lie(at_, f, P.len * .4, P.wide * .5) : [f, UP]; c.root.position.fromArray(at_); orient(c.root, n_, u, cross(n_, u)); if (c.shade) c.shade.visible = false; V.g.add(c.root); V.L.push({ p: at_, f, P, V: q.V ?? P.V, c }); if (q.key !== 0) { V.C = add(V.C, at_); n++; } }
    V.C = mul(V.C, 1 / Math.max(1, n)); V.f = horiz(sub(V.C, [d.from.at[0], 0, d.from.at[1]])); const o = { slot: 'me', type: D.me }; rig(o, d.rack); if (o.ord) rackUp(o);
  }
  airU.uOld.value = (BRIEF[id] ? dutyYear(id) : AIRCRAFT[D.me].year) < 1962 ? 1 : 0; const span_ = 11, T = calm.matches ? .55 : (clock % span_) / span_, L = jet ? lerp(1500, 430, T) : lerp(1050, 300, T), tall = r.width < r.height * .85, b = AIRCRAFT[D.me].b, U = UP, R0 = cross(V.f, U), aim = add(V.C, [0, 3, 0]), P = add(mad(V.C, V.f, -L), [0, Math.max(34, L * .27), 0]); { const g = Math.max(0, groundAt(P[0], P[2])) + 26; if (P[1] < g) P[1] = g; }
  const n = norm(sub(mad(aim, V.f, 60), P)), sway = Math.sin(clock * .5), E = add(add(mad(P, n, -(13 + b * 1.02)), mul(R0, b * (.50 + .10 * sway))), mul(U, b * .34)), look = norm(sub(mad(lerp3(P, aim, .10), U, b * (tall ? .1 : .06)), E)), fov = wideFov(tall ? 58 : 46);
  CX = r.left + r.width / 2; CY = r.top + r.height * .5; view.f = look; view.u = U; view.shake = 0; view.fov = fov; cam.pit = 0; aimCamera(E, look, U, fov, true);
  for (const s of ['foe', 'f2', 'f3', 'f4']) if (craft[s]) craft[s].root.visible = false;
  ['me', 'm2', 'm3', 'm4'].forEach((s, i) => { const c = craft[s], v = seen[s] || (seen[s] = {}); if (!c || i >= D.us) return; const w = Math.sin(clock * .7 + i * 2), q = i ? add(P, add(add(mul(R0, [1.75, 2.9, 4.2][i - 1] * b), mul(n, [30, 52, 74][i - 1])), mul(U, [1, 2.5, 4][i - 1] + w * .5))) : add(P, mul(U, w * .2)), nn = norm(sub(mad(aim, R0, i ? [40, -45, 80][i - 1] : 0), q)); setSeat(c, false); v.pos = q; v.n = nn; v.u = spin(flat(U, nn), nn, .05 * w + (i ? .03 : 0)); v.r = cross(nn, v.u); c.root.visible = true; c.root.scale.setScalar(1); c.root.position.fromArray(q); orient(c.root, nn, v.u, v.r); c.surfaces(.04 * w, .02, 0, .1); if (c.disc) c.disc.uT.value = clock * 23; });
  for (const o of V.L) if (o.P.id !== 'span') { const px = o.P.b * focal() / Math.max(12, len(sub(o.p, view.pos))); o.c.root.scale.setScalar(clamp(Math.sqrt(70 / px), 1, 2.6)); }      // 戦いの画面と同じく、遠い物は大きめに描く
  if (world.coast) { const W = world.coast.guests; W.length = 0; for (const o of V.L) if (o.P.surf === 'sea' && o.V > 3) { const l = clamp(o.V * 9, 60, 210) * (o.P.len < 16 ? .75 : 1); W.push([o.p[0] + o.f[0] * o.P.len * .42, o.p[2] + o.f[2] * o.P.len * .42, Math.atan2(o.f[2], o.f[0]), l, l * .34, prefs.hour === 'night' ? 1.25 : 1.1, o.V]); } }
  GLIM.sky.length = 0; world.update(camera, dt); light(P); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd;
  if (d.flares) for (const s of [-1, 1]) { const p = add(V.C, add(mul(R0, s * 260), [0, 330 + 60 * s - 3 * (clock % span_), 0])), far = len(sub(p, view.pos)); GLIM.sky.push({ p, s: 1.3e6, c: [1, .87, .66], w: 900 }); fx.puff(p, Math.max(3.2, far * .0060), 0, 0, [1, .93, .78], 1, 1, 1); fx.puff(p, Math.max(26, far * .045), 0, 0, [1, .82, .55], .13, 1, 1); }
  for (const s of ['me', 'm2', 'm3', 'm4'].slice(0, D.us)) if (craft[s]?.root.visible) jets({ type: craft[s].id }, seen[s], .85); moveBits(dt, fx); fx.end(); GLIM.frame?.();
}
const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/* 上の左の列に出す小さな形 */
function icon(x, y, o, c, k) { const L = o.p.surf === 'sea' ? [[-8, -1], [8, -3], [5, 3], [-6, 3]] : o.type === 'span' ? [[-8, 2], [-5, -4], [5, -4], [8, 2]] : [[-7, 3], [-7, -2], [1, -2], [3, -5], [6, -2], [7, 3]]; g.beginPath(); L.forEach(([a, b], i) => i ? g.lineTo(x + a * k, y + b * k) : g.moveTo(x + a * k, y + b * k)); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 2.4; g.strokeStyle = DIM; g.stroke(); if (o.alive) { g.fillStyle = c; g.fill(); } else { g.lineWidth = 1; g.strokeStyle = 'rgba(242,255,244,.45)'; g.stroke(); } }
return { S, mend, on, aiming, advise, preview, unview, icon, begin, clear, show, fell, step, draw, event, hud, button, bridge, surge, dirt };
})();
