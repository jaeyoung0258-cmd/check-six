'use strict';
/* ==================================================================
   2편(1970年代)の任務4 보름달。구조함이 바다에서 미그-21을 건지는 동안、위를 돌면서 조명탄을 떨어뜨리는 수송기を守る
     조명탄が灯っている間  船が働き、目盛りが上がる。そのかわり、MiG-19 三機にも輸送機が見える
     消えている間          船は止まる。MiG-19 は輸送機も自機も見失い、遠くを回って待つ。こちらからは、向こうの排気口の火が見える
     いつ灯すかは自分で決める(조명탄 단추)。長く消しておくと、輸送機が自分で1つ落とす
     三機とも片付けば、船が自分の灯を付けて、残りをすぐに引き上げる
   CODA.SHOTS.grope  任務3と4の間の画。꼬리는 찾았는데 불을 켤 수 없는 우리 배
   飛び方は stoop.js(高い所から降りてくる敵)、夜と照明弾は lumen.js、船は salvage.js、海に沈んだ機体と人は squid.js の物を使う
   ================================================================== */
const MOON = (() => {
const { wait, till, put, from, far, dirOf, form, head } = WAR, { hush, film, show, ease, live, SAFE, TOUGH } = TOUR2, D2 = PI / 180, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
const AT = [4300, 0, 2600], AZ = 35, F0 = dirOf(AZ), R0 = cross(F0, UP), NEED = 130, LOT = 5, BURN = 50, POOL = 3;      // AT, AZ 船の場所と向き  NEED 引き上げに要る、灯りのある秒  LOT 何回落とせるか  BURN 1つが燃える秒  POOL 海の照らされ方(機体には効かせない。効かせると、灯の近くで白く飛ぶ)

/* ---------- 말 ---------- */
Object.assign(LINES.WHO, { Q: ['함장', '#c4d4e8'] });
const SAY = {
  r1: ['R', '대구에서 또 엽서가 왔네요. 이번 주도 못 틀어 드립니다.'], r2: ['G', '그 라디오는 뭔가?'], r3: ['L', '비상 장비요.'],
  t1: ['T', '봄에는 고마웠다. 오늘은 조명탄을 싣고 왔다.'], y1: ['Y', '다섯 번 치다. 켜면 저쪽에서도 보인다.'], n1: ['N', '줄 잡고 있다. 불 켜 줘.'],
  o1: ['G', '불 켜.'], o2: ['T', '켠다.'], lit: ['N', '보인다! 줄 건다!'],
  c1: ['L', '북쪽에 셋이요. 벌써 와요!'], c2: ['G', '수송기부터 막는다.'],
  d1: ['N', '안 보인다! 멈춘다!'], d2: ['L', '쟤들도 놓쳤어요. 그냥 돌아가네요.'], d3: ['L', '빨간 점 보여요? 미그 배기구요.'], d4: ['L', '노래는 켜 두라는데요.'], d5: ['G', '켜 두면 수송기가 맞는다.'],
  lose: ['L', '불 꺼지니까 우리도 놓쳤어요.'], near: ['L', '저놈, 우리 온 줄 몰라요.'], cold: ['N', '아직 멀었나? 물이 차다.'], auto: ['T', '더는 못 기다린다. 하나 떨어뜨린다.'], fl: ['T', '하나 더 켠다.'], last: ['T', '이게 마지막이다.'],
  g1: ['N', '줄 걸었다. 감는다!'], g2: ['N', '날개 나왔다!'], g3: ['N', '바퀴까지 나왔다! 조금만 더!'], back: ['N', '보인다. 다시 감는다.'],
  all: ['L', '다 갔어요. 이제 없어요.'], own: ['N', '그럼 우리 불도 켠다! 빨리 감아!'],
  e1: ['N', '다 올렸다. 불 꺼도 된다.'], e2: ['G', '끄라잖나.'], e3: ['L', '근데 저거 어디다 둬요?'], e4: ['Y', '너희 격납고.'], e5: ['L', '그럼 우리는요?'], e6: ['Y', '밖에 세워.'],
  air4: ['R', '어젯밤 백령도 하늘이 밝았던 것은 보름달로 밝혀졌습니다.'], moon: ['L', '달은 초저녁에 졌는데요.']
};
const X = {}, V3 = WAR.S, say = (id, o) => TOUR2.say(SAY[id] || id, o);

/* ---------- 구조함과, 바다에서 올라오는 미그 ---------- */
const HK = SALVAGE.HOOK, REST = [.72, -.60, -.20], LAMP = [-7.4, 15.4, 1.1], TORCH = [1.25, 2.35, -.25], WARM = [1, .74, .46], K = { G: null, D: null };
function build() {
  if (K.G) return; const paint = SURFKIT.paints()[0], G = K.G = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: 0x07080a }), rod = new THREE.CylinderGeometry(1, 1, 1, 7); G.userData.land = 1; G.add(new THREE.Mesh(SALVAGE.hull(), paint));
  K.cord = [0, 1, 2].map(() => { const o = new THREE.Mesh(rod, dark); G.add(o); return o; }); K.hook = new THREE.Mesh(rod, dark); K.hook.scale.set(.26, .55, .26); G.add(K.hook);
  const m = K.mig = makeAircraft(kitNow.mig21); Object.assign(m, { kit: kitNow.mig21, look: LOOK.mig21, slot_: 'moon' }); m.root.traverse(o => { o.castShadow = false; }); G.add(m.root);
  /* 고무보트。잠수부 둘이 등불을 들고 꼬리 옆에 있다 */
  { const B = SURFKIT.carve(), C = [.030, .032, .036], wet = { c: [.026, .028, .034], t: [.026, .028, .034], cap: [.026, .028, .034] }; for (const s of [-1, 1]) { B.rod([-2.0, .32, .72 * s], [1.5, .34, .72 * s], .27, .27, 9, C, C); B.rod([1.5, .34, .72 * s], [2.35, .48, .16 * s], .27, .22, 9, C, C); } B.block(-2.0, 1.7, .14, .24, -.6, .6, [.045, .042, .036]); B.block(-2.15, -1.95, .2, .62, -.5, .5, [.10, .085, .05]); SQUID.man(B, -1.1, .22, -.05, { ...wet, face: 30, sit: 1, arms: [[.34, .78, -.2], [.34, .78, .2]] }); SQUID.man(B, .75, .22, .05, { ...wet, face: 20, arms: [[.46, 1.30, -.18], [.36, 1.46, .42]] }); B.rod([.98, 1.1, .18], [1.25, 2.55, -.25], .025, .02, 5, [.2, .15, .09]); K.D = new THREE.Group(); K.D.userData.land = 1; K.D.add(new THREE.Mesh(B.geo(), paint)); }
  K.glow = SQUID.halo(11); K.glow.position.set(...LAMP); K.glow2 = SQUID.halo(3.2); K.glow2.position.set(...TORCH); K.glow.frustumCulled = K.glow2.frustumCulled = false; G.add(K.glow); K.D.add(K.glow2);
}
/* k 0(바다에 누워 있다)〜1(갑판보다 높이 매달렸다)  on 줄이 걸렸는지 */
function pose(k, t, on = 1) {
  const G = K.G, y = .09 * Math.sin(t * .6), e = ss(0, .32, k), sw = ss(.22, .5, k), sway = .05 * Math.sin(t * 1.02) * sw; G.position.set(AT[0], y, AT[2]); G.rotation.set(0, -(AZ - 90) * D2, 0); G.rotateX(.010 * Math.sin(t * .62) + .022 * ss(.05, .5, k)); G.rotateZ(.005 * Math.sin(t * .47 + 1));
  const m = K.mig.root, h = lerp(-1.75, 6.1, k), x = HK[0] + .9 * (1 - e), z = HK[2] + .2 + 4 * sway, tip = [HK[0], HK[1] - .7, HK[2]]; m.position.set(x, h, z); m.rotation.set(lerp(REST[0], sway, e), lerp(REST[1], .09 * Math.sin(t * .43) * sw, e), lerp(REST[2], -.05 + .01 * Math.sin(t * .8), e), 'YZX'); m.updateMatrix();
  const P = q => new THREE.Vector3(...q).applyMatrix4(m.matrix).toArray(), hook = on ? [lerp(x, tip[0], .3), h + 2.9 + .8 * (1 - e), lerp(z, tip[2], .3)] : [tip[0] - 1.2 + .5 * Math.sin(t * .9), 3.5 + .12 * Math.sin(t * .7), tip[2] + 1.5 + .25 * Math.sin(t * 1.1)]; SQUID.cord(K.cord[0], hook, tip, .045); K.cord[1].visible = K.cord[2].visible = !!on; if (on) { SQUID.cord(K.cord[1], hook, P([2.7, .72, 0]), .03); SQUID.cord(K.cord[2], hook, P([-2.9, .78, 0]), .03); } K.hook.position.set(...hook); G.updateMatrixWorld(true);
  const D = K.D, q = at_([-29.1, 0, 12.3]); D.position.set(q[0], .04 + .06 * Math.sin(t * 1.3), q[2]); D.rotation.set(0, -(AZ - 90 - 29) * D2 - .05 * Math.sin(t * .4), 0); D.rotateX(.05 * Math.sin(t * 1.5)); D.rotateZ(.03 * Math.sin(t * 1.1 + 1)); D.updateMatrixWorld(true);
}
const at_ = q => new THREE.Vector3(...q).applyMatrix4(K.G.matrixWorld).toArray();
/* 船の灯。e 0〜1。e2 は 고무보트 の등불 */
function lamps(e, e2 = 0) { const L = LUMEN.S.lamps; L.length = 0; K.glow.material.uniforms.uE.value = e; K.glow2.material.uniforms.uE.value = e2; if (e > .004) L.push({ p: at_(LAMP), e: 1050 * e, c: WARM, r: 26, sea: .5 }); if (e2 > .004) L.push({ p: new THREE.Vector3(...TORCH).applyMatrix4(K.D.matrixWorld).toArray(), e: 230 * e2, c: WARM, r: 14, sea: .07 }); }
function raise() { build(); scene.add(K.G); }
function strike() { if (!K.G) return; scene.remove(K.G); scene.remove(K.D); scene.remove(SQUID.runs()); LUMEN.S.lamps.length = 0; }

