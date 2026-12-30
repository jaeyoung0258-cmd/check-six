'use strict';
/* ==================================================================
   1950年代の編の、1番から8番までの任務。戦いの仕組みは war.js、戦いの間の画は coda.js
   M[番号].line に、画(shots)と戦い(fly)を順に並べる。前の区切りの間に、次の区切りの絵と機体を取り寄せておく
   土地の座標は x 東、z 南(m)。집 は [6300, 6020]
   ================================================================== */
const TOUR = (() => {
const S = { id: 0, i: 0, on: false, busy: '' }, HOME = [6300, 0, 6020], { wait, till, put, from, dirOf, form, route, head, far, rel, tell } = WAR;
/* 暗転。to 1 で真っ黒 */
function* fade(to, T) { const a = WAR.S.black || 0; let t = 0; while (t < T) { t += yield; WAR.S.black = lerp(a, to, smooth(t / T)); } WAR.S.black = to; }
const live = w => w.them.filter(o => o.alive && !o.sunk), mates = w => w.us.filter(o => o !== w.me && o.alive && !o.sunk), free = L => { for (const o of L) if (o.alive) { o.rail = null; o.with = null; o.air = null; o.idle = 0; } }, off = (a, b) => { const d = sub(b, a); return Math.atan2(d[0], -d[2]) * 180 / PI; };
/* 自機を D の方へ、ゆるく導く。操縦桿に触れている間は何もしない */
const guide_ = (w, p, alt, dt, k = .16) => { const d = sub([p[0], alt, p[2] ?? p[1]], w.me.pos), h = Math.hypot(d[0], d[2]); WAR.lead(w, norm([d[0], clamp(d[1] / Math.max(h, 900), -.25, .25) * h, d[2]]), k, dt); };
/* 決めた点を順に。操縦桿に触れていない間だけ導く */
const path_ = (K, k = .2) => { let i = 0; return (w, dt) => { const q = K[Math.min(i, K.length - 1)], d = Math.hypot(q[0] - w.me.pos[0], q[2] - w.me.pos[2]); if (d < 420 && i < K.length - 1) i++; guide_(w, q, q[1], dt, k); return i; }; };
/* 自機の速さを、場面に合う所へ寄せる */
const pace_ = (me, V, dt, k = .35) => { me.V += (V - me.V) * k * dt; };

/* ---------- 飛行機雲 ---------- */
const CON = { L: {}, on: 0 };
function contrails(w, dt) {
  const life = 17, sunL = airU.uSunE.value, K = airU.uSkyE.value, C = [0, 1, 2].map(i => sunL.getComponent(i) * .085 + K.getComponent(i) * .30); for (const o of w.all) {
    const T = CON.L[o.slot] ||= [], on = o.alive && !o.sunk && o.pos[1] > 7600; for (const q of T) { q.t += dt; q.p = add(q.p, mul(q.d, dt)); } while (T.length && T[0].t > life) T.shift(); if (on) { const v = vis(o), p = local(v, [-o.p.len * .62, .05, 0]), l = T[T.length - 1]; if (!l || len(sub(l.p, p)) > 34) T.push({ p, t: 0, d: [rand(-.5, .5), rand(-.5, .1), rand(-.5, .5)], cut: !l || len(sub(l.p, p)) > 300 }); }
    let b = null; for (let i = T.length - 1; i >= 0; i--) { const q = T[i]; if (b && !b.cut) { const z = len(sub(q.p, view.pos)), a = .62 * smooth(q.t / .22) * (1 - smooth((q.t - 5) / (life - 5))) * smooth((z - 26) / 90), r = Math.max(.5 + 1.15 * Math.pow(q.t, .62), z * .0017); if (a > .012) fx.streak(q.p, b.p, r, 2, C, a); } b = q; }
  }
}
/* 前からあった筋として、後ろへ T 秒ぶん置いておく */
const layTrail = (o, T = 14) => { const L = CON.L[o.slot] = []; for (let t = T; t > .3; t -= 34 / o.V) L.push({ p: mad(o.pos, o.f, -o.V * t - o.p.len * .6), t, d: [rand(-.5, .5), rand(-.5, .1), rand(-.5, .5)] }); };

/* ---------- 3番。1951년 12월, 속초 앞 ---------- */
const M3 = {
  me: 'p51', foe: 'yak9p', types: ['il10', 'mig15'], realm: 'home52', order: ['fast', 'near', 'far'],
  cast(w) { w.ds = WAR.join(w, 'p51', 0, { guard: 0, punch: .45, seat: [-78, 6, 46] }); w.a = WAR.join(w, 'p51', 0, { guard: .2, punch: .4 }); w.b = WAR.join(w, 'p51', 0, { guard: .2, punch: .4 }); w.yaks = [w.foe, ...[0, 1, 2].map(() => WAR.join(w, 'yak9p', 1))]; w.ils = [0, 1, 2].map(() => WAR.join(w, 'il10', 1, { surf_: 1 })); w.mig = WAR.join(w, 'mig15', 1, { guard: 0, hide: 0 }); },
  dress(w) { SCENE.blue(w, w.me); SCENE.blue(w, w.ds); SCENE.nose(w, w.mig); },
  parts: [
    /* 해안을 따라 북쪽으로. 집 위에서 날개를 흔든다 */
    function* (w, P) {
      const me = w.me, f = dirOf(322), A = [8700, 600, 8900]; put(me, A, f, 128); [[w.ds, [-37, 3, -30]], [w.a, [84, 13, -96]], [w.b, [112, 19, -138]]].forEach(([o, q]) => { put(o, from(me, [-q[2], q[1], q[0]]), f, 128); o.rail = form(me, q); }); const line_ = path_([[7150, 560, 6950], [6330, 440, 6030], [5250, 620, 4250], [3300, 800, 1400]]); WAR.caption('1951년 12월, 동해안'); P.mute = 1;
      WAR.S.tags = [{ o: w.ds, s: '덕수', a: () => clamp(1.9 - Math.abs(P.t - 6) / 3.4, 0, .95) }, { at: [HOME[0], groundAt(HOME[0], HOME[2]) + 14, HOME[2]], s: '집', a: () => { const d = Math.hypot(me.pos[0] - HOME[0], me.pos[2] - HOME[2]); return smooth((3400 - d) / 700) * smooth((d - 260) / 200); } }];
      let rk = 0, told = 0; const go = () => { if (rk) return; rk = P.t; WAR.hide('rock'); }; P.paint = null;
      while (true) { const dt = yield; line_(w, dt); pace_(me, 131, dt, .5); const d = Math.hypot(me.pos[0] - HOME[0], me.pos[2] - HOME[2]); if (!told && d < 1750) { told = 1; WAR.btn('rock', '날개 흔들기', { icon: 'rock', at: 'mid', key: 'KeyR', go }); }
        if (rk) { const t = P.t - rk; if (t < 2.9) { const a = WAR.rockOf(t); me.u = me.cu = flat(spin(flat(UP, me.f), me.f, a), me.f); } if (t > 1.5 && !w.ds.rk) { w.ds.rk = 1; const o = w.ds, t0 = P.t; o.rail = head(() => norm(sub(add(from(me, [30, 3, -37]), mul(me.f, 300)), o.pos)), () => me.V + clamp((30 - rel(me, o)[0]) * .4, -8, 8), { roll: () => WAR.rockOf(P.t - t0) || null }); } if (t > 4.7 && !w.ds.back) { w.ds.back = 1; w.ds.rail = form(me, [-37, 3, -30]); } }
        if (d > 2300 && told && me.pos[2] < HOME[2]) { WAR.hide('rock'); break; } if (P.t > 70) break; }
    },
    /* 속초 앞바다. 땅을 때리러 온 Il-10 셋과, 지키는 Yak 넷 */
    function* (w, P, fresh) {
      const me = w.me, f = dirOf(322); if (fresh) { put(me, [3300, 900, 2600], f, 136); [[w.ds, [-37, 3, -30]], [w.a, [84, 13, -96]], [w.b, [112, 19, -138]]].forEach(([o, q]) => { put(o, from(me, [-q[2], q[1], q[0]]), f, 136); o.rail = form(me, q); }); }
      WAR.S.tags = [{ o: w.ds, s: '덕수', a: .8 }]; P.mute = 0; const T0 = [me.pos[0] - 2300, 0, me.pos[2] - 4300]; w.ils.forEach((o, i) => put(o, [T0[0] + 80 * i, 560 + 8 * i, T0[2] - 60 * i], dirOf(150), 96, { surf_: 1, soft: 1.5, rail: route([[T0[0] + 900, 480, T0[2] + 2600, 98], [me.pos[0] + 300, 420, me.pos[2] - 700, 98], [T0[0] + 200, 460, T0[2] + 1200, 98], [T0[0] + 1500, 440, T0[2] + 400, 98]], { g: 2.5, loop: true }) })); P.arena = [T0[0] + 900, 900, T0[2] + 1800, 3600]; w.yaks.forEach((o, i) => put(o, [T0[0] - 260 + 170 * i, 980 + 30 * i, T0[2] - 420 - 90 * i], dirOf(152), 128, { soft: 1.35, rail: route([[T0[0] + 700, 900, T0[2] + 2300, 134], [me.pos[0], 800, me.pos[2], 136]], { g: 3 }) })); setFoe(w, w.ils[0], 3); P.goal = 7; P.count_ = 0; SCORE.play('one');
      yield* till(() => Math.min(...live(w).map(o => far(o, me))) < 1500, 16); free([...w.yaks, w.ds, w.a, w.b]); P.prowl = 1; P.lull = 7; P.rest = 6; for (const o of w.ils) if (o.alive) o.meek = 1;
      while (live(w).length > 0 && P.t < 210) { const dt = yield; { const d = Math.hypot(me.pos[0] - P.arena[0], me.pos[2] - P.arena[2]); if (d > 4200) guide_(w, P.arena, 900, dt, .3 * smooth((d - 4200) / 1500)); } P.count_ = 7 - live(w).length; P.lull -= live(w).length < 3 ? dt * .5 : 0; if (P.t > 120) for (const o of mates(w)) o.punch = 1.4; for (const o of w.ils) if (o.alive && o.rail && far(o, me) < 900 && !o.scared) { o.scared = 1; o.rail = null; } }
      WAR.drop(w, 99); P.prowl = 0; P.goal = 0; P.arena = null; SCORE.hush?.(1.4); for (const o of live(w)) o.rail = head(dirOf(330, 3), 150); yield* wait(3.4); yield* fade(1, 1.1);
    },
    /* 조용해진 뒤. 코가 빨간 미그 한 대가 뒤에 붙는다. 쏘지 않는다 */
    function* (w, P, fresh) {
      const me = w.me; P.mute = 0; { const g = dirOf(140); put(me, [1500, 860, 200], g, 132); put(w.ds, from(me, [-50, 6, -90]), g, 132); put(w.a, from(me, [140, 20, 160]), g, 132); put(w.b, from(me, [40, 30, 260]), g, 132); } for (const o of live(w)) if (o !== w.mig) WAR.park(o); w.ds.rail = form(me, [-230, 24, 160]); w.a.rail = form(me, [260, 40, 330]); w.b.rail = form(w.a, [64, 6, 58]); WAR.S.tags = []; void fresh; showPlane('me', me, 0, true); moveCamera(0, true); post.cut(); yield* fade(0, 1.3);
      const G = w.mig, home = () => { const d = sub([HOME[0], me.pos[1], HOME[2]], me.pos); return norm([d[0], 0, d[2]]); }; let t = 0; while (t < 5.5) { const dt = yield; t += dt; WAR.lead(w, norm(add(home(), [0, clamp((720 - me.pos[1]) / 900, -.2, .2), 0])), .22, dt); }
      put(G, from(me, [-560, 40, 60]), horiz(me.f), me.V + 60, { guard: 0 }); P.h = { o: G, mode: 'near', t: 0, shots: 0, next: 99, grip: 9, side: 1 }; P.keep = 1; let n = 0, tr = 1.0; const stick_ = { k: 'stick', fly(o, w_, dt) { const s = aimAt(o, me, .05), aim = norm(add(s.a, mul(cross(s.a, UP), Math.sin(w_.t * 2.1) * .004))), x = rel(me, o)[0]; WAR.steer(o, aim, 2.2, me.V + clamp((-x - 150) * .6, -50, 110), dt); if (s.r < 900) o.nose = aim; me.chaser = o; } }; G.rail = stick_; P.mode = 'near'; setFoe(w, G, 99);
      /* 세 번, 고리가 닫혀도 총알이 오지 않는다 */
      while (n < 3) { const dt = yield; const back = rel(me, G)[0] < -60 && far(G, me) < 330; tr -= back ? dt : 0; if (!P.ring && tr <= 0) { P.ring = { t: 0, T: [1.7, 1.5, 1.4][n], toll: 0, burst: .2, st: 0, ok: 0, mute: 1, o: G }; tell(w, 'ring', { o: G, shape: 'near' }); n++; tr = 2.6; } WAR.lead(w, norm(add(home(), [0, clamp((620 - me.pos[1]) / 900, -.2, .2), 0])), .16, dt); }
      yield* wait(2.6); P.h = null; P.mode = ''; P.ring = null; me.chaser = null;
      /* 옆으로 천천히 앞질러 나간다 */
      const side = rel(me, G)[2] > 0 ? 1 : -1; let u = 0; G.air = null; G.rail = { k: 'pass', fly(o, w_, dt) { u += dt; const [ff, r] = WAR.axes(me), x = rel(me, o)[0], seat = add(add(me.pos, mul(r, side * 34)), [0, 5, 0]), D = norm(sub(add(seat, mul(ff, x + 260)), o.pos)); if (!o.air) FLYER.take(o); FLYER.pilot(o, D, me.V + (u < 9 ? 26 : 26 + (u - 9) * 16), dt, { g: 5, p: 2.2, k: 1.3, up: 13, down: -16 }); } };
      while (rel(me, G)[0] < 240 && u < 26) { const dt = yield; WAR.lead(w, norm(add(home(), [0, clamp((560 - me.pos[1]) / 900, -.2, .2), 0])), .12, dt); }
      /* 마을 위에서 날개를 두 번 흔들고 북쪽으로 */
      const t0 = P.t; WAR.S.tags = [{ at: [HOME[0], groundAt(HOME[0], HOME[2]) + 14, HOME[2]], s: '집', a: () => .9 * smooth((P.t - t0) / 1) }]; let st = 0, tk = 0; G.rail = head((o) => { const d = sub([HOME[0], groundAt(HOME[0], HOME[2]) + 330, HOME[2]], o.pos), h = Math.hypot(d[0], d[2]); if (!st && (h < 1500 || P.t - t0 > 16)) { st = 1; tk = P.t; } if (st && P.t - tk > 5.4) return norm(add(dirOf(352, 0), [0, .36, 0])); return st ? norm([o.f[0], 0, o.f[2]]) : d; }, () => st && P.t - tk > 5 ? 285 : 178, { g: 5.5, p: 2.4, up: 13, roll: () => { const t = P.t - tk - .7; return st && t > 0 && t < 2.8 ? WAR.rockOf(t, 1.4) : null; } });
      while (P.t - t0 < 40) { const dt = yield; const d = Math.hypot(me.pos[0] - HOME[0], me.pos[2] - HOME[2]); WAR.lead(w, norm(add(home(), [0, clamp((430 - me.pos[1]) / 900, -.2, .2), 0])), .2, dt); if (st && P.t - tk > 9 && d < 900 || d < 420) break; }
      yield* wait(.4);
    }
  ]
};

/* ---------- 8번。1955년 10월, 동해 ---------- */
const M8 = {
  me: 'f86', foe: 'mig15', types: [], realm: 'autumn55', reins: 6.5, order: ['far', 'fast', 'near'],
  cast(w) { w.m = [0, 1, 2].map(i => WAR.join(w, 'f86', 0, { guard: .15, punch: .5 })); w.e = [w.foe, ...[0, 1, 2].map(() => WAR.join(w, 'mig15', 1))]; CON.L = {}; },
  parts: [
    /* 비행운. 네 대가 동해로 나가고, 북쪽에서 네 줄이 내려온다 */
    function* (w, P, fresh) {
      const me = w.me, f = dirOf(38); put(me, [-3600, 9050, 5200], f, 236); [[-42, 4, -36], [80, 12, -96], [112, 18, -138]].forEach((q, i) => { put(w.m[i], from(me, [-q[2], q[1], q[0]]), f, 236); w.m[i].rail = form(me, q, { sway: .8 }); }); P.paint = contrails; for (const o of [me, ...w.m]) layTrail(o); WAR.caption('1955년 10월, 동해'); P.mute = 1;
      let t = WAR.S.same ? 6 : 0; while (t < 7) { const dt = yield; t += dt; WAR.lead(w, dirOf(38, 1), .14, dt); pace_(me, 238, dt); }      // 落とされた後は、すれ違いの少し前から
      /* 四本の筋が、前を左から右へ横切り、こちらへ折れてくる */
      const [ff, rr] = WAR.axes(me), again_ = WAR.S.same, C = again_ ? from(me, [3600, 320, 300]) : from(me, [9200, 760, -4300]), g = again_ ? norm(sub(me.pos, C)) : norm(add(mul(rr, 1), mul(ff, -.18))); let tn = 0; w.e.forEach((o, i) => { const h = horiz(g), r = cross(h, UP), q = [[0, 0, 0], [-90, 10, 70], [150, 26, 110], [240, 34, 180]][i]; put(o, add(C, add(mul(r, q[0]), add([0, q[1], 0], mul(h, -q[2])))), g, 246, { soft: 1.1 }); layTrail(o, 17); const t0 = P.t; o.rail = head(() => !again_ && P.t - t0 < 9 + i * .5 ? norm([g[0], -.02, g[2]]) : norm(sub(add(me.pos, add(mul(WAR.axes(me)[1], q[0] * .9 + 110), [0, 50 + q[1], 0])), o.pos)), 252, { g: 3.6, p: 1.7 }); }); void tn; setFoe(w, w.e[0], 4); P.mute = 0; SCORE.play('in');
      yield* till(() => Math.min(...live(w).map(o => far(o, me))) < 900 || rel(me, w.e[0])[0] < 0, 34); free([...w.e, ...w.m]); P.prowl = 1; P.lull = 6; P.rest = 5; P.goal = 3; void fresh;
      while (live(w).length > 1 && P.t < 200) { yield; P.count_ = 4 - live(w).length; if (P.t > 110) for (const o of mates(w)) o.punch = 1.5; } for (const o of live(w).slice(1)) WAR.park(o); WAR.drop(w, 99); P.prowl = 0; P.goal = 0;
    },
    /* 마지막 한 대가 바다 쪽으로 내리꽂는다. 소리보다 빠르게 */
    function* (w, P, fresh) {
      const me = w.me; P.paint = contrails; let o = live(w)[0]; if (fresh) { put(me, [1200, 8300, -2600], dirOf(20), 250); o = put(w.e[3], from(me, [620, 60, 40]), dirOf(20), 262, {}); w.m.forEach((q, i) => put(q, from(me, [-200 - 90 * i, 60, 160 * (i - 1)]), dirOf(20), 250)); } if (!o) o = put(w.e[3], from(me, [900, 80, 200]), horiz(me.f), 262); setFoe(w, o, 999); P.keep = 1; for (const q of w.m) if (q.alive) q.rail = form(me, [-260 + 220 * q.no, 60, 420]); SCORE.play('dive'); o.soft = .30; o.smoke_ = .12; o.guard = by => { if (o.hp < 46) { o.smoke_ = .5; return st < 2 ? 0 : 1; } return 1; }; const az = (() => { const p = me.pos, d = sub([4200, 0, -5200], p); return norm([d[0], 0, d[2]]); })();
      let st = 0, t1 = 0; const g0 = () => Math.max(0, groundAt(o.pos[0], o.pos[2])); o.rail = head(() => { const h = o.pos[1] - g0(); if (st === 0) { t1 += STEP; if (h < 2050) st = 1; return t1 < 1.1 ? norm(add(o.f, [0, -.2, 0])) : norm(add(az, [0, -1.06, 0])); } if (st === 1) { if (o.f[1] > -.03) st = 2; return norm(add(az, [0, .10, 0])); } return norm(add(add(az, mul(cross(az, UP), .5 * Math.sin(P.t * .55))), [0, clamp((430 - h) / 600, -.2, .25), 0])); }, () => st === 0 ? 352 : st === 1 ? 318 : clamp(me.V + (300 - far(o, me)) * .3, 205, 290), { g: 8.2, up: 26, down: -20, k: 1.4, p: 3.2, roll: (q) => st === 0 && t1 < 1.0 ? null : null });
      while (o.alive && P.t < 90) { const dt = yield, d = far(o, me), back = rel(me, o)[0] > 0; if (st < 2 && back) { WAR.lead(w, norm(sub(add(o.pos, mul(o.f, 60)), me.pos)), .5, dt); me.V += (clamp(o.V + (d - 420) * .10, 230, 368) - me.V) * Math.min(1, dt * .9); view.shake = Math.max(view.shake, me.V > 318 ? .34 : 0); } else pace_(me, clamp(o.V + (d - 260) * .12, 190, 300), dt, .7); if (P.t > 46) o.soft = .9; }
      yield* wait(3.2); SCORE.play('out');
    },
    /* 셋이 붙고, 해안선을 넘어 집 쪽으로 */
    function* (w, P, fresh) {
      yield* fade(1, .7); const me = w.me, A = [9900, 1050, 1500], f = norm(sub([HOME[0], 1050, HOME[2]], A)); w.them.forEach(WAR.park); put(me, A, f, 205); [[-40, 3, -30], [52, 7, -52], [84, 12, -92]].forEach((q, i) => { const o = w.m[i]; put(o, from(me, [-120 - 130 * i, q[1] - 26, q[0] * 2.4]), f, 226); o.rail = form(me, q); }); P.paint = null; P.mute = 1; WAR.S.tags = [{ at: [HOME[0], groundAt(HOME[0], HOME[2]) + 14, HOME[2]], s: '집', a: () => .9 * smooth((P.t - 5) / 1.2) }]; setFoe(w, w.e[0]); void fresh; showPlane('me', me, 0, true); moveCamera(0, true); yield* fade(0, .9);
      while (P.t < 60) { const dt = yield, d = Math.hypot(me.pos[0] - HOME[0], me.pos[2] - HOME[2]); guide_(w, HOME, clamp(d * .12, 260, 1050), dt, .22); pace_(me, 190, dt); if (d < 1500) break; }
    }
  ]
};

/* ---------- 任務の並び ---------- */
const M = { 3: { when: '1951년 12월', where: '동해안', line: [{ fly: M3 }] }, 5: { when: '1952년 1월 15일', where: '승호리', line: [{ duel: ['home', 'film', 'board'] }] }, 8: { when: '1955년 10월', where: '동해', line: [{ fly: M8 }] } };
/* 次の区切りの物を、先に取り寄せる */
async function prep(q) { if (!q) return; if (q.fly) await WAR.need(q.fly); else if (q.duel) { await Promise.all(['p51', 'mig15'].map(needKit)); } else if (q.load) await q.load(); }
async function start(id, i = 0, part = 0) { Object.assign(S, { id, i, on: true, part }); SCENE.S.state = 'tour'; SCENE.S.glide = 0; for (const k of ['ffGo', 'ffLast', 'ffMid', 'ffEnd', 'ffStop', 'ffList']) $(k).hidden = true; root_.classList.remove('quiet'); SCORE.play('wait'); await run(part); }
const root_ = document.documentElement;
async function run(part = 0) { const q = M[S.id].line[S.i]; if (!q) return done(); await prep(q); if (q.fly) { WAR.S.then = advance; await WAR.enter(q.fly, part); } else if (q.duel) { WAR.leave(); REALM.off(); await board('me', 'p51'); await board('foe', 'mig15'); SCENE.duel(q.duel, advance, q.at); } else { WAR.S.on && WAR.leave(); CODA.begin(q.shots, advance); } }
function advance() { S.i++; run(); }
function done() { S.on = false; WAR.leave(); REALM.off(); SCENE.finish(); }
/* 表紙へ戻る時に、任務の物を片付ける */
function quit() { S.on = false; WAR.leave(); REALM.off(); if (craft.me?.id !== 'p51' && kitNow.p51) { scrap('me'); craft.me = build(kitNow.p51, 'p51'); } if (craft.foe?.id !== 'mig15' && kitNow.mig15) { scrap('foe'); craft.foe = build(kitNow.mig15, 'mig15'); } prefs.me = 'p51'; prefs.foe = 'mig15'; }
return { S, M, quit, start, run, advance, done, fade, contrails, layTrail, HOME, M3, M8 };
})();
