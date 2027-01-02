'use strict';
/* ==================================================================
   2편(1970年代)の任務9。1976년 8월 21일 해 질 녘、서해。마지막 B-52 한 대가 엔진 둘이 꺼진 채 혼자 낮게 돌아가는데、그 배 밑에 두더지가 붙어 있다。처음부터 끝까지 일대일
     hide  폭격기 배 밑에 붙어 간다。쏘면 폭격기까지 맞는다。우리가 더 밑으로 들어가면 빠져나갈 밑이 없어지므로 먼저 갈라져 나온다。안 가면 폭격기를 쏜다(gnaw)
     split 물로 내리꽂는다
     run   물에 붙어 달아난다。뒤에 바짝 붙으면 갑자기 속도를 줄여 나를 앞으로 내보낸다(bandit.js 의 버릇 stop)。위로 빠졌다가 내려오면 느려진 놈의 뒤다
     lurk  안 보이는 데로 돌아 내 뒤로 온다
     rise  내가 높이 날고 있으면、밑에서 솟구치며 쏜다。의자 밑은 안 보여서 노래가 안 그친다。쏜 다음에는 위로 솟아 느려진다(zoom)
     bite  내가 물에 붙어 날면 들어올 밑이 없어서 뒤로 온다。이때는 노래가 끊긴다
     slip  꺾어서 피하면 앞으로 지나간다
     back  혼자 두면 도로 폭격기 밑으로 간다
     home  북쪽으로 달아난다。쫓아낸 것도 이긴 것이다
   많이 맞으면 연기가 나서 더 못 숨는다。그때부터는 낮은 해 쪽으로 달아난다。해가 뒤에 있으면 미사일이 해를 잡는다
   다 진짜 기체의 힘 안에서 난다。레일은 폭격기 밑에 있을 때뿐이다
   ================================================================== */
const MOLE = ((hint, ask) => {
const { wait, till, put, from, far, dirOf, form } = WAR, { hush, film, show, ease, SAFE } = TOUR2, { brain, begin, drill, pressed } = BANDIT, D2 = PI / 180, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1)), KV = SKILL.vet;
const ID = 'dusk76', AZ = 182, F0 = dirOf(AZ), R0 = cross(F0, UP), ALT = 520, VB = 200, BEGIN = [-7600, 0, -7200], EDGE = 160, WEST = dirOf(284), HOLD = 4;      // EDGE 이보다 낮게 날면 밑에서 못 온다
REALM.WHERE[ID] = { land: 'bng', sea: 'bng_apr', lit: 'dusk76', sun: [284, 6.5], snow: 0, exp: 1.0, wx: 'clear', cloud: { base: 3400, amp: 760, deep: -480, thick: .040, gap: [0, -60000, 0, -60000, 100] }, unit: .05 };

/* ---------- 말 ---------- */
const SAY = {
  o1: ['P', '산꼭대기다. 아직 떠 있나?'], o2: ['G', '기름 반 남았다.'], o3: ['P', '폭격기 하나가 처졌다. 엔진 둘이 꺼져서 낮게 온다.'], o4: ['P', '그런데 점이 두껍다. 둘이 겹친 것 같다.'], o5: ['G', '가 본다.'],
  v0: ['V', '라일락 넷. 밑에 뭐가 있나? 여기서는 안 보인다.'],
  a1: ['L', '두더지요! 폭격기 밑에!'], a2: ['G', '왜 안 쏘지?'], a3: ['L', '우리 기다리나 봐요.'], a4: ['G', '바다에 붙는다. 우리가 더 밑으로 간다.'],
  hot: ['L', '쏘면 폭격기도 맞아요!'], up: ['L', '위에서는 폭격기에 가려요! 더 밑으로요!'], s1: ['L', '떨어져 나왔어요!'], s2: ['L', '또 나왔어요!'],
  b1: ['V', '라일락 넷, 맞았다! 밑에서 쏜다!'], b2: ['V', '또 맞았다. 불이 안 꺼진다.'], b3: ['V', '한 발만 더 맞으면 못 뜬다.'], bx: ['V', '라일락 넷, 떨어진다!'],
  l1: ['L', '없어졌어요.'], l2: ['G', '물에 붙는다.'], r1: ['L', '밑이요! 밑에서 쏴요!'], r2: ['L', '또 밑이요!'], z1: ['L', '위로 솟았어요! 미사일이요!'], z2: ['L', '또 위예요!'],
  c1: ['L', '밑에 있어요! 따라와요!'], d1: ['L', '밑으로는 못 오네요.'], d2: ['G', '밑이 없으니까.'],
  k1: ['L', '도로 폭격기 밑으로 가요!'], m1: ['L', '연기 나요! 이제 못 숨어요!'], u1: ['L', '해 쪽으로 가요!'], u2: ['L', '소리는 좋은데 저거 해예요.'], u3: ['G', '기관포로 한다.'], g1: ['L', '바다가 번쩍여서 안 잡혀요!'],
  h1: ['L', '돌아가요. 집에 가나 봐요.'], h2: ['P', '북쪽으로 넘어갔다.'], x1: ['L', '잡았어요!'],
  e1: ['L', '낙하산이요. 바다로 내려가요.'], e2: ['G', '헤엄은 잘 치겠지.'], f1: ['L', '쟤 또 오겠죠?'], f2: ['G', '기름 넣고 온다.'],
  t1: ['L', '수첩에 찢어진 줄, 이건가 봐요.'], t2: ['G', '뭐라고 적혔는데?'], t3: ['L', '다친 놈은 놔둬라. 지키러 온다.'],
  air9: ['R', '오늘 저녁 서해에 떠 있던 낙하산은 해파리로 밝혀졌습니다.'], jelly9: ['L', '헤엄은 잘 치던데요.'], none9: ['R', '오늘 저녁 서해에서 보인 불빛은 저녁놀로 밝혀졌습니다.'], glow9: ['L', '노을이 총을 쏘던데요.']
};
const X = {}, V3 = WAR.S, say = (id, o) => TOUR2.say(SAY[id] || id, o), up_ = o => o.alive && !o.sunk;
const sideOf = p => (p[0] - BEGIN[0]) * R0[0] + (p[2] - BEGIN[2]) * R0[2], along = (o, p) => dot(sub(p, o.pos), F0);      // along 폭격기보다 얼마나 앞인가(뒤면 −)

