'use strict';
/* ==================================================================
   機動訓練の中身。10の状況の始まりの姿勢、できたかどうかの基準、模擬飛行
   どの機体の組み合わせでも同じ意味の状況になるよう、速度はその高度での性能、距離は旋回半径を物差しに決める
   勧める機動は言葉で決めず、9つの機動と「機動なし」をここの模擬飛行で飛ばし比べた成功率(drill.json)で決める
   ================================================================== */
const DRILLS = [
  { id: 'guns', name: $t('drill_1'), goal: 'escape', T: 12, alt: 3000, book: 'break', try: ['break', 'barrel', 'scissors', 'spiral', 'splits', 'extend'], geo: { six: 1, r: 1200, a: 38, aim: 4, v: 1, dv: 18, n: 2, fn: 2.2, up: 0 }, see: $t('drill_2') },
  { id: 'rush', name: $t('drill_3'), goal: 'escape', T: 12, alt: 3000, book: 'barrel', try: ['barrel', 'break', 'scissors', 'spiral', 'splits'], geo: { six: 1, r: 650, a: 12, aim: 3, v: .92, dv: 130, n: 1.6, fn: 1.2, up: 0 }, see: $t('drill_4') },
  { id: 'over', name: $t('drill_5'), goal: 'escape', T: 14, alt: 3000, book: 'scissors', try: ['scissors', 'barrel', 'break', 'spiral', 'extend'], geo: { six: 1, r: 320, a: 35, aim: -9, v: .8, min: 1.7, dv: 35, n: 3.2, fn: 1.5, up: 0 }, see: $t('drill_6') },
  { id: 'slow', name: $t('drill_7'), goal: 'escape', T: 14, alt: 4500, book: 'spiral', try: ['spiral', 'splits', 'break', 'scissors', 'extend'], geo: { six: 1, r: 1000, a: 25, aim: 3, v: .5, min: 1.5, dv: 20, n: 1.25, fn: 1.5, up: 0 }, see: $t('drill_8') },
  { id: 'hot', name: $t('drill_9'), goal: 'shoot', T: 15, alt: 3000, book: 'hiyo', try: ['hiyo', 'loyo', 'break', 'barrel'], geo: { r: 900, a: 45, aim: -12, dv: 80, n: 1.6 }, see: $t('drill_10') },
  { id: 'lag', name: $t('drill_11'), goal: 'shoot', T: 15, alt: 3000, book: 'loyo', try: ['loyo', 'hiyo', 'break', 'extend'], geo: { a: 68 }, see: $t('drill_12') },
  { id: 'pass', name: $t('drill_13'), goal: 'lead', T: 24, alt: 1000, book: 'immel', try: ['immel', 'break', 'spiral', 'extend'], geo: { k: 1.35, up: 0 }, see: $t('drill_14') },
  { id: 'high', name: $t('drill_15'), goal: 'lead', T: 18, alt: 5500, book: 'splits', try: ['splits', 'spiral', 'break', 'immel', 'extend'], geo: { k: .8, up: -500 }, see: $t('drill_16') },
  { id: 'tired', name: $t('drill_17'), goal: 'speed', T: 14, alt: 3000, book: 'extend', try: ['extend', 'splits', 'spiral', 'break'], geo: { six: 1, r: 1700, a: 60, aim: 110, v: .1, min: 1.22, dv: 60, n: 1, fn: -2, up: 100 }, see: $t('drill_18') },
  { id: 'msl', name: $t('drill_19'), goal: 'dodge', T: 10, alt: 3000, book: 'break', arms: true, try: ['break', 'barrel', 'spiral', 'splits', 'extend'], geo: { six: 1, r: 2000, a: 30, aim: 0, v: 1, dv: 0, n: 1.5, fn: 1, up: 0 }, see: $t('drill_20') }
];
const DRILL = Object.fromEntries(DRILLS.map((d, i) => [d.id, Object.assign(d, { no: i + 1 })]));
const DRILL_GOAL = { escape: $t('drill_21'), shoot: $t('drill_22'), lead: $t('drill_23'), speed: $t('drill_24'), dodge: $t('drill_25') };
/* その機体の組み合わせで成り立つ状況か。ミサイルの状況は、相手が熱追尾ミサイルを積む機体の時だけ
   veerOf 切り返しで外す頃のミサイルか(halls.js の OLD)。その時は、フレアをまく代わりに、着く間際に切り返す。説明も、撃たれる距離も替える */
