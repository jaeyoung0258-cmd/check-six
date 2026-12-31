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
/* 싸움터 C 에서 R 보다 멀어지면 되돌린다。相手をすぐ前に追っている間は手を出さない(追う向きと争って、いつまでも当たらなくなる) */
const stray_ = (w, C, R, alt, dt) => { const me = w.me, d = Math.hypot(me.pos[0] - C[0], me.pos[2] - (C[2] ?? C[1])); if (d < R) return; const o = w.foe, q = w.play.off(o) ? 1 : Math.max(smooth((far(o, me) - 1100) / 700), smooth((between(horiz(me.f), horiz(sub(o.pos, me.pos))) - 1.1) / .5), .7 * smooth((d - R - 3600) / 900)); if (q > 0) guide_(w, C, alt, dt, .3 * q * smooth((d - R) / 1500)); };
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
  me: 'p51', foe: 'yak9p', types: ['il10', 'mig15'], realm: 'home52', reel: ['ld1220'], order: ['fast', 'near', 'far'],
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
      while (live(w).length > 0 && P.t < 210) { const dt = yield; { const d = Math.hypot(me.pos[0] - P.arena[0], me.pos[2] - P.arena[2]); stray_(w, P.arena, 4200, 900, dt); } P.count_ = 7 - live(w).length; P.lull -= live(w).length < 3 ? dt * .5 : 0; if (P.t > 120) for (const o of mates(w)) o.punch = 1.4; for (const o of w.ils) if (o.alive && o.rail && far(o, me) < 900 && !o.scared) { o.scared = 1; o.rail = null; } }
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
      const t0 = P.t; P.mute = 1; WAR.S.tags = [{ at: [HOME[0], groundAt(HOME[0], HOME[2]) + 14, HOME[2]], s: '집', a: () => .9 * smooth((P.t - t0) / 1) }]; let st = 0, tk = 0; G.rail = head((o) => { const d = sub([HOME[0], groundAt(HOME[0], HOME[2]) + 330, HOME[2]], o.pos), h = Math.hypot(d[0], d[2]); if (!st && (h < 1500 || P.t - t0 > 16)) { st = 1; tk = P.t; } if (st && P.t - tk > 5.4) return norm(add(dirOf(352, 0), [0, .36, 0])); return st ? norm([o.f[0], 0, o.f[2]]) : d; }, () => st && P.t - tk > 5 ? 285 : 178, { g: 5.5, p: 2.4, up: 13, roll: () => { const t = P.t - tk - .7; return st && t > 0 && t < 2.8 ? WAR.rockOf(t, 1.4) : null; } });
      while (P.t - t0 < 40) { const dt = yield; const d = Math.hypot(me.pos[0] - HOME[0], me.pos[2] - HOME[2]); WAR.lead(w, norm(add(home(), [0, clamp((430 - me.pos[1]) / 900, -.2, .2), 0])), .2, dt); if (st && P.t - tk > 9 && d < 900 || d < 420) break; }
      yield* wait(.4);
    }
  ]
};

/* ---------- 8번。1955년 10월, 동해 ---------- */
const M8 = {
  me: 'f86', foe: 'mig15', types: [], realm: 'autumn55', thin: 6200, reel: ['ld55'], reins: 6.5, order: ['far', 'fast', 'near'],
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
    /* 셋이 붙고, 산을 등지고 집 쪽으로. 마당에서는 이 네 대가 산 쪽에서 온다 */
    function* (w, P, fresh) {
      yield* fade(1, .7); const me = w.me, A = [650, 1180, 3650], f = norm(sub([HOME[0], 1180, HOME[2]], A)); w.them.forEach(WAR.park); put(me, A, f, 205); [[-40, 3, -30], [52, 7, -52], [84, 12, -92]].forEach((q, i) => { const o = w.m[i]; put(o, from(me, [-120 - 130 * i, q[1] - 26, q[0] * 2.4]), f, 226); o.rail = form(me, q); }); P.paint = null; P.mute = 1; WAR.S.tags = [{ at: [HOME[0], groundAt(HOME[0], HOME[2]) + 14, HOME[2]], s: '집', a: () => .9 * smooth((P.t - 5) / 1.2) }]; setFoe(w, w.e[0]); void fresh; showPlane('me', me, 0, true); moveCamera(0, true); yield* fade(0, .9);
      while (P.t < 60) { const dt = yield, d = Math.hypot(me.pos[0] - HOME[0], me.pos[2] - HOME[2]); guide_(w, HOME, clamp(d * .16, 300, 1180), dt, .22); pace_(me, 190, dt); if (d < 1500) break; }
    }
  ]
};

/* ---------- 追われる味方と、その後ろの敵。6번 と 7번 ---------- */
/* 自機から見た道すじ K [[秒, [前, 上, 右]] …] をたどる。姿勢は flyer.js が作り、ずれは少しずつ寄せる */
const dance_ = (me, K, { g = 6, pull = 2.4 } = {}) => { let s = 0; const T_ = K[K.length - 1][0]; return { k: 'dance', fly(o, w, dt) { s += dt; const q = curve_(K, Math.min(T_, s)), n = curve_(K, Math.min(T_, s + .3)), T = from(me, q), v = add(mul(sub(from(me, n), T), 1 / .3), mul(me.f, me.V)); if (!o.air) FLYER.take(o); FLYER.pilot(o, norm(add(sub(T, o.pos), mul(v, 1.1))), len(v) + clamp(dot(sub(T, o.pos), o.f) * .8, -14, 30), dt, { g, p: 2.8, k: 2.4, up: 26, down: -24 }); o.pos = add(o.pos, mul(sub(T, o.pos), 1 - Math.exp(-dt * pull))); } }; };
/* 自機のまわりを、離れて回っている */
const orbit_ = (me, R, up, V, side = 1) => head(o => { const d = sub(me.pos, o.pos), r = Math.hypot(d[0], d[2]), h = horiz(d); return norm(add(add(mul(cross(h, UP), side), mul(h, clamp((r - R) / R, -.8, .9))), [0, clamp((me.pos[1] + up - o.pos[1]) / 300, -.2, .2), 0])); }, V, { g: 3.6 });
/* 決めた向きの左右へ、鋭く切り返しては、少しの間まっすぐ飛ぶ。まっすぐの間が狙い目。自機の向きを追って回り続けないように、向きは始めに決める
   amp 切り返しの角の半分  turn 切り返しにかける秒  hold まっすぐの秒  gap 自機との間合い  V 速さ  y 高さ  side 初めの側  burst 初めのまっすぐ */
const jink_ = (me, { amp = .30, turn = 1.9, hold = 3.1, gap = 200, V = 140, y = null, side = 1, burst = 0, g = 5.2, az = null } = {}) => { const b = az ? horiz(az) : horiz(me.f), y0 = y ?? me.pos[1] + 12; let t = -burst, u = 0, n = 0, h0 = 0, h1 = side * amp; return { k: 'jink', fly(o, w, dt) { t += dt; if (t > 0) { u += dt; if (u > turn + hold * (n % 3 === 1 ? .7 : 1)) { u = 0; n++; h0 = h1; h1 = -h1 * (n % 2 ? .85 : 1.15); } } const x = dot(sub(o.pos, me.pos), horiz(me.f)), R_ = far(o, me), H = t > 0 ? lerp(h0, h1, smooth(u / turn)) : 0, D = spin(b, UP, H), yy = y0 + 34 * Math.sin(t * .47); if (!o.air) FLYER.take(o); FLYER.pilot(o, norm([D[0], clamp((yy - o.pos[1]) / 260, -.22, .16), D[2]]), x < 30 && R_ < 260 ? me.V + 70 : clamp(lerp(V, me.V, .6) + (gap - R_) * .20, V * .74, V * 1.26), dt, { g, p: 2.9, k: 2.2, up: 18, down: -16 }); } }; };
/* 追われる機体。広い輪をゆっくり描きながら、左右へ切り返して逃げる。向きの基準は世界に固定してあって、戦いの場所の端へ寄った時と、こちらから遠く離れた時だけ、ゆっくり回す
   (こちらの機首の先を目指して飛ばすと、こちらが追って曲がるほど相手も回り込んで、いつまでも互いに回り続ける)。top この高さでの速さ  y 高さ */
const flee_ = (me, sg, top, y) => { const jet = top > 200, amp = jet ? .25 : .34, turn = jet ? 2.7 : 2.2, hold = jet ? 2.8 : 2.6, lead_ = jet ? 470 : 380; let t = 0, u = 0, n = 0, h0 = 0, h1 = sg * amp, b = null, C0 = null; return { k: 'flee', fly(o, w, dt) {
  t += dt; b ||= horiz(add(mul(horiz(me.f), 1.2), horiz(o.f))); C0 ||= [me.pos[0], 0, me.pos[2], 4200]; u += dt; if (u > turn + hold * (n % 3 === 1 ? .75 : 1)) { u = 0; n++; h0 = h1; h1 = -h1 * (n % 2 ? .88 : 1.12); }
  const A = w.play.arena || C0, d = sub(o.pos, me.pos), s = dot(d, b), R_ = Math.hypot(d[0], d[2]), c = [A[0] - o.pos[0], 0, A[2] - o.pos[2]], out = Math.hypot(c[0], c[2]), R0 = A[3] || 3600, to = (v, k) => { const e = Math.atan2(dot(cross(b, v), UP), dot(b, v)); b = horiz(spin(b, UP, clamp(e, -1, 1) * k * dt)); };
  if (out > R0 * .3) to(norm(c), .095 * smooth((out - R0 * .3) / (R0 * .45))); if (R_ > 1700) to(horiz(sub(add(me.pos, mul(horiz(me.f), 900)), o.pos)), .16 * smooth((R_ - 1700) / 900));
  const D = spin(b, UP, lerp(h0, h1, smooth(u / turn)) + .05 * Math.sin(t * 1.3)), yy = y + 50 * Math.sin(t * .46) + clamp(me.pos[1] - y, -220, 220) * .6; if (!o.air) FLYER.take(o);
  FLYER.pilot(o, norm([D[0], clamp((yy - o.pos[1]) / 330, -.24, .22), D[2]]), s < 110 && R_ < 900 ? me.V + 60 : clamp(clamp(me.V * .92, top * .66, top * .92) + (lead_ + 60 - s) * .055, top * .60, top * 1.06), dt, { g: 5, p: 2.6, k: 1.7 }); } }; };
/* 追う機体。r の後ろ gap m に付いて、間を置いて撃つ */
const six_ = (r, gap = 240) => { let u = 1.4; return { k: 'six', fly(o, w, dt) { const s = aimAt(o, r, 0), x = far(o, r); if (!o.air) FLYER.take(o); FLYER.pilot(o, norm(add(s.a, [0, .006, 0])), r.V + clamp((x - gap) * .35, -30, 60), dt, { g: 6.6, p: 2.8, k: 2.1 }); u -= dt; if (u < 0) { o.trigger = u > -.45 && s.err < .16; if (u < -.45) u = 1.5 + w.rnd() * 1.5; } } }; };
/* 組を、こちらの前に出す。見えている所からは動かさない */
function duo_(w, r, q, sg, V, gap) { const me = w.me; if (!WAR.VIEW.sees(r) || far(r, me) > 2600) { r.pos = from(me, [980, 80, sg * 560]); r.f = r.nose = horiz(add(me.f, mul(WAR.axes(me)[1], -sg * .8))); r.u = r.cu = UP; } r.V = V; r.air = null; if (!WAR.VIEW.sees(q) || far(q, r) > 1200) { q.pos = add(r.pos, add(mul(horiz(r.f), -gap), [0, 34, 0])); q.f = q.nose = horiz(r.f); q.u = q.cu = UP; } q.V = V + 8; q.air = null; }

/* ---------- 여는 장면。1952년 1월 15일의 골짜기。빨간 코 が、曲がる先にいつも先に来ている ---------- */
const M0 = {
  me: 'p51', foe: 'mig15', types: [], realm: '',
  cast() {}, dress(w) { SCENE.nose(w, w.foe); SCENE.blue(w, w.me); },
  parts: [function* (w, P) {
    const me = w.me, o = w.foe, V = 178, s0 = 1500; P.mute = P.keep = 1; P.hold = { thr: .9 }; WAR.S.black = 1; WAR.S.tags = []; setFoe(w, o, 9999); o.guard = 0; COMM.reset(); SCORE.play('wait');
    const ln = (t, a, b, x) => x * ss_(a, b, t), dm = t => ln(t, 4.3, 5.5, 40) - ln(t, 8.4, 9.9, 82) + ln(t, 12.4, 13.8, 46), way = (s, d, up) => { const q = PEAKS.at(s), [mu, mh] = MIG52.line(s); return add(q.p, add(mul(q.r, mu + d), [0, mh + up, 0])); }; let t = 0;
    const fly = (q, s, d, up) => { const p = way(s(t), d(t), up), a = way(s(t - .30), d(t - .30), up), b = way(s(t + .30), d(t + .30), up), f = norm(sub(b, a)), g = mul(add(sub(b, p), sub(a, p)), 1 / .09), u = flat(add([0, G0 * .72, 0], g), f); q.pos = p; q.f = q.nose = f; q.u = q.cu = q.u ? flat(add(mul(q.u, .90), mul(u, .10)), f) : u; q.V = V; q.n = 1.5; q.ground = groundAt(p[0], p[2]); };
    const sm = t => s0 + V * t, sg = t => sm(t) - lerp(96, 78, ss_(0, 12, t)), dg = t => dm(t + .62) * .96, pose = () => { fly(me, sm, dm, 16); fly(o, sg, dg, 25); }; me.rail = { k: 'p', fly() {} }; o.rail = { k: 'p', fly() {} }; put(me, way(s0, 0, 16), PEAKS.at(s0).f, V, { guard: 0 }); put(o, way(s0 - 96, 0, 25), PEAKS.at(s0).f, V, { guard: 0 }); me.rail = { k: 'p', fly() {} }; o.rail = { k: 'p', fly() {} }; for (let i = 0; i < 40; i++) pose(); for (const q of [me, o]) showPlane(q.slot, q, 0, true);
    RISE.S.on = true; RISE.S.skip = false; WAR.S.note = { s: '실제 사건에서 때와 곳을 가져온 픽션입니다.', t: 0, T: 3.4 }; { let u = 0; while (u < 3.7 && !RISE.S.skip) u += yield; WAR.S.note = null; } SCORE.play('joust');
    const at = (q, a, r, u) => { const [f, rr] = WAR.axes(q), p = vis(q).pos || q.pos; return add(p, add(mul(f, a), add(mul(rr, r), [0, u, 0]))); }, CAM = [
      [0, 4.3, () => ({ p: at(me, 21, 6.4, -.6), at: add(at(me, -20, 0, 2.2), [0, 0, 0]), fov: 39 })],
      [4.3, 8.4, () => ({ p: at(o, -23, -4.2, 5.4), at: at(o, 60, 0, -2), fov: 42 })],
      [8.4, 12.1, () => ({ p: at(me, -44, 40, 15), at: at(me, -40, 0, 4), fov: 50 })],
      [12.1, 15.6, () => ({ p: at(o, 10.5, -3.2, -2.1), at: at(o, 2.2, 0, .1), fov: 40 })]]; let n = -1;
    WAR.S.shot = { t: 0, cam(dt, x) { const i = CAM.findIndex(q => t < q[1]), q = CAM[i < 0 ? CAM.length - 1 : i]; if (i !== n) { n = i; post.cut(); } const c = q[2](); view.shake = i === 3 ? .10 : .22; return { p: c.p, f: norm(sub(c.at, c.p)), u: norm(add(UP, mul((i === 1 ? o : me).u, .25))), fov: c.fov }; } };
    const L = [[.5, 'p1'], [2.6, 'p2'], [3.7, 'p3'], [5.6, 'p4'], [8.6, 'p5'], [12.0, 'p6']]; while (t < 15.6 && !RISE.S.skip) { const dt = yield; t += dt; pose(); WAR.S.black = Math.max(0, 1 - t / .7); while (L.length && t > L[0][0]) COMM.say(L.shift()[1], { keep: 6, gap: .12 }); o.trigger = t > 5.0 && t < 5.7 || t > 9.6 && t < 10.3 || t > 14.5; if (t > 14.9) WAR.S.white = Math.max(WAR.S.white, ss_(14.9, 15.5, t)); }
    o.trigger = false; w.shots.length = 0; SCORE.cut(); WAR.S.black = 1; WAR.S.white = 0; COMM.clear(); CODA.quiet(0, .02); RISE.S.on = RISE.S.skip = false; $('ffSkip').hidden = true; yield* wait(.9); WAR.S.note = { s: '8년 전', t: 0, T: 2.6 }; yield* wait(2.8); CODA.quiet(1, .2);
  }]
};
const ss_ = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));

