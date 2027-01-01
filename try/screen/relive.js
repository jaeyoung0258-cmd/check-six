'use strict';
/* ==================================================================
   記録の中の撃墜。戦いの中で決まった壊れ方(o.fate: 時刻・壊れ方・折れる側・賽の種・脱出の時刻)から、同じ壊れ方をもう一度見せる
   胴体は記録の道をたどり、離れた破片と落下傘は同じ種からもう一度飛ばす。時刻を戻せば元の姿に、先へ飛ばせばその時刻の壊れた姿になる
   飛ばした時は、途中の爆発を描かずに時間だけを進め、最後に煙の跡だけを置く。計算は実寸で行い、遠くから見る時の拡大は描く時だけ掛ける
   ================================================================== */
const RELIVE = (() => {
let last = -1;                                // 前に描いた時刻
/* 決着の前後に落ちた機体 */
const fallen = w => w.all.filter(o => o.fate && o.fate.now > w.over.t - 3);
/* 決着の後、何秒先まで見せるか。落ちた機体があれば傘が開く所まで、じきに海へ落ちるならその水柱まで */
const tail = w => { const L = fallen(w), hit = Math.min(...L.map(o => downAt(o.slot))) - w.over.t; return !L.length ? 2.8 : hit < 5.8 ? Math.max(5, hit + 2) : 5; };
/* 記録を開く前に呼ぶ。撃墜の場面を途中で飛ばすと記録も短いので、残りの落下をここで計算しておく(飛ばさなかった時と同じ計算。記録は決着から8秒で止まる) */
function open() {
  const w = fight, end = w.over.t + (fallen(w).length ? 7.8 : 2.8) + TAPE * 2; for (const o of w.all) { const W = o.wreck; if (W && W.jumpAt > 0 && !o.fate.jump) o.fate.jump = W.jumpAt; }
  while (w.now < end) stepFight(w, pilot(w.me, w.foe, { x: 0, y: 0 }, 'auto', STEP, w), STEP); w.fx.length = 0; last = -1; RV.down = {}; WRECK.reset();
}

/* 当たった跡ともげた動翼を、時刻 T までのぶんだけ付ける。L = [時刻, 跡 か 動翼の名] */
function marks(c, L, T, live) {
  let n = c.marked || 0; if (n < L.length && L[n][0] <= T) for (; n < L.length && L[n][0] <= T; n++) { const h = L[n][1], q = typeof h === 'string' && c.parts[h]?.h; if (typeof h !== 'string') WRECK.spots(c, h); else if (live) WRECK.shed(c, h, mul(RV.o[c.slot_].f, RV.o[c.slot_].V)); else if (q && q.visible) { q.visible = false; (c.lost || (c.lost = [])).push(q); } } c.marked = n;
}
/* 撃墜から u 秒後の姿まで、音も煙も出さずに進める。12秒より先は破片も落ちきっているので、傘だけを動かす */
function settle(s, c, o, F, u) {
  WRECK.quiet(() => {
    const at = t => { pose(s, F.now + t, 0); c.root.scale.setScalar(1); }; if (!c.wreck) { at(0); if (!WRECK.kill(o, F)) return at(u); } let t = c.wreck.t;
    while (u - t > 1e-6) { if (t >= 12 && u - t > 1) { WRECK.leap(c, u - .1 - t); BAIL.leap(o, u - .1 - t); t = u - .1; } const d = Math.min(t < 4 ? 1 / 30 : .1, u - t); at(t += d); WRECK.stepOne(c, d); BAIL.stepOne(o, d); }
  });
}
/* 時刻 T の姿にする。dt は再生で進んだ秒数(止めている間は 0)。機体を記録の位置へ置き、拡大の倍率 RV.k を決めた後に呼ぶ */
function step(T0, T, dt) {
  const hop = Math.abs(T0 - last) > 1e-6, back = T < last - 1e-6, live = dt > 0 && !hop; last = T;
  for (const s of sides()) {
    const c = craft[s], p = planeOf(s), F = p.fate, o = RV.o[s], u = F ? T - F.now : -1; c.grow = RV.k[s]; c.slot_ = s; c.root.scale.setScalar(1);
    if (back) { WRECK.unbreak(c); BAIL.forget(o); o.wreck = null; } if (p.scars) marks(c, p.scars, T, live);
    if (u < 0) WRECK.stepOne(c, live ? dt : 0);
    else if (live && (c.wreck ? Math.abs(c.wreck.t + dt - u) < 1e-3 : u <= dt + 1e-6)) { if (!c.wreck && WRECK.kill(o, F)) c.wreck.t = u - dt; WRECK.stepOne(c, dt); BAIL.stepOne(o, dt); }
    else if (!c.wreck || u - c.wreck.t > 1e-4) settle(s, c, o, F, u);
    else WRECK.stepOne(c, 0);
    if (hop && c.wreck && !o.sunk) WRECK.trailOf(c.wreck, t => rowAt(s, T - t).pos, u); c.root.scale.setScalar(c.grow); WRECK.swell(c);
  }
  WRECK.drawChips(); for (const m of BAIL.men) BAIL.place(m);
}
/* 記録を閉じる時。落ちた機体は壊れたまま、戦いの続きへ返す */
function close() {
  const w = fight; for (const s of sides()) RV.k[s] = 1; step(-2, w.now, 0);
  for (const s of sides()) { const p = planeOf(s), c = craft[s], W = c.wreck, o = RV.o[s]; c.grow = 0; if (!p.fate) continue; p.sunk = p.crashed; if (W) { W.o = p; p.wreck = W; for (const m of BAIL.men) if (m.o === o) m.o = p; } }
}
return { tail, open, step, close };
})();
