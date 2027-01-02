'use strict';
/* ==================================================================
   2편(1970年代)の任務6。1976년 5월、강원도。파로호 와 소양호 の間の山の上で、레이더 が回っている。임무 5 の爆撃機を見つけた、あの레이더
     Su-7 が1機ずつ、湖と谷の底を伝って来る。레이더 に映るのは、山の陰から出ている間だけ。谷の終わりで跳ね上がり、山の上へ爆弾を落とす
     谷の中では、日の当たる斜面が熱くて、ミサイルが相手をつかめない。つかめるのは、陰の斜面か空が後ろにある時。だから追い詰めて機関砲で撃つか、跳ね上がる所を待つ
     후방석 は 규정집 を覚えさせられて、歌わない。うしろに来ても、合図が無い
   道(ROAD)は tools/land/lanes76.py が、土地の高さから引いた物。土地は tools/land/far75.py と make.py
   ================================================================== */
const RIDGE = ((hint, ask) => {      // hint 화면 위의 한 줄  ask 누른 단추(input.js 의 once)
const { wait, till, put, from, far, dirOf, form, head } = WAR, { hush, film, show, ease, lull, SAFE } = TOUR2, D2 = PI / 180, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
const ID = 'may76', PEAK = [-350, 1590, -1930], ANT = [-350, 1606, -1930], SUN = [230, 41], HOT = (([a, e]) => [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)])(SUN.map(v => v * D2));      // PEAK 꼭대기의 터  ANT 도는 안테나  HOT 해가 있는 쪽
REALM.WHERE[ID] = { land: 'gang', sea: 'gang_may', lit: 'spr76', sun: SUN, snow: 0, exp: 1.0, bounce: 1.0, wx: 'clear', leaf: 1, fine: [-350, -1930, 260], bare: SUMMIT.BARE.map(q => [PEAK[0] + q[0], PEAK[2] + q[1], q[2]]), cloud: { base: 3600, amp: 620, deep: -520, thick: .040, gap: [0, -60000, 0, -60000, 100] }, unit: .05 };
/* 골짜기의 길。200m 마다 [x, z, 높이] */
const ROAD = { A: [-4087,-13475,318,-4159,-13289,335,-4227,-13102,355,-4269,-12907,369,-4266,-12708,371,-4221,-12514,364,-4134,-12334,346,-4032,-12163,326,-3928,-11993,315,-3825,-11822,317,-3725,-11649,325,-3647,-11466,331,-3599,-11272,333,-3582,-11074,330,-3579,-10874,325,-3579,-10675,320,-3581,-10475,323,-3584,-10276,329,-3567,-10077,328,-3528,-9881,319,-3490,-9685,309,-3455,-9489,306,-3425,-9292,312,-3401,-9094,321,-3383,-8895,330,-3369,-8696,337,-3362,-8496,337,-3383,-8298,329,-3417,-8101,316,-3451,-7905,309,-3487,-7709,317,-3524,-7512,339,-3552,-7315,371,-3549,-7116,403,-3518,-6919,426,-3445,-6734,432,-3336,-6567,418,-3197,-6424,391,-3052,-6287,366,-2907,-6151,353,-2769,-6006,349,-2660,-5839,350,-2584,-5655,355,-2542,-5460,362,-2530,-5262,368,-2540,-5062,373,-2573,-4866,377,-2647,-4681,374,-2760,-4517,360,-2893,-4368,349,-3026,-4220,363,-3150,-4063,398,-3247,-3889,431,-3306,-3699,444,-3342,-3503,470,-3369,-3305,524,-3387,-3107,602,-3378,-2908,688,-3326,-2715,775,-3238,-2536,863,-3113,-2382,951,-2952,-2265,1038,-2768,-2187,1126,-2574,-2143,1214,-2376,-2120,1302,-2177,-2102,1389,-1978,-2083,1476,-1780,-2064,1560,-1581,-2046,1633,-1382,-2027,1683,-1184,-2008,1706,-985,-1990,1714,-786,-1971,1715,-588,-1952,1715,-389,-1934,1715,-190,-1915,1715,8,-1896,1715,207,-1878,1715,406,-1859,1715,604,-1840,1715,803,-1822,1715,1002,-1803,1715], B: [-279,-10627,436,-426,-10491,451,-547,-10332,463,-626,-10148,466,-669,-9953,460,-714,-9758,451,-791,-9573,444,-853,-9383,449,-870,-9183,472,-847,-8985,506,-817,-8786,544,-772,-8592,575,-686,-8411,591,-570,-8248,585,-421,-8115,559,-258,-7999,523,-86,-7896,484,92,-7805,444,276,-7725,404,468,-7670,369,666,-7637,344,865,-7612,333,1064,-7593,329,1264,-7586,326,1465,-7583,328,1665,-7584,337,1865,-7574,344,2061,-7533,341,2257,-7491,331,2453,-7451,320,2650,-7412,312,2847,-7375,307,3044,-7339,305,3240,-7301,303,3437,-7261,308,3632,-7219,323,3827,-7172,348,4021,-7120,378,4211,-7058,401,4387,-6964,405,4541,-6836,388,4683,-6694,362,4813,-6542,343,4932,-6381,336,5031,-6207,333,5097,-6018,325,5151,-5825,315,5195,-5630,308,5232,-5433,308,5263,-5235,310,5290,-5036,312,5316,-4838,314,5342,-4639,315,5368,-4440,317,5396,-4242,318,5425,-4044,317,5455,-3846,316,5485,-3647,316,5514,-3449,317,5541,-3251,318,5565,-3052,321,5587,-2853,324,5606,-2653,327,5618,-2453,329,5626,-2253,330,5627,-2053,331,5622,-1852,332,5609,-1653,335,5588,-1453,338,5550,-1257,343,5494,-1065,349,5419,-879,358,5314,-709,370,5179,-561,386,5024,-434,405,4872,-304,426,4745,-149,444,4656,29,453,4605,223,451,4571,420,441,4526,615,428,4440,796,419,4320,956,420,4180,1099,424,4015,1211,424,3832,1292,426,3636,1331,434,3436,1325,434,3243,1272,413,3060,1191,379,2883,1097,362,2723,977,386,2576,841,449,2430,704,531,2285,566,617,2139,428,703,1994,290,789,1848,152,876,1703,15,963,1557,-123,1051,1412,-261,1139,1267,-399,1228,1121,-536,1316,976,-674,1404,830,-812,1491,685,-950,1575,539,-1088,1644,394,-1225,1689,248,-1363,1709,103,-1501,1714,-43,-1639,1715,-188,-1777,1715,-333,-1914,1715,-479,-2052,1715,-624,-2190,1715,-770,-2328,1715,-915,-2465,1715,-1061,-2603,1715,-1206,-2741,1715,-1352,-2879,1715], C: [8448,7208,393,8632,7130,408,8803,7028,421,8953,6896,436,9113,6776,460,9275,6661,492,9411,6515,524,9508,6341,544,9561,6149,543,9568,5950,522,9540,5752,488,9497,5557,450,9451,5363,412,9420,5166,383,9411,4966,372,9402,4767,386,9390,4567,416,9374,4368,454,9346,4171,490,9286,3981,516,9185,3809,523,9046,3667,507,8878,3560,477,8690,3492,442,8499,3434,415,8315,3358,406,8136,3269,411,7950,3199,414,7752,3169,410,7553,3168,408,7357,3205,423,7176,3286,454,7012,3400,492,6858,3528,531,6701,3651,571,6526,3746,611,6333,3797,647,6134,3803,674,5939,3761,682,5760,3675,668,5603,3551,637,5478,3396,600,5390,3218,560,5325,3029,520,5259,2840,481,5167,2663,442,5041,2509,406,4888,2382,374,4716,2281,349,4534,2198,332,4351,2119,327,4168,2038,332,3987,1953,348,3806,1869,372,3619,1801,397,3422,1768,411,3224,1783,408,3033,1842,395,2856,1933,386,2682,2031,396,2498,2109,421,2302,2144,445,2104,2131,459,1914,2072,479,1745,1966,519,1604,1825,571,1491,1661,613,1397,1485,643,1306,1307,680,1215,1129,738,1124,951,812,1033,773,891,942,596,969,851,418,1047,761,240,1129,670,62,1215,579,-115,1302,488,-293,1389,397,-471,1476,306,-649,1560,215,-826,1633,124,-1004,1682,33,-1182,1706,-58,-1360,1714,-149,-1537,1715,-240,-1715,1715,-331,-1893,1715,-422,-2071,1715,-513,-2248,1715,-604,-2426,1715,-695,-2604,1715,-786,-2782,1715,-877,-2960,1715,-968,-3137,1715] }, TOP = { A: 14800, B: 22400, C: 17200 }, RISE_ = { A: 10800, B: 18900, C: 13750 };      // TOP 꼭대기까지의 거리  RISE_ 치솟기 시작하는 데
/* 길 위의 자리。s 처음부터의 거리(m) */
function way(k, s) { const Q = ROAD[k], n = Q.length / 3, u = clamp(s / 200, 0, n - 1.001), i = u | 0, t = u - i, a = (1 - t) ** 3 / 6, b = (3 * t ** 3 - 6 * t * t + 4) / 6, c = (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, d = t ** 3 / 6, o = [0, 0, 0]; for (const [j, v] of [[i - 1, a], [i, b], [i + 1, c], [i + 2, d]]) { const q = clamp(j, 0, n - 1) * 3; o[0] += Q[q] * v; o[1] += Q[q + 2] * v; o[2] += Q[q + 1] * v; } if (o[1] > 1640) o[1] = 1640 + 32 * (1 - Math.exp((1640 - o[1]) / 32)); return o; }      // 꼭대기 위는 80m 쯤으로 낮게 지나간다
const bend = (k, s) => horiz(sub(way(k, s + 30), way(k, s - 30)));
/* p 에서 가장 가까운 길의 자리와, 거기까지의 수평 거리 */
function beside(k, p, a, b, d = 150) { let at = a, m = 1e12; for (let s = a; s <= b; s += d) { const q = way(k, s), r = (q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2; if (r < m) { m = r; at = s; } } return [at, Math.sqrt(m)]; }
/* 사이에 산이 없는가 */
function clear(a, b) { const d = sub(b, a), n = clamp(Math.ceil(Math.hypot(d[0], d[2]) / 60), 2, 110); for (let i = 1; i < n; i++) { const k = i / n; if (a[1] + d[1] * k < groundAt(a[0] + d[0] * k, a[2] + d[2] * k)) return false; } return true; }

/* ---------- 말 ---------- */
Object.assign(LINES.WHO, { P: ['산꼭대기', '#cfe0b0'] });
const SAY = {
  o1: ['M', '노래 금지는 몇 조예요?'], o2: ['L', '없어서 새로 만든답니다.'], o3: ['G', '다 외웠나?'], o4: ['L', '비상활주로가 있습니다. 기지 옆 고속도로입니다.'], o5: ['G', '차가 다닌다.'], o6: ['L', '규정집에는 안 다닙니다.'],
  p1: ['P', '북쪽에서 하나 들어왔다. 강을 타고 온다.'], p0: ['P', '골짜기로 들면 여기서는 안 보인다.'], q0: ['G', '눈으로 찾는다.'], q1: ['G', '오늘은 조용하군.'], q2: ['L', '규정대로 하겠습니다.'],
  see: ['P', '보였다.'], gone: ['P', '또 가렸다.'], foot: ['P', '산 밑까지 왔다!'], up: ['P', '올라온다! 여기로 온다!'], drop: ['P', '떨어뜨렸다!'], off: ['P', '빗나갔다!'], over: ['P', '북쪽으로 넘어갔다.'], hit: ['P', '맞았다. 아직 돈다.'], p2: ['P', '하나 더 온다. 동쪽 골짜기로 돈다.'], p3: ['P', '남쪽에도 하나. 호수를 타고 온다.'], w1: ['G', '여기만 노리는군.'], w2: ['L', '1월에 폭격기를 먼저 찾아낸 레이더입니다.'], all: ['P', '아직 다 보인다.'], sing: ['P', '오늘은 노래 안 하나?'], nope: ['L', '노래는 규정에 없습니다.'],
  z1: ['G', '자나?'], z2: ['L', '깨어 있습니다.'],
  rule: ['L', '규정집 12조. 볕 드는 산 앞에서는 미사일을 쏘지 않는다.'], miss: ['L', '빗나갔습니다.'], turn: ['L', '빗나갔습니다. 꺾는 적은 못 따라갑니다.'], sky: ['L', '12조 둘째 줄. 하늘 앞에서는 쏜다.'], hill: ['L', '미사일, 산에 맞았습니다.'], dry: ['L', '미사일 없습니다. 기관포 남았습니다.'], fuel: ['L', '연료 보고드립니다. 돌아갈 만큼 남았습니다.'],
  k1: ['L', '보고드립니다. 격추 하나입니다.'], k1b: ['G', '짧게 해.'], k1c: ['L', '하나.'], k2: ['L', '둘.'], k3: ['L', '셋.'], k4: ['L', '넷.'],
  t1: ['P', '작은 놈이 하나 더 보였다. 금방 숨었다.'], t2: ['P', '그 작은 놈, 또 숨었다.'], m1: ['L', '후방석에서 보고드립니다.'], m2: ['L', '여섯 시 방향 아래쪽에서 접근하는 물체는,'], m3: ['L', '적기였습니다.'], m4: ['L', '밑에서 나왔습니다. 두더지처럼.'], m5: ['L', '규정집 3조. 아래를 보려면 기체를 눕힌다.'], m6: ['L', '보고드립니다. 아래에 있습니다.'], eng: ['L', '오른쪽 엔진 멈췄습니다. 연료도 샙니다.'], drip: ['L', '보고드립니다. 연료가 샙니다.'], one: ['G', '하나로 간다.'], mk: ['L', '두더지 격추입니다. 낙하산 하나 폈습니다.'],
  air6: ['R', '강원도 산불은 등산객의 담뱃불로 밝혀졌습니다.'], smoke6: ['L', '네, 그렇게 알겠습니다.']
};
const X = {}, V3 = WAR.S, say = (id, o) => TOUR2.say(SAY[id] || id, o), alive_ = o => o.alive && !o.sunk;

/* ---------- 폭격기 ---------- */
/* leg: run 길을 따라온다(마지막 4킬로는 치솟는다)  out 떨어뜨렸거나 버리고 북쪽으로 달아난다 */
function steer(o) {
  const b = o.q, V = o.V; if (b.leg === 'run') {
    b.s += clamp(dot(sub(o.pos, way(b.k, b.s)), bend(b.k, b.s)), -4, 14); const L = V * 1.05, up = b.s > RISE_[b.k], p = way(b.k, b.s + L), r = cross(bend(b.k, b.s + L), UP); b.jink += ((up ? b.press ? 15 : 0 : b.press ? 34 : 7) - b.jink) * (up && !b.press ? .035 : .02);      /* 안 쫓기면、치솟는 동안은 흔들지 않고 곧게 겨눈다 */ return norm(sub(add(p, mul(r, b.jink * Math.sin(b.s / (b.press ? 195 : 330) + b.ph))), o.pos));
  }
  /* 달아날 때는 땅을 타고 넘는다 */
  const h = dirOf(b.to); let top = 0; for (const a of [0, 250, 500, 800, 1200, 1700]) top = Math.max(top, groundAt(o.pos[0] + h[0] * a, o.pos[2] + h[2] * a)); return norm([h[0], clamp((top + (b.leg === 'dart' || o === fight.mole ? 90 : 190) - o.pos[1]) / 900, -.30, .34), h[2]]);
}
const pull = o => { const b = o.q; return b.leg === 'out' ? 262 : b.s > RISE_[b.k] ? lerp(206, 188, ss(0, 3200, b.s - RISE_[b.k])) + (b.press ? 8 : 0) : 210 + (b.press ? 17 : 0); };
function raider(o, k, s, w) {
  put(o, way(k, s), bend(k, s + 60), 212, { guard: (by, msl) => msl ? 1 : .2 }); o.q = { k, s, leg: 'run', t: 0, ph: rand(0, 6), hp: 100, n: 2, jink: 0, press: 0, hurt: -9, to: 352, lit: 0, lit0: 0 }; o.rail = head(steer, pull, { g: 6.9, p: 3.2, k: 1.9, up: 9, down: -14, floor: 42 }); watch(o);
  showPlane(o.slot, o, 0, true);
}
/* 산에 가리면 안 보인다。눈으로 본 것과 산꼭대기가 알려 준 것을 따로 둔다 */
function watch(o) { o.eye = { told: 1e9, on: 0 }; Object.defineProperty(o.eye, 'k', { get: () => o.eye.on ? 1 : 0, set() {} }); Object.defineProperty(o.eye, 'hold', { get: () => 0, set() {} }); }
function look(w, o, dt) {
  const e = o.eye, b = o.q, me = w.me; if ((e.t = (e.t || 0) - dt) > 0) return; e.t = .12; const r = far(o, me), s = r < 6200 && (o.q.open = clear(me.pos, o.pos)); e.keep = s ? 1.3 : Math.max(0, (e.keep || 0) - .12); e.on = s || e.keep > 0 ? 1 : 0; if (!s) b.open = false; b.lit0 = b.lit; b.lit = clear(ANT, o.pos) ? 1 : 0;
}
/* 폭탄이 땅에 닿을 때까지 나아가는 거리를 빼고, 꼭대기까지 남은 거리 */
function reach(o) { const y = o.pos[1] - PEAK[1], vy = o.V * o.f[1], t = (vy + Math.sqrt(vy * vy + 2 * G0 * Math.max(1, y))) / G0; return Math.hypot(PEAK[0] - o.pos[0], PEAK[2] - o.pos[2]) - Math.hypot(o.f[0], o.f[2]) * o.V * t; }

/* ---------- 폭탄 ---------- */
const BOMB = { list: [], geo: null };
function shell() { if (BOMB.geo) return BOMB.geo; const K = SURFKIT.carve(), c = [.085, .095, .065], d = [.05, .055, .045]; K.rod([-1.05, 0, 0], [-.55, 0, 0], .07, .17, 8, c); K.rod([-.55, 0, 0], [.55, 0, 0], .19, .19, 8, c); K.rod([.55, 0, 0], [1.15, 0, 0], .19, .04, 8, c, d); for (const a of [0, 1, 2, 3]) { const y = Math.cos(a * PI / 2 + .785), z = Math.sin(a * PI / 2 + .785); K.quad([-1.35, .34 * y, .34 * z], [-.95, .34 * y, .34 * z], [-.62, .15 * y, .15 * z], [-1.25, .05 * y, .05 * z], d); } return BOMB.geo = K.geo(); }
function let_(o, wild) { const b = o.q, r = cross(o.f, o.u); for (let i = 0; i < b.n; i++) { const m = new THREE.Mesh(shell(), SURFKIT.paints()[0]); m.userData.land = 1; m.visible = false; scene.add(m); BOMB.list.push({ m, o, i, t: -.16 * i, p: null, v: null, side: i % 2 ? 1 : -1, wild }); } b.n = 0; }
/* 아무도 안 쫓으면 겨눈 데에 떨어진다。쫓기면 기체가 흔들린 만큼 빗나간다。첫 번은 마당 동쪽(끝 장면에서 연기가 보인다)、두 번째는 건물 곁과 돔 뒤 */
const AIM_ = [[[35, 0, -4], [29, 0, -34]], [[19, .4, 6], [-12, 0, -42]]];
function falls(w, dt) {
  for (const b of BOMB.list) {
    b.t += dt; if (b.t < 0) continue; if (!b.p) { const o = b.o, r = cross(o.f, o.u); b.p = add(o.pos, add(mul(r, b.side * .9), mul(o.u, -1.3))); b.v = add(mul(o.f, o.V), mul(o.u, -2)); b.m.visible = true; if (!b.wild && !o.q.press) { const q = SUMMIT.here(AIM_[X.hits ? 1 : 0][b.i % 2]), t = (b.v[1] + Math.sqrt(b.v[1] ** 2 + 2 * G0 * Math.max(1, b.p[1] - q[1]))) / G0; b.v[0] = (q[0] - b.p[0]) / t; b.v[2] = (q[2] - b.p[2]) / t; } }
    b.v = [b.v[0], b.v[1] - G0 * dt, b.v[2]]; b.p = mad(b.p, b.v, dt); const f = norm(b.v), u = flat(UP, f), r = cross(f, u); b.m.position.set(...b.p); b.m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...f), new THREE.Vector3(...u), new THREE.Vector3(...r)));
    const g_ = groundAt(b.p[0], b.p[2]); if (b.p[1] < g_ + .5) { b.end = 1; scene.remove(b.m); burst([b.p[0], g_, b.p[2]], 1.5); const d = Math.hypot(b.p[0] - PEAK[0], b.p[2] - PEAK[2]); if (d < 78 && !b.o.q.struck) { b.o.q.struck = 1; struck(w, b.p); } else if (b.i === 0 && d >= 78 && !b.o.q.struck) { X.miss++; if (d < 900) say('off', { cut: 1, keep: 2 }); } }
  }
  BOMB.list = BOMB.list.filter(b => !b.end);
}
function burst(p, k = 1) { blast(add(p, [0, 3, 0]), [0, 15, 0], k); BRIDGE.flak(add(p, [0, 10, 0]), 1.5 * k); const d = len(sub(p, view.pos)); view.shake = Math.max(view.shake, clamp(1.1 - d / 900, 0, .9)); X.fires.push({ p, t: 0, k: .7 * k, e: 0 }); }
/* 산불。떨어진 데마다 연기가 기둥으로 자란다 */
function fires(dt) { for (const q of X.fires) { q.t += dt; q.e += dt * (few ? 2.2 : 5) * Math.min(1, q.t / 4 + .25) * (q.t > 90 ? .4 : 1); const r = len(sub(q.p, view.pos)); while (q.e > 1) { q.e--; if (r > 9000) continue; const Ls = airU.uSunE.value, K = airU.uSkyE.value, d = rand(.035, .10), g_ = 14 * q.k * Math.min(1, .35 + q.t / 14); bit({ p: add(q.p, [rand(-g_, g_), 2, rand(-g_, g_)]), v: [rand(2, 5), rand(9, 17), rand(-3, 1)], r: rand(5, 9) * q.k, grow: rand(4, 7), life: rand(7, 11), col: [0, 1, 2].map(i => (Ls.getComponent(i) * .22 + K.getComponent(i) * .6) * d), a: rand(.34, .6), drag: .22 }); if (r < 2600) for (let i = 0, n = r < 300 ? 3 : 1; i < n; i++) { const a = rand(0, 2 * PI), e = Math.sqrt(Math.random()) * g_ * .8; bit({ p: add(q.p, [Math.cos(a) * e, .8, Math.sin(a) * e]), v: [rand(0, 1.5), rand(3, 8), 0], r: rand(.9, 2.1) * q.k * (r < 300 ? .8 : 1.5), grow: .6, life: rand(.35, .8), col: [.62, .20, .035], a: .62, glow: 1 }); } } } }
function struck(w, p) { X.hits++; SUMMIT.S.wob = 1; X.last = p; if (X.hits < 2) say('hit', { cut: 1, keep: 3 }); else { SUMMIT.S.broke = 1; const q = SUMMIT.here(AIM_[1][0]); if (len(sub(p, q)) > 30) burst(q, 1.1); } }
/* 두 번째로 맞은 뒤. 도는 안테나가 기울며 멈춘다 */
const stopped = () => { const e = SUMMIT.here([-36, 4.2, 30]), a = SUMMIT.here([-2.5, 15.5, -17]); return t => ({ p: add(e, [1.1 * t, .35 * t, -.9 * t]), at: a, fov: wideFov(lerp(35, 30, smooth(clamp(t / 5, 0, 1)))) }); };

