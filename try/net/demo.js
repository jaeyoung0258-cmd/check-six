'use strict';
/* ==================================================================
   機動の見本の画面。訓練で自分が飛ぶ前に、同じ場面をうまく飛んだ例を見せる
   説明が出ている間は時間をゆっくりにする。円すいは機首の先の弾が届く範囲で、相手の円すいから外れ、自分の円すいに入れるまでを追う
   場面と言葉は lesson.js、どの飛行を見せるかは demotab.js
   ================================================================== */
const DM = { id: '', move: '', run: null, bare: null, beats: [], trace: [], end: 0, T: 0, i: -1, read: 0, need: 0, rate: 0, stop: false, path: [], wide: 0, W: null, yaw: 0, pitch: .5, near: 1, seen: {}, sway: 0, bt: 0 };
const demoKeyOf = (id, m) => [prefs.me, prefs.foe, prefs.skill, id, m].join();
/* 見せる場面の種。表になければ、図で使っている場面 */
const demoSeed = (id, m) => { const i = DEMO_TAB[prefs.me + ':' + prefs.foe]?.[id]?.[prefs.skill]?.[['', ...DRILL[id].try].indexOf(m)]; return i >= 0 ? 31 + i * 7919 : rankCase(id, prefs.skill).find(r => r.m === m)?.seed ?? 31; };
const SAY = { dist: r => U.dist(r), spd: v => `${Math.round(v * U.k() / 10) * 10}${U.name()}`, kmh: l => U.spd(l.V, l.h) };

/* ---------- 出入り ---------- */
function openDemo(id = TR.id, move = TR.pick) {
  const seed = demoSeed(id, move), q = caseOf(seed), run = { ...mockDrill(id, move, q, EXPERT), move }; if (run.no) return false; const two = !!DRILL[id].pair, bare = move ? mockDrill(id, '', q) : null, said = (two ? bareSays2 : bareSays)(bare), L = (two ? beatsPair : beatsOf)(run, said, SAY);
  Object.assign(DM, { id, move, seed, run, bare: said ? bare : null, bs: two && bare ? bare.w.hitLog.find(h => h.on !== bare.w.foe)?.on.slot || 'me' : 'me', duel: null, beats: L.beats, trace: L.trace, end: L.end, T: 0, i: -1, read: 0, need: 0, rate: 0, stop: false, near: 1.22, sway: 0, bt: 0 }); DM.seen[demoKeyOf(id, move)] = 1;
  const w = fight = run.w; know = w.know; for (const s of sides()) { const o = planeOf(s); setSeat(craft[s], false); RV.o[s] = { type: o.type, p: o.p, fit: { engine: 1 }, side: s }; }
  framePath(); DM.wide = DM.W ? 1 : 0; mode = 'demo'; bits = []; note = null; sweepBirds(); $('drill').hidden = true; $('demo').hidden = false; $('dmName').textContent = move || two ? nameOf(move) : $t('demo_1'); $('dmJob').textContent = L.job; $('dmLine').innerHTML = DM.beats.map(() => '<i></i>').join(''); cueDemo(0); $('dmGo').focus({ preventScroll: true }); dirty = true; return true;
}
function closeDemo() { $('demo').hidden = true; bits = []; sweepBirds(); }
/* 一覧へ戻る */
function leaveDemo() { closeDemo(); mode = 'drill'; $('drill').hidden = false; TR.mid = null; showCase(DM.id, DM.move); }
/* 見せ終えたら、同じ場面の始まりへ。時間は最初の操作まで止まっている */
function demoDone() { const { id, move, seed } = DM; closeDemo(); TR.id = id; TR.pick = move; launchCase(id, seed, move); }

