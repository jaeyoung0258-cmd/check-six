'use strict';
/* ==================================================================
   戦闘リビュー。記録(fight.tape)から全機・弾・ミサイル・フレアをその時刻の姿に戻し、好きな向きから見る
   編隊戦では機体を slot で区別し、「自分」と「狙っている相手」は時刻によって替わる(meAt, preyAt)
   下の図は時間の流れ、右の一覧は analyze.js が選んだ場面。どちらを押してもその時刻へ飛ぶ
   遠くから見る時は、機体とミサイルを見分けられる大きさまで拡大して描く
   ================================================================== */
const RV = { T: 0, end: 0, play: false, back: false, rate: 1, cam: 'all', yaw: 0, pitch: .5, zoom: 1, d: 0, at: null, look: 0, what: 'E', rest: 0, A: null, of: null, o: {}, down: {}, k: { me: 1, foe: 1 }, lines: [], base: null, now: -1, open: false };
const RV_CAM = [['all', $t('review_1')], ['me', $t('review_2')], ['foe', $t('review_3')], ['top', $t('review_4')]], RV_WHAT = [['E', $t('review_5')], ['V', $t('review_6')], ['h', $t('review_7')], ['n', 'G']], RV_RATE = [1, 2, 4, .25, .5];
const SIDES = ['me', 'foe'], TONE = { me: [1, 1, 1], foe: [1, .34, .20] };
const stir = () => { RV.rest = .8; dirty = true; };
const sides = () => fight?.team ? fight.all.map(o => o.slot) : SIDES, planeOf = s => fight.team ? fight.all.find(o => o.slot === s) : fight[s];
const logAt = T => fight.log[clamp(Math.round(T * 10), 0, fight.log.length - 1)], meAt = T => fight.team ? seatAt(fight, T) : 'me', preyAt = T => fight.team ? logAt(T)?.tgt || 'foe' : 'foe';
const toneOf = (s, T) => !fight.team ? TONE[s] : planeOf(s).team ? TONE.foe : s === meAt(T) ? TONE.me : MATE_TONE;

/* ---------- 開く・閉じる ---------- */
function openReview() {
  FINALE.off(); shrink();
  if (fight?.over && mode === 'end') RELIVE.open();      // 記録は無傷の姿から始め、落ちた時刻から壊れた姿になる(relive.js)
  const w = fight; if (!w?.over || mode !== 'end') return; if (RV.of !== w) { RV.of = w; RV.A = analyze(w, U); }
  skyFor(null);      // 一面の雲や雨の中では飛んだ跡が見えないので、ここだけ晴れにする
  mode = 'review'; RV.open = true; document.body.classList.add('review'); $('end').hidden = true; $('review').hidden = false; bits = []; flash = 0; sweepBirds(); sweepBirds(); $('rvRate').textContent = '1×';
  RV.end = Math.min((w.tape.me.length - 2) * TAPE, w.over.t + RELIVE.tail(w)); RV.T = Math.max(0, (w.pass || 0) - 2.5); RV.rate = 1; RV.base = null; RV.now = -1; RV.at = null;
  RV.who = ''; RV.slip = [0, 0, 0]; RV.w = {}; for (const s of sides()) { const o = planeOf(s); setSeat(craft[s], false); RV.o[s] = { type: o.type, p: o.p, fit: { engine: 1 }, side: s, slot: s, ward: o.ward }; }
  { const a = rowAt('me', RV.T).pos, b = rowAt('foe', RV.T).pos, d = sub(b, a); RV.yaw0 = Math.atan2(d[0], d[2]) + PI / 2; } setCam('all'); drawPaths(); listNotes(); if (w.run) $('rvHead').textContent = $t('review_8'); playReview(true); mixSound(); $('rvPlay').focus({ preventScroll: true });
}
function leaveReview() {                      // 画面の物を片づける。どこから抜ける時も通る
  if (!RV.open) return; RV.open = RV.play = false; document.body.classList.remove('review'); $('review').hidden = true; for (const l of RV.lines) { l.removeFromParent(); l.geometry.dispose(); l.material.dispose(); } RV.lines = [];
  for (const s in craft) if (craft[s]) craft[s].root.scale.setScalar(1); for (const s of SIDES) if (craft[s]) craft[s].root.visible = true; bits = []; sweepBirds(); sweepBirds();
}
function closeReview() { leaveReview(); skyFor(fight); mode = 'end'; lag = 0; $('end').hidden = false; RELIVE.close(); for (const s of sides()) showPlane(s, planeOf(s), 0, true); moveCamera(0, true); drawTrack(); $('replay').focus({ preventScroll: true }); }
function drawPaths() {                        // 飛んだ跡の全体を細い線で残す
  for (const s of sides()) { const R = fight.tape[s], all_ = Math.min(R.length, Math.ceil(RV.end / TAPE) + 1), hit = fight.team ? R.findIndex(p => p[13] & 8) : -1, n = hit > 0 ? Math.min(all_, hit + 1) : all_, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = R[i][0]; P[i * 3 + 1] = R[i][1]; P[i * 3 + 2] = R[i][2]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (fight.team) { const C = new Float32Array(n * 3), foe = planeOf(s).team; for (let i = 0; i < n; i++) C.set(foe ? [1, .15, .065] : s === meAt(i * TAPE) ? [1, 1, 1] : [.13, .57, 1], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: fight.team || s === 'me' ? 0xffffff : 0xff6a48, vertexColors: !!fight.team, transparent: true, opacity: fight.team ? .30 : .42, fog: false, toneMapped: false, depthWrite: false })); l.frustumCulled = false; l.renderOrder = 4; scene.add(l); RV.lines.push(l); }
}
function setCam(c) { RV.cam = c; RV.zoom = 1; RV.d = 0; RV.at = null; RV.who = ''; [RV.yaw, RV.pitch] = c === 'all' ? [RV.yaw0, .46] : c === 'top' ? [0, 1.55] : [0, .24]; for (const b of all('#rvCam button')) b.setAttribute('aria-pressed', b.dataset.v === c); stir(); }
function playReview(on) { if (on && RV.T >= RV.end - .05) RV.T = 0; RV.play = on; $('rvPlay').setAttribute('aria-label', on ? $t('review_9') : $t('review_10')); $('rvPlay').classList.toggle('on', on); stir(); }
function seek_(t) { RV.T = clamp(t, 0, RV.end); bits = []; stir(); }