/* 싸우는 동안의 무전。L: { behind 뒤에 붙었을 때, past 앞으로 나갔을 때, down 내가 떨어뜨렸을 때, ally 우리 편이 떨어뜨렸을 때 } それぞれ番号の並び */
const talk_ = (P, L) => { const at = {}, n = {}, one = (k, gap) => { const Q = L[k]; if (!Q?.length || P.T - (at[k] ?? -99) < gap) return; at[k] = P.T; n[k] = (n[k] ?? -1) + 1; COMM.say(Q[n[k] % Q.length], { keep: 1.6 }); }; P.talk = e => { if (e.what === 'run') one('behind', 13); else if (e.what === 'by') one('past', 16); else if (e.what === 'down') one(e.mine ? 'down' : 'ally', 6); }; };
/* 任務の終わり。言葉と音楽を出して、少し飛ぶ */
function* finish_(w, P, s = '임무 완료', T = 4.6) { COMM.done(s); SCORE.play('clear'); P.mute = 1; P.goal = 0; let t = 0; while (t < T) t += yield; }
const say = (id, o) => COMM.say(id, o), goal = (s, o) => COMM.goal(s, o);

/* ---------- 1번。1944년 4월, 대구。졸업 시험 ---------- */
/* こちらの前を、切り返しながら飛ぶ。離されると待っていてくれる */
const tutor_ = (me, V0, gap, y, amp = 1) => { let t = 0; return { k: 'tutor', fly(o, w, dt) { const C = w.play.cam, q = C ? clamp(C.t / C.need, 0, 1) : 0; t += dt * (1 + .5 * q); const [x, , z] = rel(me, o), [f, r] = WAR.axes(me), sw = amp * (1 + .55 * q) * (Math.sin(t * .46) * .52 + .20 * Math.sin(t * 1.05 + 1)), D = norm(add(f, add(mul(r, sw - clamp(z / 260, -.7, .7)), [0, clamp((y() + 16 * Math.sin(t * .6) - o.pos[1]) / 130, -.16, .16), 0]))); if (!o.air) FLYER.take(o); FLYER.pilot(o, D, x < 30 ? me.V + 14 : clamp(V0 + (gap - x) * .10, V0 * .70, V0 * 1.16), dt, { g: 2.3, p: 1.7, k: 1.05, up: 7, down: -8 }); } }; };
const rockBy = (w, o, base, T = 2.9) => { const t0 = w.play.t; o.rail = head(base.d, base.v, { g: 2.6, p: 2.2, roll: () => w.play.t - t0 < T ? WAR.rockOf(w.play.t - t0) : null }); };
const DAE = [-660, -6300, 0];
const M1 = {
  me: 'ki9', foe: 'ki9', types: [], realm: 'spring44', reins: 2.7, order: ['near', 'near', 'near'], nodive: 1,
  cast(w) { w.foe.guard = 0; w.ds = WAR.join(w, 'ki9', 0, { guard: 0 }); },
  parts: [
    /* 세 판. 두 판을 먼저 이기면 합격 */
    function* (w, P) {
      const me = w.me, H = w.foe, D = w.ds, f = dirOf(63), sc = P.score = [0, 0]; P.kin = P.keep = 1; WAR.S.tags = []; const place = () => { put(me, [-7400, 640, 5700], f, 54); put(H, from(me, [58, 7, 22]), f, 54); put(D, from(me, [-26, 12, -44]), f, 54); H.guard = D.guard = 0; H.rail = form(me, [22, 7, -58], { g: 2.4 }); D.rail = form(me, [-44, 12, 26], { g: 2.4, sway: 1.6 }); setFoe(w, H, 9999); }; place();
      yield* RISE.go(w, P, { title: { no: '임무 1', name: '졸업 시험', when: '1944년 4월, 대구' }, place, ignite: { o: me, at: DAE, snd: 'rad', T: 4.6, side: 1, cam: [5.6, 3.6, -.55], look: [1.1, 0, .45], fov: 34 }, pass: { L: [H, me], at: DAE, V: 46, first: 2.35, gap: 1.05, T: 4.6, fov: 19, low: 2.4, wide: 1.1 }, join: { T: 6.6, cam: [[17, 10, -1.6], [2, 13, 1.2], [-14, 4, 3]], fov: [30, 32, 44] } });
      P.mute = 0; WAR.S.tags = [{ o: H, s: '형', a: .95 }]; const y_ = () => clamp(me.pos[1], 520, 900) + 12, safe = dt => { if (me.pos[1] - me.ground < 220) WAR.lead(w, norm(add(horiz(me.f), [0, .16, 0])), .3, dt, 1); if (Math.hypot(me.pos[0], me.pos[2]) > 9000) guide_(w, [0, 0, 0], 700, dt, .2); pace_(me, 57, dt, .12); };
      /* 이긴 판의 수. 위 가운데 */
      P.draw = () => { const y = H_() < 480 ? 43 : 54, k = clamp(1 - (COMM.S.ban ? 1 : 0), 0, 1); if (!k || P.hold) return; g.save(); g.textBaseline = 'middle'; g.font = `700 13.5px ${KR}`; for (const [s, n, sd] of [['원호', sc[0], -1], ['형', sc[1], 1]]) { g.textAlign = sd < 0 ? 'right' : 'left'; g.shadowColor = 'rgba(3,9,20,.9)'; g.shadowBlur = 5; g.fillStyle = sd < 0 ? '#bfe0ff' : '#ffd9a0'; g.fillText(s, W / 2 + sd * 46, y); for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(W / 2 + sd * (18 + i * 14), y, 4.6, 0, 7); g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.9)'; if (i < n) g.fill(); g.stroke(); } } g.restore(); };
      /* 형을 쫓는 판 */
      const chase = function* (T, need, amp) { H.air = null; H.rail = tutor_(me, 54, 128, y_, amp); P.h = P.ring = null; P.mode = ''; me.chaser = null; P.cam = { need, far: 330, wide: .10, t: 0 }; let left = T, nag = 4, was = 0, lost = 0, said = 0; goal('형을 원 안에 넣고 사격 단추를 누른다', { left: T, head: '이번 판' }); while (!P.cam.done && left > 0) { const dt = yield; left -= dt; if (COMM.S.goal) COMM.S.goal.left = left; safe(dt); if (P.cam.on && P.trig && !said) { said = 1; say('r103', { keep: 2 }); } if (P.cam.t > .7 && !P.cam.on) { lost += dt; if (lost > 2.2 && !was) { was = 1; say('r104', { keep: 2 }); } } else lost = 0; if ((nag += dt) > 13 && P.cam.t < .3) { nag = -12; say('r102', { keep: 3 }); } } const ok = !!P.cam.done; if (ok) { P.cam.t = P.cam.need; snd('tink2', { v: .8, rate: .8 }); if (!WAR.reel) WAR.reel = WAR.cutFilm(5.2, H, 'ld44'); } P.cam = null; return ok; };
      /* 형이 쫓아오는 판. 세 번 피하면 형이 지나친다 */
      const evade = function* () {
        const s0 = rel(me, H)[2] > 0 ? 1 : -1; P.cam = null; H.air = null; H.rail = head(() => { const [ff, r] = WAR.axes(me); return norm(add(add(mul(ff, -.35), mul(r, s0 * .9)), [0, .34, 0])); }, 50, { g: 2.6, p: 2.0, up: 12 }); goal('형이 찍기 직전에 꺾는다', { n: 0, of: 3, head: '이번 판' }); say('r107', { keep: 6 }); say('r108', { keep: 9 }); { let u = 0; while (u < 9 && (WAR.VIEW.sees(H) || u < 2)) { const dt = yield; u += dt; safe(dt); } }
        put(H, from(me, [-130, 14, 22]), horiz(me.f), me.V + 14, { guard: 0 }); setFoe(w, H, 9999); P.h = { o: H, mode: 'near', t: 0, shots: 0, next: 99, grip: 9, side: 1 }; P.mode = 'near'; const gap = 62; H.rail = { k: 'stick', fly(o, w_, dt) { const a = WAR.aimPoint(w, o), x = rel(me, o)[0]; WAR.steer(o, a, 1.4, me.V + clamp((-x - gap) * .5, -14, 26), dt); if (far(o, me) < 300) o.nose = a; me.chaser = o; } };
        let ok = 0, bad = 0, nx = 1.6, n = 0, t = 0; WAR.S.told.dodge = 1; while (ok < 3 && bad < 2 && t < 90) { const dt = yield; t += dt; safe(dt); const back = rel(me, H)[0] < -30 && far(H, me) < 150; nx -= back && !P.ring ? dt : 0; if (P.ring?.st && !P.ring.seen) { P.ring.seen = 1; nx = 1.7; if (P.ring.lv > 0) { ok++; if (COMM.S.goal) COMM.S.goal.n = ok; if (ok === 1) say('r109', { keep: 2 }); else if (ok === 3) say('r111', { keep: 2 }); } else { bad++; view.shake = Math.max(view.shake, .25); if (bad < 2) say('r110', { keep: 2 }); } } if (!P.ring && nx <= 0) { P.shape = 'near'; P.ring = { t: 0, T: [2.5, 2.0, 1.8, 1.7][Math.min(3, n)], toll: 0, burst: .2, st: 0, ok: 0, mute: 1, o: H }; tell(w, 'ring', { o: H, shape: 'near' }); if (n < 2) WAR.tip(touch ? '기동 단추를 옆으로 튕기기' : '방향키로 꺾기', 2.4); n++; nx = 99; } }
        P.h = P.ring = null; P.mode = ''; me.chaser = null; if (ok < 3) return false;
        /* 지나친 형을 찍는다 */
        H.air = null; H.rail = tutor_(me, 53, 96, y_, .62); { let u = 0; while (u < 6 && rel(me, H)[0] < 24) { const dt = yield; u += dt; safe(dt); H.V += (me.V + 22 - H.V) * dt * 2; } } SCENE.passBy(H); say('r112', { cut: 1 }); goal('지금 찍는다', { left: 22, head: '형이 앞으로 나왔다' }); P.cam = { need: 1.6, far: 330, wide: .12, t: 0 }; let left = 22; while (!P.cam.done && left > 0) { const dt = yield; left -= dt; if (COMM.S.goal) COMM.S.goal.left = left; safe(dt); } const done = !!P.cam.done; if (done) snd('tink2', { v: .8, rate: .8 }); P.cam = null; return done;
      };
      /* 진 쪽이 날개를 두 번 흔든다 */
      const over = function* (ok) { sc[ok ? 0 : 1]++; COMM.goal(null); P.mute = 1; WAR.S.same = 0; if (ok) { H.air = null; rockBy(w, H, { d: () => norm(add(horiz(me.f), [0, .02, 0])), v: () => me.V + 5 }); say('r105', { cut: 1, keep: 6 }); let u = 0; while (u < 3.8) { const dt = yield; u += dt; safe(dt); } } else { H.air = null; H.rail = form(me, [16, 5, 34], { g: 3 }); say('r113', { cut: 1, keep: 6 }); let rk = 0, u = 0; WAR.btn('rock', '날개 흔들기', { icon: 'rock', at: 'mid', hot: true, key: 'KeyR', go() { rk = 1; WAR.hide('rock'); } }); while (!rk && u < 6) { const dt = yield; u += dt; safe(dt); } WAR.hide('rock'); u = 0; while (u < 3.2) { const dt = yield; u += dt; if (u < 2.9) me.u = me.cu = flat(spin(flat(UP, me.f), me.f, WAR.rockOf(u)), me.f); safe(dt); } } P.mute = 0; };
      say('r101', { keep: 6 }); yield* over(yield* chase(75, 3, .95)); yield* over(yield* evade()); if (sc[0] === 1 && sc[1] === 1) { say('r114', { keep: 6 }); yield* over(yield* chase(60, 2.4, 1.25)); }
      if (sc[1] > 1) { WAR.fail('형에게 두 번 찍혔다', 'r116'); while (true) yield; }
      say('r115', { keep: 6 }); H.rail = form(me, [18, 5, 26], { g: 3 }); yield* finish_(w, P, '합격', 4.4); say('r117', { keep: 6 }); { let u = 0; while (u < 3.4) { const dt = yield; u += dt; safe(dt); } } yield* fade(1, .7);
    },
    /* 덕수의 차례. 속도를 버려서 이긴다. 형은 그러지 말라고 한다 */
    function* (w, P) {
      const me = w.me, H = w.foe, D = w.ds, f = dirOf(330); P.kin = P.mute = P.keep = 1; P.draw = null; P.hold = { thr: .8 }; COMM.goal(null); put(me, [-6400, 760, 6700], f, 53, {}); me.rail = head(f, 53, { g: 1 }); me.unseen = 1; H.guard = D.guard = 0; WAR.S.tags = [];
      const KD = [[0, [84, 9, 0]], [1.6, [84, 9, 17]], [3.4, [84, 9, -16]], [5.0, [84, 9, 9]], [6.0, [79, 12, 2]], [7.2, [57, 19, 0]], [8.4, [35, 17, -1]], [9.8, [21, 10, 0]], [13, [22, 8, 2]], [40, [24, 9, 0]]], KH = [[0, [46, 7, 1]], [1.6, [47, 7, 12]], [3.4, [47, 7, -10]], [5.0, [47, 7, 5]], [6.2, [51, 5, 1]], [7.4, [58, 3, 0]], [8.8, [65, 3, 0]], [11, [70, 7, 0]], [40, [72, 9, 0]]];
      put(D, from(me, KD[0][1]), f, 53); put(H, from(me, KH[0][1]), f, 53); D.rail = dance_(me, KD, { g: 4, pull: 3 }); H.rail = dance_(me, KH, { g: 4, pull: 3 }); for (const o of [me, H, D]) showPlane(o.slot, o, 0, true); let t = 0, n = -1, rk = 0;
      const at = (a, r, u) => from(me, [a, u, r]), mid = () => mul(add(vis(H).pos || H.pos, vis(D).pos || D.pos), .5), CAM = [[4.7, () => ({ p: at(118, 25, 13), at: mid(), fov: 40 })], [10.4, () => ({ p: at(52, 46, 9), at: add(mid(), [0, 1, 0]), fov: 44 })], [16.4, () => ({ p: at(3, 4.5, 14.5), at: at(60, 0, 7), fov: 34 })], [99, () => ({ p: at(98 - (t - 16.4) * .5, 32, 5), at: add(mid(), [0, 2, 0]), fov: 40 })]];
      WAR.S.tags = [{ o: H, s: '형', a: .95, on: 1 }, { o: D, s: '덕수', a: .95, on: 1 }]; WAR.S.shot = { t: 0, hud: 1, cam() { const i = CAM.findIndex(q => t < q[0]), c = CAM[i][1](); if (i !== n) { n = i; post.cut(); } return { p: c.p, f: norm(sub(c.at, c.p)), u: UP, fov: c.fov }; } }; WAR.S.black = 1; SCORE.play('wait');
      const L = [[.7, 'r118'], [2.8, 'r119'], [5.1, 'r120'], [8.9, 'r121'], [11.4, 'r122'], [14.6, 'r123'], [16.6, 'r124'], [23.2, 'r125']]; let end = 1e9; while (t < end) { const dt = yield; t += dt; WAR.S.black = Math.max(0, 1 - t / .7); if (L.length && t > L[0][0] && (t < 11 || !COMM.busy())) say(L.shift()[1], { keep: 20 }); if (!rk && t > 10.6) { rk = 1; H.air = null; rockBy(w, H, { d: () => norm(sub(add(from(me, [72, 9, 0]), mul(me.f, 200)), H.pos)), v: () => 53 }); } if (!L.length && !COMM.busy() && end > 1e8) end = t + 1.5; if (t > end - 1.0) WAR.S.black = ss_(end - 1.0, end - .05, t); }
      WAR.S.shot = null; WAR.S.black = 1; P.hold = null; me.unseen = 0;
    }
  ]
};
const H_ = () => H;

/* ---------- 2번。1950년 6월, 38선 까지。7월, 낙동강 ---------- */
const LINE38 = HOME[2] + 3000;      // 38선。집 은 그 북쪽 3km
const M2A = {
  me: 't6', foe: 't6', types: [], realm: 'june50', reins: 3.2,
  cast(w) { w.ds = WAR.join(w, 't6', 0, { guard: 0 }); },
  parts: [function* (w, P) {
    const me = w.me, D = w.ds, A = [7640, 560, 12050], f = norm(sub([6950, 0, 9000], [A[0], 0, A[2]])); put(me, A, f, 78); put(D, from(me, [150, 16, 96]), f, 78); D.rail = head(() => norm(add(f, add(mul(cross(f, UP), .035), [0, .002, 0]))), 80); P.mute = 1; WAR.caption('1950년 6월 24일, 강릉 북쪽'); const line_ = path_([[7350, 520, 10900], [6950, 520, 9100], [6700, 520, 7000]], .16), at38 = [6550, groundAt(6550, LINE38) + 6, LINE38], at_ = [HOME[0], groundAt(HOME[0], HOME[2]) + 14, HOME[2]]; let asked = 0, back = 0;
    WAR.S.tags = [{ o: D, s: '덕수', a: .9 }, { at: at38, s: '38선', a: () => .9 * smooth((P.t - 9) / 2) * smooth((me.pos[2] - LINE38 - 250) / 250) }, { at: at_, s: '집', a: () => .95 * smooth((P.t - 13) / 2) }];
    while (P.t < 4) { const dt = yield; line_(w, dt); pace_(me, 80, dt, .5); } WAR.btn('call', '요기 부르기', { key: 'KeyT', hot: true, go() { if (asked) return; asked = P.t; WAR.click(2); WAR.click(2, .85, .85); WAR.hide('call'); } });
    /* 38선 앞에서, 덕수 가 앞을 가로질러 남쪽으로 이끈다 */
    while (me.pos[2] > LINE38 + 520 && P.t < 80) { const dt = yield; line_(w, dt); pace_(me, 81, dt, .5); if (!asked && P.t > 16) { asked = P.t; WAR.hide('call'); WAR.click(2); WAR.click(2, .85, .85); } if (asked && !back && P.t > asked + 1.1) { back = 1; D.rail = form(me, [-31, 4, -34], { g: 3.0, sway: 1.8 }); } }
    D.air = null; let u = 0; const r0 = WAR.axes(me)[1], f1 = horiz(me.f), out = norm(add(mul(f1, .25), mul(r0, 1))), home_ = norm([.18, 0, 1]); D.rail = head(() => u < 3.2 ? norm(add(add(f1, mul(r0, .55)), [0, .03, 0])) : u < 8 ? out : home_, () => u < 4 ? 96 : 82, { g: 3.4, p: 2.2 }); while (u < 26) { const dt = yield; u += dt; pace_(me, 80, dt, .5); if (u > 2.4) WAR.lead(w, u < 8.5 ? out : home_, u < 4 ? .12 : .30, dt); if (u > 12 && dot(horiz(me.f), home_) > .97) break; if (u > 9 && !w.f2) { w.f2 = 1; D.air = null; D.rail = form(me, [-31, 4, -34], { g: 3.4, sway: 1.8 }); } }
    u = 0; while (u < 4) { const dt = yield; u += dt; pace_(me, 80, dt, .5); WAR.lead(w, home_, .2, dt); } yield* fade(1, 1.6);
  }]
};
const M2B = {
  me: 'p51', foe: 'il10', types: ['yak9p'], realm: 'july50', order: ['fast', 'near', 'fast'], toll: .8,
  cast(w) { w.ds = WAR.join(w, 'p51', 0, { guard: 0, punch: .35 }); w.il = [w.foe, ...[0, 1].map(() => WAR.join(w, 'il10', 1, { surf_: 1 }))]; w.y = [0, 1].map(() => WAR.join(w, 'yak9p', 1)); }, dress(w) { for (const o of w.us) SCENE.blue(w, o); },
  parts: [function* (w, P, fresh) {
    const me = w.me, D = w.ds, f = dirOf(24), again_ = WAR.S.same; void fresh; put(me, [-1800, 1180, 4200], f, 138); put(D, from(me, [-30, 3, -37]), f, 138); D.rail = form(me, [-37, 3, -30]); P.mute = 1; WAR.caption('1950년 7월, 낙동강'); WAR.S.tags = [{ o: D, s: '덕수', a: .85 }]; let t = again_ ? 5 : 0; while (t < 8) { const dt = yield; t += dt; WAR.lead(w, f, .14, dt); pace_(me, 142, dt); }
    /* 강을 따라 내려오는 일류신 셋, 그 위에 야크 둘 */
    const C = from(me, [3300, 0, -500]); P.arena = [C[0], 900, C[2], 3500]; w.il.forEach((o, i) => { put(o, from(me, [3300 + 90 * i, -330 - 12 * i, -520 + 120 * i]), dirOf(196), 96, { soft: 1.5 }); }); { const A = [C[0], C[2]]; w.il.forEach((o, i) => { o.rail = route([0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = -.5 + k * PI / 4, q = [A[0] + 1500 * Math.sin(a) - 300 + 120 * i, 0, A[1] - 1500 * Math.cos(a)]; return [q[0], Math.max(groundAt(q[0], q[2]) + 380, 640) + 14 * i, q[2], 98]; }), { g: 3, loop: true }); }); } w.y.forEach((o, i) => { put(o, from(me, [3900 + 80 * i, 260, -700 + 260 * i]), dirOf(200), 142, { soft: 1.3, meek: 1 }); o.rail = head(() => norm(sub(from(me, [500, 160, -300 + 500 * i]), o.pos)), 146, { g: 3 }); }); setFoe(w, w.il[0], 3); P.mute = 0; P.goal = 5; SCORE.play('one');
    yield* till(() => Math.min(...live(w).map(o => far(o, me))) < 900, 24); free([D]); for (const o of w.y) { o.rail = null; o.air = null; } P.prowl = 0; let u = 0, k0 = 0; let kf = null; P.onDown = (o, mine) => { if (mine && !k0) { k0 = P.t; kf = o; } }; const care = dt => { if (kf && P.t > k0 + 1.5) { WAR.keepFilm(6.2, kf, 'ld73', w.t - (P.t - k0)); kf = null; } const d = Math.hypot(me.pos[0] - C[0], me.pos[2] - C[2]); stray_(w, C, 4000, 900, dt); P.count_ = 5 - live(w).length; };
    while (w.il.some(o => o.alive && !o.sunk) && u < 80) { const dt = yield; u += dt; care(dt); if (u > 45) for (const o of w.il) o.soft = 2.4; if (u > 55) D.punch = 1.4; for (const o of w.il) if (o.alive && o.rail && !o.scared && (far(o, me) < 800 || k0 && u > 12)) { o.scared = 1; o.air = null; o.rail = flee_(me, w.il.indexOf(o) - 1, 124, clamp(me.pos[1] - 20, 620, 1500)); } }
    /* 야크가 뒤에 붙는다. 덕수 가 사이로 들어오면, 야크가 앞으로 튀어나온다 */
    for (const o of w.y) if (!o.alive || o.sunk) put(o, from(me, [-1300, 260, 200]), horiz(me.f), 160, { soft: 1.2 }); const Y = w.y[0], Z = w.y[1]; Z.air = null; Z.rail = orbit_(me, 1300, 160, 142); setFoe(w, Y, 9); P.keep = 1; Y.meek = 0; Y.guard = 0; WAR.charge(w, Y, 'near'); P.h.next = 99; let v = 0; WAR.warn(w, 'near', 1.5, 20, .42); yield* till(() => !P.ring, 6); if (P.h) P.h.next = 1e9; { let q = 0; while (q < 1.2) { const dt = yield; q += dt; care(dt); } }
    /* 뒤를 돌아본 화면. 덕수 가 옆에서 사이로 미끄러져 들어온다 */
    const sg = rel(me, Y)[2] > 0 ? 1 : -1, y0 = clamp(me.pos[1], 700, 1500), fr = horiz(me.f), alt = () => clamp((y0 - me.pos[1]) / 240, -.14, .14); put(D, from(me, [-300, 58, 176 * sg]), horiz(sub(from(me, [-90, 4, 0]), from(me, [-300, 58, 176 * sg]))), me.V + 70, { guard: 0 }); D.rail = dance_(me, [[0, [-300, 58, 176 * sg]], [.95, [-176, 20, 62 * sg]], [1.75, [-98, 5, 6 * sg]], [2.8, [-62, 1, -15 * sg]], [4.4, [-8, 6, -40 * sg]], [6.4, [50, 12, -64 * sg]]], { g: 6.5 });
    const E = () => { const [ff, rr] = WAR.axes(me); return add(vis(me).pos || me.pos, add(mul(ff, 23), add(mul(rr, 6.4 * sg), [0, 3.3, 0]))); }; WAR.shot(() => ({ p: E(), at: add(vis(me).pos || me.pos, add(mul(horiz(me.f), -70), [0, 3, 0])), fov: wideFov(40) }), 9, { hold: false }); let s = 0, over = 0; Y.guard = 0;
    while (s < 5) { const dt = yield; s += dt; WAR.lead(w, norm(add(fr, [0, alt(), 0])), .5, dt, 1); pace_(me, 140, dt, .4); Y.trigger = s > .15 && s < 1.15; D.trigger = s > 1.5 && s < 2.1; if (!over && s > 1.35) { over = 1; P.h = null; P.mode = ''; me.chaser = null; P.ring = P.sting = null; Y.air = null; const q0 = rel(me, Y); Y.rail = dance_(me, [[0, q0], [.7, [q0[0] + 34, 12, q0[2] * .6 - 5 * sg]], [1.5, [-44, 25, -13 * sg]], [2.2, [34, 24, -12 * sg]], [3.2, [150, 15, -4 * sg]]], { g: 6.5 }); } if (over && rel(me, Y)[0] > -26) break; }
    WAR.S.shot = null; post.cut(); moveCamera(0, true); Y.trigger = D.trigger = false; SCENE.passBy(Y); view.shake = .85; { let q = 0; while (q < 1.5 && rel(me, Y)[0] < 130) { const dt = yield; q += dt; care(dt); } } Y.guard = 1; Y.soft = 1.5; Y.air = null; Y.rail = jink_(me, { gap: 190, V: 142, side: -sg, burst: .9, az: Math.hypot(me.pos[0] - C[0], me.pos[2] - C[2]) > 2200 ? sub(C, me.pos) : null }); setFoe(w, Y, 999); free([D]); D.punch = .2; u = 0;
    while (Y.alive && u < 60) { const dt = yield; u += dt; care(dt); if (u > 25) Y.soft = 3; } if (Y.alive) LEAVE(Y);
    if (!Z.alive || Z.sunk) put(Z, from(me, [1500, 140, -600]), dirOf(200), 142, { soft: 1.2 }); Z.meek = 0; Z.guard = 1; Z.rail = null; Z.air = null; setFoe(w, Z, 4); P.keep = 0; P.prowl = 1; P.lull = 1; u = 0; while (Z.alive && !Z.sunk && u < 60) { const dt = yield; u += dt; care(dt); if (u > 20) D.punch = 1.6; } if (Z.alive) LEAVE(Z);
    SCORE.play('out'); P.goal = 0; P.prowl = 0; WAR.drop(w, 99); D.air = null; D.rail = form(me, [-37, 3, -30], { sway: 1.4 }); P.mute = 1; u = 0; while (u < 8) { const dt = yield; u += dt; WAR.lead(w, dirOf(120), .14, dt); pace_(me, 138, dt); } yield* fade(1, 1.6);
  }]
};

