'use strict';
/* ==================================================================
   2편(1970年代)。任務1と2の間の画。落ちた 미그-17 を、海軍の救難艦が海から引き上げる
     CODA.SHOTS.salvage   동력선 대신 구조함。右舷の起重機に、尾から吊られた機体が水を垂らしながら上がってくる
   船は積み木(groundkit.js の carve)で組む。機体は本物の型から、片方の翼をちぎって使う(wreck.js の sever)
   ================================================================== */
const SALVAGE = (() => {
const AT = [-1700, 5750], AZ = 66, S = { G: null, ship: null, mig: null, line: null, hide: [], tick: 0, clank: 0, node: null }, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1)), D2 = PI / 180;
const HOOK = [-19, 12.6, 12.2];      // 起重機の先(船の座標)

/* ---------- 구조함。長さ 65m ---------- */
function ship_() {
  const K = SURFKIT.carve(), C = SURFKIT.C, g = [.112, .128, .140], g2 = [.140, .157, .168], deck = [.075, .088, .086], dark = C.dark, j = (c, k) => c.map(v => v * k), vest = [.42, .105, .018], navy = [.030, .040, .062];
  K.hull([[-32.5, 4.7, 3.5, 4.3, .55, -1.5], [-27, 5.8, 3.4, 5.5, .5, -3], [-14, 6.25, 3.4, 6.1, .5, -4], [2, 6.3, 3.6, 6.15, .5, -4.2], [13, 5.9, 4.5, 5.3, .6, -4.2], [23, 3.9, 5.7, 2.9, .9, -3.8], [30, 1.5, 6.9, .9, 1.7, -2.5], [33.6, .05, 7.5, .04, 3.8, 1.0]], g, [.030, .030, .034], deck, .95);
  /* 船体の板の継ぎ目と、舷側の防舷材 */
  for (const s of [-1, 1]) { K.quad([-31, 2.05, 4.62 * s], [-31, 2.25, 4.66 * s], [12, 2.45, 5.72 * s], [12, 2.25, 5.66 * s], j(g, .62)); for (let x = -26; x < 10; x += 6) K.rod([x, .9, 6.35 * s], [x, 2.3, 6.45 * s], .30, .30, 8, C.tyre, C.tyre); }
  /* 錆の垂れ、吃水の目盛り、錨。舷側の面に、少し浮かせて貼る */
  const sec = [[-32.5, 4.7, 3.5, 4.3, .55], [-27, 5.8, 3.4, 5.5, .5], [-14, 6.25, 3.4, 6.1, .5], [2, 6.3, 3.6, 6.15, .5], [13, 5.9, 4.5, 5.3, .6], [23, 3.9, 5.7, 2.9, .9], [30, 1.5, 6.9, .9, 1.7]], side = (x, y) => { let i = 0; while (i < sec.length - 2 && sec[i + 1][0] < x) i++; const A = sec[i], B = sec[i + 1], k = (x - A[0]) / (B[0] - A[0]), q = A.map((v, n) => v + (B[n] - v) * k); return lerp(q[3], q[1], clamp((y - q[4]) / (q[2] - q[4]), 0, 1)) + .018; }, patch = (x0, x1, y0, y1, c, e = 0) => { for (const s of [-1, 1]) { const a = [x0 + e, y0, side(x0, y0) * s], b = [x1 - e, y0, side(x1, y0) * s], c_ = [x1, y1, side(x1, y1) * s], d = [x0, y1, side(x0, y1) * s]; s > 0 ? K.quad(a, b, c_, d, c) : K.quad(d, c_, b, a, c); } }, rnd = seeded(1975);
  for (let x = -31.5; x < 29; x += 3.1) { const k = .90 + .17 * rnd(); patch(x, x + 3.06, 1.15 + .3 * clamp((x - 13) / 10, 0, 2), 2.05 + .4 * clamp((x - 13) / 8, 0, 3), j(g, k)); if (rnd() < .6) patch(x + .1, x + 1.5 + rnd(), .62 + .9 * clamp((x - 18) / 10, 0, 1.3), 1.12 + .9 * clamp((x - 18) / 10, 0, 1.2), j(g, .80 + .12 * rnd())); }
  for (let i = 0; i < 26; i++) { const x = -31 + 56 * rnd(), w = .05 + .10 * rnd(), y1 = 2.0 + 1.1 * rnd() + .16 * Math.max(0, x - 13), h = .5 + 1.3 * rnd(); patch(x, x + w, Math.max(.7 + .05 * Math.max(0, x - 13), y1 - h), y1, rnd() < .5 ? [.085, .040, .018] : [.090, .060, .036], w * .36); }
  for (const s of [-1, 1]) { const z = (side(24.5, 4.6) + .10) * s; K.rod([24.5, 4.9, z], [24.1, 3.2, z * .93], .09, .09, 6, dark); K.rod([23.5, 3.5, z * .97], [24.8, 3.3, z * .90], .12, .12, 6, dark); }
  /* 上の建物 */
  K.block(-4, 13, 2.7, 6.4, -4.7, 4.7, g2, j(deck, 1.1)); K.block(0, 12, 6.4, 9.0, -3.9, 3.9, g2, j(deck, 1.2), .1, .3, .05); K.block(4, 11.4, 9.0, 11.3, -3.4, 3.4, g2, j(deck, 1.3), .1, .4, .05); K.block(10.72, 11.16, 9.75, 10.75, -3.0, 3.0, C.glass); for (const s of [-1, 1]) { K.block(5, 10.4, 9.75, 10.7, s * 3.34 - .05, s * 3.34 + .05, C.glass); for (const x of [-2.6, -.6, 1.4, 3.4, 5.4, 7.4, 9.4]) K.rod([x, 4.9, s * 4.66], [x, 4.9, s * 4.76], .22, .22, 9, C.glass); for (const x of [1.4, 3.4, 8.4]) K.rod([x, 7.8, s * 3.86], [x, 7.8, s * 3.95], .20, .20, 9, C.glass); K.block(-1.2, -.3, 2.7, 4.7, s * 4.66 - .06, s * 4.72 + .06, j(g, .55)); }
  for (const s of [-1, 1]) for (const [x0, x1, y, w] of [[-4, 0, 6.4, 4.6], [0, 4, 9.0, 3.8], [4, 11.4, 11.3, 3.3]]) { for (let x = x0; x <= x1; x += 1) K.rod([x, y, s * w], [x, y + 1.0, s * w], .025, .025, 4, j(g, .9), null); for (const h of [.5, 1.0]) K.rod([x0, y + h, s * w], [x1, y + h, s * w], .022, .022, 4, j(g, .9), null); }
  /* 煙突、小さい艇 */
  K.block(-3.2, .2, 6.4, 11.2, -1.5, 1.5, g, dark, .25, .5, .15); K.block(-3.05, -.15, 10.4, 11.25, -1.42, 1.42, dark, [.008, .008, .009], .05, .1, .02); for (const s of [-1, 1]) { K.hexa([[-2.9, 6.9, s * 3.2 - .55], [1.9, 6.9, s * 3.2 - .55], [1.9, 6.9, s * 3.2 + .55], [-2.9, 6.9, s * 3.2 + .55]], [[-3.3, 7.9, s * 3.2 - .95], [2.5, 8.1, s * 3.2 - .95], [2.5, 8.1, s * 3.2 + .95], [-3.3, 7.9, s * 3.2 + .95]], [.30, .31, .31], [.20, .19, .15]); for (const x of [-2.6, 1.8]) K.rod([x, 6.4, s * 2.2], [x, 9.4, s * 3.2], .09, .08, 6, g2); }
  /* 前の帆柱と、後ろの起重機の柱 */
  K.rod([6, 11.3, 0], [5.6, 20, 0], .24, .12, 8, g2); K.rod([5.8, 15.2, -2.4], [5.8, 15.2, 2.4], .07, .07, 5, g2); K.block(5.2, 6.6, 13.2, 13.5, -.9, .9, g2); K.rod([6, 13.5, 0], [6, 14.0, 0], .9, .9, 10, j(g2, 1.1)); for (const s of [-1, 1]) K.rod([2.5, 11.3, 1.8 * s], [5.7, 16.6, 0], .08, .07, 5, g2);
  K.rod([-8, 2.5, 0], [-8, 17.5, 0], .48, .32, 10, g2); K.rod([-8, 15.8, -2.2], [-8, 15.8, 2.2], .14, .14, 6, g2); for (const s of [-1, 1]) K.rod([-4.2, 6.4, 3.6 * s], [-8, 15.6, .2 * s], .10, .10, 6, g2);
  K.rod([-8.4, 5.2, .5], HOOK, .30, .17, 9, [.33, .23, .05]); for (const d of [-.25, .25]) K.rod([-8, 17.0, d * 4], [HOOK[0] + .2, HOOK[1] + .25, HOOK[2] + d], .035, .035, 4, dark, null); K.rod([HOOK[0], HOOK[1] - .5, HOOK[2] - .18], [HOOK[0], HOOK[1] - .5, HOOK[2] + .18], .34, .34, 10, dark); K.rod([-8, 15.6, -1.5], [-30, 3.2, -4], .03, .03, 4, dark, null); K.rod([5.6, 19.2, 0], [-8, 17.2, 0], .025, .025, 4, dark, null); K.rod([5.6, 19.2, 0], [32, 7.2, 0], .025, .025, 4, dark, null);
  /* 甲板の物。巻揚機、綱、浮き、箱 */
  K.block(-13, -10.2, 2.5, 3.1, -1.6, 1.6, j(g, .7)); K.rod([-11.6, 3.5, -1.5], [-11.6, 3.5, 1.5], .62, .62, 12, [.13, .10, .06], j(g, .6)); for (const s of [-1, 1]) K.rod([-11.6, 3.5, 1.55 * s], [-11.6, 3.5, 1.7 * s], .95, .95, 12, j(g, .8)); K.block(-27, -23, 2.45, 3.3, -2.8, -.6, [.085, .078, .050], [.11, .10, .065], .1, .1, .1); K.block(-22, -20.4, 2.45, 3.5, -4.2, -2.6, [.12, .10, .06]); for (const [x, z] of [[-29, 2.2], [-28.1, 2.9], [-28.4, 1.5]]) K.rod([x, 2.5, z], [x, 3.5, z], .42, .42, 10, [.30, .055, .02], [.34, .07, .03]);
  K.rod([20.5, 5.0, 0], [20.5, 6.1, 0], .9, .8, 10, g); K.rod([20.9, 6.5, 0], [24.3, 7.0, 0], .10, .07, 6, dark); K.block(19.6, 21.2, 6.0, 7.1, -.8, .8, g2, j(g2, 1.1), .1, .3, .1);
  /* 右舷に寄って見ている人たち */
  for (const [x, z, c, s] of [[-24.2, 4.9, navy, 0], [-22.9, 5.1, vest, 0], [-20.6, 5.2, navy, 0], [-17.4, 5.3, vest, 0], [-16.2, 5.1, navy, 0], [-13.9, 3.3, navy, 0], [-26.0, 1.3, vest, 0], [-12.6, -.4, navy, 0]]) SQUID.man(K, x, 2.5, z, { c, cap: c === vest ? [.30, .31, .31] : [.42, .42, .40], face: 60 + 47 * (Math.abs(x * 7) % 2), arms: z > 4.8 ? [[.34, 1.02, -.2], [.34, 1.02, .2]] : undefined, sit: s }); for (const s of [-1, 1]) SQUID.man(K, 7.5 + s * 1.4, 11.3, 2.5, { c: navy, cap: [.42, .42, .40], face: 95 + 20 * s, arms: [[.3, 1.05, -.2], [.3, 1.05, .2]] });
  return K.geo();
}
/* 薄い旗や看板は付けない。船の形だけで分かる */