/* ---------- 記録を読む ---------- */
function rowAt(side, T) {                     // 時刻 T の状態。位置は速度も使って滑らかにつなぐ
  const R = fight.tape[side], x = clamp((T - STEP) / TAPE, 0, R.length - 1.001), i = Math.floor(x), k = x - i, a = R[i], b = R[i + 1] || a, m = j => a[j] + (b[j] - a[j]) * k, v = j => [m(j), m(j + 1), m(j + 2)], down = a[13] & 8;
  const k2 = k * k, k3 = k2 * k, h0 = 2 * k3 - 3 * k2 + 1, h1 = (k3 - 2 * k2 + k) * TAPE * a[9], h2 = 3 * k2 - 2 * k3, h3 = (k3 - k2) * TAPE * b[9], n = norm(v(3));
  return { pos: down ? a.slice(0, 3) : [0, 1, 2].map(j => h0 * a[j] + h1 * a[15 + j] + h2 * b[j] + h3 * b[15 + j]), n, u: flat(v(6), n), f: norm(v(15)), V: m(9), g: m(10), thr: m(11), hp: m(12), flag: a[13], w: m(14) };
}
function pose(side, T, dt) {
  const r = rowAt(side, T), v = seen[side], c = craft[side], o = RV.o[side], down = !!(r.flag & 8); v.pos = r.pos; v.n = r.n; v.u = r.u; v.r = cross(r.n, r.u);
  Object.assign(o, { pos: r.pos, f: r.f, u: r.u, nose: r.n, V: r.V, n: r.g, thr: r.thr, hp: r.hp, fire: r.flag & 4 ? 1 : 0, alive: !!(r.flag & 16), crashed: down, sunk: down });
  c.root.visible = !down; c.root.position.fromArray(r.pos); orient(c.root, v.n, v.u, v.r); if (c.disc) c.disc.uT.value = T * 23; c.surfaces(clamp((r.g - 1) / (o.p.nMax - 1), -1, 1), clamp(r.w / 2.4, -1, 1), 0, dt || .2);
  const L = slung(planeOf(side)).map(A => A.L.n - fight.tape.missiles.filter(m => m.slot === side && m.now <= T && m.K === A.K).length); stores(side, L.length ? L : -1); return o;
}