/* ---------- 폭격기 ---------- */
const level = o => norm(add(F0, add(mul(R0, clamp(-sideOf(o.pos) / 1600, -.06, .06)), [0, clamp((ALT - o.pos[1]) / 1400, -.05, .05), 0])));
function station(w) { const B = w.b; put(B, [BEGIN[0], ALT, BEGIN[2]], F0, VB, { guard: SAFE }); B.q = { hits: 0, burn: [18.3, 10.4], fire: 0, sore: -9 }; B.rail = { k: 'level', fly(o, w, dt) { if (!o.air) FLYER.take(o); FLYER.pilot(o, level(o), VB, dt, { g: 2, p: .5, k: 1 }); } }; showPlane(B.slot, B, 0, true); }
/* 꺼진 엔진 둘에서는 연기만 나고、맞은 데에서는 불도 나온다 */
function burning(w, dt) {
  X.sootT = (X.sootT || 0) + dt * (few ? 7 : 14); const n = X.sootT | 0; X.sootT -= n; const B = w.b; if (!n || !up_(B) || B.unseen) return; const v = vis(B); if (!v.pos) return;
  B.q.burn.forEach((z, i) => { const hot = i > 1, p = local(v, [-3, -1.4, z]), k = hot ? rand(.02, .05) : rand(.07, .12); bit({ p, v: mul(B.f, VB * .88), r: rand(1.3, 2.0), grow: rand(4, 7), life: rand(1.9, 3.0), col: [k * 1.15, k, k * .96], a: rand(.34, .55), drag: .3 }); if (hot) bit({ p: local(v, [-1.5, -1.2, z]), v: mul(B.f, VB * .97), r: rand(.9, 1.4), grow: 1.4, life: rand(.12, .22), col: [1, .56, .20], a: .85, glow: 1 }); });
}
function strike(w) { const B = w.b, q = B.q, v = vis(B), z = [-10.4, -18.3, 4, -4][q.hits] ?? 0; q.hits++; X.hits++; q.sore = X.t; if (v.pos) blast(local(v, [-1, -1.6, z]), mul(F0, VB * .96), 1.1); q.burn.push(z); if (q.hits < HOLD) say('b' + q.hits, { cut: 1, keep: 3 }); }