const heatOf = foe => armed(foe) && !MISSILES[LOADOUT[foe].kind].radar, drillFits = (d, foe) => !d.arms || heatOf(foe), veerOf = (d, foe) => !!d.arms && heatOf(foe) && !!MISSILES[LOADOUT[foe].kind].balk, seeOf = (d, foe) => veerOf(d, foe) ? $t('drill_26') : d.see;

/* 状況の始まりを作る。q = { me, foe, skill, seed, at }。毎回、向き・距離・速度を少しずつ変える */
function stageDrill(id, q) {
  if (DRILL[id].pair) return stagePair(id, q);
  const D = DRILL[id], w = newFight({ me: q.me, foe: q.foe, skill: q.skill, seed: q.seed, at: q.at, start: 'behind', alt: D.alt, arms: !!D.arms, assist: q.assist }), { me, foe } = w, M = w.know.me, F = w.know.foe, rnd = w.rnd;
  const j = (v, k) => v * (1 + (rnd() * 2 - 1) * k), s = rnd() < .5 ? -1 : 1, u = scaleOf(w), c0 = [me.pos[0], D.alt + Math.max(0, groundAt(me.pos[0], me.pos[2])), me.pos[2]];
  // 位置は [右, 上, 後ろ] m、向きは右回りの度、turn は水平旋回のG(+ = 右)
  const put = (o, p, head, V, turn) => { const h = head * DEG, f = [Math.sin(h), 0, -Math.cos(h)], n = Math.max(1, Math.abs(turn)), U1 = spin(UP, f, Math.sign(turn) * Math.acos(1 / n)); Object.assign(o, { pos: add(c0, [p[0], p[1], p[2]]), f, u: U1, cu: UP, nose: f, V: Math.min(V, o.p.vne / 3.6 * 1.2), n, best: bestAt(o.p, D.alt), M: V / soundV(D.alt), Vs: o === me ? M.stall : F.stall }); };
  const back = (r, a, h) => [Math.sin(a * DEG) * r * s, h || 0, Math.cos(a * DEG) * r], toMe = a => -a * s;      // 後ろ r m、尾部から a 度ずれた所。toMe: そこから原点を向く
  const G = { ...D.geo, ...DRILL_TAB[q.me + ':' + q.foe]?.[id]?.geo }, vm = Math.max(M.vs * (G.v || 1), M.stall * (G.min || 0)), n0 = Math.max(1.8, F.ns);
  if (G.six) {                                // 相手が後ろ。r, a: 後ろの距離と尾部からのずれ、aim: 相手の機首が自分の旋回する側へどれだけ先を向くか、dv: 相手の速さの差、n / fn: 自分と相手の旋回G
    const a = j(G.a, .15), V = j(vm, .03); put(me, [0, 0, 0], 0, V, G.n * s); put(foe, back(j(G.r * (D.goal === 'escape' && id !== 'over' ? 1 : u), .08), a, G.up * u), toMe(a) + G.aim * s, Math.max(F.stall * 1.5, Math.min(V + G.dv * u, F.vmax * .96)), G.fn * s);
  } else if (id === 'hot') { const a = j(G.a, .12), V = j(F.vs, .03); put(foe, [0, 0, 0], 0, V, n0 * s); put(me, back(j(G.r * u, .08), a), toMe(a) + G.aim * s, Math.min(V + G.dv * u, M.vmax * .95), G.n * s); }
  else if (id === 'lag') { const V = j(F.vs * .97, .03), R = V * V / (G0 * Math.sqrt(n0 * n0 - 1)), a = j(G.a, .08) * DEG; put(foe, [0, 0, 0], 0, V, n0 * s); put(me, [R * (1 - Math.cos(a)) * s, 0, R * Math.sin(a)], -a / DEG * s, V * 1.01, Math.max(1.6, Math.min(M.ns, n0)) * s); }      // 同じ円の上で a 度うしろ
  else { put(me, [0, 0, 0], 0, j(id === 'pass' ? Math.min(M.vmax * .93, M.vc * G.k) : Math.max(M.stall * 1.6, M.vs * G.k), .03), 1); put(foe, [-180 * u * s, G.up * u + j(20, 2), j(420 * u, .10)], 180 + j(6, 1) * s, j(id === 'pass' ? F.vc * 1.04 : F.vs, .04), 1); }
  for (const o of [me, foe]) { o.ground = groundAt(o.pos[0], o.pos[2]); o.sx = o.sy = 0; }
  // 一撃離脱型のベテランは、後ろに付いた状況では突っ込む所から、追われる状況では旋回から始める
  Object.assign(foe.ai, { mode: { hot: 'turn', lag: 'turn', pass: 'run', high: 'run' }[id] || 'dive', t: 0, shot: 0, over: 0, plan: null, hunt: 0, side: rnd() < .5 ? -1 : 1 });
  if (D.arms) { me.thr = 1; seek(w, foe, me, STEP); foe.msl.on = true; fox(w, foe, me); foe.msl.rest = 6; }                          // 1発目はもう飛んでいる
  w.drill = { id, u, D, hold: 0, top: 0, sum: 0, n: 0, hp0: [me.hp, foe.hp], from: frameOf(me, foe) }; w.pass = 0; return w;
}

