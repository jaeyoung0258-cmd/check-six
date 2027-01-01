'use strict';
/* ==================================================================
   2편(1970年代)。任務2の出だし。사곶 の砂浜を、輸送機が砂を巻き上げて走り出す → 空で題が出て、操縦を渡す
     SANDS.go(w, P, { W 輸送機, p, az 走り出す所と向き, title, place() 空での並び, join 空の画, say })
   砂浜の人と車は groundkit.js の積み木。輸送機は本物の機体に脚だけ足し、走るのは任務の軌道(tour2.js の haul)に任せる。だから、画が終わっても同じ滑走が続いている
   ================================================================== */
const SANDS = (() => {
const S = { G: null, node: null }, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1)), D2 = PI / 180, { carve, C, paints, blot } = SURFKIT, j = (c, k) => c.map(v => v * k);
/* C-54 の脚。前の車輪と、内側の発動機の下の2本 */
Object.assign(BASE.GEAR, { c54: { h: 3.2, pit: 0, main: [[-.35, -1.35, 4.05], [-.55, 3.92], .58, .74], tail: [[8.5, -1.2], [8.7], .44, .46] } });

const MEN = [[-19.5, -18.2], [-18.0, -19.3], [-14.4, -20.6], [-12.9, -21.3], [-5.4, -23.8], [-3.8, -23.0], [9.5, -25.6]];
/* ---------- 浜にいる人と物。前(+x)が走る向き、右(+z)が海。原点は輸送機が走り出した所 ---------- */
function folk() {
  const K = carve(), navy = [.030, .040, .062], ol = C.olive, kh = C.khaki, band = [.62, .62, .58];
  /* 帽子を押さえて見送る人。腕は片方だけ上げる */
  const man = (x, z, c, up) => { K.man(x, 0, z, c); K.rod([x, 1.72, z], [x, 1.80, z], .155, .13, 7, j(c, .8)); if (up) { K.rod([x + .02, 1.42, z + .27], [x + .20, 1.66, z + .36], .055, .05, 5, c, null); K.rod([x + .20, 1.66, z + .36], [x + .03, 1.79, z + .13], .05, .045, 5, j(c, .95)); } else K.rod([x, 1.42, z + .28], [x + .03, .88, z + .31], .055, .045, 5, j(c, .9)); };
  [[ol, 1], [kh, 0], [ol, 1], [navy, 1], [ol, 0], [ol, 1], [kh, 1]].forEach(([c, up], i) => man(...MEN[i], c, up));
  /* 担架。もう空いている */
  for (const s of [-1, 1]) K.rod([-17.6, .36, -21.9 + s * .28], [-15.3, .36, -22.4 + s * .28], .028, .028, 5, C.wood); K.quad([-17.4, .33, -22.18], [-17.4, .33, -21.64], [-15.5, .33, -22.08], [-15.5, .33, -22.62], j(ol, 1.5)); for (const x of [-17.2, -15.7]) for (const s of [-1, 1]) K.rod([x, 0, -22.05 + s * .26], [x, .35, -22.05 + s * .26], .025, .025, 4, C.dark);
  return K.geo();
}
/* 影。太陽の反対へ、ぼけた楕円を敷く。軸は f, r, 上 の順で右手系になるように取る(逆にすると影が立ってしまう) */
function shade(G, x, z, l, w, h, rot = 0) { const u = airU.uSun.value, m = blot(), L = Math.min(5, 1 / Math.max(u.y, .15)), a = new THREE.Vector3(-u.x, 0, -u.z); m.userData.q = [x, z, l, w, h, rot, L, a]; G.add(m); return m; }
function lay(m, o, F, R) { const [x, z, l, w, h, rot, L, a] = m.userData.q, f = add(mul(F, Math.cos(rot)), mul(R, Math.sin(rot))), r = cross(UP, f), M = new THREE.Matrix4(); M.makeBasis(new THREE.Vector3(...f), new THREE.Vector3(...r), new THREE.Vector3(0, 1, 0)); m.quaternion.setFromRotationMatrix(M); const hx = a.x * L * h, hz = a.z * L * h; m.position.set(o[0] + F[0] * x + R[0] * z + hx * .5, o[1] + .07, o[2] + F[2] * x + R[2] * z + hz * .5); m.scale.set(l + Math.abs(hx * f[0] + hz * f[2]), w + Math.abs(hx * r[0] + hz * r[2]), 1); }
function build(o, F, R) {
  if (!S.G) {
    const G = S.G = new THREE.Group(); G.userData.land = 1; const put = (m, x, z, rot) => { const f = add(mul(F, Math.cos(rot)), mul(R, Math.sin(rot))); BASE.set(m, add(o, add(mul(F, x), mul(R, z))), f); G.add(m); };
    put(new THREE.Mesh(folk(), paints()[0]), 0, 0, 0); put(BASE.mesh('truck'), -19, -33, 2.5); put(BASE.mesh('truck'), -6, -35.5, 2.9); put(BASE.mesh('drums'), 6, -33, .3); put(BASE.mesh('crates'), -10.5, -31, .7); put(BASE.mesh('sock'), 26, -38, .6);
    S.sh = [shade(G, -19, -33, 6.4, 2.6, 2.2, 2.5), shade(G, -6, -35.5, 6.4, 2.6, 2.2, 2.9), shade(G, 6, -33, 3.8, 2.8, 1, .3), shade(G, -10.5, -31, 4.6, 2.4, 1, .7)]; for (const [x, z] of MEN) S.sh.push(shade(G, x, z, .6, .7, 1.7));
    S.big = [shade(G, 0, 0, 30, 4.4, 2.0), shade(G, .6, 0, 5.2, 37, 2.4), shade(G, -15, 0, 3.4, 13, 3.2)];
  }
  for (const m of S.sh) lay(m, o, F, R);
}