/* ---------- 두더지의 조종 ---------- */
const go = (o, leg, more) => { Object.assign(o.q, { leg, t: 0, n: o.q.n + 1, loose: 0, calm: 1.2, step: 1, shots: 0, rest: 0 }, more); o.trigger = false; o.deep = leg === 'lurk' || leg === 'rise' ? 1 : 0; o.sly = /hide|gnaw|lurk|rise|zoom|back|home/.test(leg) ? 1 : 0; const b = brain(o); b.press = 0; b.m = null; b.deck = 0; if (leg !== 'run') b.rest = 0; b.burst = b.aim = b.cool = 0; o.ai.plan = null; setMark(o, leg === 'bite' ? fight.me : fight.b); (X.log ||= []).push([+X.t.toFixed(1), leg, Math.round(far(o, fight.me)), Math.round(fight.me.pos[1])]); };
const thr_ = (o, V) => ({ thr: clamp(.62 + (V - o.V) / 30, .05, 1), brake: o.V > V + 26 ? 1 : 0 });
/* 물에 부딪치지 않게 하면서 D 로 */
function steer(o, D, top, V, more) { const up = saveFrom(o, .9, -34, 1.6); return up && !o.stall ? { L: up, ...thr_(o, V), fire: false } : { L: toward(o, norm(D), top), ...thr_(o, V), fire: false, ...more }; }
/* 물 위 y m 를 따라 d 쪽으로 */
const along_ = (o, d, y, top, V, more) => steer(o, add(d, [0, clamp((y - (o.pos[1] - o.ground)) / 420 - o.f[1] * .9, -.34, .24), 0]), top, V, more);
/* 힘이 빠져 곧장 간다。노려 쏘기 가장 좋은 때 */
const sag = (o, y = 78) => along_(o, horiz(o.f), y, 1.8, 205);
/* 뒤에서 겨눈 사람에게 얼마나 잡혀 있나 */
const held = (o, me) => LOOKOUT.aimOn(o, me), onMe = (me, o) => LOOKOUT.aimOn(me, o);
/* 겨누고 쏜다。miss 는 일부러 비켜 쏘는 폭(m) */
function gun(w, o, q, dt, V, miss = 0) {
  const me = w.me, s = aimAt(o, me, KV.lag), b = brain(o); b.aim = s.off < .3 ? (b.aim || 0) + dt : 0; const sway = KV.wob * (1.1 + s.r / 800) * (1 + 1.5 * Math.exp(-b.aim / .9)), R = cross(s.a, UP), D0 = miss ? norm(add(s.a, mul(norm(add(mul(R, q.side), [0, .5, 0])), miss / s.r))) : s.a, D = wobble(o, D0, sway, dt, w.rnd), fire = s.r < 960 && between(o.nose, D0) < .035 + sway;
  return { L: toward(o, D, 99, s.r < 900 ? losRate(o, me, s) : null), ...thr_(o, V), fine: between(D, o.nose) < .16 ? trim(o, D, 2.4, KV.trim) : null, fire };
}
/* 막대를 홱 돌렸나 */
const SWERVE = { break: 1, barrel: 1, scissors: 1, spiral: 1, splits: 1, immel: 1 };
function flip(me, q, dt) { const [x, y] = JETS.S.stick, n = Math.hypot(x, y), n0 = Math.hypot(...q.s0), on = n > .72 && (n0 < .38 || (x * q.s0[0] + y * q.s0[1]) / (n * n0) < .64); if (!on && !q.told) q.s0 = q.s0.map((v, i) => lerp(v, JETS.S.stick[i], Math.min(1, dt * 1.5))); return on ? (q.held || 0) + dt : 0; }
/* 받는 상처。멀리서는 스치기만 하고、바짝 붙어야 제대로 맞는다 */
const hide_ = (by, msl) => { const o = fight.foe, r = o?.pos ? far(o, fight.me) : 500; return msl ? 1 : lerp(.24, .02, ss(280, 640, r)) * (o?.b_?.rest > 0 || /zoom|slip/.test(o?.q?.leg) ? 1.3 : 1); };
const LEG = {
  /* 물로 내리꽂는다。세게 꺾으면 느려져서 그대로 맞으니、비스듬히 벌어지며 속도부터 번다 */
  split(w, o, q) { const h = o.pos[1]; if (q.t > 3.5 && h < 120 || q.t > 8) go(o, 'run', { T: 24 + 8 * w.rnd(), calm: .5 }); const D = add(mul(F0, .9), mul(R0, q.side * .5)); return h > 200 ? steer(o, add(D, [0, -.62, 0]), 5, 340) : along_(o, D, 60, 6, 340); },
  run(w, o, q, b, dt) {
    const me = w.me, A = held(o, me), was = b.m; if (b.m || b.deck > 0) { const c = drill(w, o, b, dt); if (was && !b.m) return ended(w, o, q, b, was); if (c) return c; }
    if (q.hp === undefined) q.hp = o.hp; if (q.hp - o.hp > 6) { q.hp = o.hp; q.hurt = 3.5; b.rest = Math.min(b.rest, .2); q.jt = 0; } q.hurt = (q.hurt || 0) - dt;
    if (b.rest > 0) { b.rest -= dt; return sag(o); } const lost = A.tail > 1.35 || A.r > 2500; q.loose = lost ? q.loose + dt : Math.max(0, q.loose - dt * 2); q.calm -= dt;
    if (X.sun) { if (q.loose > 6 || X.t - X.sun > 75 && A.r > 700) { go(o, 'home'); return LEG.home(w, o, q); } } else if (q.loose > 2 || q.t > q.T && A.r > 750) { go(o, 'lurk'); return LEG.lurk(w, o, q, b, dt); }
    /* 코앞까지 붙으면 갑자기 늦춘다。멀리서 늦추면 쏘기 좋은 표적이 될 뿐이다 */
    const aimed = A.r < 950 && A.tail < 1.1 && A.nose < .30; q.nip = aimed && A.r < 430 + clamp(A.vc * 1.6, 0, 160) ? (q.nip || 0) + dt : 0; if (q.calm <= 0 && q.nip > .3) { q.calm = 5; q.nip = 0; X.tricks++; o.habit = X.tricks % 2 || o.V < 235 ? 'stop' : 'up'; begin(w, o, b); return LEG.run(w, o, q, b, 0); }
    /* 겨눠지면 쉬지 않고 좌우로 세게 뒤집는다。탄이 가는 동안 비켜나므로 멀리서는 잘 안 맞는다。멀리 떨어지면 따라올 만큼 늦춘다 */
    q.jt = (q.jt || 0) - dt; if (q.jt <= 0) { q.jt = aimed ? (q.hurt > 0 ? .5 : .75) + .5 * w.rnd() : 1.3 + 1.2 * w.rnd(); q.js = -(q.js || q.side); q.jy = aimed ? 50 + 130 * w.rnd() * w.rnd() : 60; } const d = horiz(sub(o.pos, me.pos)), F = X.sun ? horiz(add(mul(WEST, 1.3), mul(horiz(o.f), .7))) : horiz(add(mul(horiz(o.f), 1.3), mul(d, .8))), R = cross(F, UP);
    return along_(o, add(F, mul(R, q.js * (aimed ? 1.15 : .25))), aimed ? q.jy : X.sun ? 54 : 60, aimed ? q.hurt > 0 ? 7.6 : 6.4 : 3, A.r < 1300 ? 284 : A.r < 2000 ? 258 : 232);
  },
  lurk(w, o, q, b, dt) {
    const me = w.me, F = horiz(me.f), R = cross(F, UP), d = sub(o.pos, me.pos), a = dot(d, F), c = dot(d, R), A = held(o, me), S_ = onMe(me, o); q.loose = !o.hide && A.tail < 1.1 && A.nose < .5 && A.r < 2100 ? q.loose + dt : 0;
    if (q.loose > 1) { go(o, 'run', { T: 24 + 8 * w.rnd() }); return LEG.run(w, o, q, b, dt); }
    if (q.t > 4 && a < -420 && S_.tail < .95 && S_.nose < .8 && S_.r < 2500) { go(o, me.pos[1] > EDGE ? 'rise' : 'bite'); return LEG[q.leg](w, o, q, b, dt); }
    if (q.t > 30 && !X.sun && up_(w.b)) { go(o, 'back'); return LEG.back(w, o, q); }
    const s = c < 0 ? -1 : 1, P = a > -600 ? add(me.pos, add(mul(F, -900), mul(R, s * 1500))) : add(me.pos, mul(F, -200)), D = sub(add(P, mul(F, me.V * clamp(A.r / 420, 0, 5))), o.pos); return along_(o, horiz(D), 54, 6.5, a > -600 ? 285 : me.V + 110);
  },
  /* 1 밑으로 파고든다  2 솟구치며 쏜다。처음 몇 발은 앞을 스치고、그다음부터 맞힌다 */
  rise(w, o, q, b, dt) {
    const me = w.me, F = horiz(me.f), d = sub(me.pos, o.pos), h = Math.hypot(d[0], d[2]), S_ = onMe(me, o); if (q.step === 1) {
      if (me.pos[1] < EDGE - 25) { go(o, 'bite'); return LEG.bite(w, o, q, b, dt); } if (S_.tail > 1.5 || q.t > 16) { go(o, 'lurk'); return LEG.lurk(w, o, q, b, dt); }
      /* 눕혀서 아래를 보면 먼저 찾는다 */ if (me.u[1] < .45 && h < 1900 && !q.seen) { q.look = (q.look || 0) + dt; if (q.look > .3) { q.seen = 1; X.checks++; LOOKOUT.show(o, 7); say('c1', { cut: 1, keep: 2 }); } }
      const D = horiz(sub(add(me.pos, mul(F, me.V * h / 420)), o.pos)); if (h < clamp(d[1] * 1.1 + 700, 800, 1500) && between(horiz(o.f), D) < .25) Object.assign(q, { step: 2, t: 0, s0: JETS.S.stick.slice(), held: 0, f0: [...me.f] }); return along_(o, D, 55, 6.5, me.V + 95);
    }
    if (q.shots > 2.1 || S_.r < 230 || q.t > 7 || q.shots > .2 && S_.nose > .9) { go(o, 'zoom', { top: me.pos[1] + 620 }); return LEG.zoom(w, o, q); }
    q.held = flip(me, q, dt); if (!q.dodge && q.told && (me.move && SWERVE[me.move.id] && me.move.t > .05 || q.held > .15)) { q.dodge = 1; X.dodged++; TOUR2.T.early++; SCENE.S.pop = { t: 0, ok: 1, r: 0 }; view.shake = Math.max(view.shake, .35); try { navigator.vibrate?.([14, 40, 14]); } catch {} }
    if (q.dodge && (q.after = (q.after || 0) + dt) > .5) { go(o, 'zoom', { top: me.pos[1] + 620 }); return LEG.zoom(w, o, q); } const c = gun(w, o, q, dt, me.V + 75, q.shots < .8 ? 15 : 0); if (c.fire) q.shots += dt; if (q.shots > .12 && !q.told) { q.told = 1; X.under++; X.alarm = X.t; LOOKOUT.show(o, 9); say(X.under === 1 ? 'r1' : 'r2', { cut: 1, keep: 1 }); } return c;
  },
  /* 위로 솟구쳐 느려진다。하늘이 뒤에 있고 꼬리가 보인다。미사일을 쓸 때다 */
  zoom(w, o, q) { const V = o.V; if (q.t > 11 || q.t > 5 && far(o, w.me) > 3400) go(o, 'run', { T: 22 + 8 * w.rnd() }); if (q.t < 4.2 && V > 165 && o.pos[1] < q.top) return steer(o, add(horiz(o.f), [0, .72, 0]), 5, 330); if (!q.hang) q.hang = q.t; return q.t - q.hang < 5.5 ? steer(o, add(horiz(o.f), [0, clamp((V - 150) / 90, -.10, .22), 0]), 1.7, 168) : steer(o, add(horiz(o.f), [0, -.55, 0]), 4, 300); },
  bite(w, o, q, b, dt) {
    const me = w.me, S_ = onMe(me, o), on = LOOKOUT.S.th === o; if (S_.tail > 1.7 && S_.r < 1600 || q.t > 17 || S_.r < 190 || q.shots > 3) { go(o, 'slip'); return LEG.slip(w, o, q); } if (on) q.met = 1;
    if (S_.r > 900 || S_.nose > .5) { const D = sub(add(me.pos, mul(me.f, me.V * clamp((S_.r - 500) / 420, 0, 2) - 200)), o.pos); return along_(o, horiz(D), clamp(me.pos[1], 52, 400), 7, me.V + clamp((S_.r - 380) / 7, 4, 100)); }
    q.cool = (q.cool || 0) - dt; const c = gun(w, o, q, dt, me.V + clamp((S_.r - 420) / 8, 3, 60)); if (q.cool > 0) c.fire = false; if (c.fire) { q.run = (q.run || 0) + dt; if (on && LOOKOUT.S.t > 1.6) q.shots += dt; if (q.run > .8) { q.run = 0; q.cool = .7; } } const up = saveFrom(o, .9, -38, 1.2); if (up && o.pos[1] < 48 && !o.stall) c.L = up; return c;
  },
  slip(w, o, q, b) { const me = w.me, A = held(o, me); if (q.t > 6.5 || q.t > 2 && A.tail < 1 && A.r < 1100) { go(o, A.tail > 1.6 && A.r > 900 ? 'lurk' : 'run', { T: 26 + 8 * w.rnd() }); return along_(o, horiz(o.f), 66, 3, 250); } return along_(o, horiz(o.f), 90, 2.2, q.t < 2.5 ? me.V + 30 : clamp(me.V - 18, 200, 260)); },
  back(w, o, q) {
    const B = w.b, d = sub(B.pos, o.pos), h = Math.hypot(d[0], d[2]), A = held(o, w.me); if (!o.hide && A.tail < 1 && A.nose < .4 && A.r < 1500) { go(o, 'run', { T: 24 }); return along_(o, horiz(o.f), 60, 4, 280); } if (h < 520 && o.V < VB + 75) { nest(w, o); return sag(o); }
    const D = horiz(add(sub(B.pos, o.pos), mul(F0, VB * clamp(h / 260, 0, 24) - 60))); return h > 1500 ? along_(o, D, 70, 6, 320) : steer(o, add(D, [0, clamp((B.pos[1] - 60 - o.pos[1]) / 900 - o.f[1] * .5, -.2, .35), 0]), 4.5, VB + clamp((h - 300) * .09, 20, 170));
  },
  home(w, o, q) { if (far(o, w.me) > 5200 || q.t > 45 && !WAR.VIEW.sees(o) || q.t > 80) X.gone = 1; const A = held(o, w.me); return along_(o, norm([-.25, 0, -1]), 58, q.t < 8 ? 6 : 3, A.r < 1500 && q.t < 25 ? 300 : 335); }
};
/* 갑자기 늦춘 다음。내가 앞으로 나가 버렸으면 바로 뒤를 문다。아니면 느려진 채로 곧장 간다 */
function ended(w, o, q, b, was) { if (was.id === 'immel' || was.id === 'hiyo') { b.rest = 0; go(o, 'lurk'); return LEG.lurk(w, o, q, b, 0); } const S_ = onMe(w.me, o), A = held(o, w.me); if (S_.tail < 1.4 && S_.r < 1500 && S_.nose < 1.3) { go(o, 'bite'); X.turned++; return sag(o); } b.rest = A.tail < 1.5 && A.r < 2000 ? 4.2 + 1.6 * w.rnd() : 1; q.calm = 4; X.open = X.t; return sag(o); }
/* 미사일을 알아채면 꺾는다。솟구친 다음이나 느려진 동안에는 거의 모른다 */
function think(w, o, dt) {
  const q = o.q, b = brain(o); q.t += dt; const m = inbound(w, o); if (m) { if (q.saw !== m.m.id) { q.saw = m.m.id; q.sees = w.rnd() < (q.leg === 'zoom' || b.rest > 0 ? .10 : .85); } const d = q.sees ? dodge(o, w, dt, true, {}) : null; if (d) { b.m = null; b.rest = 0; return { L: d.L, thr: 1, fire: false }; } } return LEG[q.leg](w, o, q, b, dt);
}
/* 따돌렸을 때(lookout.js 에서) */
function shaken(o) { const q = o.q; if (!q || q.leg !== 'bite') return; X.slips++; if (fight.me.pos[1] < EDGE + 60 && X.slips === 1) X.talk = 1; go(o, 'slip'); }