/* ---------- 승호리 の鉄橋 ---------- */
const BR = { p: [-880, 2140], az: 54, run: 144 };      // 橋の真ん中と向き、川に沿って攻める向き
/* 尾根を越えて消える道。C 越える尾根の点、X その向こうの低い所。自機はまっすぐ飛び続けるとして、消える時に自機から見えない所を選ぶ。side +1 右 */
/* E から Q への視線と、地面との間のいちばん狭い所。負なら隠れている */
const sees_ = (E, Q, n = 26) => { let m = 1e9; for (let i = 1; i < n; i++) { const k = i / n, x = lerp(E[0], Q[0], k), z = lerp(E[2], Q[2], k); m = Math.min(m, lerp(E[1], Q[1], k) - groundAt(x, z)); } return m; };
function behind(o, me, side, V = 150) {
  const f = horiz(me.f); let best = null;
  for (let a = .26; a <= 1.2; a += .055) { const h = spin(f, UP, -a * side), G = []; for (let d = 800; d < 4000; d += 70) G.push(groundAt(o.pos[0] + h[0] * d, o.pos[2] + h[2] * d));
    for (let i = 3; i < G.length - 9; i++) { if (G[i] < G[i - 1] || G[i] < G[i + 1] || G[i] + 34 > o.pos[1] - 40) continue; const drop_ = G[i] - Math.min(G[i + 4], G[i + 5], G[i + 6]); if (drop_ < 60) continue; const d = 800 + i * 70, T = d / V, C = [o.pos[0] + h[0] * d, G[i], o.pos[2] + h[2] * d], j = [4, 5, 6].reduce((p, q) => G[i + q] < G[i + p] ? q : p, 4), d2 = d + j * 70, X = [o.pos[0] + h[0] * d2, G[i + j] + 24, o.pos[2] + h[2] * d2], E = add(me.pos, mul(f, 137 * (T + 1))), r = len(sub(C, E)); if (sees_(E, add(C, [0, 40, 0])) < 6 || sees_(E, X) > -8 || sees_(add(E, mul(f, 560)), X) > -4) continue; const c = Math.abs(r - 1700) / 900 + Math.abs(d - 2300) / 900 + Math.abs(a - .62) * 1.2 + Math.max(0, o.pos[1] - G[i] - 330) / 260 - Math.min(drop_, 220) / 260; if (!best || c < best.c) best = { c, C, X, d, a }; } }
  if (best) return best; const h = spin(f, UP, -.6 * side), C = add(o.pos, mul(h, 3600)); C[1] = groundAt(C[0], C[2]); return { C, X: add(C, add(mul(h, 420), [0, 24, 0])), d: 3600, a: .6, none: 1 };
}
/* 橋へ向けて降り、爆弾を落として離れる。lat 橋の長さの方のずれ、miss 手前(-)か向こう(+)へ外れる m。0 なら当たる */
function strike_(o, { lat = 0, miss = 0, far_ = 0, V = 172, done } = {}) { const F = dirOf(BR.run), R_ = cross(F, UP), B = [BR.p[0], BRIDGE.S.y, BR.p[1]], X = add(B, mul(F, -2100)); let st = far_ ? 0 : 1, n = 0; o.air = null; o.rail = head(q => { const b = sub(add(B, add(mul(R_, lat), [0, 40, 0])), q.pos), h = Math.hypot(b[0], b[2]); if (st === 0) { const d = sub([X[0], far_, X[2]], q.pos); if (Math.hypot(d[0], d[2]) < 420) st = 1; return d; } if (st === 1 && (n++ % 5) === 0 && h < 1300) { const a = BRIDGE.near(BRIDGE.aim(q).p); if (a.v > miss - 3) { st = 2; BRIDGE.drop(q, 2); done?.(); } else if (h < 90) st = 2; } return st === 1 ? norm(b) : norm(add(F, add(mul(R_, .25 * (lat < 0 ? -1 : 1)), [0, q.pos[1] < 1500 ? .42 : .02, 0]))); }, () => st === 1 ? V : 150, { g: 4.8, p: 2.2, up: 14 }); }
/* 爆弾の狙い。落とせばどこへ落ちるかを、橋の上の点と細い線で見せる。合えば金色 */
function bombSight(w, S_) { const P = w.play, me = w.me; P.draw = () => { if (!S_.on) return; const q = S_.aim, p = spot(q.p), b = BRIDGE.near(q.p), ok = S_.ok = b.on && Math.abs(b.v) < 46; if (!p.on) return; const n = spot(mad(vis(me).pos, vis(me).n, 260)), c = ok ? '#ffc61a' : 'rgba(255,248,232,.92)'; g.lineCap = 'round'; for (const [wd, col] of [[4, 'rgba(4,14,32,.35)'], [1.5, c]]) { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(n.x, n.y); g.lineTo(p.x, p.y - 9); g.stroke(); g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.stroke(); } g.fillStyle = c; g.beginPath(); g.arc(p.x, p.y, 2, 0, 7); g.fill(); }; }

