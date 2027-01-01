/* 기체 등장 장면(arrive.js)의 台本を、画面を出さずに確かめる: node tools/test/arrive.js
   数字の表のほかに、途中で飛ぶ所が無いか、落ち着いた後の構えへ切れ目なくつながるか、機体が画面から消えている時間が長くないかを見る。画面は 844x390 の기종 고르기 */
const fs = require('fs'), path = require('path'), vm = require('vm'), D = path.join(__dirname, '../../'), ctx = vm.createContext({ console, Math, NAMES: new Proxy({}, { get: (_, k) => String(k) }), $t: k => k, FIFTY: false });
const load = (f, names) => vm.runInContext(fs.readFileSync(D + f, 'utf8') + `\n;Object.assign(globalThis, { ${names} });`, ctx, { filename: f });
load('sim.js', 'clamp, lerp, smooth, PI, DEG, add, sub, mul, mad, dot, cross, len, norm, spin, flat, between, UP'); load('aircraft.js', 'AIRCRAFT'); load('types.js', ''); load('arrive.js', 'ARRIVE');
const { ARRIVE, AIRCRAFT, sub, dot, cross, len, norm, between, UP, DEG } = ctx, W = 536, H = 390, CX = 278, CY = 178, bad = [], say = (id, s) => bad.push(`${id}: ${s}`);      // W, CX, CY: 기체가 놓이는 칸(hgStage)
for (const id in AIRCRAFT) if (!ARRIVE.TAKES[id] && !AIRCRAFT[id].guest) console.log(`(${id}: 장면 없음)`);
console.log('기체     길이  스침  가장 가까이  그 뒤 가장 멀리  화면 밖  카메라');
for (const id in ARRIVE.TAKES) {
  const Q = ARRIVE.TAKES[id], A = AIRCRAFT[id], R = Q.rest, s = A.len * .55 + A.b * .45, F0 = H / 2 / Math.tan(R[3] * DEG / 2), dist = s * F0 / Math.min(218 * 1.40, W * .70), T = ARRIVE.sec(id), hit = ARRIVE.hitOf(id); let p = null, near = 1e9, far = 0, out = 0, whip = 0;
  if (!(hit > .2 && hit < T - .6)) say(id, `hit ${hit} 이 장면 길이 ${T.toFixed(2)} 에 맞지 않음`); if (T > 3.05) say(id, `너무 깁니다 ${T.toFixed(2)}`);
  for (let t = 0; t < T; t += 1 / 60) {
    const q = ARRIVE.at(id, t, dist); if (!q) break; const e = sub(q.X, q.C), d = len(e), r = norm(cross(q.f, UP)), u = cross(r, q.f), z = dot(e, q.f), F = H / 2 / Math.tan(q.fov * DEG / 2), R_ = A.len / 2 / Math.max(1, z) * F, x = CX + dot(e, r) / z * F, y = CY - dot(e, u) / z * F;
    for (const k of ['X', 'Y', 'C', 'n', 'u', 'f']) if (!q[k].every(Number.isFinite)) say(id, `${t.toFixed(2)}초 ${k} 가 숫자가 아님`); near = Math.min(near, d); if (t > hit + .1) far = Math.max(far, d); if (z < 1 || x + R_ < 0 || x - R_ > W || y + R_ < 0 || y - R_ > 300) out += 1 / 60;
    if (p && p.cut === q.cut) { const w = between(p.f, q.f) / DEG * 60, j = len(sub(sub(q.X, q.C), sub(p.X, p.C))) * 60, tw = between(p.n, q.n) / DEG * 60; whip = Math.max(whip, w); if (w > 1150) say(id, `${t.toFixed(2)}초 카메라가 ${w.toFixed(0)}도/초`); if (j > 420) say(id, `${t.toFixed(2)}초 자리가 튐 ${j.toFixed(0)}m/s`); if (tw > 260) say(id, `${t.toFixed(2)}초 기수가 튐 ${tw.toFixed(0)}도/초`); } p = q;
  }
  /* 落ち着いた後(pick.js の poseAt)と、つながっているか */
  const z = ARRIVE.at(id, T - 1e-6, dist), el = R[1] * DEG, cam = [0, Math.sin(el) * dist, Math.cos(el) * dist]; if (len(z.X) > .02) say(id, `끝자리가 ${len(z.X).toFixed(2)}m 어긋남`); if (len(sub(z.C, cam)) > .05) say(id, `끝 카메라가 ${len(sub(z.C, cam)).toFixed(2)}m 어긋남`); if (Math.abs(z.fov - R[3]) > .1 || Math.abs(z.tilt) > .1) say(id, `끝 화각 ${z.fov.toFixed(1)}, 기울기 ${z.tilt.toFixed(1)}`); if (Math.abs(z.G) > .05) say(id, `끝에 G ${z.G.toFixed(1)}`); if (between(z.f, [0, -Math.sin(el), -Math.cos(el)]) > .01) say(id, '끝에 카메라가 다른 데를 봄');
  if (len(ARRIVE.after(id, T + 5, dist)) > .01) say(id, '자리 잡은 뒤의 흐름이 남음'); if (near < 1.3) say(id, `너무 가까움 ${near.toFixed(1)}m`); if (far > dist * 1.5) say(id, `스친 뒤 너무 멀어짐 ${far.toFixed(0)}m (자리 ${dist.toFixed(0)}m)`); if (out > .5) say(id, `${out.toFixed(2)}초 동안 화면에 없음`);
  console.log(`${id.padEnd(7)} ${T.toFixed(2)}  ${hit.toFixed(2)}  ${near.toFixed(1).padStart(8)}m ${far.toFixed(0).padStart(12)}m  ${out.toFixed(2).padStart(9)}초  ${whip.toFixed(0).padStart(5)}도/초`);
}
for (const b of bad) console.log('✗', b); console.log(`문제 ${bad.length}`); process.exitCode = bad.length ? 1 : 0;