/* ---------- 폭격기 밑 ---------- */
const SEAT = { x: 0, y: -31, z: 20 };
/* 늘 우리 반대쪽 배 밑으로 비켜 선다 */
const nestle = { k: 'form', fly(o, w, dt) { const q = o.q; q.seat ||= [0, SEAT.y, SEAT.z]; q.f_ ||= form(w.b, q.seat, { g: 5, sway: .5 }); q.f_.fly(o, w, dt); o.thr = .5; } };
function nest(w, o) { go(o, 'hide', { seat: null, f_: null, under: 0, gnaw: X.nest ? 7 : 24 }); X.nest = 1; o.rail = nestle; o.air = null; }
/* 밑에서 쏜다。뒤로 물러나 기수를 들고 한 번 */
const GNAW = { k: 'gnaw', fly(o, w, dt) { const q = o.q, B = w.b; if (!o.air) FLYER.take(o); const P = add(B.pos, add(mul(F0, -300), [0, -74, 0])), up = q.t > 3.4 && q.t < 5.6, D = up ? sub(add(B.pos, [0, -1, 0]), o.pos) : add(sub(P, o.pos), mul(F0, 260)); FLYER.pilot(o, norm(D), q.t < 3.4 ? VB - clamp((along(B, o.pos) + 300) * .12, -12, 34) : VB + 12, dt, { g: 5, p: 2.4, k: 1.7 }); o.trigger = up && q.t > 4.3 && q.t < 5.3; } };
function burrow(w, o, dt) {
  const q = o.q, me = w.me, B = w.b; q.t += dt; const d = sub(me.pos, B.pos), side = dot(d, R0), back = -dot(d, F0), h = Math.hypot(d[0], d[2]), low_ = o.pos[1] - me.pos[1]; if (q.leg === 'hide' && q.seat) { const x = -Math.sign(side) * clamp(Math.abs(side) / 60, 0, 1) * 13; q.seat[0] += (x - q.seat[0]) * Math.min(1, dt * 1.2); }
  X.low = low_ > 95 && h < 1250 && back > -250; q.under = X.low ? q.under + dt : Math.max(0, q.under - dt); if (X.found && q.under > 1.1 && X.t - X.found > 2.2) return burst_(w, o, side);
  if (q.leg === 'hide') { if (X.found || q.t > 30) q.gnaw -= dt; if (q.gnaw <= 0) { go(o, 'gnaw', { under: q.under, seat: q.seat, f_: q.f_ }); o.rail = GNAW; o.air = null; } }
  else if (q.t > 5.4 && !q.hit) { q.hit = 1; strike(w); } else if (q.t > 6.6) { const s = q.seat; go(o, 'hide', { under: q.under, seat: s, f_: null, gnaw: 9.5, hit: 0 }); o.rail = nestle; o.air = null; }
}
function burst_(w, o, side) { X.out++; go(o, 'split', { side: side > 0 ? -1 : 1 }); o.rail = null; o.air = null; Object.assign(o.ai, { mode: 'fight', t: 0, pickT: 0, plan: null }); LOOKOUT.show(o, 9); say(X.out === 1 ? 's1' : 's2', { cut: 1, keep: 1.5 }); }

