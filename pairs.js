'use strict';
/* ==================================================================
   編隊の機動。2機が役を分けて同時に飛ぶ。自分の分は戦闘機動と同じ仕組み(o.move)で、僚機の分は w.pair で動く
   役: bait 引きつけて回る側 / hook 相手の後ろへ回り込む側。どちらが受け持つかは、相手がどちらを追っているかで決まる
   訓練の場面と成否の判定も、ここにまとめる。1機だけの訓練(drill.js)は、pair の付いた状況の時だけこちらを呼ぶ
   ================================================================== */
const PAIRS = [
  { id: 'cross', name: $t('pairs_1'), short: $t('pairs_2'), steps: [$t('pairs_3'), $t('pairs_4')], use: $t('pairs_5'), how: $t('pairs_6') },
  { id: 'split', name: $t('pairs_7'), short: $t('pairs_8'), steps: [$t('pairs_9'), $t('pairs_10')], use: $t('pairs_11'), how: $t('pairs_12') },
  { id: 'sand', name: $t('pairs_13'), short: $t('pairs_13'), steps: [$t('pairs_14'), $t('pairs_15')], use: $t('pairs_16'), how: $t('pairs_17') },
  { id: 'brack', name: $t('pairs_18'), short: $t('pairs_18'), steps: [$t('pairs_19'), $t('pairs_20')], use: $t('pairs_21'), how: $t('pairs_22') },
  { id: 'drag', name: $t('pairs_23'), short: $t('pairs_24'), steps: [$t('pairs_25'), $t('pairs_26')], use: $t('pairs_27'), how: $t('pairs_28') }
];
PAIRS.forEach((p, i) => { p.pair = true; p.key = i + 1; MOVE[p.id] = p; });
/* 飛び方の数値。tools/pairs_test.js で確かめて決めた
   囮: hotA(rad) と hotR(m) の内側に狙われたら、jt 秒ごとに引く面を amp の強さで上下に振る。狙われていない間は dz だけ上へ逃がし、速さの残る G で回る
   split: 分かれてから役を決めるまでの秒数, lean: 上へ逃げる側の傾き  ang: 横へ開く角(rad), near: 向き直る距離(m)  ahead / lag: 回り込む時に見込む先と、後ろへ取る距離の倍率 */
const PAIR_SET = { hotA: .5, hotR: 1200, jt: .9, amp: 2.2, dz: .2, split: 1.2, lean: -.2, ang: .45, near: 1600, ahead: .7, lag: 1 };

