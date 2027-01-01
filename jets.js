'use strict';
/* ==================================================================
   2편(1970年代)の、戦いの足し前。1편の仕組み(war.js)に、ミサイルと、콧노래 が切れる合図を足す。1편のファイルは変えない
     JETS.take(w, P, { on })   任務の区切りの頭で1度。自機にミサイルを積み、毎歩と毎コマの仕事をつなぐ。on(出来事, 中身) で知らせる
        cut    歌が切れた(敵がうしろに付いた)   early  叫ぶ前に曲がった(1発も来ない)   shout  叫ぶ時(輪が閉じ始める)
        lock   探知機が熱をつかんだ   fox 撃った   hit 当たった   miss 外れた
     P.sing    真なら、手の空いた時に 허락 が歌う   P.quiet 真なら歌わない(場面の都合)
   合図の決まり
     敵が来る(war.js の run)→ 歌が切れる → HUSH 秒 → 叫び、輪が閉じ始める → 撃ってくる
     切れてから叫ぶまでの間に、機動を始めるか、操縦桿を大きく倒し直せば、相手は撃てずに前へ抜ける
   ================================================================== */
const JETS = (() => {
const { rel, axes, far, from } = WAR, root = document.documentElement, HUSH = 1.0, DODGE = { break: 1, barrel: 1, scissors: 1, spiral: 1, splits: 1, immel: 1 }, ON = { far: 1, fast: 1, near: 1 };
const S = { w: null, h: null, t: 0, wait: false, held: 0, s0: [0, 0], stick: [0, 0], early: 0, cuts: 0, rest: 0, on: null, lock: 0, slow: 0, foxes: 0, hits: 0, real: 0 };
root.classList.add('part2');
{ const c = document.createElement('style'); c.textContent = `.part2.fifty #pad>#msl{display:grid!important}.part2.fifty:not(.armed) #pad>#msl{display:none!important}.part2.fifty #mslN{font-variant-numeric:tabular-nums}`; document.head.append(c); }

/* ---------- ミサイル ---------- */
/* 撃てる時だけ、釦と鍵盤の F を通す。操縦桿の生の倒し方も、ここで覚えておく(따라가기 が動かした分は数えない) */
{ const K0 = WAR.keys; WAR.keys = () => { const k = K0(), w = fight, P = w.play, A = w.me.msl; S.stick = [k.x || 0, k.y || 0]; if (!A || P.hold || P.mute || WAR.S.shot || WAR.S.dead || WAR.S.state !== 'fly') { once.msl = once.keep = 0; return k; } k.msl = once.msl > 0; k.seek = once.msl > 0 && A.n > 0; return k; }; }
/* 当たれば必ず落ちる。1970年代の薄い機体に、弾頭 11kg */
function birds_(w, dt) {
  const me = w.me; for (const m of w.missiles) { if (m.by !== me || m.seen_) continue; const t = m.tgt; if (!t?.p) continue; if (!S.slow && m.t > .8 && len(sub(t.pos, m.pos)) < 150 && dot(sub(m.v, mul(t.f, t.V)), sub(t.pos, m.pos)) > 0) { m.seen_ = 1; S.slow = 1; WAR.slowTo(.34, .62, .6); } }
  const L = w.events; for (let i = S.ev; i < L.length; i++) { const e = L[i]; if (e.by !== 'me') continue; if (e.k === 'fox') { S.foxes++; S.on?.('fox', e.m); } else if (e.k === 'burst') { S.hits++; const o = e.m.prey; if (o?.alive && e.d < 8) { o.hp = 0; o.why = 'msl'; o.fire = 1; o.hitBy = { by: me, how: 'msl', t: w.t, m: e.m }; } S.on?.('hit', o); } else if (e.k === 'miss') S.on?.('miss', e.m); } S.ev = L.length;
  const A = me.msl, on = !!A?.on; if (on && !S.lock) S.on?.('lock', A); S.lock = on ? 1 : 0;
}

/* ---------- 歌が切れて、叫ぶまで ---------- */
function signal(w, P, dt) {
  const h = P.h, me = w.me; if (h !== S.h) { S.h = h; S.wait = false; if (h && ON[h.mode]) { S.wait = true; S.t = S.held = 0; S.s0 = S.stick.slice(); const q = P.hush ?? HUSH; h.t = (h.mode === 'fast' ? .25 : .30) - q; if (h.mode === 'fast') { h.o.pos = add(h.o.pos, mul(horiz(me.f), -115 * Math.max(0, q - .25))); h.o.pos[1] = Math.max(h.o.pos[1], groundAt(h.o.pos[0], h.o.pos[2]) + 60); } S.cuts++; HUMMER.cut(); S.on?.('cut', h); } }
  if (!S.wait) return; if (!h || !ON[h.mode]) { S.wait = false; return; } if (P.ring) { S.wait = false; S.on?.('shout', h); return; }
  S.t += dt; if (S.t < .10) return; const m = me.move, dodge = m && DODGE[m.id] && m.t < S.t, [x, y] = S.stick, n = Math.hypot(x, y), n0 = Math.hypot(...S.s0), turned = n > .72 && (n0 < .38 || (x * S.s0[0] + y * S.s0[1]) / (n * n0) < .64); S.held = turned ? S.held + dt : 0;
  if (dodge && m.t > .05 || S.held > .15) { S.wait = false; slip(w, P, h, m?.id || ''); }
}
/* 叫ぶ前に曲がられて、撃てずに前へ抜ける。見えていない時は、すぐ横を抜ける所まで間を詰めておく */
function slip(w, P, h, id) {
  const me = w.me, o = h.o, [x, , z] = rel(me, o); if (x < -250 && !WAR.VIEW.sees(o)) { o.pos = from(me, [-250, 34, (z < 0 ? -1 : 1) * 44]); o.f = o.nose = horiz(me.f); o.u = o.cu = UP; o.V = me.V + 90; o.air = null; o.fresh = 1; }
  Object.assign(h, { res: { lv: 2, id, book: true }, mode: 'past', fooled: 1, t: 0, ft: 0, by: 0 }); P.mode = ''; o.trigger = true; o.offT = .55; S.early++; SCENE.S.pop = { t: 0, ok: 1, r: 0 }; view.shake = Math.max(view.shake, .4); shot(1200, .14, .5); try { navigator.vibrate?.([14, 40, 14]); } catch {} S.on?.('early', h);
}
/* 歌い出す頃合い。うしろの敵が抜けて、本人が話し終え、ひと息ついてから */
function sing(w, P, dt) {
  const talk = COMM.S.cur?.who === 'L', busy = !!(P.h && ON[P.h.mode] || P.ring || P.sting || !w.me.alive || WAR.S.failed); S.rest = busy || P.quiet ? Math.max(S.rest, 1.5) : Math.max(0, S.rest - dt); if (P.quiet && HUMMER.live) HUMMER.rest(); if (P.sing && !P.quiet && !HUMMER.live && S.rest <= 0 && !talk) HUMMER.go(); HUMMER.step(dt, { n: w.me.n, talk });
}

/* ---------- 画面 ---------- */
/* 字幕と、そのまわりの字が使っている高さ。歌の行は、その上に出す */
function under() { const c = COMM.S.cur, z = H < 480 ? 17 : 21; let h = 0; if (c) { g.font = `600 ${z}px ${KR}`; h = z * 1.42 * (g.measureText(c.s).width > Math.min(W * .60, z * 34) ? 2 : 1); } const me = fight.me; if (note || moveNow(me) || me.move?.tight) h = Math.max(h, 0) + 24; return h; }
function draw(w, P, dt) {
  const mid = Object.values(WAR.S.btn).some(b => !b.hidden && b.classList.contains('mid')); HUMMER.draw(H - (mid ? 124 : H < 480 ? 28 : 46), under(), clamp(1 - WAR.S.black * 1.6, 0, 1)); const me = w.me; if (!me.msl || P.mute || P.hold || WAR.S.shot) return; aimCue(dt); if (!FLAIR.aside && w.foe.alive && !P.off(w.foe)) drawSeeker(me, w.foe);
}

/* ---------- つなぐ ---------- */
const load_ = o => { if (!o.msl) arm(o, true); };
function take(w, P, { on = null, keep = false } = {}) {
  load_(w.me); stores(w.me.slot, w.me.msl ? w.me.msl.n : -1); root.classList.add('armed'); if (S.w !== w) { Object.assign(S, { w, h: null, wait: false, rest: 0, lock: 0, ev: w.events.length }); if (!keep) Object.assign(S, { early: 0, cuts: 0, foxes: 0, hits: 0, slow: 0 }); HUMMER.stop(); } S.on = on;
  P.look = dt => { signal(w, P, dt); birds_(w, dt); P.each?.(dt); }; P.draw = (_, dt) => { draw(w, P, dt); };
}
/* 歌の時計は、画の時計(遅くしている間も、歌は遅くならない)。毎コマ、after から */
{ const A0 = WAR.after; WAR.after = dt => { A0(dt); const w = WAR.S.w; if (!w || w !== S.w) return; if (paused) return HUMMER.hold(true); sing(w, w.play, Math.min(dt, .1)); }; }
{ const L0 = WAR.leave; WAR.leave = () => { HUMMER.stop(); S.w = S.h = S.on = null; root.classList.remove('armed'); L0(); }; }
return { S, take, HUSH };
})();