/* ---------- 흐름 ---------- */
function course(w, P, dt, once) {
  const o = w.foe, q = o.q, me = w.me; if (!q || !up_(o)) return; const r = far(o, me), nested = q.leg === 'hide' || q.leg === 'gnaw';
  if (!X.found) { const e = o.eye ||= { k: 0, hold: 0, told: -99 }; e.k = e.hold = 0; o.hide = true; if (r < 1750 && X.t > 3.5) { X.found = X.t; for (const id of ['a1', 'a2', 'a3', 'a4']) say(id, { cut: id === 'a1', keep: 9 }); } } else if (nested) LOOKOUT.show(o, 2);
  if (nested) { burrow(w, o, dt); if (X.found && X.t - X.found > 13 && !X.low && me.pos[1] > B_low(w) && !COMM.busy() && (X.upT = (X.upT || 0) - dt) <= 0) { X.upT = 15; say('up', { keep: 2 }); } }
  else if (/lurk|rise|back/.test(q.leg) && o.hide) { if (q.leg === 'lurk' && q.t > 1.6 && !X.lostT) { X.lostT = X.t; if (!COMM.busy()) { say('l1', { keep: 2 }); if (me.pos[1] > EDGE) say('l2', { keep: 3 }); } } } if (!/lurk|rise/.test(q.leg)) X.lostT = 0;
  if (q.leg === 'back' && !q.told) { q.told = 1; say('k1', { keep: 3 }); } if (q.leg === 'home' && !q.told) { q.told = 1; say('h1', { keep: 4 }); }
  if (q.leg === 'zoom' && q.hang && !q.told) { q.told = 1; X.zooms++; LOOKOUT.show(o, 6); say(X.zooms === 1 && me.msl?.n ? 'z1' : 'z2', { cut: 1, keep: 1.5 }); } if (X.talk === 1 && !COMM.busy() && !LOOKOUT.busy) { X.talk = 2; say('d1', { keep: 3 }); say('d2', { keep: 4 }); }
  /* 많이 맞거나 오래 끌면 해 쪽으로 달아난다 */
  if (!X.sun && !nested && (o.hp < 52 || X.t > 230)) { if (o.hp < 52) { o.fire = 1; X.smoky = 1; if (once('m1')) say('m1', { cut: 1, keep: 2 }); } X.sun = X.t; if (q.leg !== 'run') go(o, 'run', { T: 1e9 }); say('u1', { keep: 4 }); } if (X.smoky) LOOKOUT.show(o, 3);
}
const B_low = w => w.foe.pos[1] - 95;
/* 미사일。폭격기 밑에 있으면 폭격기 엔진을、해가 뒤에 있으면 해를 잡는다 */
function seeker(w, once) {
  const me = w.me, t = w.foe, A = me.msl; if (!A || !t || !up_(t)) return; const u = norm(sub(t.pos, me.pos)), B = w.b; X.hot = up_(B) && between(u, norm(sub(B.pos, me.pos))) < .20 && far(B, me) < 6000 ? 1 : between(u, airU.uSun.value.toArray()) < .25 ? 2 : t.pos[1] - t.ground < 230 ? 3 : 0; if (!X.hot) return; A.lock = 0; A.on = false;
  if (ask.msl > 0 && A.n) { ask.msl = ask.keep = 0; hint(['', '폭격기 엔진이 더 뜨거워 잡히지 않습니다', '해가 뒤에 있어 잡히지 않습니다', '바다가 번쩍여 잡히지 않습니다'][X.hot]); if (X.hot > 1 && once('u' + X.hot)) { say(X.hot === 2 ? 'u2' : 'g1', { cut: 1, keep: 2 }); if (once('gun')) say('u3', { keep: 3 }); } else if (X.hot === 1 && once('hot')) say('hot', { cut: 1, keep: 2 }); }
}
/* 폭격기 밑에 있는 동안은 기관포도 안 쏜다 */
{ const K0 = WAR.keys; WAR.keys = () => { const k = K0(); if (X.on && X.block && k.fire && !fight.play.hold && !WAR.S.shot) { k.fire = false; if (X.t - (X.hintT ?? -9) > 2.5) { X.hintT = X.t; hint('폭격기가 맞습니다'); if (X.once('hot')) say('hot', { cut: 1, keep: 2 }); } } return k; }; }