/* ---------- 組み立て ---------- */
function build() {
  if (S.G) return; const G = S.G = new THREE.Group(); G.userData.land = 1; S.ship = new THREE.Mesh(hull(), SURFKIT.paints()[0]); S.ship.castShadow = false; G.add(S.ship); S.line = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 1, 5), new THREE.MeshBasicMaterial({ color: 0x0b0c0e })); G.add(S.line); S.sling = [-1, 1].map(() => { const o = new THREE.Mesh(S.line.geometry, S.line.material); G.add(o); return o; });
  const kit = kitNow.mig17; if (kit) { S.mig = makeAircraft(kit); Object.assign(S.mig, { kit, look: LOOK.mig17, slot_: 'salv' }); S.mig.root.traverse(o => { o.castShadow = false; }); G.add(S.mig.root); }
}
const F = WAR.dirOf(AZ), R = cross(F, UP), world_ = (q, y = 0) => [AT[0] + F[0] * q[0] + R[0] * q[2], q[1] + y, AT[1] + F[2] * q[0] + R[2] * q[2]];
function basis(m, f, u) { const r = norm(cross(f, u)), v = cross(r, f), M = new THREE.Matrix4(); M.makeBasis(new THREE.Vector3(...f), new THREE.Vector3(...v), new THREE.Vector3(...r)); m.quaternion.setFromRotationMatrix(M); return [f, v, r]; }
/* 吊られた機体。頭が下、尾が上。水の中から、ゆっくり上がる */
function pose(t) {
  const roll = .011 * Math.sin(t * .62), pit = .006 * Math.sin(t * .47 + 1), y = .10 * Math.sin(t * .55), u = norm(add(UP, add(mul(R, roll), mul(F, pit)))), f = flat(F, u); S.ship.position.set(AT[0], y, AT[1]); basis(S.ship, f, u); const tip = add([AT[0], y, AT[1]], add(add(mul(f, HOOK[0]), mul(u, HOOK[1] - .8)), mul(cross(f, u), HOOK[2])));
  const k = S.k = ss(-.6, 11.5, t) ** .85, sw = .035 * Math.sin(t * .93) + .02 * Math.sin(t * 1.7), n = norm(add([0, -1, 0], add(mul(F, .30 + sw), mul(R, .16 + .5 * sw)))), top = lerp(-.4, 8.3, k), d = S.mig ? S.mig.root : null, hook = [tip[0] + .4 * sw, top + 2.3, tip[2] - .4 * sw]; if (d) { const at = add([hook[0], top - .5, hook[2]], mul(n, 2.9)); d.position.fromArray(at); S.axes = basis(d, n, norm(add(mul(F, .78), add(mul(R, .55), [0, .2, 0])))); S.at = at; }
  const cord = (o, a, b, w = 1) => { const L = sub(b, a); o.position.fromArray(add(a, mul(L, .5))); o.scale.set(w, len(L), w); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...norm(L))); }; cord(S.line, hook, tip); if (S.axes) S.sling.forEach((o, i) => cord(o, add(S.at, add(mul(S.axes[0], -2.9), add(mul(S.axes[2], (i ? 1 : -1) * .70), mul(S.axes[1], .1)))), hook, .8));
}

