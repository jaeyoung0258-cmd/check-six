'use strict';
/* ==================================================================
   2편(1970年代)の、ミサイルと、後ろの席の歌の段取り。1편의 仕組み(war.js)に足す。1편의 ファイルは変えない
     JETS.take(w, P, { on })   任務の区切りの頭で1度。自機にミサイルを積み、毎歩と毎コマの仕事をつなぐ。on(出来事, 中身) で知らせる
        lock   探知機が熱をつかんだ   fox 撃った   hit 当たった   miss 外れた   (うしろの敵の出来事は lookout.js から同じ on へ来る)
     JETS.pods(o, n)          敵の機体に R-3S を n 発積む(put のあとで)
     P.sing    真なら、手の空いた時に 허락 が歌う   P.quiet 真なら歌わない(場面の都合)
   ================================================================== */
const JETS = (() => {
const root = document.documentElement, S = { w: null, stick: [0, 0], rest: 0, on: null, lock: 0, slow: 0, foxes: 0, hits: 0 };
root.classList.add('part2');
{ const c = document.createElement('style'); c.textContent = `.part2.fifty #pad>#msl{display:grid!important}.part2.fifty:not(.aam) #pad>#msl{display:none!important}.part2.fifty #mslN{font-variant-numeric:tabular-nums}`; document.head.append(c); }

/* ---------- ミサイル ---------- */
/* 撃てる時だけ、釦と鍵盤の F を通す。操縦桿の生の倒し方も、ここで覚えておく(따라가기 が動かした分は数えない) */
{ const K0 = WAR.keys; WAR.keys = () => { const k = K0(), w = fight, P = w.play, A = w.me.msl; S.stick = [k.x || 0, k.y || 0]; if (!P.hold && !WAR.S.shot && !GRIP.read()) { const V = P.cruise && (P.loaf || loaf(w, P)) ? P.cruise : 0, top = V ? 0 : pace(w, P); k.thr = V ? clamp(.6 + (V - w.me.V) / 45, .1, .9) : top && w.me.V > top ? clamp(.72 - (w.me.V - top) / 28, .05, 1) : undefined; if (top && w.me.V > top + (P.slam || 40) || V && P.slam && w.me.V > V + P.slam) k.brake = true; } if (!A || P.hold || P.mute || WAR.S.shot || WAR.S.dead || WAR.S.state !== 'fly') { once.msl = once.keep = 0; return k; } k.msl = once.msl > 0; k.seek = once.msl > 0 && A.n > 0; return k; }; }
/* 追う相手がいない間(P.loaf なら、いつも)は、後燃器を切って P.cruise の速さで待つ。燃料が減らず、守る機体から離れすぎない */
const loaf = (w, P) => !LOOKOUT.busy && !w.me.move && (P.off(w.foe) || WAR.far(w.foe, w.me) > 3600);
/* 追い詰める速さの上限。近いほど相手の速さに合わせる。速すぎると、撃つ間もなく追い越して、向き直るのに何十秒もかかる。相手が横や前を向いている間は決めない(0) */
/* 따라가기 が機首を向ける先(sim.js の guide から)。ふだんの決め方に、速さの分別を足す。遅い時は機首を上げない。相手がうしろなら、宙返りをせず、いまの高さで回る
   ミサイルが残っていれば、900m 近くまでは相手へまっすぐ向ける。機関砲の見越しを取ると、捉えられる範囲(機首から5度)を外れて、いつまでも音が鳴らない */
function track(o, t, s) {
  const h = horiz(s.dir), f = horiz(o.f), low = t.pos[1] - t.ground < 320; let D = low && s.r > Math.max(650, s.vc * 4.2) ? norm([h[0], clamp((t.pos[1] + 40 + clamp((s.r - 500) * .15, 0, 420) - o.pos[1]) / (o.V * 3.5), -.45, .3), h[2]]) : s.r > (o.msl?.n > 0 ? 880 : 1100) ? s.dir : s.a;
  if (between(f, h) > 1.5 && s.r > 700) { const k = Math.sign(f[0] * h[2] - f[2] * h[0]) || 1, c = Math.cos(1.3), q = Math.sin(1.3) * k; D = norm([f[0] * c - f[2] * q, clamp((o.V - 215) / 150, -.25, .25), f[0] * q + f[2] * c]); }
  const top = clamp((o.V - (fight.play.floor || 186)) / 90, -.14, 1); if (top < 1 && D[1] > top) { const e = Math.hypot(D[0], D[2]) > .12 ? horiz(D) : f, c = Math.sqrt(1 - top * top); D = [e[0] * c, top, e[2] * c]; } return D;
}
function pace(w, P) { const me = w.me, o = w.foe; if (P.off(o) || onSurf(o) || me.move || !GRIP.following() || LOOKOUT.S.st === 'shout') return 0; const d = sub(o.pos, me.pos), r = len(d) || 1, u = mul(d, 1 / r); return between(me.nose, u) > .9 || between(o.f, u) > 1.3 || r > 4200 ? 0 : Math.max(P.floor || 188, o.V + clamp((r - (P.near || 340)) * .055, -12, 115)); }
/* 当たれば必ず落ちる。1970年代の薄い機体に、弾頭 11kg */
function birds_(w, dt) {
  const me = w.me; for (const m of w.missiles) { if (m.by !== me || m.seen_) continue; const t = m.tgt; if (!t?.p) continue; if (!S.slow && m.t > .8 && len(sub(t.pos, m.pos)) < 150 && dot(sub(m.v, mul(t.f, t.V)), sub(t.pos, m.pos)) > 0) { m.seen_ = 1; S.slow = 1; WAR.slowTo(.34, .62, .6); } }
  const L = w.events; for (let i = S.ev; i < L.length; i++) { const e = L[i]; if (e.by !== 'me') continue; if (e.k === 'fox') { S.foxes++; S.on?.('fox', e.m); } else if (e.k === 'burst') { S.hits++; const o = e.m.prey; if (o?.alive && e.d < 8 && !w.play.spare?.(o, e)) { o.hp = 0; o.why = 'msl'; o.fire = 1; o.hitBy = { by: me, how: 'msl', t: w.t, m: e.m }; } S.on?.('hit', o); } else if (e.k === 'miss') S.on?.('miss', e.m); } S.ev = L.length;
  const A = me.msl, on = !!A?.on; if (on && !S.lock) S.on?.('lock', A); S.lock = on ? 1 : 0;
}

/* ---------- 歌 ---------- */
/* 歌い出す頃合い。うしろの敵が抜けて、本人が話し終え、ひと息ついてから */
function sing(w, P, dt) {
  const talk = COMM.S.cur?.who === 'L', busy = LOOKOUT.busy || !w.me.alive || !!WAR.S.failed; S.rest = busy || P.quiet ? Math.max(S.rest, 1.5) : Math.max(0, S.rest - dt); if ((P.quiet || WAR.S.failed) && HUMMER.live) HUMMER.rest(); if (P.sing && !P.quiet && !HUMMER.live && S.rest <= 0 && !talk) HUMMER.go(); HUMMER.step(dt, { n: w.me.n, talk, other: !!COMM.S.cur && !talk });
}

/* ---------- 画面 ---------- */
/* 字幕と、そのまわりの字が使っている高さ。歌の行は、その上に出す */
function under() { const c = COMM.S.cur, z = H < 480 ? 17 : 21; let h = 0; if (c) { g.font = `600 ${z}px ${KR}`; h = z * 1.42 * (g.measureText(c.s).width > Math.min(W * (COMM.wide || .60), z * 34) ? 2 : 1); } const me = fight.me; if (note || moveNow(me) || me.move?.tight) h = Math.max(h, 0) + 24; return h; }
function draw(w, P, dt) {
  const mid = Object.values(WAR.S.btn).some(b => !b.hidden && b.classList.contains('mid')); HUMMER.draw(H - (mid ? 124 : H < 480 ? 28 : 46), under(), clamp(1 - WAR.S.black * 1.6, 0, 1)); const me = w.me; if (!me.msl || P.mute || P.hold || WAR.S.shot) return; LOOKOUT.draw(w); aimCue(dt); if (!FLAIR.aside && w.foe.alive && !P.off(w.foe)) drawSeeker(me, w.foe);
}

/* ---------- つなぐ ---------- */
/* 1975年の AIM-9。いまの物より曲がらず、見ていられる範囲も狭い。気付いて強く曲がる相手には、まず当たらない */
MISSILES.aim9_75 = { ...MISSILES.aim9p, name: 'AIM-9', S: .020, g: 13, tau: .42, nav: 3.0, jit: 3.8, slew: 11.5, gim: 32, range: 3500 };
/* MiG-21 の R-3S。うしろからしか拾えず、強く曲がる相手には当たらない。元の値は missile.js */
MISSILES.r3s_75 = { ...MISSILES.r3s, range: 3000 };
const R3S = { kind: 'r3s', n: 2, flares: 0, at: [-1.38, -.50, 2.20, .42] };
const pods = (o, n = 2) => { arm(o, true, R3S); if (o.msl) Object.assign(o.msl, { K: MISSILES.r3s_75, n }); o.flares = 0; stores(o.slot, n, R3S); };
const load_ = o => { if (!o.msl) arm(o, true); if (o.msl && o.type === 'f4d') o.msl.K = MISSILES.aim9_75; };
function take(w, P, { on = null, keep = false } = {}) {
  load_(w.me); stores(w.me.slot, w.me.msl ? w.me.msl.n : -1); root.classList.add('aam'); if (S.w !== w) { Object.assign(S, { w, rest: 0, lock: 0, ev: w.events.length }); HUMMER.stop(); } if (!keep) Object.assign(S, { foxes: 0, hits: 0, slow: 0 }); S.on = on; LOOKOUT.take(w, P, on, keep);
  P.track ||= track; P.look = dt => { LOOKOUT.step(w, P, dt); birds_(w, dt); P.each?.(dt); }; P.draw = (_, dt) => { draw(w, P, dt); P.over?.(w, dt); };
}
/* 歌の時計は、画の時計(遅くしている間も、歌は遅くならない)。毎コマ、after から */
{ const A0 = WAR.after; WAR.after = dt => { A0(dt); const w = WAR.S.w; if (!w || w !== S.w) return; if (paused) return HUMMER.hold(true); { const c = COMM.S.cur; if (c && c !== S.air_ && !c.room && !COMM.S.node) WAR.hiss(Math.min(c.T, 7), .045); S.air_ = c; } sing(w, w.play, Math.min(dt, .1)); }; }
/* 表紙の支度ができるまで、元の戦いはしばらく動き続ける。台本を止めておかないと、残りの台詞が表紙で流れる */
{ const L0 = WAR.leave; WAR.leave = () => { const P = WAR.S.w?.play; if (P) P.run = P.each = P.paint = P.over = null; HUMMER.stop(); S.w = S.on = LOOKOUT.S.w = LOOKOUT.S.th = null; root.classList.remove('aam'); L0(); }; }
return { S, take, pods, R3S };
})();
