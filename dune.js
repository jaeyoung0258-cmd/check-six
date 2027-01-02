'use strict';
/* ==================================================================
   2편(1970年代)の任務7。1973年 10月の 사막。바다에서 건진 미그 안에 있던 수첩의 첫 장이다。두더지의 미그-21을 직접 몬다
     팬텀은 둘이 탄다。뒤에 앉은 사람이 늘 돌아보지만、밑은 못 본다。배가 보이는 자리로 들어가면 모르고、등이 보이는 자리에 있으면 들킨다(sees)
     다친 팬텀 하나를 둘이 지키며 바다를 건너 집으로 간다。다친 놈은 비행장 앞바다를 돌며 기름을 버리고、그다음에 내린다。먼저 둘을 떨어뜨리든、다친 놈부터 잡든、마지막에 남은 한 대는 늘 집으로 달아나 내려야 한다
     실은 것은 기관포 200발과 R-3S 두 발、기름은 팬텀의 절반도 안 된다
   길은 이 파일의 LEG、자유롭게 싸울 때의 머리는 bandit.js、나는 힘은 flyer.js 와 sim.js
   ================================================================== */
const DUNE = ((hint, ask) => {      // hint 화면 위의 한 줄  ask 누른 단추(input.js 의 once)
const { wait, till, put, from, far, dirOf, form } = WAR, { hush, film, show, ease, SAFE } = TOUR2, D2 = PI / 180, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
const ID = 'des73', FAR = 'far73', SUN = [247, 15], HOT = (([a, e]) => [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)])(SUN.map(v => v * D2));

/* ---------- 땅 ---------- */
REALM.WHERE[ID] = { land: 'des', sea: 'des_oct', lit: 'dusk73', sun: SUN, snow: 0, exp: .92, wx: 'clear', fine: [7540, -2720, 1000], unit: .05 };
REALM.STRIP[ID] = [-6640, 3560, 55, 4, 23]; REALM.STRIP[FAR] = [7540, -2720, 145, 4, 23];
BASE.PLAN[ID] = { plane: 'mig21', L: [['hut', -260, 84, 0], ['hut', -232, 86, 8], ['tent', -196, 72, 0], ['tent', -180, 72, 0], ['tower', -140, 58, 0], ['revet', -330, 62, -90], ['plane', -330, 61, -90], ['revet', -360, 62, -90], ['plane', -360, 61, -90], ['tanker', -214, 50, 178], ['truck', -226, 50, 182], ['drums', -168, 48, 0], ['crates', -158, 46, 60], ['sock', -60, 36, 200], ['tent', -210, -70, 0], ['truck', -240, -46, 0], ['revet', -420, -60, 90], ['plane', -420, -59, 90]] };
BASE.PLAN[FAR] = { plane: 'f4e', L: [['hangar', 120, 118, -90], ['hangar', 164, 118, -90], ['hut', 60, 92, 0], ['hut', 84, 92, 0], ['tower', 20, 66, 0], ['plane', 190, 62, -70], ['plane', 212, 62, -70], ['plane', 234, 62, -70], ['revet', 300, 64, -90], ['plane', 300, 63, -90], ['tanker', 176, 48, 178], ['truck', 40, 50, 0], ['sock', -40, 40, 200], ['drums', 60, 52, 0]] };
/* 두 번째 비행장의 땅도 고른다。realm.js 는 그 임무의 활주로 하나만 고르므로、읽은 뒤에 한 번 더 */
{ const L0 = REALM.load; REALM.load = async id => { const K = await L0(id); if (id === ID && !K.flat_) { K.flat_ = 1; level(K.H, REALM.STRIP[FAR]); } return K; }; }
function level(H, [x0, z0, az, , w]) {
  const N = Math.round(Math.sqrt(H.length)), C = 20, f = dirOf(az), L = []; let n = 0, h0 = 0, hs = 0, s2 = 0; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (j + .5 - N / 2) * C - x0, z = (i + .5 - N / 2) * C - z0; if (Math.abs(x) > 1100 || Math.abs(z) > 1100) continue; const s = x * f[0] + z * f[2], d = -x * f[2] + z * f[0], o = Math.max(Math.abs(s) - REALM.LONG - 60, Math.abs(d) - 150); if (o < 150) L.push([i * N + j, s, 1 - Math.max(0, o / 150)]); if (Math.abs(s) < REALM.LONG && Math.abs(d) < 110) { n++; h0 += H[i * N + j]; hs += H[i * N + j] * s; s2 += s * s; } }
  for (const [i, s, k] of L) H[i] += (Math.max(2.2, h0 / n + hs / s2 * s) - H[i]) * smooth(Math.min(1, k));
}
/* 콘크리트 활주로 둘레는 풀밭으로 칠해진다。모래벌판에서는 그 땅의 모래를 그대로 쓴다(uPadK.x 가 5) */
{ const show0 = REALM.show, G0 = 'else G=mix(vec3(.086,.082,.036)'; REALM.show = id => { const K = show0(id), m = id === ID && K.world.parts.ma; if (m && !K.dry_) { K.dry_ = 1; if (m.fragmentShader.includes(G0)) { m.fragmentShader = m.fragmentShader.replace(G0, 'else if(K_>4.5) G=A*(.80+.22*m2.a+.16*m3.a)*mix(vec3(1.),vec3(.90,.86,.80),smoothstep(.35,.7,n3.a*.6+m1.a*.4)); ' + G0); m.needsUpdate = true; } K.world.shared.uPadK.value.x = 5; } return K; }; }
/* 활주로의 칠은 한 군데만 그려진다。가까운 쪽으로 옮긴다 */
function runway(id) { const U = REALM.S.now?.world.shared, q = REALM.STRIP[id]; if (!U?.uPad || X.pad === id) return; X.pad = id; const a = q[2] * D2; U.uPad.value.set(q[0], q[1], Math.sin(a), -Math.cos(a)); U.uPadK.value.set(5, REALM.LONG, q[4], 0); BASE.on(id); }

/* ---------- 말 ---------- */
Object.assign(LINES.WHO, { D: ['두더지', '#ecc79a'], H: ['후배', '#cfe6c4'], Z: ['비행장', '#d8e6d2'] });
const SAY = {
  r1: ['H', '활주로 끝이 날아갔습니다!'], r2: ['D', '반이면 뜬다.'], r3: ['Z', '한 놈 맞혔다!'], r4: ['H', '미사일이 두 발뿐입니다.'], r5: ['D', '하나는 빗나간다. 나머지로 맞혀라.'],
  a1: ['D', '연기부터 찾아. 팬텀은 연기가 난다.'], a2: ['H', '위에 둘 더 있습니다!'], a3: ['H', '뒤에 둘! 꺾으십시오!'], a4: ['H', '지나갔습니다!'], a5: ['D', '다친 놈을 데리고 가는군.'],
  c1: ['D', '다친 놈은 놔둬라. 저놈이 살아 있으면 둘이 못 떠난다.'], b1: ['D', '지키는 놈부터, 밑에서 붙는다.'], b2: ['H', '왜 밑입니까?'], b3: ['D', '팬텀은 둘이 탄다. 뒤에 앉은 놈이 늘 돌아봐.'], b4: ['D', '밑은 못 본다.'],
  s1: ['H', '돌아봅니다! 더 밑으로!'], s2: ['H', '들켰습니다!'], s3: ['H', '또 들켰습니다!'], ok: ['D', '모른다. 그대로.'], v1: ['H', '뒤집습니다!'], v2: ['D', '밑을 보려는 거다. 땅에 붙어.'], v3: ['D', '됐다. 올라가서 쏴.'],
  sand: ['D', '모래가 뒤에 있으면 안 잡힌다. 밑에서 쏴.'], miss: ['D', '하나는 빗나간다고 했다.'], miss2: ['D', '이제 기관포다.'], dry: ['H', '두 발 다 나갔습니다!'],
  k1: ['H', '하나! 적겠습니다!'], k1b: ['D', '내려가서 적어라.'], k2: ['H', '둘!'], k2d: ['D', '둘.'], k3: ['D', '셋. 다 잡았다.'],
  t1: ['H', '뒤에 붙었습니다!'], t2: ['D', '크게 돌아라. 내가 간다.'], t3: ['H', '아직 뒤에 있습니다!'], t4: ['H', '떨어졌습니다. 살았습니다.'], t5: ['H', '맞았습니다! 먼저 갑니다!'], t6: ['D', '가라. 혼자 한다.'],
  o1: ['H', '돌아갈 기름만 남았습니다.'], o2: ['D', '너는 돌아가라.'], o3: ['D', '저놈은 내려야 한다.'], o4: ['D', '내릴 때는 못 도망간다.'],
  u1: ['H', '한 놈이 내리려고 합니다!'], u2: ['Z', '한 놈이 내리려고 한다!'], f1: ['D', '기름을 버린다. 곧 내린다.'], f2: ['D', '바퀴 내렸다.'], f3: ['D', '지금이다.'], g1: ['D', '높으면 대공포가 쏜다. 물에 붙어.'],
  tail: ['H', '중대장 동지, 뒤에!'], tail2: ['H', '아직 뒤입니다!'], off: ['H', '떨어졌습니다!'], z1: ['Z', '뒤에 하나 붙었다!'], z2: ['Z', '아직 뒤에 있다!'], hit: ['D', '맞았다. 아직 난다.'], bingo: ['D', '돌아갈 기름이다. 빨리 끝낸다.'], low: ['D', '기름이 없다.'], run: ['D', '도망간다. 집으로 간다.'],
  n1: ['Y', '두더지라고 불렀다며.'], n2: ['L', '밑에서 나왔으니까요.'], n3: ['Y', '건진 미그 안에 있었다. 말리는 데 반년 걸렸다.'], n4: ['L', '1973년 10월, 사막.'], n5: ['L', '하나. 팬텀은 둘이 탄다. 밑은 못 본다.'], n6: ['L', '이걸 누가 가르쳤대요?'], n7: ['Y', '그놈이다.'],
  p1: ['L', '셋째는 찢어졌는데요.'], p2: ['Y', '두 개면 됐지.'],
  e1: ['Z', '우리는 여기 온 적이 없다. 알았으면 두 번 눌러.'], e1b: ['Z', '두 번 눌러.'], e2: ['H', '그럼 수첩에는 뭐라고 적습니까?'], e3: ['D', '배운 것만 적어라.']
};
const X = {}, V3 = WAR.S, say = (id, o) => TOUR2.say(SAY[id] || id, o), up_ = o => o.alive && !o.sunk;

