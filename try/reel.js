'use strict';
/* ==================================================================
   내 기동. 戦いの中で自分が使った機動を、記録(tape)から映画のように撮り直して見せる。결과 の画面の釦から入る
   機体、弾、壊れ方は 전투 리뷰 と同じ仕組み(review.js の pose と playShots、relive.js)で動かし、カメラ、帯、字、音だけをここで決める
   1つの機動を 5つのカットでつなぐ: open 引き始めを翼の横から → wide 形が全部入る遠くから → key いちばんの見せ場を、すぐそばで、ゆっくり → strike 相手へ向かう所 → whole 描き終えた形を空に残したまま、周りを回る
   帯: 両方の翼端を結んだ面。飛んだ通りにねじれるので、いつ背面になり、どこで引いたかが形で分かる。短い線は1秒ごと
   見せる順は、見ごたえのある順。撃墜や命中につながった物、後ろの相手を振り切った物、形の大きい物を先に出す(worth)
   指で横に払えば、その場でカメラを回せる。영상으로 저장 は clip.js の録画を借りる
   ================================================================== */
const REEL = (() => {
const S = { on: false, film: false, list: [], bank: [], i: 0, q: null, cuts: [], k: -1, c: null, t: 0, T: 0, u: 0, all: 0, yaw: 0, pitch: 0, vy: 0, vp: 0, still: 9, grab: null, held: 0, back: null, band: null, foe: null, word: null, a: null, busy: false, at: 0, told: 0, dt: 0, air: { fog: 0, hole: 0 }, airOf: null };
const sun_ = () => [SUN.x, SUN.y, SUN.z], tall_ = () => S.h > S.w, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), ease = (a, b, x) => lerp(a, b, smooth(x));

/* ---------- 記録から、見せる機動を選ぶ ---------- */
const COL = { V: 9, g: 10, flag: 13 }, rowI = t => Math.max(0, Math.round((t - STEP) / TAPE)), nose_ = a => (a.tail - a.off) / PI;      // +1 自分が後ろ  −1 相手が後ろ
function study(w, e) {
  const R = w.tape[e.who || 'me'], i0 = rowI(e.t), i1 = Math.min(rowI(e.t1), (R?.length || 0) - 2); if (!R || i1 - i0 < 22) return null;
  const q = { w, e, id: e.id, me: e.who || 'me', foe: e.on?.slot || e.on || 'foe', t0: e.t, t1: e.t + Math.min(e.t1 - e.t, 17), hour: prefs.hour, gmax: 0, tg: e.t, vmin: 1e9, vmax: 0, lo: 1e9, hi: -1e9, tHi: e.t, tLo: e.t, turn: 0, tInv: 0, inv: 9 };
  let last = null; for (let i = i0; i <= Math.min(i1, rowI(q.t1)); i++) { const r = R[i], t = i * TAPE + STEP, f = [r[15], r[16], r[17]]; if (r[13] & 8) return null; if (r[10] > q.gmax) { q.gmax = r[10]; q.tg = t; } q.vmin = Math.min(q.vmin, r[9]); q.vmax = Math.max(q.vmax, r[9]); if (r[1] > q.hi) { q.hi = r[1]; q.tHi = t; } if (r[1] < q.lo) { q.lo = r[1]; q.tLo = t; } if (r[7] < q.inv) { q.inv = r[7]; q.tInv = t; } if (last) q.turn += between(last, f); last = f; }
  q.y0 = R[i0][1]; q.gain = e.a && e.b ? nose_(e.b) - nose_(e.a) : 0;
  const near = t => t > e.t && t < q.t1 + 4.5, mine = w.kills?.find(k => k.tag === 'me' && k.how !== 'crash' && near(k.now)); q.kill = mine || w.over?.win && !w.team && w.foe.fate && near(w.foe.fate.now) ? 1 : 0; q.hits = w.events.reduce((n, x) => n + (x.k === 'gun' && x.by === 'me' && near(x.t) ? x.hits || 0 : 0), 0) || (w.net ? w.net.reel?.filter(h => near(h[0])).length || 0 : 0);
  const mark = e.marks?.find(m => m[0] === 4); q.piv = mark && mark[1] < q.t1 ? mark[1] : 0;      // 급강하: 頂上で機首を振った時刻
  q.key = keyOf(q); q.v = worth(q); return q;
}
/* いちばんの見せ場の時刻 */
function keyOf(q) {
  const a = q.t0 + .5, b = q.t1 - .4, t = q.piv ? q.piv + .8 : { boom: q.tHi, hiyo: q.tHi, loyo: q.tLo, barrel: q.tInv, immel: q.tHi, splits: q.tInv, spiral: q.tg, break: q.tg, scissors: q.tg, extend: q.t0 + (q.t1 - q.t0) * .6 }[q.id] ?? q.tg; return clamp(t, a, Math.max(a, b));
}
const SHAPELY = { boom: 1.2, immel: 1.1, hiyo: 1, splits: 1, barrel: 1.1, spiral: .7, loyo: .5, scissors: .5, break: .2, extend: 0 };
const worth = q => q.kill * 5 + Math.min(3, q.hits * .35) + Math.max(0, q.gain) * 2.4 + (SHAPELY[q.id] ?? .6) + Math.min(1.2, (q.hi - q.lo) / 700) + q.gmax / 14 - (q.e.end === 'hand' ? .8 : 0) - (q.e.end === 'stall' ? .5 : 0);
/* その戦いで使った物を全部調べる */
const find = w => !w?.tape?.me?.length || w.drill || w.play || !w.events ? [] : w.events.filter(e => e.k === 'move' && e.by === 'me' && e.t1 - e.t > 1.1).map(e => study(w, e)).filter(Boolean);
/* 見せる5つ。先に機動ごとの一番良い物を並べ、空きがあれば同じ機動の2番目、3番目を続ける。短く切れた物と、一番良い物に遠く及ばない物は続けない。初めてでも見どころの無い物は、後ろへ回す */
function top5(L) {
  const n = {}, r = []; for (const q of [...L].sort((a, b) => b.v - a.v)) { const m = n[q.id] ||= { k: 0, v: q.v }; if (m.k && (m.k > 2 || q.t1 - q.t0 < 3 || q.v < m.v * .45)) continue; r.push([m.k + (q.v < 1.2 ? 1.5 : 0), q]); m.k++; }
  return r.sort((a, b) => a[0] - b[0] || b[1].v - a[1].v).slice(0, 5).map(a => a[1]);
}
/* 組や判が替わる直前に呼ぶ。続けて遊ぶ間は、良い物を5つまで持ち越す */
const keep = w => { if (w && !w.kept) { w.kept = 1; S.bank = top5([...S.bank, ...find(w)]); } }, begin = w => { const p = fight; if (p && p !== w && w.net && !w.net.duo && (w.net.M?.n || 1) > 1) keep(p); else S.bank = []; };
function offer() { const b = $('reel'); S.list = top5([...S.bank, ...(fight.kept ? [] : find(fight))]); b.hidden = !S.list.length; }

/* ---------- 形を調べる ---------- */
/* 3×3 の対称な行列の固有ベクトル。小さい順の軸(形の面に垂直な向き)と、大きさを返す */
function axes3(P, C) {
  let A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; for (const p of P) { const d = sub(p, C); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) A[i][j] += d[i] * d[j] / P.length; }
  for (let n = 0; n < 24; n++) { let p = 0, q = 1; for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) if (Math.abs(A[i][j]) > Math.abs(A[p][q])) { p = i; q = j; } if (Math.abs(A[p][q]) < 1e-6) break; const h = .5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]), c = Math.cos(h), s = Math.sin(h), J = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; J[p][p] = c; J[q][q] = c; J[p][q] = s; J[q][p] = -s; const mm = (X, Y) => X.map(r => [0, 1, 2].map(j => r[0] * Y[0][j] + r[1] * Y[1][j] + r[2] * Y[2][j])), tr = X => [0, 1, 2].map(i => X.map(r => r[i])); A = mm(tr(J), mm(A, J)); E = mm(E, J); }
  return [0, 1, 2].map(i => [A[i][i], norm([E[0][i], E[1][i], E[2][i]])]).sort((a, b) => a[0] - b[0]);
}
const free_ = (p, h = 30) => { const y = Math.max(0, groundAt(p[0], p[2])) + h; return p[1] < y ? [p[0], y, p[2]] : p; };
/* a から b がどれだけ見えるか */
function sees(a, b) { let v = 1 - clouds.inside(a); for (let i = 1; i < 9; i++) { const p = mix(a, b, i / 9); if (p[1] < groundAt(p[0], p[2]) + 2) return -1; v -= .22 * clouds.inside(p); } return v; }
/* 形の真ん中、大きさ、正面から見る向き */
function shape(q) {
  const P = []; for (let t = q.t0 - .2; t <= q.t1 + .4; t += .12) P.push(rowAt(q.me, t).pos); const lo = [0, 1, 2].map(i => Math.min(...P.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...P.map(p => p[i]))), C = mix(lo, hi, .5), R = Math.max(90, ...P.map(p => len(sub(p, C)))), [[a, n], [b], [c, long]] = axes3(P, C), sun = sun_(), h0 = norm([sun[0], 0, sun[2]]);
  let L; if (b / c < .035 || q.id === 'extend') { const s = norm(cross(horiz(long), UP)), z = horiz(long); L = [[s, z], [mul(s, -1), z], [s, mul(z, -1)], [mul(s, -1), mul(z, -1)]].map(([s, z]) => norm(add(add(s, mul(z, .55)), [0, .16, 0]))); }      // ほとんどまっすぐな道は、斜め前か斜め後ろから
  else if (Math.abs(n[1]) > .72) L = [0, 1, 2, 3, 4, 5].map(i => norm(add(spin(h0, UP, i * PI / 3), [0, .95, 0])));      // 水平に回った物は、斜め上から
  else L = [n, mul(n, -1)].flatMap(m => [.10, .30, -.06].map(y => norm(add(horiz(m), [0, y, 0]))));
  let N = L[0], top = -9; for (const m of L) { const p = free_(mad(C, m, R * 3.2), 60), k = Math.min(sees(p, C), sees(p, P[P.length >> 1])) * 2 + dot(m, sun) * .7 + dot(horiz(m), h0) * .3 - Math.max(0, m[1] - .2) * .2; if (k > top) { top = k; N = norm(sub(p, C)); } }
  Object.assign(q, { C, R, N, see: [0, .25, .5, .75, 1].map(k => P[Math.round((P.length - 1) * k)]), flat: Math.abs(n[1]) > .72, side: dot(cross(horiz(rowAt(q.me, q.t0).f), UP), sun) >= 0 ? 1 : -1 });
}

