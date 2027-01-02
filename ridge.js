'use strict';
/* ==================================================================
   2편(1970年代)の任務6。1976년 5월、강원도。파로호 와 소양호 の間の山の上で、레이더 が回っている。임무 5 の爆撃機を見つけた、あの레이더
     Su-7 が1機ずつ、湖と谷の底を伝って来る。레이더 に映るのは、山の陰から出ている間だけ。谷の終わりで跳ね上がり、山の上へ爆弾を落とす
     谷の中では、日の当たる斜面が熱くて、ミサイルが相手をつかめない。つかめるのは、陰の斜面か空が後ろにある時。だから追い詰めて機関砲で撃つか、跳ね上がる所を待つ
     후방석 は 규정집 を覚えさせられて、歌わない。うしろに来ても、合図が無い
   道(ROAD)は tools/land/lanes76.py が、土地の高さから引いた物。土地は tools/land/far75.py と make.py
   ================================================================== */
const RIDGE = (() => {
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
  p1: ['P', '북쪽에서 하나 들어왔다. 강을 타고 온다.'], see: ['P', '보였다.'], gone: ['P', '또 가렸다.'], up: ['P', '올라온다! 여기로 온다!'], drop: ['P', '떨어뜨렸다!'], off: ['P', '빗나갔다!'], hit: ['P', '맞았다. 아직 돈다.'], p2: ['P', '하나 더 온다. 동쪽 골짜기로 돈다.'], p3: ['P', '남쪽에도 하나. 호수를 타고 온다.'], all: ['P', '아직 다 보인다.'],
  q1: ['G', '오늘은 조용하군.'], q2: ['L', '규정대로 하겠습니다.'], rule: ['L', '규정집 12조. 볕 드는 산 앞에서는 미사일을 쏘지 않는다.'],
  k1: ['L', '보고드립니다. 격추 하나입니다.'], k1b: ['G', '짧게 해.'], k1c: ['L', '하나.'], k2: ['L', '둘.'], k3: ['L', '셋.'],
  air6: ['R', '강원도 산불은 등산객의 담뱃불로 밝혀졌습니다.'], smoke6: ['L', '네, 그렇게 알겠습니다.']
};
const X = {}, V3 = WAR.S, say = (id, o) => TOUR2.say(SAY[id] || id, o), alive_ = o => o.alive && !o.sunk;

/* ---------- 폭격기 ---------- */
/* leg: run 길을 따라온다(마지막 4킬로는 치솟는다)  out 떨어뜨렸거나 버리고 북쪽으로 달아난다 */
function steer(o) {
  const b = o.q, V = o.V; if (b.leg === 'run') {
    b.s += clamp(dot(sub(o.pos, way(b.k, b.s)), bend(b.k, b.s)), -4, 14); const L = V * 1.05, up = b.s > RISE_[b.k], p = way(b.k, b.s + L), r = cross(bend(b.k, b.s + L), UP); b.jink += ((up ? .55 : 1) * (b.press ? 30 : 7) - b.jink) * .02; return norm(sub(add(p, mul(r, b.jink * Math.sin(b.s / (b.press ? 205 : 330) + b.ph))), o.pos));
  }
  /* 달아날 때는 땅을 타고 넘는다 */
  const h = dirOf(b.to); let top = 0; for (const a of [0, 250, 500, 800, 1200, 1700]) top = Math.max(top, groundAt(o.pos[0] + h[0] * a, o.pos[2] + h[2] * a)); return norm([h[0], clamp((top + 190 - o.pos[1]) / 900, -.30, .34), h[2]]);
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
function falls(w, dt) {
  for (const b of BOMB.list) {
    b.t += dt; if (b.t < 0) continue; if (!b.p) { const o = b.o, r = cross(o.f, o.u); b.p = add(o.pos, add(mul(r, b.side * .9), mul(o.u, -1.3))); b.v = add(mul(o.f, o.V), mul(o.u, -2)); b.m.visible = true; }
    b.v = [b.v[0], b.v[1] - G0 * dt, b.v[2]]; b.p = mad(b.p, b.v, dt); const f = norm(b.v), u = flat(UP, f), r = cross(f, u); b.m.position.set(...b.p); b.m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...f), new THREE.Vector3(...u), new THREE.Vector3(...r)));
    const g_ = groundAt(b.p[0], b.p[2]); if (b.p[1] < g_ + .5) { b.end = 1; scene.remove(b.m); burst([b.p[0], g_, b.p[2]], 1.5); const d = Math.hypot(b.p[0] - PEAK[0], b.p[2] - PEAK[2]); if (d < 78 && !b.o.q.struck) { b.o.q.struck = 1; struck(w, b.p); } else if (b.i === 0 && d >= 78 && !b.o.q.struck) { X.miss++; if (d < 900) say('off', { cut: 1, keep: 2 }); } }
  }
  BOMB.list = BOMB.list.filter(b => !b.end);
}
function burst(p, k = 1) { blast(add(p, [0, 3, 0]), [0, 15, 0], k); BRIDGE.flak(add(p, [0, 10, 0]), 1.5 * k); const d = len(sub(p, view.pos)); view.shake = Math.max(view.shake, clamp(1.1 - d / 900, 0, .9)); X.fires.push({ p, t: 0, k: .7 * k, e: 0 }); }
/* 산불。떨어진 데마다 연기가 기둥으로 자란다 */
function fires(dt) { for (const q of X.fires) { q.t += dt; q.e += dt * (few ? 2.2 : 5) * Math.min(1, q.t / 4 + .25) * (q.t > 90 ? .4 : 1); const r = len(sub(q.p, view.pos)); while (q.e > 1) { q.e--; if (r > 9000) continue; const Ls = airU.uSunE.value, K = airU.uSkyE.value, d = rand(.10, .26), g_ = 14 * q.k * Math.min(1, .35 + q.t / 14); bit({ p: add(q.p, [rand(-g_, g_), 2, rand(-g_, g_)]), v: [rand(2, 5), rand(9, 17), rand(-3, 1)], r: rand(5, 9) * q.k, grow: rand(4, 7), life: rand(7, 11), col: [0, 1, 2].map(i => (Ls.getComponent(i) * .22 + K.getComponent(i) * .6) * d), a: rand(.34, .6), drag: .22 }); if (r < 2600 && Math.random() < .5) bit({ p: add(q.p, [rand(-g_, g_), 1.5, rand(-g_, g_)]), v: [0, rand(3, 7), 0], r: rand(2, 4.5) * q.k, grow: 2, life: rand(.5, 1), col: [1, .46, .13], a: .8, glow: 1 }); } } }
function struck(w, p) { X.hits++; X.jolt = 1; if (X.hits < 2) say('hit', { cut: 1, keep: 3 }); }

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
  const b = t.q; if (!b) return base(me, t, s); const near = b.open && s.r < 1350 && s.off < 1.25, D = b.leg === 'run' && !near ? chase(w, me, t, P) : s.r > (me.msl?.n > 0 && !X.hot ? 880 : 620) ? s.dir : s.a; X.want = D;
  return CANYON.route(w, me, over(me, D, near && s.r < 700 ? 24 : 44), near ? 26 : 38);
}