/* ---------- 팬텀이 가는 길 ---------- */
const AZ0 = 55, F0 = dirOf(AZ0), R0 = cross(F0, UP), BASE_ = [-6640, 0, 3560], AZ1 = 145, F1 = dirOf(AZ1), R1 = cross(F1, UP), END = [7540 - F1[0] * 600, 0, -2720 - F1[2] * 600], T0 = add(END, mul(F1, -5700));      // END 바퀴가 닿는 자리  T0 마지막 직선이 시작하는 곳
const RING = { c: add(T0, mul(R1, 1700)), r: 1700, y: 520 }, WAY = [[-1700, 830, -2500], [-2500, 860, -5000], [-500, 780, -7200]];      // 해안의 우리 고사포를 피해、모래벌판을 북으로 돌아서 바다를 건넌다
const lane = p => { const d = [p[0] - END[0], 0, p[2] - END[2]]; return [-dot(d, F1), dot(d, R1)]; };      // [닿는 자리까지 남은 거리, 오른쪽으로 벗어난 거리]
/* 집까지 남은 거리。위의 줄에 그린다 */
function togo(o) { const q = o.q; if (q.leg === 'in' || q.leg === 'roll') return Math.max(0, lane(o.pos)[0]); const J = q.leg === 'way' || q.leg === 'pull' ? WAY.slice(q.i || 0).map(k => [k[0], 0, k[2]]) : []; let p = [o.pos[0], 0, o.pos[2]], s = 0; for (const k of [...J, T0]) { s += Math.hypot(k[0] - p[0], k[2] - p[2]); p = k; } return s + 5700; }
const go = (o, leg, more) => { Object.assign(o.q, { leg, t: 0 }, more); if (!o.rail && leg !== 'hunt') o.rail = rail_(o); return o; };
const fly_ = (o, D, V, dt, q) => FLYER.pilot(o, norm(D), V, dt, q), near0 = (p, a) => Math.hypot(p[0] - a[0], p[2] - a[2]);
const LOOK = 3.2;      // 뒤집고 있는 시간
const LEG = {
  /* 우리 활주로를 쏘고、땅에 붙어 빠져나간다。모래가 뒤에 있어 미사일이 안 잡힌다。맞은 뒤에는 느려지고、지키는 둘이 붙으면 높이를 얻는다 */
  pull(o, w, dt) { const t = o.q.t, g_ = Math.max(o.ground, groundAt(o.pos[0] + o.f[0] * 420, o.pos[2] + o.f[2] * 420)); fly_(o, add(dirOf(42 + 9 * Math.sin(t * .9)), [0, clamp((g_ + 62 + 300 * ss(4, 7, t) - o.pos[1]) / 260, -.16, .20), 0]), t < 2 ? 252 : lerp(252, 178, ss(2, 9, t)), dt, { g: 4.5, p: 2, k: 1.4, down: -12 }); o.thr = t < 2 ? 1 : .8; if (t > 6) go(o, 'way', { i: 0 }); },
  way(o, w, dt) { const q = o.q, k = WAY[q.i]; if (!k) return go(o, 'ring'); const d = sub(k, o.pos); if (near0(o.pos, k) < 600 || dot(horiz(o.f), [d[0], 0, d[2]]) < 300 && near0(o.pos, k) < 2600) { q.i++; return; } const h = Math.hypot(d[0], d[2]), j = dodge_(o, w); fly_(o, [d[0] / h + j[0], clamp((k[1] - o.pos[1]) / 500, -.16, .19), d[2] / h + j[2]], q.sound ? 236 : haste(o), dt, { g: j[3] ? 4.5 : 2.4, p: 1.4, k: .8 }); o.thr = q.sound ? .9 : .78; },
  /* 비행장 앞바다를 오른쪽으로 돌며 기름을 버린다 */
  ring(o, w, dt) { const q = o.q, d = [o.pos[0] - RING.c[0], 0, o.pos[2] - RING.c[2]], D = Math.hypot(d[0], d[2]) || 1, u = mul(d, 1 / D), a = cross(UP, mul(u, -1)), j = dodge_(o, w); fly_(o, add(add(a, mul(u, -clamp((D - RING.r) / 500, -.9, .9))), [j[0] * .6, clamp((RING.y - o.pos[1]) / 700, -.14, .12), j[2] * .6]), 154, dt, { g: 3, p: 1.4, k: 1.1 }); o.thr = .74; q.dump = D < RING.r * 1.5 ? 1 : 0; if (X.may) go(o, lane(o.pos)[0] > 3800 && Math.abs(lane(o.pos)[1]) < 2600 ? 'in' : 'far'); },
  /* 집으로。활주로 방향으로 들어가게 조금 먼 쪽을 겨눈다。아무도 안 쫓아오면 기름을 아껴 천천히 간다(떼어 놓은 사람이 따라잡을 틈) */
  far(o, w, dt) {
    const q = o.q, h0 = near0(o.pos, T0), [s, x] = lane(o.pos), d = sub(add(add(T0, mul(F1, -clamp(h0 * .45, 0, 2400))), [0, 420, 0]), o.pos), h = Math.hypot(d[0], d[2]), j = dodge_(o, w), r = far(o, w.me); if (h0 < 500 || s > 4200 && Math.abs(x) < 900 && between(horiz(o.f), F1) < 1) return go(o, 'in');
    fly_(o, [d[0] / h + j[0], clamp(d[1] / h, -.2, .12), d[2] / h + j[2]], q.sound ? Math.min(lerp(168, 262, ss(500, 2600, h0)), lerp(262, 200, ss(2200, 4800, r))) : Math.max(176, haste(o)), dt, { g: j[3] ? 5 : 3.4, p: 1.8, k: 1.2, up: 14, down: -14, floor: 60 }); o.thr = q.sound && r < 2600 && h0 > 2600 ? 1 : .8;
  },
  /* 마지막 직선。내려가며 느려진다。바퀴는 3.4km 앞에서 */
  in(o, w, dt) {
    const q = o.q, [s, d] = lane(o.pos), y = Math.min(480, groundAt(END[0], END[2]) + 2.4 + Math.max(0, s + 150) * .052), over = o.u[1] < .12, sunk = o.pos[1] < y - 45, near_ = !sunk && s > 3500 && Math.abs(d) < 700 && far(o, w.me) < 2200 ? 20 * Math.sin(w.t + q.ph) : 0, dir = over ? horiz(o.f) : dirOf(AZ1 - clamp(d / 14, -48, 48) + near_), V = lerp(98, 165, ss(0, 4800, s)), e = over ? .06 : clamp((y + (s < 0 ? -1 : 0) - o.pos[1]) / 420, -.13, sunk ? .16 : .05); q.dump = 0; q.gear = Math.min(1, (q.gear || 0) + (s < 3500 ? dt / 4.2 : 0)); fly_(o, [dir[0], e, dir[2]], V, dt, { g: near_ ? 3.6 : 2.4, p: near_ || over ? 2 : 1.1, k: 1.1, up: 5, down: -7, floor: s > 1500 ? 40 : 0 }); o.nose = norm(mad(o.f, o.u, .03 + .10 * ss(120, 82, o.V))); o.thr = .7;
    if (s < -40 && o.pos[1] - o.ground < 3.4) { go(o, 'roll'); o.f = F1; }
  },
  roll(o, w, dt) { o.V = Math.max(8, o.V - 7 * dt); o.f = o.nose = F1; o.u = o.cu = UP; o.pos = mad(o.pos, F1, o.V * dt); o.ground = groundAt(o.pos[0], o.pos[2]); o.pos[1] = o.ground + BASE.GEAR.f4e.h; o.n = 1; o.thr = .2; o.q.gear = 1; if (!o.q.tap) { o.q.tap = 1; X.landed = o; snd('tink', { v: .5, rate: .5 }); for (let i = 0; i < 10; i++) bit({ p: add(o.pos, [rand(-3, 3), -1.8, rand(-3, 3)]), v: add(mul(F1, 20), [rand(-4, 4), rand(1, 4), rand(-4, 4)]), r: .8, grow: 5, life: 1.4, col: [.5, .45, .38], a: .4, drag: 1.4 }); } },
  /* 지키던 둘이 뒤 위에서 내려꽂는다。한 번 쏘고 앞으로 지나가、땅에 붙어 멀어진 뒤 다친 놈에게 올라간다 */
  dive(o, w, dt) {
    const q = o.q, T = q.of, r = far(o, T), P = add(T.pos, add(mul(T.f, T.V * r / 980), [0, 7 + r * .010, 0])), d = sub(P, o.pos); fly_(o, d, 322, dt, { g: 5, p: 2.4, k: 1.7, up: 22 }); o.thr = 1; const a = between(o.nose, norm(d)); o.trigger = r < 900 && r > 210 && a < .06; if (r < 200 || q.t > 11 || dot(sub(T.pos, o.pos), T.f) < 40) { o.trigger = false; go(o, 'past', { side: rand(0, 1) < .5 ? -1 : 1, aim: horiz(T.f) }); if (T === w.me) { view.shake = Math.max(view.shake, .7); snd('whoosh', { v: .9, rate: .8 }); } X.past = (X.past || 0) + 1; }
  },
  past(o, w, dt) {
    const q = o.q, L = X.limp; if (!up_(L)) return next_(w, o); const g_ = Math.max(o.ground, groundAt(o.pos[0] + o.f[0] * 480, o.pos[2] + o.f[2] * 480)), d = sub(add(L.pos, mul(L.f, L.V * 3)), o.pos), h = Math.hypot(d[0], d[2]), a = q.t < 1.6 ? q.aim : [d[0] / h, 0, d[2] / h], r = cross(a, UP);
    fly_(o, add(a, add(mul(r, .10 * (q.i_ === 1 ? 1 : -1)), [0, clamp((g_ + 58 - o.pos[1]) / 250, -.14, .15), 0])), 345, dt, { g: 5, p: 2.4, k: 1.4, up: 24 }); o.thr = 1; if (h < 2400 || q.t > 30) go(o, 'ward');
  },
  /* 미사일이 오는 것을 본 놈은 세게 꺾는다。R-3S 는 세게 꺾는 상대를 못 따라간다 */
  brk(o, w, dt) { const q = o.q, f = horiz(o.f); q.s_ ||= (v => Math.abs(v) > 60 ? Math.sign(v) : Math.random() < .5 ? -1 : 1)(dot(sub(w.me.pos, o.pos), cross(f, UP))); fly_(o, add(mul(cross(f, UP), q.s_ * 1.3), add(mul(f, .5), [0, clamp((o.ground + 420 - o.pos[1]) / 900, -.1, .4), 0])), Math.max(190, o.V), dt, { g: 6.8, p: 3.2, k: 2 }); o.thr = 1; if (q.back === 'hunt') { if (q.t > 3.6) { q.s_ = 0; loose_(w, o); q.pick = w.t + rand(18, 25); const b = o.b_ ||= BANDIT.brain(o); b.n = Math.max(1, b.n); b.see = .10; } } else if (q.t > 1.6 && !q.m?.live || q.t > 6) go(o, q.back, { m: null, s_: 0 }); },
  /* 다친 놈의 뒤 위를 좌우로 오가며 지킨다。기울일 때마다 밑이 잠깐 보이고、열 몇 초에 한 번은 아예 뒤집어서 밑을 본다(q.chk 그때) */
  ward(o, w, dt) {
    const L = X.limp, q = o.q; if (!up_(L)) { o.trigger = false; return next_(w, o); } const f = horiz(L.f), r = cross(f, UP), W = 2 * PI / 29, a = w.t * W + q.ph, P = add(L.pos, add(mul(f, (q.i_ === 1 ? -1240 : -520) - 60 * Math.sin(a * .5)), add(mul(r, 230 * Math.sin(a)), [0, 110 + 25 * Math.sin(a * .7 + q.ph), 0]))), v = add(mul(f, L.V), mul(r, 230 * W * Math.cos(a))), e = sub(P, o.pos), D = len(e), lim = D > 900 ? 92 : 40, k = Math.min(.22, lim / Math.max(1, D)), G = add(v, mul(e, k)), V = clamp(len(G), 150, 330); G[1] = clamp(G[1], -.13 * V, .20 * V); const roll = w.t > q.chk && w.t < q.chk + LOOK ? (q.i_ === 1 ? 1 : -1) * 2.9 : null; fly_(o, G, V, dt, { g: D > 900 ? 4.4 : 3, p: roll === null ? 1.6 : 3.6, k: D > 900 ? 1.2 : 1, up: 16, roll }); o.thr = D > 900 ? 1 : .8;
  },
  /* 후배 뒤에 붙어 쫓는다。앞만 보느라 뒤를 안 본다 */
  tail(o, w, dt) {
    const j = w.lead, q = o.q; if (!up_(j) || X.jr.gone) { o.trigger = false; return loose_(w, o); } const r = far(o, j), P = add(j.pos, mul(j.f, j.V * Math.min(1.4, r / 900) * .55 - 60)), d = sub(P, o.pos), V = j.V + clamp((r - 430) / 7, -24, 80), on = between(o.nose, norm(sub(j.pos, o.pos))) < .10; fly_(o, d, V, dt, { g: 6, p: 2.3, k: 1.6, up: 16 }); o.thr = r > 600 ? 1 : .86;
    q.gun = (q.gun || 0) - dt; if (q.gun < -1.5) q.gun = .75; o.trigger = r < 760 && on && q.gun > 0; if (r < 1250 && on && !X.jr.on) { X.jr.on = 1; X.jr.t = 0; }
  }
};
const rail_ = o => ({ get k() { return o.q.leg === 'in' || o.q.leg === 'roll' ? 'sink' : 'own'; }, fly(o, w, dt) { if (!o.air) FLYER.take(o); LEG[o.q.leg](o, w, dt); } });
/* 지키던 놈이 떨어지면 다친 엔진까지 켜고 서두른다 */
function haste(o) { return X.n < 1 ? 168 : 232; }
/* 들킨 뒤 몇 초 동안은、달아나는 길에서 좌우로 튼다 */
function dodge_(o, w) { const q = o.q, t = w.t - (q.up ?? -99); if (t > 5.5 || q.gear > .2) return [0, 0, 0, 0]; const r = cross(horiz(o.f), UP), k = .75 * Math.sin(t * 1.7 + q.ph) * ss(5.5, 4, t); return [r[0] * k, 0, r[2] * k, 1]; }
/* 길을 버리고 자유롭게 싸운다(bandit.js) */
function loose(w, o) { const q = o.q; q.leg = 'hunt'; q.t = 0; q.see = 0; o.rail = null; o.air = null; o.trigger = false; Object.assign(o.ai, { mode: 'fight', t: 0, pickT: 0, plan: null }); const b = BANDIT.brain(o); b.spent = 0; b.rest = 0; }
/* 집으로 달아난다 */
function home_(w, o, sound) { free_b(o); o.air = null; o.q.pick = 0; go(o, 'far', { sound, up: w.t }); o.rail ||= rail_(o); }