/* ---------- 4번。1952년 1월 12일 ---------- */
/* 해 뜨기 전, 집 앞바다. 창에 불이 켜져 있다 */
const M4A = {
  me: 'p51', foe: 'mig15', types: [], realm: 'dark12',
  cast(w) { w.ds = WAR.join(w, 'p51', 0, { guard: 0 }); w.a = WAR.join(w, 'p51', 0, { guard: 0 }); w.b = WAR.join(w, 'p51', 0, { guard: 0 }); }, dress(w) { for (const o of w.us) SCENE.blue(w, o); },
  parts: [function* (w, P) {
    const me = w.me, A = [9300, 640, 7900], f = norm(sub([5200, 0, 4300], [A[0], 0, A[2]])); put(me, A, f, 126); [[w.ds, [-37, 3, -30]], [w.a, [84, 13, -96]], [w.b, [112, 19, -138]]].forEach(([o, q]) => { put(o, from(me, [-q[2], q[1], q[0]]), f, 126); o.rail = form(me, q); }); P.mute = 1; WAR.caption('1952년 1월 12일, 양양'); const H = [HOME[0], groundAt(HOME[0], HOME[2]) + 3, HOME[2]], line_ = path_([[7000, 560, 5700], [4300, 640, 3700]], .16);
    WAR.S.tags = [{ at: add(H, [0, 11, 0]), s: '집', a: () => { const d = Math.hypot(me.pos[0] - H[0], me.pos[2] - H[2]); return .95 * smooth((3300 - d) / 500) * smooth((d - 200) / 200); } }]; P.paint = () => { const d = len(sub(H, view.pos)), r = Math.max(2.6, d * .0021); for (const [q, k] of [[H, 1], [add(H, [-420, 0, 260]), .35], [add(H, [-610, 0, -190]), .22]]) { fx.puff(q, r * (k > .9 ? 1 : .7), 0, 0, [1, .62, .26], .95 * k, 1, 1); fx.puff(q, r * 5.5, 0, 0, [1, .5, .18], .17 * k, 1, 1); } }; WAR.S.black = 1; yield* fade(0, 1.6);
    while (P.t < 27) { const dt = yield; line_(w, dt); pace_(me, 128, dt, .5); if (Math.hypot(me.pos[0] - H[0], me.pos[2] - H[2]) < 420 || me.pos[0] < H[0] - 300) break; } yield* fade(1, 1.5);
  }]
};
const M4B = {
  me: 'p51', foe: 'yak9p', types: ['mig15'], realm: 'dawn52', order: ['fast', 'near', 'far'], toll: 1,
  cast(w) { w.ds = WAR.join(w, 'p51', 0, { guard: 0, punch: .5 }); w.a = WAR.join(w, 'p51', 0, { guard: .1, punch: .4 }); w.b = WAR.join(w, 'p51', 0, { guard: .1, punch: .4 }); w.c = [0, 1, 2, 3].map(() => WAR.join(w, 'p51', 0, { guard: 0, punch: 0, mercy: 1 })); w.y = [w.foe, ...[0, 1, 2].map(() => WAR.join(w, 'yak9p', 1))]; w.g = [0, 1].map(() => WAR.join(w, 'mig15', 1)); w.red = WAR.join(w, 'mig15', 1, { guard: 0 }); },
  dress(w) { for (const o of [w.me, w.ds, w.a, w.b]) SCENE.blue(w, o); SCENE.nose(w, w.red); BRIDGE.on(BR.p, BR.az); },
  parts: [
    /* 다리 위. 넷이 폭격하는 동안 야크를 막는다 */
    function* (w, P) {
      const me = w.me, f = dirOf(126), A = [-6100, 1700, -1500]; put(me, A, f, 140); [[w.ds, [-37, 3, -30]], [w.a, [84, 13, -96]], [w.b, [112, 19, -138]]].forEach(([o, q]) => { put(o, from(me, [-q[2], q[1], q[0]]), f, 140); o.rail = form(me, q); }); w.c.forEach((o, i) => { put(o, from(me, [620 - 90 * i, -190 - 6 * i, 150 + 70 * i]), f, 136); o.rail = form(() => ({ pos: from(me, [620 - 90 * i, -190 - 6 * i, 150 + 70 * i]), f: me.f, V: me.V, u: me.u, thr: .8 }), [0, 0, 0]); }); WAR.caption('07:40, 승호리'); WAR.S.tags = [{ o: w.ds, s: '덕수', a: .8 }]; P.mute = 1; P.paint = null; const B = [BR.p[0], 0, BR.p[1]]; P.arena = [B[0], 1300, B[2], 3600]; let fl = 0; const flak_ = dt => { fl -= dt; if (fl < 0) { fl = rand(.16, .6); const o = [w.me, ...w.c][Math.random() * 5 | 0]; if (o.alive && !o.sunk && Math.hypot(o.pos[0] - B[0], o.pos[2] - B[2]) < 3000) BRIDGE.flak(add(add(o.pos, mul(o.f, o.V * rand(-.4, 1.4))), mul(anyDir(), rand(60, 190)))); } }; P.paint = (w_, dt) => flak_(dt);
      let t = 0; while (t < 7) { const dt = yield; t += dt; WAR.lead(w, dirOf(126, 0), .14, dt); pace_(me, 142, dt); } w.y.forEach((o, i) => { put(o, from(me, [4200 + 60 * i, 330 + 20 * i, -900 + 190 * i]), dirOf(290), 146, { soft: 1.25 }); o.rail = head(() => norm(sub(from(w.c[i], [0, 60, 0]), o.pos)), 150, { g: 3 }); }); setFoe(w, w.y[0], 3); P.mute = 0; P.goal = 4; SCORE.play('one');
      const go_ = (o, i) => strike_(o, { lat: [22, -30, 6][i], miss: [30, -34, 38][i], far_: 1250 }); w.c.forEach((o, i) => { o.wait_ = i < 3 ? 4 + i * 9 : 0; });
      yield* till(() => { P.arena && 0; return Math.min(...live(w).map(o => far(o, me))) < 1400; }, 16); free([...w.y, w.ds, w.a, w.b]); P.prowl = 1; P.lull = 6; P.rest = 6; let u = 0;
      while ((live(w).length || u < 42) && u < 150) { const dt = yield; u += dt; P.count_ = 4 - live(w).length; for (const [i, o] of w.c.entries()) if (o.wait_ && u > o.wait_) { o.wait_ = 0; go_(o, i); } if (u > 80) for (const o of [w.ds, w.a, w.b]) o.punch = 1.4; const d = Math.hypot(me.pos[0] - B[0], me.pos[2] - B[2]); stray_(w, B, 4200, 1300, dt); }
      P.goal = 0; P.prowl = 0; WAR.drop(w, 99); for (const o of live(w)) LEAVE(o); yield* wait(.8);
      /* 마지막 한 대의 폭탄도 빗나간다. 다리는 그대로 서 있다 */
      { const o = w.c[3], F = dirOf(BR.run), R_ = cross(F, UP); for (const q of [...w.c.slice(0, 3), w.ds, w.a, w.b]) if (Math.hypot(q.pos[0] - B[0], q.pos[2] - B[2]) < 5200) q.unseen = 1; put(o, add(B, add(mul(F, -1060), add(mul(R_, 10), [0, BRIDGE.S.y + 340, 0]))), norm(add(F, [0, -.27, 0])), 172, { guard: 0 }); strike_(o, { lat: 12, miss: -27 }); const C = BRIDGE.at(-58, 1.5, -128); C[1] = Math.max(C[1], groundAt(C[0], C[2]) + 6); WAR.shot(() => ({ p: C, at: BRIDGE.at(16, 4, 0), fov: wideFov(40) }), 8.2, { hold: true }); WAR.S.calm = 1; yield* wait(8.3); WAR.S.calm = 0; WAR.park(o); for (const q of w.us) q.unseen = 0; }
      /* 미그 둘이 먼저 훑고 지나간다 */
      for (const [i, m] of [[0, 'fast'], [1, 'fast']]) { const o = w.g[i]; put(o, from(me, [-1200, 300, 0]), horiz(me.f), 230, { soft: .8 }); setFoe(w, o, 3); WAR.charge(w, o, m); yield* till(() => !P.h, 20); if (o.alive) { const s = i ? 1 : -1; o.rail = head(() => norm(add(horiz(o.f), [0, .5, 0])), 260, { g: 5 }); void s; } yield* wait(.8); }
    },
    /* 코가 빨간 미그. 뒤에서 떨어지지 않는다. 요기를 부른다 */
    function* (w, P, fresh) {
      const me = w.me, R = w.red, D = w.ds, B = [BR.p[0], 0, BR.p[1]]; if (fresh) { const g = dirOf(20); put(me, [B[0] - 700, 1150, B[2] - 600], g, 140); put(D, from(me, [-500, 60, -420]), g, 140); } for (const o of live(w)) if (o !== R) WAR.park(o); for (const o of w.c) if (!o.sunk) WAR.park(o); for (const o of [w.a, w.b]) if (!WAR.VIEW.sees(o)) WAR.park(o); else { o.air = null; o.rail = head(() => norm(add(horiz(o.f), [0, .12, 0])), 170); } D.air = null; D.rail = head(() => norm(sub(from(me, [-560, 60, -330]), D.pos)), () => me.V + clamp(far(D, me) * .02 - 8, -10, 26), { g: 5 }); P.paint = null; P.arena = null; WAR.S.tags = [{ o: D, s: '덕수', a: .85 }]; P.keep = 1; SCORE.play('gorge');
      const alt = () => clamp((820 - me.pos[1]) / 900, -.22, .22), hold_ = (dt, k = .16) => { const d = sub(B, me.pos), h = Math.hypot(d[0], d[2]); WAR.lead(w, norm(add(h > 3000 ? horiz(d) : horiz(me.f), [0, alt(), 0])), k, dt); };
      put(R, from(me, [-620, 130, 90]), horiz(me.f), me.V + 90, { guard: 0 }); setFoe(w, R, 999); P.h = { o: R, mode: 'near', t: 0, shots: 0, next: 99, grip: 9, side: 1 }; P.mode = 'near'; let gap = 170; R.rail = { k: 'stick', fly(o, w_, dt) { const G = P.ring?.st && P.ring.ghost, a = WAR.aimPoint(w, o), aim = norm(add(a, mul(cross(a, UP), Math.sin(w_.t * 2.3) * .003))), x = rel(me, o)[0]; void G; WAR.steer(o, aim, 2.3, me.V + clamp((-x - gap) * .6, -55, 115), dt); if (far(o, me) < 900) o.nose = aim; me.chaser = o; } };
      let called = 0, t = 0, nx = 1.5, n = 0; const call_ = () => { if (called) return; called = P.t; WAR.click(2); WAR.click(2, .75, .85); WAR.hide('call'); };
      while (!called) { const dt = yield; t += dt; hold_(dt); const back = rel(me, R)[0] < -60 && far(R, me) < 360; nx -= back ? dt : 0; if (!P.ring && nx <= 0) { WAR.warn(w, 'near', n ? 1.25 : 1.5, 24, .42); n++; nx = 1.5; } if (t > 2.8 && !w.b_) { w.b_ = 1; WAR.btn('call', '요기 부르기', { hot: true, key: 'KeyT', go: call_ }); } if (t > (n > 2 ? 15 : 17)) { call_(); called = P.t; } if (me.hp < 26) me.hp = 26; }
      /* 덕수가 사이로 들어온다. 속도를 줄이지 않는다 */
      WAR.S.calm = 1; P.ring = P.sting = null; let u = 0; while (u < 1.7) { const dt = yield; u += dt; hold_(dt); } P.hold = { thr: .9 }; put(D, from(me, [-300, 26, -96]), horiz(me.f), me.V + 60, { guard: 0 }); gap = 205; let s_ = 0; D.rail = { k: 'cut', fly(o, w_, dt) { s_ += dt; const K = [[0, [-300, 26, -96]], [1.5, [-150, 6, -26]], [2.7, [-86, 1, 1]], [3.9, [-20, 7, 24]], [5.2, [96, 12, 46]]], q = curve_(K, Math.min(5.2, s_)), T = from(me, q), v = norm(sub(add(T, mul(horiz(me.f), 160)), o.pos)); if (!o.air) FLYER.take(o); FLYER.pilot(o, v, me.V + clamp((q[0] - rel(me, o)[0]) * 1.4 + 46, -10, 120), dt, { g: 6, p: 2.6, k: 2.4, up: 24, down: -22 }); const e = sub(T, o.pos); o.pos = add(o.pos, mul(e, 1 - Math.exp(-dt * 2.2))); } };
      const E = () => { const [ff, rr] = WAR.axes(me); return add(vis(me).pos || me.pos, add(mul(ff, 23), add(mul(rr, -6.2), [0, 3.1, 0]))); }; WAR.shot(tt => ({ p: E(), at: add(vis(me).pos || me.pos, add(mul(horiz(me.f), -60), [0, 1.5, 0])), fov: wideFov(38) }), 5.0, { hold: false }); u = 0; let hit = 0; while (u < 5.0) { const dt = yield; u += dt; WAR.lead(w, norm(add(horiz(me.f), [0, alt() * .4, 0])), .5, dt, 1); if (u > .7 && u < 1.5 || u > 2.0 && u < 3.5) { R.trigger = true; } else R.trigger = false; if (u > 2.25 && u < 3.6 && (hit -= dt) < 0) { hit = .075; const h = D.p.hull.body, at = [lerp(h[0], h[1], rand(.3, .8)), rand(-.2, .5), rand(-1.6, 1.6)], rr = cross(D.nose, D.u); w.fx.push({ k: 'hit', pos: add(D.pos, add(mul(D.nose, at[0]), add(mul(D.u, at[1]), mul(rr, at[2])))), on: D, by: R, he: .8, zone: 'engine', at }); D.smoke_ = Math.min(.75, (D.smoke_ || 0) + .08); if (!w.pl) w.pl = WAR.plume(D, { r: 1.05 }); } if (u > 3.3 && !w.over_) { w.over_ = 1; SCORE.cut(); } if (u > 3.6 && R.rail.k === 'stick') { P.h = null; P.mode = ''; me.chaser = null; R.air = null; const up = norm(add(add(horiz(me.f), mul(WAR.axes(me)[1], -.7)), [0, .9, 0])); R.rail = head(() => up, 262, { g: 7.5, up: 16 }); } }
      /* 연기를 끌고, 능선 너머로 */
      P.hold = { thr: .72 }; P.mute = 1; WAR.park(R); for (const o of [w.a, w.b]) WAR.park(o); D.smoke_ = .7; if (!w.pl) w.pl = WAR.plume(D, { r: 1.05 }); setFoe(w, w.g[0]); const f1 = horiz(me.f), z0 = rel(me, D)[2], sd_ = [1, -1].map(q => ({ q, ...behind(D, me, q) })).sort((a_, b_) => (a_.none ? 9 : a_.c - (a_.q * z0 > 0 ? .4 : 0)) - (b_.none ? 9 : b_.c - (b_.q * z0 > 0 ? .4 : 0)))[0], { C, X, q: side } = sd_; let leg = 0, lt = 0, h0 = 1e9; WAR.S.dbg = { sd_, h: 0 };
      D.air = null; D.rail = { k: 'sink', fly(o, w_, dt) { const over = add(C, [0, 32, 0]), d = sub(leg ? X : over, o.pos), h = Math.hypot(d[0], d[2]); WAR.S.dbg.h = h; WAR.S.dbg.leg = leg; if (!leg && (h < 150 || h > h0 + 12)) leg = 1; h0 = Math.min(h0, h); if (leg) lt += dt; if (!o.air) FLYER.take(o); const y = leg ? clamp(d[1] / Math.max(h, 1) * 1.3, -.62, -.1) : clamp(d[1] / Math.max(h, 1) * 1.35, -.27, .05); FLYER.pilot(o, norm([d[0] / h, y, d[2] / h]), 148, dt, { g: leg ? 3 : 2.1, p: .8, k: .75, up: 5, down: leg ? -34 : -14, floor: 14 }); if (leg && (sees_(view.pos, add(o.pos, [0, 3, 0]), 60) < -1 && (o.hid = (o.hid || 0) + dt) > .12 || lt > 6)) WAR.park(o); } };
      /* 어깨 너머로 본다. 부를 수는 있다 */
      let B_ = norm(horiz(sub(D.pos, me.pos))); WAR.shot((t_, dt) => { const m = vis(me).pos || me.pos, T_ = D.alive && !D.sunk ? vis(D).pos || D.pos : add(C, [0, 26, 0]), g_ = horiz(sub(T_, m)); B_ = norm(add(mul(B_, 1), mul(g_, 1 - Math.exp(-dt * 3.2)))); B_ = horiz(B_); const rr = cross(B_, UP), p = add(add(m, mul(B_, -23)), add(mul(rr, 7.5 * side), [0, 4.4, 0])), el = clamp((T_[1] - p[1]) / Math.max(200, Math.hypot(T_[0] - p[0], T_[2] - p[2])), -.30, .12); return { p, f: norm([B_[0], el - .045, B_[2]]), fov: wideFov(36) }; }, 90, { hold: false }); WAR.S.shot.hud = 1;
      u = 0; let gone_ = 0; WAR.btn('call', '요기 부르기', { key: 'KeyT', go() { WAR.click(2); setTimeout(() => WAR.hiss(1.0), 520); } });
      while (u < 46) { const dt = yield; u += dt; WAR.lead(w, norm(add(f1, [0, clamp((Math.max(C[1] + 240, 640) - me.pos[1]) / 1400, -.05, .08), 0])), .3, dt, 1); pace_(me, 137, dt, .4); if (!D.alive || D.sunk) gone_ += dt; if (gone_ > 10) { WAR.hide('call'); break; } } WAR.S.calm = 0; yield* wait(1.4); yield* fade(1, 1.6);
    }
  ]
};
/* [時刻, 点] の並びをなめらかに */
function curve_(K, t) { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1], h = b - a, x = clamp((t - a) / h, 0, 1), y = x * x, z = y * x, m = j => { const A = K[Math.max(0, j - 1)], B = K[Math.min(K.length - 1, j + 1)]; return mul(sub(B[1], A[1]), h / (B[0] - A[0])); }; return add(add(mul(p, 2 * z - 3 * y + 1), mul(m(i), z - 2 * y + x)), add(mul(q, 3 * y - 2 * z), mul(m(i + 1), z - y))); }