/* ---------- 任務3と4の間の画 ---------- */
/* 둘이 같은 자리에서 찍는다。앞 장면(grope)은 불을 끄고 끝나고、싸움 처음의 장면(bloom)은 거기에 조명탄이 켜진다 */
function eyeAt(t, up = 0) { const e = at_([-38 + 1.0 * t / 14, 1.7, 26.5 - 1.1 * t / 14]), a = at_([-22.6, 3.0, 9.6]); e[1] = 1.7 + .07 * Math.sin(t * .8); a[1] = 3.0; const f0 = norm(sub(a, e)), h = Math.hypot(f0[0], f0[2]), y = Math.asin(f0[1]) + up; return { p: e, f: norm([f0[0] / h * Math.cos(y), Math.sin(y), f0[2] / h * Math.cos(y)]), fov: 27 }; }
CODA.SHOTS.grope = {
  sky: 1, cap: '1975년 10월, 같은 바다', T: 13.8, off: 5.4, talk: [[1.3, { who: 'N', s: '꼬리 찾았습니다.' }], [3.7, { who: 'Q', s: '불 꺼. 저쪽에서 본다.' }], [7.4, { who: 'N', s: '손이 안 보입니다.' }], [9.7, { who: 'Q', s: '기다려. 불은 위에서 켠다.' }]],
  load: async () => { await Promise.all([REALM.load(LUMEN.ID), needKit('mig21')]); },
  in() { if (REALM.S.on !== LUMEN.ID) REALM.show(LUMEN.ID); raise(); scene.add(K.D); K.hide = (fight?.all || []).filter(o => !o.unseen); for (const o of K.hide) o.unseen = 1; CODA.quiet(0, .2); SALVAGE.sea(1); FOLEY.wind(.06, 1); Object.assign(K, { out: 0, out2: 0, hum: 0 }); bits.length = 0; LUMEN.clear(); pose(0, 0, 0); post.cut(); },
  step() {
    const t = CODA.S.t, T = this.off, a = T - .55, e = t < T ? .96 + .04 * Math.sin(t * 31) * Math.sin(t * 7.3) : Math.exp(-(t - T) * 9) * .25, e2 = t < a ? .94 + .06 * Math.sin(t * 13) * Math.sin(t * 5.1) : Math.exp(-(t - a) * 7) * .3; pose(0, t, 0); lamps(e, e2); LUMEN.stars(t < T ? .30 : lerp(.30, 1.25, ss(T + .15, T + 2.6, t)));
    if (!K.out2 && t > a) { K.out2 = 1; shot(2700, .02, .25); } if (!K.out && t > T) { K.out = 1; shot(2300, .025, .5); SALVAGE.sea(0); } if (!K.hum && t > 10.6) { K.hum = 1; SANDS.roar(1); }
  },
  cam() { const t = CODA.S.t, q = eyeAt(t, .035 * ss(5.6, 9, t) + .10 * ss(10.4, 13.6, t)); cam.pit = 0; CX = W / 2; CY = H / 2; view.look = 0; view.shake = 0; view.f = q.f; view.u = norm(add(UP, mul(cross(q.f, UP), .008 * Math.sin(t * .6)))); view.fov = wideFov(q.fov); aimCamera(q.p, q.f, view.u, view.fov, true); return true; },
  out() { strike(); SANDS.roar(0); for (const o of K.hide) o.unseen = 0; K.hide = []; SALVAGE.sea(0); FOLEY.wind(0); LUMEN.clear(); CODA.quiet(1, .2); bits.length = 0; }
};