/* ---------- 뒷자리의 눈 ---------- */
/* 1초에 차는 양。배 쪽은 날개와 몸통에 가려 못 본다。바로 뒤는 꼬리와 등줄기에 가려、조금 높아도 못 본다。해를 등지면 눈이 부셔 늦게 알아본다。땅에 붙어 있으면 모래에 묻혀 잘 안 보인다 */
function sees(o, me) { const q = o.q, d = sub(me.pos, o.pos), r = len(d) || 1, u = mul(d, 1 / r), up = dot(u, o.u), f = dot(u, o.f); q.blind = up < lerp(-.10, .17, ss(-.45, -.85, f)) || q.leg === 'tail' && f < .3; q.near = r; if (q.blind || r > 5200 || q.leg === 'ward' && q.t < 12) return 0; return .5 * Math.min(2, (700 / r) ** 1.15) * (between(u, HOT) < .62 ? .35 : 1) * (f < -.94 ? .6 : 1) * (o === X.limp ? .5 : 1) * (w_() > q.chk && w_() < q.chk + LOOK + .6 ? 1.7 : 1) * (me.pos[1] - me.ground < 175 ? .12 : 1); }
const w_ = () => fight.t;
function eyes(w, P, dt, once) {
  const me = w.me; let top = 0; X.slow = X.n < 1 && X.past > 0 && !w.a.some(o => up_(o) && /hunt|tail/.test(o.q.leg)); X.open = X.n > 1 || w.a.some(o => up_(o) && /hunt|tail|dive/.test(o.q.leg)) || !w.a.some(o => up_(o) && o.q.leg === 'ward'); for (const o of w.a) {
    const q = o.q; if (!up_(o) || !/ward|way|ring|pull/.test(q.leg)) { q.see = 0; continue; } const k = P.peace ? 0 : sees(o, me) + (me.firing && !q.blind && q.near < 1500 ? .9 : 0); q.look = k > 0 ? 1 : 0; if (X.open) { q.see = Math.max(0, (q.see || 0) - dt); continue; }
    q.see = clamp((q.see || 0) + (k > 0 ? k : -.15) * dt, 0, 1); top = Math.max(top, q.near < 2600 ? q.see : 0); if (q.see > .45 && q.near < 2600 && !COMM.busy() && w.t - (X.warnT ?? -99) > 12) { X.warnT = w.t; say('s1', { keep: 1 }); } if (q.see >= 1) { spotted(w, o); return; }
  }
  if (!X.open && top < .05 && X.calmT !== undefined && X.near < 1500 && w.t - X.calmT > 6 && !COMM.busy() && once('ok')) say('ok', { keep: 1 });
}
/* 지키는 둘이 번갈아 뒤집어서 밑을 본다 */
function roll_(w) {
  if (X.open) { X.chk = Math.max(X.chk, w.t + 5); return; } const me = w.me, L = w.a.filter(o => up_(o) && o.q.leg === 'ward'), now = L.find(o => w.t > o.q.chk && w.t < o.q.chk + LOOK); X.duck = now || w.t > X.chk - 1.7 ? 1 : 0;
  if (now) { X.was7 = now; return; } if (X.was7) { X.was7 = null; X.looked = (X.looked || 0) + 1; if (X.looked === 1 || X.looked === 3) say('v3', { cut: 1, keep: 2 }); }
  if (w.t > X.chk) { const o = L[(X.looked || 0) % L.length]; if (!o || far(o, me) > 3400 || far(o, X.limp) > 1800) { X.chk = w.t + 1.5; return; } o.q.chk = w.t; X.chk = w.t + LOOK + rand(8, 11); say('v1', { cut: 1, keep: 1 }); if (X.once('v2')) say('v2', { keep: 2 }); }
}
/* 본 놈이 짝에게 알린다。지키던 둘 가운데 가까운 하나가 덤벼든다 */
function spotted(w, o) { X.found++; say(X.found === 1 ? 's2' : 's3', { cut: 1, keep: 1 }); for (const p of w.a) if (p.q) p.q.see = 0; o.q.up = w.t; const p = o.q.leg === 'ward' ? o : w.a.filter(p => up_(p) && p.q.leg === 'ward').sort((a, b) => far(a, w.me) - far(b, w.me))[0]; if (p) { loose_(w, p); setFoe(w, p, 1); } }
/* 옆의 비행기가 터지면 모두 안다 */
function alarm(w, o) { for (const p of w.a) if (p !== o && up_(p) && p.q) { p.q.up = w.t; if (p.q.leg === 'ward') { p.q.wake = w.t + rand(.6, 1.6); } } }
/* 땅이 뒤에 있으면 뜨거운 모래에 묻혀 미사일이 못 잡는다。바다와 하늘은 차다 */
function sandy_(me, o) { const d = sub(o.pos, me.pos), r = len(d) || 1, u = mul(d, 1 / r); if (u[1] > .11) return 0; for (let s = 120; s < 5400; s += 180) { const p = mad(o.pos, u, s), g_ = groundAt(p[0], p[2]); if (g_ > 1.2 && p[1] < g_ + 20 + s * .075) return 1; if (p[1] < 0) return 0; } return 0; }

/* ---------- 땅에서 쏘는 기관포 ---------- */
const TUBE = { ours: [[-120, 60], [40, -64], [-300, -70]], theirs: [[-420, 90], [-60, -80], [240, 90], [-900, 30]], L: [], shots: [] };
function tubes(id, list) { const q = REALM.STRIP[id], f = dirOf(q[2]), r = cross(f, UP); for (const [s, d] of list) { const x = q[0] + f[0] * s + r[0] * d, z = q[1] + f[2] * s + r[2] * d; TUBE.L.push({ id, p: [x, Math.max(0, groundAt(x, z)) + 2.2, z], a: f, w: rand(0, 1), on: 0, t: 0 }); } }
function shoot(w, dt) {
  const me = w.me; for (const G of TUBE.L) {
    let T = null, s = .010; if (G.id === ID) T = X.t < 9 ? X.limp : null; else if (!w.play.peace && me.alive) { const h = me.pos[1] - me.ground, r = len(sub(me.pos, G.p)); if (r < 3300 && h > 120) { T = me; s = lerp(.030, .012, ss(120, 420, h)); X.shot = w.t; } }
    if (!T || !up_(T)) { G.on = 0; continue; } const d0 = sub(T.pos, G.p), r = len(d0), d = norm(sub(add(T.pos, mul(T.f, T.V * r / 760)), G.p)); G.a = norm(add(mul(G.a, 1 - Math.min(1, dt * 5)), mul(d, Math.min(1, dt * 5)))); G.w -= dt; if (G.w < 0) { G.on = G.on ? 0 : 1; G.w = G.on ? rand(.8, 1.6) : rand(.4, .9); } if (!G.on || r > 3600 || d[1] < .01) continue;
    G.t -= dt; while (G.t <= 0) { G.t += .085; const v = norm(add(G.a, [rand(-s, s), rand(-s, s), rand(-s, s)])); TUBE.shots.push({ p: mad(G.p, v, 3), v: mul(v, 820), t: 0, me: T === me }); if (TUBE.shots.length > 150) TUBE.shots.shift(); } G.hot = .05;
  }
  for (const b of TUBE.shots) { b.t += dt; const q = b.p; b.v = mul([b.v[0], b.v[1] - 9.8 * dt, b.v[2]], 1 - .2 * dt); b.p = mad(b.p, b.v, dt); if (b.me && !b.hit && me.alive) { const d = sub(me.pos, q), l = len(b.v) * dt, u = norm(b.v), s = clamp(dot(d, u), 0, l); if (len(sub(d, mul(u, s))) < 6.5) { b.hit = 1; b.t = 9; me.hp = Math.max(0, me.hp - 5); if (me.hp <= 0) me.why = 'flak'; } } } TUBE.shots = TUBE.shots.filter(b => b.t < 3.6);
}
function glow() { for (const b of TUBE.shots) { const d = len(sub(b.p, view.pos)), a = 1 - ss(2.2, 3.5, b.t); fx.streak(mad(b.p, b.v, -.05), b.p, Math.max(.16, d * .0032), 0, b.me ? [.25, 1, .35] : [.3, 1, .4], .95 * a); fx.streak(mad(b.p, b.v, -.02), b.p, Math.max(.07, d * .0015), 0, [.85, 1, .8], .9 * a); } for (const G of TUBE.L) if (G.hot > 0) { G.hot -= 1 / 60; const d = len(sub(G.p, view.pos)); fx.puff(G.p, .6 + d * .0022, 0, rand(0, 6), [1, .8, .5], .9, 1, 1); } }