/* ---------- カメラの道筋 ---------- */
/* 2機がいつも収まるように、前後の時間でならした中心と広さを先に作る */
function framePath() {
  const A = fight.tape.me, B = fight.tape.foe, ALL = sides().map(s => fight.tape[s]), n = DM.trace.length, mid = []; for (let i = 0; i < n; i++) mid.push([0, 1, 2].map(j => ALL.reduce((m, R) => m + R[i][j], 0) / ALL.length));
  const K = 26; DM.path = mid.map((_, i) => { let c = [0, 0, 0], k = 0; for (let j = Math.max(0, i - K); j <= Math.min(n - 1, i + K); j++) { const w = 1 + Math.cos((j - i) / K * PI); c = mad(c, mid[j], w); k += w; } return { c: mul(c, 1 / k) }; });
  // 機動をしなかった時の道筋も見せる始まりだけは、それが入る広さにする
  DM.W = null; if (DM.bare) { const R = DM.bare.w.tape[DM.bs], e = DM.bare.w.team ? DM.bare.w.hitLog.find(h => h.on.slot === DM.bs) : DM.bare.w.events.find(e => e.k === 'gun' && e.by === 'foe' && e.hits > 0); DM.bt = Math.min(R.length - 1, Math.round((e ? e.t + .25 : 7) / TAPE)); const P = [...ALL.map(R => R[0]), ...R.slice(0, DM.bt + 1).filter((_, i) => i % 6 === 0), R[DM.bt]], lo = [0, 1, 2].map(i => Math.min(...P.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...P.map(p => p[i]))), c = mul(add(lo, hi), .5); DM.W = { c, P }; }
  // 見る向き。2機の間隔と経路の形がいちばん広がって見え、日が後ろから当たる所
  let top = -1; const N = Math.min(n, Math.round(DM.end / TAPE) + 1), P = []; for (let i = 0; i < N; i += 6) P.push([A[i], B[i], ...ALL.filter(R => R !== A && R !== B).map(R => R[i])]);
  const X_ = j => { const L = A.slice(0, N).map(p => p[j]); return Math.max(...L) - Math.min(...L); }, tilt = lerp(.62, .22, smooth(X_(1) / Math.max(1, Math.hypot(X_(0), X_(2))) * 1.7));
  for (const pitch of [.20, .30, .42, .55, .70]) for (let k = 0; k < 24; k++) {
    const a = k * PI / 12, s = Math.sin(pitch), c = Math.cos(pitch), X = [Math.cos(a), 0, -Math.sin(a)], Y = [-Math.sin(a) * s, c, -Math.cos(a) * s]; let gap = 0, m = 0, mx = 0, my = 0, xx = 0, yy = 0, xy = 0, big = 1;
    P.forEach(([p, q, ...more], i) => { const d = sub(q, p), r = len(d) || 1, C = DM.path[Math.min(n - 1, i * 6)].c; gap += Math.hypot(dot(d, X), dot(d, Y)) / r * (i < 12 ? 1.6 : 1); for (const v of [p, q, ...more]) { const e = sub(v, C), x = dot(e, X), y = dot(e, Y); m++; mx += x; my += y; xx += x * x; yy += y * y; xy += x * y; big += dot(e, e); } });
    mx /= m; my /= m; const area = Math.sqrt(Math.max(0, (xx / m - mx * mx) * (yy / m - my * my) - (xy / m - mx * my) ** 2)) / (big / m), eye = [Math.sin(a) * c, s, Math.cos(a) * c], v = gap / P.length + area * 1.6 + .16 * dot(eye, [SUN.x, SUN.y, SUN.z]) - 1.1 * Math.abs(pitch - tilt); if (v > top) { top = v; DM.yaw = a; DM.pitch = pitch; }
  }
}
function demoCamera(dt) {
  const D = DM, v = PAGE.box($('dmView')), k0 = D.box && D.box.W === W && D.box.H === H ? 1 - Math.exp(-dt * 4) : 1, box = D.box = { W, H, left: v.left, width: v.width, top: lerp(D.box?.top ?? v.top, v.top, k0), height: lerp(D.box?.height ?? v.height, v.height, k0) }, n = D.path.length, x = clamp(D.T / TAPE, 0, n - 1.001), i = Math.floor(x), k = x - i;
  if (!D.stop) { D.sway += dt; D.near += (1 - D.near) * (1 - Math.exp(-dt * 1.1)); } CX = box.left + box.width / 2; CY = box.top + box.height / 2; cam.pit = 0; view.shake = 0;
  const fov = 40, F = H / 2 / Math.tan(fov * PI / 360), yaw = D.yaw + (calm.matches ? 0 : .16 * Math.sin(D.sway * .16)), s = Math.sin(D.pitch), q = Math.cos(D.pitch), E = [Math.sin(yaw) * q, s, Math.cos(yaw) * q], X = [Math.cos(yaw), 0, -Math.sin(yaw)], Y = [-Math.sin(yaw) * s, q, -Math.cos(yaw) * s], hw = Math.max(70, box.width / 2 - Math.min(120, box.width * .17)), hh = Math.max(50, box.height / 2 - Math.min(74, box.height * .19));
  // 全機が名札ごと収まる距離。少し先までを見て早めに引く
  const S_ = sides();
  const far = (p, c) => { const e = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; return Math.max(Math.abs(dot(e, X)) / hw, Math.abs(dot(e, Y)) / hh) * F + dot(e, E); }, at = j => Math.max(...S_.map(s => far(fight.tape[s][j], D.path[j].c))); let m = 0, ws = 0; for (let j = Math.max(0, i - 24); j <= Math.min(n - 1, i + 30); j += 3) { const w = 1 + Math.cos((j - i) / 31 * PI); m += w * at(j); ws += w; }
  const a = D.path[i], b = D.path[i + 1] || a; let c = add(mul(a.c, 1 - k), mul(b.c, k)), d = Math.max(300 * fight.drill.u, m / ws * 1.03, lerp(at(i), at(Math.min(n - 1, i + 1)), k));
  const w = D.W ? smooth(D.wide) : 0; if (w) { const e = Math.max(d, ...D.W.P.map(p => far(p, D.W.c) * 1.04)); c = add(mul(c, 1 - w), mul(D.W.c, w)); d = lerp(d, e, w); } if (!calm.matches) d *= D.near;
  const p = mad(c, E, d), low = groundAt(p[0], p[2]) + 14; if (p[1] < low) p[1] = low; view.fov = fov; view.f = norm(sub(c, p)); view.u = UP; aimCamera(p, view.f, UP, fov, true); post.hole.set(c[0], c[1], c[2], d * .46);
}