/* ---------- 輸送機。船のまわりを、左へ傾いたまま回る ---------- */
const PR = 800, PV = 66, PH = 880, ring = az => { const o = dirOf(az); return { p: add(AT, add(mul(o, PR), [0, PH, 0])), f: cross(UP, o) }; };      // az 船から見た、輸送機の方角
function pylon() {
  let n = 0; return { k: 'pylon', fly(o, w, dt) {
    n += dt; const c = sub(o.pos, AT), r = Math.hypot(c[0], c[2]) || 1, out = [c[0] / r, 0, c[2] / r], f = norm(add(cross(UP, out), mul(out, clamp((PR - r) / 400, -.5, .5)))), b = Math.atan(PV * PV / PR / G0), y = clamp((PH + 7 * Math.sin(n * .31) - o.pos[1]) / 3, -4, 4), F = norm([f[0], y / PV, f[2]]), nose = norm(add(F, [0, .05, 0]));
    Object.assign(o, { pos: [o.pos[0] + f[0] * PV * dt, o.pos[1] + y * dt, o.pos[2] + f[2] * PV * dt], f: F, V: PV, n: 1 / Math.cos(b), nose, u: flat(add(mul(UP, Math.cos(b)), mul(out, -Math.sin(b))), nose), w: 0, thr: .7, ground: 0 }); o.cu = o.u;
  } };
}
/* 조명탄。뒷문에서 둘을 차례로 떨어뜨린다 */
function light(w, P, how) { X.left--; X.used++; X.due.push(.3, 2.3); X.btn = 0; WAR.hide('lume'); shot(300, .10, .6, 'lowpass'); if (how === 'hand') { try { navigator.vibrate?.(14); } catch {} } if (how) say(how === 'auto' ? 'auto' : X.left ? 'fl' : 'last', { cut: how === 'auto', keep: 2 }); }
function dropOne(W) { const p = add(W.pos, add(mul(W.f, -15), [0, -3, 0])); LUMEN.drop(p, mul(W.f, W.V * .8), 1.1, BURN).sea = POOL; }