/* 遠くても見分けられる大きさまで拡大する。2機が重なるほどには大きくしない */
function growPlanes(px) {
  const S = sides(), team = fight.team; for (const s of S) { let gap = 1e9; for (const q of S) if (q !== s && !(team && RV.o[q].sunk)) gap = Math.min(gap, len(sub(seen[s].pos, seen[q].pos))); const L = AIRCRAFT[craft[s].id].len, far = len(sub(seen[s].pos, view.pos)), k = clamp(px * far / (focal() * L), 1, Math.max(1, gap * .5 / L)); RV.k[s] = k; craft[s].root.scale.setScalar(k); } }

/* ---------- 1フレーム ---------- */
function reviewScene(dt) {
  const T0 = RV.T, w = fight; if (RV.play) { RV.T += dt * RV.rate; if (RV.T >= RV.end) { RV.T = RV.end; playReview(false); } } const T = RV.T, step = RV.play ? T - T0 : 0;
  const S = sides(), team = fight.team, me = meAt(T), prey = preyAt(T); for (const s of S) pose(s, T, dt); reviewCamera(dt, step); if (team) S.sort((a, b) => len(sub(seen[a].pos, view.pos)) - len(sub(seen[b].pos, view.pos)));      // 炎の数には限りがあるので、近い機体から描く
  growPlanes(few ? 40 : 52);
  RELIVE.step(T0, T, step);
  world.update(camera, dt); light(add(seen[me].pos, [0, 9000, 0]));      // 拡大した機体には影の範囲が足りないので、影は使わない
  fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd;
  for (const s of S) {
    const o = RV.o[s], v = seen[s], k = RV.k[s], tone = toneOf(s, T), main = !team || s === me || s === prey; if (!o.sunk) { jets(o, v, o.alive ? o.thr : 0, k); if (step > 0) smokeFrom(o, v, step); const g_ = Math.max(0, groundAt(v.pos[0], v.pos[2])); fx.streak(v.pos, [v.pos[0], g_, v.pos[2]], len(sub(v.pos, view.pos)) * .0006, 2, tone, main ? .34 : .20); }
    const R = w.tape[s], i1 = Math.min(R.length - 1, Math.floor((T - STEP) / TAPE)), n = main ? 300 : 180, d = main ? 2 : 4; let next = v.pos;      // 直前の跡。自分と狙っている相手は15秒、ほかは9秒
    for (let i = i1 - (i1 % d + d) % d; i >= Math.max(0, i1 - n); i -= d) { const p = R[i], q = [p[0], p[1], p[2]], a = 1 - (i1 - i) / n; if (!team || !(p[13] & 8)) fx.streak(q, next, len(sub(q, view.pos)) * (main ? .0015 : .0012), 2, tone, (main ? .80 : .55) * Math.pow(a, .8)); next = q; }
  }
  playShots(T0, T, step); fx.end(); drawGraph(); followNotes();
  $('rvTime').textContent = `${mmss(T)} / ${mmss(RV.end)}`;
}
/* 弾・ミサイル・フレア・命中を、時刻 T の姿で描く */
function playShots(T0, T, step) {
  const w = fight;
  const drop = t => [0, -.5 * G0 * t * t, 0];
  for (const s of w.tape.shots) { const t = T - s.t; if (t < 0 || t > (s.rec.done ?? s.end)) continue; const v0 = len(s.v), d = mul(s.v, 1 / v0), k = s.R.k * density(s.p[1]) / 1.225, p = add(mad(s.p, d, Math.log(1 + k * v0 * t) / k), drop(t)); fx.streak(mad(p, d, -Math.min(14, v0 * t)), p, Math.max(s.R.w, len(sub(p, view.pos)) * .0010), 0, s.R.glow, .95); }
  for (const m of w.tape.missiles) {
    const K = m.K, Q = m.track, age = T - m.now, last = Q.length ? Q[Q.length - 1][3] : 0; if (age < 0 || age > last + 9 || Q.length < 3) continue; if (age > last) { plume(m, T, null); continue; }
    let i = Q.length - 2; while (i > 0 && Q[i][3] > age) i--; const a = Q[i], b = Q[i + 1], k = clamp((age - a[3]) / Math.max(1e-3, b[3] - a[3]), 0, 1), p = [0, 1, 2].map(j => lerp(a[j], b[j], k)), d = norm(sub(b, a)), far = len(sub(p, view.pos)); flyBird(m, p, d, clamp(17 * far / (focal() * K.len), 1, 70)); motor(p, d, age, K, clock); plume(m, T, p); m.shown = p;
  }
  w.tape.flares.forEach((f, i) => { const t = T - f.t; if (t < 0 || t > 4.2) return; ember(flareAt(f, t), t, 4.2, clock, i); });
  for (const f of w.tape.flares) flareSmoke(f, T - f.t, 4.2);
  if (step > 0) burstsIn(T0, T); sweepBirds(); moveBits(step, fx);
}
const downAt = s => RV.down[s] ?? (RV.down[s] = (i => i < 0 ? 1e9 : STEP + i * TAPE)(fight.tape[s].findIndex(p => p[13] & 8)));      // 海や地面に落ちた時刻
function burstsIn(a, b) {                     // この間に起きた命中と爆発。落とされた機体の壊れ方は relive.js
  const w = fight, in_ = t => t > a && t <= b;
  for (const q of w.tape.bangs) if (in_(q.t)) { const o = RV.o[q.on]; q.blast ? blast(q.p, mul(o.f, o.V * .3), .30) : sparkAt(q.p, q.he, mul(o.f, o.V)); }
  for (const s of sides()) { const o = RV.o[s], p = planeOf(s), k = w.team ? w.kills.find(k => k.of.slot === s) : null; if (!p.fate && !o.sunk && (w.team ? k && k.how !== 'ground' && in_(k.now) : w.over && in_(w.over.t) && !p.alive)) blast(o.pos, mul(o.f, o.V), .9); if (in_(downAt(s))) WRECK.impact(o); }
}
function reviewCamera(dt, step = 0) {
  const box = PAGE.box($('rvView')), T = RV.T, sa = meAt(T), sb = preyAt(T), a = seen[sa].pos, b = seen[sb].pos, k = v => RV.at ? 1 - Math.exp(-dt * v) : 1; CX = box.left + box.width / 2; CY = box.top + box.height / 2; cam.pit = 0; view.shake = 0;
  const fov = 46, F = H / 2 / Math.tan(fov * PI / 360), one = RV.cam === 'me' || RV.cam === 'foe', own = RV.cam === 'foe' ? b : a, other = RV.cam === 'foe' ? a : b; let at, d, yaw = RV.yaw, pitch = RV.pitch;
  if (one && fight.team) {                    // 追う機体が替わった時は、前の所から滑らかに移る
    const s = RV.cam === 'foe' ? sb : sa; if (RV.who !== s) { if (RV.who && RV.at && len(sub(RV.at, own)) < 9000) { RV.slip = sub(RV.at, own); stir(); } else RV.slip = [0, 0, 0]; RV.who = s; } RV.slip = mul(RV.slip, Math.exp(-dt * 3.5));
  }
  if (one) { const L = AIRCRAFT[craft[RV.cam === 'foe' ? sb : sa].id].len, to = Math.atan2(other[0] - own[0], other[2] - own[2]) + PI, turn = ((to - RV.look + 3 * PI) % (2 * PI)) - PI; RV.look = RV.at ? RV.look + turn * k(3) : to; at = fight.team ? add(own, RV.slip) : own; d = (2.6 * L + 6) * RV.zoom * Math.max(1, 330 / box.height) * (RV.o[RV.cam === 'foe' ? sb : sa].sunk ? 3.6 : 1); yaw += RV.look; }       // 自分の後ろから相手の方を見る。落ちた後は、水柱の外まで下がる
  else if (fight.team) {                      // 飛んでいる全機が入る所。落ちた機体の重みは2秒ほどかけて抜く
    let m = [0, 0, 0], n = 0, R = 0; const S = sides(); for (const s of S) { const o = RV.o[s], to = o.alive ? 1 : 0; RV.w[s] = RV.at && step <= .5 ? (RV.w[s] ?? to) + clamp(to - (RV.w[s] ?? to), -dt * .5, dt) : to; } if (!S.some(s => RV.w[s] > .01)) RV.w[sa] = 1;
    for (const s of S) { m = mad(m, seen[s].pos, RV.w[s]); n += RV.w[s]; } m = mul(m, 1 / n); for (const s of S) R = Math.max(R, len(sub(seen[s].pos, m)) * smooth(RV.w[s])); at = RV.at ? add(mul(RV.at, 1 - k(4)), mul(m, k(4))) : m; d = clamp((R + 70) * F / (Math.min(box.width, box.height) * .40), 260, 26000) * RV.zoom;
  }
  else { const m = mul(add(a, b), .5), gap = len(sub(a, b)); at = RV.at ? add(mul(RV.at, 1 - k(5)), mul(m, k(5))) : m; d = clamp((gap / 2 + 70) * F / (Math.min(box.width, box.height) * .36), 220, 26000) * RV.zoom; }
  RV.at = at; RV.d = RV.d ? RV.d + (d - RV.d) * (1 - Math.exp(-dt * 4)) : d; const c = Math.cos(pitch), p = add(at, mul([Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c], RV.d)), low = groundAt(p[0], p[2]) + 14; if (p[1] < low) p[1] = low;
  view.fov = fov; view.f = norm(sub(at, p)); view.u = UP; aimCamera(p, view.f, UP, fov, true);
}
/* 機体とミサイルの名札 */
/* 相手までの距離 */
const farOf = T => { if (!fight.team) return $t('review_13', U.dist(len(sub(seen.me.pos, seen.foe.pos)))); const me = meAt(T), prey = preyAt(T); return $t('review_15', slotName(fight, planeOf(prey)), U.dist(len(sub(seen[me].pos, seen[prey].pos)))); };
function labelReview(box = PAGE.box($('rvView')), T = RV.T, far = true) {      // far: 距離も書くか
  const small = box.width < 560; if (far) text(farOf(T), CX, box.bottom - 14, 14, { f: KR, w: 600 }); if (fight.team) return labelTeam(box, T, small);
  const near2 = (() => { const a = spot(seen.me.pos), b = spot(seen.foe.pos); return a.on && b.on && Math.hypot(a.x - b.x, a.y - b.y) < 90; })(); let taken = null;
  for (const s of SIDES) { const o = RV.o[s], p = spot(seen[s].pos); if (!p.on || p.x < box.left + 8 || p.x > box.right - 8 || p.y < box.top - 6 || p.y > box.bottom + 6) continue; const r = Math.max(18, RV.k[s] * o.p.len * .5 * focal() / p.z), up = near2 ? s === 'me' ? p.y < spot(seen.foe.pos).y : spot(seen.me.pos).y >= p.y : p.y - r - 44 > box.top - 30, y0 = up ? p.y - r - 26 : p.y + r + 14, y = taken && Math.abs(taken.y - y0) < 38 && Math.abs(taken.x - p.x) < 150 ? taken.y + (y0 >= taken.y ? 40 : -40) : y0, x = clamp(p.x, box.left + 74, box.right - 74), col = s === 'me' ? INK : '#ff8a96';
    taken = { x: p.x, y };
    text(`${s === 'me' ? $t('review_11') : $t('review_12')} ${o.p.name}`, x, y, small ? 13 : 15, { f: KR, c: col }); if (o.alive) text(`${U.spd(o.V, o.pos[1])}  ${U.alt(o.pos[1])}  ${o.n.toFixed(1)}G`, x, y + 17, small ? 12 : 13, { w: 600, f: KR }); }
  for (const m of fight.tape.missiles) { const age = T - m.now; if (age < .2 || !m.shown || age > m.track[m.track.length - 1]?.[3]) continue; const p = spot(m.shown); if (p.on && p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom) text(m.K.name, p.x, p.y - 18, 13, { c: m.by_ === 'me' ? GOLD : '#ff8a96' }); }
}