/* 訓練中の出来事を数える。stepFight の後に毎回呼ぶ。hold: 撃てる形でいた秒数、top: 出した最高速度、sum: 後半の角度の優劣の平均に使う和 */
function watchDrill(w, dt) {
  if (w.drill.pair) return watchPair(w, dt);
  const d = w.drill, { me, foe } = w; if (!me.alive || !foe.alive || w.over) return; const s = aimAt(me, foe, 0);
  if (s.r < 900 * d.u && s.err < .075 && s.tail > 1.35) d.hold += dt; d.top = Math.max(d.top, me.V); if (w.t > d.D.T * .55) { d.sum += (s.tail - s.off) * dt; d.n += dt; }
}
/* 成否。why は結果の一言に使う理由の番号 */
function judgeDrill(w) {
  if (w.drill.pair) return judgePair(w);
  const d = w.drill, { me, foe } = w, s = aimAt(me, foe, 0), u = d.u, hurt = d.hp0[0] - me.hp, hit = d.hp0[1] - foe.hp, D = d.D, M = w.know.me;
  const chased = foe.alive && s.r < Math.max(1300 * u, D.goal === 'escape' ? d.from.r * 1.15 : 0) && s.tail < .80 && s.off > 1.45, lead = foe.alive ? s.tail - s.off : PI, behind = foe.alive && s.off < .85 && s.tail > 1.95 && s.r < 2200 * u, hits = w.missiles.some(m => m.tgt === me), done = !foe.alive;
  const r = { hurt, hit, lead, behind, chased, hold: d.hold, r: s.r, off: s.off, tail: s.tail, V: me.V, h: me.pos[1], down: !me.alive, done }; let ok = false, why = '';
  if (!me.alive) why = me.crashed && !me.why ? 'ground' : 'shot'; else if (done) { ok = true; why = 'kill'; }
  else if (D.goal === 'dodge') { const m = w.tape.missiles.find(m => m.by_ === 'foe'); ok = !(m && m.dmg > 0) && hurt < 6; why = !ok ? 'mslhit' : m && m.why === 'flare' ? 'flared' : hits ? 'still' : 'dodged'; }
  else if (hurt >= 6) why = 'hurt';
  else if (D.goal === 'escape') { ok = !chased; why = behind ? 'turned' : ok ? 'free' : 'chased'; }
  else if (D.goal === 'shoot') { ok = hit >= 6 || d.hold >= .6 || (behind && s.r < 1300 * u && s.off < .60); why = hit >= 6 ? 'hit' : d.hold >= .6 ? 'aimed' : ok ? 'kept' : lead < 0 ? 'lost' : 'wide'; }
  else if (D.goal === 'lead') { const m = d.n ? d.sum / d.n : lead; r.lead = m; ok = m > .40; why = behind && ok ? 'turned' : ok ? 'ahead' : m > -.40 ? 'even' : 'lost'; }
  else { const V = d.top > Math.min(M.stall * 1.8, M.vs * .95); ok = V && !chased; why = ok ? 'fast' : chased ? 'chased' : 'sluggish'; }
  r.ok = ok; r.why = why; r.great = ok && (done || hit >= 10 || (D.goal !== 'dodge' && D.goal !== 'speed' && why === 'turned')); r.score = (ok ? 1 : 0) + clamp(r.lead / PI, -1, 1) * .5 + clamp((hit - hurt) / 60, -1, 1) + (done ? 1 : 0) - (me.alive ? 0 : 1.5); return r;
}