/* ---------- 내 비행기 ---------- */
function low_(me) { if (X.g_ === undefined) { X.g_ = me.ground; me.ground -= 900; } }
/* 폭격기 밑으로 들어갈 자리 */
const under_ = (w, me) => { const B = w.b, A = add(B.pos, mul(F0, -430)); A[1] = 92; const h = Math.hypot(A[0] - me.pos[0], A[2] - me.pos[2]), T = clamp(h / Math.max(80, me.V - VB * .4), 0, 14), d = sub(add(A, mul(F0, VB * T + 120)), me.pos); return [d, h]; };
function trail(w, P, me, t, s, base) {
  X.trk = X.t; const q = t.q; if (!q) return base(me, t, s); if (q.leg === 'hide' || q.leg === 'gnaw') { const [d, h] = under_(w, me); low_(me); const e = horiz(d); return norm([e[0], clamp(d[1] / Math.max(520, Math.min(h, 1500)), -.34, .12), e[2]]); }
  if (q.leg === 'zoom' || t.pos[1] > 330) return s.r > 640 ? s.dir : s.a; if (s.r < 780) { low_(me); return s.a; }
  low_(me); const e = horiz(s.dir), f = horiz(me.f); let D = [e[0], 0, e[2]]; if (between(f, e) > 1.5) { const k = Math.sign(f[0] * e[2] - f[2] * e[0]) || 1, c = Math.cos(1.3), z = Math.sin(1.3) * k; D = [f[0] * c - f[2] * z, 0, f[0] * z + f[2] * c]; } return norm([D[0], clamp((t.pos[1] + 16 + clamp((s.r - 700) * .02, 0, 36) - me.pos[1]) / (me.V * 3), -.30, .24), D[2]]);
}
function drive(w, P, dt) {
  const me = w.me, o = w.foe, q = o.q, nested = q.leg === 'hide' || q.leg === 'gnaw', blind = P.off(o); X.block = nested && X.found && far(o, me) < 2600 ? 1 : 0; P.near = 250; P.floor = 172; P.slam = nested ? 8 : 0; P.loaf = nested || blind ? 1 : 0;
  P.cruise = nested ? clamp(VB + 16 + (under_(w, me)[1] - 260) * .08, 196, 320) : blind ? 208 : 0; X.idle = Math.hypot(...JETS.S.stick) < .06 && X.t - (X.trk ?? -9) > .2 && !me.move ? (X.idle || 0) + dt : 0; if (X.idle > .5 && !LOOKOUT.busy && (nested || blind)) { const B = w.b, d = sub(add(B.pos, mul(F0, nested ? -700 : 900)), me.pos); ease(w, horiz(d), 0, 2.8, dt); }
}