/* 編隊戦の名札。自分と狙っている相手は2行、ほかは呼び名だけ。空いた所を上・下・右・左の順に探し、なければ出さない */
function labelTeam(box, T, small) {
  const me = meAt(T), prey = preyAt(T), S = sides().filter(s => RV.o[s].pos && !RV.o[s].sunk).sort((a, b) => (b === me) * 2 + (b === prey) - (a === me) * 2 - (a === prey)), used = [], free = r => !used.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
  const P = S.map(s => [s, spot(seen[s].pos)]).filter(([, p]) => p.on && p.x > box.left + 4 && p.x < box.right - 4 && p.y > box.top - 4 && p.y < box.bottom + 4); for (const [s, p] of P) { const r = 7; used.push([p.x - r, p.y - r, p.x + r, p.y + r]); }
  for (const [s, p] of P) {
    const o = RV.o[s], pl = planeOf(s), main = s === me || s === prey, size = main ? small ? 13 : 15 : small ? 12 : 13, name = s === me ? $t('review_14', o.p.name) : s === prey && !pl.ward ? `${slotName(fight, pl)} ${o.p.name}` : slotName(fight, pl), info = `${U.spd(o.V, o.pos[1])}  ${U.alt(o.pos[1])}  ${o.n.toFixed(1)}G`, two = main && o.alive, col = pl.team ? '#ff8a96' : s === me ? INK : '#7cc0ff';
    g.font = `700 ${size}px ${KR}`; let w2 = g.measureText(name).width / 2; if (two) { g.font = `600 ${small ? 12 : 13}px ${KR}`; w2 = Math.max(w2, g.measureText(info).width / 2); } w2 += 4; const h = two ? 36 : 18, r = Math.max(10, RV.k[s] * o.p.len * .5 * focal() / p.z) + 5, spots = [[0, -r - h / 2], [0, r + h / 2], [r + w2, 0], [-r - w2, 0], ...(main ? [[0, -r - h * 1.5], [0, r + h * 1.5]] : [])]; let at = null;
    for (const [dx, dy] of spots) { const x = clamp(p.x + dx, box.left + w2 + 4, box.right - w2 - 4), y = clamp(p.y + dy, box.top + h / 2, box.bottom - h / 2 - 28), q = [x - w2, y - h / 2, x + w2, y + h / 2]; if (free(q)) { at = [x, y, q]; break; } } if (!at) { if (!main) continue; const x = clamp(p.x, box.left + w2, box.right - w2), y = p.y - r - h / 2; at = [x, y, [x - w2, y - h / 2, x + w2, y + h / 2]]; }
    used.push(at[2]); text(name, at[0], at[1] - (two ? 9 : 0), size, { f: KR, c: col }); if (two) text(info, at[0], at[1] + 9, small ? 12 : 13, { w: 600, f: KR });
  }
  for (const m of fight.tape.missiles) { const age = T - m.now; if (age < .2 || !m.shown || age > m.track[m.track.length - 1]?.[3]) continue; const p = spot(m.shown); if (p.on && p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom) text(m.K.name, p.x, p.y - 16, 12, { c: m.by_ === 'foe' ? '#ff8a96' : m.by_ === 'me' ? GOLD : '#7cc0ff' }); }
}