/* ---------- 部品。{ L または D, g: 使ってよいG, thr, brake, track } を返す ---------- */
const rightOf = o => cross(horiz(o.f), UP), hardG = o => Math.min(o.nAv, o.p.tol), firmG = o => Math.min(o.nAv, Math.max(o.nSus * 1.04, lerp(o.nSus, o.p.tol, .5 * smooth((o.V - o.best.vs * .85) / (o.best.vs * .3)))));
/* side(+1 = 右)へ水平に回る。slope は上下の傾き */
const swerve = (o, side, g, slope = 0) => ({ L: bend(o, add(mul(rightOf(o), side), [0, clamp((slope - o.f[1]) * 1.6, -.6, .6), 0]), g), thr: holdSpeed(o, o.V, o.n) });
/* 囮。side へ全力で回り続け、撃たれそうな間は引く面を上下にずらす */
function dragging(o, e, side, w, X, dt) {
  const s = aimAt(o, e, 0), hot = s.tail < PAIR_SET.hotA && s.r < PAIR_SET.hotR * scaleOf(w), low = o.pos[1] - o.ground < 900; X.jt = (X.jt || 0) - dt; if (X.jt <= 0) { X.jt = PAIR_SET.jt + w.rnd() * .9; X.jz = (X.jz > 0 ? -1 : 1) * (.45 + w.rnd() * .5) * PAIR_SET.amp; }
  const z = hot ? low ? Math.abs(X.jz) : X.jz : low ? 0 : PAIR_SET.dz; return { L: bend(o, add(mul(rightOf(o), side), [0, clamp(z - o.f[1] * 1.5, -1, 1), 0]), hot ? o.nAv : firmG(o)), thr: s.vc < -40 && s.r < 500 ? .3 : 1 };
}
/* side 回りで、相手が正面に来るまで回る */
function facing(o, e, side, slope = 0) { const s = aimAt(o, e, 0), r = dot(s.dir, rightOf(o)); return s.off > 1.15 || (s.off > .5 && Math.sign(r) !== side) ? swerve(o, side, hardG(o), slope) : { D: norm(add(s.dir, [0, slope * .4, 0])), g: hardG(o) }; }
/* 相手の後ろへ回り込む。真後ろに近づくまでは少し後ろの点を、近づいたら見越し点を追う */
function hooking(o, e, w) {
  const s = aimAt(o, e, 0), back = s.tail > 1.9, u = scaleOf(w); if (back && s.r < 1500 * u) return { D: s.off < .6 ? s.a : s.dir, g: 99, track: s.off < .4, thr: s.vc > 30 + s.r * .05 && s.r < 700 * u ? .15 : 1, brake: s.vc > 55 && s.r < 600 * u ? 1 : 0 };
  const T = clamp(s.r / Math.max(120, o.V + e.V * .3), 0, 6) * PAIR_SET.ahead, lag = clamp(s.r * .4, 120, 650 * u) * PAIR_SET.lag, P = mad(e.pos, e.f, e.V * T - lag), D = norm(sub(P, o.pos)); return { D, g: Math.max(o.nSus * 1.02, thrifty(o)), thr: holdSpeed(o, o.V, o.n) };
}
/* 撃てる所まで来たか。ここで操縦を返す */
const inPlace = (s, u) => s.off < .22 && s.r < 1200 * u && s.tail > 1.9 || s.off < .30 && s.r < 950 * u && s.tail > 1.0;
/* G を抜いてまっすぐ離れる */
const running = (o, e) => { const low = o.pos[1] - o.ground < 900; return { D: norm(add(add(horiz(o.f), mul(horiz(sub(o.pos, e.pos)), .5)), [0, low ? .02 : -.12, 0])), g: 2, thr: 1 }; };
/* 相手への方向から ang だけ外へ開いて進む */
const spreading = (o, e, side, ang, slope = 0) => { const h = horiz(sub(e.pos, o.pos)), r = cross(h, UP); return { D: norm(add(add(mul(h, Math.cos(ang)), mul(r, Math.sin(ang) * side)), [0, slope, 0])), g: Math.max(2.5, firmG(o)), thr: 1 }; };
/* 上へ逃がして速さを高さに替える。side 側へ少し傾ける */
const rising = (o, side, k = .7) => ({ L: bend(o, add([0, 1, 0], mul(rightOf(o), side * k)), hardG(o)), thr: 1 });