/* ---------- 겉모습 ---------- */
Object.assign(BASE.GEAR, { f4e: { ...BASE.GEAR.f4d }, mig21: { h: 2.02, pit: 0, main: [[-.70, -.42, 1.02], [-.85, 1.36], .40, .20], tail: [[3.3, -.55], [3.75], .25, .18] } });
MISSILES.r3s_73 = { ...MISSILES.r3s_75, range: 1150, g: 9.5, slew: 9 };      // 낮은 데서 꼬리를 쫓을 때 닿는 거리
const PAINT = { map: null, was: null, coat: null };
/* 모래색으로 칠하고 표식을 지운 팬텀 */
async function dye() { const K = await needKit('f4e'); PAINT.map ||= await texture('planes/f4e_s73.webp', few ? 1024 : 0); if (K.skin.map !== PAINT.map) { PAINT.was = K.skin.map; PAINT.map.colorSpace = PAINT.was.colorSpace; PAINT.map.flipY = PAINT.was.flipY; PAINT.map.anisotropy = PAINT.was.anisotropy; PAINT.map.needsUpdate = true; K.skin.map = PAINT.map; } }
function bare() { const K = kitNow.f4e; if (K && PAINT.was && K.skin.map === PAINT.map) K.skin.map = PAINT.was; }
/* 바퀴를 내리고、기름을 버린다 */
function dress(w, dt) {
  for (const o of w.a) {
    const c = craft[o.slot], q = o.q; if (!c || !q) continue; const k = up_(o) || q.gear ? q.gear || 0 : 0; if (k > 0 && !c.legs7_) { c.legs7_ = BASE.folding('f4e'); c.root.add(c.legs7_); } if (c.legs7_) { c.legs7_.visible = k > 0; c.legs7_.fold(k); }
    o.smoke_ = q.hurt7 ? .55 : up_(o) && q.leg !== 'gone' ? .10 : undefined; if (q.dump && up_(o) && dt > 0) { q.dt_ = (q.dt_ || 0) + dt * (few ? 22 : 46); const v = vis(o), n = Math.min(8, q.dt_ | 0); q.dt_ -= n; for (let i = 0; i < n; i++) for (const s of [1, -1]) bit({ p: mad(local(v, [-4.4, -.6, s * 5.2]), o.f, -o.V * dt * i / n), v: mul(o.f, o.V * .05), r: .5, grow: 3.4, life: rand(2.2, 3.4), col: [.86, .80, .72], a: .20, drag: 1 }); }
  }
}
function tidy() { bare(); for (const k in craft) if (craft[k]?.legs7_) { craft[k].legs7_.removeFromParent(); craft[k].legs7_ = null; } TUBE.L = []; TUBE.shots = []; if (X.was) { LOADOUT.mig21 = X.was; X.was = null; } X.pad = ''; X.pl = null; PYRE.length = 0; if (REALM.S.now?.id === ID) { const U = REALM.S.now.world.shared, q = REALM.STRIP[ID], a = q[2] * D2; U.uPad.value.set(q[0], q[1], Math.sin(a), -Math.cos(a)); U.uPadK.value.set(5, REALM.LONG, q[4], 0); } WX.set('clear'); }

/* ---------- 몰기 ---------- */
/* 따라가기。들키지 않은 상대에게는、바로 겨누지 않고 뒤의 낮은 자리로 먼저 들어간다 */
function trail(w, P, me, t, s, base) {
  const q = t.q; if (!q || /hunt|dive|past/.test(q.leg)) return base(me, t, s); X.trk = X.t; const n = me.msl?.n > 0 && !X.sand, f = horiz(t.f); let D;
  if (/in|roll/.test(q.leg)) {      // 옆에서 덮치면 지나쳐 버린다。내리는 길의 뒤로 돌아 들어간다
    const k = ss(.35, .8, between(f, horiz(s.dir))), A = sub(mad(t.pos, f, k * (t.V * clamp(s.r / Math.max(me.V, 120), 0, 14) - 1000)), me.pos), h = Math.hypot(A[0], A[2]) || 1; D = s.r > 900 || k > .3 ? norm([A[0] / h, clamp((Math.max(me.ground + 92, s.r < 2200 ? t.pos[1] + 50 : 0) - me.pos[1]) / 500, -.25, .12), A[2] / h]) : s.a;
  } else if (X.open) D = s.r > (n ? 760 : 620) ? s.dir : s.a;
  else if (rising(w, me, t)) D = s.r > 560 ? s.dir : s.a; else { const A = mad(t.pos, f, -900), d = sub(A, me.pos), D0 = add([d[0], 0, d[2]], mul(f, dot(d, f) > 1500 ? 0 : t.V * 1.4)), h = Math.hypot(D0[0], D0[2]) || 1; D = [D0[0] / h, clamp((me.ground + 125 - me.pos[1]) / 300, -.34, .16), D0[2] / h]; }
  low_(me); return RIDGE.over(me, norm(D), 34);
}
/* 숨어 있다가 올라가도 되는 때 */
const rising = (w, me, t) => far(t, me) < 1500 && !X.duck && X.looked > 0 && w.t < X.chk - 2.6;
/* sim.js 의 따라가기는 상대가 높으면 땅에서 멀어지게 한다。낮게 숨어들 때는 그 셈을 비켜 간다。바로 뒤의 me.skim 에서 되돌린다 */
function low_(me) { if (X.g_ === undefined) { X.g_ = me.ground; me.ground -= 900; } }
/* 손을 떼고 있으면、다친 팬텀이 간 쪽으로 낮게 기운다 */
function drift(w, P, dt) {
  const me = w.me, t = w.foe; X.idle = Math.hypot(...JETS.S.stick) < .06 && X.t - (X.trk ?? -9) > .2 && !me.move ? (X.idle || 0) + dt : 0; const on = t?.q && up_(t), far_ = on && t.q.leg !== 'hunt' && far(t, me) > 2100; const land = on && /in|roll/.test(t.q.leg) && far(t, me) < 5200, back_ = on && X.open && t.q.leg !== 'hunt' ? between(me.f, horiz(sub(t.pos, me.pos))) : 0; me.bold = back_ > .7 && far(t, me) > 1200 ? 1 : 0;      // 등 뒤로 달아난 놈에게 돌아설 때는 있는 힘껏 꺾는다
   P.loaf = far_ || land || X.slow || !X.open ? 1 : 0; P.slam = land ? 14 : 0; P.cruise = t?.q?.leg === 'hunt' ? 0 : land ? clamp(t.V + Math.sqrt(11 * Math.max(0, far(t, me) - 520)), 154, 300) : X.open && !X.slow ? lerp(292, 226, ss(.7, 1.5, back_)) : clamp((up_(X.limp) ? X.limp.V : 168) + 14 + clamp(((on ? far(t, me) : 2500) - 950) * .045, -20, 62), 170, 228); if (on && !far_ && X.idle > .5 && !LOOKOUT.busy && between(me.f, norm(sub(t.pos, me.pos))) > .5) return ease(w, horiz(sub(t.pos, me.pos)), clamp((t.pos[1] - me.pos[1]) / 1500, -.12, .2), 4.4, dt); if (!far_ || X.idle < .3) return;
  const A = mad(t.pos, horiz(t.f), -700), d = sub(A, me.pos), y = clamp((me.ground + 125 - me.pos[1]) / 600, -.20, .14); ease(w, horiz(d), y, 3.2, dt);
}
/* 뒤에서 겨눌 때 울리는 경보。미그에는 뒤를 봐 줄 사람이 없다 */
function pip(v = 1) { if (!ac || !prefs.loud) return; const t = ac.currentTime + .01, a = gain(0, bus.sfx), b = filt('bandpass', 1350, 2.2, a), o = ac.createOscillator(); o.type = 'square'; o.frequency.value = 1180; o.connect(b); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.11 * v, t + .004); a.gain.setValueAtTime(.11 * v, t + .055); a.gain.linearRampToValueAtTime(0, t + .07); o.start(t); o.stop(t + .09); o.onended = () => a.disconnect(); }
function horn(dt) { if (!LOOKOUT.busy) { X.bp = 0; return; } X.bp = (X.bp || 0) - dt; if (X.bp <= 0) { X.bp = LOOKOUT.S.st === 'hush' ? .30 : .15; pip(LOOKOUT.S.st === 'hush' ? .7 : 1); } }

/* ---------- 후배 ---------- */
/* 쫓기는 동안은 한자리를 크게 돈다。안쪽으로 질러 들어가면 쫓는 놈의 꼬리가 나온다 */
function drag(w, j) {
  const f0 = horiz(j.f), r0 = cross(f0, UP), C = [-2900, 0, -2600], R = 2100, s = dot(sub(C, j.pos), r0) < 0 ? -1 : 1; let c = add(j.pos, mul(r0, R * s)); { const d = [c[0] - C[0], 0, c[2] - C[2]], D = Math.hypot(d[0], d[2]); if (D > 2400) c = add(C, mul(d, 2400 / D)); }
  return { k: 'own', fly(o, w, dt) { if (!o.air) FLYER.take(o); const d = [o.pos[0] - c[0], 0, o.pos[2] - c[2]], D = Math.hypot(d[0], d[2]) || 1, u = mul(d, 1 / D), a = cross(UP, mul(u, -s)); fly_(o, add(add(a, mul(u, -clamp((D - R) / 700, -.9, .9))), [0, clamp((Math.max(640, o.ground + 380) - o.pos[1]) / 800, -.14, .14), 0]), 226, dt, { g: 5, p: 1.9, k: 1.2 }); o.thr = .95; } };
}
const beside = w => form(w.me, [74, 16, 150], { g: 6 });
function junior(w, dt, once) {
  const j = w.lead, J = X.jr, T = w.a.find(o => up_(o) && o.q.leg === 'tail'); if (J.gone) { if (up_(j) && far(j, w.me) > 5200 && !WAR.VIEW.sees(j)) WAR.park(j); return; } J.t += dt;
  if (T) { if (!J.drag) { J.drag = 1; j.rail = drag(w, j); } if (J.on) { LOOKOUT.show(T, 3); if (!J.told) { J.told = 1; setFoe(w, T, 2.5); say('t1', { cut: 1, keep: 2 }); say('t2', { keep: 4 }); } if (T.trigger) J.hp -= dt * 9; if (J.hp < 55 && !COMM.busy() && once('t3')) say('t3', { keep: 1 }); if (J.hp <= 0) { J.gone = 1; j.smoke_ = .7; say('t5', { cut: 1, keep: 2 }); say('t6', { keep: 4 }); leave(w, j); loose_(w, T); } } } else if (J.drag) { J.drag = 0; j.rail = beside(w); if (J.on && !J.gone) { J.on = 0; if (X.n < 2) say('t4', { keep: 3 }); } }
}
function leave(w, j) { j.rail = WAR.head(o => { const d = sub(BASE_, o.pos), h = Math.hypot(d[0], d[2]); return [d[0] / h, clamp((o.ground + 260 - o.pos[1]) / 900, -.1, .1), d[2] / h]; }, 262, { g: 4.5 }); X.jr.gone = 1; V3.tags = []; }