/* ---------- 時間の図 ---------- */
const GP = { l: 10, r: 10, top: 36, bot: 18 };
const gx = t => GP.l + clamp(t / RV.end, 0, 1) * (RV.gw - GP.l - GP.r);
const METRIC = { E: ['e', 'ee', (v) => U.alt(v)], V: ['v', 'ev', v => Math.round(v) + U.name()], h: ['h', 'eh', v => U.alt(v)], n: ['n', 'en', v => v.toFixed(1) + 'G'] };
function series() {                           // 10Hz の記録を、選んだ量の2本の線にする。編隊戦では、落ちてから乗り換えるまでと、落ちた相手の分は空ける
  const L = fight.log, K = fight.team ? fight.kills : [], fell = {}; for (const k of K) fell[k.of.slot] = k.t; const cut = l => fight.team ? [fell[l.who] < l.t, fell[l.tgt] < l.t] : [0, 0];
  return L.map(l => { const e = (h, V) => h + V * V / (2 * G0); return RV.what === 'E' ? [e(l.h, l.V), e(l.eh, l.eV)] : RV.what === 'V' ? [iasOf(l.V, l.h) * U.k(), iasOf(l.eV, l.eh) * U.k()] : RV.what === 'h' ? [l.h, l.eh] : [l.n, l.en]; }).map((s, i) => { const c = cut(L[i]); return [c[0] ? null : s[0], c[1] ? null : s[1]]; });
}
function baseGraph(c, w, h, k) {
  const b = RV.base = document.createElement('canvas'); b.width = w * k; b.height = h * k; const x = b.getContext('2d'); x.scale(k, k); const L = fight.log, S = RV.series = series(), all_ = S.flat().filter(v => v !== null), lo = Math.min(...all_), hi = Math.max(...all_), pad = (hi - lo) * .08 + .01, y = RV.gy = v => h - GP.bot - (v - lo + pad) / (hi - lo + 2 * pad) * (h - GP.bot - GP.top); RV.gw = w;
  // 上の帯:白 = 自分が後ろを取っている、赤 = 取られている
  x.fillStyle = 'rgba(201,214,248,.16)'; x.fillRect(GP.l, 2, w - GP.l - GP.r, 7); RV.A.state.forEach((s, i) => { if (s) { x.fillStyle = s > 0 ? '#fff' : RED; x.fillRect(gx(L[i].t), 2, gx(L[i].t + .11) - gx(L[i].t) + .4, 7); } });
  x.font = `500 11px ${KR}`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const gap = RV.end > 100 ? 30 : RV.end > 45 ? 15 : 10; for (let t = 0; t <= RV.end; t += gap) { x.strokeStyle = 'rgba(201,214,248,.16)'; x.lineWidth = 1; x.beginPath(); x.moveTo(gx(t), GP.top - 4); x.lineTo(gx(t), h - GP.bot); x.stroke(); x.fillStyle = 'rgba(201,214,248,.85)'; x.textAlign = t ? 'center' : 'left'; x.fillText(mmss(t), t ? gx(t) : GP.l, h - 4); }
  for (const [j, col] of [[1, RED], [0, '#fff']]) { x.strokeStyle = col; x.lineWidth = 2; x.lineJoin = 'round'; x.beginPath(); S.forEach((s, i) => { if (s[j] === null) return; const X = gx(L[i].t), Y = y(s[j]), p = L[i - 1]; i && S[i - 1][j] !== null && (j ? p.tgt === L[i].tgt : p.who === L[i].who) ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); }
  RV.A.notes.forEach((n, i) => { const X = gx(n.t); n.x = X; x.strokeStyle = n.big ? GOLD : 'rgba(255,255,255,.30)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X, 30); x.lineTo(X, h - GP.bot); x.stroke(); x.fillStyle = n.big ? GOLD : n.side === 'foe' ? '#b8341b' : '#7c93d8'; x.beginPath(); x.arc(X, 21, 8.5, 0, 7); x.fill(); x.fillStyle = n.big ? '#000000' : '#fff'; x.font = `700 11px ${NUM}`; x.textAlign = 'center'; x.fillText(i + 1, X, 25); });
}
function drawGraph() {
  const c = $('rvGraph'), k = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); RV.base = null; } if (!RV.base) baseGraph(c, w, h, k);
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.drawImage(RV.base, 0, 0); x.setTransform(k, 0, 0, k, 0, 0); const X = gx(RV.T), i = clamp(Math.round(RV.T * 10), 0, RV.series.length - 1), s = RV.series[i], fmt = METRIC[RV.what][2];
  x.strokeStyle = '#ffc61a'; x.lineWidth = 2; x.beginPath(); x.moveTo(X, 0); x.lineTo(X, h - GP.bot + 3); x.stroke(); for (const [j, col] of [[1, RED], [0, '#fff']]) { if (s[j] === null) continue; x.fillStyle = col; x.strokeStyle = '#000000'; x.lineWidth = 2; x.beginPath(); x.arc(X, RV.gy(s[j]), 4.5, 0, 7); x.fill(); x.stroke(); }
  $('rvMe').textContent = $t('review_16') + (s[0] === null ? $t('review_17') : fmt(s[0])); $('rvFoe').textContent = (fight.team ? slotName(fight, planeOf(preyAt(RV.T))) : $t('review_12')) + ' ' + (s[1] === null ? $t('review_18') : fmt(s[1]));
}

/* ---------- 場面の一覧 ---------- */
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/(MiG|F|Yak|AIM|R)-(?=\d)/g, '$1-\u2060');
function listNotes() {
  const A = RV.A, bad = A.tips.filter(t => !t.good), good = A.tips.filter(t => t.good), box = (h, L) => L.length ? `<h3>${h}</h3><ul>${L.map(t => `<li>${esc(t.s)}</li>`).join('')}</ul>` : '';
  $('rvHead').textContent = A.head; $('rvSum').innerHTML = esc(A.sum); $('rvTips').innerHTML = box($t('review_19'), good) + box($t('review_20'), bad);
  $('rvList').innerHTML = A.notes.map((n, i) => `<li><button type="button" data-i="${i}" class="${n.side}${n.big ? ' big' : ''}"><i>${i + 1}</i><span><b>${esc(n.head)}</b><time>${mmss(n.t)}${n.big ? $t('review_21') : ''}</time><em>${esc(n.body)}</em>${n.fix ? `<em class="fix">${esc(n.fix)}</em>` : ''}</span></button></li>`).join('');
  $('rvRows').innerHTML = `<tr>${(A.cols || ['', $t('review_11'), $t('review_12')]).map(h => `<th>${h}</th>`).join('')}</tr>` + A.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join(''); for (const b of all('#rvList button')) b.onclick = () => jumpTo(+b.dataset.i);
}
function jumpTo(i) { const n = RV.A.notes[i]; if (!n) return; seek_(n.t - (n.k === 'end' ? 5 : 2)); playReview(true); }
function followNotes() {                      // いまの場面に印を付け、見える所まで送る
  const N = RV.A.notes; let i = -1; N.forEach((n, j) => { if (n.t <= RV.T + .15) i = j; }); if (i === RV.now) return; RV.now = i;
  all('#rvList button').forEach((b, j) => b.toggleAttribute('data-now', j === i)); const b = $('rvList').children[i], p = $('rvNotes').firstElementChild; if (b && RV.play && !p.matches(':hover')) { const r = PAGE.box(b), q = PAGE.box(p); if (r.top < q.top + 6 || r.bottom > q.bottom - 6) p.scrollBy({ top: r.top - q.top - q.height * .30, behavior: calm.matches ? 'auto' : 'smooth' }); }
}