/* ---------- カットの並び ---------- */
function plan(q) {
  const a = q.t0, b = q.t1, k = q.key, end = Math.min(b + 1.4, (q.w.tape[q.me].length - 3) * TAPE), L = [], cut = (kind, T0, T1, dur) => { if (T1 - T0 > .05) L.push({ kind, T0: Math.max(.1, T0), T1: Math.min(end, T1), dur }); };
  const far = k - a > 2.2; cut('open', a - .9, far ? a + .8 : k - .25, far ? 1.9 : Math.max(1.2, (k - a + .6) * 1.05)); if (far) cut('wide', a + .8, k - .3, clamp((k - a - 1.1) / 1.45, 1.7, 4.4));
  cut('key', k - .3, k + .55, 2.5); if (b - k > 1.3) cut('strike', k + .55, Math.min(b + .3, k + 7), clamp((Math.min(b + .3, k + 7) - k - .55) / 1.3, 1.8, 4.6)); const z = L[L.length - 1].T1; cut('whole', Math.max(z, Math.min(b, end - .5)), Math.max(z, b) + 1.4, 4.4);
  let at = 0; for (const c of L) { c.at = at; at += c.dur; } S.all = at; return L;
}
/* カットの中の時の進み。見せ場だけは、近づくほど遅くなって、また戻る */
const flow = (c, u) => c.kind === 'key' ? c.T0 + (c.T1 - c.T0) * (u + .115 * Math.sin(2 * PI * u)) : c.kind === 'whole' ? c.T0 + (c.T1 - c.T0) * (1 - (1 - u) ** 2) : lerp(c.T0, c.T1, u);

/* ---------- カメラ ----------
   どのカットも、見る点と、そこから見たカメラの向きと距離で決める。指で回した分(S.yaw S.pitch)は、最後にまとめて足す */