/* ---------- 音。四つの発動機と、砂の鳴る音 ---------- */
function roar(on) {
  const n = S.node; if (!on) { S.node = null; if (n) try { n.a.gain.cancelScheduledValues(ac.currentTime); n.a.gain.setTargetAtTime(0, ac.currentTime, .28); for (const s of n.s) s.stop(ac.currentTime + 2); } catch {} return; } if (!ac || !prefs.loud || n) return;
  const t = ac.currentTime, a = gain(0, bus.all), v = volOf('vf'), L = [], c = sndHas('e_drone', 'hi') ? sndClip('e_drone', 'hi') : null; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .5); if (c) for (const [r, q] of [[1.02, .46], [.985, .40]]) L.push(sndRing(c, a, q, r).s); const s = loop(bus.noise, filt('bandpass', 2300, .6, gain(.045, a))); L.push(s); S.node = { a, s: L };
}

/* ---------- 画 ---------- */
/* 砂。プロペラの後ろから、カメラの方へ流れてくる */
function blow(W, F, R, k, dt) {
  const Ls = airU.uSunE.value, K = airU.uSkyE.value, c = [0, 1, 2].map(i => (Ls.getComponent(i) * .16 + K.getComponent(i) * .80) * [.40, .325, .225][i]), g_ = W.ground || 0; S.tick = (S.tick || 0) + dt * (few ? 34 : 78) * k;
  while (S.tick > 1) { S.tick--; const s = -rand(3, 26), d = (Math.random() < .5 ? -1 : 1) * rand(2.5, 10.5), p = add(W.pos, add(mul(F, s), mul(R, d))); p[1] = g_ + rand(.08, .6); bit({ p, v: add(mul(F, -rand(15, 34)), add(mul(R, rand(-2.4, 2.4) + d * .18), [0, rand(.3, 2.7), 0])), r: rand(.25, .7), grow: rand(1.6, 4.2), life: rand(.8, 1.9), col: c, a: rand(.04, .13), drag: .95 }); }
}
function* roll(w, q) {
  const W = q.W, F = WAR.dirOf(q.az), R = cross(F, UP), g_ = Math.max(0, groundAt(q.p[0], q.p[2])), o = [q.p[0], g_, q.p[2]], T = q.T || 5.0, at = (s, d, y) => add(o, add(mul(F, s), add(mul(R, d), [0, y, 0]))); let t = 0;
  for (const p of w.all) p.unseen = p === W ? 0 : 1; build(o, F, R); scene.add(S.G); const c = craft[W.slot], legs = S.legs = c && BASE.legs('c54'); if (legs) c.root.add(legs); showPlane(W.slot, W, 0, true); trails = {}; soot = {}; paths = {}; bits.length = 0; roar(1); for (let i = 0; i < 26; i++) { blow(W, F, R, 1, .05); for (const b of bits) { b.t += .05; b.p = add(b.p, mul(b.v, .05)); } }
  const E = at(-52, -11.5, 1.35); WAR.S.shot = { t: 0, cam(dt, t_) { const u = vis(W).pos || W.pos, s = dot(sub(u, o), F), a = at(s * .86 + 4, lerp(-3.2, -.8, t_ / T), 4.5 - .2 * t_), n = .0016 + .0012 * Math.exp(-s / 40); view.shake = 0; return { p: E, f: norm(add(norm(sub(a, E)), [n * Math.sin(t_ * 61), n * Math.sin(t_ * 83 + 1), n * Math.sin(t_ * 71)])), u: UP, fov: lerp(wideFov(31), wideFov(25), ss(0, 1, t_ / T)), lo: 1 }; } }; post.cut(); SCENE.S.real = 0;
  { const k = clouds.sunlit; clouds.sunlit = () => 1; S.sky = () => { clouds.sunlit = k; S.sky = null; }; }      // 砂浜は日なた。雲の影に入ると、機体だけが青く沈んで透けて見える
  while (t < T && !RISE.S.skip) { const dt = yield; t += dt; const s = dot(sub(W.pos, o), F), k = dot(sub(W.pos, o), R); for (const m of S.big) { m.userData.q[0] = s + [0, .6, -15][S.big.indexOf(m)]; m.userData.q[1] = k; lay(m, o, F, R); } blow(W, F, R, 1 - .4 * ss(20, 60, s), dt); q.each?.(t, dt); }
  legs?.removeFromParent(); S.legs = null; scene.remove(S.G); for (const p of w.all) p.unseen = 0; roar(0); bits.length = 0; S.sky?.();
}
function* go(w, P, q) {
  const R = RISE.S, T = q.T || 5.0; WAR.S.black = 1; WAR.S.lift = 0; P.hold = { thr: .8 }; P.mute = 1; BINGO.hide(); R.on = true; R.skip = false; const say = (q.talk || []).slice(), G = roll(w, { ...q, T, each: t => { WAR.S.black = t > T - .18 ? ss(T - .18, T - .02, t) : 1 - ss(0, .45, t); while (say.length && t >= say[0][0]) COMM.say(say.shift()[1], { keep: 9, room: 1 }); } });
  { let d = 0; while (!G.next(d).done) d = yield; } WAR.S.black = 1; if (R.skip) { R.title = q.title ? { ...q.title, t: 0 } : null; q.place?.(); WAR.S.shot = null; post.cut(); moveCamera(0, true); R.on = R.skip = false; } else yield* RISE.go(w, P, { title: q.title, place: q.place, join: q.join, say: q.say, score: 0, always: 1 }); WAR.S.lift = 1; P.hold = null; P.mute = 0;
}
/* 途中でやめた時 */
function stop() { if (S.G) S.G.removeFromParent(); if (S.legs) { S.legs.removeFromParent(); S.legs = null; } roar(0); S.sky?.(); }
window.SANDS_ = stop;
return { roar, S, go, stop };
})();