/* ---------- 5번。1952년 1월 15일 の橋。왼쪽 자리는 비어 있다 ---------- */
const M5A = {
  me: 'p51', foe: 'mig15', types: [], realm: 'morn52',
  cast(w) { w.a = WAR.join(w, 'p51', 0, { guard: 0 }); w.b = WAR.join(w, 'p51', 0, { guard: 0 }); }, dress(w) { for (const o of w.us) SCENE.blue(w, o); BRIDGE.on(BR.p, BR.az); },
  parts: [function* (w, P) {
    const me = w.me, B = [BR.p[0], BRIDGE.S.y, BR.p[1]], F = dirOf(BR.run), R_ = cross(F, UP), pr = () => dot(sub(me.pos, B), F), A = add(B, mul(F, WAR.S.same ? -4300 : -5700)); A[1] = B[1] + 1120; put(me, A, F, 142); [[w.a, [66, 9, -88]], [w.b, [98, 16, -140]]].forEach(([o, q]) => { put(o, from(me, [-q[2], q[1], q[0]]), F, 142); o.rail = form(me, q); }); P.mute = 1; WAR.caption('1952년 1월 15일, 승호리'); WAR.S.tags = [{ at: BRIDGE.at(0, 4, 0), s: '다리', a: () => .95 * smooth((pr() + 5200) / 600) * smooth((-pr() - 380) / 200) }];  const S_ = { on: 0, ok: 0, aim: { p: B, t: 1 } }; bombSight(w, S_); let fl = 1, bombs = 2; 
    let hitN = 0, done = 0; P.onBomb = q => { if (q.by === me && (q.deck || Math.abs(q.v) < 14 && Math.abs(BRIDGE.near(q.p).u) < BRIDGE.HALF)) { hitN++; BRIDGE.cut(q.i); if (hitN > 1) BRIDGE.cut(q.i + 1); done = done || P.t; } }; P.paint = (w_, dt) => { if (pr() > -3600 && pr() < 900 && (fl -= dt) < 0) { fl = rand(.10, .34); BRIDGE.flak(add(add(me.pos, mul(me.f, me.V * rand(.2, 2.2))), mul(anyDir(), rand(45, 170)))); } };
    while (pr() < -4300) { const dt = yield; WAR.lead(w, F, .2, dt); pace_(me, 144, dt); } P.mute = 0; P.photo = 1; P.mute = 1; SCORE.play('rise'); strike_(w.a, { lat: 40, miss: 34 }); let sent = 0;
    /* 강을 따라 내려간다. 조준은 기체가 잡아 주고, 누르는 때만 고른다 */
    const drop_ = () => { if (!S_.on || bombs < 1) return; bombs--; const a = BRIDGE.aim(me), b = BRIDGE.near(a.p), fix = b.on && Math.abs(b.v) < 50 ? mul(F, -b.v / Math.max(a.t, .5)) : null; BRIDGE.drop(me, 2, fix && { fix }); S_.on = 0; WAR.hide('drop'); snd('tink2', { v: .8, rate: .6 }); };
    while (!done && P.t < 90) { const dt = yield, p = pr(), off_ = dot(sub(me.pos, B), R_); if (!sent && p > -3000) { sent = 1; strike_(w.b, { lat: -44, miss: -30 }); } if (p < 60) { const h = me.pos[1] - B[1], want = Math.min(1120, 90 + .215 * Math.max(0, -p)); WAR.lead(w, norm(add(F, add(mul(R_, clamp(-off_ / 620, -.35, .35)), [0, p > -430 ? .30 : clamp((p > -4750 ? -.205 : 0) + (want - h) / 380, -.32, .2), 0]))), .55, dt, Math.abs(me.sx) + Math.abs(me.sy) < .2 ? 1 : 0); pace_(me, 158, dt, .5); if (p > -1650 && bombs && !S_.shown) { S_.shown = 1; S_.on = 1; WAR.btn('drop', '투하', { icon: 'bomb', at: 'mid', hot: false, key: 'Space', go: drop_ }); } if (S_.on) { S_.aim = BRIDGE.aim(me); const b = WAR.S.btn.drop; if (b) b.classList.toggle('hot', S_.ok); } } else { if (S_.on) { S_.on = 0; WAR.hide('drop'); } WAR.lead(w, norm(add(F, [0, .30, 0])), .7, dt, 1); if (p > 900 && !BRIDGE.S.bombs.length) break; } }
    /* 놓쳤으면, 뒤따라온 오기택이 끊는다 */
    if (!done) { const o = w.a; put(o, add(add(B, mul(F, -1060)), [0, 340, 0]), norm(add(F, [0, -.27, 0])), 172); strike_(o, { lat: 0, miss: 0 }); P.onBomb = q => { BRIDGE.cut(clamp(q.i, 2, 5)); done = done || P.t; }; }
    const C = BRIDGE.at(46, 26, -148); WAR.shot(() => ({ p: C, at: BRIDGE.at(0, -6, 0), fov: wideFov(46) }), 30, { hold: true }); let u = 0, d1 = done ? 0 : -1; while (d1 < 5.2 && u < 16) { const dt = yield; u += dt; if (done) d1 = Math.max(0, d1) + dt; WAR.lead(w, norm(add(F, [0, .30, 0])), .7, dt, 1); pace_(me, 150, dt); } if (!BRIDGE.S.cut) BRIDGE.cut(3); P.photo = 0;
    /* 구름 속으로. 셋이 흩어진다 */
    WAR.S.shot = null; P.hold = { thr: 1 }; post.cut(); u = 0; while (u < 5) { const dt = yield; u += dt; WAR.lead(w, norm(add(F, [0, .34, 0])), .5, dt, 1); pace_(me, 140, dt); WAR.S.white = Math.max(WAR.S.white, smooth((u - 2.4) / 2)); }
  }]
};