/* 模擬飛行の操縦者。人の手を真似て、遅れて気付き、方向キーを押したり離したりする。機動が終わった後の操縦に使う */
const STAND_IN = { lag: .32, wob: .045, dead: .045, range: 800, step: .13, gate: .03, keep: .82, see: 1.0, pop: .35, gap: .6 };      // see ミサイルに気付くまで  pop フレアのまき時の知らせから、まくまで(秒)
const EXPERT = { lag: .10, wob: .010, dead: .018, range: 780, step: .05, gate: .020, keep: .92, see: .30, pop: .10, gap: .35 };      // 見本の飛行。迷いなく操縦する
function standIn(o, t, w, m, k = STAND_IN) {
  const s = aimAt(o, t, k.lag), r = cross(o.nose, o.cu), v = cross(r, o.nose), K = o.best, g1 = () => k.wob * .57 * gauss(w.rnd); m.a = (m.a || 0) * .82 + g1(); m.b = (m.b || 0) * .82 + g1();
  const A = s.r < 1100 ? s.a : s.dir, cx = dot(A, r) + m.a, cy = dot(A, v) + m.b, cz = dot(A, o.nose), room = o.pos[1] - o.ground, c = { x: 0, y: 0, easy: 0, brake: 0, flare: 0 };
  if (s.tail < .5 && s.r < 1300 && s.off > 1.1) { if (!m.dir || w.t - m.dt > 4) { m.dir = Math.sign(cx) || 1; m.dt = w.t; } c.x = m.dir; c.y = o.V < K.vs * .85 && room > 900 ? -.5 : 0; }          // 後ろの相手へは向き直る
  else {
    m.dir = 0; if (cz < .15) { c.x = Math.sign(cx) || 1; c.y = cy > .6 ? 1 : 0; } else { if (Math.abs(cx) > k.dead) c.x = Math.sign(cx); if (Math.abs(cy) > k.dead) c.y = Math.sign(cy); if (Math.abs(cy) < .3 * Math.abs(cx)) c.y = 0; if (Math.abs(cx) < .3 * Math.abs(cy)) c.x = 0; }
    if (o.V < K.vs * k.keep && s.r > 1000) c.easy = 1; if (o.V < K.vs * .62 && room > 900 && !(s.r < 900 && s.err < .3)) { c.y = -.4; c.x *= .5; }
    if (s.vc > 40 + Math.max(0, s.r - 300) * .15 && s.r < 700 && cz > .8) c.brake = 1;
  }
  c.fire = s.r < k.range && s.err + Math.hypot(m.a, m.b) * .15 < k.gate + 2.2 / s.r;
  const q = inbound(w, o); if (!q) m.bx = 0; else { if (m.id !== q.m.id) { m.id = q.m.id; m.rt = w.t + k.see * (.7 + .6 * w.rnd()); m.fl = 1e9; } if (q.m.ripe && o.flares > 0 && m.fl === 1e9) m.fl = w.t + k.pop * (.7 + .6 * w.rnd()); if (w.t > m.rt) { if (w.t > m.fl && o.flares > 0) { c.flare = 1; m.fl = w.t + k.gap; } m.bx = m.bx || Math.sign(dot(q.dir, r)) || 1; if (q.m.K.balk && q.eta < 2.1 && m.fl !== q.m.id) { m.fl = q.m.id; m.turn = w.t + k.pop * (.7 + .6 * w.rnd()); } if (m.turn && w.t > m.turn) { m.turn = 0; m.bx = -Math.sign(dot(o.u, cross(horiz(o.f), UP))) || -m.bx; } c.x = m.bx; c.y = c.easy = 0; c.fire = false; } }
  return c;
}
/* 状況 id で機動 move を使い、決めた秒数だけ飛ばす。move が空なら機動なし。返り値の no は始められなかった理由 */
function mockDrill(id, move, q, hand = STAND_IN) {
  const w = stageDrill(id, q), { me, foe } = w, m = { t: 0, c: { x: 0, y: 0 } }, T = w.drill.D.T, dt = STEP, steps = w.drill.steps = []; let no = null, st = -1;
  if (move) { const r = startMove(w, me, foe, move, { x: 0, y: 0 }); if (!r.ok) no = r; } if (no) return { w, no };
  while (w.now < T && !(w.over && w.now > w.over.t + 1)) {
    m.t -= dt; if (m.t <= 0) { m.t = hand.step; const c = standIn(me, foe, w, m, hand); m.c = me.move ? { x: 0, y: 0, flare: c.flare } : c; }
    const s = me.move ? me.move.st : -1; if (s !== st) { st = s; if (!w.drill.pair) steps.push({ t: w.now, st }); }                  // 段階が変わった時刻。見本の説明に使う
    stepFight(w, pilot(me, foe, m.c, 'auto', dt, w), dt); watchDrill(w, dt); m.c.flare = 0; w.fx.length = 0;
  }
  return { w, res: judgeDrill(w) };
}
