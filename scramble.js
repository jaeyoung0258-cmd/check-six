'use strict';
/* ==================================================================
   2편(1970年代)の出撃。비상대기실 の 칠판 で、後ろの席が夜通し来た機体を数えている。鐘が鳴り、滑走路を蹴って上がる
     CODA.SHOTS.tally   칠판。正の字に最後の3画を足す。鐘で切れる
     SCRAMBLE.go(w, P, { L, title, place, join, say })   滑走路の端で点火して走り出す → 頭の上を越える → 空で題が出て、操縦を渡す
   滑走路は任務の土地の上に描くが、上がったあとは消す(島には本当は無い)。1편の rise.js の部品をそのまま使い、脚と点火の画だけ足す
   ================================================================== */
const SCRAMBLE = (() => {
const S = { bell: null }, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
Object.assign(PLATE.SRC, { w64a: 'p_w64a.webp', w64b: 'p_w64b.webp', w64_t: 'p_w64_t.png' });
/* F-4D の脚。h 機体の中心の高さ、main [[付け根], [車輪 x, z], 半径, 幅]、tail は前の車輪 */
Object.assign(BASE.GEAR, { f4d: { h: 2.28, pit: 0, main: [[-2.5, -1.05, 2.62], [-2.7, 2.73], .39, .28], tail: [[4.5, -.80], [4.35], .24, .30] } });

/* ---------- 音 ---------- */
/* 비상벨。槌が1秒に19回、鐘の縁を叩く。T 秒たつか、hang() で止む */
function bell(T = 9, v = 1) {
  hang(); if (!ac || !prefs.loud) return; const t = ac.currentTime + .02, sr = ac.sampleRate, n = Math.round(sr / 19) * 19, B = ac.createBuffer(1, n, sr), d = B.getChannelData(0), R = [[1, 1, 9], [1.52, .5, 12], [2.71, .62, 16], [3.94, .30, 24], [5.18, .22, 34]], f0 = 742;
  for (let k = 0; k < 19; k++) { const at = Math.round(k * sr / 19), g_ = k % 2 ? .82 : 1, j = 1 + .03 * Math.sin(k * 2.4); for (let i = 0; i < sr * .42; i++) { const u = i / sr; let x = 0; for (const [m, q, c] of R) x += q * Math.sin(2 * PI * f0 * m * u * (m > 1 ? j : 1) + k) * Math.exp(-c * u); if (i < sr * .004) x += (Math.random() * 2 - 1) * 1.4 * (1 - i / (sr * .004)); d[(at + i) % n] += x * g_ * .22; } }
  const s = ac.createBufferSource(), a = gain(0, bus.all), lo = filt('lowpass', 5200, .5, a); s.buffer = B; s.loop = true; s.connect(lo); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.16 * v * volOf('vf'), t + .012); a.gain.setValueAtTime(.16 * v * volOf('vf'), t + T); a.gain.linearRampToValueAtTime(0, t + T + .1); s.start(t); s.stop(t + T + .2); s.onended = () => a.disconnect(); S.bell = { s, a };
}
function hang(k = .05) { const b = S.bell; S.bell = null; if (b) try { b.a.gain.cancelScheduledValues(ac.currentTime); b.a.gain.setTargetAtTime(0, ac.currentTime, k); b.s.stop(ac.currentTime + k * 7); } catch {} }
/* 분필。当てる音と、引く間のざらつき */
function chalk(late, T, v = 1) {
  if (!ac || !prefs.loud) return; const t = ac.currentTime + late, a = gain(0, bus.all), q = .17 * v * volOf('vf'), s = loop(bus.noise, filt('bandpass', 2900 + 500 * Math.random(), 1.1, filt('highpass', 900, .5, a))); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(q * 1.9, t + .004); a.gain.exponentialRampToValueAtTime(q * .5, t + .03); for (let u = .05; u < T; u += .022) a.gain.linearRampToValueAtTime(q * (.45 + .5 * Math.random()), t + u); a.gain.linearRampToValueAtTime(0, t + T + .02); s.stop(t + T + .06); s.onended = () => a.disconnect();
  const o = ac.createOscillator(), b = gain(0, bus.all); o.frequency.setValueAtTime(820, t); o.frequency.exponentialRampToValueAtTime(300, t + .03); o.connect(b); b.gain.setValueAtTime(q * .8, t); b.gain.exponentialRampToValueAtTime(1e-4, t + .05); o.start(t); o.stop(t + .07); o.onended = () => b.disconnect();
}

/* ---------- 칠판 ---------- */
/* 画を引く時刻は p_w64_t に焼いてある([始まり, 終わり] を全体 1.924 秒で割ったもの)。ここでは DRAW 秒かけて、ゆっくり引く */
const MARKS = [[0, .109], [.463, .501], [.854, .932]], DRAW = 2.75, AT = 1.0, RING = 8.3, CALL = '비상! 미그 네 대, 백령도로 온다!', L_ = s => ({ who: 'L', s }), G_ = s => ({ who: 'G', s });
CODA.SHOTS.tally = {
  need: ['w64a', 'w64b', 'w64_t'], cap: '1975년 2월 27일 새벽, 비상대기실', T: RING + 3.3,
  talk: [[AT - .1, L_('예순둘, 예순셋, 예순넷.')], [4.0, G_('뭘 세나?')], [4.05, L_('밤새 섬 앞까지 왔다 간 미그요.')]],
  in() { S.n = 0; S.rung = 0; FOLEY.hush(true); }, step() { const t = CODA.S.t; while (S.n < 3 && t > AT + MARKS[S.n][0] * DRAW - .02) { chalk(.02, Math.max(.09, (MARKS[S.n][1] - MARKS[S.n][0]) * DRAW)); S.n++; } if (!S.rung && t > RING) { S.rung = 1; bell(5); } if (S.rung === 1 && t > RING + .3) { S.rung = 2; COMM.say({ who: 'B', s: CALL }, { cut: 1, room: 1, keep: 9 }); } },
  draw() { const t = CODA.S.t, r = t - RING, j = r > 0 ? Math.exp(-r * 1.2) * .0011 : 0; PLATE.board({ a: 'w64a', b: 'w64b', tm: 'w64_t', k: (t - AT) / DRAW, lit: ss(0, .8, t), z: 1.01 + .03 * ss(0, 11, t), x: -.010 + j * Math.sin(t * 91), y: .004 + j * Math.sin(t * 117) }); }, out() { FOLEY.hush(false); hang(.35); }
};

/* ---------- 이륙 ---------- */
const pad = on => { const K = REALM.S.now?.world.shared, q = REALM.STRIP[REALM.S.on]; if (K?.uPadK && q) K.uPadK.value.x = !on ? 0 : REALM.S.now.dry_ ? 5 : q[3]; };      // 5 는 모래벌판(dune.js)
const wheels = (L, on) => { for (const o of L) { const c = craft[o.slot]; if (!c) continue; if (on && !c.legs_ && BASE.GEAR[o.type]) { c.legs_ = BASE.legs(o.type); c.root.add(c.legs_); } else if (!on && c.legs_) { c.legs_.removeFromParent(); c.legs_ = null; } } };
/* 点火。滑走路の端に並んだ2機を、後ろの低い所から。火が付いて、走り出す */
function* light(w, L, q) {
  const [x0, z0, az] = BASE.spot(-600, 0), D = WAR.dirOf(az), R = cross(D, UP), T = q.T || 3.3, h = BASE.GEAR[L[0].type].h, side = [7.4, -7.0], go = [1.25, 1.50], lit = [.45, .85], gap = [0, 7]; let t = 0, sh = 0; const on = [0, 0], at = (s, d) => { const x = x0 + D[0] * s + R[0] * d, z = z0 + D[2] * s + R[2] * d; return [x, Math.max(0, groundAt(x, z)), z]; };
  for (const p of w.all) p.unseen = L.includes(p) ? 0 : 1; const place = () => L.forEach((o, i) => { const u = Math.max(0, t - go[i]), s = 3.4 * u * u + gap[i], p = at(s, side[i]), dip = .012 * Math.sin(Math.min(1, u * 1.6) * PI) + (t > lit[i] && !u ? -.010 * ss(0, .3, t - lit[i]) : 0), j = t > lit[i] ? .004 : .001; o.pos = [p[0], p[1] + h + j * Math.sin(t * 83 + i), p[2]]; o.f = o.nose = norm(add(D, [0, dip, 0])); o.u = o.cu = flat(spin(UP, o.f, j * .5 * Math.sin(t * 61 + i * 2)), o.f); o.V = Math.max(1, 6.8 * u); o.ground = p[1]; o.w = 0; });
  L.forEach((o, i) => { WAR.put(o, at(0, 0), D, 1, { guard: 0 }); o.rail = { k: 'still', fly(o) { o.thr = lerp(.62, 1, ss(lit[i], lit[i] + .22, t)); } }; o.thr = .62; }); place(); for (const o of L) showPlane(o.slot, o, 0, true); trails = {}; soot = {}; paths = {}; bits.length = 0; const C = at(-27, 1.6), E = [C[0], C[1] + 1.15, C[2]];
  WAR.S.shot = { t: 0, cam(dt, t_) { const a = at(18 + 2.2 * t_ * t_, .4), j = (sh + (S.jolt || 0)) * .0030; S.jolt = (S.jolt || 0) * Math.exp(-dt * 2.2); view.shake = 0; return { p: E, f: norm(add(norm(sub([a[0], a[1] + 3.1, a[2]], E)), [j * Math.sin(t_ * 79), j * Math.sin(t_ * 101 + 1), j * Math.sin(t_ * 67)])), u: UP, fov: lerp(31, 27, clamp(t_ / T, 0, 1)), lo: 1 }; } }; post.cut(); SCENE.S.real = 0;
  while (t < T && !RISE.S.skip) { const dt = yield; t += dt; place(); L.forEach((o, i) => { if (!on[i] && t > lit[i]) { on[i] = 1; sh += .8; snd('boom3', { v: .62 - .12 * i, rate: .50 + .03 * i, cut: 520 }); } if (on[i] && dt > 0 && Math.random() < (few ? .35 : .8)) { const Ls = airU.uSunE.value, K = airU.uSkyE.value, c = [0, 1, 2].map(k => (Ls.getComponent(k) * .10 + K.getComponent(k) * .9) * [.13, .12, .11][k]), p = at((o.pos[0] - x0) * D[0] + (o.pos[2] - z0) * D[2] - 11 - 4 * Math.random(), side[i] + (Math.random() - .5) * 3); bit({ p: [p[0], p[1] + .2 + .4 * Math.random(), p[2]], v: add(mul(D, -rand(16, 34)), [rand(-2, 2), rand(.6, 3), rand(-2, 2)]), r: rand(.3, .7), grow: rand(2, 5), life: rand(.5, 1.1), col: c, a: rand(.05, .13), drag: 1.1 }); } }); sh = Math.max(sh * Math.exp(-dt * 1.6), on[0] ? .34 : 0); q.each?.(t, dt); }
  for (const p of w.all) p.unseen = 0;
}
/* q: { L 上がる機体(手前が先頭), title, place() 空での並び, join 空の画, say, lit(t, dt) 点火の画の間に動かす物, over(t, dt) 頭の上を越える画の間に動かす物 } */
function* go(w, P, q) {
  const L = q.L || [w.me], R = RISE.S, dim = (t, T, a = .25, b = .16) => { WAR.S.black = t > T - b ? ss(T - b, T - .02, t) : 1 - ss(0, a, t); }; WAR.S.black = 1; WAR.S.lift = 0; P.hold = { thr: .8 }; P.mute = 1; BINGO.hide(); R.on = true; R.skip = false; pad(1); BASE.on(REALM.S.on); wheels(L, 1); S.out = 1;
  const run = function* (G) { let d = 0; while (true) { const n = G.next(d); if (n.done) return; d = yield; } };
  const T1 = q.lightT || 3.7; S.jolt = 0; yield* run(light(w, L, { T: T1, each: (t, dt) => { dim(t, T1, .3); q.lit?.(t, dt); } })); WAR.S.black = 1; if (!R.skip) yield* run(RISE.pass(w, L, { at: BASE.spot(330, 0), T: 3.35, first: 2.1, gap: .62, wide: 1.25, fov: 23, low: 2.6, el: 3.0, tilt: 12, ...(q.pass || {}), each: (t, dt) => { dim(t, q.pass?.T || 3.35, .18); q.over?.(t, dt); } })); WAR.S.black = 1;
  const cut = R.skip; BASE.off(); wheels(L, 0); pad(0); hang(); S.out = 0; for (const p of w.all) p.unseen = 0; for (const o of L) o.ground = 0;
  if (cut) { R.title = q.title ? { ...q.title, t: 0 } : null; q.place?.(); WAR.S.shot = null; WAR.S.black = 1; post.cut(); moveCamera(0, true); R.on = R.skip = false; P.hold = null; } else yield* RISE.go(w, P, { title: q.title, place: q.place, join: q.join, say: q.say, score: 0, always: 1 }); WAR.S.lift = 1; P.hold = null; P.mute = 0;
}
/* 途中でやめた時(다시 하기、표지로)。鐘も、塗った滑走路も、脚も残さない */
{ const stop0 = RISE.stop; RISE.stop = () => { stop0(); hang(); if (S.out) { S.out = 0; for (const k in craft) if (craft[k]?.legs_) { craft[k].legs_.removeFromParent(); craft[k].legs_ = null; } pad(0); } window.SANDS_?.(); }; }
return { S, go, pad, bell, hang, chalk };
})();