/* ---------- 役割 ---------- */
const onTail = (e, o) => { const d = sub(o.pos, e.pos), r = len(d) || 1; return between(e.nose, mul(d, 1 / r)) + r / 6000; };        // 小さいほど、e が o を狙っている
const legOf = (o, side) => ({ st: 0, s: 0, in: side, role: '', h0: horiz(o.f), y0: o.pos[1], V0: o.V, done: false });
function pairUp(w, id, me, b, e) {
  const side = sideOf(me, b), P = { id, a: me, b, e, t: 0, now: -1, side, A: legOf(me, side), B: legOf(b, -side) }; P.near = onTail(e, me) <= onTail(e, b) ? P.A : P.B; const far = P.near === P.A ? P.B : P.A;
  if (id === 'sand' || id === 'drag') { P.near.role = 'bait'; far.role = 'hook'; }
  return P;
}
const stepTo = (w, P, X, st) => { X.st = st; X.s = 0; };
/* 1機分の操縦。終わったら null */
function pairJob(w, P, o, X, dt) {
  const e = P.e, m = P.a === o ? P.b : P.a, Y = P.A === X ? P.B : P.A, u = scaleOf(w), s = aimAt(o, e, 0), high = X === P.A ? 1 : -1; if (!e.alive || !m.alive) return null;
  switch (P.id) {
    case 'cross': {
      if (X.st === 0) { if (s.off < .5 || X.s > 14) stepTo(w, P, X, 1); else return facing(o, e, X.in, X.s < 3.5 ? .10 * high : 0); }
      return X.s > 2.5 || s.r < 1300 * u ? null : { D: s.dir, g: hardG(o) };
    }
    case 'split': {
      const up = X === P.A; if (X.st === 0) {
        if (P.t > PAIR_SET.split) { if (!P.pick) { P.pick = onTail(e, P.a) <= onTail(e, P.b) ? P.A : P.B; P.pick.role = 'bait'; (P.pick === P.A ? P.B : P.A).role = 'hook'; } stepTo(w, P, X, 1); }
        else return up ? rising(o, -X.in, PAIR_SET.lean) : dragging(o, e, -X.in, w, X, dt);
      }
      if (X.role === 'bait') return P.t > 18 || (s.tail > 1.4 && X.s > 1) || s.off < .8 ? null : dragging(o, e, -X.in, w, X, dt);
      return P.t > 18 || inPlace(s, u) ? null : hooking(o, e, w);
    }
    case 'sand': {
      const q = aimAt(X.role === 'hook' ? o : m, e, 0); if (X.st === 0 && q.tail > 1.45 && X.s > .8) stepTo(w, P, X, 1);           // 回り込む側が相手の真横より後ろへ出たら、次の段階
      if (X.role === 'bait') return P.t > 16 || (s.tail > 1.4 && P.t > 1) || s.off < .8 ? null : dragging(o, e, -X.in, w, X, dt);
      return P.t > 15 || inPlace(s, u) ? null : hooking(o, e, w);
    }
    case 'brack': {
      const near = PAIR_SET.near * u; if (X.st === 0) { if (s.r < near || s.off > 1.3 || X.s > 14) stepTo(w, P, X, 1); else return spreading(o, e, -X.in, PAIR_SET.ang, .05 * high); }
      if (!P.pick) { P.pick = onTail(e, P.a) <= onTail(e, P.b) ? P.A : P.B; P.pick.role = 'bait'; (P.pick === P.A ? P.B : P.A).role = 'hook'; }
      if (X.role === 'bait') return X.s > 5 || (s.off > 1.6 && X.s > 1.5) ? null : { D: norm(add(s.dir, mul(cross(s.dir, UP), -X.in * 120 / Math.max(300, s.r)))), g: hardG(o) };
      return X.s > 14 || inPlace(s, u) ? null : hooking(o, e, w);
    }
    case 'drag': {
      if (X.role === 'bait') { if (X.st === 0) { if (P.t > 12 || s.r < 700 * u || aimAt(m, e, 0).tail > 1.9 && aimAt(m, e, 0).off < .6) stepTo(w, P, X, 1); else return running(o, e); } return X.s > 8 || s.off < .8 || s.tail > 1.6 ? null : dragging(o, e, X.in, w, X, dt); }
      if (X.st === 0) { if (X.s > .8) stepTo(w, P, X, 1); else return swerve(o, X.in, firmG(o), .1); }
      return X.s > 16 || inPlace(s, u) ? null : hooking(o, e, w);
    }
  }
  return null;
}
/* 段階か役が変わった時刻を残す。見本の説明に使う。L: 'steps' 自分, 'mate' 僚機 */
function noteStep(w, L, X, on) { const st = on ? X.st : -1, k = st + X.role; if (X.told === k) return false; X.told = k; const R = w.drill && w.drill[L]; if (R) R.push({ t: w.now, st, role: on ? X.role : '' }); return true; }
/* 時間を進める。1ステップに1回だけ */
const pairTick = (w, P, dt) => { if (P.now === w.now) return; P.now = w.now; P.t += dt; P.A.s += dt; P.B.s += dt; };
/* 2機とも終わったか、続けられなくなったら片付ける。自分が手で操縦を取り返しても、僚機の分は続ける */
function pairOver(w, P) { if (!P.a.move || !P.a.move.pair) P.A.done = true; if (P.A.done && P.B.done || !P.e.alive || !P.b.alive || !P.a.alive) { w.pair = null; return true; } return false; }