/* ---------- 操作 ---------- */
function reviewKey(e) {
  const c = e.code, N = RV.A.notes, do_ = f => { f(); e.preventDefault(); }; if (c === 'Space' || c === 'KeyP') { if (!e.repeat) do_(() => playReview(!RV.play)); else e.preventDefault(); } else if (c === 'ArrowLeft' || c === 'ArrowRight') do_(() => seek_(RV.T + (c === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? .2 : 2)));
  else if (c === 'ArrowUp' || c === 'ArrowDown') do_(() => { const i = c === 'ArrowDown' ? N.findIndex(n => n.t > RV.T + 2.2) : N.map(n => n.t < RV.T - .5).lastIndexOf(true); if (i >= 0) jumpTo(i); }); else if (c === 'Escape') do_(closeReview); else if (/^Digit[1-4]$/.test(c)) do_(() => setCam(RV_CAM[+c[5] - 1][0]));
}
for (const [box, list, cur, set] of [['rvCam', RV_CAM, 'all', setCam], ['rvWhat', RV_WHAT, 'E', v => { RV.what = v; RV.base = null; for (const b of all('#rvWhat button')) b.setAttribute('aria-pressed', b.dataset.v === v); stir(); }]]) { $(box).innerHTML = list.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join(''); for (const b of $(box).children) b.onclick = () => set(b.dataset.v); }
$('rvPlay').onclick = () => playReview(!RV.play); $('rvBack').onclick = closeReview; $('rvAgain').onclick = start; $('rvRate').onclick = () => { RV.rate = RV_RATE[(RV_RATE.indexOf(RV.rate) + 1) % RV_RATE.length]; $('rvRate').textContent = RV.rate + '×'; stir(); };
{
  const c = $('rvGraph'); let on = null, was = false; const to = e => { const r = PAGE.box(c); return clamp((PAGE.x(e) - r.left - GP.l) / (r.width - GP.l - GP.r), 0, 1) * RV.end; };
  c.addEventListener('pointerdown', e => { const r = PAGE.box(c), x = PAGE.x(e) - r.left, y = PAGE.y(e) - r.top, i = y < 34 ? RV.A.notes.findIndex(n => Math.abs(n.x - x) < 12) : -1; e.preventDefault(); if (i >= 0) return jumpTo(i); on = e.pointerId; was = RV.play; playReview(false); try { c.setPointerCapture(on); } catch {} seek_(to(e)); });
  c.addEventListener('pointermove', e => { if (e.pointerId === on) seek_(to(e)); }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, e => { if (e.pointerId !== on) return; on = null; if (was) playReview(true); });
  // 景色を引っぱって回す。2本指とホイールで寄る・離れる
  const P = new Map(), spread = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, eye = () => mode === 'review' ? RV : mode === 'drill' ? TR : null, near = k => { const q = eye(); q.zoom = clamp(q.zoom * k, .22, 5); q === RV ? stir() : stirCase(); };
  cv.addEventListener('pointerdown', e => { if (!eye()) return; if (e.isPrimary) P.clear(); P.set(e.pointerId, [PAGE.x(e), PAGE.y(e)]); try { cv.setPointerCapture(e.pointerId); } catch {} });
  cv.addEventListener('pointermove', e => { const p = P.get(e.pointerId), q = eye(); if (!p || !q) return; const dx = PAGE.x(e) - p[0], dy = PAGE.y(e) - p[1], d = P.size === 2 ? spread() : 0; p[0] = PAGE.x(e); p[1] = PAGE.y(e); if (d) return near(d / Math.max(20, spread())); q.yaw -= dx * .006; if (q.cam !== 'top') q.pitch = clamp(q.pitch + dy * .005, -.12, 1.5); q === RV ? stir() : stirCase(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, e => P.delete(e.pointerId)); cv.addEventListener('wheel', e => { if (eye()) { e.preventDefault(); near(Math.exp(clamp(e.deltaY, -120, 120) * .0016)); } }, { passive: false });
}