function aim_(at, d, dist, fov, o = {}) {
  let e = d; if (S.yaw) e = spin(e, UP, S.yaw); if (S.pitch) { const r = norm(cross(e, UP)), y = Math.asin(clamp(e[1], -1, 1)); e = norm(spin(e, r, clamp(S.pitch, -1.45 - y, 1.45 - y))); }
  const p = free_(mad(at, e, dist), 8), up = o.up || UP; let f = norm(sub(at, p)); const a = Math.tan(fov * DEG / 2), r = norm(cross(f, up)), u = cross(r, f); f = norm(mad(mad(f, r, -(o.x || 0) * a * W / H), u, -(o.y || 0) * a)); CX = W / 2; CY = H / 2; Object.assign(view, { f, u: up, fov, look: 0, shake: o.shake || 0 }); cam.pit = cam.zoom = 0; aimCamera(p, f, up, fov, true); FLAIR.clear(S.air, o.all || [at], S.dt, 1, S.c !== S.airOf, o.all ? 80 : 30); S.airOf = S.c;
}
const fitFov = f => W > H ? f : clamp(2 * Math.atan(Math.tan(f * DEG / 2) * .82 * H / W) / DEG, f, 76), wideD = (R, fov) => { const v = Math.tan(fov * DEG / 2), h = v * W / H; return R / Math.sin(Math.atan(Math.min(v, h))) * 1.02; };
function shoot(c, u, dt) {
  const q = S.q, m = seen[q.me], L = AIRCRAFT[craft[q.me].id].len, T = S.T, foe = seen[q.foe], o = RV.o[q.me], sd = q.side, tall = W < H, still = calm.matches, jar = still ? 0 : clamp((o.n - 3) / 6, 0, 1) * .10;
  const soft = v => 1 - Math.exp(-dt * v), f = c.f = c.f ? norm(mix(c.f, horiz(m.n), soft(5))) : horiz(o.f), r = cross(f, UP);
  if (c.kind === 'open') {                    // 日の当たる側の、翼の少し後ろから。引き始めると機体が上へ抜けていく
    const d = norm(add(add(mul(f, lerp(-.86, -.50, u)), mul(r, sd * lerp(.62, .86, u))), [0, lerp(.16, -.10, u), 0])); return aim_(mad(m.pos, m.n, L * .10), d, L * lerp(1.55, 1.9, smooth(u)) * (tall ? 1.35 : 1), fitFov(lerp(50, 44, u)), { x: tall ? 0 : .10, y: tall ? .10 : .06, shake: jar });
  }
  if (c.kind === 'wide' || c.kind === 'whole') {
    const w = c.kind === 'whole', fov = fitFov(w ? 36 : 40), D = wideD(q.R, fov) * (w ? 1.10 : lerp(1.10, .98, smooth(u))), turn = w ? .20 + S.spin : lerp(-.14, .14, u), at = w ? q.C : mix(q.C, m.pos, .16); return aim_(at, spin(q.N, UP, turn * sd), D, fov, { y: tall ? w ? .20 : .06 : w ? .17 : .03, all: [at, m.pos, ...q.see, ...(w && S.word?.see || [])] });
  }
  if (c.kind === 'key') {                     // 見せ場。日の当たる側から、機体の周りを少し回りながら
    if (!c.d) { const s = sun_(), n = norm(add(mul(r, sd), [0, .1, 0])); let top = -9; for (const y of [-.35, .1, .5]) for (const x of [.8, -.5, .2]) { const d = norm(add(add(mul(n, 1), mul(f, x)), [0, y, 0])), p = mad(m.pos, d, L * 2), k = dot(d, s) * .8 + sees(p, m.pos) - Math.abs(dot(d, m.n)) * .5 + (foe && dot(d, norm(sub(m.pos, foe.pos))) > .5 ? .5 : 0); if (k > top) { top = k; c.d = d; } } }
    return aim_(mad(m.pos, m.n, L * .05), spin(c.d, UP, lerp(-.26, .30, u) * sd), L * lerp(1.75, 1.42, smooth(u)) * (tall ? 1.4 : 1), fitFov(lerp(48, 40, u)), { y: tall ? .06 : .04, shake: jar * .4 });
  }
  /* strike。相手が前にいれば肩越しに、後ろへ離れていくなら前から振り返って見る */
  const b = foe?.pos || mad(m.pos, m.n, 600), to = norm(sub(b, m.pos)), ahead = c.ahead ??= dot(to, m.n) > -.1, back = ahead ? mul(norm(add(mul(m.n, .55), to)), -1) : norm(add(m.n, mul(to, .4))), e = c.e = c.e ? norm(mix(c.e, back, soft(5))) : back, d = norm(add(add(e, mul(norm(cross(e, UP)), sd * .34)), [0, .20, 0]));
  return aim_(mad(m.pos, to, L * (ahead ? .55 : .3)), d, L * lerp(2.3, 1.85, u) * (tall ? 1.3 : 1), fitFov(lerp(54, 46, u)), { x: tall ? 0 : ahead ? -.10 * sd : 0, y: tall ? -.02 : -.12, shake: jar });
}

