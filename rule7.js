'use strict';
/* ==================================================================
   2편(1970年代)の任務8。1976年 8月 21日 아침 7시、서해의 높은 하늘。판문점에서 나무를 베는 동안、괌에서 온 B-52 셋을 선 끝까지 데려다준다
     이 높이에서는 누구나 하얀 줄을 끌고 다녀서 몰래 올 수가 없다。숨을 데는 폭격기가 남긴 굵은 줄 속뿐이다(vapor.js)
       미그-19   줄 속에 숨어 뒤에서 온다。쏘면 옆줄로 건너뛰고、그사이 파란 하늘에 몸이 드러난다
       미그-21   우리 뒤로 온다。우리가 줄 속으로 들어가면 못 보고 지나친다
       미사일    앞에 폭격기가 있으면 그쪽 엔진을 잡으므로 안 쏜다
     처음에는 허락 이 규정대로 길게 보고해서 늘 늦는다。가운데에서 규정집 7조로 콧노래를 되찾는다
     선 가까이에서는 공기가 말라 줄이 끊긴다。숨어 있던 놈이 다 드러난다
   ================================================================== */
const RULE7 = ((hint, ask) => {
const { wait, till, put, from, far, dirOf, form } = WAR, { hush, film, show, ease, SAFE, TOUGH } = TOUR2, D2 = PI / 180, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
const ID = 'aug76', AZ = 2, F0 = dirOf(AZ), R0 = cross(F0, UP), ALT = 5200, PACE = 211, TOP = 47000, DRY = 6500;      // TOP 싸움이 시작하는 자리  DRY 여기서부터 줄이 안 생긴다(선 끝까지 남은 m)
let VB = PACE;      // 지금 폭격기의 빠르기. 내가 뒤처지면 잠깐 늦춰서 기다린다(wait_)
REALM.WHERE[ID] = { land: 'bng', sea: 'bng_apr', lit: 'morn75', sun: [94, 13], snow: 0, exp: .96, veil: .6, wx: 'clear', cloud: { base: 1500, amp: 760, deep: -400, thick: .045, gap: [14000, -30000, 14000, 30000, 9000] }, unit: .05 };
/* 조종하지 않는 기체라서、값의 표에 없는 추력과 양력을 더한다(siren.js 와 같다) */
Object.assign(AIRCRAFT.b52, { T: 220, lapse: .8, fM: [[0, 1], [.6, .9], [.9, .95]], CL: [[0, 1.3], [.8, .8]], CD0: .018, K: .05, wave: [.84, .95, .05], buf: [.8, .6], nMax: 2.5 });

/* ---------- 말 ---------- */
Object.assign(LINES.WHO, { V: ['폭격기', '#bfe0e6'] });
const SAY = {
  a1: ['V', '여기는 라일락. 뒤는 우리 연기밖에 안 보인다.'], a2: ['Y', '위는 내가 본다. 너희는 뒤를 봐라.'], a3: ['Y', '여기서는 다 하얀 줄을 끈다. 몰래는 못 와.'],
  c1: ['L', '보고드립니다. 하나 왔습니다.'], c2: ['G', '어디?'], c3: ['L', '가운데 줄 속입니다.'],
  f0: ['L', '가운데 줄 속입니다.'], f1: ['L', '왼쪽 줄 속입니다.'], f2: ['L', '오른쪽 줄 속입니다.'], s0: ['L', '가운데 줄 속이요!'], s1: ['L', '왼쪽 줄 속이요!'], s2: ['L', '오른쪽 줄 속이요!'],
  w1: ['G', '앞이 안 보인다.'], w2: ['L', '저쪽도 우리를 못 봅니다.'],
  pf: ['L', '밑으로 지나갑니다. 뒤로 붙으십시오.'], ps: ['L', '밑으로 지나가요! 뒤로 붙어요!'], nf: ['L', '앞에 있습니다.'], ns: ['L', '바로 앞이요!'],
  hf: ['L', '옆줄로 건너갑니다.'], hs: ['L', '옆줄로 건너가요!'], hs2: ['L', '또 건너가요!'], of: ['L', '줄 밖으로 나갔습니다.'], os: ['L', '밑으로 빠져요!'], sm: ['L', '연기 나요!'], smf: ['L', '연기가 납니다.'],
  af: ['L', '폭격기를 겨누고 있습니다.'], as: ['L', '폭격기를 겨눠요!'],
  b1: ['V', '라일락, 맞았다. 엔진 하나 껐다.'], b2: ['V', '라일락, 또 맞았다. 불이 안 꺼진다.'], b3: ['V', '라일락, 세 번째다. 한 발만 더 맞으면 못 뜬다.'], bx: ['V', '라일락, 떨어진다. 떨어진다.'],
  k1: ['L', '하나.'], k2: ['L', '둘.'], k3: ['L', '셋.'], k4: ['L', '넷.'],
  m1: ['L', '후방석에서 보고드립니다.'], m2: ['L', '뒤쪽 위에서 접근하는 물체는,'], m3: ['L', '적기였습니다.'], m4: ['Y', '그놈은 내가 쫓는다.'],
  t0: ['G', '보고가 길다.'], t1: ['G', '늦다.'], t2: ['L', '규정대로 했습니다.'], t3: ['G', '규정 7조가 뭐지?'], t4: ['L', '후방석은 위험을 즉시 알린다.'], t5: ['G', '어떻게 알리라고 돼 있나?'], t6: ['L', '안 적혀 있습니다.'], t7: ['L', '그럼 불러도 됩니까?'], t8: ['G', '작게.'],
  rule: ['L', '12조 셋째 줄. 우리 편 앞에서는 안 쏩니다.'], hot: ['L', '앞에 폭격기예요! 미사일은 안 돼요!'],
  v1: ['L', '못 보고 지나갔어요!'], v2: ['L', '이제 우리가 뒤예요!'], v3: ['L', '또 못 봤어요!'], vf: ['L', '못 보고 지나갔습니다.'], up: ['L', '두리번거려요. 미사일이요!'], into: ['L', '줄 속으로요!'],
  g1: ['L', '줄 속에 둘이요!'], dry1: ['V', '라일락. 공기가 말랐다. 이제 줄이 안 생긴다.'], dry2: ['L', '줄이 끊겼어요!'], dry3: ['G', '보인다.'],
  z0: ['V', '여기는 라일락. 한 발도 안 맞았다. 돌아간다.'], z1: ['V', '여기는 라일락. 돌아간다. 셋 다 날고 있다.'], z2: ['L', '괌까지 네 시간이래요. 화장실은 어쩌죠?'], z3: ['G', '규정집에 있겠지.'], z4: ['L', '나무는 베었대요?'], z5: ['Y', '42분 걸렸단다.'],
  o1: ['R', '사흘 전 판문점에서 나뭇가지를 치던 유엔군 장교 두 명이, 북한군의 도끼에 목숨을 잃었습니다.'], o2: ['M', '이건 진짜죠?'], o3: ['G', '진짜다.'], o4: ['Y', '나무 한 그루 베는 동안 저 위에 떠 있겠단다. 선까지 데려다주고 와.'],
  far: ['Y', '폭격기에서 떨어졌다. 돌아와.'], air8: ['R', '오늘 아침 서해 하늘에 생긴 하얀 줄은 새털구름으로 밝혀졌습니다.'], feather8: ['L', '새가 컸나 보네요.']
};
const X = {}, V3 = WAR.S, say = (id, o) => TOUR2.say(SAY[id] || id, o), up_ = o => o.alive && !o.sunk;

/* ---------- 길과 줄 ---------- */
/* s 선 끝까지 남은 거리(m)、d 오른쪽으로 벗어난 거리 */
const END = [-4200, 0, 1500], lane = (s, d = 0, y = 0) => [END[0] - F0[0] * s + R0[0] * d, ALT + y, END[2] - F0[2] * s + R0[2] * d], leftOf = p => (END[0] - p[0]) * F0[0] + (END[2] - p[2]) * F0[2], sideOf = p => (p[0] - END[0]) * R0[0] + (p[2] - END[2]) * R0[2];
const SPOT = [[0, 0, 0], [-360, -260, 30], [-360, 260, 30]], NEXT = [[1, 2], [0], [0]];      // 셋의 자리(앞、오른쪽、위)와、옆줄
/* 폭격기 B 의 s m 뒤、줄 한가운데에서 x、y 만큼 벗어난 자리。side ±1 은 두 줄기 가운데 하나 */
const behind = (B, p) => leftOf(p) - leftOf(B.pos), rope = (B, s, side = 0, x = 0, y = 0) => { const d = side * 14.4 + x; return [B.pos[0] - F0[0] * s + R0[0] * d, B.pos[1] - .4 + y, B.pos[2] - F0[2] * s + R0[2] * d]; };
function near(w, p) { let b = null; w.b.forEach((B, i) => { if (!up_(B)) return; const s = behind(B, p); if (s < 90 || s > 7600 || leftOf(p) < DRY + 60) return; const d = (p[0] - B.pos[0]) * R0[0] + (p[2] - B.pos[2]) * R0[2], y = p[1] - B.pos[1] + .4, e = Math.hypot(Math.max(0, Math.abs(d) - 14.4), y); if (!b || e < b.e) b = { i, B, s, d, y, e }; }); return b; }

/* ---------- 폭격기 ---------- */
const level = B => { const q = B.q; if (X.turn) { const t = X.t - X.turn - q.i * 1.3; return dirOf(AZ + clamp(2.1 * t, 0, 170)); } return norm(add(F0, add(mul(R0, clamp((q.z - sideOf(B.pos)) / 1600, -.06, .06)), [0, clamp((ALT + q.y - B.pos[1]) / 1800, -.04, .04), 0]))); };
function station(w) { w.b.forEach((B, i) => { const [x, z, y] = SPOT[i]; put(B, lane(TOP - x, z, y), F0, VB, { guard: SAFE }); B.q = { i, z, y, hits: 0, burn: [] }; B.rail = { k: 'level', fly(o, w, dt) { if (!o.air) FLYER.take(o); FLYER.pilot(o, level(o), VB, dt, { g: 2, p: .5, k: 1 }); } }; VAPOR.on(B, 'b52'); VAPOR.lay(B, 9800); showPlane(B.slot, B, 0, true); }); }
const HOLD = 4;
/* 맞은 엔진。불꽃과 검은 연기가 하얀 줄 옆에 남는다 */
function burning(w, dt) { X.sootT = (X.sootT || 0) + dt * (few ? 7 : 14); const n = X.sootT | 0; X.sootT -= n; if (!n) return; for (const B of w.b) { if (!up_(B)) continue; const v = vis(B); if (!v.pos) continue; for (const z of B.q.burn) { const p = local(v, [-3, -1.4, z]), k = rand(.03, .07); bit({ p, v: mul(B.f, VB * .90), r: rand(1.5, 2.3), grow: rand(5, 8), life: rand(1.8, 2.8), col: [k, k, k * 1.08], a: rand(.45, .65), drag: .25 }); if (n) bit({ p: local(v, [-1.5, -1.2, z]), v: mul(B.f, VB * .97), r: rand(.9, 1.5), grow: 1.4, life: rand(.12, .22), col: [1, .56, .20], a: .85, glow: 1 }); } } }
/* 줄 속에서 쏜 것이 맞았다。넷이면 떨어진다 */
function strike(w, B) {
  const q = B.q, v = vis(B), z = [18.3, -10.4, 10.4, -18.3][q.hits] * (q.i === 1 ? -1 : 1); q.hits++; X.hits++; q.sore = X.t; if (v.pos) { blast(local(v, [-1, -1.2, z]), mul(F0, VB * .96), 1.1); } q.burn.push(z); if (q.hits >= HOLD) return; say('b' + q.hits, { cut: 1, keep: 3 });
}
/* 꼬리 기총。드러난 놈에게 예광탄을 뿌린다(맞지는 않는다) */
function stinger(w, dt) {
  for (const B of w.b) { if (!up_(B)) continue; const q = B.q, o = w.g.find(o => o.q && up_(o) && o.q.b === q.i && o.q.s < 1000 && o.q.s > 60 && (o.q.in < .3 || o.q.leg === 'aim')); q.gT = (q.gT || 0) + dt; if (!o || q.gT % 1.5 > .8) continue; q.gN = (q.gN || 0) + dt * (few ? 7 : 13); while (q.gN > 1) { q.gN--; const v = vis(B), p = local(v, [-24.4, 1.4, 0]), d = norm(add(sub(o.pos, p), mul(anyDir(), 16 + o.q.s * .03))); bit({ p, v: add(mul(F0, VB), mul(d, 720)), r: .75, grow: 0, life: 1.1, col: [1, .78, .40], a: .9, glow: 1 }); } }
}

/* ---------- 미그-19。줄 속에 숨어서 온다 ----------
   run 줄 속을 따라온다  aim 겨누고 쏜다  hop 옆줄로 건너뛴다  out 쏘고 밑으로 빠진다  flee 연기를 끌고 달아난다 */
const SHOT = [3.1, 4.9];      // 겨누기 시작해서 쏠 때까지, 맞을 때까지(초). 진 다음 판은 조금 길다
const go = (o, leg, more) => { Object.assign(o.q, { leg, t: 0 }, more); o.trigger = false; };
const GHOST = { k: 'ghost', fly(o, w, dt) {
  const q = o.q, B = w.b[q.b]; if (!o.air) FLYER.take(o); q.s = behind(B, o.pos); q.t += dt * (q.leg === 'aim' && q.t < SHOT[0] ? X.slow ? .15 : q.chased || X.t - X.busyT < 5 ? .35 : 1 : 1); const s = q.s, bare = leftOf(o.pos) < DRY + 200, go_ = (D, V, m) => FLYER.pilot(o, norm(D), V, dt, m);
  if (q.leg === 'run' || q.leg === 'aim') {
    q.k += ((q.chased ? 1 : .22) - q.k) * Math.min(1, dt * 1.6); const a = w.t * 1.55 + q.ph, aim = q.leg === 'aim', k = q.k * (aim ? .5 : 1), P = rope(B, s - 190, q.side, k * 12 * Math.sin(a), k * 9 * Math.sin(a * .77 + 1)); go_(sub(P, o.pos), aim ? VB + clamp((s - 430) * .2, -10, 14) : X.slow && s < 1900 ? VB + 6 : (q.a ?? -1) < -260 ? VB + 120 : bare ? VB + 52 : s > 1700 ? VB + 85 : s > 1000 ? VB + 32 : VB + 20, { g: 5.5, p: 4, k: 2.1, down: -20, up: 24 });
    if (!aim && s < 560 && q.cool <= 0) go(o, 'aim'); else if (aim) { if (q.press > .08) q.t = Math.max(Math.min(q.t, 0), q.t - dt * 3); const e_ = .6 * X.kind; o.trigger = q.t > SHOT[0] + e_ && q.t < SHOT[1] + e_; if (q.t > SHOT[1] + e_) { strike(w, B); q.done = (q.done || 0) + 1; if (q.done > 1 || q.chased || X.t - X.eng < 5) go(o, 'out', { out: q.side }); else q.t = -4.5; } }
  } else if (q.leg === 'hop') {
    const P = rope(B, s - 620, q.side), d = (o.pos[0] - B.pos[0]) * R0[0] + (o.pos[2] - B.pos[2]) * R0[2] - q.side * 14.4; go_(sub(P, o.pos), VB + 50, { g: 6.2, p: 5, k: 2.4 }); if (Math.abs(d) < 14 && q.t > 1.2 || q.t > 8) go(o, 'run', { cool: 4.5 });
  } else if (q.leg === 'out') go_(norm(add(add(mul(F0, .8), mul(R0, q.out * .5)), [0, q.t < 4.5 ? -.52 : -.05, 0])), q.t < 5 ? VB + 40 : 292, { g: 6, p: 4.5, k: 1.8 });
  else { const a = w.t * 1.2 + q.ph; go_(norm(add(add(mul(F0, .55), mul(R0, q.out * (.8 + .3 * Math.sin(a)))), [0, clamp((1500 - o.pos[1]) / 2600, -.34, .05), 0])), 224, { g: 3.2, p: 2.4, k: 1.3 }); }
} };
/* 나보다 back m 뒤에서 줄에 들어온다 */
function sneak(o, b, back, w) { const B = w.b[b], s = Math.min(Math.max(950, behind(B, w.me.pos)) + back, 2700), side = Math.random() < .5 ? -1 : 1; put(o, rope(B, s, side), F0, VB + 110, { guard: TOUGH }); o.q = { leg: 'run', t: 0, b, side, s, k: 0, ph: rand(0, 6), press: 0, cool: 0, hop: 0, hp: 100, call: 0, in: 1, r: 9e3, out: side, told: 0 }; o.rail = GHOST; o.tgt = B; o.sly = 1; VAPOR.on(o, 'mig'); X.came++; showPlane(o.slot, o, 0, true); return o; }
const ghosts = w => w.g.filter(o => o.q && up_(o)), bold = o => /run|aim|hop/.test(o.q.leg);      // bold 아직 폭격기를 노리는 놈
/* 한 걸음。보이는지、쫓기는지、언제 건너뛰는지 */
function haunt(w, P, dt, once) {
  const me = w.me; if (LOOKOUT.busy) X.busyT = X.t; X.in = VAPOR.at(me.pos); X.white = X.in > .45 ? X.white + dt : 0; X.blue = X.in < .2 ? X.blue + dt : 0; if (X.white > .9 && once('w1')) { say('w1', { keep: 3 }); say('w2', { keep: 5 }); }
  for (const o of w.g) {
    const q = o.q; if (!q || !up_(o)) continue; const d = sub(o.pos, me.pos), r = len(d) || 1, u = mul(d, 1 / r), aim = between(me.nose, u), tail = between(o.f, u), lost = q.hp - o.hp, was = q.a; q.hp = o.hp; q.r = r; q.in = VAPOR.at(o.pos); q.a = dot(d, F0); q.call = Math.max(0, q.call - dt); q.cool -= dt;
    /* 줄 속의 놈은 가까이 가야 몸이 보인다。허락 이 부른 동안과、가까이 있는 동안은 표시가 남는다 */
    const hid = q.in > .4 && r > 900; if (hid && !q.call) { const e = o.eye ||= { k: 0, hold: 0, told: -99 }; e.k = Math.min(e.k, .3); e.hold = 0; o.hide = true; } else if (!hid && r < 4200) LOOKOUT.show(o, .6);
    q.chased = tail < .7 && r < 1000 && aim < .3; q.press = Math.max(0, q.press + (tail < .8 && r < 1300 && me.firing && aim < .05 + 14 / r ? dt : -dt * .35)) + (lost > 1 ? .35 : 0); if (q.chased || q.press > .1) X.eng = X.t;
    if (was < -40 && q.a >= -40 && bold(o) && Math.abs(sideOf(me.pos) - w.b[q.b].q.z) < 150 && !COMM.busy()) { say(X.song ? 'ps' : 'pf', { keep: 1 }); q.call = 1.6; LOOKOUT.show(o, 1.6); }
    if (bold(o) && o.hp < 46) { o.fire = 1; go(o, 'flee', { out: sideOf(o.pos) > sideOf(me.pos) ? 1 : -1 }); if (!COMM.busy()) say(X.song ? 'sm' : 'smf', { cut: 1, keep: 1.5 }); }
    else if (/run|aim/.test(q.leg) && q.cool <= 0 && q.press > .5) { q.press = 0; if (q.hop >= 2) { go(o, 'out', { out: q.side }); say(X.song ? 'os' : 'of', { cut: 1, keep: 1 }); } else { const L = NEXT[q.b].filter(i => up_(w.b[i])); if (L.length) { const b = L.length > 1 ? L[Math.random() * L.length | 0] : L[0], s = w.b[b].q.z > w.b[q.b].q.z ? 1 : -1; q.hop++; go(o, 'hop', { b, side: -s }); o.tgt = w.b[b]; X.hops++; say(X.song ? X.hops % 2 ? 'hs' : 'hs2' : 'hf', { cut: 1, keep: 1 }); } else go(o, 'out', { out: q.side }); } }
    if (q.leg === 'aim' && !q.warned) { q.warned = 1; if (r > 500 || !q.chased) say(X.song ? 'as' : 'af', { cut: 1, keep: 1 }); }
    if (q.leg === 'run' && q.chased && r < 430 && X.in > .3 && !q.told) { q.told = 1; if (!COMM.busy()) say(X.song ? 'ns' : 'nf', { keep: .8 }); }
    if (/out|flee/.test(q.leg) && (q.t > 9 && r > 2600 || q.t > 16 && !WAR.VIEW.sees(o) || q.t > 40)) { WAR.park(o); VAPOR.cut(o); if (q.leg === 'out' && o.hp > 60) X.back++; }
  }
}
const ROPE = ['가운데', '왼쪽', '오른쪽'];
function called(o) { o.q.call = 9; LOOKOUT.show(o, 9); }

/* ---------- 미그-21。우리 뒤로 온다 ----------
   wait 뒤쪽 높은 데에서 따라온다  hunt 풀어 놓는다(stoop.js 의 hunt)  pass 우리를 놓치고 머리 위로 지나가 앞에서 두리번거린다 */
const PERCH = { k: 'perch', fly(o, w, dt) { const q = o.q, A = w.b[0], P = add(A.pos, add(mul(F0, -3300 + 1400), add(mul(R0, q.side * 1500), [0, 950, 0]))), d = sub(sub(P, mul(F0, 1400)), o.pos); if (!o.air) FLYER.take(o); q.t += dt; FLYER.pilot(o, norm(sub(P, o.pos)), VB + clamp(dot(d, F0) * .30, -45, 95), dt, { g: 4, p: 2.2, k: 1.2 }); } };
const PASS = { k: 'pass', fly(o, w, dt) {
  const q = o.q, me = w.me; if (!o.air) FLYER.take(o); q.t += dt; const a = dot(sub(o.pos, me.pos), F0);
  if (!q.up && a < 620 && q.t < 14) { const P = add(me.pos, add(mul(F0, a + 480), add(mul(R0, q.side * 60), [0, 130, 0]))); FLYER.pilot(o, norm(sub(P, o.pos)), me.V + 105, dt, { g: 4.5, p: 3, k: 1.4 }); return; }
  q.up = (q.up || 0) + dt; FLYER.pilot(o, norm(add(F0, add(mul(R0, .34 * Math.sin(q.up * 1.05) + q.side * .10), [0, q.up < 6 ? .24 : .05, 0]))), VB + 14, dt, { g: 3, p: 2.4, k: 1 }); if (q.up > 11) { q.up = 0; rest(o); }
} };
const rest = o => { o.q.leg = 'wait'; o.q.t = 0; o.air = null; o.trigger = false; o.rail = PERCH; };
function hunter(o, side, w) { const A = w.b[0]; put(o, add(A.pos, add(mul(F0, -3600), add(mul(R0, side * 1900), [0, 1250, 0]))), F0, VB + 30, { guard: TOUGH }); o.q = { leg: 'wait', t: 0, side, n: 0 }; o.b_ = null; BANDIT.brain(o); JETS.pods(o, 1); o.rail = PERCH; VAPOR.on(o, 'mig'); VAPOR.lay(o, 1800); showPlane(o.slot, o, 0, true); return o; }
function loose(w, o) { Object.assign(o.q, { leg: 'hunt', t: 0 }); o.q.n++; o.rail = null; o.air = null; o.trigger = false; Object.assign(o.ai, { mode: 'fight', t: 0, pickT: 0, plan: null }); STOOP.stealth(w, o); }
/* 줄 속으로 들어간 우리를 놓쳤다 */
function lose(w, o) { const q = o.q; q.leg = 'pass'; q.t = 0; q.up = 0; o.tgt = w.b[0]; o.air = null; o.trigger = false; o.rail = PASS; X.hid++; LOOKOUT.show(o, 9); q.see = 1; q.mine = 0; }
function prowl(w, P, dt) {
  const me = w.me; for (const o of w.h) {
    const q = o.q; if (!q || !up_(o)) continue; const b = o.b_; q.r = far(o, me); o.sly = o.dim = q.leg === 'wait' ? 1 : 0; if (q.leg === 'wait' || q.leg === 'hunt' && LOOKOUT.S.th !== o && dot(sub(o.pos, me.pos), me.f) < 0) { const e = o.eye ||= { k: 0, hold: 0, told: -99 }; e.k = Math.min(e.k, .3); if (q.leg === 'wait') e.hold = 0; o.hide = true; }
    if (q.leg === 'hunt') { q.t += dt; const th = LOOKOUT.S.th === o; if (b.flee) { q.leg = 'flee'; continue; } if (X.white > .5 && (th || q.r < 1700) && q.r > 130) { const late_ = X.say2; lose(w, o); X.say2 = 0; if (X.song) say(X.hid === 1 ? 'v1' : 'v3', { cut: 1, keep: 1.5 }); else if (!late_) say('vf', { cut: 1, keep: 1.5 }); } else if (!th && (b.leg === 'perch' || b.leg === 'out' && b.t > 3.5 || q.t > 46)) { rest(o); X.passed = X.t; } }
    else if (q.leg === 'pass') { if (!q.mine && q.r < 1700 && dot(sub(o.pos, me.pos), me.f) > 90) { q.mine = 1; if (!X.cur?.q.chased) setFoe(w, o, 1); } if (q.up > .6 && q.see === 1) { q.see = 2; if (X.song && !COMM.busy()) say(X.hid === 1 ? 'v2' : 'up', { keep: 1.5 }); } if (q.r < 2600) LOOKOUT.show(o, 1); }
  }
}

/* ---------- 미사일 ---------- */
/* 겨눈 쪽에 폭격기의 엔진 여덟 개가 있으면 그쪽을 잡는다 */
function seeker(w, dt, once) { const me = w.me, t = w.foe, A = me.msl; if (!A || !t || !up_(t)) return; const u = norm(sub(t.pos, me.pos)); X.hot = w.b.some(B => up_(B) && between(u, norm(sub(B.pos, me.pos))) < .22); if (!X.hot) return; A.lock = 0; A.on = false; if (ask.msl > 0 && A.n) { ask.msl = ask.keep = 0; hint('폭격기 엔진이 더 뜨거워 잡히지 않습니다'); if (once(X.song ? 'hot' : 'rule')) say(X.song ? 'hot' : 'rule', { cut: 1, keep: 2 }); } }

/* ---------- 내 비행기 ---------- */
/* 줄 가까이에서 나란히 날면、줄 한가운데로 부드럽게 물린다。조종간을 크게 밀면 풀린다 */
function hug(w, dt) { const me = w.me, c = X.cur?.q, on = GRIP.following(), n = me.move || between(me.f, F0) > .34 ? null : near(w, me.pos), same = n && c && c.b === n.i && /run|aim/.test(c.leg); X.hug = n && n.e < 90 && (same || !on) ? n : null; if (!X.hug) return; const stick = Math.min(1, Math.hypot(...JETS.S.stick)), k = smooth(clamp(1.15 - n.e / 90, 0, 1)) * (on ? .7 : 1 - .8 * stick) * (same && c.a > 60 && c.a < 520 ? .3 : 1), x = clamp(n.d, -14.4, 14.4), v = mad(sub(rope(n.B, n.s, 0, x), me.pos), F0, 0); me.pos = add(me.pos, mul(v, 1 - Math.exp(-dt * .9 * k))); WAR.lead(w, norm(add(F0, mul(v, 1 / 300))), .30 * k, dt); if (X.in > .5) { view.shake = Math.max(view.shake, .05 + .04 * Math.sin(w.t * 9) * Math.sin(w.t * 5.3)); } }
/* 폭격기 뒤쪽 위、제자리로 가는 방향 */
const post_ = (w, me) => { const L = w.b.find(up_) || w.b[0]; return sub(rope(L, Math.max(700, behind(L, me.pos) - 900), 0, 0, 150), me.pos); };
/* 폭격기에서 떨어져 나가면、위에 있는 대대장이 부른다 */
function stray(w, dt) { const d = Math.min(...w.b.filter(up_).map(B => far(B, w.me))); X.away = d > 3600 ? (X.away || 0) + dt : 0; if (X.away > 2 && X.t - (X.awayT ?? -99) > 24) { X.awayT = X.t; say('far', { cut: 1, keep: 3 }); } }
/* 꺾어서 피하고 나면 금방 몇 km 뒤처진다。돌아오는 동안은 폭격기도 숨은 미그도 천천히 가고、나는 더 밀어 준다。30초 넘게 안 오면 봐주지 않는다 */
function wait_(w, dt) { const me = w.me, d = Math.min(...w.b.filter(up_).map(B => behind(B, me.pos))), gone = d > 2300 || Math.abs(sideOf(me.pos)) > 2300; X.goneT = gone ? (X.goneT || 0) + dt : Math.max(0, (X.goneT || 0) - dt * 3); X.slow = gone && X.goneT < 30 ? 1 : 0; VB += clamp((X.slow ? PACE - 52 : PACE) - VB, -9 * dt, 7 * dt); if (gone && d > 0 && !me.move && !LOOKOUT.busy && between(me.f, F0) < .6 && me.V < VB + 190) me.V += 8 * dt; }
/* 쫓을 놈。앞에 있고 가까운 줄의 것부터 */
function prey(w) { const me = w.me, L = ghosts(w).filter(o => o.q.leg !== 'out' || o.q.r < 1500); let b = null, top = 1e9; for (const o of L) { const a = o.q.a ?? 0, k = Math.abs(a) * (a < 0 ? .8 : 1) + 1.6 * Math.abs(sideOf(o.pos) - sideOf(me.pos)) - (o === w.foe ? 500 : 0) + (o.q.leg === 'flee' ? 900 : o.q.leg === 'out' ? 700 : 0) - (o.q.leg === 'aim' ? 700 : 0); if (k < top) { top = k; b = o; } } return b; }
function drive(w, P, dt) {
  const me = w.me, h = w.h.find(o => o.q && up_(o) && (o.q.leg === 'pass' || o.q.leg === 'hunt' && !o.hide && o === w.foe)), t = h && (h.q.leg === 'pass' || !X.cur) ? h : X.cur, free = LOOKOUT.busy; P.loaf = free ? 0 : 1; P.floor = 166;
  const sMe = behind(w.b[0], me.pos); let V = VB + clamp((sMe - 1300) * .07, -28, 130); if (t && t.q) { const a = dot(sub(t.pos, me.pos), F0), side = Math.abs(sideOf(t.pos) - sideOf(me.pos)); if (t.q.leg === 'pass') V = t.q.up ? t.V + clamp((t.q.r - 620) * .2, -12, 80) : VB - 4; else if (a > 0) V = t.V + clamp((a - 190) * .24, -40, 85); else if (a > -2400) V = VB + clamp((sMe - 1350) * .08, -40, 40); } /* 아직 뒤에 있는 놈이 앞으로 지나가게、폭격기에서 물러나 있는다 */ if (X.goneT > 0 && sMe > 1900) V = Math.max(V, VB + Math.min(190, (sMe - 1500) * .11)); V = clamp(V, 150, 400); P.slam = V < VB ? 5 : 16; P.cruise = free || V - me.V > 12 ? 0 : V;      // 많이 뒤처졌으면 애프터버너까지 쓴다
  /* 손을 떼고 있으면 줄 위의 제자리로 */
  X.idle = Math.hypot(...JETS.S.stick) < .06 && X.t - (X.trk ?? -9) > .2 && !me.move ? (X.idle || 0) + dt : 0; if (X.idle > .5 && !LOOKOUT.busy && !(X.hug && X.hug.e < 30)) { const d = post_(w, me), h_ = horiz(d); ease(w, h_, clamp(d[1] / 1100, -.16, .16), 2.6, dt); }
}
/* 따라가기。줄 속의 놈은 줄을 타고 뒤로 붙는다 */
function trail(w, o, t, s, base) {
  X.trk = X.t; const q = t.q; if (w.h.includes(t) && q && !(dot(sub(t.pos, o.pos), o.f) > s.r * (q.leg === 'pass' ? .5 : .8) && s.r < (q.leg === 'pass' ? 2200 : 1300))) return norm(post_(w, o));      // 뒤에 있는 미그-21 을 쫓아 되돌아가지 않는다. 폭격기 곁을 지킨다
  if (!q || !w.g.includes(t) || !bold(t)) return base(o, t, s); const B = w.b[q.b], a = dot(sub(t.pos, o.pos), F0), sMe = behind(B, o.pos); if (q.leg === 'hop') return a > 60 ? s.r < 700 ? s.a : s.dir : base(o, t, s);
  if (a < 150) { const p = rope(B, sMe - 520, 0, 0, 46); return norm(sub(p, o.pos)); } if (a > 470) { const p = rope(B, sMe - 420, q.side); return norm(sub(p, o.pos)); } return s.a;
}

/* ---------- 차례 ---------- */
function* lull7(w, P) {      // 규정집 7조。콧노래를 되찾는다
  for (const id of [X.late || X.hits ? 't1' : 't0', 't2', 't3', 't4', 't5', 't6']) say(id, { keep: 14 }); yield* hush(16); yield* wait(1.0); say('t7', { keep: 4 }); yield* wait(1.2); let done = 0, t = 0; const on = () => { if (done) return; done = 1; WAR.click(1, 0, 1); try { navigator.vibrate?.(12); } catch {} WAR.hide('quiet'); }; WAR.btn('quiet', '작게', { icon: 'click', at: 'mid', key: 'KeyT', hot: true, go: on }); while (!done && t < 6) t += yield; on(); say('t8', { cut: 1, keep: 3 }); yield* wait(.7); X.song = 1; X.sung = 1; X.songT = X.t; P.hushed = 0; P.sing = 1; P.quiet = 0; HUMMER.S.vol = .7; HUMMER.go(0);
}
/* 언제 누가 오나。앞의 일이 끝났거나、남은 거리가 여기까지 줄었을 때 */
function* plot(w, P) {
  const at = () => X.left, idle = () => !ghosts(w).some(bold), hunted = () => LOOKOUT.busy || w.h.some(o => o.q && up_(o) && /hunt|pass/.test(o.q.leg)), next = () => w.g.find(o => !up_(o) && (!o.q || !WAR.VIEW.sees(o))) || null;
  const send = (b, back, word = 1) => { const o = next(); if (!o || !up_(w.b[b])) return null; sneak(o, b, back, w); if (word) say((X.song ? 's' : 'f') + b, { keep: 3 }); called(o); return o; }, side = () => { const [, a, b] = w.b.map(B => B.q.hits); return a === b ? 1 + (Math.random() * 2 | 0) : a < b ? 1 : 2; };
  const ready = i => { const o = w.h[i]; if (!o.q) hunter(o, i ? -1 : 1, w); return o; };
  const attack = function* (o, lim) { if (!o || !up_(o)) return; while (up_(o) && (X.blue < 1.2 || LOOKOUT.busy || COMM.busy() || o.q.leg !== 'wait')) { yield; if (at() < lim) return; } if (up_(o)) loose(w, o); };
  /* 하나。줄 속에서 온다는 것을 안다 */
  yield* wait(.4); send(0, 760, again_(P)); if (!again_(P)) { say('c1', { keep: 4 }); say('c2', { keep: 5 }); say('c3', { keep: 6 }); }
  yield* till(() => idle() || at() < 37500, 60); yield* wait(1.5);
  /* 둘。왼쪽과 오른쪽。그사이 미그-21 이 뒤로 온다 */
  { const o = ready(0); send(1, 950); yield* wait(10); send(2, 950); yield* wait(6); yield* attack(o, 28500); yield* till(() => idle() && !hunted() || at() < 27500, 60); }
  if (!X.song) { yield* till(() => !LOOKOUT.busy && w.h[0].q.leg !== 'hunt', 12); yield* wait(1); yield* lull7(w, P); }
  /* 셋。노래가 끊겨서 빨리 안다。줄 속으로 들어가면 미그-21 이 못 보고 지나간다 */
  yield* wait(2); yield* attack(up_(w.h[0]) ? w.h[0] : ready(1), 21000); yield* till(() => !hunted() || at() < 19500, 40); yield* wait(.6); send(side(), 700); yield* till(() => idle() || at() < 16000, 30); yield* wait(1);
  /* 넷。한꺼번에 둘。남은 미그-21 도 온다 */
  send(1, 950); yield* wait(9); send(2, 950); yield* wait(5); yield* attack(up_(w.h[1]) || !w.h[1].q ? ready(1) : w.h[0], 12500); yield* till(() => idle() && !hunted() || at() < DRY + 3400, 60);
  while (at() > DRY + 3600) { if (idle() && !hunted() && at() > DRY + 6200) { send(side(), 700); } yield; }
  /* 마지막 둘。줄이 끊기면서 드러난다 */
  send(0, 900, 0); send(side(), 1150, 0); say('g1', { cut: 1, keep: 3 });
  yield* till(() => at() < DRY, 60); X.dry = X.t; say('dry1', { keep: 3 }); yield* till(() => ghosts(w).some(o => bold(o) && o.q.in < .2) || X.in < .1, 12); if (ghosts(w).some(bold)) { say('dry2', { cut: 1, keep: 2 }); say('dry3', { keep: 3 }); }
  yield* till(() => at() < 300 || at() < 2600 && idle(), 60); X.over = 1;
}
const again_ = P => P.same ? 1 : 0;

/* ---------- 눈금 ---------- */
/* 위 가운데。위에서 내려다본 폭격기 셋과、뒤로 늘어진 줄。허락 이 말한 놈은 줄 위의 빨간 점으로 기어 올라온다 */
function gauge(w) {
  const G = COMM.S.goal; if (!G || V3.shot) return; const a = clamp((G.t - 3.3) / .4, 0, 1); if (a <= 0) return; const low = H < 480, y0 = low ? 42 : 50, K = low ? 1 : 1.25, L = 34 * K, GAP = 42 * K, xOf = d => W / 2 + clamp(d / 260, -1.9, 1.9) * GAP, yOf = (s, i) => y0 + (i ? 7 * K : 0) + clamp(s / 3000, 0, 1) * L; g.save(); g.globalAlpha *= a * TOUR2.room(); g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(3,9,20,.85)'; g.shadowBlur = 4;
  w.b.forEach((B, i) => { const q = B.q, x = xOf(q.z), on = up_(B), y = y0 + (i ? 7 * K : 0), c = !on ? 'rgba(255,255,255,.4)' : ['#fff', '#ffd98a', '#ffa24e', '#ff6a70'][Math.min(3, q.hits)]; if (on) { const cut = X.dry ? clamp((DRY - leftOf(B.pos)) / 3000, 0, 1) * L : 0; if (cut < L) { g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = 3.4 * K; g.beginPath(); g.moveTo(x, y + 9 * K + cut); g.lineTo(x, y + 9 * K + L); g.stroke(); } } g.save(); g.translate(x, y); g.scale(K, K); g.globalAlpha *= q.sore && X.t - q.sore < 2 && w.t % .3 < .15 ? .3 : 1; g.fillStyle = c; plan52(); g.restore(); if (!on) { g.strokeStyle = '#ff6a70'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6); g.moveTo(x + 6, y - 6); g.lineTo(x - 6, y + 6); g.stroke(); } });
  for (const o of ghosts(w)) { const q = o.q; if (!bold(o)) continue; const x = xOf(sideOf(o.pos)), y = yOf(q.s, q.b) + 9 * K, aim = q.leg === 'aim'; g.fillStyle = aim && w.t % .24 > .12 ? '#fff' : '#ff5a52'; g.beginPath(); g.moveTo(x, y - 4.4 * K); g.lineTo(x + 3.8 * K, y + 3.4 * K); g.lineTo(x - 3.8 * K, y + 3.4 * K); g.closePath(); g.fill(); }
  { const s = behind(w.b[0], w.me.pos), x = xOf(sideOf(w.me.pos)), y = yOf(s, 0) + 9 * K; g.strokeStyle = '#a9d3ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4.4 * K, y + 4 * K); g.lineTo(x, y - 2 * K); g.lineTo(x + 4.4 * K, y + 4 * K); g.stroke(); }
  g.font = `600 ${low ? 11 : 13}px ${KR}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText(`${Math.max(0, Math.ceil(X.left / 1000))}km`, W / 2 + GAP + 20 * K, y0 + 7 * K); g.restore();
}
/* 위에서 본 B-52 */
function plan52() { g.beginPath(); for (const [x, y] of [[0, -9], [1.5, -6], [1.5, -3], [12, 4], [12, 6], [1.4, 1.6], [1.1, 7], [4.6, 9.4], [4.6, 10.8], [0, 9.8], [-4.6, 10.8], [-4.6, 9.4], [-1.1, 7], [-1.4, 1.6], [-12, 6], [-12, 4], [-1.5, -3], [-1.5, -6]]) g.lineTo(x, y); g.closePath(); g.fill(); }

/* ---------- 떠나기 전 ---------- */
/* 해가 뜬 지 얼마 안 된 주기장。탄약 상자 위의 라디오가 이번에는 딴소리를 하지 않는다。고개를 들면 하얀 줄 셋이 북쪽으로 간다 */
const YARD = 'yard8', SET = { G: null, L: [], fin: null }, FAT = { c: [.085, .092, .052], t: [.080, .086, .050], cap: [.060, .066, .036] }, SUIT = { c: [.095, .105, .060], t: [.090, .098, .058], cap: [.030, .026, .022] };
REALM.WHERE[YARD] = { ...REALM.WHERE.july50, sun: [88, 15], cloud: { base: 1900, amp: 620, deep: -300, thick: .036, gap: [300, -4900, -13500, -34000, 9500] } }; REALM.STRIP[YARD] = REALM.STRIP.dawn76; BASE.PLAN[YARD] = BASE.PLAN.yard76;
const SPOT_ = [221, 57], FACE_ = [-.5, .87], CREW_ = [-3.9, -10.4, -2.3, -10.9],      // 정비사와 규정이 있는 자리
   inYard = p => new THREE.Vector3(...p).applyMatrix4(SET.G.matrixWorld).toArray();
function radio(K, x, y, z) {      // 가죽 집에 든 트랜지스터라디오。안테나를 뽑아 놓았다
  const k = [.050, .030, .016], m = [.50, .50, .48]; K.block(x - .15, x + .15, y, y + .19, z - .045, z + .045, k, [.066, .042, .022]); K.block(x - .135, x + .035, y + .022, y + .168, z + .040, z + .058, [.30, .29, .26]); for (let i = 0; i < 7; i++) K.block(x - .125, x + .025, y + .034 + i * .019, y + .042 + i * .019, z + .050, z + .066, [.06, .06, .058]); K.block(x + .05, x + .135, y + .125, y + .168, z + .040, z + .058, [.55, .50, .36]); K.block(x + .088, x + .092, y + .128, y + .165, z + .050, z + .064, [.34, .03, .02]);
  for (const h of [.045, .092]) K.rod([x + .092, y + h, z + .040], [x + .092, y + h, z + .074], .021, .019, 10, m, m); K.rod([x + .135, y + .19, z], [x + .275, y + .72, z - .05], .0045, .0028, 5, m); K.rod([x - .12, y + .19, z], [x - .07, y + .235, z], .007, .007, 5, k); K.rod([x - .07, y + .235, z], [x + .07, y + .235, z], .007, .007, 5, k); K.rod([x + .07, y + .235, z], [x + .12, y + .19, z], .007, .007, 5, k);
}
function stage() {
  if (!SET.G) { const K = SURFKIT.carve(), C = SURFKIT.C, G = SET.G = new THREE.Group(); K.block(-.64, .16, 0, .50, -.27, .27, C.olive, C.olive2); for (const x of [-.54, .06]) K.block(x - .035, x + .035, 0, .512, -.278, .278, C.wood);      /* 카메라에서 1.2m 안으로 들어오면 잘려 보인다 */ radio(K, -.16, .505, .10);
    const [ax, az, bx, bz] = CREW_; K.block(ax - .30, ax + .30, 0, .46, az - .30, az + .30, C.wood, C.sand); SQUID.man(K, ax, 0, az, { ...FAT, face: 62, sit: 1, arms: [[.42, .74, -.16], [.40, .78, .14]] }); SQUID.man(K, bx, 0, bz, { ...SUIT, face: 106, arms: [[.05, .78, -.27], [.20, .98, .20]] }); K.rod([bx - .25, .87, bz + .18], [bx - .25, 1.10, bz + .18], .15, .11, 9, [.42, .42, .39]);      // 정비사와 규정. 라디오 쪽을 본다
    G.add(new THREE.Mesh(K.geo(), SURFKIT.paints()[0])); for (const [x, z, a, b] of [[-.24, 0, 1.4, 1.2], [ax, az, 1.3, 1.3], [bx, bz, 1.0, 1.0]]) { const q = SURFKIT.blot(); q.scale.set(a, b, 1); q.position.set(x, .03, z); G.add(q); } G.traverse(o => { o.userData.land = 1; }); }
  const q = BASE.at(...SPOT_); BASE.set(SET.G, q.p, norm(add(mul(q.f, FACE_[0]), mul(q.r, FACE_[1])))); scene.add(SET.G); SET.G.updateMatrixWorld(true); BASE.on(YARD);
  /* 까마득히 높은 데의 셋。몸은 점이고, 줄만 보인다 */
  if (!SET.fin) { const P = [[0, -9], [1.5, -6], [1.5, -3], [12, 4], [12, 6], [1.4, 1.6], [1.1, 7], [4.6, 9.4], [4.6, 10.8], [0, 9.8], [-4.6, 10.8], [-4.6, 9.4], [-1.1, 7], [-1.4, 1.6], [-12, 6], [-12, 4], [-1.5, -3], [-1.5, -6]], g_ = new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(-y * 2.35, x * 2.35)))); g_.rotateX(PI / 2); SET.fin = new THREE.MeshBasicMaterial({ color: new THREE.Color(.10, .135, .20), side: THREE.DoubleSide }); SET.g = g_; }
  const E = inYard([0, 0, 0]), D = dirOf(SKY_.az), R = cross(D, UP); SET.L = SPOT.map(([x, z, y], i) => { const o = { slot: 'far8' + i, alive: true, ward: 1, f: [...D], u: [0, 1, 0], cu: [0, 1, 0], pos: add(E, add(mul(D, SKY_.far - x), add(mul(R, SKY_.side + z), [0, ALT + y, 0]))) }; delete seen[o.slot]; VAPOR.on(o, 'b52'); VAPOR.lay(o, 9800); o.m = new THREE.Mesh(SET.g, SET.fin); o.m.userData.land = 1; scene.add(o.m); return o; });
}
const SKY_ = { az: 334, far: 3300, side: 700, V: 211 }, VIEW_ = { a: [[1.24, .77, 1.42], [1.12, .755, 1.31], [0, .95, -1.68], 30.5], b: { e: [[2.3, .95, 4.3], [2.1, .95, 4.1]], az: 322, el: [12, 30], fov: 46 } }, CUT_ = 9.6;
CODA.SHOTS.tree8 = {
  sky: 1, cap: '1976년 8월 21일 아침, 대구', T: 15.6, talk: [[.9, 'o1'], [7.3, 'o2'], [8.5, 'o3'], [10.4, 'o4']].map(([t, id]) => [t, { who: SAY[id][0], s: SAY[id][1] }]),
  load: async () => { await Promise.all([REALM.load(YARD), needKit('f4d')]); },
  in() { if (REALM.S.on !== YARD) REALM.show(YARD); WX.set('clear'); stage(); SET.cut = 0; SET.hide = (fight?.all || []).filter(o => !o.unseen); for (const o of SET.hide) o.unseen = 1; CODA.quiet(0, .2); FOLEY.wind(.05, .6); bits.length = 0; post.cut(); },
  step(dt) { for (const o of SET.L) { o.pos = mad(o.pos, o.f, SKY_.V * dt); BASE.set(o.m, o.pos, o.f); } VAPOR.step(); }, draw() {},
  cam() {
    const t = CODA.S.t, one = t < CUT_; cam.pit = 0; CX = W / 2; CY = H / 2; view.look = 0; view.shake = 0; if (!one && !SET.cut) { SET.cut = 1; post.cut(); } let e, f, v;
    if (one) { const k = smooth(t / CUT_), [a, b, at, z] = VIEW_.a; e = inYard(a.map((n, i) => lerp(n, b[i], k))); f = norm(sub(inYard(at), inYard(a))); v = z; }      /* 라디오 쪽으로 다가가되 보는 쪽은 그대로 */ else { const q = VIEW_.b, k = smooth(clamp((t - CUT_ - .1) / 3.0, 0, 1)), m = (t - CUT_) / 6; e = inYard(q.e[0].map((n, i) => lerp(n, q.e[1][i], m))); f = dirOf(q.az, lerp(q.el[0], q.el[1], k)); v = q.fov; }
    view.f = f; view.u = UP; view.fov = wideFov(v); aimCamera(e, f, UP, view.fov, true); VAPOR.draw(); return true;
  },
  out() { scene.remove(SET.G); for (const o of SET.L) scene.remove(o.m); SET.L = []; VAPOR.off(); BASE.off(); for (const o of SET.hide || []) o.unseen = 0; SET.hide = []; FOLEY.wind(0); CODA.quiet(1, .2); bits.length = 0; }
};

/* ---------- 끝 ---------- */
/* 폭격기 셋이 선 앞에서 차례로 돌아선다。그다음 높이 올라가서 돌아보면、싸우는 동안 그린 줄이 하늘에 다 남아 있다 */
const LAST = { a: { s: 2600, me: [62, -13, 46], e0: [130, 232, 3], e1: [142, 226, -5], at: [-10, 26, 1], fov: [34, 40] }, b: { s: 6900, d: 620, y: -40, me: [70, 14, 120], e0: [-52, 15, 9], e1: [-1100, 430, 1250], look: [[2600, 300, 60], [11000, 700, -1700]], fov: [46, 54] } };
/* 말이 차례로 나올 때를 정한다。[[때, 말] …, 마지막 말이 끝나는 때] */
const queue = (t, L) => { const O = []; for (const [id, gap] of L) { O.push([t, id]); t += INTERCOM.len(...SAY[id]) + gap; } O.push(t); return O; };
function* away(w, P) {
  const me = w.me, [A, C, D] = w.b, straight = (d, V = VB) => ({ k: 'level', fly(o, w, dt) { if (!o.air) FLYER.take(o); FLYER.pilot(o, typeof d === 'function' ? d(o) : d, V, dt, { g: 2, p: .6, k: 1 }); } }), SOUTH = mul(F0, -1), WEST = mul(R0, -1);
  yield* TOUR.fade(1, .5); P.hold = { thr: .8 }; P.over = null; P.sing = 0; P.quiet = 1; HUMMER.rest(); V3.tags = []; COMM.goal(null); for (const o of [...w.g, ...w.h]) { WAR.park(o); o.unseen = 1; } VAPOR.sky(); bits.length = 0; P.each = dt => { X.t += dt; burning(w, dt); }; P.paint = () => VAPOR.draw(); FOLEY.wind(.05, .5);
  /* 돌아서는 셋。우리는 맨 앞의 폭격기 곁에 있다 */
  const a = LAST.a, Q = queue(.7, [[X.hits ? 'z1' : 'z0', 1.1], ['z2', .25], ['z3', .9]]), Ta = Q.pop(); w.b.forEach((B, i) => { const [x, z, y] = SPOT[i]; put(B, lane(a.s - x * .55, z * .62, y), F0, VB, { guard: SAFE }); B.rail = straight(level); }); X.turn = X.t + 1.9; put(me, add(A.pos, add(mul(R0, a.me[0]), add(mul(F0, -a.me[2]), [0, a.me[1], 0]))), F0, VB); me.rail = form(A, a.me, { g: 3 }); put(w.lead, add(A.pos, add(mul(R0, -74), add(mul(F0, -58), [0, 16, 0]))), F0, VB, { guard: SAFE }); w.lead.rail = form(A, [-74, 16, 58], { g: 3 }); show(w); const p0 = [...A.pos];
  film(t => { const k = smooth(clamp(t / (Ta + .4), 0, 1)), o = add(p0, mul(F0, VB * t)), n = a.e0.map((v, i) => lerp(v, a.e1[i], k)), e = add(o, add(mul(F0, n[0]), add(mul(R0, n[1]), [0, n[2], 0]))), v = vis(A).pos || A.pos, q = add(v, add(mul(F0, a.at[0]), add(mul(R0, a.at[1]), [0, a.at[2], 0]))); return { p: e, f: norm(sub(q, e)), u: UP, fov: wideFov(lerp(...a.fov, k)), lo: 1 }; }, Ta + 2);
  let t = 0, n = 0; while (t < Ta) { const dt = yield; t += dt; V3.black = 1 - ss(0, .5, t); while (n < Q.length && t > Q[n][0]) say(Q[n++][1], { cut: n === 1, keep: 6 }); }
  /* 우리가 그린 하늘 */
  const b = LAST.b, K = queue(1.0, [['z4', .5], ['z5', 3.4]]), Tb = K.pop(), at = (s, d, y) => lane(s, d, y); w.b.forEach((B, i) => { const [x, z, y] = SPOT[i]; put(B, at(b.s + x, b.d + z, b.y + y), SOUTH, VB, { guard: SAFE }); B.rail = straight(SOUTH); }); put(me, at(b.s - b.me[2] - 420, b.d - 60, b.y + b.me[1]), SOUTH, VB); me.rail = straight(SOUTH); put(w.lead, at(b.s - b.me[2] - 360, b.d + 20, b.y + b.me[1] + 9), SOUTH, VB, { guard: SAFE }); w.lead.rail = straight(SOUTH); show(w); post.cut(); const m0 = [...me.pos];
  film(t => { const k = smooth(clamp((t - .5) / (Tb + .8), 0, 1)), o = add(m0, mul(SOUTH, VB * t * (1 - .55 * k))), r = b.e0.map((v, i) => lerp(v, b.e1[i], k * k)), e = add(o, add(mul(SOUTH, r[0]), add(mul(WEST, r[1]), [0, r[2], 0]))), l = b.look[0].map((v, i) => lerp(v, b.look[1][i], k)), q = add(m0, add(mul(SOUTH, l[0]), add(mul(WEST, l[1]), [0, l[2], 0]))); return { p: e, f: norm(sub(q, e)), u: UP, fov: wideFov(lerp(...b.fov, k)), lo: 1 }; }, Tb + 2);
  t = n = 0; let hum = 0; while (t < Tb) { const dt = yield; t += dt; V3.black = ss(Tb - .6, Tb - .05, t); while (n < K.length && t > K[n][0]) say(K[n++][1], { keep: 6 }); if (!hum && n === K.length && t > Tb - 2.9 && !COMM.busy()) { hum = 1; P.sing = 1; P.quiet = 0; HUMMER.S.vol = 1; HUMMER.go(0); } }
  FOLEY.wind(0); V3.black = 1; V3.shot = null; VAPOR.off(); for (const B of w.b) { B.unseen = 1; B.rail = null; } for (const o of [me, w.lead]) { o.rail = null; o.air = null; }
}

/* ---------- 임무 8 ---------- */
const N8 = {
  me: 'f4d', foe: 'mig19s', types: ['mig21'], realm: ID, vox: INTERCOM.packs, reins: 6.5, free: false, nodive: true,
  cast(w) { sooty(0); kitNow.b52 ||= heavyKit('b52'); kits.b52 = Promise.resolve(kitNow.b52); w.lead = WAR.join(w, 'f4d', 0, { guard: SAFE }); w.b = SPOT.map(() => WAR.join(w, 'b52', 0, { guard: SAFE })); w.g = [w.foe, WAR.join(w, 'mig19s', 1), WAR.join(w, 'mig19s', 1)]; w.h = [WAR.join(w, 'mig21', 1), WAR.join(w, 'mig21', 1)]; },
  parts: [function* (w, P) {
    const me = w.me, again = P.same, got = {}, once = k => got[k] ? 0 : got[k] = 1, sung = again && X.sung; VAPOR.off(); Object.assign(X, { t: 0, n: 0, hits: 0, hops: 0, came: 0, back: 0, hid: 0, in: 0, white: 0, blue: 0, song: sung ? 1 : 0, sung: sung ? 1 : 0, songT: 0, left: TOP, hug: null, cur: null, idle: 0, trk: undefined, turn: 0, dry: 0, over: 0, hot: 0, say2: 0, passed: 0, sootT: 0, late: 0, eng: -99, away: 0, awayT: undefined, busyT: -99, kind: Math.min(2, again || 0), goneT: 0, slow: 0 }); VB = PACE; w.free_ = tidy; window.ENDED = '';
    for (const o of [...w.g, ...w.h]) { WAR.park(o); o.q = null; o.sly = 0; } const load = () => { station(w); const B = w.b[0]; put(me, rope(B, 1350, 0, 0, 150), F0, VB + 6); put(w.lead, rope(B, 900, 0, -420, 260), F0, VB + 2, { guard: SAFE }); w.lead.rail = form(B, [-420, 260, 900], { g: 4 }); w.lead.dim = 1; VAPOR.on(w.lead, 'f4'); VAPOR.lay(w.lead, 3000); VAPOR.on(me, 'f4'); VAPOR.lay(me, 2600); trails = {}; paths = {}; show(w); moveCamera(0, true); post.cut(); };
    P.paint = () => { if (X.laid) X.laid = 0; else VAPOR.step(); VAPOR.draw(); }; P.mute = 1; P.quiet = 1; P.sing = 0; P.hushed = 1; V3.tags = [];
    if (again) { load(); Object.assign(V3, { black: 0, lift: 1 }); } else { yield* RISE.go(w, P, { title: { no: '임무 8', name: '규정집 7조', when: '1976년 8월 21일 아침, 서해' }, score: 0, place: load, say: [[.5, 'a1'], [6.9, 'a2'], [9.5, 'a3']].map(([t, id]) => [t, { who: SAY[id][0], s: SAY[id][1] }]), join: { T: 6.4, cam: [[27, 16, -3.4], [10, 21, 1.0], [-24, 9, 4.8]], fov: [31, 36, 45], lead: -2.5 }, place_: { T: FLANK, in() { load(); FOLEY.wind(.06, .5); flank(w); }, out() { FOLEY.wind(0); } } }); me.rail = null; me.air = null; }
    const late = () => { X.late++; X.say2 = 1; say('m1', { cut: 1, keep: 2 }); say('m2', { keep: 3 }); };
    TOUR2.sortie(w, P, on => { STOOP.take(w, { ward: w.b[0], on, home: F0, high: ALT + 900, far: 3000, hunt: 1e9, wait: 1e9, prey: [1e9, 1e9] }); STOOP.S.hold = 1; P.think = STOOP.fly; P.shaken = STOOP.shaken; return dt => {}; }, {}, {
      cut: () => { }, shout: x => { if (!X.song) return late(); say(x.n === 1 || X.shout_ ? ['L', `${x.s}! 꺾어요!`] : 'into', { cut: 1, keep: 1.2 }); X.shout_ = 1; }, still: () => { if (X.song) say('into', { keep: .8 }); },
      clear: () => { if (!X.song && X.say2) { X.say2 = 0; say('m3', { keep: 3 }); if (once('m4')) say('m4', { keep: 6 }); } }, early: () => { TOUR2.T.early++; if (X.song) say('e' + Math.min(TOUR2.T.early, 3), { cut: 1, keep: 2 }); }, smoke: () => { }, trick: () => { }, lost: () => { }, leak: () => { }
    }, (o, how) => { VAPOR.cut(o); if (how !== 'mine') return; X.n++; say(X.song ? 'n' + Math.min(15, X.n) : 'k' + Math.min(4, X.n), { cut: 1, keep: 1.5 }); });
    VAPOR.S.keep = 1; P.sing = X.song; P.quiet = X.song ? 0 : 1; P.hushed = X.song ? 0 : 1; P.near = 190; P.mute = 0; P.hold = null; V3.tags = [TOUR2.tagOf(w.lead)]; const base = P.track; P.track = (o, t, s) => trail(w, o, t, s, base);
    const step = P.each; P.each = dt => { X.t += dt; VAPOR.step(); X.laid = 1; X.left = Math.max(0, leftOf(w.b[0].pos)); for (const T of VAPOR.S.L) if (T.live && leftOf(T.o.pos) < DRY) VAPOR.cut(T.o); step(dt); for (const B of w.b) if (B.q.hits < HOLD) B.hp = 100; haunt(w, P, dt, once); prowl(w, P, dt); X.cur = prey(w); if (X.cur && w.foe !== X.cur && (P.off(w.foe) || w.g.includes(w.foe) && !bold(w.foe) || w.h.includes(w.foe) && w.foe.q?.leg === 'wait') && !LOOKOUT.busy) setFoe(w, X.cur, 1); hug(w, dt); drive(w, P, dt); seeker(w, dt, once); stinger(w, dt); burning(w, dt); stray(w, dt); wait_(w, dt); }; P.over = () => gauge(w);
    const story = plot(w, P); story.next(0); let on = 1;
    while (true) {
      const dt = yield; if (!COMM.S.goal && X.t > (again ? .5 : 9)) COMM.goal('폭격기 셋을 선까지 데려다준다'); if (on && story.next(dt).done) on = 0;
      const B = w.b.find(B => B.q.hits >= HOLD); if (B) { say('bx', { cut: 1, keep: 3 }); B.tough = 0; B.ward = 1; B.hp = 0; B.why = 'fire'; VAPOR.cut(B); window.ENDED = 'ward'; WAR.fail('폭격기가 떨어졌다', null, { tip: '줄 속에서 올라오는 놈부터 쫓는다', cam: TOUR2.fallCam(B, 560, 150) }); while (true) yield; }
      if (X.over) break;
    }
    window.ENDED = 'clear'; X.turn = X.t; for (const o of ghosts(w)) if (bold(o)) go(o, 'out', { out: o.q.side }); yield* TOUR2.won(w, P); yield* wait(3.0); yield* away(w, P); yield* TOUR2.report(w, P, 108);
  }]
};
/* 이 높이에서는 엔진 여덟 개의 그을음이 까만 철사처럼 보인다. 하얀 줄만 남긴다 */
let soot8 = null; const sooty = on => { const L = LOOK.b52; soot8 ??= L.smoke; L.smoke = on ? soot8 : 0; };
function tidy() { VAPOR.off(); FOLEY.wind(0); sooty(1); }
/* 여는 그림。앞에서 만난 폭격기가 옆을 지나가고、뒤에 남은 줄밖에 안 보이게 된다 */
const FLANK = 6.3;
function flank(w) { film(t => { const B = w.b[0], v = vis(B).pos || B.pos, k = clamp(t / FLANK, 0, 1), e = add(v, add(mul(F0, lerp(76, -118, k)), add(mul(R0, lerp(50, 41, k)), [0, lerp(-7, 9, k), 0]))), a = add(v, add(mul(F0, lerp(-4, -420, smooth(clamp(k * 1.15 - .1, 0, 1)))), add(mul(R0, lerp(0, 26, k)), [0, lerp(1, -4, k), 0]))); return { p: e, f: norm(sub(a, e)), u: UP, fov: wideFov(lerp(50, 42, k)), lo: 1 }; }, FLANK + .6); }

DOOR.OWN[108] = { cap: '그날 오후, 대구 격납고. 바퀴 덮개 안쪽', say: [['M', '다시 부릅니까?'], ['L', '규정집 7조예요.'], ['M', '7조에 노래가 있습니까?'], ['L', '하지 말라는 말은 없어요.']] };
TOUR2.TIP[108] = '꺾어서 줄 속으로 들어가면 못 보고 지나간다';
TOUR2.add(108, {
  at: ['임무 8', '1976년 8월, 서해', '규정집 7조'], text: { air8: SAY.air8, feather8: SAY.feather8 }, line: [{ shots: ['tree8'] }, { fly: N8 }, DOOR.line(108, ['fact108'])],
  paper: { date: '1976년 8월 21일', air: 'air8', num: n => `모두 ${TOUR2.TIMES[Math.min(15, n)]} 줄입니다.`, joke: 'feather8', solo: 1, note: '후방석이 경보를 울림. 음정 양호.', dare: () => ['폭격기 한 발도 안 맞게 하기', X.hits ? `${X.hits}번 맞음` : '해냄', !X.hits], log: () => { const n = TOUR2.sumOf(), T = TOUR2.T, a = T.got.mig19s || 0, m = T.got.mig21 || 0; return { n, word: '격추', unit: '대', kill: [a ? `미그-19 ${a}대` : '', m ? `미그-21 ${m}대` : ''].filter(Boolean).join(', '), ammo: T.fox ? `미사일 ${T.fox}발` : '' }; } },
  fact: '1976년 8월 21일 아침 7시, 판문점에서 미루나무를 베는 동안 괌에서 온 B-52 세 대가 우리 하늘에 떠 있었다. 나무를 베는 데 42분이 걸렸다.'
});
return { N8, X, SAY, VIEW_, SKY_, SET, LAST, lane, rope, near, behind, leftOf, sideOf, sneak, hunter, loose, lose, GHOST, PASS, PERCH, END };
})(s => say(s, GOLD, 1.8), once);