/* ---------- 音 ---------- */
/* 波が船腹を洗う音と、巻揚機のうなり */
function sea(on) {
  if (!on) { const n = S.node; S.node = null; if (n) try { n.a.gain.setTargetAtTime(0, ac.currentTime, .25); for (const s of n.s) s.stop(ac.currentTime + 1.6); } catch {} return; } if (!ac || !prefs.loud || S.node) return;
  const t = ac.currentTime, a = gain(0, bus.all), v = volOf('vf'), w = gain(.10, a), s1 = loop(bus.noise, filt('bandpass', 420, .5, w)), lfo = ac.createOscillator(), lg = gain(.055, w.gain), m = gain(.030, a), o = ac.createOscillator(), o2 = ac.createOscillator(); lfo.frequency.value = .17; lfo.connect(lg); lfo.start(); o.type = o2.type = 'sawtooth'; o.frequency.value = 47; o2.frequency.value = 94.6; const lp = filt('lowpass', 310, .8, m); o.connect(lp); o2.connect(lp); o.start(); o2.start(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 1.1); S.node = { a, s: [s1, lfo, o, o2] };
}
/* 鎖が歯車に掛かる音 */
function clank() { if (!ac || !prefs.loud) return; const t = ac.currentTime + .01, v = .030 * volOf('vf') * (.7 + .6 * Math.random()); for (const [hz, q, d] of [[610, 1, .10], [1370, .7, .07], [2480, .4, .05]]) { const o = ac.createOscillator(), a = gain(0, bus.all); o.type = 'triangle'; o.frequency.value = hz * (.97 + .06 * Math.random()); o.connect(a); a.gain.setValueAtTime(v * q, t); a.gain.exponentialRampToValueAtTime(1e-5, t + d); o.start(t); o.stop(t + d + .02); o.onended = () => a.disconnect(); } }

