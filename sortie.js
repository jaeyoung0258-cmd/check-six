'use strict';
/* ==================================================================
   자유 대전의 지상 공격。どの機体でも選べて、標的の並びと場所が毎回変わる。場所は本物の地形から探す。画面には依存しない
   makeSortie(kind, me, { skill, us, seed }) → { kind, me, us, alt, duty, name, short, task, tip }。duty は missions.js の 'strike' と同じ形
   ================================================================== */
const SORTIES = { column: '차량 행렬', boats: '고속정', guns: '대공포 진지', bridge: '철교' };
/* ロケットを持たない機体は爆弾で攻める。吊る所は、翼の平面形から割り出す */
function bombsFor(type) {
  const p = AIRCRAFT[type], W = p.hull.wing, n = { p51: 2, yak9p: 2, mig15: 2, f86: 2, mig17: 2, mig19s: 2, f5a: 2, f5e: 2, mig21: 2, f15k: 6 }[type] || 4, K = p.side === 'red' ? p.year < 1956 ? 'fab100' : 'fab250' : 'gp500';
  return [[K, n, ...[.40, .57, .74].slice(0, n / 2).map(k => { const z = W[4] * k; return [((W[0] + W[1] * z) * .56 + (W[2] + W[3] * z) * .44), +z.toFixed(2)]; })]];
}
for (const id of Object.keys(AIRCRAFT)) if (!RACKS[id] && AIRCRAFT[id].hull && !AIRCRAFT[id].ward && ['yak9p', 'mig15', 'f15k', 'f35a', 'kf21'].includes(id)) RACKS[id] = bombsFor(id);
/* 標的へ入る向きを選ぶ。浅く降りる道筋の下に山が無く、抜けた先も登れる向きほど良い。side があれば、道や船の列に沿う向きを少し好む。sun は日のある方で、まぶしくないように避ける */
function runLine(C, D, jet, side, rnd, sun) {
  const y0 = Math.max(0, groundAt(C[0], C[2])), top = jet ? 600 : 430; let best = null; for (let i = 0; i < 24; i++) {
    const h = (i + rnd() * .8) * 15, a = h * DEG, f = [Math.sin(a), 0, -Math.cos(a)]; let m = 170; for (let r = 300; r <= D; r += 170) { const g = Math.max(0, groundAt(C[0] - f[0] * r, C[2] - f[2] * r)); m = Math.min(m, y0 + clamp(r * .235, 130, top) - g); } for (let r = 90; r <= 2400; r += 140) { const g = Math.max(0, groundAt(C[0] + f[0] * r, C[2] + f[2] * r)); m = Math.min(m, (y0 + 34 + Math.min(r, 1300) * .16 - g) * 1.6); }
    const v = m + (side ? 40 * Math.abs(dot(f, side)) : 0) - (sun ? 70 * Math.max(0, f[0] * sun[0] + f[2] * sun[1]) : 0) + rnd() * 30; if (!best || v > best.v) best = { v, h, f };
  } return { at: [C[0] - best.f[0] * D, C[2] - best.f[2] * D], head: best.h };
}
/* 대공포 진지の場所 [x, z] ×5。衛星画像の色と標高から、家も林も無い平らな田畑を選んである。初めの1つが真ん中 */
const GUNPITS = [
  [12362, -12181, 12559, -12052, 12306, -12036, 12553, -12197, 12440, -12308], [7115, -11114, 7172, -11263, 7011, -11299, 6927, -11019, 7098, -10958],
  [7740, -13591, 7874, -13501, 7588, -13565, 7687, -13759, 7584, -13651], [3383, -3073, 3502, -3038, 3389, -2987, 3232, -3201, 3287, -3130]
];
function makeSortie(kind, me, o = {}) {
  const rnd = seeded((o.seed ?? 1) * 7919 + 13), A = AIRCRAFT[me], jet = A.engine !== 'prop', red = A.side === 'red', vet = o.skill === 'vet', us = o.us || 2, D = jet ? 5600 : 4300, aim = vet ? 1 : 1.75, tough = 1.15, any = L => L[Math.floor(rnd() * L.length) % L.length];
  const duty = { kind: 'strike', clear: 1, soft: [(vet ? .8 : .6) / (us > 2 ? .9 : 1), 1] }, S = { kind, me, us, name: SORTIES[kind], alt: jet ? 950 : 850 };
  if (kind === 'column') {
    const road = any(A.year < 1962 ? ['gate', 'vale', 'cape'] : ['vale', 'cape']), R = laneOf(road), V = 7, T = 230, run = V * T * .97, s0 = 420 + rnd() * Math.max(0, R.all - run - 520), L = [red ? 'truck' : 't34', 'truck', 'truck', 'zpu', 'truck', 'truck'];
    duty.targets = L.map((type, i) => ({ type, road, s: s0 - i * 38 + (i ? rnd() * 6 : 0), V, tough: type === 't34' ? .95 : tough, aim })); duty.T = T; duty.goal = Math.min(R.all - 30, s0 + run); duty.need = L.length - 1; const q = R.at(s0 - L.length * 19 + V * 22); duty.from = runLine(q.p, D, jet, q.f, rnd, o.sun);
    Object.assign(S, { short: '차량 막기', task: `길을 따라 달아나는 차량 ${L.length}대 가운데 ${duty.need}대를 부수세요.`, tip: '길과 나란히 들어가면 한 번에 여러 대를 쏠 수 있습니다.' });
  } else if (kind === 'boats') {
    const [x, z] = any([[0, 1500], [-5200, 5200], [6800, 6400], [-1300, 14500], [-11800, 5200]]), [cx, cz, head] = seaLane(x, z, 2600, 3300, rnd), a = head * DEG, f = [Math.sin(a), 0, -Math.cos(a)], r = [Math.cos(a), 0, Math.sin(a)], L = red ? ['chaho', 'chaho', 'chaho', 'chaho'] : any([['chaho', 'chaho', 'spy', 'lcac'], ['chaho', 'chaho', 'lcac', 'lcac'], ['chaho', 'spy', 'spy', 'chaho']]);
    duty.targets = L.map((type, i) => { const u = [0, -120, -230, -340][i], v = [0, 110, -90, 60][i]; return { type, at: [cx + f[0] * u + r[0] * v, cz + f[2] * u + r[2] * v], head: head + (rnd() - .5) * 8, amp: .16 + .14 * rnd(), tough: tough * 1.25, aim }; }); duty.T = 220; duty.from = runLine([cx + f[0] * 300, 0, cz + f[2] * 300], D, jet, f, rnd, o.sun);
    Object.assign(S, { short: '함정 격침', task: `달아나는 배 ${L.length}척을 모두 가라앉히세요.`, tip: '대공포가 양쪽에 있는 고속정은 빠르게 비스듬히 스쳐야 덜 맞습니다.' });
  } else if (kind === 'guns') {
    const G = any(GUNPITS), P = Array.from({ length: 5 }, (_, i) => [G[i * 2], G[i * 2 + 1]]), c = P[0];
    duty.targets = P.map(([x, z], i) => ({ type: i ? 'flak' : 'heavy', at: [x, z], head: rnd() * 360, tough, aim: aim * (i ? 1 : 1.2) })); duty.T = 260; duty.from = runLine([c[0], 0, c[1]], D, jet, null, rnd, o.sun); duty.soft[0] *= .62;
    Object.assign(S, { short: '진지 부수기', task: `대공포 ${P.length}문을 모두 부수세요.`, tip: '포구를 마주 보고 오래 날지 마세요. 쏘고 바로 옆으로 빠졌다가 다른 쪽에서 들어가세요.' });
  } else {
    const B = { at: [7300, -7540], head: 105, n: 7, up: 8, live: [2, 3, 4] }, a = 105 * DEG, [K, m] = bombsFor(me)[0], n = m * us; duty.bridge = B; duty.rack = me === 'p51' ? [['gp500', 2, [.45, 2.35]], ['hvar', 4, [.55, 3.30], [.45, 3.80]]] : bombsFor(me); duty.need = n > 7 ? 2 : 1; duty.T = 220; duty.from = { at: [10600, -4900], head: 308.7 };
    duty.targets = [...[-1, 0, 1].map(i => ({ type: 'span', at: [7300 + Math.sin(a) * 36 * i, -7540 - Math.cos(a) * 36 * i], head: 105, up: 8, tough: K === 'fab100' ? .62 : n > 9 ? 1.25 : 1.05 })), ...[['flak', 7040, -7400], ['flak', 7200, -7960], ['flak', 6920, -7560], ['heavy', 7280, -8120]].slice(0, vet ? 4 : 3).map(([type, x, z]) => ({ type, at: [x, z], head: 120, aim, key: 0 }))];
    Object.assign(S, { short: '철교 끊기', task: `철교 가운데의 세 칸 가운데 ${duty.need === 2 ? '두 칸을' : '한 칸을'} 폭탄으로 끊으세요.`, tip: '철교와 나란히 들어가야 맞히기 쉽습니다.' });
  }
  return { ...S, duty };
}