/* ---------- 7번。1953년 7월 27일, 강릉 ---------- */
const M7 = {
  me: 'p51', foe: 'yak9p', types: ['mig15'], realm: 'july53', reel: ['ld727'], order: ['fast', 'near', 'far'],
  cast(w) { w.r = [0, 1, 2].map(() => WAR.join(w, 'p51', 0, { guard: 0, punch: .45 })); w.y = [w.foe, ...[0, 1, 2].map(() => WAR.join(w, 'yak9p', 1))]; w.m = [0, 1, 2, 3].map(() => WAR.join(w, 'mig15', 1)); },
  dress(w) { for (const o of w.us) SCENE.blue(w, o); },
  parts: [
    /* 해 지기 전, 집 위. 앞에서 흔들면 셋이 차례로 따라 한다 */
    function* (w, P) {
      const me = w.me, A = [8600, 640, 8700], f = dirOf(321); put(me, A, f, 128); const Q = [[-37, 3, -30], [58, 8, -62], [96, 15, -118]]; w.r.forEach((o, i) => { const q = Q[i]; put(o, from(me, [-q[2], q[1], q[0]]), f, 128); o.rail = form(me, q, { sway: 1.6 }); }); P.mute = 1; WAR.caption('1953년 7월 27일, 양양'); const line_ = path_([[7150, 580, 6950], [6330, 430, 6030], [5000, 700, 4000], [2600, 1000, 700]]); let rk = 0, told = 0; const go = () => { if (!rk) { rk = P.t; WAR.hide('rock'); } };
      WAR.S.tags = [{ at: [HOME[0], groundAt(HOME[0], HOME[2]) + 14, HOME[2]], s: '집', a: () => { const d = Math.hypot(me.pos[0] - HOME[0], me.pos[2] - HOME[2]); return .95 * smooth((3400 - d) / 700) * smooth((d - 260) / 200); } }];
      while (P.t < 62) { const dt = yield; line_(w, dt); pace_(me, 131, dt, .5); const d = Math.hypot(me.pos[0] - HOME[0], me.pos[2] - HOME[2]); if (!told && d < 1900) { told = 1; WAR.btn('rock', '날개 흔들기', { icon: 'rock', at: 'mid', key: 'KeyR', go }); } if (rk) { const t = P.t - rk; if (t < 2.9) me.u = me.cu = flat(spin(flat(UP, me.f), me.f, WAR.rockOf(t)), me.f); w.r.forEach((o, i) => { const t0 = 1.5 + i * .8, q = Q[i]; if (t > t0 && !o.rk) { o.rk = 1; const s0 = P.t; o.rail = head(() => norm(sub(add(from(me, [-q[2], q[1], q[0]]), mul(me.f, 300)), o.pos)), () => me.V + clamp((-q[2] - rel(me, o)[0]) * .4, -8, 8), { roll: () => WAR.rockOf(P.t - s0) || null }); } if (t > t0 + 3.2 && o.rk === 1) { o.rk = 2; o.rail = form(me, q, { sway: 1.6 }); } }); } if (d > 2100 && told && me.pos[2] < HOME[2]) { WAR.hide('rock'); break; } }
    },
    /* 바다 쪽에서 야크 넷, 그 위로 미그 넷 */
    function* (w, P, fresh) {
      const me = w.me, f = dirOf(330); if (fresh) { put(me, [3400, 1000, 1900], f, 138); w.r.forEach((o, i) => put(o, from(me, [40 * i - 40, 8, 60 * i - 50]), f, 138)); } w.r.forEach((o, i) => { o.rail = form(me, [[-37, 3, -30], [58, 8, -62], [96, 15, -118]][i]); }); WAR.S.tags = []; const C = [me.pos[0] - 1300, 1050, me.pos[2] - 3600]; P.arena = [C[0], 1100, C[2], 3900]; w.y.forEach((o, i) => { put(o, [C[0] - 200 + 170 * i, 1120 + 24 * i, C[2] - 900 - 70 * i], dirOf(150), 140, { soft: 1.35 }); o.rail = head(() => norm(sub(from(me, [0, 40, -100 + 70 * i]), o.pos)), 146, { g: 3 }); }); setFoe(w, w.y[0], 3); P.mute = 0; P.goal = 8; P.count_ = 0; SCORE.play('in');
      yield* till(() => Math.min(...live(w).map(o => far(o, me))) < 1300, 20); free([...w.y, ...w.r]); P.prowl = 1; P.lull = 6; P.rest = 5; const care = dt => { const d = Math.hypot(me.pos[0] - C[0], me.pos[2] - C[2]); stray_(w, C, 4500, 1100, dt); }; let u = 0; while (live(w).length > 1 && u < 95) { const dt = yield; u += dt; care(dt); P.count_ = 4 - live(w).length; if (u > 60) for (const o of w.r) o.punch = 1.5; }
      /* 신참들이 부른다. 한 대씩 끼어들어 떼어 낸다 */
      SCORE.play('gorge'); P.keep = 1; P.prowl = 0; WAR.drop(w, 99); w.m.forEach((o, i) => put(o, add(C, [i * 140 - 200, 1500, -2400 - 80 * i]), dirOf(160), 235, { soft: .8, meek: 1, rail: head(dirOf(160, -4), 240) }));
      for (let i = 0; i < 3; i++) {
        const r = w.r[i], q = w.m[i], sg = i % 2 ? 1 : -1; duo_(w, r, q, sg, 146, 260); q.guard = () => 1; r.rail = flee_(me, sg, 152, 1050); q.rail = six_(r, 230);
        let said = 0, call = 2; WAR.click(1, 0, 1.1); WAR.btn('ans', '답하기', { hot: true, key: 'KeyT', go() { if (said) return; said = 1; WAR.click(2); WAR.hide('ans'); } }); setFoe(w, q, 999); let v = 0; while (q.alive && v < 110) { const dt = yield; v += dt; care(dt); r.smoke_ = clamp(v / 110, 0, .8) * .6; P.count_ = 4 + i; if (!said && (call -= dt) < 0) { WAR.click(1, 0, .9); call = 2.4; if (v > 8) { said = 1; WAR.hide('ans'); } } if (v > 32) q.soft = 2.2; } WAR.hide('ans'); if (q.alive) { r.rail = null; r.guard = 1; r.hp = 0; r.why = 'fire'; yield* wait(1.6); WAR.again(); return; }
        q.trigger = false; r.smoke_ = r.smoke_ > .25 ? .2 : 0; WAR.click(2, .5, .8); r.rail = head(() => norm(sub(add(from(me, [-300, 50, i * 80 - 80]), mul(me.f, 200)), r.pos)), () => clamp(far(r, me) * .02 + 138, 140, 180), { g: 4.2 }); yield* wait(1.4);
      }
      P.count_ = 7; for (const o of w.y) if (o.alive && !o.sunk) LEAVE(o);
    },
    /* 마지막 한 대. 떨어지지 않는다. 속도를 버리면 셋이 쏜다 */
    function* (w, P, fresh) {
      const me = w.me, q = w.m[3], f = horiz(me.f); if (fresh) { put(me, [1600, 1050, -1600], dirOf(150), 142); w.r.forEach((o, i) => put(o, from(me, [-240 - 60 * i, 40, 160 * (i - 1)]), dirOf(150), 142)); } P.arena = null; for (const o of live(w)) if (o !== q) WAR.park(o); put(q, from(me, [-600, 120, 70]), horiz(me.f), me.V + 90, { guard: 0, meek: 0 }); setFoe(w, q, 999); P.goal = 8; P.count_ = 7; P.keep = 1; SCORE.play('joust'); P.h = { o: q, mode: 'near', t: 0, shots: 0, next: 99, grip: 9, side: 1 }; P.mode = 'near'; void f;
      w.r.forEach((o, i) => { o.air = null; o.rail = head(() => norm(sub(from(me, [-430 - 40 * i, 90 + 20 * i, [-210, 60, 250][i]]), o.pos)), () => clamp(me.V + (far(o, me) - 470) * .1, 110, 185), { g: 5 }); }); q.rail = { k: 'stick', fly(o, w_, dt) { const a = WAR.aimPoint(w, o), x = rel(me, o)[0]; WAR.steer(o, norm(add(a, mul(cross(a, UP), Math.sin(w_.t * 2.3) * .003))), 2.3, me.V + clamp((-x - 185) * .6, -50, 110), dt); if (far(o, me) < 900) o.nose = a; me.chaser = o; } };
      let t = 0, nx = 1.6, n = 0, slow = 0; const lv = dt => WAR.lead(w, norm(add(horiz(me.f), [0, clamp((950 - me.pos[1]) / 900, -.16, .16), 0])), .16, dt); while (slow < .3 && t < 60) { const dt = yield; t += dt; lv(dt); const back = rel(me, q)[0] < -60 && far(q, me) < 340; nx -= back ? dt : 0; if (!P.ring && nx <= 0) { WAR.warn(w, 'near', n ? 1.3 : 1.6, 25, .42); n++; nx = 1.9; if (n === 1 || n === 3) WAR.tip('추력을 끝까지 내리기', 3); } if (P.ring) P.ring.six = 1; me.V += ((lerp(82, 142, clamp(me.thr, 0, 1))) - me.V) * .55 * dt; slow = me.thr < .17 && n ? slow + dt : 0; }
      /* 앞으로 튀어나간 미그를, 뒤에 있던 셋이 */
      P.ring = P.sting = null; P.h = null; P.mode = ''; me.chaser = null; q.trigger = false; let v = 0; q.air = null; q.rail = { k: 'over', fly(o, w_, dt) { v += dt; if (!o.air) FLYER.take(o); const x = rel(me, o)[0], [ff, rr] = WAR.axes(me); FLYER.pilot(o, norm(add(add(ff, mul(rr, clamp((9 - rel(me, o)[2]) / 300, -.2, .2))), [0, clamp((me.pos[1] + 13 - o.pos[1]) / 150, -.15, .15), 0])), me.V + (x < 60 ? 74 : 40), dt, { g: 5, up: 22, down: -16, p: 2.4, k: 1.6 }); } }; while (rel(me, q)[0] < 6 && v < 6) { const dt = yield; lv(dt); } SCENE.passBy(q); view.shake = .9; SCORE.play('out');
      w.r.forEach((o, i) => { const s = [-1, .25, 1][i]; if (!WAR.VIEW.sees(o)) { o.pos = from(me, [-60 - 20 * i, 24 + 8 * i, s * 70]); o.f = o.nose = horiz(me.f); o.u = o.cu = UP; o.V = me.V + 26; o.air = null; } o.rail = head(() => norm(sub(add(q.pos, mul(q.f, 12)), o.pos)), () => me.V + 24, { g: 5, k: 2 }); }); q.guard = .3; q.tough = 24; q.hp = 100; let sh = 0; v = 0; while (v < 4.4 && q.hp > 26) { const dt = yield; v += dt; lv(dt); sh += dt; w.r.forEach((o, i) => { o.trigger = sh > .5 + i * .28 && sh < 3.6; o.nose = norm(sub(add(q.pos, mul(q.f, 8)), o.pos)); }); if (sh > .9 && Math.random() < dt * 16) { const h = q.p.hull.body, at = [lerp(h[0], h[1], rand(.2, .8)), rand(-.2, .4), rand(-1.4, 1.4)], rr = cross(q.nose, q.u); w.fx.push({ k: 'hit', pos: add(q.pos, add(mul(q.nose, at[0]), add(mul(q.u, at[1]), mul(rr, at[2])))), on: q, by: w.r[0], he: .3, zone: 'body', at }); q.hp -= 3; } q.smoke_ = clamp((100 - q.hp) / 80, 0, .6); }
      /* 연기를 끌고 북쪽으로 간다. 쏘지 않고 보낸다 */
      for (const o of w.r) o.trigger = false; q.guard = 0; q.tough = 24; w.pl = WAR.plume(q, { r: .72, col: [.34, .33, .32], a: .62 }); P.goal = 0; P.mute = 1; P.photo = 0; q.air = null; q.rail = head(() => norm(add(dirOf(350), [0, .06, 0])), 210, { g: 4, up: 7 }); w.r.forEach((o, i) => { o.rail = form(me, [[-37, 3, -30], [58, 8, -62], [96, 15, -118]][i], { sway: 1.2 }); }); v = 0; while (v < 9) { const dt = yield; v += dt; const d = sub(q.pos, me.pos), h = Math.hypot(d[0], d[2]); WAR.lead(w, norm([d[0], clamp(d[1] / h, -.04, .06) * h, d[2]]), v < 5 ? .3 : .1, dt); pace_(me, 128, dt, .4); } setFoe(w, w.y[0]); WAR.park(q);
      /* 부르면, 셋이 대답한다 */
      let asked = 0; WAR.btn('call', '요기 부르기', { key: 'KeyT', go() { if (asked) return; asked = P.t; WAR.click(2); WAR.click(2, .9, .9); WAR.click(2, 1.55, .8); WAR.click(2, 2.1, .9); WAR.hide('call'); } }); v = 0; while (v < 16) { const dt = yield; v += dt; WAR.lead(w, norm(add(dirOf(285), [0, .01, 0])), .10, dt); pace_(me, 126, dt, .4); if (asked && P.t - asked > 5.5) break; } WAR.hide('call'); yield* fade(1, 2.2);
    }
  ]
};