/* ---------- 進み方 ---------- */
const readTime = b => b.k === 'end' ? 4.0 : clamp(.9 + .050 * (b.head + b.body).length, 1.9, 4.9);
function cueDemo(i) {
  const D = DM, b = D.beats[i]; D.i = i; D.read = 0; D.need = readTime(b); [...$('dmLine').children].forEach((e, j) => e.className = j < i ? 'was' : j === i ? 'on' : ''); const end = b.k === 'end', H_ = $('dmHead');
  H_.className = b.k === 'gain' ? 'ok' : end && !b.ok ? 'no' : ''; H_.innerHTML = b.k === 'step' && MOVE[D.move].steps.length > 1 ? `<i>${b.n}</i>${b.head}` : b.head; $('dmBody').textContent = end ? closing(b.ok) : b.body;
  $('dmPair').hidden = !end; if (end) $('dmPair').innerHTML = glyph($t('demo_2'), b.from, 0) + '<b></b>' + glyph($t('demo_3', Math.round(DM.end)), b.to, Math.round(DM.end / TAPE)); if (i) shot(b.k === 'gain' ? 1500 : 900, .10, .35);
}
/* 結びのひと言。うまくいきにくい機動の見本では、うまくいった例だと断る */
function closing(ok) { const r = rankCase(DM.id, prefs.skill).find(r => r.m === DM.move), p = r && !r.no ? Math.round(r.ok) : null; return !ok ? $t('demo_5', p === null ? '' : ` ${$t('demo_4', p)}`) : p !== null && p < 45 ? $t('demo_6', p) : $t('demo_7'); }
/* 自分から見た相手の位置と向きを、上から見た小さな図にする */
function glyph(name, l, i) {
  if (fight.team) return glyphPair(name, l, i); const p = fight.tape.me[Math.min(i, fight.tape.me.length - 1)], q = fight.tape.foe[Math.min(i, fight.tape.foe.length - 1)], f = horiz([p[15], p[16], p[17]]), r = cross(f, UP), d = sub(q, p), x = dot(d, r), y = dot(d, f), m = Math.hypot(x, y) || 1, R = 33, X = 50 + x / m * R, Y = 50 - y / m * R, g_ = horiz([q[15], q[16], q[17]]), a = Math.atan2(dot(g_, r), dot(g_, f)) * 180 / PI;
  const plane = c => `<path d="M0-10 2-3 10 3v2.5L2 3.2 1.6 7.5 4.5 10v1.5L0 10.2l-4.5 1.3V10l2.9-2.5L-2 3.2l-8 2.3V3L-2-3Z" fill="${c}"/>`, gone = !(q[13] & 16);
  const G = fight.drill.D.goal, more = gone ? '' : G === 'dodge' ? i ? DM.run.res.ok ? $t('demo_8') : $t('demo_9') : $t('demo_10') : G === 'escape' ? $t('demo_11', degOf(l.miss)) : G === 'speed' ? $t('demo_12', U.spd(l.V, l.h)) : $t('demo_13', degOf(l.aim));
  return `<figure><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 50 41 4a47 47 0 0 1 18 0Z" fill="rgba(255,215,106,.22)"/><g transform="translate(50 50)">${plane('#fff')}</g><g transform="translate(${X.toFixed(1)} ${Y.toFixed(1)}) rotate(${a.toFixed(0)})" opacity="${gone ? .45 : 1}"><path d="M0-8-6-40a40 40 0 0 1 12 0Z" fill="rgba(255,86,54,${gone ? 0 : .26})"/>${plane('#ff3b4e')}</g></svg><figcaption>${name}<strong>${gone ? $t('demo_14') : $t('demo_15', U.dist(l.r), whereIs(l))}</strong>${more ? `<small>${more}</small>` : ''}</figcaption></figure>`;
}
const nextBeat = () => { const D = DM; if (D.i >= D.beats.length - 1) return demoDone(); D.T = Math.max(D.T, D.beats[D.i + 1].t); bits = []; cueDemo(D.i + 1); dirty = true; }, prevBeat = () => { const D = DM, i = Math.max(0, D.i - (D.read > 1.2 ? 0 : 1)); D.T = D.beats[i].t; bits = []; cueDemo(i); dirty = true; };
function demoScene(dt) {
  const D = DM, B = D.beats, T0 = D.T; if (!D.stop) {
    D.read += dt; const b = B[D.i], n = B[D.i + 1], busy = D.read < D.need, want = b.k === 'start' || b.k === 'end' ? 0 : busy ? .26 : n && n.t - D.T > 1.6 ? n.t - D.T > 4 ? 2.8 : 1.9 : 1; D.rate += (want - D.rate) * (1 - Math.exp(-dt * 7)); D.T = Math.min(n ? n.t : D.end, D.T + dt * D.rate); if (b.k !== 'start') D.wide = Math.max(0, D.wide - dt / 1.6);
    if (!busy && (!n || D.T >= n.t - .001)) { if (!n) return demoDone(); cueDemo(D.i + 1); }
  }
  const T = D.T, step = T > T0 ? T - T0 : 0, w = fight; for (const s of sides()) pose(s, T, dt); demoCamera(dt); growPlanes(few ? 60 : 96); world.update(camera, dt); light(add(seen.me.pos, [0, 9000, 0])); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd;
  if (D.bare && D.wide > .02) bareTrail(); demoTrail(w.tape.foe, T, inkOf('foe')); if (w.team) for (const o of w.us) if (o !== w.me) demoTrail(w.tape[o.slot], T, inkOf('mate')); demoTrail(w.tape.me, T, inkOf('best'));
  for (const s of sides()) { const o = RV.o[s], v = seen[s]; if (!o.sunk) { jets(o, v, o.alive ? o.thr : 0, RV.k[s]); if (step > 0) smokeFrom(o, v, step); fx.streak(v.pos, [v.pos[0], Math.max(0, groundAt(v.pos[0], v.pos[2])), v.pos[2]], len(sub(v.pos, view.pos)) * .0006, 2, toneOf(s, T), .20); } }
  playShots(T0, T, step); fx.end();
}
/* 飛んだ跡。横木は1秒ごとで、傾きが機体の傾き。先の道は、うっすら見せる */
function demoTrail(R, T, col) {
  const now = T / TAPE, n = Math.min(R.length, Math.round(DM.end / TAPE) + 1); let a = null, b = null, was = 0; for (let i = 0; i < n; i += 2) {
    const p = R[i], P = [p[0], p[1], p[2]], far = len(sub(P, view.pos)), side = cross([p[3], p[4], p[5]], [p[6], p[7], p[8]]), hw = far * .0085, l = mad(P, side, -hw), r = mad(P, side, hw), old = i <= now, k = old ? .30 + .70 * clamp(1 - (now - i) * TAPE / 11, 0, 1) : .13, wd = far * (old ? .0020 : .0012);
    if (a) { fx.streak(a, l, wd, 3, col, k); fx.streak(b, r, wd, 3, col, k); } if (i % 20 === 0) fx.streak(l, r, wd, 3, col, k); a = l; b = r; was = old; if (p[13] & 8) break;
  }
}
/* 機動をしなかった時の道筋。始まりの説明の間に伸びていく */
function bareTrail() {
  const R = DM.bare.w.tape[DM.bs], n = Math.round(DM.bt * (DM.i ? 1 : smooth(DM.read / Math.min(2.6, DM.need * .7)))), col = inkOf('other'), k = .85 * smooth(DM.wide); let a = null; for (let i = 0; i <= n; i += 3) { const P = R[i].slice(0, 3); if (a && i % 12 < 8) fx.streak(a, P, len(sub(P, view.pos)) * .0022, 3, col, k); a = P; }
}