/* ---------- 눈금 ---------- */
/* 위 가운데。옆에서 본 바다。점선보다 낮으면 밑이 없다 */
function side52() { g.beginPath(); for (const [x, y] of [[13, .6], [11.4, -1.4], [-7.6, -1.4], [-10.6, -5.6], [-12.6, -5.6], [-11.2, -1.2], [-12.8, .2], [-9, 1.5], [11, 1.8]]) g.lineTo(x, y); g.closePath(); g.fill(); }
function gauge(w) {
  const G = COMM.S.goal; if (!G || V3.shot) return; const a = clamp((G.t - 3.3) / .4, 0, 1); if (a <= 0) return; const low = H < 480, K = low ? 1 : 1.25, me = w.me, o = w.foe, B = w.b, WID = 168 * K, HT = 34 * K, x0 = W / 2 - WID / 2, y0 = (low ? 76 : 92), f = horiz(me.f), yOf = y => y0 - clamp(y / 560, 0, 1.12) * HT, xOf = p => W / 2 + clamp(dot(sub(p, me.pos), f) / 2400, -1, 1) * WID / 2, safe_ = me.pos[1] < EDGE;
  g.save(); g.globalAlpha *= a; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(3,9,20,.85)'; g.shadowBlur = 4; g.strokeStyle = 'rgba(190,220,255,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + WID, y0); g.stroke(); g.strokeStyle = safe_ ? 'rgba(160,235,190,.95)' : 'rgba(255,255,255,.55)'; g.lineWidth = 1.3; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(x0, yOf(EDGE)); g.lineTo(x0 + WID, yOf(EDGE)); g.stroke(); g.setLineDash([]);
  if (up_(B)) { const q = B.q, d = dot(sub(B.pos, me.pos), f); if (Math.abs(d) < 2500) { g.save(); g.translate(xOf(B.pos), yOf(B.pos[1])); g.scale(K * (dot(F0, f) < 0 ? -1 : 1), K); g.globalAlpha *= q.sore && X.t - q.sore < 2 && w.t % .3 < .15 ? .3 : 1; g.fillStyle = ['#fff', '#ffd98a', '#ffa24e', '#ff6a70'][Math.min(3, q.hits)]; side52(); g.restore(); } }
  if (up_(o) && !o.hide) { const x = xOf(o.pos), y = yOf(o.pos[1]), s = dot(o.f, f) < 0 ? -1 : 1; g.fillStyle = '#ff5a52'; g.beginPath(); g.moveTo(x + 6.4 * s * K, y); g.lineTo(x - 5 * s * K, y - 3.8 * K); g.lineTo(x - 5 * s * K, y + 3.8 * K); g.closePath(); g.fill(); }
  { const x = W / 2, y = yOf(me.pos[1]); g.strokeStyle = '#a9d3ff'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - 5 * K, y - 4 * K); g.lineTo(x + 5 * K, y); g.lineTo(x - 5 * K, y + 4 * K); g.stroke(); } g.restore();
}