/* ---------- 화면 ---------- */
/* 뜬 눈과 감은 눈。k 얼마나 들켰는가 */
function eye(x, y, open, k, a = 1) { const R = H < 480 ? 9 : 11; g.save(); g.translate(x, y); g.globalAlpha *= a; g.lineCap = g.lineJoin = 'round'; g.shadowColor = 'rgba(3,9,20,.75)'; g.shadowBlur = 5; g.strokeStyle = k > .5 ? '#ff6a52' : open ? '#ffd34d' : 'rgba(255,255,255,.85)'; g.lineWidth = 1.9; g.beginPath(); if (open) { g.moveTo(-R, 0); g.quadraticCurveTo(0, -R * 1.05, R, 0); g.quadraticCurveTo(0, R * 1.05, -R, 0); } else { g.moveTo(-R, -1); g.quadraticCurveTo(0, R * .9, R, -1); for (const s of [-.55, 0, .55]) { g.moveTo(s * R, R * (.44 - .28 * Math.abs(s))); g.lineTo(s * R * 1.35, R * (.95 - .25 * Math.abs(s))); } } g.stroke(); if (open) { g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(0, 0, R * .33, 0, 7); g.fill(); } if (k > .02) { g.lineWidth = 2.4; g.strokeStyle = '#ff6a52'; g.beginPath(); g.arc(0, 0, R * 1.55, -PI / 2, -PI / 2 + 2 * PI * k); g.stroke(); } g.restore(); }
/* 위에서 본 팬텀。작은 그림 */
const PLAN_ = [[0, -10], [1.2, -5], [1.6, -1], [7.6, 4.2], [7.6, 5.6], [1.9, 4.2], [1.6, 6.4], [3.8, 8.6], [3.8, 9.6], [0, 8.6]];
function plan(x, y, z, a, col) { g.save(); g.translate(x, y); g.rotate(a); g.scale(z, z); g.beginPath(); PLAN_.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](u, v)); [...PLAN_].reverse().forEach(([u, v]) => g.lineTo(-u, v)); g.closePath(); g.fillStyle = col; g.fill(); g.restore(); }
function over(w) {
  const a0 = clamp(1 - V3.black * 1.6, 0, 1), me = w.me; if (a0 <= 0 || V3.shot || w.play.peace) return; g.save(); g.globalAlpha *= a0;
  for (const o of w.a) { const q = o.q; if (!up_(o) || o.hide || q.leg === 'hunt' || q.leg === 'dive' || q.leg === 'past' || q.leg === 'roll') continue; const p = spot(vis(o).pos || o.pos), r = far(o, me); if (!p.on || p.x < 12 || p.x > W - 12 || p.y < 34 || p.y > H - 20 || r > 5200) continue; if (!X.open) eye(p.x, p.y - clamp(focal() * 15 / r, 12, 52) - 13, !q.blind, q.see || 0, ss(5200, 4200, r)); }
  /* 집까지 남은 길 */
  const low = H < 480, L = [...w.a].filter(o => up_(o) && /way|pull|ring|far|in/.test(o.q.leg)), x1 = W / 2 + (low ? 92 : 120), x0 = W / 2 - (low ? 92 : 120), y = low ? 46 : 64; if (L.length && !COMM.S.ban) { g.shadowColor = 'rgba(3,9,20,.7)'; g.shadowBlur = 5; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1 - 9, y); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1 - 6, y - 4); g.lineTo(x1 + 8, y - 4); g.moveTo(x1 - 6, y + 4); g.lineTo(x1 + 8, y + 4); g.stroke(); for (const o of L) { const k = clamp(1 - togo(o) / 19000, 0, 1); plan(lerp(x0, x1 - 12, k), y, low ? .74 : .9, PI / 2, o.q.gear > 0 ? '#ff6a52' : o.q.hurt7 ? '#ffb45a' : '#fff'); } }
  { const j = w.lead; if (X.jr.on && up_(j)) { const p = spot(vis(j).pos || j.pos); if (p.on) { const k = clamp(X.jr.hp / 100, 0, 1), y = p.y + 16; g.shadowBlur = 0; g.fillStyle = 'rgba(6,18,38,.55)'; g.fillRect(p.x - 20, y, 40, 4); g.fillStyle = k < .4 ? '#ff6a52' : '#cfe6c4'; g.fillRect(p.x - 20, y, 40 * k, 4); } else LOOKOUT.edge(j, '#cfe6c4', .9); } }
  { const t = w.foe; if (t?.q && up_(t) && !LOOKOUT.busy && !X.jr.on) LOOKOUT.edge(t, '#fff', .55); } g.restore();
}

/* ---------- 폭탄을 맞는 활주로 ---------- */
/* 먼저 온 놈이 마주 오며 활주로의 먼 쪽 절반에 떨어뜨리고、머리 위로 지나간다。뒤에 온 놈은 우리와 같은 쪽으로 낮게 지나가다가 고사포에 맞는다。연기를 끌고 가는 것이 그놈이다 */
const HOLES = [[.22, 790, -30], [.38, 700, 26], [.55, 610, -14], [.72, 520, 38]], PYRE = [], PASS = { T: 4.7, V: 262, by: 3.95, hit: 1.42 };
const dust = k => { const S_ = airU.uSunE.value, K = airU.uSkyE.value; return [.50, .39, .26].map((c, i) => c * k * (S_.getComponent(i) * .30 + K.getComponent(i) * .9)); };
function bang(p, k = 1) {
  GROUND.event({ k: 'crump', pos: p, K: { bomb: 1, dmg: 300 }, on: null, wet: false }); const n = few ? 8 : 18; for (let i = 0; i < n; i++) { const h = i / n; bit({ p: add(p, [rand(-12, 12), 3 + 14 * h, rand(-12, 12)]), v: [rand(-9, 9), lerp(8, 62, h) * k, rand(-9, 9)], r: rand(8, 15) * k, grow: rand(5, 9) * k, life: rand(4.5, 7), col: dust(rand(.45, .95)), a: rand(.55, .85), drag: .9, fall: 1.4 }); } PYRE.push({ p, t: 0, k, r: rand(0, 6) });
}
/* 폭탄이 떨어진 자리의 연기 기둥。화면이 바뀌어도 이어지도록、시각만으로 그린다 */
function pyres(dt) {
  const S_ = airU.uSunE.value, K = airU.uSkyE.value, n = few ? 9 : 17, L = 21; for (const q of PYRE) { q.t += dt; const far_ = len(sub(q.p, view.pos)); if (far_ > 15000) continue; for (let i = 0; i < n; i++) { const a = ((q.t / L + i / n) % 1) * L; if (a > q.t) continue; const u = a / L, w = 3.1 * (i * 1.7 + q.r), y = 190 * (1 - Math.exp(-a * .085)) * q.k, d = lerp(.075, .15, u) * (1 + .3 * Math.sin(w)), c = [0, 1, 2].map(j => (S_.getComponent(j) * .16 + K.getComponent(j) * .62) * d * [1.08, .98, .86][j]); fx.puff([q.p[0] + a * 3.4 + 7 * Math.sin(w) * (.4 + u), q.p[1] + 3 + y, q.p[2] + a * 1.3 + 7 * Math.cos(w * 1.3) * (.4 + u)], lerp(7, 34, Math.sqrt(u)) * q.k, i % 4, w + a * .07, c, .62 * Math.min(1, a * .8) * (1 - ss(.55, 1, u)), 0, 0); } }
}
/* 기체를 길 위에 놓는다。z 1 이면 활주로 방향、-1 이면 거꾸로 */
function glide(o, s, d, h, z, t, V = PASS.V) { const q = BASE.at(s, d), f = mul(F0, z), g_ = groundAt(q.p[0], q.p[2]); Object.assign(o, { pos: [q.p[0], g_ + h, q.p[2]], V, ground: g_, n: 1, w: 0, thr: 1, unseen: 0 }); o.f = f; o.nose = norm(add(f, [0, .035, 0])); o.u = o.cu = flat(spin(UP, f, .05 * Math.sin(t * 2.3)), o.nose); }
/* 다친 놈의 연기。뒤로 이어진 길을 미리 깔아 두면、멀리서도 어디로 갔는지 보인다 */
/* 가까이에서는 둥근 연기만、멀리서는 그 사이를 띠로 잇는다。띠가 카메라 앞을 지나면 세모난 조각으로 보인다 */
function fume(dt) {
  const H = X.pl; if (!H) return; const o = H.o, S_ = airU.uSunE.value, K = airU.uSkyE.value, raw_ = [0, 1, 2].map(i => S_.getComponent(i) * .13 + K.getComponent(i) * .62), gray = raw_[0] * .3 + raw_[1] * .5 + raw_[2] * .2, lit = raw_.map(v => lerp(v, gray, .62)), life = 25;
  if (up_(o) && !H.end) { const p = local(vis(o), [-4.4, .1, 0]), l = H.T[H.T.length - 1], gap = clamp(len(sub(p, view.pos)) * .010, few ? 11 : 7, 30); if (!l || len(sub(l.p, p)) > gap) H.T.push(speck(p, 0)); } while (H.T.length && H.T[0].t > life || H.T.length > (few ? 200 : 380)) H.T.shift();
  let b = null; for (const q of H.T) {
    q.t += dt; q.p = add(q.p, mul(add(mul(q.d, .5 + .10 * q.t), [2.4, .5, 1.2]), dt)); const d = sub(q.p, view.pos), z = len(d), al = Math.min(1, q.t * 7 + .2) * (1 - smooth((q.t - life * .4) / (life * .6))) * .9, rr = Math.max((.8 + 2.3 * Math.pow(q.t, .62)) * 1.6, z * .0022 * smooth((q.t + .3) / 1.4)), C = lit.map((v, i) => v * [.070, .065, .062][i] * lerp(1, 1.7, smooth(q.t / 10)));
    if (b) { const e = sub(q.p, b.p), n = len(e); if (n < 260 && n > .01) { const k = ss(9 * rr, 22 * rr, Math.min(z, b.z)) * (1 - ss(.88, .98, Math.abs(dot(e, d)) / (n * z))); if (k > .02) fx.streak(q.p, b.p, rr, 2, C, Math.min(al, b.a) * .74 * k); const m = clamp(Math.ceil(n * (1 - k) / (rr * .85)), 1, 4); for (let i = 0; i < m; i++) { const u = (i + .5) / m; fx.puff(add(mul(q.p, 1 - u), mul(b.p, u)), rr * 1.55 * q.j, (q.k + i) & 3, q.r + i * 1.9 + q.t * .05, C, al * lerp(.74, .52, k), 0, 0); } } } b = { p: q.p, a: al, z };
  }
}
const speck = (p, t) => ({ p, t, k: Math.random() * 4 | 0, r: Math.random() * 6.28, j: rand(.82, 1.22), d: [rand(-1, 1), rand(-.4, .9), rand(-1, 1)] });
function trace(o, back = 0) { const q = X.pl = { o, T: [] }; for (let t = back; t > .05; t -= .11) { const p = mad(o.pos, o.f, -o.V * t - 5); p[1] = Math.max(p[1] + .55 * t * Math.sin(t * .7), groundAt(p[0], p[2]) + 14); q.T.push(speck(p, t)); } }
const still_ = { k: 'still', fly() {} };
function fit(w) { const me = w.me; X.was ||= LOADOUT.mig21; LOADOUT.mig21 = JETS.R3S; for (const o of [me, w.lead]) { JETS.pods(o, LOAD.msl); stores(o.slot, LOAD.msl, JETS.R3S); } }
function* launch(w, P) {
  const me = w.me, [a, b, c] = w.a, got = {}, once = k => got[k] ? 0 : got[k] = 1, line = (t, at, id, keep = 9) => t > at && once(id) && say(id, { keep }); w.free_ = tidy; WX.set({ haze: 30000 }); fit(w); X.t = 0; X.pad = ''; PYRE.length = 0; TUBE.L = []; TUBE.shots = []; tubes(ID, TUBE.ours); for (const G of TUBE.L) G.on = 1; for (const o of [b, c]) { put(o, [0, 3000, 0], F0, 200); o.rail = still_; } put(a, [0, 3000, 0], F0, 200); a.rail = still_; a.q = b.q = c.q = null; X.limp = b;
  X.jt = undefined; P.paint = () => { const dt = V3.dt || 0; pyres(dt); fume(dt); glow(); if (X.jt >= 0) { X.jt += dt; line(X.jt, .7, 'r4'); line(X.jt, 2.5, 'r5'); line(X.jt, 5.0, 'a1', 3); } }; const each = P.each; P.each = null;
  yield* SCRAMBLE.go(w, P, {
    L: [w.lead, me], lightT: PASS.T, title: { no: '임무 7', name: '사막', when: '1973년 10월, 두더지의 미그' },
    lit(t, dt) {
      const s = -627 + PASS.V * (PASS.by - t); glide(b, s, -3.2, lerp(25, 46, clamp((s + 627) / 1000, 0, 1)), -1, t); HOLES.forEach(([at, x, d], i) => { if (t > at && once('b' + i)) bang(BASE.at(x, d).p, 1.5); }); if (t > PASS.by - .55 && once('by')) SCENE.passBy(b); if (t > PASS.by - .12 && once('over')) { SCRAMBLE.S.jolt = 7; snd('whoosh', { v: .9, rate: .8 }); } shoot(w, dt); line(t, 1.15, 'r1'); line(t, 2.5, 'r2');
    },
    pass: { first: 2.15, el: 3.2, tilt: 13 },
    over(t, dt) {
      const V = 268, s = 330 - V * (2.35 - t), h = lerp(46, 27, clamp((t + .2) / 2.4, 0, 1)) + 16 * Math.max(0, t - 2.35) ** 2; glide(a, s, 15, h, 1, t, V); X.limp = a; shoot(w, dt); if (once('p')) X.pl = null; for (let i = 0; i < 7; i++) if (t > .25 + i * .21 && once('f' + i)) BRIDGE.flak(add(a.pos, add(mul(F0, rand(-30, 60)), [rand(-26, 26), rand(-5, 26), rand(-26, 26)])), .8);
      if (t > PASS.hit && once('hit')) { const p = add(a.pos, mul(F0, -2)); bit({ p, v: mul(F0, 200), r: 4.5, grow: 16, life: .16, col: [1, .78, .42], a: 1, glow: 1 }); boom(p, mul(F0, 120), 5, { life: 1.1, a: .9 }); BRIDGE.flak(p, 1.3); snd('boom2', { v: .9, rate: 1 }); SCRAMBLE.S.jolt = 2; trace(a); } if (t > 1.75 && once('byA')) SCENE.passBy(a); line(t, 1.72, 'r3');
    },
    place() {
      TUBE.shots = []; X.jt = 0; const q = BASE.at(960, 0), p = [q.p[0], q.p[1] + 52, q.p[2]]; put(me, p, norm(add(F0, [0, .042, 0])), 152); me.rail = WAR.head(norm(add(F0, [0, .042, 0])), 152); put(w.lead, from(me, [5, 3, 21]), F0, 152, { guard: SAFE }); w.lead.rail = form(me, [5, 3, 21]); fit(w);
      for (const o of [b, c]) WAR.park(o); enter(a, 0, 'pull', add(add([q.p[0], q.p[1] + 70, q.p[2]], mul(F0, 3700)), mul(R0, -150)), F0, 252, { hurt7: 1 }); trace(a, 11); show(w);
    },
    join: { T: 6.8, cam: [[58, -12, -4], [15, -25, 2.5], [-24, -7, 5]], fov: [26, 35, 46], lead: 2 }
  });
  P.each = each; me.rail = null; me.air = null; TUBE.L = []; TUBE.shots = []; X.limp = a; return got.a1;
}