/* ---------- 重ねて描く物 ---------- */
/* 機首の先の、弾が届く範囲。相手が入ると濃くなる */
function gunCone(s, R, rgb, a) {
  const v = seen[s], o = RV.o[s], ang = .075, tip = spot(mad(v.pos, v.n, RV.k[s] * o.p.len * .5)), C = mad(v.pos, v.n, R), q = R * Math.tan(ang), P = []; if (a < .02 || !tip.on) return; for (let i = 0; i < 24; i++) { const t = i / 12 * PI, p = spot(mad(mad(C, v.u, Math.cos(t) * q), v.r, Math.sin(t) * q)); if (!p.on) return; P.push(p); }
  const path = L => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); }, side = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x), S = [tip, ...P].sort((a, b) => a.x - b.x || a.y - b.y), half = L => { const h = []; for (const p of L) { while (h.length > 1 && side(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, hull = [...half(S), ...half(S.slice().reverse())];
  const e = spot(C), G = g.createLinearGradient(tip.x, tip.y, e.x, e.y); G.addColorStop(0, `rgba(${rgb},${(a * .75).toFixed(3)})`); G.addColorStop(1, `rgba(${rgb},${(a * .20).toFixed(3)})`); g.fillStyle = G; path(hull); g.fill(); g.lineWidth = 1.3; g.lineJoin = 'round'; g.strokeStyle = `rgba(${rgb},${Math.min(1, a * 1.5).toFixed(3)})`; path(P); g.stroke(); path(hull); g.strokeStyle = `rgba(${rgb},${(a * .8).toFixed(3)})`; g.stroke();
}
/* 名札の置き場所。2機が近い時は上下に分ける */
const other = s => s !== 'foe' ? 'foe' : DM.duel?.[0] === 'foe' ? DM.duel[1] : 'me';
function tagAt(s, box) {
  const o = RV.o[s], p = spot(seen[s].pos), q = spot(seen[other(s)].pos); if (!p.on || p.x < 0 || p.x > W || p.y < box.top - 20 || p.y > box.bottom + 10) return null; const r = Math.max(20, RV.k[s] * o.p.len * .5 * focal() / p.z), up = q.on && Math.abs(q.x - p.x) < 150 ? p.y <= q.y : p.y - r - 40 > box.top;
  return { o, p, r, up, x: clamp(p.x, box.left + 70, box.right - 70), y: up ? p.y - r - 24 : p.y + r + 14 };
}
function tagPlane(s, box) {
  const t = tagAt(s, box); if (!t) return; const { o, x, y } = t, small = box.width < 560, h0 = fight.tape[s][0][1], dh = o.pos[1] - h0; text(s === 'me' ? $t('demo_16') : $t('demo_17'), x, y, small ? 15 : 17, { f: KR, c: s === 'me' ? INK : '#ff8a96' });
  text(o.alive ? `${U.spd(o.V, o.pos[1])}${s === 'me' && o.n > 2.5 ? `  ${o.n.toFixed(0)}G` : ''}` : $t('demo_18'), x, y + 17, small ? 12.5 : 14, { w: 600, f: KR }); if (s === 'me' && o.alive && Math.abs(dh) > 90) text(`${dh > 0 ? '▲' : '▼'} ${U.alt(Math.abs(dh))}`, x, y + (t.up ? -19 : 34), small ? 12.5 : 14, { w: 600, f: KR, c: dh > 0 ? '#bfe9f2' : '#ffe1a0' });
}
/* 当てるために機首を向けるべき所。弾が届くまでに相手が動くので、相手より前にある。機首がそこから何度足りないかを数字で出す */
function aimRing(s, rgb, a, deep, box) {
  const t = other(s), q = RV.o[s], o = { ...q, trace: [] }, e = { ...RV.o[t], trace: [] }, A = aimAt(o, e, 0), p = spot(mad(o.pos, A.a, A.r)), tip = spot(mad(seen[s].pos, seen[s].n, RV.k[s] * o.p.len * .5)), c = `rgba(${rgb},${a.toFixed(2)})`; if (a < .20 || !p.on || !tip.on) return;
  g.setLineDash([5, 6]); line(tip.x, tip.y, p.x, p.y, 1.4, `rgba(${rgb},${(a * .6).toFixed(2)})`); g.setLineDash([]); arcAt(p.x, p.y, 11, 0, 6.3, 5, `rgba(4,16,52,${(a * .45).toFixed(2)})`); arcAt(p.x, p.y, 11, 0, 6.3, 2.4, c); g.fillStyle = c; g.beginPath(); g.arc(p.x, p.y, 2.6, 0, 6.3); g.fill();
  const v = tagAt(t, box); if (!deep || !v) return; const in_ = A.err < .075, w_ = 104, hits = (x, y) => Math.abs(x - v.x) < w_ / 2 + 54 && y > v.y - 28 && y < v.y + 42 || Math.hypot(Math.max(0, Math.abs(x - v.p.x) - w_ / 2), y - v.p.y) < v.r * .8;      // 名札と機体に重ならない所を順に探す
  const [x, y] = [[p.x + 20 + w_ / 2, p.y], [p.x - 20 - w_ / 2, p.y], [p.x, p.y + 27], [p.x, p.y - 27], [v.p.x, v.p.y + v.r + (v.up ? 22 : 62)]].find(([x, y]) => x > box.left + w_ / 2 && x < box.right - w_ / 2 && y > box.top && !hits(x, y)) || [p.x, p.y + 27];
  g.globalAlpha = Math.min(1, a * 1.3); text(in_ ? s !== 'foe' ? $t('demo_19') : $t('demo_20') : $t('demo_21', degOf(A.err)), x, y, 14, { f: KR, c: `rgb(${rgb})` }); g.globalAlpha = 1;
}
function labelDemo() {
  if (fight.team) { labelPair(); return labelBare(); } const D = DM, w = fight, G = w.drill.D.goal, l = D.trace[Math.min(D.trace.length - 1, Math.round(D.T / TAPE))], u = w.drill.u, box = PAGE.box($('dmView')), near = smooth((2600 * u - l.r) / (1100 * u)), reach = s => Math.min(w[s].p.sight.v * 1.05, 900 * u);
  if (l.ok && G !== 'dodge') {                // 狙っている側の円すいと、狙うべき所。両方が向き合う時は、近い方だけに数字を出す
    const f = near * smooth((1.30 - l.eo) / .7), m = near * smooth((1.15 - l.mo) / .7) * (l.mt > 1.1 ? 1 : .3), lead = m > f + .1 || (m > .1 && G !== 'escape' && G !== 'speed' && l.aim < l.miss) ? 'me' : 'foe'; gunCone('foe', reach('foe'), '255,86,54', f * (l.miss < .08 && l.r < reach('foe') ? .85 : .48)); gunCone('me', reach('me'), '255,215,106', m * (l.aim < .08 && l.r < reach('me') ? .85 : .44));
    if (lead === 'foe') aimRing('foe', '255,150,125', f, l.r < 1500 * u, box); else aimRing('me', '255,225,140', m, l.r < 1500 * u, box);
  }
  for (const s of SIDES) tagPlane(s, box);
  for (const m of w.tape.missiles) { const age = D.T - m.now; if (age < .2 || !m.shown || age > (m.track[m.track.length - 1]?.[3] ?? 0)) continue; const p = spot(m.shown); if (p.on && p.y > box.top && p.y < box.bottom) text($t('demo_22'), p.x, p.y - 20, 14, { f: KR, c: m.by_ === 'me' ? GOLD : '#ff8a96' }); }
  const A = spot(seen.me.pos), B = spot(seen.foe.pos), gap = Math.hypot(A.x - B.x, A.y - B.y); if (l.ok && A.on && B.on && gap > 190) { const x = (A.x + B.x) / 2, y = (A.y + B.y) / 2 + 20; if (y > box.top + 10 && y < box.bottom) text(U.dist(l.r), x, y, 15, { f: NUM, c: '#dfeaec' }); }
  labelBare();
  if (D.rate > 1.4 && !D.stop) text($t('demo_23'), CX, box.top + 14, 13, { f: KR, w: 600, c: '#e8eeff' }); else if (D.stop) text($t('demo_24'), CX, box.top + 14, 15, { f: KR, c: GOLD });
}
/* 機動をしなかった時にどうなるかの、道筋の終わりの札 */
function labelBare() {
  const D = DM, box = PAGE.box($('dmView')), so = fight.team ? $t('demo_25') : $t('demo_26');
  if (D.bare && D.wide > .3 && D.i <= 0) { const p = spot(D.bare.w.tape[D.bs][D.bt]), y = D.bare.res.why, hit = /^(hurt|shot|matehurt|mateshot)$/.test(y), a = smooth((D.read - 2.0) / .4); if (p.on && a > 0) { g.globalAlpha = a; if (hit) for (const [w_, c] of [[7, 'rgba(4,16,52,.6)'], [3.5, '#ff7a5c']]) { line(p.x - 9, p.y - 9, p.x + 9, p.y + 9, w_, c); line(p.x - 9, p.y + 9, p.x + 9, p.y - 9, w_, c); } text(hit ? $t('demo_27', so) : so, clamp(p.x, box.left + 90, box.right - 90), p.y - 24, 15, { f: KR, c: '#bfe9f2' }); g.globalAlpha = 1; } }
}

/* ---------- 操作 ---------- */
const holdDemo = () => { DM.stop = !DM.stop; dirty = true; };
function demoKey(e) {
  const c = e.code, on = document.activeElement?.tagName === 'BUTTON' && document.activeElement.closest('#demo') && document.activeElement.id !== 'dmGo'; if (e.repeat && !c.startsWith('Arrow')) return e.preventDefault(); const do_ = f => { f(); e.preventDefault(); };
  if (c === 'Escape') do_(leaveDemo); else if (c === 'KeyP') do_(holdDemo); else if (c === 'ArrowRight' || c === 'ArrowDown' || (c === 'Space' && !on)) do_(nextBeat); else if (c === 'ArrowLeft' || c === 'ArrowUp') do_(prevBeat); else if (c === 'Enter' && !on) do_(demoDone); else if (c === 'KeyM') toggleSound();
}
$('dmGo').onclick = demoDone; $('dmBack').onclick = leaveDemo; $('dmNext').onclick = nextBeat; $('dzDemo').onclick = () => openDemo(TR.id, TR.mine ? TR.want ?? bestMove(TR.id, prefs.skill) : TR.pick); $('redo').onclick = () => redoDemo();
/* 自分で飛ぶ前に止まっている間、もう一度見る */
function redoDemo() { const d = fight?.drill; if (!d?.wait || d.want === undefined) return; for (const s of sides()) setSeat(craft[s], false); TR.mid = null; showBoard(); TR.id = d.id; TR.pick = d.want; if (!openDemo(d.id, d.want)) showCase(d.id); }