/* ---------- 뒤의 산이 뜨거운가 ---------- */
/* 나에게서 본 상대 너머의 땅이 볕을 받고 있으면, 미사일은 땅의 열에 묻힌다 */
function baked(me, o) {
  const d = norm(sub(o.pos, me.pos)); let s = 60; for (let i = 0; i < 34; i++) { const q = mad(o.pos, d, s); if (q[1] > 2400) return 0; const g_ = groundAt(q[0], q[2]); if (q[1] < g_) { const e = 24, n = norm([groundAt(q[0] - e, q[2]) - groundAt(q[0] + e, q[2]), 2 * e, groundAt(q[0], q[2] - e) - groundAt(q[0], q[2] + e)]); return dot(n, HOT) > .42 ? 1 : 0; } s *= 1.17; } return 0;
}

/* ---------- 골짜기에서 쫓아가기 ---------- */
/* 산을 넘어갈 만큼은 늘 기수를 든다 */
function over(o, D, pad = 44) { const h = Math.hypot(D[0], D[2]) || 1e-3, a = [D[0] / h, D[2] / h], f = horiz(o.f); let e = D[1] / h; for (const d of [110, 220, 360, 540, 780, 1100, 1500]) { const k = smooth(d / 700), x = lerp(f[0], a[0], k), z = lerp(f[2], a[1], k), q = Math.hypot(x, z) || 1, g_ = groundAt(o.pos[0] + x / q * d, o.pos[2] + z / q * d), need = (g_ + pad - o.pos[1]) / d; if (need > e) e = need; } return norm([a[0], clamp(e, -.55, .62), a[1]]); }
/* 어디로 가면 길에서 만나는가。상대가 지나간 지 몇 초 뒤에、같은 방향으로 그 자리를 지나도록 들어간다。골짜기에 들어와 있으면 상대가 간 길을 그대로 따른다 */
const VC = 272, RC = 1420, GAP = 4.2;
function chase(w, me, o, P) {
  const b = o.q, top = TOP[b.k], [s, off] = beside(b.k, me.pos, Math.max(0, b.s - 6400), Math.min(b.s + 200, top)), h = bend(b.k, s), on = dot(horiz(me.f), h) > .45; X.lane = 0;
  if (off < 560 && on && s < b.s - 90) { X.lane = 1; const p = way(b.k, Math.min(s + me.V * 1.7, b.s + 60)); p[1] += 34 + Math.min(90, off * .16); return norm(sub(p, me.pos)); }
  if (w.t - (b.qt ?? -9) > .35 || b.q === undefined) { b.qt = w.t; let q = b.s, v = null; for (; q < top + 400; q += 250) { v = CANYON.join(me, way(b.k, q), bend(b.k, q), VC, RC); if (v[1] < (q - b.s) / o.V + GAP) break; } if (b.q === undefined || Math.abs(q - b.q) > 300) b.q = q; }
  const J = way(b.k, b.q), v = CANYON.join(me, J, bend(b.k, b.q), VC, RC), y = clamp((J[1] + 140 + Math.min(500, v[3] * .10) - me.pos[1]) / Math.max(900, v[3] * .5), -.42, .30); return norm([v[0][0], y, v[0][2]]);
}
function trail(w, P, me, t, s, base) {
  X.trk = X.t; const b = t.q; if (!b) return base(me, t, s); const near = b.open && s.r < 1350 && s.off < 1.25, D = b.leg === 'run' && !near ? chase(w, me, t, P) : s.r > (me.msl?.n > 0 && !X.hot ? 880 : 620) ? s.dir : s.a; X.want = D;
  return CANYON.route(w, me, over(me, D, near && s.r < 700 ? 24 : 44), near ? 26 : 38);
}