/* ---------- 수첩 ---------- */
/* 그림은 tools/plate/note73.js。n76 바다에서 건져 말린 것、n76b 첫 줄 가까이、n73a 그날 저녁의 빈 쪽、n73b 다 적은 쪽、n73_t 획의 시각 */
Object.assign(PLATE.SRC, { n76: 'p_n76.webp', n76b: 'p_n76b.webp', n73a: 'p_n73a.webp', n73b: 'p_n73b.webp', n73_t: 'p_n73_t.png' });
const PAGE = ['n73a', 'n73b', 'n73_t'], WRITE = 11, INK = (() => { const s = '08331433453423d3262333233324532623252623542425a32524232623235524a32623242314572423d32623352323443425a73423331323a4232433232453262423t32514232323242313d9232423542424265524a6252423572423a414332823a425153324239425232323233453262423t424232323232324c42634135533242423a733132453232323332426a42525233324542424a72423332313a3262445342423245424232453262423', L = []; let p = 0; for (let i = 0; i < s.length; i += 2) { const a = p + parseInt(s[i], 36) * .02, b = a + parseInt(s[i + 1], 36) * .02; L.push([a / 26.116, b / 26.116]); p = b; } return L; })();      // INK 획마다 [시작, 끝]
/* 한마디씩 하고 쉰다。[말, 쉬는 초] 말 대신 함수를 넣으면 그때 부른다 */
function* chat(first, L) { let t = 0; while (t < first) t += yield; for (const [id, rest] of L) { if (typeof id === 'function') id(); else { COMM.say({ who: SAY[id][0], s: SAY[id][1] }, { room: 1, keep: 30, gap: .05 }); do yield; while (COMM.busy()); } t = 0; while (t < rest) t += yield; } X.end = 0; while (true) X.end += yield; }
/* 연필이 종이를 긁는 소리 */
function pencil(late, T, v = 1) { if (!ac || !prefs.loud) return; const t = ac.currentTime + late, q = .050 * v * volOf('vf'), a = gain(0, bus.all), s = loop(bus.noise, filt('bandpass', 3300 + 1100 * Math.random(), .9, filt('highpass', 1300, .5, a))); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(q, t + .008); for (let u = .03; u < T; u += .018) a.gain.linearRampToValueAtTime(q * (.45 + .55 * Math.random()), t + u); a.gain.linearRampToValueAtTime(0, t + T + .015); s.stop(t + T + .05); s.onended = () => a.disconnect(); }
/* 1976년、임무 6 의 밤。윤재근이 가져온 것을 허락이 읽는다。읽는 줄로 다가간다 */
CODA.SHOTS.note7 = {
  need: ['n76', 'n76b', ...PAGE], cap: '1976년 5월 12일 밤, 대구', talk: [],
  in() { X.cut = 0; X.end = -1; FOLEY.hush(true); X.chat = chat(.9, [['n1', .25], ['n2', .55], ['n3', .7], [() => { X.cut = CODA.S.t; }, .7], ['n4', .35], ['n5', .7], ['n6', .5], ['n7', .8]]); X.chat.next(0); }, step(dt) { X.chat.next(dt); }, done: () => X.end > .5,
  draw() { const t = CODA.S.t, u = t - X.cut, lit = ss(0, .9, t) * (1 - ss(.1, .48, X.end)); if (X.cut) PLATE.board({ a: 'n76b', lit, z: 1.03 + .035 * ss(0, 9, u), x: .004, y: .030 - .012 * ss(0, 9, u) }); else PLATE.board({ a: 'n76', lit, z: 1.02 + .10 * ss(0, 12, t), x: .030 * ss(0, 12, t), y: -.018 * ss(0, 12, t) }); }, out() { FOLEY.hush(false); }
};
/* 임무가 끝난 뒤、다시 1976년。찢어진 데로 내려간다。셋째 줄이 무엇이었는지는 방금 한 사람만 안다 */
CODA.SHOTS.torn7 = {
  need: ['n76'], talk: [], in() { X.end = -1; FOLEY.hush(true); X.chat = chat(1.9, [['p1', .5], ['p2', .9]]); X.chat.next(0); }, step(dt) { X.chat.next(dt); }, done: () => X.end > .7,
  draw() { const t = CODA.S.t, k = smooth(clamp(t / 6.5, 0, 1)); PLATE.board({ a: 'n76', lit: ss(0, .8, t) * (1 - ss(.2, .68, X.end)), z: 1.42 + .10 * k, x: lerp(.130, .172, k), y: lerp(-.060, .105, k) }); }, out() { FOLEY.hush(false); }
};
/* 결과는 그날 저녁의 수첩에 적힌다。왼쪽에서 세 줄이 적히는 동안 오른쪽은 바로 누를 수 있다 */
{ const p0 = CODA.plate; CODA.plate = () => { const q = X.page; if (!q || !WAR.S.on) return p0(); PLATE.board({ a: 'n73a', b: 'n73b', tm: 'n73_t', k: (q.t - 1) / WRITE, lit: q.lit, z: 1.03 + .02 * ss(0, 14, q.t), x: .022, y: 0 }); return true; }; }
{ const c = document.createElement('style'); c.textContent = '#rp75.nb{justify-content:flex-end;background:none;padding-right:calc(24px + var(--sr,0px))}'; document.head.append(c); }
function* page(w, P) {
  const r = SAGA.tally(w), won = !X.found; TOUR2.keep(107, 3, won); let ok = 0, go = 0, n = 0; PLATE.fill(PAGE).catch(() => {}).then(() => { ok = 1; }); while (!ok) yield;
  const e = document.createElement('div'); e.id = 'rp75'; e.className = 'nb'; e.innerHTML = `<div class="rs"><p>격추<b>3대</b></p><p class="${won ? 'ok' : ''}">한 번도 안 들키기<b>${won ? '해냄' : `${X.found}번 들킴`}</b></p><p>시간<b>${TOUR2.clock(r.t)}</b></p>${r.tries ? `<p>다시<b>${r.tries}번</b></p>` : ''}<button type="button">다음</button><button type="button" class="re">다시 뜨기</button></div>`; $('ff').append(e);
  e.querySelectorAll('button').forEach((b, i) => { b.onclick = ev => { ev.stopPropagation(); wake(); go ||= i + 1; }; }); X.page = { t: 0, lit: 0 }; w.free_ = () => { X.page = null; e.remove(); tidy(); }; V3.black = 0; FOLEY.hush(true); CODA.quiet(0, .3);
  while (!go) { const dt = yield; X.page.t += dt; X.page.lit = ss(0, .8, X.page.t); while (n < INK.length && X.page.t > 1 + INK[n][0] * WRITE - .02) { pencil(.02, Math.max(.035, (INK[n][1] - INK[n][0]) * WRITE), .7 + .6 * Math.random()); n++; } }
  e.style.transition = 'opacity .4s'; e.style.opacity = 0; for (let t = 0; t < .55;) { t += yield; X.page.lit = 1 - ss(0, .5, t); } V3.black = 1; X.page = null; e.remove(); FOLEY.hush(false); if (go === 2) { CODA.quiet(1, .3); V3.n = 0; WAR.again(); while (true) yield; }
}
/* 해를 보고、낮게 바다를 건너 돌아간다 */
function* homing(w, P) {
  const me = w.me, f = dirOf(247), r = cross(f, UP), got = {}; yield* TOUR.fade(1, .6); V3.tags = []; COMM.goal(null); P.over = null; P.hold = { thr: .8 }; for (const o of [...w.a, w.lead]) { o.rail = null; WAR.park(o); } TUBE.shots = []; PYRE.length = 0; X.pl = null;
  put(me, [3500, 44, -1060], f, 212); me.rail = { k: 'sink', fly(o, _, dt) { o.f = f; o.nose = norm(add(f, [0, .05, 0])); o.V = 212; o.pos = mad(o.pos, f, 212 * dt); o.pos[1] = 42 + 1.6 * Math.sin(w.t * .9); o.u = o.cu = flat(spin(UP, f, .035 * Math.sin(w.t * .7)), o.nose); o.n = 1; o.thr = .72; o.air = null; } }; show(w); bits.length = 0;
  film(t => { const k = smooth(clamp(t / 17, 0, 1)), v = vis(me).pos || me.pos, e = add(v, add(mul(f, lerp(-31, -43, k)), add(mul(r, lerp(15, 13, k)), [0, lerp(1.2, 4.5, k), 0]))), a = add(v, add(mul(f, 90), [0, lerp(7, 5, k), 0])); return { p: e, f: norm(sub(a, e)), u: UP, fov: wideFov(40), lo: 1 }; }, 900); yield* TOUR.fade(0, .8); yield* wait(.8); say('e1', { keep: 20 }); yield* hush(8); yield* TOUR2.twice(SAY.e1b); PLATE.fill(PAGE).catch(() => {}); say('e2', { keep: 20 }); say('e3', { keep: 20 }); yield* hush(9); yield* wait(.9); yield* TOUR.fade(1, .6); void got;
}