/* ---------- 帯 ---------- */
function strip(slot, a, b, A, B) {            // a から b 秒までの帯
  const n = Math.max(2, Math.ceil((b - a) / .035)), P = new Float32Array(n * 6), R = new Float32Array(n * 6), K = new Float32Array(n * 6), I = []; let i = 0, r0 = null;
  for (; i < n; i++) { const t = a + (b - a) * i / (n - 1), r = rowAt(slot, t); let x = cross(r.n, r.u); if (r0) x = norm(mix(r0, x, .5)); r0 = x; for (const s of [0, 1]) { const j = (i * 2 + s) * 3; P.set(r.pos, j); R.set(x, j); K.set([s ? 1 : -1, t, clamp((r.g - 2) / 5, 0, 1)], j); } if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.BufferAttribute(R, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 3)); g.setIndex(I);
  return BAND.mesh(g, BAND.material(A, B, a));
}
const drop_ = o => { if (!o) return; o.removeFromParent(); o.traverse(q => { if (q.geometry && !q.shared) q.geometry.dispose(); }); };
/* 空に立てる名前。最後のカット(whole)で画面の上に収まる大きさと所に、形の向こう側へ置く。横から見る形では地平に立て、上から見下ろす形ではこちらへ寝かせる */
const skyKit = {}; function wordFor(q) {
  const L = q.piv && q.id === 'boom' ? ['HAMMER', 'HEAD'] : SKYNAME[q.id] || [q.id.toUpperCase()], G = new THREE.Group(), kits = L.map(s => skyKit[s] ||= (() => { const { S: H_, w } = wordShapes(s, LATIN, .03), g = new THREE.ExtrudeGeometry(H_, { depth: .16, bevelEnabled: false, curveSegments: 5 }); g.deleteAttribute('uv'); return { g, w }; })()), wide = Math.max(...kits.map(k => k.w)), n = L.length, one = n < 2;
  const w0 = S.film ? CLIP.W : W, h0 = S.film ? CLIP.H : H, tall = h0 > w0, fov = fitFov(36), t = Math.tan(fov * DEG / 2), x = norm(cross(UP, q.N)), yc = cross(q.N, x), y = norm(mix(UP, yc, smooth(clamp((Math.abs(q.N[1]) - .22) / .3, 0, 1)))), z = cross(x, y), D = wideD(q.R, fov) * 1.10, deep = q.R * 1.25, hh = (D + deep) * t, ww = hh * w0 / h0, k = Math.max(.4, dot(y, yc));
  const h = Math.min(ww * (tall ? 1.7 : one ? 1.05 : .74) / wide, hh * (one ? .62 : .84) / n / k), top = hh * (tall ? .84 : .87), C = mad(q.C, yc, -(tall ? .20 : .17) * t * (D + deep)), at = mad(mad(C, q.N, -deep), yc, top - n * h * k);      // C: カメラの真ん中が通る点
  kits.forEach(({ g, w }, i) => { const m = new THREE.Mesh(g, wordMat(.62)); m.shared = 1; m.scale.setScalar(h * .92); m.position.set(-w * h * .46, (n - 1 - i) * h * 1.02, 0); G.add(m); }); if (Math.abs(q.N[1]) < .3 && at[1] < 30) at[1] = 30; G.see = [-.4, 0, .4].map(k => mad(mad(at, x, wide * h * k), y, n * h * .5)); G.matrixAutoUpdate = false; G.matrix.makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)).setPosition(...at); G.matrixWorldNeedsUpdate = true; scene.add(G); return G;
}

/* ---------- 1コマ ---------- */
function scene_(c, T0, T, dt) {
  const q = S.q, step = Math.max(0, T - T0), G = sides(), far = c.kind === 'wide' || c.kind === 'whole'; S.T = T; for (const s of G) { pose(s, T, dt); RV.k[s] = 1; craft[s].root.scale.setScalar(1); } shoot(c, S.u, dt);
  if (far) { const px = Math.min(W, H) * .15; for (const s of G) { const L = AIRCRAFT[craft[s].id].len, D = len(sub(seen[s].pos, view.pos)), k = clamp((s === q.me ? px : px * .72) * D / (focal() * L), 1, q.R * .30 / L); RV.k[s] = k; craft[s].root.scale.setScalar(k); } } else for (const s of G) { if (s === q.me) continue; const A = AIRCRAFT[craft[s].id], n = (A.b + A.len) / 2 * focal() / Math.max(12, len(sub(seen[s].pos, view.pos))), k = Math.min(9, wideAt(n) / n); if (k > 1.02) { RV.k[s] = k; craft[s].root.scale.setScalar(k); } } if (fight.team) G.sort((a, b) => len(sub(seen[a].pos, view.pos)) - len(sub(seen[b].pos, view.pos))); RELIVE.step(T0, T, step);
  const half = AIRCRAFT[craft[q.me].id].b / 2, hour = BAND.gain(), U = (o, s, w, film, fade) => { if (!o) return; const u = o.material.uniforms, r = RV.o[s]; u.uW.value = w; u.uT.value = T - (far ? RV.k[s] * AIRCRAFT[craft[s].id].len * .42 / Math.max(60, r.V) : 0); u.uFilm.value = film; u.uGain.value = hour; u.uFade.value = fade; u.uE.value = far ? .8 : .985; u.uOld.value = far ? 0 : .55; o.visible = fade > .01; };
  U(S.band, q.me, half * (far ? RV.k[q.me] * .8 : 1), far ? .62 : 0, far ? 1 : .40); U(S.foe, q.foe, half * (far ? RV.k[q.foe] * .32 : .8), far ? .30 : 0, far ? .80 : .25); U(S.pal, q.pal, half * (far ? RV.k[q.pal] * .6 : 1), far ? .40 : 0, far ? .9 : .35); if (S.word) S.word.visible = far;
  world.update(camera, dt); light(far ? add(seen[q.me].pos, [0, 9000, 0]) : seen[q.me].pos); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd;
  for (const s of G) { const o = RV.o[s], v = seen[s]; if (o.sunk) continue; jets(o, v, o.alive ? o.thr : 0, RV.k[s]); if (step > 0) smokeFrom(o, v, step); const mist = clamp((o.n - 3.4) / 3.2, 0, 1) * clamp((o.V - 70) / 60, 0, 1) * clamp(1.25 - o.pos[1] / 9000, .2, 1); if (o.alive && !far) { burn.mist(o, v, s === q.me ? Math.min(1, mist * 1.15) : mist); tips(s, T); } }
  playShots(T0, T, step); fx.end();
}
/* 近くで見る時の、翼端から伸びる水蒸気の筋。強く引いた所ほど濃い */
function tips(s, T) { const [x, y, z] = LOOK[craft[s].id].tip; let p = null; for (let i = 0; i < 34; i++) { const t = T - i * .05; if (t < .2) break; const r = rowAt(s, t), R = cross(r.n, r.u), at = k => mad(mad(mad(r.pos, r.n, x), r.u, y), R, z * k), a = (.05 + clamp((r.g - 2.4) / 3, 0, 1) * .62) * (1 - i / 34) ** 1.2, q = [at(-1), at(1), a]; if (p) for (const j of [0, 1]) fx.streak(p[j], q[j], .05 + i * .006, 2, [1, 1, 1], Math.min(p[2], a)); p = q; } }