/* ---------- 燈のある間と、無い間 ---------- */
const isLit = was => LUMEN.S.L.some(q => q.e > (was ? .15 : .26));      // 消えぎわの揺らぎで、付いたり消えたりしないように幅を持たせる
function lights(w, P, dt) {
  LUMEN.step(dt); X.due = X.due.map(t => t - dt).filter(t => { if (t > 0) return true; if (w.ward.alive) dropOne(w.ward); return false; }); const was = X.lit, on = isLit(was) || X.free > 0; X.lit = on; X.dark = on ? 0 : X.dark + dt; X.bright = on ? X.bright + dt : 0; Object.assign(STOOP.S, on ? { hold: 0, high: 1950, far: 2500 } : { hold: 1, high: 1450, far: 1500 });
  if (on && !was) { STOOP.S.wait = Math.min(STOOP.S.wait, 1.4); STOOP.S.hunt = Math.max(STOOP.S.hunt, 7); P.onLit?.(); }
  if (!on && was) { let me = 0; for (const o of live(w, w.a)) { const b = BANDIT.brain(o); if (b.flee || b.leg === 'home') continue; if (b.leg === 'hunt') me = 1; if (b.leg !== 'perch') STOOP.go(o, 'out'); } P.onDark?.(me); }
}
/* 어두울 때의 적。등 뒤에 붙어도 모르고、총알이 옆을 지나가야 안다 */
/* 수송기를 놓치면、낮게 내려와서 천천히 가까이 돌며 찾는다 */
function blind(w, o, dt) { const b = BANDIT.brain(o); if (!(w.me.firing && far(o, w.me) < 1200)) b.press = 0; const c = STOOP.fly(w, o, dt); if (b.leg === 'perch' && !b.m && !b.flee && c) { c.thr = clamp(.6 + (186 - o.V) / 30, .05, 1); c.brake = o.V > 212 ? 1 : 0; } return c; }