/* ---------- 임무 ---------- */
const USE = { ab: 3.7, mil: 1.15, idle: .3, full: 2000, home: 480 }, LOAD = { kg: 1500, msl: 2, gun: 200, use: USE }, left_ = w => w.a.filter(up_);
function cues(w, P, once) {
  const solo = () => X.jr.gone;      // 후배가 돌아간 뒤로는 비행장에서 불러 준다
  return { call: x => { const h = LOOKOUT.hourOf(w.me, x.o); say(solo() ? 'z1' : ['H', `${h}!`], { keep: 1 }); }, cut() {}, shout: x => say(solo() ? 'z1' : x.n % 2 ? 'tail' : 'tail2', { cut: 1, keep: 1 }), early: () => { TOUR2.T.early++; }, still: () => { if (Math.random() < .6) say(solo() ? 'z2' : 'tail2', { keep: .8 }); }, clear: () => { if (!solo() && Math.random() < .5) say('off', { keep: 1 }); }, hurt: () => { if (++TOUR2.T.hurt === 1) say('hit', { cut: 1, keep: 2 }); }, bird() {}, slip() {}, trick() {}, lost() {}, relief() {},
    miss: () => { if (P.peace) return; if (!X.open) alarm(w, null); if (once('miss1')) say('miss', { keep: 2 }); if (w.me.msl && !w.me.msl.n && once('dry')) { if (!solo()) say('dry', { keep: 3 }); say('miss2', { keep: 5 }); } }, leak() {}, bingo: () => say('bingo', { keep: 6 }), low: () => say('low', { keep: 4 }), smoke: o => { if (o.q) { home_(w, o, 0); o.q.hurt7 = 1; say('run', { cut: 1, keep: 2 }); } }, dry: () => { X.empty = 1; } };
}
function tally(w, o, how) { (X.log ||= []).push([+X.t.toFixed(1), how, o.q?.leg, o.q?.i_]); X.n++; alarm(w, o); COMM.goal('팬텀 셋을 잡는다', { n: X.n, of: 3 }); if (X.n === 1) { say('k1', { cut: 1, keep: 2 }); say('k1b', { keep: 5 }); } else say(X.n === 2 && X.jr.gone ? 'k2d' : 'k' + X.n, { cut: 1, keep: 2 }); }
const hide_ = o => { const q = o.q; return Object.assign(o, { guard: (by, msl) => by === fight.me ? msl ? 1 : o.q?.leg === 'hunt' ? .62 : 1 : .02 }); };
function enter(o, i, leg, p, f, V, more = {}) { put(o, p, f, V, {}); hide_(o); o.q = { i: 0, i_: i, leg, t: 0, ph: i * 2.2, see: 0, hp: 100, ...more }; o.rail = rail_(o); o.habit = ['turn', 'up', 'down'][i]; return o; }
/* 두 토막이 같이 쓰는 차림 */
function rig(w, P, load) {
  const me = w.me, got = {}, once = k => got[k] ? 0 : got[k] = 1; X.once = once; w.free_ = tidy; fit(w); JETS.pods(me, load.msl); if (me.msl) me.msl.K = MISSILES.r3s_73; window.ENDED = ''; WX.set({ haze: 30000 }); tubes(ID, TUBE.ours); tubes(FAR, TUBE.theirs);
  TOUR2.sortie(w, P, on => { P.arena = [-2200, 900, -2900, 4600]; BANDIT.take(w, { on, line: -1e9, home: dirOf(60), gap: [8, 14], calm: 3 }); return dt => BANDIT.step(w, P, dt); }, load, cues(w, P, once), (o, how) => tally(w, o, how));
  stores(me.slot, load.msl, JETS.R3S); for (const G of me.guns) G.g = { ...G.g, rps: 28 }; P.sing = 0; P.quiet = 1; P.hushed = 0; P.near = 260; P.floor = 128; V3.tags = [{ o: w.lead, s: '후배', a: .8 }]; w.lead.tough = 1; const base = P.track; P.track = (o, t, s) => trail(w, P, o, t, s, base); const S0 = me.skim; X.g_ = undefined; me.skim = o => { if (X.g_ !== undefined) { o.ground = X.g_; X.g_ = undefined; } return S0(o); };
  const step = P.each; P.each = dt => { X.t += dt; step(dt); run(w, P, dt, once); }; P.paint = () => { const dt = V3.dt || 0; dress(w, dt); pyres(dt); fume(dt); glow(); horn(V3.real || 0); runway(view.pos[0] > 400 ? FAR : ID); }; P.over = () => over(w);
}
function run(w, P, dt, once) {
  const me = w.me, L = X.limp; for (const o of w.a) { const q = o.q; if (!q) continue; q.t += dt; if (up_(o)) { if (o.hp < q.hp - .01) { q.hurt = w.t; if (o.hitBy?.by === me) { if (q.leg === 'tail' || q.leg === 'ward') { if (o.hp > 0) { alarm(w, null); loose_(w, o); } } else if (q.leg !== 'hunt') { q.up = w.t; if (o === L) for (const p of w.a) if (p !== o && up_(p) && p.q.leg === 'ward' && !p.q.wake) p.q.wake = w.t + rand(.8, 2.4); } } } q.hp = o.hp; if (q.wake && w.t > q.wake) { q.wake = 0; if (q.leg === 'ward') next_(w, o); } if (q.pick && w.t > q.pick && q.leg === 'hunt' && X.n < 2) prey_(w, o); if (q.quit && w.t > q.quit && q.leg === 'hunt' && !o.b_?.m && !(LOOKOUT.busy && LOOKOUT.S.th === o)) { q.quit = 0; home_(w, o, 1); if (!COMM.busy()) say('run', { keep: 1 }); } } }
  roll_(w); eyes(w, P, dt, once); { const g7 = w.foe?.q?.gear > .3; P.near = g7 ? 400 : 260; P.floor = g7 ? 116 : 128; } junior(w, dt, once); shoot(w, dt); drift(w, P, dt); X.near = Math.min(...left_(w).map(o => far(o, me)), 1e9); X.calmT = X.near < 1500 ? X.calmT ?? w.t : undefined;
  /* 미사일。모래가 뒤에 있으면 못 잡는다 */
  const t = w.foe, A = me.msl; if (t?.q && up_(t) && A) { if ((X.sandT = (X.sandT || 0) - dt) <= 0) { X.sandT = .1; X.sand = sandy_(me, t); } if (X.sand) { A.lock = 0; A.on = false; if (ask.msl > 0 && A.n) { ask.msl = ask.keep = 0; hint('모래가 뒤에 있어 잡히지 않습니다'); if (once('sand')) say('sand', { keep: 2 }); } } }
  if (t === L && (w.pin || 0) <= 1.05 && X.n < 2) { const nx = w.a.filter(o => up_(o) && o !== L && !o.hide && far(o, me) < far(L, me) + 1600).sort((a, b) => far(a, me) - far(b, me))[0]; if (nx) setFoe(w, nx, 1); }      // 지키는 놈부터 겨눈다。손으로 고른 상대는 그대로 둔다
  if (!t || !up_(t)) { const nx = left_(w).sort((a, b) => far(a, me) - far(b, me))[0]; if (nx) setFoe(w, nx, 1); }
  /* 쏘는 것이 보이는 자리에서 쏘면 꺾어서 피한다。안 보이는 자리에서 쏘면 모르고 맞는다 */
  for (const m of w.missiles) if (m.by === me && m.live && !m.look7) { m.look7 = 1; const o = m.tgt, q = o?.q; if (q) X.log.push([+X.t.toFixed(1), 'fox', far(o, me) | 0, q.leg, sees(o, me) > 0 ? 1 : 0]); if (q && up_(o) && o.rail && !/in|roll/.test(q.leg) && (/past|dive|far/.test(q.leg) || sees(o, me) > 0)) { X.saw = (X.saw || 0) + 1; if (q.leg === 'ward') spotted(w, o); else go(o, 'brk', { back: q.leg, m }); } }
  /* 곧 내리려는 놈이 있으면 그놈이 먼저다 */
  if (X.n < 2 && !LOOKOUT.busy && !(w.foe?.q?.leg === 'tail') && (X.hurry = (X.hurry || 0) - dt) <= 0) { X.hurry = 1; const u = left_(w).filter(o => /far|in/.test(o.q.leg) && togo(o) < 7000).sort((a, b) => togo(a) - togo(b))[0]; if (u && u !== w.foe) { X.hurry = 9; setFoe(w, u, 6); say(X.jr.gone ? 'u2' : 'u1', { cut: 1, keep: 2 }); } }
  /* 기름을 버리는 데 걸리는 시간。둘이 떨어지면 더 기다리지 않는다 */
  if (L.q.leg === 'ring') { X.ring = (X.ring || 0) + dt; if (X.ring > 2 && !COMM.busy() && far(L, me) < 6000 && once('f1')) say('f1', { keep: 2 }); if (X.n < 2 ? X.ring > 130 + 40 * X.n : (far(L, me) < 4200 && between(me.f, sub(L.pos, me.pos)) < .8 || (X.late = (X.late || 0) + dt) > 52)) X.may = 1; }
  for (const o of left_(w)) if (o.q.leg === 'in') { if (o.q.gear > .1 && far(o, me) < 5200 && !o.q.told) { o.q.told = 1; say('f2', { cut: 1, keep: 2 }); say('f3', { keep: 4 }); } } if (w.t - (X.shot ?? -99) < .5 && once('g1')) say('g1', { keep: 2 });
}
/* 짝이 떨어진 뒤、남은 하나는 먼저 이쪽에 덤빈다。20초 남짓 지나도 결판이 안 나면、쉬운 쪽인 후배를 물고 늘어진다 */
function loose_(w, o) { loose(w, o); o.q.quit = w.t + rand(44, 54); }
/* 옆에서 짝이 터지면 먼저 세게 꺾고、그다음에 덤빈다 */
function next_(w, o) { free_b(o); o.q.see = 0; go(o, 'brk', { back: 'hunt', m: null, s_: 0 }); }
function prey_(w, o) { if (!up_(w.lead) || X.jr.gone || X.jr.done || w.a.some(p => p.q?.leg === 'tail') || o.b_?.m || o.b_?.flee || far(o, w.lead) > 9000) return; X.jr.done = 1; X.jr.hp = 100; free_b(o); o.air = null; go(o, 'tail'); }
function free_b(o) { const b = o.b_; if (b) { b.m = null; b.flee = 0; b.deck = 0; } if (BANDIT.S.hunter === o) { BANDIT.S.hunter = null; BANDIT.S.go = 0; } o.trigger = false; o.ai.plan = null; }
const view_ = o => { const p = o.pos.slice(), e = add(p, add(mul(F1, 130), add(mul(R1, 46), [0, 7, 0]))); return t => ({ p: e, at: add(vis(o).pos || o.pos, [0, 1, 0]), fov: 30 }); };
/* 끝난 까닭。실패면 true */
function lost(w, P) {
  if (X.landed) { window.ENDED = 'landed'; WAR.fail('팬텀이 내렸다', null, { tip: '바퀴를 내릴 때가 제일 느리다', cam: view_(X.landed) }); return 1; } if (X.empty) { window.ENDED = 'dry'; WAR.fail('기름이 떨어졌다', null, { tip: '후연기는 쫓아갈 때만 켠다' }); return 1; }
  const me = w.me, out = me.ammo <= 0 && !(me.msl?.n > 0) && !w.missiles.some(m => m.by === me && m.live) && !w.shots.some(b => b.by === me); X.out = out ? (X.out || 0) + P.dt_ : 0; if (X.out > 2.5 && left_(w).length) { window.ENDED = 'out'; WAR.fail('쏠 것이 떨어졌다', null, { tip: '가까이 붙어서 짧게 쏜다' }); return 1; } return 0;
}
function* hunt(w, P, n) { while (X.n < n) { const dt = yield; P.dt_ = dt; if (!COMM.S.goal && X.t > .6) COMM.goal('팬텀 셋을 잡는다', { n: X.n, of: 3 }); if (lost(w, P)) while (true) yield; X.each?.(dt); } X.each = null; }
function* first(w, P) {
  const me = w.me, again = P.same, [a, b, c] = w.a; Object.assign(X, { t: 0, n: 0, found: 0, past: 0, limp: a, jr: { hp: 100, t: 0, ph: 0 }, landed: null, empty: 0, out: 0, ring: 0, late: 0, may: 0, chk: 0, was7: null, looked: 0, duck: 0, pop: null, warnT: undefined, calmT: undefined, keep: null, sand: 0, shot: undefined, trk: undefined, each: null, pad: '', log: [] }); TUBE.L = []; TUBE.shots = [];
  let p0, told = 0; if (!again) { told = yield* launch(w, P); p0 = me.pos; w.lead.rail = beside(w); } else { const g0 = groundAt(BASE_[0] + F0[0] * 1500, BASE_[2] + F0[2] * 1500); p0 = add([BASE_[0], g0 + 95, BASE_[2]], mul(F0, 1500)); put(me, p0, F0, 152); put(w.lead, from(me, [-150, 16, 74]), F0, 152, { guard: SAFE }); w.lead.rail = beside(w); enter(a, 0, 'pull', add(add(p0, mul(F0, 4500)), [0, -20, 0]), F0, 252, { hurt7: 1 }); trace(a, 13); for (const [, x, d] of HOLES) PYRE.push({ p: BASE.at(x, d).p, t: 14, k: 1.2, r: rand(0, 6) }); }
  enter(b, 1, 'dive', add(add(p0, mul(F0, -1280)), add(mul(R0, 200), [0, 600, 0])), F0, 322, { of: me }); enter(c, 2, 'dive', add(add(p0, mul(F0, -1650)), add(mul(R0, -210), [0, 700, 0])), F0, 322, { of: w.lead });
  show(w); if (again) { moveCamera(0, true); post.cut(); } Object.assign(V3, { black: 0, lift: 1 }); rig(w, P, LOAD); setFoe(w, a, 1); P.mute = 0; P.hold = null;
  let t = 0; X.each = dt => { t += dt; if (!told && t > .8 && X.once('a1')) say('a1', { keep: 3 }); if (X.past < 1 && far(b, me) < 1150 && X.once('a3')) say('a3', { cut: 1, keep: 2 }); if (X.past > 1 && X.once('a4')) { say('a4', { keep: 2 }); if (up_(a)) say('a5', { keep: 5 }); for (const k of ['c1', 'b1', 'b2', 'b3', 'b4']) say(k, { keep: 16 }); } };
  yield* hunt(w, P, 2); X.keep = { at: w.a.findIndex(up_), T: JSON.stringify(TOUR2.T), kg: BINGO.S.kg, msl: me.msl?.n || 0, gun: me.ammo, found: X.found };
}
function* second(w, P, fresh) {
  const me = w.me; if (fresh) { const K = X.keep || { at: 0, kg: 900, msl: 1, gun: 120, T: '{}', found: 0 }, o = w.a[K.at < 0 ? 0 : K.at]; for (const p of w.a) WAR.park(Object.assign(p, { q: { leg: 'gone', see: 0 } })); WAR.park(w.lead); Object.assign(X, { t: 20, n: 2, limp: w.a[0], jr: { hp: 100, t: 0, ph: 0, gone: 1, done: 1 }, landed: null, empty: 0, out: 0, ring: 0, late: 0, may: 0, pop: null, sand: 0, shot: undefined, trk: undefined, each: null, pad: '', found: K.found, log: [] }); TUBE.L = []; TUBE.shots = [];
    const p = add(RING.c, [-5200, 260, 2600]), f = norm(sub([RING.c[0], 260, RING.c[2]], p)); put(me, p, f, 268); enter(o, w.a.indexOf(o), K.at === 0 ? 'ring' : 'far', K.at === 0 ? add(RING.c, [-1700, 520, 0]) : add(p, add(mul(f, 1900), [0, 260, 0])), K.at === 0 ? [0, 0, -1] : f, K.at === 0 ? 154 : 236, { hurt7: K.at === 0 ? 1 : 0, sound: K.at !== 0 }); show(w); moveCamera(0, true); post.cut(); Object.assign(V3, { black: 0, lift: 1 }); rig(w, P, { ...LOAD, kg: Math.max(800, K.kg), msl: K.msl, gun: Math.max(100, K.gun) }); Object.assign(TOUR2.T, JSON.parse(K.T)); setFoe(w, o, 1); P.mute = 0; P.hold = null; }
  const o = w.a.find(up_); X.late = 0; if (o && X.n < 3) { if (o.q.leg === 'ward' || o.q.leg === 'tail' || o.q.leg === 'hunt' || o.q.leg === 'past' || o.q.leg === 'dive') home_(w, o, 1); setFoe(w, o, 1); yield* wait(1.2); if (!fresh && !X.jr.gone) { say('o1', { keep: 4 }); say('o2', { keep: 6 }); leave(w, w.lead); } say('o3', { keep: 8 }); say('o4', { keep: 10 }); }
  yield* hunt(w, P, 3); window.ENDED = 'clear'; P.peace = 1; P.mute = 1; COMM.done('임무 완료'); try { navigator.vibrate?.([30, 60, 30]); } catch {} yield* wait(1.9); yield* homing(w, P); yield* page(w, P);
}
const N7 = {
  me: 'mig21', foe: 'f4e', types: [], realm: ID, vox: INTERCOM.packs, reins: 7.4, free: false, nodive: true,
  cast(w) { dye(); w.lead = WAR.join(w, 'mig21', 0, { guard: SAFE }); w.a = [w.foe, WAR.join(w, 'f4e', 1), WAR.join(w, 'f4e', 1)]; }, parts: [first, second]
};
TOUR2.TIP[107] = '밑에서 붙으면 모른다';
TOUR2.add(107, {
  at: ['임무 7', '1973년 10월', '사막'], text: {}, line: [{ shots: ['note7'] }, { fly: N7 }, { shots: ['torn7', 'fact107'] }],
  paper: { date: '1973년 10월', air: 'air7', num: n => `모두 ${n}`, joke: 'note7', solo: 1, note: '', dare: () => ['한 번도 안 들키기', X.found ? `${X.found}번 들킴` : '해냄', !X.found], log: () => ({ n: 3, word: '격추', unit: '대', kill: '팬텀 3대', ammo: '' }) },
  fact: '1973년 10월, 미국 국방부는 북한 조종사 서른 명이 이집트에서 미그-21을 몬다고 발표했다. 카이로의 한국 총영사관은 서른세 명이라고 서울에 보고했다.'
});
return { N7, X, SAY, LEG, RING, END, T0, WAY, lane, togo, sees, eye, plan, TUBE, dye, bare, PAINT, USE, LOAD, home: home_, loose };
})(s => say(s, GOLD, 1.8), once);