/* ---------- 눈금 ---------- */
/* 산꼭대기의 레이더 화면。북쪽이 위。도는 빛이 지나간 자리에, 산 위로 나온 것만 찍힌다 */
const SCOPE = { R: 14500 };
function scope(w, dt) {
  const a0 = clamp(1 - V3.black * 1.6, 0, 1); if (a0 <= 0 || V3.shot) return; const low = H < 480, R = low ? 37 : 48, x = Math.max(22, SL + 14) + R, y = (low ? 104 : 124) + R, k = R / SCOPE.R; const turn = SUMMIT.S.turn; g.save(); g.globalAlpha *= a0; g.shadowColor = 'rgba(3,9,20,.6)'; g.shadowBlur = 6; g.fillStyle = 'rgba(8,24,16,.62)'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = X.hits ? 'rgba(255,140,110,.85)' : 'rgba(190,240,190,.55)'; g.lineWidth = 1.2; g.stroke(); g.beginPath(); g.arc(x, y, R / 2, 0, 7); g.strokeStyle = 'rgba(190,240,190,.18)'; g.stroke(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
  for (let i = 0; i < 9; i++) { const a = turn - i * .075, q = [x + Math.sin(a) * R, y - Math.cos(a) * R]; g.strokeStyle = `rgba(150,255,160,${.5 * (1 - i / 9) ** 2})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(...q); g.stroke(); }
  const at = p => [x + (p[0] - PEAK[0]) * k, y + (p[2] - PEAK[2]) * k]; g.fillStyle = 'rgba(210,255,200,.9)'; g.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
  for (const o of w.a) { const b = o.q; if (!b || !alive_(o)) continue; const d = sub(o.pos, PEAK), a = (Math.atan2(d[0], -d[2]) + 2 * PI) % (2 * PI), gap = (turn - a + 2 * PI) % (2 * PI); if (gap < .16 && b.lit) { b.blip = { p: at(o.pos), t: 1 }; } if (b.blip) { b.blip.t -= dt * .235; if (b.blip.t > 0) { g.globalAlpha = a0 * b.blip.t; g.fillStyle = '#ff6a5a'; g.beginPath(); g.arc(...b.blip.p, 2.7, 0, 7); g.fill(); } } } g.globalAlpha = a0;
  if (X.ghost && (X.ghost.t -= dt * .28) > 0) { g.globalAlpha = a0 * X.ghost.t; g.fillStyle = '#ff6a5a'; g.beginPath(); g.arc(...at(X.ghost.p), 2, 0, 7); g.fill(); g.globalAlpha = a0; }
  { const p = at(w.me.pos), f = horiz(w.me.f); g.translate(...p); g.rotate(Math.atan2(f[0], -f[2])); g.fillStyle = '#a9d3ff'; g.beginPath(); g.moveTo(0, -4.6); g.lineTo(3.2, 3.6); g.lineTo(0, 2); g.lineTo(-3.2, 3.6); g.closePath(); g.fill(); } g.restore();
}

/* ---------- 두더지 ---------- */
/* 미그-21 하나가 골짜기로 뒤를 밟아 온다。이쪽이 지나간 길을 그대로、조금 낮게 따라오므로 산에 부딪치지 않는다
   노래가 없어서 끊길 것도 없다。뒤에 붙으면 허락이 규정대로 길게 보고하고、보고가 끝날 무렵 쏜다。보고가 시작되자마자 꺾으면、쏘지 못하고 앞으로 지나간다
   두 번째로 올 때는、기체를 눕혀 아래를 보면 먼저 찾는다
   st: ''(기다림) hint(산꼭대기가 잠깐 봤다) come(밟아 온다) tell(보고 중) shot(쐈다) pass(앞으로 지나간다) done */
const LAG = [5.8, 1.9], SWERVE = { break: 1, barrel: 1, scissors: 1, spiral: 1, splits: 1, immel: 1 };      // LAG 몇 초 뒤를 밟는가: 처음, 쏠 때
const past = t => { const L = X.path; let i = L.length - 1; while (i > 0 && L[i].t > t) i--; const a = L[i], b = L[Math.min(L.length - 1, i + 1)], k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 0; return a.p.map((v, j) => lerp(v, b.p[j], k)); };
/* 지나간 길을 늦게 따라간다 */
function creep(o, w, dt) {
  const m = X.mole, at = t => { const q = past(t).map((v, j) => (v * 2 + past(t - .35)[j] + past(t + .35)[j]) / 4); q[1] = Math.max(groundAt(q[0], q[2]) + 44, q[1] - m.low); return q; }, T = X.t - m.lag, p = at(T), v = mul(sub(p, o.pos), 1 / Math.max(dt, 1e-3)), V = clamp(len(v), 120, 460), f = norm(sub(at(T + .3), at(T - .3))), a = sub(f, m.f || f), up = add(mul(UP, G0), mul(a, V / Math.max(dt, 1e-3))); m.f = f; m.u = norm(add(mul(m.u || UP, 1 - Math.min(1, dt * 4)), mul(norm(up), Math.min(1, dt * 4)))); const aim = norm(sub(w.me.pos, p)), k = m.st === 'tell' ? .8 : .25;
  Object.assign(o, { pos: p, f, V, n: 2, w: 0, aoa: 0, thr: 1, ground: groundAt(p[0], p[2]), nose: norm(add(mul(f, 1 - k), mul(aim, k))) }); o.u = o.cu = flat(m.u, o.nose); o.M = V / soundV(p[1]);
}
/* 지나친 다음。꺾인 뒤에는 따라 돌지 못하고 곧장 앞질러 나가고、앞에서 좌우로 흔들다가、북쪽 산을 넘어 달아난다 */
function dart(o) {
  const m = X.mole, me = fight.me, F = horiz(me.f), x = dot(sub(o.pos, me.pos), me.f), d = far(o, me); if (!m.front) {
    if ((x > -170 || d < 260) && !m.by) { m.by = 1; SCENE.passBy(o); view.shake = Math.max(view.shake, clamp(1.1 - d / 420, .25, 1)); } if (x > 90 || m.t > 3.4) { m.front = m.t; m.way = horiz(o.f); }
    if (!m.dodge && x < -50) { m.way = horiz(sub(add(me.pos, add(mul(F, me.V * .4), mul(cross(F, UP), 36 * m.side))), o.pos)); m.top = me.pos[1] + me.f[1] * me.V * .4 + 12; }      // 안 꺾었으면、바로 옆을 스친다
    return over(o, norm(add(m.way, [0, clamp((m.top - o.pos[1]) / 230, -.36, .36), 0])), 30);
  }
  const t = m.t - m.front, j = X.t - (m.jerk || -9); if (j < 1.5) return over(o, norm(add(m.way, [cross(m.way, UP)[0] * 1.3 * m.side, -.35, cross(m.way, UP)[2] * 1.3 * m.side])), 34); if (t > (m.dodge ? 9 : 2.6)) { o.q.leg = 'out'; return steer(o); } m.way = norm(add(mul(m.way, .982), mul(F, .018))); return over(o, norm(add(m.way, add(mul(cross(m.way, UP), .42 * m.side * Math.sin(t * 1.35)), [0, .10 * Math.sin(t * .95), 0]))), 70);
}
const rush = o => { const m = X.mole, V = fight.me.V; if (o.q.leg === 'out') return m.dodge ? 300 : 345; if (!m.front) return V + 165; const t = m.t - m.front; return m.dodge ? t < .8 ? V + 90 : Math.min(V, 265) + 6 : Math.min(V, 300) + 115; };
function sneak(w, P, dt, once) {
  const me = w.me, M = w.mole, m = X.mole, L = X.path; if (!L.length || X.t - L.at(-1).t >= .1) { L.push({ t: X.t, p: me.pos.slice() }); if (L.length > 100) L.shift(); } if (!me.alive || m.st === 'done') return; m.t += dt; const go = st => { m.st = st; m.t = 0; }, t = w.foe, q = t?.q, k = q?.k;
  if (m.st && m.st !== 'hint' && !alive_(M)) { m.t2 = (m.t2 || 0) + dt; if (m.t2 > .9 && once('mk')) say('mk', { keep: 4 }); if (m.t2 > 2) go('done'); return; }
  if (m.st === '') {
    /* 쫓는 데 한창일 때。골짜기 안에서、치솟기 전에 */
    const ok = (k === 'B' && m.n < 1 || k === 'C' && m.n < 2) && alive_(t) && q.leg === 'run' && q.t > 9 && q.s < RISE_[k] - 3000 && me.pos[1] - me.ground < 560 && !me.move && far(t, me) > 380 && X.path.length > 70; m.calm = ok ? (m.calm || 0) + dt : 0; if (m.calm > 2.5 && !COMM.busy()) { go('hint'); say(m.n ? 't2' : 't1', { keep: 3 }); X.ghost = { p: add(past(X.t - 7.5), [0, 400, 0]), t: 1 }; }
  } else if (m.st === 'hint') {
    if (m.t > 4.4 && !COMM.busy()) { Object.assign(m, { lag: LAG[0], low: 92, f: null, u: null, bank: 0, seen: 0, side: m.n ? -1 : 1, way: null, dodge: 0, shed: 0, jerk: -9 }); put(M, past(X.t - m.lag), horiz(me.f), me.V, { guard: (by, msl) => msl ? 1 : .3 }); M.q = null; JETS.pods(M, 1); M.sly = 1; M.hide = true; M.rail = { k: 'creep', fly: creep }; showPlane(M.slot, M, 0, true); go('come'); }
  } else if (m.st === 'come') {
    m.lag = Math.max(LAG[1], m.lag - dt * .66); m.low = lerp(92, 30, ss(LAG[0], LAG[1], m.lag)); m.bank = me.u[1] < .52 ? m.bank + dt : 0;
    if (m.n && !m.seen && m.bank > .35) { m.seen = 1; M.sly = 0; LOOKOUT.show(M, 8); say('m6', { cut: 1, keep: 2 }); }
    if (m.lag <= LAG[1] + .01) { go('tell'); m.s0 = JETS.S.stick.slice(); m.held = 0; if (!m.seen) { say('m1', { cut: 1, keep: 3 }); say('m2', { keep: 4 }); } }
  } else if (m.st === 'tell') {
    m.low = Math.max(4, m.low - dt * 14); const [x, y] = JETS.S.stick, n = Math.hypot(x, y), n0 = Math.hypot(...m.s0), flip = n > .72 && (n0 < .38 || (x * m.s0[0] + y * m.s0[1]) / (n * n0) < .64); m.held = flip ? m.held + dt : 0; if (!flip && m.t > .5) m.s0 = m.s0.map((v, i) => lerp(v, JETS.S.stick[i], Math.min(1, dt * 1.5)));
    if (me.move && SWERVE[me.move.id] && me.move.t > .05 || m.held > .15) { m.dodge = m.ever = 1; TOUR2.T.early++; SCENE.S.pop = { t: 0, ok: 1, r: 0 }; view.shake = Math.max(view.shake, .35); try { navigator.vibrate?.([14, 40, 14]); } catch {} return by_(w, go); }
    if (m.t > (m.seen ? 4.2 : 3.1)) { if (M.msl) { M.msl.rest = 0; fox(w, M, me); } m.hp = me.hp; go('shot'); }
  } else if (m.st === 'shot') {
    m.low = Math.max(4, m.low - dt * 14); m.lag = Math.max(.8, m.lag - dt * .9); const live_ = w.missiles.some(q => q.by === M && q.live && q.tgt); if (me.hp < m.hp - 4 && !m.hit) { m.hit = 1; X.eng = 1; me.push = .74; COMM.clear(); say('m3', { keep: 3 }); say('m4', { keep: 5 }); say('eng', { keep: 7 }); say('one', { keep: 8 }); } if (m.t > .5 && !live_ || m.t > 5) by_(w, go);
  } else if (m.st === 'pass') {
    let d_ = 0; if (m.t < 8) LOOKOUT.show(M, 1); if (!m.said && m.t > .7) { m.said = 1; if (!m.hit) { say('m3', { cut: 1, keep: 3 }); if (m.n === 1) say('m4', { keep: 4 }); } } if (m.t > 9 && m.n === 1 && !COMM.busy() && once('m5')) say('m5', { keep: 3 }); const bird = !m.dodge && m.shed < (m.n < 2 ? 2 : 1) && w.missiles.find(q => q.live && q.tgt === M && len(sub(q.pos, M.pos)) < 430); if (bird) { m.shed++; m.jerk = X.t; lose(bird, 'turn'); }      // 안 꺾은 사람에게는、처음에는 두 발、다음에는 한 발을 산 쪽으로 꺾어 흘린다
    if (m.t > 7 && (d_ = far(M, me)) > 2000 && (d_ > 5200 || !clear(me.pos, M.pos)) || m.t > 30) { WAR.park(M); go(m.n > 1 ? 'done' : ''); m.calm = 0; }
  }
}
/* 앞으로 지나간다 */
function by_(w, go) {
  const M = w.mole, m = X.mole, me = w.me, F = horiz(me.f), R = cross(F, UP), g_ = s => groundAt(me.pos[0] + F[0] * 200 + R[0] * 130 * s, me.pos[2] + F[2] * 200 + R[2] * 130 * s); m.n++; m.said = m.front = m.by = 0; m.side = g_(1) < g_(-1) ? 1 : -1; M.sly = 0; M.q = { k: 'B', s: 0, leg: 'dart', t: 0, ph: 0, hp: 100, n: 0, jink: 0, press: 0, hurt: -9, to: 348, lit: 0, lit0: 0 };
  m.way = horiz(add(sub(add(me.pos, mul(R, 38 * m.side)), M.pos), mul(F, 260))); m.top = me.pos[1] + 14; M.V = Math.max(M.V, me.V + 120); M.air = null; FLYER.take(M); M.rail = head(dart, rush, { g: 7.2, p: 3.6, k: 2.0, up: 46, down: -30, floor: 40 }); LOOKOUT.show(M, 6); go('pass');
}

/* ---------- 떠나기 전 ---------- */
/* 아침의 주기장。날개 밑에서 탄약 상자에 앉아 규정집을 외우는 허락과、바퀴 옆의 정비사。규정이 와서 묻는다 */
const YARD = 'yard76'; REALM.WHERE[YARD] = { ...REALM.WHERE.july50 }; REALM.STRIP[YARD] = REALM.STRIP.dawn76; BASE.PLAN[YARD] = { plane: 'f4d', L: [...BASE.PLAN.dawn76.L, ['plane', 232, 66, -60]] };
const SET = { G: null }, FAT = { c: [.085, .092, .052], t: [.080, .086, .050], cap: [.060, .066, .036] }, SUIT = { c: [.095, .105, .060], t: [.090, .098, .058], cap: [.030, .026, .022] };
function stage() {
  if (!SET.G) { const K = SURFKIT.carve(), C = SURFKIT.C, G = SET.G = new THREE.Group(); G.userData.land = 1;
    K.block(-.55, .55, 0, .46, -.34, .34, C.wood, C.sand); K.block(-.50, .50, .46, .50, -.30, .30, C.wood); SQUID.man(K, 0, .02, 0, { ...SUIT, face: 20, sit: 1, arms: [[.40, .92, -.13], [.40, .92, .13]] }); K.hexa([[.33, .50, -.17], [.58, .56, -.17], [.58, .56, .17], [.33, .50, .17]], [[.33, .53, -.17], [.57, .59, -.17], [.57, .59, .17], [.33, .53, .17]], [.32, .30, .24], [.55, .53, .46]);      // 무릎 위의 규정집
    SQUID.man(K, -2.6, 0, -2.3, { ...FAT, face: 35, arms: [[.28, 1.52, -.14], [.18, 1.02, .22]] }); SQUID.man(K, 2.9, 0, -.7, { ...SUIT, face: 196, arms: [[.10, .80, -.26], [.16, .98, .22]] }); K.rod([2.72, .86, -.98], [2.72, 1.08, -.98], .15, .12, 9, [.42, .42, .39]);
    /* 미사일을 얹은 손수레 */
    K.block(-5.6, -3.2, .42, .50, .7, 1.7, C.olive2); for (const z of [.95, 1.45]) { K.rod([-5.9, .66, z], [-3.25, .66, z], .065, .065, 8, [.50, .50, .48]); K.rod([-3.25, .66, z], [-3.02, .66, z], .065, .02, 8, C.dark); for (const x of [-5.8, -3.6]) for (const a of [.785, 2.356]) K.quad([x - .16, .66 + Math.sin(a) * .28, z + Math.cos(a) * .28], [x + .12, .66 + Math.sin(a) * .07, z + Math.cos(a) * .07], [x + .12, .66 - Math.sin(a) * .07, z - Math.cos(a) * .07], [x - .16, .66 - Math.sin(a) * .28, z - Math.cos(a) * .28], [.42, .42, .40]); } for (const x of [-5.1, -3.7]) for (const z of [.72, 1.68]) K.wheel(x, z, .20, .10, .20, 9); K.rod([-3.2, .44, 1.2], [-2.2, .62, 1.2], .03, .03, 5, C.steel);
    G.add(new THREE.Mesh(K.geo(), SURFKIT.paints()[0])); const b = SURFKIT.blot(); b.scale.set(1.9, 1.5, 1); b.position.set(-.3, .03, .1); G.add(b); G.traverse(o => { o.userData.land = 1; }); }
  const q = BASE.at(...SPOT_); BASE.set(SET.G, q.p, norm(add(mul(q.f, FACE_[0]), mul(q.r, FACE_[1])))); scene.add(SET.G); SET.G.updateMatrixWorld(true); BASE.on(YARD);
}
const SPOT_ = [221, 57], FACE_ = [-.5, .87], inYard = p => new THREE.Vector3(...p).applyMatrix4(SET.G.matrixWorld).toArray();
CODA.SHOTS.rules = {
  sky: 1, cap: '1976년 5월 12일 아침, 대구', T: 15.4, talk: [[1.5, 'o1'], [3.5, 'o2'], [6.6, 'o3'], [8.1, 'o4'], [11.2, 'o5'], [12.7, 'o6']].map(([t, id]) => [t, { who: SAY[id][0], s: SAY[id][1] }]),
  load: async () => { await Promise.all([REALM.load(YARD), needKit('f4d')]); },
  in() { if (REALM.S.on !== YARD) REALM.show(YARD); WX.set('clear'); stage(); SET.hide = (fight?.all || []).filter(o => !o.unseen); for (const o of SET.hide) o.unseen = 1; CODA.quiet(0, .2); FOLEY.wind(.05, .6); bits.length = 0; post.cut(); },
  step() {}, draw() {},
  cam() { const t = CODA.S.t, one = t < 6.1, k = one ? smooth(t / 6.1) : smooth((t - 6.1) / 9.3), e = inYard(one ? VIEW_.a[0].map((v, i) => lerp(v, VIEW_.a[1][i], k)) : VIEW_.b[0].map((v, i) => lerp(v, VIEW_.b[1][i], k))), a = inYard(one ? VIEW_.a[2] : VIEW_.b[2]), f = norm(sub(a, e)); cam.pit = 0; CX = W / 2; CY = H / 2; view.look = 0; view.shake = 0; view.f = f; view.u = UP; view.fov = wideFov(one ? VIEW_.a[3] : VIEW_.b[3]); if (!one && !SET.cut) { SET.cut = 1; post.cut(); } if (one) SET.cut = 0; aimCamera(e, f, view.u, view.fov, true); return true; },
  out() { scene.remove(SET.G); BASE.off(); for (const o of SET.hide || []) o.unseen = 0; SET.hide = []; FOLEY.wind(0); CODA.quiet(1, .2); bits.length = 0; }
};
const VIEW_ = { a: [[9.5, 1.5, 7.5], [8.2, 1.5, 6.6], [-.6, 1.5, -1.2], 30], b: [[-6.4, 1.35, 3.4], [-5.9, 1.4, 3.1], [3.0, 1.35, -.9], 30] };

/* ---------- 꼭대기에서 ---------- */
/* 팬텀이 터 위로 지나간다。az 가는 방향  t0 머리 위를 지나는 때  side 옆으로 비킨 거리 */
function pass_(w, e, { az, t0, side = 0, up = 58, V = 215 }) { const me = w.me, D = dirOf(az), R = cross(D, UP), by = add(e, add(mul(R, side), [0, up, 0])); me.rail = { k: 'still', fly(o) { o.thr = .9; } }; let heard = 0; const at = t => add(by, mul(D, (t - t0) * V)), go = t => { const p = at(t); Object.assign(me, { pos: p, V, f: D, nose: norm([D[0], .02, D[2]]), ground: 0, n: 1 }); me.u = me.cu = flat(spin(UP, D, .05 * Math.sin(t * .9)), me.nose); if (!heard && t > t0 - 1.1) { heard = 1; SCENE.passBy(me); } return p; }; go.at = at; return go; }
const LOOK6 = { e: [-17.2, 2.1, 24.5], at: [3.5, 9.6, -12] };
function* crown(w, P) {      // 끝。안테나는 아직 돈다
  const me = w.me, T = 10.6; yield* TOUR.fade(1, .5); P.hold = { thr: .8 }; V3.tags = []; COMM.goal(null); X.mole.st = 'done'; if (alive_(w.mole)) WAR.park(w.mole); for (const o of [...w.a, w.mole]) o.unseen = 1; X.show = 1; bits.length = 0; FOLEY.wind(.05, .5); const e0 = SUMMIT.here(LOOK6.e), fly_ = pass_(w, e0, { az: 203, t0: 5.0, side: -5, up: 52, V: 190 });      // 돔 뒤에서 솟아 머리 위로 지나, 남쪽 집으로
  film(t => { const k = smooth(clamp(t / 9, 0, 1)), e = SUMMIT.here([LOOK6.e[0] + 1.5 * k, 2.1, LOOK6.e[2] - 2 * k]), p = (fly_(t), fly_.at(Math.min(t, 4.76))), a = SUMMIT.here(LOOK6.at), u = ss(2.5, 4.5, t) * (1 - ss(5.0, 7.0, t)), d = norm(sub(a, e)), q = norm(sub(p, e)), f = norm(add(mul(d, 1 - .74 * u), mul(q, .74 * u))); return { p: e, f, u: UP, fov: wideFov(38), lo: 1 }; }, T + 2);
  let t = 0, n = 0; const L = [[.7, 'all'], [5.9, 'sing'], [7.9, 'nope']]; while (t < T) { const dt = yield; t += dt; V3.black = Math.max(1 - ss(0, .5, t), ss(T - .6, T - .05, t)); while (n < L.length && t > L[n][0]) { say(L[n][1], { cut: !n, keep: 6 }); n++; } } FOLEY.wind(0); V3.black = 1; V3.shot = null; X.show = 0;
}

/* ---------- 임무 6 ---------- */
const START = { p: [-6150, 905, -9960], az: 84, V: 262 };
/* 들어오는 길。산허리를 스치고 크게 돌아、호수 쪽으로 나온다。.6초마다 한 점(tools/land/join76.py) */
const ENTRY = [-6786,896,-10818,-6713,896,-10698,-6641,898,-10578,-6566,903,-10459,-6487,910,-10343,-6395,912,-10237,-6287,910,-10147,-6165,902,-10077,-6032,891,-10032,-5894,881,-10010,-5753,872,-10007,-5613,868,-10016,-5474,866,-10031,-5334,866,-10046], STEP_ = .6;
function glide(me) {
  const n = ENTRY.length / 3; let t = 0; const go = o => { const u = clamp(t / STEP_, 0, n - 3.001), i = u | 0, k = u - i, at = (a, b, c, d) => [0, 1, 2].map(j => ENTRY[i * 3 + j] * a + ENTRY[i * 3 + 3 + j] * b + ENTRY[i * 3 + 6 + j] * c + ENTRY[i * 3 + 9 + j] * d), p = at((1 - k) ** 3 / 6, (3 * k ** 3 - 6 * k * k + 4) / 6, (-3 * k ** 3 + 3 * k * k + 3 * k + 1) / 6, k ** 3 / 6), v = mul(at(-((1 - k) ** 2) / 2, (3 * k * k - 4 * k) / 2, (-3 * k * k + 2 * k + 1) / 2, k * k / 2), 1 / STEP_), a = mul(at(1 - k, 3 * k - 2, 1 - 3 * k, k), 1 / STEP_ ** 2), V = len(v), f = mul(v, 1 / V), g_ = add(a, mul(UP, G0)), q = sub(g_, mul(f, dot(g_, f))), G = len(q) / G0, al = clamp(G * 1.25, 0, 11) * D2, u_ = norm(q); Object.assign(o, { pos: p, V, f, n: G, w: 0, aoa: al / D2, thr: .9, ground: groundAt(p[0], p[2]), nose: norm(add(f, mul(u_, Math.tan(al)))) }); o.u = o.cu = flat(u_, o.nose); };
  go(me); me.rail = { k: 'glide', fly(o, w, dt) { t += dt; go(o); } };
}
const N6 = {
  me: 'f4d', foe: 'su7', types: ['mig21'], realm: ID, vox: INTERCOM.packs, reins: 7.2, free: false, nodive: true,
  cast(w) { w.lead = WAR.join(w, 'f4d', 0, { guard: SAFE }); w.a = [w.foe, WAR.join(w, 'su7', 1), WAR.join(w, 'su7', 1)]; w.mole = WAR.join(w, 'mig21', 1); },
  parts: [function* (w, P) {
    const me = w.me, again = P.same, got = {}, once = k => got[k] ? 0 : got[k] = 1, f = dirOf(START.az), at = (back, V = START.V) => { put(me, add(START.p, mul(f, -back)), f, V); show(w); }; Object.assign(X, { t: 0, hits: 0, miss: 0, fires: [], n: 0, out: 0, hot: 0, hotT: 0, seen: 0, try_: 0, path: [], ghost: null, eng: 0, show: 0, last: null, owe: 0, mole: { st: '', t: 0, n: 0 } }); w.free_ = tidy; BOMB.list = []; me.push = 1; window.ENDED = '';
    WX.set({ haze: 34000 }); SUMMIT.raise(PEAK); for (const o of [...w.a, w.mole]) WAR.park(Object.assign(o, { q: null, unseen: 0 })); WAR.park(w.lead); P.mute = 1; P.sing = 0; P.quiet = 1; P.hushed = 1; V3.tags = [];
    if (!again) { P.paint = () => { SUMMIT.step(V3.dt || 0); SUMMIT.glow(); }; yield* RISE.go(w, P, { title: { no: '임무 6', name: '규정대로', when: '1976년 5월 12일 오후, 강원도' }, score: 0, place() { at(0); glide(me); raider(w.a[0], 'A', 1340, w); }, say: [[.7, 'p1'], [3.7, 'p0'], [7.3, 'q0'], [9.3, 'q1'], [11.1, 'q2']].map(([t, id]) => [t, { who: SAY[id][0], s: SAY[id][1] }]), join: { T: 6.6, cam: [[21, -12, 2.2], [6, -17, 3.6], [-14, -8, 4.6]], fov: [33, 37, 46], lead: 2 }, place_: { T: 6.6, in() { at(0); FOLEY.wind(.05, .5); const e0 = SUMMIT.here(LOOK6.e), fly_ = pass_(w, e0, { az: 352, t0: 4.5, side: -7 }); film(t => { const k = smooth(t / 6.6), e = SUMMIT.here([LOOK6.e[0] + 2.2 * k, 2.1, LOOK6.e[2] - 3 * k]), p = fly_(t), a = SUMMIT.here(LOOK6.at), d = norm(sub(a, e)), u = ss(4.3, 5.6, t) * .30, q = norm(sub(p, e)); return { p: e, f: norm(add(mul(d, 1 - u), mul(q, u))), u: UP, fov: wideFov(lerp(37, 41, k)), lo: 1 }; }, 9); }, out() { me.rail = null; me.air = null; FOLEY.wind(0); } } }); me.rail = null; me.air = null; } else { at(0); raider(w.a[0], 'A', 2300, w); moveCamera(0, true); post.cut(); Object.assign(V3, { black: 0, lift: 1 }); }
    TOUR2.sortie(w, P, on => dt => {}, {}, { call() {}, shout() {}, cut() {}, clear() {}, early() {}, still() {}, trick() {}, smoke() {}, lost() {}, relief() {}, hurt() {}, bird() {}, slip() {}, low() {}, leak: () => { if (!X.mole.hit) say('drip', { keep: 4 }); }, bingo: () => say('fuel', { keep: 6 }), miss: () => { if (P.peace) return; if (!COMM.busy()) say(X.hot ? 'hill' : w.foe?.q?.leg === 'run' && !w.foe.q.up && once('turn') ? 'turn' : 'miss', { keep: 2 }); if (me.msl && !me.msl.n && once('dry')) say('dry', { keep: 5 }); } }, (o, how) => { if (how !== 'mine') return; X.n++; if (o === w.mole) return; if (late()) { X.owe = X.n; return; } say('k' + Math.min(4, X.n), { cut: 1, keep: 2 }); if (X.n === 1) { say('k1b', { keep: 8 }); say('k1c', { keep: 10 }); } });
    P.mute = 0; P.sing = 0; P.quiet = 1; P.hushed = 1; P.near = 240; V3.tags = []; { const g0 = me.guard; me.guard = (by, msl) => g0(by, msl) * (msl && me.hp < 64 ? .5 : 1); }      // 두 번째로 맞은 것만으로는 안 떨어진다
    me.skim = q => CANYON.guard(w, q); const base = P.track; P.track = (o, t, s) => trail(w, P, o, t, s, base);
    const step = P.each; P.each = dt => { X.t += dt; if (X.show) return; step(dt); fly(w, P, dt, got, once); falls(w, dt); if (!P.peace) sneak(w, P, dt, once); if (X.owe && !late() && !COMM.busy()) { say('k' + Math.min(4, X.owe), { keep: 2 }); X.owe = 0; }      // 보고하는 동안 떨어뜨린 것은 보고가 끝나고 센다
      { const o = near_(w); SUMMIT.shoot(o, dt, o?.q.lit); } }; P.paint = () => { const dt = V3.dt || 0; fires(dt); SUMMIT.step(dt); SUMMIT.glow(); }; P.over = () => { scope(w, V3.real || 0); const m = X.mole; if (m.st === 'tell' && m.seen && alive_(w.mole)) LOOKOUT.edge(w.mole, '#ff5a48', w.t % .4 < .26 ? 1 : .4); };
    setFoe(w, w.a[0], 1); P.hold = null; if (again) say('p1', { keep: 4 }); X.at = [0]; let calm = 0;
    while (true) {
      const dt = yield; if (!COMM.S.goal && X.t > .6) COMM.goal('산꼭대기 레이더를 지킨다'); const cur = w.a.filter(o => o.q && alive_(o) && o.q.leg === 'run'); calm = cur.length ? 0 : calm + dt;
      const n = w.a.filter(o => o.q).length; if (n < 3 && !late() && !X.owe && (calm > 4 || X.t - X.at[n - 1] > [84, 118][n - 1])) { X.at.push(X.t); raider(w.a[n], 'ABC'[n], 0, w); say(n === 1 ? 'p2' : 'p3', { keep: 5 }); if (n === 1) { say('w1', { keep: 7 }); say('w2', { keep: 10 }); } }
      if (X.hits > 1) { window.ENDED = 'base'; WAR.fail('레이더가 멈췄다', null, { tip: '골짜기에서 치솟는 놈부터 쏜다', cam: stopped() }); while (true) yield; }
      if (n === 3 && !cur.length && !BOMB.list.length && calm > 1) { const o = w.a.find(o => alive_(o) && o.q.leg === 'out'); if (!o) break; if (!COMM.busy() && (o.q.t > 17 || o.q.t > 6 && far(o, me) > 3600)) { say('over', { cut: 1, keep: 2 }); yield* wait(1.5); break; } }
    }
    window.ENDED = 'clear'; P.peace = 1; P.mute = 1; COMM.done('임무 완료'); try { navigator.vibrate?.([30, 60, 30]); } catch {} yield* wait(1.7); yield* crown(w, P); yield* TOUR2.report(w, P, 106);
  }]
};
/* 두더지의 보고가 끝나지 않았는가。그동안은 다른 말로 끊지 않는다 */
const late = () => { const m = X.mole; return m.st === 'tell' || m.st === 'shot' || m.st === 'pass' && m.t < (m.hit && m.n === 1 ? 10 : 5); };
/* 산꼭대기에 가장 가까이 온 적 */
const near_ = w => w.a.reduce((a, o) => o.q && alive_(o) && o.q.leg === 'run' && (!a || len(sub(o.pos, PEAK)) < len(sub(a.pos, PEAK))) ? o : a, null);
function tidy() { for (const b of BOMB.list) scene.remove(b.m); BOMB.list = []; WX.set('clear'); SUMMIT.strike(); FOLEY.wind(0); }
function fly(w, P, dt, got, once) {
  const me = w.me, t = w.foe; for (const o of w.a) {
    const b = o.q; if (!b) continue; if (!alive_(o)) { if (!b.dead) b.dead = 1; if (o.crashed && !b.fire && !o.sunk) { b.fire = 1; X.fires.push({ p: [o.pos[0], groundAt(o.pos[0], o.pos[2]), o.pos[2]], t: 0, k: 1.1, e: 0 }); } continue; }
    b.t += dt; look(w, o, dt); const r = far(o, me), A = LOOKOUT.aimOn(o, me); b.press = b.leg === 'run' && r < 1100 && A.tail < 1.2 && A.nose < .5 ? 1 : 0; if (o.hp < b.hp - .01) b.hurt = w.t; b.hp = o.hp;
    if (b.leg === 'run') {
      const up = b.s > RISE_[b.k]; if (up && !b.up) { b.up = 1; say('up', { cut: 1, keep: 2 }); } const near = reach(o), wild = w.t - b.hurt < 4 || w.missiles.some(m => m.by === me && m.live && m.prey === o); if (b.up && near <= (wild ? 250 : 34) && o.pos[1] > PEAK[1] + 50 && o.f[1] < .07) { let_(o, wild); b.leg = 'out'; b.t = 0; X.out++; }
      if (o === t && !up && !b.foot && b.s > RISE_[b.k] - 2300 && !late()) { b.foot = 1; say('foot', { keep: 2 }); } if (b.k === 'C' && b.t > 15 && !X.mole.st.replace('done', '') && !COMM.busy() && b.s < RISE_.C - 5200 && once('doze')) { say('z1', { keep: 2 }); say('z2', { keep: 5 }); }
      if (o === t && !up && b.t > 3 && !COMM.busy()) { if (b.lit && !b.lit0 && !b.told) { b.told = 1; say('see', { keep: 1 }); } else if (!b.lit && b.lit0 && b.told === 1) { b.told = 2; say('gone', { keep: 1 }); } }
    } else if (b.t > 22 || b.t > 9 && r > 6500) WAR.park(o);
  }
  /* 미사일 */
  if (t?.q && alive_(t) && t.q.leg) { if ((X.hotT -= dt) <= 0) { X.hotT = .1; X.hot = baked(me, t); } const A_ = me.msl, low = t === w.mole && !X.mole.dodge, q = sub(t.pos, me.pos), r = len(q); if ((X.hot || low) && A_) { A_.lock = 0; A_.on = false; if (ask.msl > 0 && A_.n) { ask.msl = ask.keep = 0; hint(X.hot ? '볕 드는 산이 뒤에 있어 잡히지 않습니다' : '땅에 붙어 있어 잡히지 않습니다'); if (X.hot && !late() && once('rule')) say('rule', { keep: 2 }); } } /* 못 꺾은 사람에게서는 땅에 붙어 달아난다 */ if (X.hot && r < 2400 && r > 500 && t.q.open && between(me.nose, mul(q, 1 / r)) < .09) { X.try_ = (X.try_ || 0) + dt; if (X.try_ > 1.4 && !COMM.busy() && once('rule')) say('rule', { keep: 2 }); }
    if (t.q.up && !X.hot && A_?.n > 0 && t.q.s > RISE_[t.q.k] + 500 && r < 2600 && between(t.f, q) < 1.1 && !late() && !COMM.busy() && once('sky')) say('sky', { keep: 1.5 }); }      // 치솟으면 하늘이 뒤에 온다. 미사일을 쓸 때다
  /* 손을 떼고 있으면 만날 데로 기운다。골짜기 안에서는 돌 수 있는 만큼만 속도를 낸다 */
  const far_ = t?.q && alive_(t) && t.q.leg === 'run' && !(t.q.open && far(t, me) < 1350); P.loaf = far_ ? 1 : 0; P.cruise = X.lane ? 276 : me.pos[1] - groundAt(me.pos[0], me.pos[2]) > 420 ? 312 : 268;
  X.idle_ = Math.hypot(...JETS.S.stick) < .06 && X.t - (X.trk ?? -9) > .2 && !me.move ? (X.idle_ || 0) + dt : 0;      // 조종간도 따라가기도 안 잡은 초
  if (far_) { const d = over(me, chase(w, me, t, P)), h = horiz(d); ease(w, h, d[1], 3.4, dt); } else if (t?.q && alive_(t) && t.q.leg === 'run' && X.idle_ > .45) { const d = over(me, [me.f[0], Math.max(me.f[1], -.10), me.f[2]], 70); ease(w, horiz(d), d[1], 3.4, dt); }      // 바로 뒤에서 손을 놓으면、가던 쪽으로 땅만 넘는다
  if (!t || !alive_(t)) { const nx = w.a.find(o => o.q && alive_(o) && o.q.leg === 'run'); if (nx) { setFoe(w, nx, 1); } }
}

DOOR.OWN[106] = { cap: '그날 저녁, 대구 격납고. 바퀴 덮개 안쪽', say: [['L', '규정집에 별은 없습니다.'], ['M', '그래서 안쪽에 그립니다.']] };
TOUR2.TIP[106] = '골짜기에서는 가까이 붙어 기관포로 쏜다';
TOUR2.add(106, {
  at: ['임무 6', '1976년 5월, 강원도', '규정대로'], text: { air6: SAY.air6, smoke6: SAY.smoke6 }, line: [{ shots: ['rules'] }, { fly: N6 }, DOOR.line(106, ['fact106'])],
  paper: { date: '1976년 5월 12일', air: 'air6', num: n => `모두 ${TOUR2.TIMES[n]} 군데입니다.`, joke: 'smoke6', solo: 1, note: '후방석 보고는 규정대로였음. 늦었음.', dare: () => ['두더지가 쏘기 전에 피하기', X.mole.ever ? '해냄' : '못 함', !!X.mole.ever], log: () => { const n = TOUR2.sumOf(), T = TOUR2.T, a = T.got.su7 || 0, m = T.got.mig21 || 0; return { n, word: '격추', unit: '대', kill: [a ? `Su-7 ${a}대` : '', m ? `미그-21 ${m}대` : ''].filter(Boolean).join(', '), ammo: T.fox ? `미사일 ${T.fox}발` : '' }; } },
  fact: '경부고속도로를 깔 때, 비행기가 내릴 자리를 처음부터 넣었다. 신갈과 성환, 언양 같은 곳이다. 길이 곧고 넓은데 중앙분리대가 없었다.'
});
return { N6, X, SAY, VIEW_, SET, LOOK6, START, ROAD, TOP, way, bend, raider, clear, baked, over, chase, BOMB, PEAK, ANT, scope, SCOPE };
})(s => say(s, GOLD, 1.8), once);