/* 自分の分。flyMove から呼ばれる */
function pairMine(w, o, m, dt) {
  const P = w && w.pair; if (!P || P.a !== o || P.A.done) return null; pairTick(w, P, dt); const X = P.A, q = pairJob(w, P, o, X, dt); m.t += dt; m.st = X.st; m.role = X.role; noteStep(w, 'steps', X, !!q); if (!q) { X.done = true; return null; }
  const miss = missAny(w, o), s = aimAt(o, P.e, 0); if (miss) return { L: toward(o, norm(add(o.nose, mul(miss, .7))), 99), thr: 1 };
  let D = q.D; if (D) { const room = o.pos[1] - o.ground, floor = 500 + Math.max(0, -o.f[1]) * o.V * 2.2; if (room < floor * 2) { const k = lerp(.22, -.5, clamp((room - floor * .6) / (floor * 1.4), 0, 1)); if (D[1] < k) D = norm([D[0], k, D[2]]); } }
  return { L: q.L || toward(o, D, q.g ?? 99, q.track ? losRate(o, P.e, s) : null), thr: q.thr ?? holdSpeed(o, o.V, o.n), brake: q.brake || 0, aim: q.track };
}
/* 僚機の分。wingPilot から呼ばれる。自分が操縦を取り返しても、終わるまで続ける */
function pairWing(w, o, dt) {
  const P = w.pair; if (!P || pairOver(w, P) || P.b !== o || P.B.done) return null; pairTick(w, P, dt); const X = P.B, q = pairJob(w, P, o, X, dt), K = SKILL[o.skill], s = aimAt(o, P.e, K.lag);
  if (noteStep(w, 'mate', X, !!q) && q) w.fx.push({ k: 'call', what: 'pair', who: o, id: P.id, st: X.st, role: X.role, t: w.t });
  if (!q) { X.done = true; o.tgt = P.e; Object.assign(o.ai, { plan: null, wait: 0, over: 0, shot: 0, hunt: 0, t: 0, pickT: 3, mode: o.ai.mode === 'fight' ? 'fight' : s.off < 1.2 ? 'dive' : 'turn' }); return null; }
  if (o.tgt !== P.e) { o.tgt = P.e; o.ai.pickT = 2; } const arms = {}, away = o.msl || w.missiles.length ? dodge(o, w, dt, o.skill === 'vet', arms) : null; if (away) return Object.assign(command(o, away, false, s, K, P.e), arms);
  if (s.off < .5 && s.r < 1000 * scaleOf(w) && s.tail > .5) { if (o.ai.mode !== 'fight') { o.ai.mode = 'dive'; o.ai.t = 0; o.ai.shot = 0; } return foePilot(o, P.e, w, dt); }          // 撃てる形になったら、いつもの射撃に任せる
  const miss = missAny(w, o); if (miss) return command(o, { D: norm(add(o.nose, mul(miss, .7))), top: 99 }, false, s, K, P.e);
  return command(o, { L: q.L, D: q.D, top: q.g ?? 99, thr: q.thr, brake: q.brake, track: q.track }, false, s, K, P.e);
}
/* 始める。追われている僚機がいればその機体と、いなければ番号のいちばん小さい僚機と組む */
function startPair(w, o, t, id, held) {
  if (!w || !w.team || !o.alive || o.stall) return { no: o && o.stall ? 'stall' : 'mate' }; const M = w.us.filter(m => m !== o && m.alive); if (!M.length) return { no: 'mate' };
  const cry = M.filter(m => m.chaser && len(sub(m.pos, o.pos)) < 4500).sort((a, b) => len(sub(a.pos, o.pos)) - len(sub(b.pos, o.pos)))[0], b = o.chaser ? guardOf(w) : cry || guardOf(w), e = o.chaser || (b.chaser && b.chaser.alive ? b.chaser : null) || (t && t.alive && !t.ward ? t : alive(w.them).sort((p, q) => len(sub(p.pos, o.pos)) - len(sub(q.pos, o.pos)))[0]); if (!e || !b) return { no: 'target' };
  if (o.move) endMove(w, o, o.move.on || t, 'next'); if (w.foe !== e) setFoe(w, e, 6); const P = w.pair = pairUp(w, id, o, b, e), h0 = horiz(o.f), m = { id, pair: true, t: 0, st: 0, s: 0, V0: o.V, side: P.side, h0, r0: cross(h0, UP), on: e, role: P.A.role, mate: b, held: held ? { x: held.x, y: held.y } : { x: 0, y: 0 } };
  o.move = m; o.hold = 0; m.ev = { t: w.t, t1: w.t, k: 'move', by: 'me', id, a: frameOf(o, e), b: null, end: '', who: o.slot, on: e.slot, pal: b.slot, marks: [] }; w.events.push(m.ev); return { ok: true, m };
}