/* ---------- 임무 4 ---------- */
const N4 = {
  me: 'f4d', foe: 'mig19s', types: ['mig21'], realm: LUMEN.ID, vox: INTERCOM.packs, reins: 6.5, free: false, nodive: true,
  cast(w) { kitNow.c54 ||= TOUR2.paint54(heavyKit('c54')); kits.c54 = Promise.resolve(kitNow.c54); w.lead = WAR.join(w, 'f4d', 0, { guard: SAFE }); w.ward = WAR.join(w, 'c54', 0, { pin: 1 }); w.a = [w.foe, ...Array.from({ length: 2 }, () => WAR.join(w, 'mig19s', 1))]; w.a.forEach((o, i) => { o.habit = ['turn', 'up', 'down'][i]; o.guard = TOUGH; }); },
  parts: [function* (w, P) {
    const me = w.me, W = w.ward, again = P.same, got = {}, once = k => got[k] ? 0 : got[k] = 1; Object.assign(X, { lit: false, dark: 0, bright: 0, left: LOT, used: 0, due: [], k: 0, free: 0, btn: 0, t: 0, lamp: 0 }); LUMEN.clear(); raise(); pose(0, 0, 0); w.free_ = tidy;
    /* 미그가 셋이면 쉴 틈 없이 차례로 내려오고、줄어들수록 뜸해진다。쫓아내기만 해서는 수송기가 못 버틴다 */
    const ease_ = 1 - .14 * Math.min(3, again || 0), rush = () => Math.min(3, live(w, w.a).length), bite = by => { const q = X.idle || 0; return (by.b_?.dose || 0) < (4 + .22 * Math.min(140, q)) * (q < 60 ? ease_ : 1) * [.4, .4, .7, 1][rush()] ? q < 60 ? .5 : 1 : 0; }, circle = az => { const q = ring(az); put(W, q.p, q.f, PV, { guard: bite, pin: 1, tough: 3 }); W.rail = pylon(); };
    const call = o => { const h = LOOKOUT.hourOf(me, o), n = got.calls = (got.calls || 0) + 1; say(['L', TOUR2.STOOP[n === 1 ? 0 : n % 4](h)], { cut: 1, keep: 1.6 }); };
    TOUR2.sortie(w, P, on => { STOOP.take(w, { ward: W, on, home: dirOf(352), high: 1950, far: 2500, gap: [1, 2], prey: [11, 17], hunt: 17 }); P.think = (w_, o, dt) => X.lit ? STOOP.fly(w_, o, dt) : blind(w_, o, dt); P.shaken = STOOP.shaken; X.idle = 0; let mine = 0; return dt => { STOOP.step(w, P, dt); const n = TOUR2.sumOf(); if (n > mine) { mine = n; STOOP.S.easy = 0; } X.idle = STOOP.S.easy ? X.idle + dt : 0; }; }, {}, {
      call: x => say(['L', x.s], { keep: 2 }), stoop: ({ o, t }) => { if (t !== me && !P.hushed) { LOOKOUT.show(o, 6); call(o); } },
      strafe: () => { TOUR2.T.ward++; const h = W.hp; say(h > 75 ? 's1' : h > 58 ? 's2' : h > 40 ? 's3' : 's4', { cut: 1, keep: 2.5 }); }, foiled: () => { const n = got.foil = (got.foil || 0) + 1; if (n < 4 && !COMM.busy()) say('k' + n, { keep: 1 }); }, empty: () => say('emp', { keep: 4 }), lost: () => {}
    });
    P.mute = 0; P.sing = 0; P.quiet = 0; P.cruise = 246; P.hushed = 1; V3.tags = []; circle(150); for (const [i, o] of w.a.entries()) { put(o, [AT[0] - 1500 + 1500 * i, 2600, -17000], dirOf(0), 240); o.rail = head(dirOf(0), 240); o.msl = null; stores(o.slot, -1); } put(w.lead, [600, 3400, -6200], dirOf(90), 250, { guard: SAFE }); TOUR2.north(w.lead);
    const step = P.each; P.each = dt => { step(dt); lights(w, P, dt); }; P.paint = (_, dt) => glow(w, dt); setFoe(w, w.a[0], 1);
    const near = (az, d, y) => { const p = add(AT, mul(dirOf(az), d)); p[1] = y; put(me, p, dirOf(az + 180), 240); }, keep_ = () => { const hp = me.hp, am = me.guns.map(G => G.ammo), n = me.msl?.n; return () => { me.hp = hp; me.guns.forEach((G, i) => G.ammo = am[i]); me.ammo = am.reduce((a, b) => a + b, 0); if (me.msl) { me.msl.n = n; stores('me', n); } }; };
    /* 셋이 북쪽에서 온다。하나는 곧장 수송기로、둘은 위에서 기다린다 */
    const arrive = () => { w.a.forEach((o, i) => { o.rail = o.air = null; put(o, [AT[0] + [-900, 1000, 100][i], [2000, 2450, 2800][i], AT[2] - [7400, 8300, 9300][i]], dirOf([173, 188, 180][i]), 285); BANDIT.brain(o).side = i % 2 ? 1 : -1; o.msl = null; stores(o.slot, -1); showPlane(o.slot, o, 0, true); }); };
    const place = () => { circle(330); near(163, 2500, 1180); };
    if (!again) {
      const J = 9.4, L = w.lead; yield* RISE.go(w, P, { title: { no: '임무 4', name: '보름달', when: '1975년 10월 8일 밤, 백령도 앞바다' }, place: () => { circle(152); near(188, 3500 + 240 * J, 1250); put(L, from(me, [-20, 3, -26]), me.f, 240, { guard: SAFE }); L.rail = form(me, [-26, 3, 20]); show(w); }, join: { T: J, cam: [[-15, 17, -3.5], [-24, 7, 6], [-26, -5, 5]], fov: [34, 40, 44], lead: 5 }, say: [[.7, { who: 'R', s: SAY.r1[1] }], [.2, { who: 'G', s: SAY.r2[1] }], [.1, { who: 'L', s: SAY.r3[1] }]], score: 0, always: 1 }); P.mute = 0; P.hold = null; TOUR2.north(L, L.f);
      yield* first(w, P, got); const keep = keep_(); yield* bloom(w, P, () => { place(); keep(); show(w); });
    } else { place(); show(w); moveCamera(0, true); post.cut(); X.left--; X.used++; for (const az of [338, 322]) { const q = ring(az); LUMEN.drop(add(q.p, [0, -20, 0]), [0, -3, 0], .01, BURN).sea = POOL; } }
    Object.assign(V3, { black: 0, lift: 1 }); P.mute = 0; P.hold = null; P.sing = 1; P.quiet = 0; V3.tags = [{ o: W, s: '수송기', a: .85 }]; arrive(); setFoe(w, w.a[0], 1); yield; STOOP.send(w, w.a[0], W); for (const o of w.a.slice(1)) STOOP.go(o, 'perch'); talk(w, P, got, once);
    P.over = () => { LOOKOUT.edge(W, '#a9d3ff', .8); gauge(W); }; let t = 0; window.ENDED = ''; say('c1', { cut: 1, keep: 6 }); if (!again) say('c2', { keep: 8 });
    while (true) {
      const dt = yield; t += dt; X.t = t; const L = live(w, w.a); STOOP.S.gap = [[5, 8], [5, 8], [2.5, 5], [.6, 1.8]][Math.min(3, L.length)];
      /* 셋이 다 살아 있는 동안은、하나가 쏘러 들어가면 다음이 벌써 내려온다 */
      if (X.lit && L.length > 2 && !P.hushed) { const A = L.filter(o => o.b_?.leg === 'dive'), R = L.filter(o => o.b_?.leg === 'perch' && o.b_.t > 1.5 && !o.b_.m && !(o.b_.deck > 0) && o.pos[1] > 1200); if (A.length === 1 && A[0].b_.t > 6 && R.length) STOOP.send(w, R.reduce((a, o) => far(o, W) > far(a, W) ? o : a), W); } TOUR2.guardHome(w, W, dt, 2300); if (t > 3 && once('go')) P.hushed = 0; for (const o of L) if (o.b_?.leg === 'dive' && o.b_.at === W && !P.hushed) LOOKOUT.show(o, 1);
      if (X.lit && X.k < 1) X.k = Math.min(1, X.k + dt / NEED * (X.free ? 8 : 1)); pose(X.k, w.t, X.k > .04 ? 1 : 0);
      if (!COMM.S.goal) COMM.goal('미그를 다 건질 때까지 수송기를 지킨다'); else if (COMM.S.goal.t > 3.6) COMM.S.goal.s = X.lit ? `미그 인양 ${Math.floor(X.k * 100)}%` : `미그 인양 ${Math.floor(X.k * 100)}% 멈춤`;
      if (W.hp <= 3.5) { W.tough = 0; W.ward = 1; W.hp = 0; W.why = 'fire'; window.ENDED = 'ward'; WAR.fail('수송기를 못 지켰다', null, { tip: '어두울 때 뒤로 붙으면 저쪽은 모른다', cam: TOUR2.fallCam(W) }); while (true) yield; }
      if (X.k >= 1) break; if (!L.length && !got.all) { got.all = t; WAR.hide('lume'); say('all', { keep: 6 }); say('own', { keep: 8 }); } if (got.all && !X.free && (COMM.S.cur?.s === SAY.own[1] || t > got.all + 6)) { X.free = 1; X.lit = true; shot(2300, .03, .6); }
      if (!got.all) press(w, P, got); aside(w, P, got, once, t);
      if (!X.left && !X.lit && !X.due.length && !LUMEN.S.L.length && !got.all) { window.ENDED = 'dark'; WAR.fail('조명탄이 다 떨어졌다', null, { tip: '불이 켜져 있는 동안만 배가 줄을 감는다' }); while (true) yield; }
    }
    window.ENDED = 'clear'; P.onLit = P.onDark = null; WAR.hide('lume'); for (const o of live(w)) STOOP.go(o, 'home'); STOOP.S.hold = 1; W.tough = 30; P.over = null; V3.tags = []; yield* TOUR2.won(w, P); yield* wait(2.2); yield* lift(w, P); HUMMER.S.vol = 1; yield* till(() => V3.black >= 1, 2); strike(); LUMEN.clear(); yield* TOUR2.report(w, P, 104);
  }]
};
/* 처음의 어둠。수송기를 따라 배 위로 간다。말이 끝나면 조명탄 단추 */
function* first(w, P, got) {
  const me = w.me; let t = 0, on = 0, go = 0; P.sing = 1; V3.tags = [{ o: w.ward, s: '수송기', a: .85 }, { at: [AT[0], 14, AT[2]], s: '구조함', a: .8 }]; for (const id of ['t1', 'y1', 'n1']) say(id, { keep: 20 });
  while (!go) { const dt = yield; t += dt; const d = sub(AT, me.pos), h = Math.hypot(d[0], d[2]); ease(w, h > 900 ? [d[0] / h, 0, d[2] / h] : horiz(me.f), clamp((1150 - me.pos[1]) / 1600, -.2, .2), 3, dt); if (!on && (COMM.S.cur?.s === SAY.n1[1] || t > 16)) { on = t; WAR.btn('lume', '조명탄', { icon: 'bomb', at: 'mid', key: 'KeyT', hot: true, go: () => { go = 1; } }); } if (on && t - on > 9) go = 2; }
  WAR.hide('lume'); V3.tags = []; X.left--; X.used++; shot(300, .10, .6, 'lowpass'); try { navigator.vibrate?.(14); } catch {} say('o1', { cut: 1, keep: 2 }); say('o2', { keep: 3 }); yield* till(() => !COMM.busy(), 2.6);
}
/* 배 옆에서 본、첫 조명탄。앞의 장면과 같은 자리 */
function* bloom(w, P, then) {
  const T = 5.6; P.hold = { thr: .8 }; P.sing = 0; P.quiet = 1; HUMMER.blank(); FOLEY.wind(.05, .3); SALVAGE.sea(1); scene.add(K.D); LUMEN.clear(); let said = 0; const q = ring(352), W = w.ward; put(W, q.p, q.f, PV, { guard: 0, pin: 1, tough: 3 }); W.rail = pylon(); for (const [az, late] of [[344, .95], [330, 2.35]]) { const a = ring(az); LUMEN.drop(add(a.p, [0, 6, 0]), mul(a.f, 20), late, BURN).sea = POOL; }
  film(t => { pose(0, t + 14, 0); const k = ss(2.5, 4.6, t), a = eyeAt(14 + t, .135 + .52 * k); return { p: a.p, f: a.f, u: UP, fov: wideFov(lerp(27, 50, k)), lo: 1 }; }, T);
  let t = 0; while (t < T - .12) { t += yield; if (!said && t > 1.7) { said = 1; say('lit', { cut: 1, keep: 2 }); } } SALVAGE.sea(0); FOLEY.wind(0); scene.remove(K.D); then(); yield* wait(.14);
}

