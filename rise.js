'use strict';
/* ==================================================================
   1950年代の編の、出撃。브리핑が終わってから、操縦を渡すまで
     시동    止まった機体の鼻先を、下から。プロペラが重く回り始め、排気管が咳をして、かかる
     이륙    滑走路の端に置いたカメラ。低く飛び出した機体が、順に頭の上を越える
     편대    空。僚機が両脇に付く。任務の題
   脚は無いので、地上では上だけを写す。任務の区切り(tour.js)の頭で yield* RISE.go(w, P, {...}) と書く
     at [x, z, 方位]  L 越えていく機体の並び  title { no, name, when }  air 空の画のカメラ  say [[秒, 言葉の番号] …]
   ================================================================== */
const RISE = (() => {
const S = { on: false, t: 0, title: null, out: 0, node: null }, D2 = Math.PI / 180, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
/* 型ごとの、排気管の場所(機体座標)と、止まった時の鼻の上がり、かかる時の煙の色 */
const NOSE = { p51: { ex: [[3.55, .15, .44], [3.1, .15, .47], [2.7, .15, .49], [2.35, .15, .50]], pit: 11, h: 2.05, look: [2.1, .32], r: 1 }, t6: { ex: [[2.0, -.35, .62], [1.8, -.38, .64]], pit: 10, h: 1.9, look: [2.0, .10], r: 1.1 }, ki9: { ex: [[1.65, -.42, .40], [1.5, -.46, .40]], pit: 9, h: 1.75, look: [1.5, .15], r: 1.1 }, f86: { ex: [], pit: 0, h: 1.9, look: [2.4, 0], r: 1 } };
const blades = c => { const L = []; c.root.traverse(o => { if (o.isMesh && o.userData.node === 'blades') L.push(o); }); return L; };
/* プロペラの向き。k 0 羽根 … 1 円板 */
function prop(o, a, k) { const c = craft[o.slot]; if (!c) return; for (const b of blades(c)) { b.visible = k < .96; b.rotation.x = a; } if (c.disc?.uA) c.disc.uA.value = k; }
const still = { k: 'still', fly() {} }, stand = (o, x, z, az, q) => { const f0 = WAR.dirOf(az), f = norm(add(f0, [0, Math.tan(q.pit * D2), 0])), g_ = Math.max(0, groundAt(x, z)); WAR.put(o, [x, g_ + q.h, z], f, 1, { guard: 0 }); o.rail = still; o.thr = 0; return o; };
/* 機体の影を、滑走路の面へ(realm.js)。L 機体の並び */
function shades(L) { const K = REALM.S.now?.world.shared, s = airU.uSun.value; if (!K?.uShd) return; for (let i = 0; i < 4; i++) { const o = L?.[i], e = K.uShe.value[i]; if (!o || s.y < .03) { e.w = 0; continue; } const g_ = Math.max(0, groundAt(o.pos[0], o.pos[2])), h = Math.max(0, o.pos[1] - g_), f = horiz(o.f); K.uShd.value[i].set(o.pos[0] - s.x / s.y * h, o.pos[2] - s.z / s.y * h, f[0], f[2]); e.set(o.p.len, o.p.span ? o.p.span / 2 : o.p.len * .56, clamp(.07 + h * .022, .07, .5), .92); } }
/* 바퀴와 프로펠러 가 일으키는 흙과 눈 */
function kick(o, k = 1, back = 0) { const q = REALM.STRIP[REALM.S.on]; if (!q || Math.random() > k * (few ? .35 : .8)) return; const kind = q[3], w = kind === 3 ? 1 : kind === 1 ? .55 : kind === 2 ? .35 : .08, f = horiz(o.f), r = cross(f, UP), g_ = Math.max(0, groundAt(o.pos[0], o.pos[2])), Ls = airU.uSunE.value, K = airU.uSkyE.value, sc = kind === 3 ? [.24, .25, .27] : [.105, .080, .052], c = [0, 1, 2].map(i => (Ls.getComponent(i) * .55 + K.getComponent(i) * 1.6) * sc[i]), p = add(o.pos, add(mul(f, -rand(3, 9) - back), mul(r, rand(-3.4, 3.4)))); bit({ p: [p[0], g_ + rand(.1, .5), p[2]], v: add(mul(f, -rand(4, 16)), add(mul(r, rand(-3, 3)), [0, rand(.8, 3.6), 0])), r: rand(.35, .8), grow: rand(1.6, 3.6) * (.6 + w), life: rand(.7, 1.7), col: c, a: rand(.14, .34) * w, drag: 1.5 }); }
const shoe = L => { for (const o of L) { const c = craft[o.slot]; if (c && !c.legs_ && BASE.GEAR[o.type]) { c.legs_ = BASE.legs(o.type); c.root.add(c.legs_); c.vane_ = BASE.blades(o.type); if (c.vane_) c.root.add(c.vane_); } } }, bare = () => { for (const k in craft) { const c = craft[k]; if (c?.legs_) { c.legs_.removeFromParent(); c.legs_ = null; c.vane_?.removeFromParent(); c.vane_ = null; } } };
const dim_ = () => airU.uSkyE.value.y < .05;      // 해 뜨기 전처럼 화면을 크게 연 때
const puff = (o, e, k, dark = 0) => { const v = vis(o); for (const s of [-1, 1]) { const p = local(v, [e[0], e[1], e[2] * s]), Ls = airU.uSunE.value, K = airU.uSkyE.value, c = [0, 1, 2].map(i => (Ls.getComponent(i) * .10 + K.getComponent(i) * .34) * lerp(1.2, .5, dark) * [.92, .96, 1.04][i]); bit({ p, v: add(mul(v.n, -rand(3, 8)), add(mul(v.r, s * rand(2.5, 6) * k), [0, rand(.6, 2.4), 0])), r: rand(.10, .20), grow: rand(1.0, 2.1) * k, life: rand(.7, 1.5), col: c, a: rand(.22, .42) * k, drag: 2.0 }); if (Math.random() < .30 * k) bit({ p, v: add(mul(v.r, s * 5), mul(v.n, -4)), r: rand(.07, .15) * (dim_() ? .6 : 1), grow: .35, life: rand(.03, .06), col: dim_() ? [1, .34, .07] : [1, .56, .20], a: dim_() ? .055 : .85, glow: 1 }); } };

/* 어두울 때, 배기관에서 나오는 불꽃。S.fire = [[機体, 強さ] …]。tour.js の P.paint から毎コマ呼ぶ */
function flames() { for (const [o, k] of S.fire || []) { const N = NOSE[o.type]; if (!N || k <= 0 || o.unseen) continue; const v = vis(o), T = performance.now() * .001; for (const [j, e] of N.ex.entries()) for (const s of [-1, 1]) { const f = (.60 + .40 * Math.sin(T * 47 + j * 2.1 + s * 1.7)) * k; for (let i = 0; i < 4; i++) { const u = i / 3, w = (.7 + .3 * Math.sin(T * 61 + i * 1.9 + j * 3)) * f; fx.puff(local(v, [e[0] - .10 - .15 * i, e[1] + .01 + .012 * i, (e[2] + .045 + .02 * i) * s]), lerp(.062, .040, u), 0, 0, [1, lerp(.50, .22, u), lerp(.16, .03, u)], lerp(.11, .035, u) * w, 1, 1); } fx.puff(local(v, [e[0] - .22, e[1], (e[2] + .08) * s]), .30, 0, 0, [1, .34, .08], .010 * f, 1, 1); } } }

/* ---------- 音 ---------- */
let raw = null; const BUF = {};
async function load() { if (raw) return raw; return raw = (async () => { try { const b = await (await pull('war/start.mp3')).arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(2, 1, 44100), T = window.STARTTAB || STAB; for (const k in T) BUF[k] = await new Promise((ok, no) => { const p = oc.decodeAudioData(b.slice(T[k][0], T[k][0] + T[k][1]), ok, no); p?.catch?.(no); }); } catch (e) { raw = null; console.warn('start', e.message || e); } })(); }
const STAB = {/*start*/ v12: [0, 79725], rad: [79725, 79725] };
function sound(k, v = 1, wait = 0) { if (!ac || !prefs.loud || !BUF[k]) return null; const s = ac.createBufferSource(), a = gain(v * volOf('vf'), bus.all); s.buffer = BUF[k]; s.connect(a); s.start(ac.currentTime + wait, .0851); s.onended = () => a.disconnect(); return S.node = { s, a }; }
const mute = (t = .12) => { const n = S.node; S.node = null; if (n) try { n.a.gain.setTargetAtTime(0, ac.currentTime, t); n.s.stop(ac.currentTime + t * 7); } catch {} };

/* ---------- 画 ---------- */
/* 시동。T 秒。cam [前, 右, 上] は鼻先から見た場所 */
function* ignite(w, o, q) {
  const N = NOSE[o.type] || NOSE.p51, [x, z, az] = q.at, T = q.T || 4.6, me = w.me; for (const p of w.all) if (p !== o) { p.unseen = 1; } stand(o, x, z, az, N); shoe([o]); shades([o]); if (o !== me) { WAR.put(me, add(o.pos, [0, 900, 0]), WAR.dirOf(az), 60, {}); me.rail = still; me.unseen = 1; } showPlane(o.slot, o, 0, true); wipe(); const catch_ = q.catch ?? 1.55; let a = rand(0, 6), om = 0, fed = 0, t = 0, hit = 0;
  const at0 = o.pos.slice(), [f, r] = WAR.axes(o), sd = q.side || 1, c = q.cam || [6.4, 3.3 * sd, -1.05], look = q.look || [1.5, 0, .36], fov = q.fov || 33; let jit = 0; const V = (f_, r_, u_) => add(at0, add(mul(f, f_), add(mul(r, r_), [0, u_, 0])));
  WAR.S.shot = { t: 0, cam(dt, t_) { const k = t_ / T, p = V(c[0] - .5 * k, c[1] - .28 * sd * k, c[2]), l = V(look[0], look[1], look[2]), j = jit * .0022; view.shake = 0; return { p, f: norm(add(norm(sub(l, p)), [j * Math.sin(t_ * 91), j * Math.sin(t_ * 73 + 1), j * Math.sin(t_ * 83)])), u: UP, fov, lo: .7 }; } }; post.cut(); if (N.ex.length) sound(q.snd || 'v12', q.v ?? .9);
  while (t < T && !S.skip) { const dt = yield; t += dt; const go = t - catch_; if (N.ex.length) { om = go < 0 ? t < .30 ? 0 : 3.4 * (.55 + .45 * Math.abs(Math.sin(t * 7.5))) * ss(.30, .55, t) : lerp(4, 74, ss(0, 1.35, go)) * (go < .8 ? .82 + .18 * Math.sin(go * 31) : 1); a += om * dt; const k = ss(20, 46, om); prop(o, a, k); if (go > -.42 && (hit -= dt) < 0) { hit = go < 0 ? .22 : go < .9 ? .028 : .06; const s_ = go < .9 ? 1.25 : .62; if (go > -.05 || Math.random() < .5) for (const e of N.ex) if (Math.random() < .75) puff(o, e, s_ * (go < 0 ? .7 : 1), go < .35 ? .4 : 0); } jit = go < 0 ? .5 * Math.abs(Math.sin(t * 15)) * (t > .3 ? 1 : 0) : 1.7 * Math.exp(-go * 1.4) + .7; o.pos = add(at0, [0, .006 * jit * Math.sin(t * 67), 0]); o.u = o.cu = norm(add(flat(UP, o.f), mul(r, .0045 * jit * Math.sin(t * 59)))); } else { o.pos = at0; } S.fire = q.fire ? [[o, go < 0 ? 0 : 1.6 * Math.exp(-go * 1.6) + .8]] : null; if (go > .5) kick(o, .5 * ss(.5, 2, go), 1); q.each?.(t, dt); }
  S.fire = null;
  for (const p of w.all) p.unseen = 0; prop(o, 0, 1); bare(); shades(); if (N.ex.length) mute(.10);
}
/* 이륙。L 機体の並び。1機ずつ gap 秒おきに、頭の上を越える */
function* pass(w, L, q) {
  const [x, z, az] = q.at, T = q.T || 4.4, D = WAR.dirOf(az), R = cross(D, UP), E = [x, Math.max(0, groundAt(x, z)) + (q.eye ?? 1.25), z], jet = L[0].p.engine !== 'prop', V = q.V || (jet ? 104 : 66), gap = q.gap ?? .78, t0 = q.first ?? 2.05; let t = 0; const by = L.map(() => 0), G = Math.max(0, groundAt(x, z));
  for (const p of w.all) p.unseen = L.includes(p) ? 0 : 1; L.forEach((o, i) => { WAR.put(o, E, D, V, { guard: 0 }); o.rail = still; o.thr = 1; }); const place = t => { L.forEach((o, i) => { const s = (t - t0 - i * gap) * V, up = clamp((s + V * (q.rot ?? 2.6)) / V, 0, 9), h = (q.low ?? 3.0) + 1.15 * up * up * (jet ? 1.5 : 1), d = [2.6, -5.2, 7.2, -9.5][i] * (q.wide ?? 1), p = add(E, add(mul(D, s), add(mul(R, d), [0, 0, 0]))); p[1] = Math.max(Math.max(0, groundAt(p[0], p[2])), G) + h; const pit = (2.6 + 4.6 * ss(0, 2.4, up)) * D2; o.pos = p; o.f = o.nose = norm(add(D, [0, Math.tan(pit), 0])); o.u = o.cu = flat(spin(UP, o.f, .035 * Math.sin(t * 2.1 + i * 2) - .02 * i), o.f); o.V = V; o.ground = G; o.d_ = s; }); shades(L); }; place(0); for (const o of L) showPlane(o.slot, o, 0, true); wipe(); let sh = 0;
  WAR.S.shot = { t: 0, cam(dt, t_) { const o = L[0], s = (t_ - t0) * V, n = Math.max(14, Math.abs(s)), k = ss(-.55, .75, t_ - t0), tilt = lerp(q.el ?? 3.2, (q.el ?? 3.2) + (q.tilt ?? 11), k), F = norm(add(mul(D, -1), add([0, Math.tan(tilt * D2), 0], mul(R, q.pan ?? .02)))), j = sh * .0032; void n; void o; view.shake = 0; return { p: E, f: norm(add(F, [j * Math.sin(t_ * 71), j * Math.sin(t_ * 97 + 1), j * Math.sin(t_ * 83)])), u: UP, fov: q.fov || 21, lo: 1 }; } }; post.cut(); SCENE.S.real = 0;
  /* side: 활주로 옆에서 따라 도는 카메라。앞의 기체를 쫓다가, 옆을 지날 때는 천천히 돌고, 마지막 기체를 배웅한다 */
  if (q.side) { const n = L.length, X = add(E, mul(R, q.side)); X[1] = Math.max(0, groundAt(X[0], X[2])) + 1.7; const lead = t => (t - t0) * V, last = t => (t - t0 - (n - 1) * gap) * V, t1 = t0 - 34 / V, t2 = t0 + (n - 1) * gap + .10; WAR.S.shot.cam = (dt, t_) => { const s = t_ < t1 ? lead(t_) : t_ < t2 ? lerp(-34, last(t2) + 4, ss(t1, t2, t_) ) : last(t_) + 4 * (1 - ss(t2, t2 + .4, t_)), P_ = add(E, add(mul(D, s), [0, 2.4 + 1.1 * ss(0, 160, s) * Math.max(0, s) * .10, 0])), a = Math.abs(s), j = sh * .0026; view.shake = 0; const f = norm(sub(P_, X)); return { p: X, f: norm(add(f, [j * Math.sin(t_ * 71), j * Math.sin(t_ * 97 + 1) + .006, j * Math.sin(t_ * 83)])), u: UP, fov: lerp(q.fov || 38, 13, ss(20, 260, a)), lo: 1 }; }; }
  S.fire = q.fire ? L.map(o => [o, .9]) : null;
  while (t < T && !S.skip) { const dt = yield; t += dt; place(t); sh = 0; L.forEach((o, i) => { if (o.d_ > -230 && o.d_ < 60) kick(o, .9, 2); sh = Math.max(sh, Math.exp(-Math.abs(o.d_) / (jet ? 70 : 46))); if (!by[i] && o.d_ > -V * (jet ? .75 : .62)) { by[i] = 1; SCENE.passBy(o); } }); q.each?.(t, dt); }
  S.fire = null; for (const p of w.all) p.unseen = 0; shades();
}
const wipe = () => { trails = {}; soot = {}; paths = {}; bits.length = 0; for (const k in craft) for (const l of craft[k]?.leaks || []) l.T = null; };
/* 편대。題を出して、自機のまわりを回り、いつもの後ろの視点で終わる。place() は、任務の始まりの並びを作る */
function* join_(w, P, q) {
  const me = w.me, T = q.T || 6.4; q.place?.(); for (const o of w.all) showPlane(o.slot, o, 0, true); wipe(); if (q.title) S.title = { ...q.title, t: 0 }; const A = q.cam || [[20, 9, -2.4], [6, 13, .8], [-13, 5, 3.2]], fv = q.fov || [30, 34, 44]; let t = 0; const F0 = horiz(me.f), R0 = cross(F0, UP);
  WAR.S.shot = { t: 0, hud: 0, cam(dt, t_) { const v = vis(me), m = v.pos || me.pos, c = SCENE.follow(dt, false), k = clamp(t_ / T, 0, 1), e = ss(q.to ?? .60, 1, k), u = clamp(k / (q.to ?? .60) * .86, 0, 1), i = u * (A.length - 1), a = Math.min(A.length - 2, i | 0), h = smooth(i - a), z = A[a].map((n, j) => lerp(n, A[a + 1][j], h)), fo = lerp(fv[a], fv[a + 1], h), p = add(m, add(mul(F0, z[0]), add(mul(R0, z[1]), [0, z[2], 0]))), aim = add(m, add(mul(F0, q.lead ?? 1.5), [0, .35, 0])), f = norm(sub(aim, p)); view.shake = 0; return { p: add(mul(p, 1 - e), mul(c.p, e)), f: e < .001 ? f : swing(f, c.f, e), u: norm(add(mul(UP, 1 - e), mul(c.u, e))), fov: Math.exp(lerp(Math.log(fo), Math.log(c.fov), e)) }; } }; post.cut();
  while (t < T && !S.skip) { const dt = yield; t += dt; q.each?.(t, dt); }
  WAR.S.shot = null; if (S.skip) { post.cut(); moveCamera(0, true); }
}
/* 決まった流れで続ける。steps ['ignite', …] の代わりに、q に書いた物だけを順に */
function* go(w, P, q) {
  if (WAR.S.same && !q.always) { q.place?.(); return; } S.on = true; S.skip = false; S.t = 0; P.hold = { thr: .8 }; P.mute = 1; WAR.S.black = 1; $('ffSkip').hidden = true; if (q.score !== 0) SCORE.play('go', 0, q.ignite ? 0 : q.pass ? 2 : 4); const say_ = (q.say || []).slice(), each = dt => { S.t += dt; while (say_.length && S.t >= say_[0][0]) COMM.say(say_.shift()[1], { keep: 9 }); }, lift = (t, from, T = .5) => { WAR.S.black = 1 - ss(from, from + T, t); }, dark = (t, end, T = .16) => { if (t > end - T) WAR.S.black = ss(end - T, end - .02, t); };
  const run = function* (g_) { let d = 0; while (true) { const n = g_.next(d); if (n.done) return; d = yield; each(d); } };
  if (q.ignite || q.pass) BASE.on(REALM.S.on, w.me.type === 'mig15' ? SCENE.bareOf(craft.me.kit).mat : craft.me?.coat?.mat); if (q.ignite && !S.skip) { const T = q.ignite.T || 4.6; yield* run(ignite(w, q.ignite.o || w.me, { ...q.ignite, each: t => { lift(t, .15, .7); dark(t, T); } })); WAR.S.black = 1; { let u = 0; while (u < .12 && !S.skip) u += yield; } }
  if (q.pass && !S.skip) { const T = q.pass.T || 4.4; yield* run(pass(w, q.pass.L || [w.me], { ...q.pass, each: t => { lift(t, 0, .22); dark(t, T); } })); WAR.S.black = 1; }
  BASE.off(); bare(); shades(); if (q.place_ && !S.skip) { const T = q.place_.T; yield* run((function* () { let t = 0; q.place_.in?.(); while (t < T && !S.skip) { const dt = yield; t += dt; lift(t, 0, .45); dark(t, T); } q.place_.out?.(); })()); WAR.S.shot = null; WAR.S.black = 1; }      // 지킬 곳을, 날아오르기 전에 먼저 보여 준다
  if (q.join !== 0) { if (S.skip) { S.title = q.title ? { ...q.title, t: 0 } : null; q.place?.(); for (const o of w.all) showPlane(o.slot, o, 0, true); wipe(); WAR.S.shot = null; WAR.S.black = 1; WAR.S.lift = 1; post.cut(); moveCamera(0, true); } else yield* run(join_(w, P, { title: q.title, place: q.place, ...(q.join || {}), each: t => lift(t, 0, .45) })); } else q.place?.();
  WAR.S.black = S.skip ? WAR.S.black : 0; P.hold = null; S.on = false; S.skip = false; mute(.05); $('ffSkip').hidden = true;
}
/* 題。左の下に、番号と名前と、時と所 */
function hud(dt) {
  const q = S.title; if (!q) return; q.t += dt; const T = 5.4, a = ss(.35, 1.1, q.t) * (1 - ss(T - .8, T, q.t)); if (q.t > T) { S.title = null; return; } if (a <= 0) return; const low = H < 480, z = low ? 36 : 50, x = Math.max(34, SL + 26), y = H * (low ? .60 : .66); g.save(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(2,8,18,.85)'; g.shadowBlur = 12; g.globalAlpha = a; g.fillStyle = 'rgba(255,255,255,.92)'; g.font = `600 ${low ? 14 : 17}px ${KR}`; g.fillText(q.no, x + 1, y - z * 1.06); g.font = `800 ${z}px ${KR}`; g.fillStyle = '#fff'; const n = Math.ceil(q.name.length * ss(.45, 1.25, q.t)); for (let i = 0; i < 2; i++) g.fillText(q.name.slice(0, n), x, y); g.globalAlpha = a * ss(1.1, 1.7, q.t); g.font = `500 ${low ? 14.5 : 18}px ${KR}`; g.fillStyle = 'rgba(255,255,255,.92)'; g.fillText(q.when, x + 1, y + z * .62); g.restore();
}
/* 途中でやめた時(다시 하기、표지로) */
function stop() { S.title = S.fire = null; if (!S.on) return; S.on = S.skip = false; mute(.05); bare(); shades(); BASE.off(); $('ffSkip').hidden = true; }
return { S, stop, flames, go, load, hud, ignite, pass, prop, get on() { return S.on; }, skip() { if (S.on) { S.skip = true; $('ffSkip').hidden = true; } } };
})();