/* ---------- 画 ---------- */
CODA.SHOTS.salvage = {
  sky: 1, cap: '1975년 4월, 백령도 앞바다', T: 11.2, talk: [[1.3, { who: 'N', s: '천천히 감아! 올라온다!' }], [4.6, { who: 'S', s: '라디오에선 천둥이라던데요.' }], [7.2, { who: 'N', s: '꼬리 달린 천둥이다. 덮어.' }]],
  load: async () => { await Promise.all([REALM.load(TOUR2.DAY), needKit('mig17')]); },
  in() { if (REALM.S.on !== TOUR2.DAY) REALM.show(TOUR2.DAY); build(); if (S.mig && !S.torn) { S.torn = 1; scene.add(S.G); S.G.updateMatrixWorld(true); const q = WRECK.sever(S.mig, 'wingR'); if (q) { q.g.removeFromParent(); WRECK.pieces.splice(WRECK.pieces.indexOf(q), 1); } for (const h of [[-2.2, .35, .62, .95], [-3.3, -.2, .55, .62], [-1.0, -.35, .70, 1.05], [.4, .3, .72, .8], [-4.6, 1.5, .05, .55], [-2.9, .6, -.5, .7], [-3.9, .3, .6, -.3], [-3.0, .1, .75, -.28], [-1.6, .5, .6, -.3]]) WRECK.spots(S.mig, h); S.mig.scar.color.setRGB(.60, .60, .55); } scene.add(S.G); S.hide = (fight?.all || []).filter(o => !o.unseen); for (const o of S.hide) o.unseen = 1; CODA.quiet(0, .2); sea(1); FOLEY.wind(.10, 1); S.tick = S.clank = 0; bits.length = 0; pose(0); post.cut(); },
  step(dt) {
    const t = CODA.S.t; pose(t); if ((S.clank -= dt) < 0) { S.clank = .42 + .06 * Math.random(); if (S.k < .995) clank(); } if (!S.axes) return; const [f, , r] = S.axes, wet = lerp(1, .35, ss(9, 13, t)); S.tick += dt * (few ? 60 : 150) * wet;
    while (S.tick > 1) { S.tick--; const a = -5.6 + Math.random() * 7.5, p = add(S.at, add(mul(f, a), mul(r, (Math.random() - .5) * (a > -4.2 && a < -2 ? 3.2 : 1.1)))); if (p[1] > .25) bit({ p, v: [rand(-.25, .25), rand(-1.2, 0), rand(-.25, .25)], r: rand(.05, .12), grow: rand(.03, .20), life: Math.min(1.1, Math.sqrt(p[1] / 5)), col: [.86, .92, .96], a: rand(.35, .8), fall: 10, drag: .1 }); if (Math.random() < .30) { const e = -S.at[1] / (f[1] || -1), q = add(S.at, mul(f, e)), g_ = rand(0, 6.28), d = rand(.5, 2.3); bit({ p: [q[0] + Math.cos(g_) * d, rand(.05, .16), q[2] + Math.sin(g_) * d], v: [Math.cos(g_) * .7, rand(0, .4), Math.sin(g_) * .7], r: rand(.12, .4), grow: rand(.5, 1.3), life: rand(.5, 1.3), col: [.74, .82, .86], a: rand(.10, .28), drag: 1.5 }); } }
  },
  cam() { const t = CODA.S.t, k = t / 12, e = world_([-34 + 3.4 * k, 1.5 + .5 * k, 33 - 3.0 * k], .10 * Math.sin(t * .6)), at = world_([-16.6 + .3 * k, 3.7 + 2.1 * k, 9.5]), f = norm(sub(at, e)); cam.pit = 0; CX = W / 2; CY = H / 2; view.look = 0; view.shake = 0; view.f = f; view.u = norm(add(UP, mul(cross(f, UP), .006 * Math.sin(t * .5)))); view.fov = wideFov(23); aimCamera(e, f, view.u, view.fov, true); return true; },
  out() { scene.remove(S.G); for (const o of S.hide) o.unseen = 0; S.hide = []; sea(0); FOLEY.wind(0); CODA.quiet(1, .2); bits.length = 0; }
};
let geo_ = null; const hull = () => geo_ ||= ship_();      // 任務4(moon.js)の夜の船にも使う
return { S, sea, clank, hull, HOOK };
})();
