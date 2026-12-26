'use strict';
/* ==================================================================
   狙われている時と追っている時の画面。輪、大きな言葉、音、初めての時の案内
   決まりごとは hunt.js と juke.js。ここは w.rush を読んで見せるだけ
   회피と급가속のボタン、前から見るカメラ、반격の時間は、人どうしの戦い(faceoff)だけにある
   ================================================================== */
const RUSH = (() => {
const dive_ = () => '급가속';
const S = { cut: null, word: null, hold: null, ring: null, gone: null, ploy: null, box: null, still: 0, fo: 0, beat: 0, jump: null, why: null, was: '', tone: null, tell: 0, slow: 1, tune: {} };
const P = JUKE.PLAN, THEIRS = () => RED;

/* ---------- ボタン ---------- */
{
  const b = document.createElement('button'); b.id = 'dodge'; b.innerHTML = '회피<small></small>'; $('pad').insertBefore(b, $('msl')); PADS.push('dodge');      // 見た目は index.html の #dodge
  b.addEventListener('pointerdown', e => { grab(b, e); b.classList.add('hit'); push(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => b.classList.remove('hit')); }
/* 집중。たまった分だけ、輪の上を弧が回る。満ちたら黄色く光る */
{
  const b = document.createElement('button'); b.id = 'focus'; b.textContent = '급가속'; $('pad').insertBefore(b, $('msl')); PADS.push('focus'); b.addEventListener('pointerdown', e => { e.preventDefault(); sink(); }); }
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || mode !== 'fight' || paused || RU.pick || !fight?.rush || !faceoff(fight)) return; if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyE' && !mates().length) { if (sink()) { e.preventDefault(); e.stopImmediatePropagation(); } } }, true);
function sink() { return mode === 'fight' && !paused && !RU.pick && !(KC.on && KC.K.full) && JUKE.dive(fight); }
/* Shift と G。input.js の G(フレア)より先に受け取る */
addEventListener('keydown', e => { if (!/^(Shift(Left|Right)|KeyG)$/.test(e.code) || mode !== 'fight' || !fight?.rush || !faceoff(fight) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || RU.pick) return; if (paused) return pause(false); if (touch) { touch = false; $('pad').hidden = true; } push(); }, true);
function push() { const w = fight; if (mode !== 'fight' || paused || !w?.rush || w.over || KC.K.full && KC.on || RU.pick) return; JUKE.ask(w); if (S.hold) S.hold.done = 1; }
/* ボタンの見た目。変わった時だけ書き換える */
function button(w) {
  const X = w.rush, A = X.atk, q = inbound(w, w.me), live = A && (A.st === 'wind' || A.st === 'fire'), go = live && A.left <= JUKE.early(w) && A.left >= -JUKE.LATE || q && q.eta < 1 && q.eta > .12, k = (go ? 'go ' : X.cool > .05 || w.me.juke ? 'wait ' : '') + (S.hold ? 'call' : ''), n = w.me.msl ? w.me.flares : -1, key = k + n; if (key === S.was) return; S.was = key; const b = $('dodge'), hit = b.classList.contains('hit'); b.className = k + (hit ? ' hit' : ''); b.lastChild.textContent = n < 0 ? '' : `FLR ${n}`;
}

/* ---------- 始まりと終わり ---------- */
function begin(w) {
  document.body.classList.remove('rushcut'); S.cut = S.word = S.hold = S.ring = S.gone = S.ploy = null; S.was = ''; S.still = 0; S.jump = S.why = null; hush(); const ok = !w.drill && w.duty?.kind !== 'shadow'; document.body.classList.toggle('rushing', ok && faceoff(w)); document.body.classList.toggle('lesson', !!w.drill); GRIP.drop(); if (ok) { JUKE.on(w, faceoff(w) ? { calm: !w.net.film } : { calm: calm.matches, ...HANDS.rules() }); ambush(w); }
}
const first = () => !RUNLOG.learn.turn, learned = () => { RUNLOG.learn.turn = RUNLOG.juke = 1; saveRun(); };      // 決まりが変わったので、前から遊んでいる人にも1度だけ見せる
RUNLOG.juke = RUNLOG.dive = 0; try { const d = JSON.parse(localStorage.getItem('dogfight-run') || '{}'); if (d.juke) RUNLOG.juke = 1; if (d.dive) RUNLOG.dive = 1; } catch {}

/* ---------- 時間の進み ---------- */
/* 今の時間の速さ。null なら口を出さない */
function pace(dt) {
  const w = fight, X = w.rush; if (!X || KC.on) return null; const H = S.hold; if (H) { H.t += dt; if (H.done || H.t > 6) { S.hold = null; if (!H.done) learned(); } else return .02; }
  const C = S.cut, V = X.atk && X.atk.o.pup; if (!C && V && V.D && V.u > 0 && !calm.matches && !(X.ask > 0)) return lerp(1, .5, smooth((V.u - .16) / .14) * (1 - smooth((V.u - .62) / .18))) * lerp(1, .8, S.fo);      // 急に止まった相手が頭上を越える間は、何が起きたか見えるように少し遅くする
  if (!C) return X.ask > 0 && !calm.matches && JUKE.ripe(w) ? .3 : S.fo > .02 && !RU.pick && $('moves').hidden ? lerp(1, .8, S.fo) : null; const T = C.T = w.now + lag - C.t0; if (calm.matches || T > .72) { S.cut = null; return null; }
  return S.slow = T < .012 ? .5 : T < P.cut ? .22 : lerp(.34, 1, smooth((T - P.cut) / .42));
}
/* 毎フレーム、進めた後に呼ぶ */
function frame(dt) {
  const w = fight, X = w.rush; if (!X) return; { const F = H / 2 / Math.tan(camera.fov * PI / 360), x = Math.max(CX, W - CX) / F, y = Math.max(CY, H - CY) / F; X.eye = { p: view.pos, f: view.fwd, a: Math.atan(Math.hypot(x, y)) }; }
  { const A = X.atk, on = A && A.st !== 'come' || S.gone || X.turn && X.turn.left > X.turn.T - .3 ? 1 : 0; S.still += clamp(on - S.still, -dt * 1.6, dt * 3.5); }      // 狙われている間は、相手の方へ振ったり寄ったりせず、自分の機体を真ん中に置く
  S.fo = clamp(S.fo + (X.fo > 0 ? dt / .20 : -dt / .5), 0, 1); { const on = X.keep.fo >= 100 && !(X.fo > 0) && w.me.alive && !w.over && !w.cleared && !w.rt?.hush; if (on !== S.primed) { S.primed = on; document.body.classList.toggle('primed', on); } } if (X.fo > 0 && (S.beat -= dt) <= 0) { S.beat = .92; thump(); } if (S.jump && !S.jump.t && ((S.jump.w += dt) < .06 || RU.pops.some(p => p.big && p.t < POP - .3))) ; else if (S.jump) { const a = S.jump.t; S.jump.t += dt; if (a <= 0 && S.jump.t > 0) { stinger('rank', .5); try { navigator.vibrate?.(18); } catch {} } if (S.jump.t > .62) S.jump = null; } if (touch) { const k = Math.round(X.keep.fo); if (k !== S.fill) { S.fill = k; $('focus').style.setProperty('--k', k); } } if (S.why && (S.why.t += dt) > 1.1) S.why = null;
  if (S.word && (S.word.t += dt) > S.word.life) S.word = null; if (S.gone && (S.gone.t += dt) > .35) S.gone = null; const A = X.atk, live = A && (A.st === 'wind' || A.st === 'fire') && w.me.alive && !w.over;
  if (S.hold) { const k = keys(); if (Math.hypot(k.x, k.y) > .55 || w.me.move) { S.hold.done = 1; learned(); } }
  if (live && !S.hold && A.st === 'wind' && A.left <= Math.min(1.35, A.T - .15) && (first() && !S.taught || w.run && RUNLOG.runs < 3 && X.keep.skip >= 2 && !S.again) && !faceoff(w) && !w.me.move && JUKE.sway(w.me) < .4) { S.hold = { t: 0 }; if (S.taught || !first()) S.again = 1; S.taught = 1; }      // 輪が閉じる前に止めて、手で進路を変えさせる
  if (S.ploy && (S.ploy.t += dt) > 1.9) S.ploy = null;
  if (A || X.turn || S.cut || X.hunter || inbound(w, w.me)) { const id = X.hunter && !touch && prefs.tips && !w.me.move && HUNT.BOOK[X.hunter.shape] || ''; if (hint.id !== id) setHint(id); hint.t = .4; hint.jobs = null; }      // 後ろに付かれている間は、その形の定石だけを、番号の帯に光らせる(触る時は、自分の機体の下に出る形の名前と、一覧の言葉で選ぶ)
  sing(live && !S.hold ? 1 - clamp(A.left / A.T, 0, 1) : -1, dt); if (touch && faceoff(w)) button(w); if (S.tell > 0 && (S.tell -= dt) <= 0) S.tell = 0;
}

/* ---------- 出来事 ---------- */
const TRICKS = { brake: '급제동', slash: '급강하', twin: '협공', two: '두 발', read: '간파' };
function event(e) {
  const w = fight, me = w.me, X = w.rush;
  if (e.what === 'six') { word('CHECK SIX', '#fff', .95, 1, REDD); stinger('six', .55); voice('ctl', 'c6', { pri: 3, ttl: .9 }); if (TALK) { TALK.tail = (ac?.currentTime || 0) + 9; TALK.tailT = 0; } shot(420, .10, .9); shot(300, .22, .8); try { navigator.vibrate?.(30); } catch {} return; }
  if (e.what === 'trick') { word(TRICKS[e.id], '#fff', .95, 1, REDD); stinger('six', .55); shot(420, .10, .9); try { navigator.vibrate?.(30); } catch {} return; }      // エースの決まり手
  if (e.what === 'again') { word('하나 더', '#fff', .6, 1, REDD); shot(420, .10, .9); try { navigator.vibrate?.(20); } catch {} return; }
  if (e.what === 'turn') { stinger('back', .45); return; }
  if (e.what === 'fire') { try { navigator.vibrate?.(20); } catch {} return; }
  if (e.what === 'gone') { S.gone = { t: 0, r: S.ring?.r || 0 }; return; }
  if (e.what === 'quick') { shot(900, .28, .55); if (e.late === false) word('조금 빨랐습니다', '#fff', .8, 0); else if (e.late) word('조금 늦었습니다', '#fff', .8, 0); return; }
  if (e.what === 'flare') return void shot(900, .28, .5);
  if (e.what === 'out') { if (me.lit_ === 0) say('불이 꺼졌습니다', '#bff5cf', 2); return; }
  if (e.what === 'great') {
    STAT('dodge');
    S.gone = { t: 0, r: S.ring?.r || 0 }; S.hold = null; const J = me.juke; if (!calm.matches && !X.calm && J) { S.cut = { J, o: e.o, m: e.m, how: e.how, t0: J.now, T: 0, side: J.s }; post.cut(); trailT = 0; trails[me.slot] = []; document.body.classList.add('rushcut'); } word('완벽 회피', '#fff', calm.matches ? 1 : 1.15, 2); stinger('slow', .6); hush(); bus.duck = .8; whizz(e); try { navigator.vibrate?.([30, 40, 50]); } catch {}
    if (e.o) { S.after = first() ? 1 : 0; learned(); } return;
  }
  if (e.what === 'slip') { STAT('dodge'); word('빗나갔습니다', INK, .9, 0); shot(1200, .14, .5); try { navigator.vibrate?.(14); } catch {} return; }
  if (e.what === 'ploy') { S.ploy = { o: e.o, id: e.id, t: 0 }; return; }      // 追っている相手が、名前のある機動を始めた
  if (e.what === 'book') { S.why = { s: '정석', t: 0 }; shot(1900, .07, .4); return; }
  if (e.what === 'over') { word('적이 앞으로 나갔습니다', INK, 1.2, 0); stinger('back', .5); flyby(e.o, .8); try { navigator.vibrate?.([14, 30, 20]); } catch {} return; }
  if (e.what === 'shaken') { word('떨쳐냈습니다', INK, 1, 0); shot(900, .16, .5); return; }
  if (e.what === 'done') return void word('적이 물러났습니다', INK, 1, 0);
  if (e.what === 'near') { S.why = { s: '간발의 차', t: 0 }; shot(1200, .10, .4); return; }
  if (e.what === 'rank') { if (e.up) S.jump = { t: 0, w: 0 }; return; }      // 大きな字が出ている間は待ち、それが抜けてから跳ねる
  if (e.what === 'full') { shot(1900, .18, .5); shot(2500, .26, .4); if (w.run && !RUNLOG.learn.slow) return; return say(`${dive_(w)}${faceoff(w) ? '이' : '가'} 찼습니다. ${touch ? '' : 'Enter를 '}누르면 ${faceoff(w) ? '내 기체가 빨라집니다' : '적이 느려집니다'}`, GOLD, RUNLOG.dive ? 1.6 : 3.4); }
  if (e.what === 'dive') { word(dive_(w), '#fff', .75, 1); stinger('slow', .7); S.beat = .5; bus.duck = 1; RUNLOG.dive = 1; note = null; try { navigator.vibrate?.([20, 30, 60]); } catch {} return; }
  if (e.what === 'rise') { stinger('back', .5); return; }
  if (e.what === 'end') { S.after = 0; if (e.got) word('반격 성공', GOLD, 1.1, 1); return; }
}
const word = (s, c, life, kind, d) => { S.word = { s, c, d, life, kind, t: 0 }; };

/* ---------- 音 ---------- */
/* 狙われている間の音。輪が閉じるほど高くなるので、耳でも間合いが分かる */
function sing(k) {
  if (!ac || !prefs.loud) return; if (!S.tone) { if (k < 0) return; const o = ac.createOscillator(), q = ac.createOscillator(), v = gain(0, bus.all), m = gain(.5, v); o.type = 'triangle'; q.type = 'square'; q.frequency.value = 11; q.connect(gain(.5, m.gain)); o.connect(m); o.start(); q.start(); S.tone = { o, q, v }; }
  const T = S.tone; set(T.v.gain, k < 0 ? 0 : .10 + .12 * k, .02); if (k >= 0) { set(T.o.frequency, 260 * 3.1 ** k, .02); set(T.q.frequency, 9 + 13 * k, .03); }
}
/* 집중の間の鼓動 */
function thump() { if (!ac || !prefs.loud) return; for (const [d, v] of [[0, .55], [.17, .38]]) { const t = ac.currentTime + d, o = ac.createOscillator(), q = gain(0, bus.low); o.frequency.setValueAtTime(74, t); o.frequency.exponentialRampToValueAtTime(40, t + .13); q.gain.setValueAtTime(.001, t); q.gain.exponentialRampToValueAtTime(v, t + .012); q.gain.exponentialRampToValueAtTime(.001, t + .20); o.connect(q); o.start(t); o.stop(t + .22); o.onended = () => q.disconnect(); } }
const hush = () => { if (S.tone && ac) set(S.tone.v.gain, 0, .01); };
/* 避けた瞬間のひねりと、頭上を抜けていく音 */
function whizz(e) {
  if (!ac || !prefs.loud) return; shot(600, .5, 1.1); shot(2600, .16, .5); const c = e.o && sndClip(sndEng(e.o.type), 'pass'); if (!c || calm.matches) return; e.o.by_ = ac.currentTime + 4; const s = ac.createBufferSource(), v = gain(1.15, bus.fx), at = P.pass / .22, k = .86; s.buffer = c.buf; s.playbackRate.value = k; s.connect(v); s.start(ac.currentTime + Math.max(0, at - c.at / k), c.a + Math.max(0, c.at - at * k)); s.onended = () => v.disconnect();
}

/* 脇を抜けて前へ出ていく相手の音。at 秒後に、いちばん近くなる */
function flyby(o, at) { if (!ac || !prefs.loud || calm.matches) return; const c = sndClip(sndEng(o.type), 'pass'); if (!c) return; o.by_ = ac.currentTime + 4; const s = ac.createBufferSource(), v = gain(.9, bus.fx), k = .9; s.buffer = c.buf; s.playbackRate.value = k; s.connect(v); s.start(ac.currentTime + Math.max(0, at - c.at / k), c.a + Math.max(0, c.at - at * k)); s.onended = () => v.disconnect(); }

/* ---------- カメラ ---------- */
/* 自分の少し前から振り返る。横転する自分、その後ろで大きくなる相手、頭上を抜ける瞬間まで。終わったら、いつもの後ろの視点へ戻す */
function look(dt) {
  const C = S.cut; if (!C || KC.on) return false; const w = fight, me = w.me, J = C.J, T = C.T; if (T >= P.cut || !me.alive) { if (!C.back) { C.back = 1; home(J); } return false; }
  const tall = H > W, k = J.size, s = clamp(T / P.cut, 0, 1), a = C.a || (C.a = norm(mad(J.a, UP, -J.a[1] * .75))), u = flat(UP, a), r = cross(a, u), q = C.side, O = me.juke === J ? mad(J.C, J.f, J.V * lag) : vis(me).pos, V = vis(me).pos, t = S.tune, e = 1 - (1 - s) ** 2;
  const Q = C.m ? C.m.pos : vis(C.o).pos, near = smooth((T - .10) / .10) * (tall ? .32 : .44), wide = tall ? 1 : 1.5;      // 相手が近づくにつれて、少しずつそちらを見上げる
  const p = add(O, add(mul(a, lerp(t.d0 ?? 20, t.d1 ?? 15.5, e) * k), add(mul(r, q * lerp(t.x0 ?? 3.4, t.x1 ?? 1.6, e) * k * wide), mul(u, lerp(t.y0 ?? -5.2, t.y1 ?? -4.2, e) * k)))), floor = groundAt(p[0], p[2]) + 3; if (p[1] < floor) p[1] = floor;
  const at = add(add(mul(O, .5), mul(V, .5)), mul(u, (t.up ?? 1.8) * k)), f = norm(add(mul(norm(sub(at, p)), 1 - near), mul(norm(sub(Q, p)), near))), tilt = (t.tilt ?? .16) * q; cam.pit = cam.zoom = 0; CX = W / 2; CY = H * (tall ? .5 : .5); view.shake = Math.max(0, view.shake - dt * 2.4); if (T > P.pass - .012 && !C.shook) { C.shook = 1; view.shake = 1; }
  view.f = f; view.look = 0; if (post?.hole) post.hole.set(O[0], O[1], O[2], 70); aimCamera(p, f, spin(flat(u, f), f, tilt), tall ? t.fov ?? 80 : t.fovW ?? 62, true); return true;
}
function home(J) { document.body.classList.remove('rushcut'); const me = fight.me, L = me.p.len; if (post?.hole) post.hole.w = 0; view.f = J.how === 'flip' ? J.f1 : J.f; view.u = J.u; me.cu = J.u; view.d = 1.25 * L; view.h = .22 * L; view.fov = wideFov(74); view.shake = .5; cam.zoom = 0; cam.nod = 0; post.cut(); trailT = 0; stinger('back', .45); }

/* よけたミサイル。燃え尽きた後でも、目の前を抜ける間だけは炎と煙を引かせて、どこを通ったか分かるようにする(fx.begin の後に呼ぶ) */
/* 仕上げの絵に渡す値:自分の機体までの奥行きと、相手の場所 */
function tint() {
  if (S.fo <= 0) return; const F = post.look.uFo.value, me = fight.me, f = focal(); F.y = cam.pit ? 0 : spot(vis(me).pos).z + me.p.len * .72; F.z = 1.2; F.w = H / f; const L = [...fight.them, ...fight.wards].filter(o => o.team && !o.sunk && (o.alive || o.wreck)).map(o => ({ o, p: spot(vis(o).pos) })).filter(q => q.p.z > 4).sort((a, b) => a.p.z - b.p.z);
  post.look.uHot.value.forEach((v, i) => { const q = L[i]; if (!q) return void v.set(0, 0, 0, 0); const R = Math.max(q.o.p.len, q.o.p.b) * .60 * (vis(q.o).k || 1) * f / q.p.z; v.set(q.p.x / W, 1 - q.p.y / H, Math.max(R, 5) / H, q.p.z); });
}
function trail() {
  tint();
  const C = S.cut, m = C && C.m; if (!m || C.T > .60 || !m.track.length) return; const L = m.track, end = m.t, p = mad(m.pos, m.v, lag), d = norm(m.v); let next = mad(p, d, -1.6);
  for (let i = L.length - 1; i >= 0; i--) { const q = L[i], old = end - q[3]; if (old > .34) break; if (old < .004) continue; const k = 1 - old / .34; fx.streak(q, next, .34 + old * 5.5, 2, [1, .99, .97], .92 * k); next = q; }
  const a = mad(p, d, -1.5); fx.streak(a, mad(a, d, -9), .46, 1, [1, .66, .28], 1); fx.puff(a, .95, 0, 0, [1, .58, .22], .9, 1, 1);
}

/* ---------- 画面に描く ---------- */
const stacked = () => touch && H > W && !!fight.me.msl, midX = () => stacked() ? W * .33 : W / 2;      // 縦の画面でボタンが3段に積まれる時は、言葉をその左の空いた所に置く
const spotY = () => H > W ? H * .628 : H < 480 ? H * .80 : H * .765;
/* 前から見ている間は、言葉のほかは何も出さない */
function hud() { if (S.hold && !(S.cut && S.cut.T < P.cut)) { teach(); ring(fight, fight.rush); } else drawWord(); }
const cutting = () => !!(S.cut && S.cut.T < P.cut && !KC.on);
function draw() {
  const w = fight, X = w.rush; if (!X || !w.me.alive || w.over) return; ring(w, X); if (prefs.hud) moodBoard(w, X); drawWord(); if (X.turn) counter(X.turn);
}
function ring(w, X) {
  S.box = null;   const A = X.atk, T_ = X.hunter, live = A && (A.st === 'wind' || A.st === 'fire'), q = live ? null : inbound(w, w.me), msl = q && q.eta < 2.6; S.ring = null; if (!live && !msl && !S.gone && !T_) return; const pit = inside(), p = pit ? { x: CX, y: CY, z: 12, on: true } : spot(vis(w.me).pos); if (!p.on) return;
  const r1 = pit ? Math.min(W, H) * .15 : clamp(w.me.p.b * .42 * focal() / p.z, 36, 74), span_ = clamp(Math.min(W / 2 - r1 - 16, H * .30), 84, 170), left = live ? A.left : msl ? q.eta - .55 : 0, all_ = live ? A.T : 2.05, k = clamp(left / all_, 0, 1), r = live || msl ? r1 + span_ * k : S.gone ? S.gone.r + 40 * S.gone.t : 0, fade = S.gone && !live && !msl ? 1 - S.gone.t / .35 : left < 0 ? clamp(1 + left / .3, 0, 1) : 1, duel = !X.hunt, early = duel ? JUKE.early(w) : Math.min(1.5, A?.T || 1.5), late = duel ? 0 : .6, ok = live && !duel && (JUKE.sway(w.me) > .42 || HUNT.evading(w.me) || T_ && T_.sway > .55), hot = live ? !ok && A.left <= early && A.left >= (duel ? -9 : late) : msl && q.eta < 1;      // 追う側が主役の時は、撃たれる 1.5〜0.6 秒前に手を動かせば間に合う
  if (T_ && !S.hold) tailed(w, T_, p, r1, pit, live || msl ? clamp((r - r1 - 48) / 24, 0, 1) : 1); if (!live && !msl && !S.gone) return;
  if (live || msl) S.ring = { r, x: p.x, y: p.y }; const col = ok ? INK : hot ? GOLD : THEIRS(), shade = 'rgba(4,14,32,.42)', zone = r1 + span_ * clamp((live ? early : .45) / all_, 0, 1), r0 = r1 + span_ * clamp((live ? late : 0) / all_, 0, 1); g.globalAlpha = fade; g.lineCap = 'butt';
  if (live || msl) { g.fillStyle = hot ? 'rgba(255,200,58,.20)' : 'rgba(242,255,244,.06)'; g.beginPath(); g.arc(p.x, p.y, zone, 0, 7); g.arc(p.x, p.y, r0, 7, 0, true); g.fill(); arcAt(p.x, p.y, r1, 0, 6.3, 3.2, shade); arcAt(p.x, p.y, r1, 0, 6.3, 1.3, INK); arcAt(p.x, p.y, zone, 0, 6.3, 1, 'rgba(242,255,244,.5)'); }
  const wide = hot ? 5 : 3, turn = calm.matches ? 0 : k * .9; for (const [w2, c] of [[wide + 4, shade], [wide, col]]) for (let i = 0; i < 4; i++) { const m = PI / 4 + i * PI / 2 + turn, h = .60; arcAt(p.x, p.y, r, m - h, m + h, w2, c); }
  for (let i = 0; i < 4; i++) { const m = PI / 4 + i * PI / 2 + turn, x = p.x + Math.cos(m) * (r - wide / 2), y = p.y + Math.sin(m) * (r - wide / 2); g.save(); g.translate(x, y); g.rotate(m); g.fillStyle = col; g.beginPath(); g.moveTo(1, -5); g.lineTo(-8, 0); g.lineTo(1, 5); g.closePath(); g.fill(); g.restore(); }
  if (live && !pit && !S.hold && !(T_ && T_.o === A.o)) { const s = spot(vis(A.o).pos), a = s.on && s.x > 0 && s.x < W && s.y > 0 && s.y < H ? Math.atan2(s.y - p.y, s.x - p.x) : Math.atan2(-s.vy, s.vx), R = r1 + span_ + 16; g.save(); g.translate(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R); g.rotate(a + PI); g.fillStyle = THEIRS(); g.strokeStyle = shade; g.lineWidth = 3; g.beginPath(); g.moveTo(13, 0); g.lineTo(-8, -12); g.lineTo(-3, 0); g.lineTo(-8, 12); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  g.globalAlpha = 1;
}
/* 後ろに付かれている間。どんな付かれ方かと、距離と、相手の粘りを、自分の機体のすぐ下に出す。言葉は、機動の一覧に添えた「いつ使うか」と同じ */
const SHAPES = { fast: '빨리 덮침', slow: '내가 느림', near: '바짝 붙음', far: '멀리서 겨눔' };
function tailed(w, T, p, r1, pit, a) {      // a: 閉じてくる輪が字に掛かる間は薄くする
  if (S.word && S.word.kind || a <= 0) return;      // 大きな字と同じ所なので、消えるまで待つ
  g.globalAlpha = a;  const slim = slimW(), z = slim || H < 480 ? 14 : 16, x = clamp(p.x, 90, W - 90), y = Math.min(p.y + r1 + (pit ? 60 : 30), H * (H > W ? .70 : .80)), k = clamp(T.grip / T.top, 0, 1), bw = 92; g.save(); g.translate(x, y - z - 9); g.fillStyle = THEIRS(); g.strokeStyle = 'rgba(4,14,32,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -7); g.lineTo(9, 5); g.lineTo(0, 1); g.lineTo(-9, 5); g.closePath(); g.stroke(); g.fill(); g.restore();
  text(`${SHAPES[T.shape] || SHAPES.far}  ${U.dist(T.r || 0)}`, x, y, z, { f: KR, w: 700, c: '#ffd0d4' }); S.box = [x - 66, y - z - 18, x + 66, y + z * 1.2]; board_(x - bw / 2 - 1, x + bw / 2 + 1, y + z * .95, 5, DIM); board_(x - bw * k / 2, x + bw * k / 2, y + z * .95, 3, THEIRS()); g.globalAlpha = 1;
}
function drawWord() {
  const q = S.word; if (!q) return; const slim = slimW(), low = H < 480, shot_ = q.kind === 2 && !calm.matches, x = shot_ ? W > H ? W * .25 : W / 2 : midX(), y = shot_ ? H * (H > W ? .87 : .82) : spotY(), a = clamp(Math.min(q.t / .05, (q.life - q.t) / .22), 0, 1), pop_ = calm.matches ? 1 : 1 + .28 * (1 - smooth(q.t / .12)), size = (q.kind === 0 ? slim ? 15 : 18 : q.kind === 2 ? slim ? 46 : low ? 42 : 66 : slim ? 42 : low ? 38 : 60) * pop_; { const hw = q.kind ? size * q.s.length * (/[가-힣]/.test(q.s) ? .5 : .28) + 8 : size * q.s.length * .48 + 16; S.box = [x - hw, y - size * .7, x + hw, y + size * .7]; } g.globalAlpha = a; if (q.kind === 0) plate(q.s, x, y, size); else big(q.s, x, y, size, { c: q.c, d: q.d, w: !shot_ && stacked() ? W * .60 : W - 36 }); g.globalAlpha = 1;
}
/* 前へ飛び出した相手。速さや距離の数字の代わりに、縮んでくる枠で目を引く */
function mark_(o) { const v = vis(o), p = v.pos && spot(v.pos); if (!p || !p.on) return; const X = fight.rush, T = S.cut ? S.cut.T : .8, z = clamp(wingOf(o) * .7 * focal() / p.z, 14, 120) + 70 * (1 - smooth((T - P.cut) / .35)); corners(p.x, p.y, z, z * .45, 4, 'rgba(4,14,32,.4)'); corners(p.x, p.y, z, z * .45, 2, X.turn && X.turn.o === o ? GOLD : THEIRS()); }
/* 반격の残り時間 */
function counter(T) {
  if (S.word && S.word.kind || !T.o.alive || S.hold) return; const y = spotY(), slim = slimW(), low = H < 480, k = clamp(T.left / T.T, 0, 1), bw = slim ? 150 : low ? 160 : 230, z = slim ? 34 : low ? 31 : 44; const cx = midX(); big('반격', cx, y - z * .36, z); const x = cx - bw / 2, by = y + z * .22; board_(x - 1, x + bw + 1, by, 5, DIM); if (k > 0) board_(x + bw * (1 - k) / 2, x + bw * (1 + k) / 2, by, 3, k < .25 ? GOLD : INK);
  if (S.after && T.left < T.T + .5) plate('적이 앞으로 나갔습니다. 지금 쏘세요', W / 2, slim ? 150 : low ? 74 : 92, slim ? 16 : 19, { c: GOLD });
}
/* 기세の段と倍率。右上のボタンの下に小さく出す。段が上がった時だけ、少し大きくなって戻る。집중のたまり具合は、触る時はボタンの輪に、キーボードの時はここに出す */
const TONE = ['#c9d6cc', '#f2fff4', '#7cc4ff', GOLD, '#ff6a4c'];
function moodBoard(w, X) {
  if (faceoff(w)) return netMood(X); if (PIP.P.o || view.open > .5 || slimW() && w.duty && !w.run && note && w.t < 9) return; const K = X.keep, slim = slimW(), low = H < 480, r = K.rank, x1 = W - SR - (slim ? 14 : low ? 118 : 26), y = low ? 30 : slim ? 60 : 78, bw = slim || low ? 62 : 92, lo = r ? JUKE.STEPS[r - 1] : 0, hi = r < 4 ? JUKE.STEPS[r] : 100, k = clamp((K.mo - lo) / (hi - lo), 0, 1), J = S.jump, u = J ? J.t : 9, q = calm.matches || !J || u <= 0 ? 1 : 1 + .8 * (u < .10 ? u / .10 : 1 - smooth((u - .30) / .30)), z = slim || low ? 21 : 27;
  text(JUKE.RANK[r], x1, y, z * q, { a: 'right', b: 1, c: TONE[r] }); if (w.run && r && q < 1.2) text(`×${JUKE.TIMES[r]}`, x1 - z - 2, y + .5, z * .72, { a: 'right' }); const y1 = y + z * .5 + 5; board_(x1 - bw - 1, x1 + 1, y1, 4.5, DIM); if (k > .02) board_(x1 - bw * k, x1, y1, 2.5, TONE[r]);
  if (S.why) { g.globalAlpha = clamp((1.1 - S.why.t) / .3, 0, 1); text(S.why.s, x1, y1 + 16, 12, { a: 'right', f: KR }); g.globalAlpha = 1; }
}
/* 人どうしの戦いでは、기세は出さず、집중のたまり具合だけを出す(触る時はボタンの中にある) */
function netMood(X) { if (touch) return; const K = X.keep, low = H < 480, x1 = W - SR - (low ? 178 : 26), y = low ? 30 : 92, bw = 150, full = S.primed; board_(x1 - bw - 1, x1 + 1, y, 4.5, DIM); if (K.fo > 1) board_(x1 - bw * K.fo / 100, x1, y, 2.5, X.fo > 0 ? '#fff' : full ? GOLD : '#58c8ff'); text('급가속', x1 - bw - 8, y, 13, { a: 'right', f: KR, c: full ? GOLD : INK }); if (full) plate('Enter 급가속', x1, y + 22, 15, { a: 'right', c: GOLD }); }
/* 初めて狙われた時。時間を止めて、押す物を教える */
function teach() {
  const slim = slimW(), tall = H > W, low = !tall && H < 480, R = S.ring, room = R ? R.x - R.r : W * .3, side = !tall && !low && room > 400, x = side ? Math.max(room / 2, 200) : W / 2, y = tall ? Math.max(60, Math.min(H * .1, (R ? R.y - R.r : 999) - 96)) : low ? 26 : side ? H * .34 : 58, w = side ? room - 40 : W - 36, k = smooth(S.hold.t / .2); g.fillStyle = `rgba(4,16,52,${.46 * k})`; g.fillRect(0, 0, W, H);
  const why = '적이 뒤에서 겨누고 있습니다', how = touch ? '고리가 닫히기 전에 왼쪽 엄지를 옆으로 끝까지 미세요' : '고리가 닫히기 전에 방향키로 끝까지 꺾으세요'; big('옆으로 세게 꺾으세요', x, y, slim ? 38 : low ? 28 : side ? 44 : 40, { c: GOLD, w });
  if (low) return plate(`${why}. ${how}`, x, y + 31, W < 720 ? 12.5 : 13.5); plate(why, x, y + (slim ? 40 : 46), slim ? 14.5 : 17); plate(how, x, y + (slim ? 71 : 82), slim ? 14 : 17, { c: GOLD });
}
/* 上の知らせの文を、回避のある戦いに合わせる(hud.js から) */
function retell(m, q) { if (q && faceoff(fight)) m[0] = `미사일! ${clockOf(fight.me, q.dir)}시 방향`; else if (S.after || fight.me.juke || /조준 중/.test(m[0]) || (A => A && A.own && A.st !== 'come')(fight.rush.atk)) m[0] = ''; }

return { S, get still() { return S.still; }, get focus() { return smooth(S.fo); }, get dull() { return S.fo > 0 ? .055 ** smooth(S.fo) : 1; }, sink, begin, pace, frame, event, cam: look, trail, draw, hud, retell, push, mark: mark_, get cut() { return cutting() || !!S.hold; }, get close() { return !!S.cut; } };
})();