/* ==================================================================
   編隊の訓練の場面。すべて自分と僚機の2機に相手1機。僚機はいつもベテランで、腕を選べるのは相手だけ
   ================================================================== */
const PAIR_DRILLS = [
  { id: 'tfar', name: $t('pairs_5'), goal: 'face', T: 16, alt: 3000, book: 'cross', try: ['cross', 'split', 'break'], see: $t('pairs_29') },
  { id: 'tboth', name: $t('pairs_11'), goal: 'free2', T: 20, alt: 3000, book: 'split', try: ['split', 'sand', 'break'], see: $t('pairs_30') },
  { id: 'twing', name: $t('pairs_31'), goal: 'save', T: 18, alt: 3000, book: 'sand', try: ['sand', 'split', 'drag'], see: $t('pairs_32') },
  { id: 'tme', name: $t('pairs_33'), goal: 'lure', T: 18, alt: 3000, book: 'sand', try: ['sand', 'drag', 'break'], see: $t('pairs_34') },
  { id: 'tlong', name: $t('pairs_35'), goal: 'lure', T: 24, alt: 3000, book: 'drag', try: ['drag', 'sand', 'break'], see: $t('pairs_36') },
  { id: 'tnose', name: $t('pairs_21'), goal: 'six', T: 14, alt: 3000, book: 'brack', try: ['brack', 'split', 'drag'], see: $t('pairs_37') }
];
for (const d of PAIR_DRILLS) { DRILLS.push(Object.assign(d, { pair: true, us: 2, them: 1 })); DRILL[d.id] = d; }
PAIR_DRILLS.forEach((d, i) => { d.no = i + 1; });
Object.assign(DRILL_GOAL, { face: $t('pairs_38'), free2: $t('pairs_39'), save: $t('pairs_40'), lure: $t('pairs_41'), six: $t('pairs_42') });