/* ---------- 단추와 말 ---------- */
/* 싸우는 동안의 조명탄 단추는、적 보기의 왼쪽。가운데에 두면 내 비행기를 가린다 */
{ const c = document.createElement('style'); c.textContent = '.ffB.lume{right:calc(145px + var(--sr,0px));bottom:calc(203px + var(--sb,0px));width:62px;height:62px;gap:2px;font-size:11.5px}.ffB.lume svg{width:34px;height:17px}@media (max-height:480px){.ffB.lume{right:calc(137px + var(--sr,0px));bottom:calc(179px + var(--sb,0px))}}'; document.head.append(c); }
function press(w, P, got) {
  const want = X.left > 0 && !X.due.length && !X.lit && X.dark > .7 && !LUMEN.S.L.some(q => q.t < 0); if (want) WAR.btn('lume', `조명탄 ×${X.left}`, { icon: 'bomb', at: 'lume', key: 'KeyT', hot: X.dark > 9, go: () => { if (!X.due.length && X.left > 0) light(w, P, 'hand'); } }); else WAR.hide('lume');
  if (!X.lit && X.left > 0 && !X.due.length && X.dark > 28) light(w, P, 'auto');
}
function talk(w, P, got, once) {
  P.onLit = () => { if (X.k > 0 && got.darks) say('back', { keep: 3 }); };
  P.onDark = me => { got.darks = (got.darks || 0) + 1; if (got.darks === 1) for (const id of ['d1', 'd2', 'd3']) say(id, { cut: id === 'd1', keep: 8 }); else { if (me) say('lose', { cut: 1, keep: 3 }); else if (got.darks === 2) { say('d4', { keep: 4 }); say('d5', { keep: 6 }); } } };
}
function aside(w, P, got, once, t) {
  const me = w.me, o = w.foe, free = !COMM.busy(); if (X.k > .05 && once('g1')) say('g1', { keep: 5 }); if (X.k > .46 && once('g2')) say('g2', { keep: 5 }); if (X.k > .80 && once('g3')) say('g3', { keep: 5 });
  if (!X.lit && X.dark > 7 && free && once('cold')) say('cold', { keep: 2 }); if (!X.lit && o.alive && !o.hide && free) { const q = LOOKOUT.aimOn(o, me); if (q.r < 1900 && q.tail < .7 && q.nose < .5 && once('near')) say('near', { keep: 1.5 }); }
}