function go(i) {                              // i 番目の機動を初めから
  S.i = (i + S.list.length) % S.list.length; const q = S.list[S.i]; clear(); if (q.w !== fight || q.hour !== prefs.hour) { S.back ||= { w: fight, hour: prefs.hour }; CLIP.swap(q.w, q.hour); } S.q = q; enter(); shape(q); S.cuts = plan(q); S.k = -1; S.c = null; S.t = 0; S.u = 0; S.T = S.cuts[0].T0; Object.assign(S, { yaw: 0, pitch: 0, vy: 0, vp: 0, still: 9, spin: 0, done: false, told: 0, say: '', sayAt: 0 });
  const [a, b] = [q.t0 - .25, S.cuts[S.cuts.length - 1].T1 + .1]; S.band = strip(q.me, a, b, ...BAND.gold); S.foe = q.w.tape[q.foe] ? strip(q.foe, a, b, ...BAND.foe) : null; q.pal = q.e.pal && q.w.tape[q.e.pal] ? q.e.pal : ''; S.pal = q.pal ? strip(q.pal, a, b, ...BAND.pal) : null; S.word = wordFor(q); post.cut(); bits = []; ui();
}
/* 記録を見せる用意。落ちた機体も、無傷の姿から始める */
function enter() { const w = fight; if (!w.over) w.over = { win: true, lose: false, both: false, t: w.now - 7.8 - TAPE * 2, late: 1 }; const R = w.run, N = w.net; w.run = null; try { if (!N && !w.reeled) RELIVE.open(); else { RV.down = {}; WRECK.reset(); } w.reeled = 1; } finally { w.run = R; } RV.play = true; RV.down = {}; RV.w = {}; RV.now = -1; RV.rate = 1; for (const s of sides()) { const o = planeOf(s); setSeat(craft[s], false); RV.o[s] = { type: o.type, p: o.p, fit: { engine: 1 }, side: s, slot: s, ward: o.ward }; RV.k[s] = 1; } sweepBirds(); sweepBirds(); }
function clear() { for (const k of ['band', 'foe', 'pal', 'word']) { drop_(S[k]); S[k] = null; } }
function frame(dt) {
  const L = S.cuts; if (!L.length) return; S.dt = dt; const T0 = S.T; let hop = S.k < 0; if (!S.grab || S.k < L.length - 1) S.t += dt; let k = Math.max(0, S.k); while (k < L.length - 1 && S.t >= L[k].at + L[k].dur) { k++; hop = true; }
  const c = L[k], last = k === L.length - 1; if (hop) { S.k = k; S.c = c; c.f = c.e = c.d = undefined; c.ahead = undefined; if (S.still > 1.2) S.yaw = S.pitch = S.vy = S.vp = 0; sound('cut', c); } S.u = clamp((S.t - c.at) / c.dur, 0, 1); if (last && S.u >= 1 && !S.done) { S.done = true; ui(); }
  if (!S.grab) { S.still += dt; S.yaw += S.vy * dt; S.pitch += S.vp * dt; const d = Math.exp(-dt * 2.6); S.vy *= d; S.vp *= d; if (!last && S.still > 1.4) { const b = Math.exp(-dt * 2.2); S.yaw *= b; S.pitch *= b; } if (last && S.still > .6 && !calm.matches) S.spin += dt * .055; }
  const T = flow(c, S.u); if (hop) { bits = []; post.cut(); } scene_(c, hop ? T : T0, T, dt); sound('go', c, hop ? T : T0, T); document.body.classList.toggle('idle', !S.done && S.still > 2.4);
}