/* 始まりを作る。[右, 上, 後ろ] m。s は僚機のいる側、R は自分の旋回半径 */
function stagePair(id, q) {
  const D = DRILL[id], w = newFight({ me: q.me, foe: q.foe, skill: q.skill, seed: q.seed, at: q.at, start: 'behind', alt: D.alt, arms: false, assist: q.assist, us: 2, them: 1 }), { me, foe } = w, b = w.us[1], M = w.know.me, F = w.know.foe, rnd = w.rnd, G = { ...PAIR_GEO[id], ...DRILL_TAB[q.me + ':' + q.foe]?.[id]?.geo };
  const j = (v, k) => v * (1 + (rnd() * 2 - 1) * k), s = rnd() < .5 ? -1 : 1, u = scaleOf(w), R = (M.vs / M.ws + M.vc / M.wi) / 2, c0 = [me.pos[0], D.alt + Math.max(0, groundAt(me.pos[0], me.pos[2])), me.pos[2]];
  const put = (o, p, head, V, turn) => { const h = head * DEG, f = [Math.sin(h), 0, -Math.cos(h)], n = Math.max(1, Math.abs(turn)), K = o.team ? F : M; Object.assign(o, { pos: add(c0, p), f, u: spin(UP, f, Math.sign(turn) * Math.acos(1 / n)), cu: UP, nose: f, V: Math.min(V, o.p.vne / 3.6 * 1.15), n, best: bestAt(o.p, D.alt), M: V / soundV(D.alt), Vs: K.stall }); };
  const V = j(M.vc * (G.v || 1.1), .03), gap = j((G.gap || 1.4) * R, .08), side = p => [p[0] * s, p[1], p[2]], a = j(G.a || 30, .15), r = j((G.r || 1000) * u, .08), fast = (dv, top = .96) => Math.max(F.stall * 1.6, Math.min(V + dv * u, F.vmax * top));
  b.skill = 'vet';
  if (id === 'tfar') { put(me, [0, 0, 0], 0, V, 1); put(b, side([gap, 20, 0]), 0, V, 1); put(foe, side([gap / 2, 80, r]), j(0, 1), fast(G.dv), 1); }
  else if (id === 'tboth') { put(me, [0, 0, 0], 0, V, 1); put(b, side([gap, 20, 0]), 0, V, 1); put(foe, side([gap / 2 + (rnd() - .5) * gap * .3, 60 * u, r]), 0, fast(G.dv), 1); }
  else if (id === 'twing') { put(me, [0, 0, 0], 0, V, 1); put(b, side([gap, 20, 0]), 0, V, 1); put(foe, side([gap + Math.sin(a * DEG) * r, 40 * u, Math.cos(a * DEG) * r]), -a * s + 4 * s, fast(G.dv), 1.2 * -s); me.pos = add(me.pos, [0, 0, (G.back || 0) * u]); }
  else if (id === 'tme' || id === 'tlong') { put(me, [0, 0, 0], 0, V, 1); put(b, side([gap, 20, 0]), 0, V, 1); put(foe, side([Math.sin(a * DEG) * r, 40 * u, Math.cos(a * DEG) * r]), -a * s + 4 * s, fast(G.dv), 1.2 * -s); }
  else { put(me, [0, 0, 0], 0, V, 1); put(b, side([gap, 20, 0]), 0, V, 1); put(foe, side([gap / 2, 60, -r]), 180, fast(0), 1); }
  for (const o of w.all) { o.ground = groundAt(o.pos[0], o.pos[2]); o.sx = o.sy = 0; Object.assign(o.ai, { mode: 'dive', t: 0, shot: 0, over: 0, plan: null, hunt: 0, side: rnd() < .5 ? -1 : 1, pickT: 2 + rnd(), notice: undefined, six: null }); }
  const mark = id === 'twing' ? b : id === 'tme' || id === 'tlong' ? me : rnd() < .5 ? me : b; foe.tgt = mark; b.tgt = foe; w.tick = undefined;
  w.drill = { id, u, D, pair: true, hold: 0, top: 0, sum: 0, n: 0, hp0: [me.hp, foe.hp, b.hp], from: frameOf(me, foe), mate: [], tail: [0, 0], six: [0, 0], calm: 0, gap: len(sub(me.pos, b.pos)) }; w.pass = 0; return w;
}
const PAIR_GEO = { tfar: { gap: 1.6, r: 4200, dv: 35 }, tboth: { gap: 1.2, r: 1700, dv: 60 }, twing: { gap: 1.8, r: 1700, a: -30, dv: 25 }, tme: { gap: 2, r: 1900, a: 30, dv: 25 }, tlong: { gap: 4, r: 1900, a: 30, dv: 25 }, tnose: { gap: 1, r: 4200 } };