/* ---------- 画 ---------- */
/* 排気口の火。暗い夜は、うしろから見た時にだけ、遠くからでも赤い点で見える。輸送機は四つの排気管 */
function glow(w, dt) {
  const px = pxSize(), eye = view.pos, dot_ = (p, r, k, c, min = 1.5) => { const d = len(sub(p, eye)), a = Math.max(r, d * px * min); fx.puff(p, a, 0, 0, c, k, 1, 1); fx.puff(p, a * 3.4, 0, 0, c, k * .16, 1, 1); };
  let best = 2600, tail = null; for (const o of w.a) { if (!o.alive || o.sunk) continue; const v = vis(o); if (!v.pos) continue; const d = sub(v.pos, eye), r = len(d), c_ = dot(v.n, mul(d, 1 / r)), back = smooth((c_ + .45) / 1.05); if (r < best) { best = r; tail = [v, o]; } if (back <= 0) continue; const j = LOOK[o.type].jets[0]; for (const s of j[2] ? [1, -1] : [0]) dot_(local(v, [j[0] - .5, j[1], j[2] * s]), .42, back * (o.thr > .92 ? 1 : .62) * smooth(1 - (r - 5200) / 2500), [1, .36, .12]); }
  const W = w.ward, v = W.alive && vis(W); if (v && v.pos) for (const [x, y, z] of LOOK.c54.props) for (const s of [1, -1]) dot_(local(v, [x - 1.9, y - .55, z * s]), .16, .42, [1, .50, .18], .9);
  X.lamp = clamp(X.lamp + (X.free ? dt / .5 : -dt), 0, 1); lamps(X.lamp, 0); if (tail && !X.lit) { const [v, o] = tail, j = LOOK[o.type].jets[0]; LUMEN.S.lamps.push({ p: local(v, [j[0] - 1.6, j[1] + .9, 0]), e: o.thr > .92 ? 34 : 20, c: [1, .42, .16], r: 3, sea: 0 }); } if (X.lamp > 0) for (const q of [[6, 13.6, 0], [-8, 15.9, 2.0], [-8, 15.9, -2.0], [11.3, 11.9, 3.0], [-3, 6.9, 4.5], [20, 7.3, 0]]) dot_(at_(q), .3, .8 * X.lamp, [1, .80, .52], 1.3); LUMEN.paint(dt);
}
/* 위 가운데의 눈금。물속(왼쪽)에서 갑판(오른쪽)까지、미그가 어디까지 올라왔는지。불이 꺼져 있으면 흐려진다。수송기의 남은 체력은 수송기 위에 */
function gauge(T) {
  const G = COMM.S.goal; if (!G) return; const low = H < 480, a = clamp((G.t - 3.4) / .4, 0, 1), y = low ? 39 : 47, n = low ? 176 : 216, x = W / 2 - n / 2, x1 = x + n * X.k, c = X.lit ? '#ffe2a0' : 'rgba(255,255,255,.55)'; if (a <= 0) return; g.save(); g.globalAlpha *= a * TOUR2.room(); g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(3,9,20,.85)'; g.shadowBlur = 4;
  g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.moveTo(x1, y); g.lineTo(x + n, y); g.stroke(); g.lineWidth = 3; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y); g.stroke();
  g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.85)'; g.beginPath(); for (let i = 0; i <= 12; i++) g[i ? 'lineTo' : 'moveTo'](x - 20 + i * 1.25, y + 2.2 * Math.sin(i * 1.05)); g.stroke(); g.beginPath(); g.moveTo(x + n + 9, y + 7); g.lineTo(x + n + 9, y - 7); g.lineTo(x + n + 3, y - 7); g.moveTo(x + n + 3, y - 7); g.lineTo(x + n + 3, y - 3); g.stroke();
  g.fillStyle = X.lit ? '#ffd34d' : '#d5dbe4'; g.beginPath(); g.moveTo(x1 + 10, y); g.lineTo(x1 + 3, y - 1.9); g.lineTo(x1 - 4, y - 7.5); g.lineTo(x1 - 5.5, y - 7.5); g.lineTo(x1 - 4.4, y - 1.9); g.lineTo(x1 - 7, y - 4.2); g.lineTo(x1 - 8.4, y - 4.2); g.lineTo(x1 - 7.4, y); g.lineTo(x1 - 8.4, y + 4.2); g.lineTo(x1 - 7, y + 4.2); g.lineTo(x1 - 4.4, y + 1.9); g.lineTo(x1 - 5.5, y + 7.5); g.lineTo(x1 - 4, y + 7.5); g.lineTo(x1 + 3, y + 1.9); g.closePath(); g.fill();
  if (T.hp < 99 && !V3.shot) { const p = spot(vis(T).pos || T.pos), hp = clamp((T.hp - 3) / 97, 0, 1), c2 = hp > .6 ? '#fff' : hp > .32 ? '#ffd34d' : '#ff6a70'; if (p.on && p.x > 20 && p.x < W - 20 && p.y > 50 && p.y < H - 20) { const y1 = Math.round(p.y - clamp(extentOf(T) * focal() / p.z * .36, 6, 60)) - 39; g.lineWidth = 3; g.strokeStyle = 'rgba(4,14,32,.5)'; g.beginPath(); g.moveTo(p.x - 17, y1); g.lineTo(p.x + 17, y1); g.stroke(); g.strokeStyle = c2; g.beginPath(); g.moveTo(p.x - 17, y1); g.lineTo(p.x - 17 + 34 * hp, y1); g.stroke(); } } g.restore();
}
/* 끝。조명탄 아래、미그가 물을 흘리며 매달려 있다。끄라는 말에 불이 모두 꺼지고 별이 남는다 */
function* lift(w, P) {
  const run = SQUID.runs(); LUMEN.clear(); scene.add(run); for (const o of w.a) o.unseen = 1; LUMEN.drop(at_([120, 300, -420]), [0, 0, 0], 0, 90, .17); LUMEN.drop(at_([-60, 250, -360]), [0, 0, 0], 0, 90, .11); let off = 0, wet = 0; P.hold = { thr: .8 }; FOLEY.wind(.05, .3); SALVAGE.sea(1); bits.length = 0; X.free = 1; const M = () => K.mig.root.matrixWorld, lit = p => .16 + .5 * clamp(1 - (p[1] - 1) / 14, 0, 1);
  film(t => {
    const dt = Math.min(.05, V3.real || .016); pose(1, t + 3); if (off) { off += dt; X.free = 0; LUMEN.stars(lerp(.5, 1.25, ss(.3, 3, off))); } const on = off ? Math.exp(-off * 1.5) : 1; SQUID.runFlow(M(), p => lit(p) * on, 1.05 * (1 - ss(6, 16, t)), t); wet += dt * 60 * (1 - ss(3, 14, t)) * (few ? .5 : 1);
    while (wet > 1) { wet--; const q = new THREE.Vector3(-5.9 + 11.6 * Math.random(), -.5, (Math.random() - .5) * 1.4).applyMatrix4(M()).toArray(), k = lit(q) * on; bit({ p: q, v: [rand(-.2, .2), rand(-1, 0), rand(-.2, .2)], r: rand(.03, .07), grow: rand(.02, .12), life: Math.sqrt(q[1] / 5), col: [.95 * k, .92 * k, .82 * k], a: rand(.4, .9), fall: 10, drag: .1 }); if (Math.random() < .5) bit({ p: [q[0] + rand(-.3, .3), rand(.04, .12), q[2] + rand(-.3, .3)], v: [rand(-.4, .4), rand(0, .5), rand(-.4, .4)], r: rand(.10, .3), grow: rand(.4, 1), life: rand(.4, 1), col: [.8 * k, .84 * k, .80 * k], a: rand(.10, .30), drag: 1.5 }); }
    const e = at_([-41 + .5 * t / 3, 1.7, 33 - .4 * t / 3]), a = at_([-17.5, 6.0, 9]); e[1] = 1.7 + .07 * Math.sin(t * .8); a[1] = 6.0 + .05 * t; return { p: e, f: norm(sub(a, e)), u: UP, fov: wideFov(33), lo: 1 };
  }, 60);
  yield* wait(1.2); say('e1', { cut: 1, keep: 20 }); yield* hush(6); yield* wait(.7); say('e2', { keep: 20 }); yield* wait(.35); HUMMER.cut(); P.sing = 0; off = .001; LUMEN.snuff(); X.due.length = 0; shot(2300, .025, .5); yield* hush(5); yield* wait(1.5); for (const id of ['e3', 'e4', 'e5', 'e6']) say(id, { keep: 20 }); yield* hush(16); yield* wait(1.3); yield* TOUR.fade(1, 1.0); SALVAGE.sea(0); FOLEY.wind(0); scene.remove(run);
}
function tidy() { strike(); LUMEN.clear(); SALVAGE.sea(0); WAR.hide('lume'); }