/* ---------- 字 ---------- */
const spd = (v, h = 0) => U.spd(v, h), HALF = '"Six Lat","Six Title"';
const wait_ = (t, a, d = .35) => smooth(clamp((t - a) / d, 0, 1));
/* この機動で何が起きたか。大きな出来事から順に、1つだけ言う */
function result(q) { return q.kill ? $t('reel_1') : q.hits ? $t('reel_2', q.hits) : q.gain > .55 && nose_(q.e.a) < -.2 ? $t('reel_3') : q.gain > .4 && nose_(q.e.b) > .3 ? $t('reel_4') : q.hi - q.y0 > 260 ? $t('reel_5', U.alt(q.hi - q.y0)) : q.vmax - q.vmin > 45 && q.id === 'extend' ? $t('reel_6', spd(q.vmax - q.vmin)) : $t('reel_7', Math.round(q.turn / DEG / 10) * 10); }
function letters(x, w, h, film) {
  const q = S.q, c = S.c; if (!q || !c) return; S.w = w; S.h = h; const tall = h > w, k = film ? w / 1000 : clamp(Math.min(w, h * 1.9) / 760, .82, 1.9), t = S.t, last = c.kind === 'whole', L = (film ? 44 : 20) + (film ? 0 : SL), B = h - (film ? 40 : 18) - (film ? 0 : tall ? 84 : 0), A = AIRCRAFT[craft[q.me].id].name, E = craft[q.foe] ? AIRCRAFT[craft[q.foe].id].name : '', ink = '#f4fbff';
  const put = (s, X, Y, z, o = {}) => { x.font = `${o.w || 700} ${z * k}px ${o.f || KR}`; x.textAlign = o.a || 'left'; x.textBaseline = o.b || 'alphabetic'; x.globalAlpha = o.al ?? 1; x.fillStyle = o.c || ink; x.shadowColor = 'rgba(4,14,36,.72)'; x.shadowBlur = 9 * k; x.fillText(tidy(String(s)), X, Y); x.shadowBlur = 0; const n = x.measureText(s).width; x.globalAlpha = 1; return n; };
  { const z = (last && !film ? 215 : 150) * k, g = x.createLinearGradient(0, h - z, 0, h); g.addColorStop(0, 'rgba(5,14,34,0)'); g.addColorStop(last ? .55 : 1, `rgba(5,14,34,${last ? .46 : .58})`); g.addColorStop(1, 'rgba(5,14,34,.62)'); x.fillStyle = g; x.fillRect(0, h - z, w, z); }
  if (last || c.kind === 'wide') tags(x, w, h, k, put, last); else if (c.kind === 'strike') mark_(x, w, h, k, put);
  /* 名前。左下に大きく。最後のカットでは、起きたことを下に添える */
  const a = wait_(t, .25), y0 = B - (last ? 34 : 24) * k; x.save(); x.beginPath(); x.rect(L - 6, y0 - 46 * k, w, 60 * k); x.clip(); put(MOVE[q.id].name, L, y0 + (1 - a) * 44 * k, 38, { w: 800 }); x.restore();
  x.fillStyle = GOLD; x.globalAlpha = a; x.fillRect(L, y0 + 11 * k, 46 * k * wait_(t, .45, .5), 3 * k); x.globalAlpha = 1; if (last) put(result(q), L, B - 1 * k, 17, { al: wait_(t, c.at + .3), w: 600, c: q.kill || q.hits || q.gain > .4 ? GOLD : ink }); else { const n = stepNow(q, S.T), s = S.k > 0 && n || (E ? $t('reel_8', wa(A), wa(E)) : wa(A)); if (S.say !== s) { S.say = s; S.sayAt = t; } put(s, L, B + 1 * k, 13.5, { al: .92 * wait_(t, Math.max(.6, S.sayAt), .3), w: 500, c: '#dbe7f4' }); }
  if (film) put('CHECK SIX', w - 44, 62, 26, { a: 'right', f: HALF, w: 400 });
  /* 計器。右下に、その瞬間の高さと速さとG。最後は、この機動でいちばん大きかった値に替わる */
  const o = RV.o[q.me], v = last ? [[$t('reel_9'), q.gmax.toFixed(1), ''], [$t('reel_10'), ...split_(U.alt(q.hi - q.lo))], [$t('reel_11'), ...split_(spd(q.vmin, q.hi))], [$t('reel_12'), (q.t1 - q.t0).toFixed(1), $t('reel_13')]] : [[$t('reel_14'), ...split_(U.alt(Math.max(0, o.pos[1])))], [$t('reel_15'), ...split_(spd(o.V, o.pos[1]))], ['G', o.n.toFixed(1), '']];
  if (tall && last) return; const X1 = w - (film ? 44 : 20 + SR), Yb = tall ? 118 * k : film || !last ? B : B - 74; if (tall) { v.forEach(([n, z, u], i) => { const X = L + i * (w - L * 2) / v.length; put(n, X, Yb - 26 * k, 11, { w: 600, c: '#c3d3e4' }); const m = put(z, X, Yb, 24, { f: HUD, w: 700 }); put(u, X + m + 4 * k, Yb, 11, { w: 600, c: '#c3d3e4' }); }); return; }
  let X = X1; for (let i = v.length - 1; i >= 0; i--) { const [n, z, u] = v[i], al = last ? wait_(t, c.at + .15 + i * .12) : wait_(t, .5), m = put(u, X, Yb, 11, { a: 'right', w: 600, c: '#c3d3e4', al }), z1 = put(z, X - (u ? m + 4 * k : 0), Yb, 25, { a: 'right', f: HUD, w: 700, al }), n1 = put(n, X, Yb - 28 * k, 11, { a: 'right', w: 600, c: '#c3d3e4', al }); X -= Math.max(last ? 0 : [96, 100, 50][i] * k, z1 + (u ? m + 4 * k : 0) + 24 * k, n1 + 18 * k); }
}
/* 時刻 T に、機動のどの段階にいるか */
const stepNow = (q, T) => { let n = 0; for (const [st, t] of q.e.marks || []) if (t <= T + .05) n = st; return q.e.pal ? '' : MOVE[q.id].steps[n] || ''; };
const split_ = s => { const m = /^([-−\d.,]+)\s*(.*)$/.exec(s); return m ? [m[1], m[2]] : [s, '']; };
/* 形の上の目印。頂上、いちばん強く引いた所、始まりと終わりの速さ。細い線で引き出す */
function tags(x, w, h, k, put, last) {
  const q = S.q, T = S.T, at = [[q.id === 'loyo' || q.id === 'spiral' || q.id === 'splits' ? q.tLo : q.tHi, 'h', -1], [q.tg, 'g', 1], [q.t0, 'v', 1]]; if (last) at.push([q.t1, 'v', 1]); const used = [];
  for (const [t, kind, dir] of at) { if (T < t) continue; const r = rowAt(q.me, t), p = spot(r.pos); if (!p.on || p.x < 0 || p.x > W || p.y < 0 || p.y > H) continue; const X = p.x * w / W, Y = p.y * h / H, a = smooth(clamp((T - t) / .5, 0, 1)), s = kind === 'h' ? U.alt(Math.max(0, r.pos[1])) : kind === 'g' ? `${r.g.toFixed(1)}G` : spd(r.V, r.pos[1]), l = 30 * k * a; let y = Y + dir * l; const wd = 74 * k; if (last && y > h - (S.film ? 112 * k : 96 + 60 * k) || y < 26 * k || X < 40 * k || X > w - 40 * k) continue; if (used.some(([a_, b_]) => Math.abs(a_ - X) < wd && Math.abs(b_ - y) < 20 * k)) continue; used.push([X, y]);
    x.globalAlpha = a; x.strokeStyle = 'rgba(244,251,255,.85)'; x.lineWidth = 1.2 * k; x.beginPath(); x.moveTo(X, Y); x.lineTo(X, y); x.stroke(); x.fillStyle = kind === 'g' ? GOLD : '#fff'; x.beginPath(); x.arc(X, Y, 3 * k, 0, 7); x.fill(); x.font = `700 ${13.5 * k}px ${HUD}`; { const sw = x.measureText(s).width / 2 + 6 * k, sy = y + (dir < 0 ? -18 : 2) * k; x.globalAlpha = a * .5; x.fillStyle = '#071226'; x.fillRect(X - sw, sy, sw * 2, 18 * k); } x.globalAlpha = 1; put(s, X, y + (dir < 0 ? -5 : 15) * k, 13.5, { a: 'center', f: HUD, w: 700, al: a, c: kind === 'g' ? GOLD : '#fff' }); }
}
/* 狙っている相手。赤い角と隔たり */
function mark_(x, w, h, k, put) {
  const q = S.q, b = seen[q.foe]; if (!b?.pos || RV.o[q.foe]?.sunk) return; const p = spot(b.pos); if (!p.on || p.x < 0 || p.x > W || p.y < 0 || p.y > H) return; const X = p.x * w / W, Y = p.y * h / H, z = Math.max(13 * k, AIRCRAFT[craft[q.foe].id].len * RV.k[q.foe] * focal() / p.z * .62 * w / W), n = 6 * k; if (z > h * .3) return;
  x.strokeStyle = '#ff4a52'; x.lineWidth = 1.8 * k; x.beginPath(); for (const i of [-1, 1]) for (const j of [-1, 1]) { x.moveTo(X + i * z, Y + j * (z - n)); x.lineTo(X + i * z, Y + j * z); x.lineTo(X + i * (z - n), Y + j * z); } x.stroke(); put(U.dist(len(sub(b.pos, seen[q.me].pos))), X, Y + z + 16 * k, 12.5, { a: 'center', f: HUD, w: 700 });
}
function hud() { if (!S.film) letters(g, W, H, false); }