/* 毎ステップ。tail: 自分・僚機が相手の後ろにいた秒数、six: 追われていた秒数、calm: 誰も追われていない秒数 */
function watchPair(w, dt) {
  const d = w.drill, e = w.foe; if (w.over || !e.alive) return; let free = true; w.us.forEach((o, i) => { if (!o.alive) return; const s = aimAt(o, e, 0); if (s.off < .85 && s.tail > 1.95 && s.r < 2000 * d.u) d.tail[i] += dt; else d.tail[i] = Math.max(0, d.tail[i] - dt); if (s.tail < .6 && s.off > 1.45 && s.r < 1500 * d.u) { d.six[i] += dt; free = false; } }); d.calm = free ? d.calm + dt : 0;
  if (d.D.goal === 'face') { const [a, b] = w.us, A = aimAt(a, e, 0), B = aimAt(b, e, 0), g_ = len(sub(a.pos, b.pos)); if (a.alive && b.alive && A.off < .6 && B.off < .6 && Math.min(A.r, B.r) > 700 * d.u) { d.seen = (d.seen || 0) + dt; if (g_ > d.gap * .35 && g_ < d.gap * 1.7 && Math.abs(A.r - B.r) < d.gap * .8) d.face = (d.face || 0) + dt; } } d.top = Math.max(d.top, w.me.V);
}
function judgePair(w) {
  const d = w.drill, D = d.D, [me, b] = w.us, e = w.them[0], hurt = d.hp0[0] - me.hp, mate = { hurt: d.hp0[2] - b.hp, alive: b.alive }, hit = d.hp0[1] - e.hp, sm = aimAt(me, e, 0), sb = aimAt(b, e, 0), u = d.u, gap = len(sub(me.pos, b.pos));
  const behind = s => e.alive && s.off < .85 && s.tail > 1.95 && s.r < 2200 * u, chased = s => e.alive && s.tail < .7 && s.off > 1.45 && s.r < 1500 * u, mine = me.alive && behind(sm), his = b.alive && behind(sb), under = (me.alive && chased(sm)) || (b.alive && chased(sb)), done = !e.alive;
  let ok = false, why = ''; const got = mine ? 'mesix' : his ? 'matesix' : '';
  if (!me.alive) why = me.crashed && !me.why ? 'ground' : 'shot'; else if (!b.alive) why = 'mateshot'; else if (done) { ok = true; why = 'kill'; }
  else if (hurt >= 12) why = 'hurt'; else if (mate.hurt >= 12) why = 'matehurt';
  else if (D.goal === 'face') { ok = (d.face || 0) > .5 && !under; why = ok ? 'faced' : under ? 'chased' : d.seen > .5 ? 'apart' : 'none'; }
  else if (under) why = 'chased';
  else { ok = !!got || hit >= 10; why = got || (ok ? 'hit' : d.calm > 4 && (D.goal === 'save' || D.goal === 'lure') ? 'saved' : 'none'); }
  const r = { ok, why, hurt, hit, mate, done, down: !me.alive, lead: sm.tail - sm.off, r: sm.r, off: sm.off, tail: sm.tail, V: me.V, h: me.pos[1], gap, by: mine ? 'me' : his ? 'mate' : '', behind: mine || his, chased: under }; r.great = ok && (done || hit >= 10 || !!got); r.score = (ok ? 1 : 0) + (r.behind ? .5 : 0) + clamp((hit - hurt - mate.hurt) / 60, -1, 1) + (done ? 1 : 0) - (me.alive ? 0 : 1.5) - (b.alive ? 0 : 1.2); return r;
}