/* ---------- 6번。형 の側 ---------- */
/* 1951년 12월 9일, 청천강。세이버 여덟 대가 신참 셋을 덮친다。한 대씩 끼어들어 떼어 낸다。맞은 세이버는 연기를 끌고 물러난다 */
const LEAVE = o => { o.meek = 1; o.trigger = false; o.guard = 0; o.smoke_ = .55; o.air = null; o.rail = head(() => norm(add(dirOf(205), [0, o.pos[1] > 5200 ? -.34 : .02, 0])), 285, { g: 4, up: 12 }); };
const M6A = {
  me: 'mig15', foe: 'f86', types: ['f86', 'mig15'], realm: 'high51', thin: 5200, reins: 6.2, order: ['fast', 'far', 'near'], toll: .9,
  cast(w) { w.r = [0, 1, 2].map(() => WAR.join(w, 'mig15', 0, { guard: 0, punch: 0, peace: 1 })); w.s = [w.foe, ...Array.from({ length: 7 }, () => WAR.join(w, 'f86', 1))]; CON.L = {}; },
  dress(w) { SCENE.nose(w, w.me); },
  parts: [
    /* 얼어붙은 산 위로. 셋은 자리를 잘 못 지킨다 */
    function* (w, P) {
      const me = w.me, f = dirOf(118); put(me, [-7200, 8050, -5600], f, 222); [[-44, 3, -34], [70, 9, -88], [104, 15, -140]].forEach((q, i) => { const o = w.r[i]; put(o, from(me, [-q[2], q[1], q[0]]), f, 222); o.rail = form(me, q, { sway: 5.5 - i }); }); P.paint = contrails; for (const o of [me, ...w.r]) layTrail(o); P.mute = 1; WAR.caption('1951년 12월 9일, 청천강'); let t = WAR.S.same ? 9 : 0;
      while (t < 11) { const dt = yield; t += dt; WAR.lead(w, dirOf(118, .5), .14, dt); pace_(me, 224, dt); }
      /* 해를 등진 위쪽에서 여덟 줄 */
      const [ff, rr] = WAR.axes(me), C = from(me, [7600, 1750, 3300]), g = norm(add(mul(rr, -1), mul(ff, -.45))); w.s.forEach((o, i) => { const k = i >> 2, j = i % 4, r = cross(horiz(g), UP), q = [[0, 0, 0], [-80, 8, 60], [130, 20, 90], [210, 28, 150]][j]; put(o, add(C, add(mul(r, q[0] + k * 520), add([0, q[1] + k * 160, 0], mul(horiz(g), -q[2] - k * 380)))), g, 250, { soft: 1.2, meek: 1 }); layTrail(o, 16); const t0 = P.t; o.rail = head(() => P.t - t0 < 5.5 + i * .35 ? norm([g[0], -.03, g[2]]) : norm(sub(from(me, [200, 60, -120 + 60 * j]), o.pos)), 268, { g: 4.2, p: 1.9 }); }); setFoe(w, w.s[0], 5); SCORE.play('in');
      yield* till(() => Math.min(...w.s.map(o => far(o, me))) < 1500, 24);
    },
    function* (w, P, fresh) {
      const me = w.me, f = horiz(me.f); P.paint = contrails; if (fresh) { put(me, [-2400, 7900, -3300], dirOf(118), 226); w.r.forEach((o, i) => put(o, from(me, [300 + 200 * i, 40, -220 + 220 * i]), dirOf(118), 226)); w.s.forEach((o, i) => put(o, from(me, [900 + 160 * i, 420, 500 - 150 * i]), dirOf(290), 262, { soft: 1.2, meek: 1 })); } void f; P.mute = 0; P.keep = 1; SCORE.play('one'); for (const o of w.s) o.guard = () => o.hp > 24 ? 1 : 0; for (const o of w.r) o.guard = 0; P.rest = 4;
      /* 여덟 대가 머리 위를 지나친다. 신참 둘은 양옆으로 갈라지고, 하나가 앞으로 나온다 */
      w.s.forEach((o, i) => { const D = norm(sub(from(me, [-900, 90 + 26 * (i % 4), -170 + 48 * i]), o.pos)); o.rail = head(() => D, 262, { g: 3.5 }); }); for (const [i, k] of [[1, 1], [2, -1]]) { const o = w.r[i], t0 = P.t; o.air = null; o.rail = head(() => norm(add(horiz(me.f), add(mul(WAR.axes(me)[1], k * (P.t - t0 < 5 ? .75 : .15)), [0, clamp((7600 - o.pos[1]) / 600, -.2, .2), 0]))), 214, { g: 4.5, p: 2.4 }); } { let by = 0, u = 0; while (u < 7) { const dt = yield; u += dt; const L = w.s.filter(o => rel(me, o)[0] > -20); if (!by && L.length < 8) { by = 1; for (const o of w.s.slice(0, 3)) SCENE.passBy(o); view.shake = 1; } if (!L.length) break; } }
      for (let i = 0; i < 3; i++) {
        const r = w.r[i], q = w.s[i], sg = i % 2 ? 1 : -1; duo_(w, r, q, sg, 206, 300); r.smoke_ = 0; r.rail = flee_(me, sg, 232, 7500); q.rail = six_(r, 260); let said = 0, t = 0; WAR.click(1, 0, 1.1); P.call = r; const b = WAR.btn('ans', '답하기', { hot: true, key: 'KeyT', go() { if (said) return; said = 1; WAR.click(2); WAR.hide('ans'); } }); void b; setFoe(w, q, 999); let call = 2.2;
        while (q.alive && q.hp > 58 && t < 100) { const dt = yield; t += dt; r.smoke_ = clamp(t / 70, 0, .9) * .8; if (!said && (call -= dt) < 0) { WAR.click(1, 0, .9); call = 2.4; if (t > 8) { said = 1; WAR.hide('ans'); } } if (t > 36) q.soft = 2.4; }
        WAR.hide('ans'); if (t >= 100) { /* 늦었다. 신참이 맞고 떨어진다 */ r.rail = null; r.guard = 1; r.hp = 0; r.why = 'fire'; yield* wait(1.6); WAR.again(); return; }
        q.trigger = false; LEAVE(q); r.smoke_ = r.smoke_ > .3 ? .25 : 0; P.call = null; r.rail = head(() => norm(sub(add(from(me, [-420, 60, i * 90 - 90]), mul(me.f, 200)), r.pos)), () => clamp(far(r, me) * .02 + 200, 200, 280), { g: 4.2 }); WAR.click(2, .5, .8); yield* wait(.9);
        /* 떼어 낸 대신, 다른 세이버가 이쪽으로 붙는다 */
        const n = w.s[3 + i]; if (n.alive && !n.gone_) { n.meek = 0; n.rail = null; setFoe(w, n, 4); WAR.charge(w, n, ['near', 'fast', 'far'][i]); yield* till(() => !P.h, 24); n.gone_ = 1; LEAVE(n); n.smoke_ = n.hp < 60 ? .5 : 0; }
      }
      for (const n of [w.s[6], w.s[7]]) { n.meek = 0; n.rail = null; WAR.charge(w, n, n === w.s[6] ? 'fast' : 'near'); setFoe(w, n, 5); yield* till(() => !P.h, 24); LEAVE(n); n.smoke_ = n.hp < 60 ? .5 : 0; yield* wait(1.2); }
      yield* wait(1.5);
    },
    /* 음악이 끊긴다. 셋을 먼저 보낸다. 탄은 없고, 멀리 집 */
    function* (w, P, fresh) {
      const me = w.me; SCORE.cut(); P.paint = contrails; P.mute = 1; P.keep = 1; for (const o of w.s) WAR.park(o); yield* fade(1, .9); put(me, [-1600, 7300, 800], dirOf(96), 212); [[-46, 4, -34], [64, 9, -80], [98, 15, -130]].forEach((q, i) => { const o = w.r[i]; put(o, from(me, [-q[2] - 30 * i, q[1], q[0]]), dirOf(96), 212, { smoke_: i ? 0 : .12, guard: 0 }); o.rail = form(me, q, { sway: 2.4 }); }); for (const o of [me, ...w.r]) layTrail(o, 12); w.play.D.free_ = 1; showPlane('me', me, 0, true); moveCamera(0, true); post.cut(); yield* fade(0, 1.1); void fresh;
      let t = 0; const far_ = () => add(me.pos, [9000, -2100, 3400]); WAR.S.tags = [{ at: far_(), s: '집', a: () => .9 * smooth((t - 9) / 1.6) }]; while (t < 17) { const dt = yield; t += dt; WAR.S.tags[0].at = far_(); WAR.lead(w, dirOf(t < 9 ? 96 : 111, t < 11 ? .5 : -3), t < 9 ? .12 : .20, dt); pace_(me, 214, dt); [0, 1, 2].forEach(i => { const o = w.r[2 - i]; if (t > 3.6 + i * 1.5 && !o.home) { o.home = 1; const t0 = t; o.rail = head(() => t - t0 < 2.2 ? norm(add(o.f, [0, .01, 0])) : norm(add(dirOf(-34), [0, .03, 0])), 226, { g: 3.6, p: 2.0, roll: () => t - t0 < 2.0 ? WAR.rockOf(t - t0, 1.0, 2) : null }); } }); if (t > 3 && !w.clk) { w.clk = 1; WAR.click(2); } }
      yield* fade(1, 1.4);
    }
  ]
};
/* 같은 날. 산맥을 넘어 동해로. 무스탕 넷이 막아선다. 탄이 없으니 피하기만 한다 */
const M6B = {
  me: 'mig15', foe: 'p51', types: [], realm: 'home52', reins: 5.5, order: ['fast', 'far', 'near'], free: false,
  cast(w) { w.p = [w.foe, ...[0, 1, 2].map(() => WAR.join(w, 'p51', 1))]; for (const G of w.me.guns) G.ammo = 0; w.me.ammo = 0; },
  dress(w) { SCENE.nose(w, w.me); for (const o of w.p) SCENE.blue(w, o); },
  parts: [
    function* (w, P) {
      const me = w.me, A = [-3400, 1750, 4700], f = norm(sub([HOME[0], 0, HOME[2]], [A[0], 0, A[2]])); put(me, A, f, 196); for (const G of me.guns) G.ammo = 0; me.ammo = 0; P.mute = 1; P.keep = 1; const sky_ = [HOME[0], groundAt(HOME[0], HOME[2]) + 14, HOME[2]]; WAR.S.tags = [{ at: sky_, s: '집', a: () => .9 * smooth((P.t - 2) / 1.5) }]; WAR.S.black = 1; yield* fade(0, 1.6); const go_ = (dt, k = .14) => { guide_(w, HOME, 760, dt, k); pace_(me, 188, dt, .4); };
      while (P.t < 9) go_(yield); w.p.forEach((o, i) => { put(o, from(me, [4600 + 110 * i, -120 + 14 * i, -330 + 190 * i]), mul(horiz(me.f), -1), 138, { guard: 0 }); o.rail = head(() => norm(sub(from(me, [0, 24, -40 + 60 * i]), o.pos)), 142, { g: 3 }); }); setFoe(w, w.p[0], 99); P.mute = 0; P.dry = 1;
      yield* till(() => { go_(STEP, .10); return far(w.p[0], me) < 1700; }, 20); P.h = { o: w.p[0], mode: 'head', t: 0, shots: 0, next: 99, grip: 9, side: 1 }; WAR.warn(w, 'head', 1.5, 30, .6); yield* till(() => !P.ring, 5); P.h = null; yield* till(() => rel(me, w.p[0])[0] < -40, 6); for (const o of w.p) { o.rail = head(() => norm(sub(from(me, [-300, 60, 0]), o.pos)), 165, { g: 5 }); }
      for (const [i, m] of [[1, 'fast'], [2, 'near']]) { yield* wait(1.1); const o = w.p[i]; o.rail = null; WAR.charge(w, o, m); let t = 0; while (P.h && P.h.mode !== 'past' && t < 16) { const dt = yield; t += dt; go_(dt, .10); } if (P.h) WAR.drop(w, 99); o.rail = head(() => norm(add(horiz(o.f), mul(cross(horiz(o.f), UP), i % 2 ? .8 : -.8))), 160, { g: 4.5 }); }
      /* 앞에 한 대. 조준은 맞는데 탄이 없다 */
      const o = w.p[0]; put(o, from(me, [-60, 30, 26]), horiz(me.f), me.V + 40, { guard: 0 }); setFoe(w, o, 999); let t = 0; o.rail = { k: 'lead', fly(q, w_, dt) { t += dt; const x = rel(me, q)[0], [ff, rr] = WAR.axes(me), sw = Math.sin(t * .75) * .34 + .16 * Math.sin(t * 1.7); if (!q.air) FLYER.take(q); FLYER.pilot(q, norm(add(add(mul(ff, .62), mul(horiz(sub(HOME, q.pos)), .5)), add(mul(rr, sw - rel(me, q)[2] / 700), [0, clamp((Math.max(me.pos[1] - 6, 520) - q.pos[1]) / 240, -.2, .2), 0]))), me.V + clamp((190 - x) * .4, -20, 40), dt, { g: 5, p: 2.4, k: 1.4, up: 16, down: -18 }); } };
      while (t < 15) { const dt = yield; pace_(me, 168, dt, .5); if (t > 13) break; } o.rail = head(() => norm(add(horiz(o.f), mul(cross(horiz(o.f), UP), .9))), 170, { g: 5 }); P.mute = 1; t = 0; while (t < 9) { const dt = yield; t += dt; guide_(w, HOME, 420, dt, .26); pace_(me, 170, dt, .4); if (Math.hypot(me.pos[0] - HOME[0], me.pos[2] - HOME[2]) < 1100) break; } yield* fade(1, .9);
    }
  ]
};
/* 1952년 1월 15일. 능선. 앞의 무스탕이 속도를 버린다 */
const M6C = {
  me: 'mig15', foe: 'p51', types: [], realm: '', reins: 5,
  cast() {}, dress(w) { SCENE.nose(w, w.me); SCENE.blue(w, w.foe); },
  parts: [
    function* (w, P) {
      const me = w.me, o = w.foe, L = MIG52.LAST, f = L.f, y = L.y + 34; put(me, MIG52.spotOf(L.from - 420, 0, y), f, 168); put(o, MIG52.spotOf(L.from - 180, 6, y - 6), f, 150, { guard: .25, tough: 48 }); setFoe(w, o, 999); P.keep = 1; WAR.S.black = 1; SCORE.play('joust'); SCORE.muffle?.(170); let t = 0, st = 0, t1 = 0; const T = 17;
      const back = V => { const [s] = MIG52.sd(me.pos), k = clamp((s - (L.from + 60)) / 500, 0, 1); if (k > 0) { const D = mul(f, -k * me.V * V); for (const q of w.all) if (!q.sunk) q.pos = add(q.pos, D); for (const b of w.shots) b.pos = add(b.pos, D); } };
      o.rail = { k: 'ridge', fly(q, w_, dt) { if (!q.air) FLYER.take(q); const x = rel(me, q)[0], sw = st ? 0 : .46 * Math.sin(t * 1.15) * smooth(t / 3) + .22 * Math.sin(t * 2.3), [, d] = MIG52.sd(q.pos); FLYER.pilot(q, norm(add(f, add(mul(L.r, sw - clamp(d / 420, -.4, .4)), [0, (st ? t1 < 1.2 ? .20 : .02 : clamp((y - q.pos[1]) / 240, -.2, .2)) + (st ? 0 : .12 * Math.sin(t * 1.7)), 0]))), st ? 78 : me.V + clamp((225 - x) * .3, -26, 30), dt, { g: 6, p: 2.8, k: 1.7, up: 14, down: st ? -23 : -14 }); } };
      yield* fade(0, .9); while (t < T) { const dt = yield; t += dt; back(dt); pace_(me, 150, dt, .4); }
      /* 앞의 기체가 멈춘 듯이 다가온다. 머리 위로 지나쳐 버린다 */
      st = 1; P.hold = { thr: 1 }; const s0 = rel(me, o); while (rel(me, o)[0] > -14 && t1 < 7) { const dt = yield; t1 += dt; back(dt); WAR.lead(w, norm(add(f, [0, clamp((o.pos[1] + 16 - me.pos[1]) / 90, -.1, .16), 0])), .9, dt, 1); pace_(me, 158, dt, .6); } void s0; SCENE.passBy(o); SCORE.cut(); FOLEY.wind(.12);
      /* 박자가 멈춘다. 뒤를 본다 */
      st = 2; o.smoke_ = 0; let look = 0, u = 0, rk = 0; o.rail = { k: 'six', fly(q, w_, dt) { if (!q.air) FLYER.take(q); const D = norm(sub(add(me.pos, mul(f, 260)), q.pos)); FLYER.pilot(q, D, me.V + clamp((-rel(me, q)[0] - 74) * .5, -20, 30), dt, { g: 5, p: 2.2, k: 1.6, up: 20, down: -18 }); q.trigger = !!q.hot; } }; const flying = dt => { back(dt); WAR.lead(w, norm(add(f, [0, clamp((y - me.pos[1]) / 300, -.1, .1), 0])), .5, dt, 1); pace_(me, 132, dt, .7); };
      while (u < 1.2) { const dt = yield; u += dt; flying(dt); } WAR.btn('look', '뒤 보기', { icon: 'back', at: 'mid', key: 'KeyV', go() { look = 1; WAR.hide('look'); } }); u = 0; while (!look && u < 7) { const dt = yield; u += dt; flying(dt); } look = 1; WAR.hide('look');
      { const p0 = () => vis(me).pos || me.pos; WAR.shot((t) => { const q = vis(o).pos || o.pos, m = p0(), b = norm(sub(q, m)), p = add(add(m, mul(b, -11.5)), [0, 4.2, 0]); return { p, at: add(q, [0, .4, 0]), fov: wideFov(lerp(34, 31, smooth(t / 9))) }; }, 60, { hold: false }); }
      u = 0; while (u < 3.4) { const dt = yield; u += dt; flying(dt); } WAR.btn('rock', '날개 흔들기', { icon: 'rock', at: 'mid', key: 'KeyR', go() { rk = P.t; WAR.hide('rock'); } }); u = 0; while (!rk && u < 9) { const dt = yield; u += dt; flying(dt); } if (!rk) rk = P.t; WAR.hide('rock');
      u = 0; while (u < 1.75) { const dt = yield; u += dt; flying(dt); me.u = me.cu = flat(spin(flat(UP, me.f), me.f, WAR.rockOf(u, 1.2, 2)), me.f); } o.hot = 1; u = 0; while (u < .10) u += yield; WAR.S.black = 1; o.hot = 0; o.trigger = false; w.shots.length = 0; FOLEY.wind(0); CODA.quiet(0, .004); yield* wait(3.2); CODA.quiet(1, .2);
    }
  ]
};