/* ---------- 音 ---------- */
const ring_ = (f, n, v, rate = 1, to) => { const c = f && sndClip(f, n); if (!c) return null; const r = sndRing(c, to || S.a.top, 0, rate); r.g.gain.setTargetAtTime(v, ac.currentTime, .06); S.a.live.push(r.s); return r; };
const one_ = (f, n, v, rate = 1, wait = 0) => { const c = S.a && sndClip(f, n); if (!c) return; const s = ac.createBufferSource(); s.buffer = c.buf; s.playbackRate.value = rate; s.connect(gain(v, S.a.top)); s.start(ac.currentTime + wait, c.a); };
function tune(film) {
  hush(); if (!ac) return []; const lim = ac.createDynamicsCompressor(), low = filt('lowpass', 18000, .4, lim), top = gain(.85, low); lim.threshold.value = -12; lim.ratio.value = 5; let out = null; if (film && ac.createMediaStreamDestination) { out = ac.createMediaStreamDestination(); lim.connect(out); } if (prefs.loud) lim.connect(gain(film ? .55 : .9, ac.destination)); S.a = { lim, low, top, live: [], dry: gain(.8, lim) };
  const E = sndLoops(AIRCRAFT[craft[S.q.me].id] && craft[S.q.me].id), ab = E.ab ? 'ab' : 'hi'; S.a.eng = ring_(E[ab], ab, .42); S.a.wind = ring_('fx', 'wind', .2); if (prefs.tune) S.a.mus = ring_('m_ace', 'x', .40, 1, S.a.dry); return out ? out.stream.getAudioTracks() : [];
}
function hush() { const A = S.a; if (!A) return; S.a = null; for (const s of A.live) try { s.stop(ac.currentTime + .12); } catch {} A.lim.disconnect && setTimeout(() => A.lim.disconnect(), 400); }
function sound(what, c, T0, T) {
  const A = S.a; if (!A || !ac) return; const t = ac.currentTime, ease_ = (r, v, d) => r?.g.gain.setTargetAtTime(v, t, d), o = RV.o[S.q.me];
  if (what === 'cut') {
    if (c.kind === 'open') { one_('fx', 'boom3', .5, .6); one_('fx2', 'rip', .35, .8, .55); } if (c.kind === 'wide') one_('fx2', 'rip', .28, .62); if (c.kind === 'key') { if (prefs.tune) one_('m_st', 'slow', .55); one_('fx', 'boom3', .35, .4); } if (c.kind === 'strike') { if (prefs.tune) one_('m_st', 'back', .35); one_('fx2', 'dive', .40, 1.05); } if (c.kind === 'whole' && prefs.tune) one_('m_st', 'title', .5);
    A.low.frequency.setTargetAtTime(c.kind === 'key' ? 900 : 18000, t, c.kind === 'key' ? .08 : .25); ease_(A.mus, c.kind === 'key' ? .16 : c.kind === 'whole' ? .30 : .40, .15); return;
  }
  const near = c.kind === 'open' ? .60 : c.kind === 'key' ? .34 : c.kind === 'strike' ? .52 : .16; ease_(A.eng, near, .12); A.eng?.s.playbackRate.setTargetAtTime(c.kind === 'key' ? .62 : .86 + .22 * clamp((o?.V || 200) / 300, 0, 1.2), t, .1); ease_(A.wind, near * clamp((o?.V || 200) / 260, .2, 1.3) * .5, .15);
  const k = S.q.w.over?.win && !S.q.w.team ? S.q.w.foe.fate?.now : S.q.w.kills?.find(k => k.tag === 'me')?.now; if (k && k > T0 && k <= T) one_('fx', 'boom1', .8, .85); if (fight.tape.shots.some(s => s.by === 'me' && s.t > T0 && s.t <= T) && !(A.shot > t)) { A.shot = t + .09; one_('fx', 'tink2', .22, .5); }
}

/* ---------- 開く、閉じる ---------- */
async function open(i = 0) {
  if (S.busy || S.on || mode !== 'end' || !S.list.length) return; S.busy = true; wake();
  try { const types = [...new Set(S.list.flatMap(q => q.w === fight ? [] : q.w.all.map(o => o.type)))]; sndPull(['fx', 'fx2', ...(prefs.tune ? ['m_ace', 'm_st'] : [])], true); await Promise.all(types.map(needKit)); if (mode !== 'end') return; FINALE.off(); shrink(); mode = 'reel'; S.on = true; document.body.classList.add('reel'); $('end').hidden = true; $('reelRun').hidden = false; skyFor(null); go(i); tune(false); $('rlBack').focus({ preventScroll: true }); } catch (e) { console.error(e); if (S.on) close(); } finally { S.busy = false; }
}
function close() {
  if (!S.on) return; hush(); clear(); S.on = false; S.q = null; S.cuts = []; document.body.classList.remove('reel', 'idle'); $('reelRun').hidden = true; if (S.back) { const b = S.back; S.back = null; if (fight !== b.w || prefs.hour !== b.hour) CLIP.swap(b.w, b.hour); enter(); }
  bits = []; sweepBirds(); sweepBirds(); post.hole.w = 0; S.airOf = null; for (const s in craft) if (craft[s]) craft[s].root.scale.setScalar(1); mode = 'end'; lag = 0; if (!fight.net) RELIVE.close(); else for (const s of sides()) RV.k[s] = 1; skyFor(fight); post.cut(); for (const s of sides()) showPlane(s, planeOf(s), 0, true); moveCamera(0, true); $('end').hidden = false; drawTrack(); mixSound(); $('reel').focus({ preventScroll: true });
}
const next = d => { go(S.i + d); tune(false); };
function ui() { const n = S.list.length; $('rlNo').textContent = `${S.i + 1} / ${n}`; $('rlNext').hidden = n < 2; $('reelRun').classList.toggle('done', !!S.done); $('rlSave').hidden = !CLIP.typeOf(); }