/* 実際の編隊戦で、いま合う編隊の機動。はっきりした時だけ返す。毎秒3回ほど呼ばれる */
function advisePair(w) {
  const o = w && w.me; if (!w || !w.team || w.pair || w.over || !o.alive || o.move || o.stall || !w.hot && w.them.length > 1) return ''; const M = w.us.filter(m => m !== o && m.alive); if (!M.length || inbound(w, o)) return '';
  const u = scaleOf(w), R = (w.know.me.vs / w.know.me.ws + w.know.me.vc / w.know.me.wi) / 2, near = m => len(sub(m.pos, o.pos)), b = guardOf(w), busy = m => m.chaser && m.chaseT > .4, choose = (d, r) => d < 3.1 * R ? 'sand' : d < 6 * R && r > 900 * u ? 'drag' : '';
  if (o.chaser && o.chaseT > .4) { const r = len(sub(o.chaser.pos, o.pos)); return !busy(b) && r > 500 * u && r < 2300 * u ? choose(near(b), r) : ''; }                      // 自分が追われていて、僚機は手が空いている
  const cry = M.filter(m => busy(m) && near(m) < 6 * R).sort((p, q) => near(p) - near(q))[0]; if (cry) { const s = aimAt(o, cry.chaser, 0); return s.tail > 1.9 && s.off < .5 || !cry.chaser.alive ? '' : choose(near(cry), len(sub(cry.chaser.pos, cry.pos))); }      // もう後ろに付けていれば要らない
  const d = near(b); if (d > 2.6 * R || b.chaser) return ''; const E = alive(w.them); let e = null, top = 1e9; for (const x of E) { const r = len(sub(x.pos, o.pos)); if (r < top) { top = r; e = x; } } if (!e) return ''; const s = aimAt(o, e, 0), q = aimAt(b, e, 0);
  if (s.off > 2.2 && q.off > 2.2 && s.tail < .5 && s.vc > 3 && Math.abs(o.n) < 2.5) return s.r > 2300 * u && s.r < 4800 * u ? 'cross' : s.r > 900 * u && s.r <= 2300 * u ? 'split' : '';
  return E.length === 1 && s.off < .5 && s.tail < .6 && s.r > 2000 * u && s.r < 6500 * u && s.vc > 60 ? 'brack' : '';
}

/* ---------- 言葉 ---------- */
/* 役によって呼び名が変わる段階 */
const STEP2 = { split: { bait: [, $t('pairs_43')], hook: [, $t('pairs_44')] }, sand: { bait: [$t('pairs_45'), $t('pairs_46')], hook: [$t('pairs_47'), $t('pairs_48')] }, drag: { hook: [$t('pairs_49'), $t('pairs_48')] } };
const stepOf = (id, st, role) => STEP2[id]?.[role]?.[st] || MOVE[id].steps[Math.min(st, MOVE[id].steps.length - 1)];
/* 無線。僚機が自分の分を始める時と、次の段階に移る時 */
const PAIR_SAY = { cross: ['in', 'face'], split: ['side', { bait: 'bait', hook: 'behind' }], sand: [{ bait: 'drag', hook: 'round' }, { bait: 'hold', hook: 'enter' }], brack: ['wide', { bait: 'turned', hook: 'enter' }], drag: [{ bait: 'run', hook: 'cut' }, { bait: 'back', hook: 'enter' }] };
const PAIR_WORD = { in: $t('pairs_50'), face: $t('pairs_51'), side: $t('pairs_52'), bait: $t('pairs_53'), behind: $t('pairs_54'), drag: $t('pairs_55'), round: $t('pairs_56'), hold: $t('pairs_57'), enter: $t('pairs_58'), wide: $t('pairs_59'), turned: $t('pairs_60'), run: $t('pairs_61'), cut: $t('pairs_62'), back: $t('pairs_63') };      // 鍵は声(snd/v_w*)の名前と同じ
const pairId = e => { const L = PAIR_SAY[e.id]?.[e.st]; return typeof L === 'string' ? L : L?.[e.role] || L?.hook || ''; }, sayPair = e => PAIR_WORD[pairId(e)] || '';
