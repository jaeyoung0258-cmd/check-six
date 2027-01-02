'use strict';
/* ==================================================================
   狙われている時と追っている時の画面。輪、大きな言葉、音、初めての時の案内
   決まりごとは hunt.js と juke.js(人どうしの時は versus.js も)。ここは w.rush を読んで見せるだけ。ひとりの時も人どうしの時も、見せる物は同じ
   ================================================================== */
const RUSH = (() => {
const S = { word: null, hold: null, ring: null, gone: null, ploy: null, box: null, still: 0, jump: null, why: null, tone: null, tier: null };      // tier: 기세 の目盛りの四角。相手の札が避ける
const THEIRS = () => RED;

/* ---------- 始まりと終わり ---------- */
function begin(w) {
  S.word = S.hold = S.ring = S.gone = S.ploy = S.jump = S.why = null; S.still = 0; hush(); document.body.classList.toggle('lesson', !!w.drill); GRIP.drop(); if (w.play || w.drill || w.duty?.kind === 'shadow' || w.duty?.kind === 'strike') return; JUKE.on(w, faceoff(w) ? { calm: true } : { calm: calm.matches, ...HANDS.rules() }); ambush(w);
}
const first = () => !RUNLOG.learn.turn, learned = () => { RUNLOG.learn.turn = RUNLOG.juke = 1; saveRun(); };      // 決まりが変わったので、前から遊んでいる人にも1度だけ見せる
RUNLOG.juke = 0; try { if (JSON.parse(localStorage.getItem('dogfight-run') || '{}').juke) RUNLOG.juke = 1; } catch {}

/* ---------- 時間の進み ---------- */
/* 今の時間の速さ。null なら口を出さない */
function pace(dt) {
  const w = fight, X = w.rush; if (!X || KC.on) return null; const H = S.hold; if (H) { H.t += dt; if (H.done || H.t > 6) { S.hold = null; if (!H.done) learned(); } else return .02; }
  const V = X.atk && X.atk.o.pup; if (V && V.D && V.u > 0 && !calm.matches) return lerp(1, .5, smooth((V.u - .16) / .14) * (1 - smooth((V.u - .62) / .18)));      // 急に止まった相手が頭上を越える間は、何が起きたか見えるように少し遅くする
  return null;
}
/* 毎フレーム、進めた後に呼ぶ */
function frame(dt) {
  const w = fight, X = w.rush; if (!X) return; { const F = H / 2 / Math.tan(camera.fov * PI / 360), x = Math.max(CX, W - CX) / F, y = Math.max(CY, H - CY) / F; X.eye = { p: view.pos, f: view.fwd, a: Math.atan(Math.hypot(x, y)) }; }
  { const A = X.atk, on = A && A.st !== 'come' || S.gone ? 1 : 0; S.still += clamp(on - S.still, -dt * 1.6, dt * 3.5); }      // 狙われている間は、相手の方へ振ったり寄ったりせず、自分の機体を真ん中に置く
  if (S.jump && !S.jump.t && ((S.jump.w += dt) < .06 || RU.pops.some(p => p.big && p.t < POP - .3))) ; else if (S.jump) { const a = S.jump.t; S.jump.t += dt; if (a <= 0 && S.jump.t > 0) { stinger('rank', .5); try { navigator.vibrate?.(18); } catch {} } if (S.jump.t > .62) S.jump = null; } if (S.why && (S.why.t += dt) > 1.1) S.why = null;
  if (S.word && (S.word.t += dt) > S.word.life) S.word = null; if (S.gone && (S.gone.t += dt) > .35) S.gone = null; const A = X.atk, live = A && (A.st === 'wind' || A.st === 'fire') && w.me.alive && !w.over;
  if (S.hold) { const k = keys(); if (Math.hypot(k.x, k.y) > .55 || w.me.move) { S.hold.done = 1; learned(); } }
  if (live && !S.hold && A.st === 'wind' && A.left <= Math.min(1.35, A.T - .15) && (first() && !S.taught || w.run && RUNLOG.runs < 3 && X.keep.skip >= 2 && !S.again) && !faceoff(w) && !w.me.move && JUKE.sway(w.me) < .4) { S.hold = { t: 0 }; if (S.taught || !first()) S.again = 1; S.taught = 1; }      // 輪が閉じる前に止めて、手で進路を変えさせる
  if (S.ploy && (S.ploy.t += dt) > 1.9) S.ploy = null;
  if (A || X.hunter || inbound(w, w.me)) { const id = X.hunter && !touch && prefs.tips && !byHand(w) && !w.me.move && HUNT.BOOK[X.hunter.shape] || ''; if (hint.id !== id) setHint(id); hint.t = .4; hint.jobs = null; }      // 後ろに付かれている間は、その形の定石だけを、番号の帯に光らせる(触る時は、自分の機体の下に出る形の名前を見て弾く。기동 を押し続ければ、板の上で光る)
  sing(live && !S.hold ? 1 - clamp(A.left / A.T, 0, 1) : -1, dt);
}

/* ---------- 出来事 ---------- */
const TRICKS = { brake: $t('rush_1'), slash: $t('rush_2'), twin: $t('rush_3'), two: $t('rush_4'), read: $t('rush_5') };
function event(e) {
  const me = fight.me;
  if (e.what === 'six') { word('CHECK SIX', '#fff', .95, 1, REDD); stinger('six', .55); voice('ctl', 'six', { pri: 3, ttl: .9 }); if (TALK) { TALK.tail = (ac?.currentTime || 0) + 9; TALK.tailT = 0; } shot(420, .10, .9); shot(300, .22, .8); try { navigator.vibrate?.(30); } catch {} return; }
  if (e.what === 'trick') { word(TRICKS[e.id], '#fff', .95, 1, REDD); stinger('six', .55); shot(420, .10, .9); try { navigator.vibrate?.(30); } catch {} return; }      // エースの決まり手
  if (e.what === 'again') { word($t('rush_6'), '#fff', .6, 1, REDD); shot(420, .10, .9); try { navigator.vibrate?.(20); } catch {} return; }
  if (e.what === 'fire') { try { navigator.vibrate?.(20); } catch {} return; }
  if (e.what === 'gone') { S.gone = { t: 0, r: S.ring?.r || 0 }; return; }
  if (e.what === 'out') { if (me.lit_ === 0) say($t('rush_7'), '#bff5cf', 2); return; }
  if (e.what === 'slip') { STAT('dodge'); word($t('rush_8'), INK, .9, 0); shot(1200, .14, .5); try { navigator.vibrate?.(14); } catch {} return; }
  if (e.what === 'ploy') { S.ploy = { o: e.o, id: e.id, t: 0 }; return; }      // 追っている相手が、名前のある機動を始めた
  if (e.what === 'book') { S.why = { s: $t('rush_9'), t: 0 }; shot(1900, .07, .4); return; }
  if (e.what === 'over') { word($t('rush_10'), INK, 1.2, 0); stinger('back', .5); flyby(e.o, .8); try { navigator.vibrate?.([14, 30, 20]); } catch {} return; }
  if (e.what === 'shaken') { word($t('rush_11'), INK, 1, 0); shot(900, .16, .5); return; }
  if (e.what === 'done') return void word($t('rush_12'), INK, 1, 0);
  if (e.what === 'near') { S.why = { s: $t('rush_13'), t: 0 }; shot(1200, .10, .4); return; }
  if (e.what === 'rank') { if (e.up) S.jump = { t: 0, w: 0 }; return; }      // 大きな字が出ている間は待ち、それが抜けてから跳ねる
}
const word = (s, c, life, kind, d) => { S.word = { s, c, d, life, kind, t: 0 }; };

/* ---------- 音 ---------- */
/* 狙われている間の音。輪が閉じるほど高くなるので、耳でも間合いが分かる */
function sing(k) {
  if (!ac || !prefs.loud) return; if (!S.tone) { if (k < 0) return; const o = ac.createOscillator(), q = ac.createOscillator(), v = gain(0, bus.sfx), m = gain(.5, v); o.type = 'triangle'; q.type = 'square'; q.frequency.value = 11; q.connect(gain(.5, m.gain)); o.connect(m); o.start(); q.start(); S.tone = { o, q, v }; }
  const T = S.tone; set(T.v.gain, k < 0 ? 0 : .10 + .12 * k, .02); if (k >= 0) { set(T.o.frequency, 260 * 3.1 ** k, .02); set(T.q.frequency, 9 + 13 * k, .03); }
}
const hush = () => { if (S.tone && ac) set(S.tone.v.gain, 0, .01); };
/* 脇を抜けて前へ出ていく相手の音。at 秒後に、いちばん近くなる */
function flyby(o, at) { if (!ac || !prefs.loud || calm.matches) return; const c = sndClip(sndEng(o.type), 'pass'); if (!c) return; o.by_ = ac.currentTime + 4; const s = ac.createBufferSource(), v = gain(.9, bus.fx), k = .9; s.buffer = c.buf; s.playbackRate.value = k; s.connect(v); s.start(ac.currentTime + Math.max(0, at - c.at / k), c.a + Math.max(0, c.at - at * k)); s.onended = () => v.disconnect(); }

/* ---------- 画面に描く ---------- */
const stacked = () => touch && H > W && !!fight.me.msl, midX = () => stacked() ? W * .33 : W / 2;      // 縦の画面でボタンが3段に積まれる時は、言葉をその左の空いた所に置く
const spotY = () => H > W ? H * .628 : H < 480 ? H * .885 : H * .80;
/* 初めての案内で時を止めている間は、輪と案内のほかは何も出さない */
function hud() { teach(); ring(fight, fight.rush); }
function draw() {
  const w = fight, X = w.rush; if (!X || !w.me.alive || w.over) return; ring(w, X); if (prefs.hud) { if (!faceoff(w) && !w.school) moodBoard(w, X); else if (S.why) praise(W - SR - (H < 480 ? 118 : 20), H < 480 ? 30 : 76); } drawWord();
}
function ring(w, X) {
  S.box = null;   const A = X.atk, T_ = X.hunter, live = A && (A.st === 'wind' || A.st === 'fire'), q = live ? null : inbound(w, w.me), burnt = q && !w.play && ALERT.flare, turn_ = q && ALERT.turn, msl = q && (turn_ ? ALERT.left < 3.2 : q.eta < (burnt ? 3.4 : 2.6)); S.ring = null; if (!live && !msl && !S.gone && !T_) return; const pit = inside(), p = pit ? { x: CX, y: CY, z: 12, on: true } : spot(vis(w.me).pos); if (!p.on) return;
  const r1 = pit ? Math.min(W, H) * .15 : clamp(w.me.p.b * .42 * focal() / p.z, 36, 74), span_ = clamp(Math.min(W / 2 - r1 - 16, H * .30), 84, 170), left = live ? A.left : msl ? turn_ ? ALERT.left - .3 : q.eta - (burnt ? FLARE.late : .55) : 0, all_ = live ? A.T : burnt || turn_ ? 2.9 : 2.05, k = clamp(left / all_, 0, 1), r = live || msl ? r1 + span_ * k : S.gone ? S.gone.r + 40 * S.gone.t : 0, fade = S.gone && !live && !msl ? 1 - S.gone.t / .35 : left < 0 ? clamp(1 + left / .3, 0, 1) : 1, early = Math.min(1.5, A?.T || 1.5), late = .6, ok = turn_ && msl ? ALERT.done : live && (JUKE.sway(w.me) > .42 || (faceoff(w) ? DUEL.evading(w.me) : HUNT.evading(w.me) || T_ && T_.sway > .55)), hot = live ? !ok && A.left <= early && A.left >= late : msl && (burnt || turn_ ? ALERT.st === 'now' : q.eta < 1);      // 撃たれる 1.5〜0.6 秒前に手を動かせば間に合う。もう変えられていれば白
  if (T_ && !S.hold) tailed(w, T_, p, r1, pit, live || msl ? clamp((r - r1 - 48) / 24, 0, 1) : 1); if (!live && !msl && !S.gone) return;
  if (live || msl) S.ring = { r, x: p.x, y: p.y }; const col = ok ? INK : hot ? GOLD : THEIRS(), shade = 'rgba(4,14,32,.42)', zone = r1 + span_ * clamp((live ? early : turn_ ? VEER[1] - .3 : burnt ? FLARE.open - FLARE.late : .45) / all_, 0, 1), r0 = r1 + span_ * clamp((live ? late : turn_ ? VEER[0] - .3 : 0) / all_, 0, 1); g.globalAlpha = fade; g.lineCap = 'butt';
  if (live || msl) { g.fillStyle = hot ? 'rgba(255,200,58,.20)' : 'rgba(242,255,244,.06)'; g.beginPath(); g.arc(p.x, p.y, zone, 0, 7); g.arc(p.x, p.y, r0, 7, 0, true); g.fill(); arcAt(p.x, p.y, r1, 0, 6.3, 3.2, shade); arcAt(p.x, p.y, r1, 0, 6.3, 1.3, INK); arcAt(p.x, p.y, zone, 0, 6.3, 1, 'rgba(242,255,244,.5)'); }
  const wide = hot ? 5 : 3, turn = calm.matches ? 0 : k * .9; for (const [w2, c] of [[wide + 4, shade], [wide, col]]) for (let i = 0; i < 4; i++) { const m = PI / 4 + i * PI / 2 + turn, h = .60; arcAt(p.x, p.y, r, m - h, m + h, w2, c); }
  for (let i = 0; i < 4; i++) { const m = PI / 4 + i * PI / 2 + turn, x = p.x + Math.cos(m) * (r - wide / 2), y = p.y + Math.sin(m) * (r - wide / 2); g.save(); g.translate(x, y); g.rotate(m); g.fillStyle = col; g.beginPath(); g.moveTo(1, -5); g.lineTo(-8, 0); g.lineTo(1, 5); g.closePath(); g.fill(); g.restore(); }
  if (live && !pit && !S.hold && !(T_ && T_.o === A.o)) { const s = spot(vis(A.o).pos), a = s.on && s.x > 0 && s.x < W && s.y > 0 && s.y < H ? Math.atan2(s.y - p.y, s.x - p.x) : Math.atan2(-s.vy, s.vx), R = r1 + span_ + 16; g.save(); g.translate(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R); g.rotate(a + PI); g.fillStyle = THEIRS(); g.strokeStyle = shade; g.lineWidth = 3; g.beginPath(); g.moveTo(13, 0); g.lineTo(-8, -12); g.lineTo(-3, 0); g.lineTo(-8, 12); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  g.globalAlpha = 1;
}
/* 後ろに付かれている間。どんな付かれ方かと、距離と、相手の粘りを、自分の機体のすぐ下に出す。言葉は、機動の一覧に添えた「いつ使うか」と同じ。手だけで飛ぶ 맞대결では、기동 も粘りも無いので、距離だけ */
const SHAPES = { fast: $t('rush_14'), slow: $t('rush_15'), near: $t('rush_16'), far: $t('rush_17') };
function tailed(w, T, p, r1, pit, a) {      // a: 閉じてくる輪が字に掛かる間は薄くする
  if (S.word && S.word.kind || a <= 0) return;      // 大きな字と同じ所なので、消えるまで待つ
  g.globalAlpha = a;  const slim = slimW(), z = slim || H < 480 ? 14 : 16, x = clamp(p.x, 90, W - 90), y = GUIDE.clear(x - 70, x + 70, Math.min(p.y + r1 + (pit ? 60 : 30), H * (H > W ? .70 : .80)), z * 1.4), k = clamp(T.grip / T.top, 0, 1), bw = 92; g.save(); g.translate(x, y - z - 9); g.fillStyle = THEIRS(); g.strokeStyle = 'rgba(4,14,32,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -7); g.lineTo(9, 5); g.lineTo(0, 1); g.lineTo(-9, 5); g.closePath(); g.stroke(); g.fill(); g.restore();
  const bare = byHand(w); text(bare ? U.dist(T.r || 0) : `${SHAPES[T.shape] || SHAPES.far}  ${U.dist(T.r || 0)}`, x, y, z, { f: KR, w: 700, c: '#ffd0d4' }); S.box = [x - 66, y - z - 18, x + 66, y + z * 1.2]; if (bare) { g.globalAlpha = 1; return; } board_(x - bw / 2 - 1, x + bw / 2 + 1, y + z * .95, 5, DIM); board_(x - bw * k / 2, x + bw * k / 2, y + z * .95, 3, THEIRS()); g.globalAlpha = 1;
}
function drawWord() {
  const q = S.word; if (!q) return; const slim = slimW(), low = H < 480, x = midX(), y = GUIDE.clear(x - 80, x + 80, spotY(), low ? 24 : 36), a = clamp(Math.min(q.t / .05, (q.life - q.t) / .22), 0, 1), pop_ = calm.matches ? 1 : 1 + .28 * (1 - smooth(q.t / .12)), size = (q.kind ? slim ? 42 : low ? 38 : 60 : slim ? 15 : 18) * pop_; { g.font = `800 ${size}px ${KR}`; const hw = g.measureText(q.s).width / 2 + (q.kind ? 8 : 16); S.box = [x - hw, y - size * .7, x + hw, y + size * .7]; } g.globalAlpha = a; if (q.kind) big(q.s, x, y, size, { c: q.c, d: q.d, w: stacked() ? W * .60 : W - 36 }); else plate(q.s, x, y, size); g.globalAlpha = 1;
}
/* 決めた道筋で脇を抜けていく相手。速さや距離の数字の代わりに、枠だけを出す */
function mark_(o) { const v = vis(o), p = v.pos && spot(v.pos); if (!p || !p.on) return; const z = clamp(wingOf(o) * .7 * focal() / p.z, 14, 120); corners(p.x, p.y, z, z * .45, 4, 'rgba(4,14,32,.4)'); corners(p.x, p.y, z, z * .45, 2, THEIRS()); }
/* 기세の段と倍率。右上のボタンの下に小さく出す。段が上がった時だけ、少し大きくなって戻る */
const TONE = ['#c9d6cc', '#f2fff4', '#7cc4ff', GOLD, '#ff6a4c'];
function moodBoard(w, X) {
  S.tier = null; if (PIP.P.o || view.open > .5 || slimW() && w.duty && !w.run && note && w.t < 9) return; const K = X.keep, slim = slimW(), low = H < 480, r = K.rank, x1 = W - SR - (slim ? 14 : low ? document.body.classList.contains('thumbs') ? 118 : 162 : 26), y = low ? 30 : slim ? 60 : 78, bw = slim || low ? 62 : 92, lo = r ? JUKE.STEPS[r - 1] : 0, hi = r < 4 ? JUKE.STEPS[r] : 100, k = clamp((K.mo - lo) / (hi - lo), 0, 1), J = S.jump, u = J ? J.t : 9, q = calm.matches || !J || u <= 0 ? 1 : 1 + .8 * (u < .10 ? u / .10 : 1 - smooth((u - .30) / .30)), z = slim || low ? 21 : 27;
  text(JUKE.RANK[r], x1, y, z * q, { a: 'right', b: 1, c: TONE[r] }); if (w.run && r && q < 1.2) text(`×${JUKE.TIMES[r]}`, x1 - z - 2, y + .5, z * .72, { a: 'right' }); const y1 = y + z * .5 + 5; board_(x1 - bw - 1, x1 + 1, y1, 4.5, DIM); S.tier = [x1 - bw - 42, y - z * .7, x1 + 4, y1 + 7]; if (!low || W > 620) text($t('rush_18'), x1 - bw - 7, y1, slim || low ? 11 : 13, { a: 'right', f: KR }); if (k > .02) board_(x1 - bw * k, x1, y1, 2.5, TONE[r]);
  if (S.why) praise(x1, y1 + 16);
}
/* 何が良かったかの一言。기세の段の下に出す */
const praise = (x, y) => { g.globalAlpha = clamp((1.1 - S.why.t) / .3, 0, 1); text(S.why.s, x, y, 12, { a: 'right', f: KR }); g.globalAlpha = 1; };
/* 初めて狙われた時。時間を止めて、押す物を教える */
function teach() {
  const slim = slimW(), tall = H > W, low = !tall && H < 480, R = S.ring, room = R ? R.x - R.r : W * .3, side = !tall && !low && room > 400, x = side ? Math.max(room / 2, 200) : W / 2, y = tall ? Math.max(60, Math.min(H * .1, (R ? R.y - R.r : 999) - 96)) : low ? 26 : side ? H * .34 : 58, w = side ? room - 40 : W - 36, k = smooth(S.hold.t / .2); g.fillStyle = `rgba(4,16,52,${.46 * k})`; g.fillRect(0, 0, W, H);
  const why = $t('rush_19'), how = touch ? $t('rush_20') : $t('rush_21'); big($t('rush_22'), x, y, slim ? 38 : low ? 28 : side ? 44 : 40, { c: GOLD, w });
  /* 左の親指の動きを、置く所に描いて見せる */
  if (touch) { const b = PAGE.box($('rest')), q = b.width ? [b.left + b.width / 2, b.top + b.height / 2] : [W * .16, H * .74], a = calm.matches ? 1 : Math.sin(clock * 3.4), R_ = 52; g.globalAlpha = k; arcAt(q[0], q[1], R_, 0, 6.3, 1.6, GOLD); g.fillStyle = 'rgba(255,200,58,.92)'; g.beginPath(); g.arc(q[0] + a * R_ * .8, q[1], 17, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(q[0] + s * (R_ + 22), q[1]); g.lineTo(q[0] + s * (R_ + 9), q[1] - 9); g.lineTo(q[0] + s * (R_ + 9), q[1] + 9); g.closePath(); g.fill(); } g.globalAlpha = 1; }
  if (low) return plate(`${why}. ${how}`, x, y + 31, W < 720 ? 12.5 : 13.5); plate(why, x, y + (slim ? 40 : 46), slim ? 14.5 : 17); plate(how, x, y + (slim ? 71 : 82), slim ? 14 : 17, { c: GOLD });
}
/* 上の知らせの文。狙われている間は、輪が知らせるので消す。輪の無い 맞대결(byHand)では残す */
function retell(m) { if (fight.rush.atk && fight.rush.atk.own && fight.rush.atk.st !== 'come' || m[2] === 'aim' && !byHand(fight)) m[0] = ''; }

return { S, word, get still() { return S.still; }, begin, pace, frame, event, draw, hud, retell, mark: mark_, get cut() { return !!S.hold; } };
})();