/* 指で回す。軽く触れただけなら、次のカットへ */
const pad = $('rlView'); pad.addEventListener('pointerdown', e => { S.grab = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now() }; S.vy = S.vp = 0; S.still = 0; try { pad.setPointerCapture(e.pointerId); } catch {} });
pad.addEventListener('pointermove', e => { const G = S.grab; if (!G || G.id !== e.pointerId) return; const dx = (e.clientX - G.x) / Math.max(320, Math.min(W, H) * 1.3), dy = (e.clientY - G.y) / Math.max(320, Math.min(W, H) * 1.3); G.x = e.clientX; G.y = e.clientY; G.far += Math.abs(dx) + Math.abs(dy); if (G.far < .012) return; S.yaw -= dx * 3; S.pitch = clamp(S.pitch - dy * 2.2, -1.4, 1.4); const now = performance.now(), d = Math.max(8, now - (G.was || now - 16)) / 1000; G.was = now; S.vy = clamp(-dx * 3 / d, -3, 3); S.vp = clamp(-dy * 2.2 / d, -2, 2); S.still = 0; });
const lift = e => { const G = S.grab; if (!G || G.id !== e.pointerId) return; S.grab = null; S.still = 0; if (performance.now() - (G.was || 0) > 90) S.vy = S.vp = 0; if (G.far < .012 && performance.now() - G.at < 350 && S.k >= 0 && S.k < S.cuts.length - 1) S.t = S.cuts[S.k].at + S.cuts[S.k].dur; }; pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
$('reel').onclick = () => open(0); $('rlBack').onclick = close; $('rlNext').onclick = () => next(1); $('rlAgain').onclick = () => next(0); $('rlSave').onclick = () => save();
const key = e => { if (film) { if (e.code === 'Escape') cut_(); return; } if ($('clipBox')?.hidden === false) { if (e.code === 'Escape') CLIP.shut(); return; } if (e.code === 'Escape') close(); else if (e.code === 'ArrowRight') next(1); else if (e.code === 'ArrowLeft') next(-1); else if (e.code === 'Space' || e.code === 'Enter') { if (document.activeElement?.closest?.('#rlAct')) return; S.done ? next(0) : S.k < S.cuts.length - 1 && (S.t = S.cuts[S.k].at + S.cuts[S.k].dur); } else return; e.preventDefault(); };

/* ---------- 영상 저장 ----------
   いま見ている機動を、初めから 1280×720 で撮り直す。撮る間の板と窓は 격추 영상(clip.js) の物を借りる。最後に題字を 1.5 秒 */
const TAIL = 2.6; let film = null;
function save() {
  if (film || !S.on || !CLIP.typeOf()) return; const q = S.q; if (S.clip?.q === q) return CLIP.give(S.clip.file, S.clip.secs, $('rlSave'));
  film = { q, x: $('clipCv').getContext('2d', { alpha: false }), rec: null, bits: [], n: 0 }; S.film = true; CLIP.S.big = { quit: cut_ }; hush(); fit(); document.body.classList.add('clip'); $('clipRun').hidden = false; $('clipRun').querySelector('p').textContent = $t('reel_25'); $('clipBar').style.width = '0'; film.x.globalAlpha = 1; film.x.fillStyle = '#071226'; film.x.fillRect(0, 0, CLIP.W, CLIP.H); go(S.i); $('clipNo').focus({ preventScroll: true });
}
/* 描いた後に毎コマ呼ぶ。景色を板に写し、字を重ねる */
function after() {
  const F = film; if (!F || F.over) return; const x = F.x, w = CLIP.W, h = CLIP.H, c = renderer.domElement, end = S.all + TAIL, t = S.t; x.drawImage(c, 0, 0, c.width, c.height, 0, 0, w, h); letters(x, w, h, true); const a = smooth(clamp((t - S.all - .7) / .5, 0, 1));
  if (a > 0) { x.globalAlpha = a * .78; x.fillStyle = '#071226'; x.fillRect(0, 0, w, h); x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.font = '400 118px "Six Lat","Six Title"'; x.fillText('CHECK SIX', w / 2, h / 2 + 24); x.font = `400 25px ${HUD}`; x.fillStyle = '#a7b5c6'; x.fillText(CLIP.HOME, w / 2, h / 2 + 88); x.globalAlpha = 1; }
  if (!F.rec) { if (++F.n < 3) { S.t = 0; S.k = -1; return; } S.t = 0; S.k = -1; roll(F); return; } $('clipBar').style.width = `${Math.min(100, t / end * 100)}%`; if (t >= end) { F.over = 1; setTimeout(() => F === film && F.rec.stop(), 160); }      // 初めの数コマは、形や絵を送る引っかかりを残さないための空撮り
}
function roll(F) {
  const st = new MediaStream([...$('clipCv').captureStream(30).getVideoTracks(), ...tune(true)]), rec = F.rec = new MediaRecorder(st, { mimeType: CLIP.typeOf(), videoBitsPerSecond: 8e6, audioBitsPerSecond: 128e3 }); rec.ondataavailable = e => { if (e.data?.size) F.bits.push(e.data); }; rec.onerror = e => { console.error(e.error || e); cut_(); };
  rec.onstop = () => { const T = (rec.mimeType || CLIP.typeOf()).split(';')[0], b = new Blob(F.bits, { type: T }), secs = S.all + TAIL; for (const t of st.getTracks()) t.stop(); leave_(); if (b.size < 4000) return; S.clip = { q: F.q, secs, file: new File([b], `check-six-${F.q.id}.${/mp4/.test(T) ? 'mp4' : 'webm'}`, { type: T }) }; CLIP.give(S.clip.file, secs, $('rlSave')); }; rec.start();
}
function cut_() { const F = film; if (!F) return; if (F.rec) { F.rec.onstop = F.rec.ondataavailable = null; try { if (F.rec.state !== 'inactive') F.rec.stop(); } catch {} for (const t of F.rec.stream.getTracks()) t.stop(); } leave_(); $('rlSave').focus({ preventScroll: true }); }
/* 撮り終えたら、形を描き終えた所へ戻す */
function leave_() { hush(); film = null; S.film = false; CLIP.S.big = null; document.body.classList.remove('clip'); $('clipRun').hidden = true; $('clipRun').querySelector('p').textContent = $t('html_88'); fit(); post.cut(); S.t = S.all; S.spin = 0; tune(false); }
document.addEventListener('visibilitychange', () => { if (document.hidden && film) cut_(); if (document.hidden && S.on && S.a) hush(); else if (!document.hidden && S.on && !S.a) tune(false); });
return { S, begin, keep, offer, open, close, frame, after, hud, key, letters, find, study, go, save };
})();