/* ---------- 눈금 ---------- */
/* 산꼭대기의 레이더 화면。북쪽이 위。도는 빛이 지나간 자리에, 산 위로 나온 것만 찍힌다 */
const SCOPE = { R: 14500 };
function scope(w, dt) {
  const a0 = clamp(1 - V3.black * 1.6, 0, 1); if (a0 <= 0 || V3.shot) return; const low = H < 480, R = low ? 37 : 48, x = Math.max(22, SL + 14) + R, y = (low ? 104 : 124) + R, k = R / SCOPE.R; X.turn = ((X.turn || 0) + dt * (X.hits > 1 ? 0 : 1.9)) % (2 * PI); g.save(); g.globalAlpha *= a0; g.shadowColor = 'rgba(3,9,20,.6)'; g.shadowBlur = 6; g.fillStyle = 'rgba(8,24,16,.62)'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = X.hits ? 'rgba(255,140,110,.85)' : 'rgba(190,240,190,.55)'; g.lineWidth = 1.2; g.stroke(); g.beginPath(); g.arc(x, y, R / 2, 0, 7); g.strokeStyle = 'rgba(190,240,190,.18)'; g.stroke(); g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
  for (let i = 0; i < 9; i++) { const a = X.turn - i * .075, q = [x + Math.sin(a) * R, y - Math.cos(a) * R]; g.strokeStyle = `rgba(150,255,160,${.5 * (1 - i / 9) ** 2})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(...q); g.stroke(); }
  const at = p => [x + (p[0] - PEAK[0]) * k, y + (p[2] - PEAK[2]) * k]; g.fillStyle = 'rgba(210,255,200,.9)'; g.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
  for (const o of w.a) { const b = o.q; if (!b || !alive_(o)) continue; const d = sub(o.pos, PEAK), a = (Math.atan2(d[0], -d[2]) + 2 * PI) % (2 * PI), gap = (X.turn - a + 2 * PI) % (2 * PI); if (gap < .16 && b.lit) { b.blip = { p: at(o.pos), t: 1 }; } if (b.blip) { b.blip.t -= dt * .30; if (b.blip.t > 0) { g.globalAlpha = a0 * b.blip.t; g.fillStyle = '#ff6a5a'; g.beginPath(); g.arc(...b.blip.p, 2.7, 0, 7); g.fill(); } } } g.globalAlpha = a0;
  { const p = at(w.me.pos), f = horiz(w.me.f); g.translate(...p); g.rotate(Math.atan2(f[0], -f[2])); g.fillStyle = '#a9d3ff'; g.beginPath(); g.moveTo(0, -4.6); g.lineTo(3.2, 3.6); g.lineTo(0, 2); g.lineTo(-3.2, 3.6); g.closePath(); g.fill(); } g.restore();
}

/* ---------- 임무 6 ---------- */
const N6 = {
  me: 'f4d', foe: 'su7', types: ['mig21'], realm: ID, vox: INTERCOM.packs, reins: 7.2, free: false, nodive: true,
  cast(w) { w.lead = WAR.join(w, 'f4d', 0, { guard: SAFE }); w.a = [w.foe, WAR.join(w, 'su7', 1), WAR.join(w, 'su7', 1)]; w.mole = WAR.join(w, 'mig21', 1); },
  parts: [function* (w, P) {
    const me = w.me, again = P.same, got = {}, once = k => got[k] ? 0 : got[k] = 1; Object.assign(X, { t: 0, hits: 0, miss: 0, fires: [], n: 0, out: 0, turn: 0, hot: 0, hotT: 0, jolt: 0 }); w.free_ = tidy; BOMB.list = [];
    TOUR2.sortie(w, P, on => dt => {}, {}, { call() {}, shout() {}, cut() {}, clear() {}, early() {}, still() {} }, (o, how) => { if (how !== 'mine') return; X.n++; say('k' + Math.min(3, X.n), { cut: 1, keep: 2 }); if (X.n === 1) { say('k1b', { keep: 3 }); say('k1c', { keep: 4 }); } });
    P.mute = 0; P.sing = 0; P.quiet = 1; P.hushed = 1; P.near = 240; V3.tags = []; WX.set({ haze: 34000 }); me.skim = q => CANYON.guard(w, q); const base = P.track; P.track = (o, t, s) => trail(w, P, o, t, s, base);
    const step = P.each; P.each = dt => { X.t += dt; step(dt); fly(w, P, dt, got, once); falls(w, dt); }; P.paint = (w_, dt) => { fires(WAR.S.dt || 0); }; P.over = (w_, dt) => scope(w, V3.real || 0); window.ENDED = '';
    raider(w.a[0], 'A', 2300, w); const A = w.a[0], f = dirOf(84); put(me, [-6150, 860, -9960], norm([f[0], -.06, f[2]]), 262); setFoe(w, A, 1); show(w); moveCamera(0, true); post.cut(); Object.assign(V3, { black: 0, lift: 1 }); P.hold = null;
    say('p1', { keep: 4 }); X.at = [0]; let next = 0, calm = 0;
    while (true) {
      const dt = yield; if (!COMM.S.goal && X.t > .6) COMM.goal('산꼭대기 레이더를 지킨다'); const cur = w.a.filter(o => o.q && alive_(o) && o.q.leg === 'run'); calm = cur.length ? 0 : calm + dt;
      const n = w.a.filter(o => o.q).length; if (n < 3 && (calm > 4 || X.t - X.at[n - 1] > [84, 118][n - 1])) { X.at.push(X.t); raider(w.a[n], 'ABC'[n], 0, w); say(n === 1 ? 'p2' : 'p3', { keep: 5 }); }
      if (X.hits > 1) { window.ENDED = 'base'; WAR.fail('레이더가 멈췄다', null, { tip: '골짜기에서 치솟는 놈부터 쏜다' }); while (true) yield; }
      if (n === 3 && !w.a.some(o => alive_(o) && o.q.leg === 'run') && !BOMB.list.length && calm > 1) break;
    }
    window.ENDED = 'clear'; COMM.done('임무 완료'); P.peace = 1; P.mute = 1; yield* wait(1); say('all', { keep: 4 }); yield* hush(5); yield* TOUR2.report(w, P, 106);
  }]
};
function tidy() { for (const b of BOMB.list) scene.remove(b.m); BOMB.list = []; WX.set('clear'); }
function fly(w, P, dt, got, once) {
  const me = w.me, t = w.foe; for (const o of w.a) {
    const b = o.q; if (!b) continue; if (!alive_(o)) { if (!b.dead) b.dead = 1; if (o.crashed && !b.fire && !o.sunk) { b.fire = 1; X.fires.push({ p: [o.pos[0], groundAt(o.pos[0], o.pos[2]), o.pos[2]], t: 0, k: 1.1, e: 0 }); } continue; }
    b.t += dt; look(w, o, dt); const r = far(o, me), A = LOOKOUT.aimOn(o, me); b.press = b.leg === 'run' && r < 1100 && A.tail < 1.2 && A.nose < .5 ? 1 : 0; if (o.hp < b.hp - .01) b.hurt = w.t; b.hp = o.hp;
    if (b.leg === 'run') {
      const up = b.s > RISE_[b.k]; if (up && !b.up) { b.up = 1; say('up', { cut: 1, keep: 2 }); } const near = reach(o), wild = w.t - b.hurt < 4 || w.missiles.some(m => m.by === me && m.live && m.prey === o); if (b.up && near <= (wild ? 250 : 34) && o.pos[1] > PEAK[1] + 50 && o.f[1] < .07) { let_(o, wild); b.leg = 'out'; b.t = 0; X.out++; }
      if (o === t && !up && X.t > 3) { if (b.lit && !b.lit0) { if ((X.seen = (X.seen || 0) + 1) < 3 && !COMM.busy()) say('see', { keep: 1 }); } else if (!b.lit && b.lit0 && X.seen && X.seen < 3 && !COMM.busy()) say('gone', { keep: 1 }); }
    } else if (b.t > 22 || b.t > 9 && r > 6500) WAR.park(o);
  }
  /* 미사일 */
  if (t?.q && alive_(t) && t.q.leg) { if ((X.hotT -= dt) <= 0) { X.hotT = .1; X.hot = baked(me, t); } if (X.hot) w.quiet = w.t + .12; const q = sub(t.pos, me.pos), r = len(q); if (X.hot && r < 2400 && r > 500 && t.q.open && between(me.nose, mul(q, 1 / r)) < .09) { X.try_ = (X.try_ || 0) + dt; if (X.try_ > 1.4 && !COMM.busy() && once('rule')) say('rule', { keep: 2 }); } }
  /* 손을 떼고 있으면 만날 데로 기운다。골짜기 안에서는 돌 수 있는 만큼만 속도를 낸다 */
  const far_ = t?.q && alive_(t) && t.q.leg === 'run' && !(t.q.open && far(t, me) < 1350); P.loaf = far_ ? 1 : 0; P.cruise = X.lane ? 276 : me.pos[1] - groundAt(me.pos[0], me.pos[2]) > 420 ? 312 : 268;
  if (far_) { const d = over(me, chase(w, me, t, P)), h = horiz(d); ease(w, h, d[1], 3.4, dt); } else if (!t || !alive_(t)) { const nx = w.a.find(o => o.q && alive_(o) && o.q.leg === 'run'); if (nx) { setFoe(w, nx, 1); } }
}

TOUR2.TIP[106] = '골짜기에서는 가까이 붙어 기관포로 쏜다';
TOUR2.add(106, {
  at: ['임무 6', '1976년 5월, 강원도', '규정대로'], text: { air6: SAY.air6, smoke6: SAY.smoke6 }, line: [{ fly: N6 }, DOOR.line(106, ['fact106'])],
  paper: { date: '1976년 5월 12일', air: 'air6', num: n => `모두 ${TOUR2.TIMES[n]} 군데입니다.`, joke: 'smoke6', solo: 1, note: '후방석 보고는 규정대로였음. 늦었음.', dare: () => ['레이더가 맞은 것', X.hits ? `${X.hits}번` : '없음', !X.hits], log: () => { const n = TOUR2.sumOf(), T = TOUR2.T, a = T.got.su7 || 0, m = T.got.mig21 || 0; return { n, word: '격추', unit: '대', kill: [a ? `Su-7 ${a}대` : '', m ? `미그-21 ${m}대` : ''].filter(Boolean).join(', '), ammo: T.fox ? `미사일 ${T.fox}발` : '' }; } },
  fact: '확인할 것.'
});
return { N6, X, ROAD, TOP, way, bend, raider, clear, baked, over, chase, BOMB, PEAK, ANT, scope, SCOPE };
})();