/* ---------- 임무 9 ---------- */
const N9 = {
  me: 'f4d', foe: 'mig21', types: [], realm: ID, vox: INTERCOM.packs, reins: 7, free: false, nodive: true,
  cast(w) { kitNow.b52 ||= heavyKit('b52'); kits.b52 = Promise.resolve(kitNow.b52); w.lead = WAR.join(w, 'f4d', 0, { guard: SAFE }); w.b = WAR.join(w, 'b52', 0, { guard: SAFE }); w.mole = w.foe; },
  parts: [function* (w, P) {
    const me = w.me, o = w.foe, again = P.same, got = {}, once = k => got[k] ? 0 : got[k] = 1; Object.assign(X, { on: 1, once, t: 0, hits: 0, out: 0, under: 0, zooms: 0, slips: 0, turned: 0, tricks: again ? 1 : 0, checks: 0, dodged: 0, found: 0, nest: 0, sun: 0, smoky: 0, gone: 0, talk: 0, low: 0, lostT: 0, upT: 0, hot: 0, block: 0, hintT: undefined, trk: undefined, idle: 0, g_: undefined, alarm: -99, open: -99, log: [] }); w.free_ = tidy; window.ENDED = '';
    const load = () => { station(w); const B = w.b; put(me, add(B.pos, add(mul(F0, -2500), add(mul(R0, -260), [0, 330, 0]))), F0, 285); WAR.park(w.lead); w.lead.unseen = 1; put(o, add(B.pos, add(mul(F0, -SEAT.z), [0, SEAT.y, 0])), F0, VB, { guard: hide_ }); o.q = { n: 0, leg: '', t: 0, side: 1 }; o.b_ = null; o.fire = 0; nest(w, o); show(w); moveCamera(0, true); post.cut(); };
    P.mute = 1; P.sing = 0; P.quiet = 1; V3.tags = []; WX.set({ haze: 30000 });
    load(); if (again) Object.assign(V3, { black: 0, lift: 1 }); me.rail = null; me.air = null;
    TOUR2.sortie(w, P, on => { BANDIT.take(w, { on, line: -1e9, home: dirOf(0), gap: [1e9, 1e9], calm: 1e9 }); P.think = think; P.shaken = shaken; return dt => {}; }, { kg: 3100, msl: 2, use: { ab: 8.3, mil: 2.4, idle: .5, full: 4400, home: 1200 } }, { smoke() {}, lost() {}, relief() {}, call() {} }, (p, how) => { X.n = 1; });
    P.mute = 0; P.sing = 1; P.quiet = 0; P.hushed = 1; P.hold = null; V3.tags = []; const base = P.track; P.track = (m, t, s) => trail(w, P, m, t, s, base); const S0 = me.skim; me.skim = p => { if (X.g_ !== undefined) { p.ground = X.g_; X.g_ = undefined; } return S0(p); };
    const step = P.each; P.each = dt => { X.t += dt; step(dt); if (up_(w.b) && w.b.q.hits < HOLD) w.b.hp = 100; if (P.peace) return burning(w, dt); course(w, P, dt, once); drive(w, P, dt); seeker(w, once); burning(w, dt); }; P.over = () => { gauge(w); if (X.t - X.alarm < 5 && up_(o) && o.q.leg === 'rise') LOOKOUT.edge(o, '#ff5a48', w.t % .3 < .18 ? 1 : .4); };
    setFoe(w, o, 1);
    while (true) {
      yield; if (!COMM.S.goal && X.t > .8) COMM.goal('두더지를 잡는다'); const B = w.b; if (B.q.hits >= HOLD) { say('bx', { cut: 1, keep: 3 }); B.tough = 0; B.ward = 1; B.hp = 0; B.why = 'fire'; window.ENDED = 'ward'; WAR.fail('폭격기가 떨어졌다', null, { tip: '두더지보다 더 밑으로 들어간다', cam: TOUR2.fallCam(B, 420, 130) }); while (true) yield; }
      if (!up_(o) || X.gone) break;
    }
    window.ENDED = X.gone ? 'gone' : 'clear'; if (!X.gone) say('x1', { cut: 1, keep: 2 }); yield* TOUR2.won(w, P, X.gone ? '두더지를 쫓아냈다' : '임무 완료'); yield* wait(3.2); yield* TOUR2.report(w, P, 109);
  }]
};
function tidy() { X.on = 0; X.block = 0; WX.set('clear'); FOLEY.wind(0); }

TOUR2.TIP[109] = '바다 가까이 날면 밑에서 못 온다';
if (/^(127\.|localhost)/.test(location.hostname) || /[?&]test(?=[=&#]|$)/.test(location.search)) TOUR2.add(109, {
  at: ['임무 9', '1976년 8월, 서해', '두더지'], text: { air9: SAY.air9, jelly9: SAY.jelly9, none9: SAY.none9, glow9: SAY.glow9 }, line: [{ fly: N9 }, DOOR.line(109, [])],
  paper: { date: '1976년 8월 21일', air: 'air9', num: () => '모두 한 마리입니다.', joke: 'jelly9', none: ['none9', 'glow9'], solo: 1, note: '후방석이 노래를 끝까지 못 부름.', dare: () => ['한 발도 안 맞고 이기기', TOUR2.T.hurt ? `${TOUR2.T.hurt}번 맞음` : '해냄', !TOUR2.T.hurt], log: () => { const T = TOUR2.T, m = T.got.mig21 || 0; return { n: m, word: '격추', unit: '대', kill: m ? '미그-21 1대' : '', ammo: T.fox ? `미사일 ${T.fox}발` : '' }; } },
  fact: ''
});
return { N9, X, SAY, LEG, go, nest, held, EDGE };
})(s => say(s, GOLD, 1.8), once);