/* ---------- 任務の並び ---------- */
const M = {
  0: { line: [{ fly: M0 }] },
  1: { line: [{ shots: ['n1'] }, { shots: ['br1'] }, { fly: M1 }, { result: { rows: [['시험', '합격']], h: '합격', par: 175, realm: 'spring44' } }, { shots: ['dusk', 'd44', 'd45', 'map'] }] },
  2: { line: [{ shots: ['file', 'let50'] }, { shots: ['br2a'] }, { fly: M2A }, { shots: ['j25'] }, { shots: ['br2b'] }, { fly: M2B }, { result: { rows: [['나루', '무사하다']], par: 190, realm: 'july50' } }, { shots: ['gun'], load: async () => { FOLEY.load(); await PLATE.fill(['ld73']); } }] },
  3: { line: [{ shots: ['br3'] }, { fly: M3 }, { result: { rows: [['고깃배', '무사하다'], ['빨간 코', '쏘지 않고 돌아갔다']], par: 230, realm: 'home52' } }, { shots: ['snap', 'yard3', 'g20'] }] },
  4: { line: [{ shots: ['br4'] }, { fly: M4A }, { fly: M4B }, { result: { h: '다리는 남았다', grade: 0, rows: () => [['폭격조', `4대 중 ${WAR.saved ?? 4}대 귀환`], ['심덕수', '돌아오지 않았다']], par: 230, realm: 'dawn52' } }, { shots: ['spot', 'led', 'g12'] }] },
  5: { line: [{ shots: ['br5'] }, { fly: M5A }, { duel: ['home', 'film', 'board'], load: () => CODA.prep() }, { result: { h: '임무 완료', rows: [['승호리 철교', '끊었다'], ['빨간 코', '격추']], par: 330, realm: 'morn52' } }] },
  6: { line: [{ shots: ['form'], load: () => CODA.prep() }, { shots: ['br6'] }, { shots: ['strip'], load: () => CODA.prep() }, { fly: M6A }, { result: { rows: [['신참', '셋 모두 귀환']], par: 240, realm: 'high51' } }, { fly: M6B }, { shots: ['yardmig'], load: () => YANG.ready() }, { shots: ['f112', 'star'] }, { fly: M6C }] },
  7: { line: [{ shots: ['let52', 'proj'] }, { shots: ['br7'] }, { fly: M7 }, { result: { rows: [['우리', '넷 모두 귀환']], par: 330, realm: 'july53' } }, { shots: ['snap', 'g27b'] }] },
  8: { line: [{ shots: ['br8'] }, { fly: M8 }, { result: { rows: [['미그', '4대를 막았다']], par: 230, realm: 'autumn55' } }, { shots: ['snap', 'gam', 'roll'] }] }
};
/* i から先で、いきなり始めても分かる所。戦いの途中なら、その브리핑 から */
const safe = (id, i) => { const L = M[id]?.line; if (!L) return 0; const br = q => q?.shots?.some(s => s.startsWith('br')); let j = Math.min(i, L.length - 1); while (j > 0 && !(L[j].fly || L[j].duel || br(L[j]) || j === 0)) j--; if (L[j].fly && br(L[j - 1])) j--; return j; };
/* 任務の元になった、実際の出来事。任務が終わるたびに、暗い画面に1つ */
const FACT = { 1: '1944년 대구에는 일본 다치아라이 육군비행학교의 분교가 있었다.', 2: '남과 북은 1950년 6월 22일까지 편지를 주고받았다. 7월 2일, 한국 공군 조종사 열 명이 F-51 열 대를 몰고 대구에 왔다.', 3: '1951년 10월 11일, 한국 공군이 강릉에서 첫 단독 출격을 했다.', 4: '1952년 1월 12일, 승호리 철교 공격은 아침과 오후 모두 실패했다.', 5: '1952년 1월 15일, 승호리 철교가 끊겼다. 그해 9월 10일에는 미 해병대의 콜세어가 미그-15를 격추했다.', 6: '1948년 12월 말, 소련에 포로로 있던 조선 청년 2,200여 명이 흥남항에 내렸다.', 7: '1953년 7월 27일 밤 10시, 휴전협정이 효력을 냈다.', 8: '1955년 6월 20일, 한국 공군이 F-86F를 처음 받았다.' };
function fact(id) { const e = $('ffFact'), s = FACT[id]; if (!s) return null; e.innerHTML = `<b>있었던 일</b><p>${s}</p>`; e.hidden = false; e.classList.remove('off'); return new Promise(ok => { let on = 1; const t0 = performance.now(), end = () => { if (!on) return; on = 0; clearTimeout(t); removeEventListener('pointerdown', tap); e.classList.add('off'); setTimeout(() => { e.hidden = true; ok(); }, 420); }, tap = () => { if (performance.now() - t0 > 900) end(); }, t = setTimeout(end, 2600 + s.length * 85); addEventListener('pointerdown', tap); fact.end = end; }); }
/* 次の区切りの物を、先に取り寄せる */
async function prep(q) { if (!q) return; COMM.load('m' + S.id); if (q.result) return CODA.ready(['brr']); if (q.fly) await WAR.need(q.fly); else if (q.duel) { await Promise.all(['p51', 'mig15'].map(needKit)); } else if (q.load) await q.load(); else if (q.shots) await CODA.ready(q.shots); }
const root_ = document.documentElement, NOS = () => Object.keys(M).map(Number).sort((a, b) => a - b);
/* 一覧で選んだ番号から始めて、終われば次の番号へ続く */
async function start(id, i = 0, part = 0) { id = +id; Object.assign(S, { id, i, on: true, part }); SCENE.S.state = 'tour'; SCENE.S.glide = 0; for (const k of ['ffGo', 'ffLast', 'ffMid', 'ffEnd', 'ffStop', 'ffList']) $(k).hidden = true; root_.classList.add('quiet'); if (!i) SCORE.play('wait'); await run(part); }
/* 次の区切りを取り寄せる間は、暗い画面。長引く時だけ、そう書く */
function busy(on) { clearTimeout(busy.t); const e = $('ffWait'); if (on) busy.t = setTimeout(() => { e.hidden = false; }, 900); else e.hidden = true; }
async function run(part = 0) {
  const q = M[S.id].line[S.i]; if (!q) return done(); SAGA.mark(S.id, S.i); if (q.fly && !(M[S.id].line[S.i - 1]?.fly)) SAGA.start(); if (q.result) { const r = q.result; if (WAR.S.on) WAR.S.state = 'hold'; SAGA.result({ id: S.id, ...r, rows: typeof r.rows === 'function' ? r.rows() : r.rows }); } const key = S.key = {}; SCENE.S.dark = 1; root_.classList.add('dark'); if (WAR.S.on) { WAR.S.state = 'hold'; CODA.quiet(0, .08); } const card = S.fact; S.fact = null; if (!card) busy(true); if (q.fly || q.duel) REALM.trim([q.fly?.realm, 'home52']); const got = (async () => { for (;;) { try { await prep(q); return; } catch (e) { console.warn('tour', e.message); if (S.key !== key) return; await new Promise(r => setTimeout(r, 2500)); } } })(); if (card) { await card; if (S.key === key) busy(true); } await got; if (S.key !== key || !S.on) return; busy(false);
  root_.classList.add('dark'); root_.classList.remove('quiet'); if (q.fly) { WAR.S.then = advance; await WAR.enter(q.fly, part); if (S.key !== key) return; SCENE.S.state = 'tour'; SCENE.S.dark = 0; CODA.quiet(1, .25); } else if (q.duel) { WAR.leave(); REALM.off(); await board('me', 'p51'); await board('foe', 'mig15'); if (S.key !== key) return; CODA.quiet(1, .2); SCENE.duel(q.duel, advance, q.at); } else { SCENE.S.dark = 0; CODA.begin(q.result ? ['brr'] : q.shots, advance); } setTimeout(() => { if (S.key === key) ahead(); }, 9000);
}
function advance() { S.i++; run(); }
function done() { const L = NOS(), k = L.indexOf(+S.id); if (S.id) SAGA.clear(S.id); if (k === L.length - 1 && !SAGA.S.solo) SAGA.finished(); SCENE.S.dark = 1; S.fact = fact(S.id); if (!SAGA.S.solo && k >= 0 && k < L.length - 1) return start(L[k + 1]); S.key = null; const c = S.fact; S.fact = null; root_.classList.add('quiet'); WAR.leave(); REALM.off(); root_.classList.add('quiet'); SCENE.S.dark = 1; Promise.resolve(c).then(() => { if (S.on) SCENE.open(); }); }
/* 飛んでいる間に、次に要る物を1つずつ取り寄せておく(電話の控えに置くだけで、開くのは番が来てから) */
const got_ = new Set(), listOf = q => !q ? [] : q.fly ? [...[q.fly.me, q.fly.foe, ...(q.fly.types || [])].flatMap(id => [`planes/${id}.${KIT_AS}`, `planes/${id}.webp`, `planes/${id}_m.webp`, `planes/${id}_h.webp`]), ...(q.fly.realm ? REALM.files(q.fly.realm) : [])] : [];
async function ahead() { if (few) return; const L = M[S.id].line, n = NOS(), nx = L[S.i + 1] || M[n[n.indexOf(S.id) + 1]]?.line[0]; for (const f of listOf(nx)) { if (got_.has(f)) continue; got_.add(f); try { const r = await fetch(f); await r.arrayBuffer(); } catch { got_.delete(f); return; } await new Promise(r => setTimeout(r, 400)); } }
/* 表紙へ戻る時に、任務の物を片付ける */
function quit() { S.on = false; S.key = null; S.fact = null; $('ffFact').hidden = true; busy(false); WAR.leave(); REALM.off(); if (craft.me?.id !== 'p51' && kitNow.p51) { scrap('me'); craft.me = build(kitNow.p51, 'p51'); } if (craft.foe?.id !== 'mig15' && kitNow.mig15) { scrap('foe'); craft.foe = build(kitNow.mig15, 'mig15'); } prefs.me = 'p51'; prefs.foe = 'mig15'; }
return { S, M, prep, quit, start, run, get first() { return NOS()[0]; }, advance, done, fade, contrails, layTrail, HOME, M1, M2A, M2B, M3, M4A, M4B, M5A, M7, M6A, M6B, M6C, M8 };
})();