DOOR.OWN[104] = { cap: '나흘 뒤, 대구 격납고. 바퀴 덮개 안쪽', say: [['G', '옆 칸에 덮개 씌운 건 뭔가?'], ['M', '보름달입니다.'], ['G', '꼬리가 나왔군.'], ['M', '더 큰 덮개가 없습니다.']] };
TOUR2.add(104, {
  at: ['임무 4', '1975년 10월, 같은 바다', '보름달'], text: { air4: SAY.air4, moon: SAY.moon }, line: [{ shots: ['grope'] }, { fly: N4 }, DOOR.line(104, ['fact104'])],
  paper: { date: '1975년 10월 8일', air: 'air4', num: n => `모두 ${TOUR2.TIMES[n]} 번 떴습니다.`, joke: 'moon', note: '후방석이 라디오를 들고 탐. 비상 장비라고 함.', dare: () => ['조명탄 세 번으로 건지기', X.used < 4 ? '성공' : `${X.used}번`, X.used < 4], log: () => { const n = TOUR2.sumOf(), T = TOUR2.T; return { n, word: '격추', unit: '대', kill: n ? `미그-19 ${n}대` : '', ammo: T.fox ? `미사일 ${T.fox}발` : '' }; } },
  fact: '1974년 여름, 미국은 태평양 바닥에 가라앉은 소련 잠수함의 일부를 몰래 건져 올렸다. 이듬해 신문에 났지만, 정부는 확인도 부인도 하지 않았다.'
});
return { N4, X, AT };
})();
