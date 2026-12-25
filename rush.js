'use strict';
/* ==================================================================
   회피と반격の画面。ボタン、狙われている輪、時間の進み、前から見るカメラ、大きな言葉、音、初めての時の案内
   決まりごとは juke.js。ここは w.rush を読んで見せるだけで、押された時に JUKE.ask() を呼ぶ
   ================================================================== */
const RUSH = (() => {
const S = { cut: null, word: null, hold: null, ring: null, gone: null, still: 0, fo: 0, beat: 0, jump: null, why: null, was: '', tone: null, tell: 0, slow: 1, tune: {} };
const P = JUKE.PLAN, THEIRS = () => RED;

/* ---------- ボタン ---------- */
{
  const b = document.createElement('button'); b.id = 'dodge'; b.innerHTML = '회피<small></small>'; $('pad').insertBefore(b, $('msl')); PADS.push('dodge');      // 見た目は index.html の #dodge
  b.addEventListener('pointerdown', e => { grab(b, e); b.classList.add('hit'); push(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => b.classList.remove('hit')); }
/* 집중。미사일の上にいつもあり、たまるほど下から満ちる。満ちたら黄色く光る。その分、기동と표적は上へ置く */
{ const css = document.createElement('style'); css.textContent = `#pad>#focus{right:12px;bottom:222px;width:112px;height:64px;font-size:27px!important;--k:0%}#pad>#focus::before{background:linear-gradient(0deg,#2b8fe6 var(--k),var(--shade) 0)}#pad.bare>#focus{bottom:148px}.primed #pad>#focus{color:#000!important;animation:focus_ .7s infinite alternate}.primed #pad>#focus::before{background:var(--sun)}@keyframes focus_{from{filter:drop-shadow(0 0 3px var(--sun))}to{filter:drop-shadow(0 0 20px var(--sun))}}
body:not(.rushing) #focus{display:none}.rushing #pad>#move{bottom:296px}.rushing #pad>#swap{bottom:352px}.rushing #pad.bare>#move{bottom:222px}.rushing #pad.bare>#swap{bottom:278px}
@media (max-height:480px) and (orientation:landscape){#pad>#focus,#pad.bare>#focus{right:124px;bottom:188px;width:94px;height:58px;font-size:24px!important}.rushing #pad>#move{bottom:222px}.rushing #pad.bare>#move{bottom:148px}.rushing #pad>#swap,.rushing #pad.bare>#swap{bottom:130px}}`; document.head.append(css);
  const b = document.createElement('button'); b.id = 'focus'; b.textContent = '집중'; $('pad').insertBefore(b, $('msl')); PADS.push('focus'); b.addEventListener('pointerdown', e => { e.preventDefault(); sink(); }); }
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || mode !== 'fight' || paused || RU.pick || !fight?.rush) return; if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyE' && !mates().length) { if (sink()) { e.preventDefault(); e.stopImmediatePropagation(); } } }, true);
function sink() { return mode === 'fight' && !paused && !RU.pick && !(KC.on && KC.K.full) && JUKE.dive(fight); }
/* Shift と G。input.js の G(フレア)より先に受け取る */
addEventListener('keydown', e => { if (!/^(Shift(Left|Right)|KeyG)$/.test(e.code) || mode !== 'fight' || !fight?.rush || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || RU.pick) return; if (paused) return pause(false); if (touch) { touch = false; $('pad').hidden = true; } push(); }, true);
function push() { const w = fight; if (mode !== 'fight' || paused || !w?.rush || w.over || KC.K.full && KC.on || RU.pick) return; JUKE.ask(w); if (S.hold) S.hold.done = 1; }
/* ボタンの見た目。変わった時だけ書き換える */
function button(w) {
  const X = w.rush, A = X.atk, q = inbound(w, w.me), live = A && (A.st === 'wind' || A.st === 'fire'), go = live && A.left <= JUKE.early(w) && A.left >= -JUKE.LATE || q && q.eta < 1 && q.eta > .12, k = (go ? 'go ' : X.cool > .05 || w.me.juke ? 'wait ' : '') + (S.hold ? 'call' : ''), n = w.me.msl ? w.me.flares : -1, key = k + n; if (key === S.was) return; S.was = key; const b = $('dodge'), hit = b.classList.contains('hit'); b.className = k + (hit ? ' hit' : ''); b.lastChild.textContent = n < 0 ? '' : `플레어 ${n}`;
}

/* ---------- 始まりと終わり ---------- */
function begin(w) {
  document.body.classList.remove('rushcut'); S.cut = S.word = S.hold = S.ring = S.gone = null; S.was = ''; S.still = 0; S.jump = S.why = null; hush(); const ok = !w.drill && w.duty?.kind !== 'shadow'; document.body.classList.toggle('rushing', ok); if (ok) { JUKE.on(w, faceoff(w) ? { calm: !w.net.film } : { calm: calm.matches, ...HANDS.rules() }); ambush(w); }
}
const first = () => !RUNLOG.juke, learned = () => { RUNLOG.juke = 1; saveRun(); };
RUNLOG.juke = RUNLOG.dive = 0; try { const d = JSON.parse(localStorage.getItem('dogfight-run') || '{}'); if (d.juke) RUNLOG.juke = 1; if (d.dive) RUNLOG.dive = 1; } catch {}

/* ---------- 時間の進み ---------- */
/* 今の時間の速さ。null なら口を出さない */
function pace(dt) {
  const w = fight, X = w.rush; if (!X || KC.on) return null; const H = S.hold; if (H) { H.t += dt; if (H.done || H.t > 6) { S.hold = null; if (!H.done) learned(); } else return .015; }
  const C = S.cut, V = X.atk && X.atk.o.pup; if (!C && V && V.D && V.u > 0 && !calm.matches && !(X.ask > 0)) return lerp(1, .5, smooth((V.u - .16) / .14) * (1 - smooth((V.u - .62) / .18))) * lerp(1, .8, S.fo);      // 急に止まった相手が頭上を越える間は、何が起きたか見えるように少し遅くする
  if (!C) return X.ask > 0 && !calm.matches && JUKE.ripe(w) ? .3 : S.fo > .02 && !RU.pick && $('moves').hidden ? lerp(1, .8, S.fo) : null; const T = C.T = w.now + lag - C.t0; if (calm.matches || T > .72) { S.cut = null; return null; }
  return S.slow = T < .012 ? .5 : T < P.cut ? .22 : lerp(.34, 1, smooth((T - P.cut) / .42));
}
/* 毎フレーム、進めた後に呼ぶ */
function frame(dt) {
  const w = fight, X = w.rush; if (!X) return; { const F = H / 2 / Math.tan(camera.fov * PI / 360), x = Math.max(CX, W - CX) / F, y = Math.max(CY, H - CY) / F; X.eye = { p: view.pos, f: view.fwd, a: Math.atan(Math.hypot(x, y)) }; }
  { const A = X.atk, on = A && A.st !== 'come' || S.gone || X.turn && X.turn.left > X.turn.T - .3 ? 1 : 0; S.still += clamp(on - S.still, -dt * 1.6, dt * 3.5); }      // 狙われている間は、相手の方へ振ったり寄ったりせず、自分の機体を真ん中に置く
  S.fo = clamp(S.fo + (X.fo > 0 ? dt / .20 : -dt / .5), 0, 1); { const on = X.keep.fo >= 100 && !(X.fo > 0) && w.me.alive && !w.over && !w.cleared && !w.rt?.hush; if (on !== S.primed) { S.primed = on; document.body.classList.toggle('primed', on); } } if (X.fo > 0 && (S.beat -= dt) <= 0) { S.beat = .92; thump(); } if (S.jump && !S.jump.t && ((S.jump.w += dt) < .06 || RU.pops.some(p => p.big && p.t < POP - .3))) ; else if (S.jump) { const a = S.jump.t; S.jump.t += dt; if (a <= 0 && S.jump.t > 0) { stinger('rank', .5); try { navigator.vibrate?.(18); } catch {} } if (S.jump.t > .62) S.jump = null; } if (touch) { const k = Math.round(X.keep.fo); if (k !== S.fill) { S.fill = k; $('focus').style.setProperty('--k', k + '%'); } } if (S.why && (S.why.t += dt) > 1.1) S.why = null;
  if (S.word && (S.word.t += dt) > S.word.life) S.word = null; if (S.gone && (S.gone.t += dt) > .35) S.gone = null; const A = X.atk, live = A && (A.st === 'wind' || A.st === 'fire') && w.me.alive && !w.over;
  if (live && !S.hold && A.st === 'wind' && A.left <= .17 && first() && !faceoff(w) && !w.me.juke && !(X.cool > 0) && !S.taught) { S.hold = { t: 0 }; S.taught = 1; }
  if (A || X.turn || S.cut || inbound(w, w.me)) { if (hint.id) setHint(''); hint.t = .4; hint.jobs = null; }      // 狙われている間と反撃の間は、機動の勧めを出さない
  sing(live && !S.hold ? 1 - clamp(A.left / A.T, 0, 1) : -1, dt); if (touch) button(w); if (S.tell > 0 && (S.tell -= dt) <= 0) S.tell = 0;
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
    S.gone = { t: 0, r: S.ring?.r || 0 }; S.hold = null; const J = me.juke; if (!calm.matches && !X.calm && J) { S.cut = { J, o: e.o, m: e.m, how: e.how, t0: J.now, T: 0, side: J.s }; post.cut(); trailT = 0; trails[me.slot] = []; document.body.classList.add('rushcut'); } word('완벽 회피', '#fff', calm.matches ? 1 : 1.15, 2); stinger('slow', .6); hush(); bus.duck = .8; whizz(e); try { navigator.vibrate?.([30, 40, 50]); } catch {}
    if (e.o) { S.after = first() ? 1 : 0; learned(); } return;
  }
  if (e.what === 'near') { S.why = { s: '간발의 차', t: 0 }; shot(1200, .10, .4); return; }
  if (e.what === 'rank') { if (e.up) S.jump = { t: 0, w: 0 }; return; }      // 大きな字が出ている間は待ち、それが抜けてから跳ねる
  if (e.what === 'full') { shot(1900, .18, .5); shot(2500, .26, .4); return say(`집중이 찼습니다. ${touch ? '' : 'Enter를 '}누르면 ${faceoff(w) ? '내 기체가 빨라집니다' : '적이 느려집니다'}`, GOLD, RUNLOG.dive ? 1.6 : 3.4); }
  if (e.what === 'dive') { word('집중', '#fff', .75, 1); stinger('slow', .7); S.beat = .5; bus.duck = 1; RUNLOG.dive = 1; note = null; try { navigator.vibrate?.([20, 30, 60]); } catch {} return; }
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
  const A = X.atk, live = A && (A.st === 'wind' || A.st === 'fire'), q = live ? null : inbound(w, w.me), msl = q && q.eta < 2.6; S.ring = null; if (!live && !msl && !S.gone) return; const pit = inside(), p = pit ? { x: CX, y: CY, z: 12, on: true } : spot(vis(w.me).pos); if (!p.on) return;
  const r1 = pit ? Math.min(W, H) * .15 : clamp(w.me.p.b * .42 * focal() / p.z, 36, 74), span_ = clamp(Math.min(W / 2 - r1 - 16, H * .30), 84, 170), left = live ? A.left : msl ? q.eta - .55 : 0, all_ = live ? A.T : 2.05, k = clamp(left / all_, 0, 1), r = live || msl ? r1 + span_ * k : S.gone.r + 40 * S.gone.t, fade = S.gone && !live && !msl ? 1 - S.gone.t / .35 : left < 0 ? clamp(1 + left / .3, 0, 1) : 1, hot = live ? A.left <= JUKE.early(w) : msl && q.eta < 1;
  if (live || msl) S.ring = { r, x: p.x, y: p.y }; const col = hot ? GOLD : THEIRS(), shade = 'rgba(4,16,52,.55)', zone = r1 + span_ * clamp((live ? JUKE.early(w) : .45) / all_, 0, 1); g.globalAlpha = fade; g.lineCap = 'butt';
  if (live || msl) { g.fillStyle = hot ? 'rgba(255,198,26,.24)' : 'rgba(255,255,255,.10)'; g.beginPath(); g.arc(p.x, p.y, zone, 0, 7); g.arc(p.x, p.y, r1, 7, 0, true); g.fill(); arcAt(p.x, p.y, r1, 0, 6.3, 4.5, shade); arcAt(p.x, p.y, r1, 0, 6.3, 2.2, 'rgba(255,255,255,.85)'); }
  const wide = hot ? 9 : 6.5, turn = calm.matches ? 0 : k * .9; for (const [w2, c] of [[wide + 4, shade], [wide, col]]) for (let i = 0; i < 4; i++) { const m = PI / 4 + i * PI / 2 + turn, h = .60; arcAt(p.x, p.y, r, m - h, m + h, w2, c); }
  for (let i = 0; i < 4; i++) { const m = PI / 4 + i * PI / 2 + turn, x = p.x + Math.cos(m) * (r - wide / 2), y = p.y + Math.sin(m) * (r - wide / 2); g.save(); g.translate(x, y); g.rotate(m); g.fillStyle = col; g.beginPath(); g.moveTo(1, -8); g.lineTo(-11, 0); g.lineTo(1, 8); g.closePath(); g.fill(); g.restore(); }
  if (live && !pit) { const s = spot(vis(A.o).pos), a = s.on && s.x > 0 && s.x < W && s.y > 0 && s.y < H ? Math.atan2(s.y - p.y, s.x - p.x) : Math.atan2(-s.vy, s.vx), R = r1 + span_ + 16; g.save(); g.translate(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R); g.rotate(a + PI); g.fillStyle = THEIRS(); g.strokeStyle = shade; g.lineWidth = 3; g.beginPath(); g.moveTo(13, 0); g.lineTo(-8, -12); g.lineTo(-3, 0); g.lineTo(-8, 12); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  g.globalAlpha = 1;
}
function drawWord() {
  const q = S.word; if (!q) return; const slim = slimW(), low = H < 480, shot_ = q.kind === 2 && !calm.matches, x = shot_ ? W > H ? W * .25 : W / 2 : midX(), y = shot_ ? H * (H > W ? .87 : .82) : spotY(), a = clamp(Math.min(q.t / .05, (q.life - q.t) / .22), 0, 1), pop_ = calm.matches ? 1 : 1 + .7 * (1 - smooth(q.t / .13)), size = (q.kind === 0 ? slim ? 16 : 19 : q.kind === 2 ? slim ? 68 : low ? 56 : 104 : slim ? 72 : low ? 58 : 104) * pop_; g.globalAlpha = a; if (q.kind === 0) plate(q.s, x, y, size); else big(q.s, x, y, size, { c: q.c, d: q.d, w: !shot_ && stacked() ? W * .60 : W - 36 }); g.globalAlpha = 1;
}
/* 前へ飛び出した相手。速さや距離の数字の代わりに、縮んでくる枠で目を引く */
function mark_(o) { const v = vis(o), p = v.pos && spot(v.pos); if (!p || !p.on) return; const X = fight.rush, T = S.cut ? S.cut.T : .8, z = clamp(wingOf(o) * .7 * focal() / p.z, 14, 120) + 70 * (1 - smooth((T - P.cut) / .35)); corners(p.x, p.y, z, z * .45, 6.5, 'rgba(4,16,52,.5)'); corners(p.x, p.y, z, z * .45, 3.4, X.turn && X.turn.o === o ? GOLD : THEIRS()); }
/* 반격の残り時間 */
function counter(T) {
  if (S.word && S.word.kind || !T.o.alive || S.hold) return; const y = spotY(), slim = slimW(), low = H < 480, k = clamp(T.left / T.T, 0, 1), bw = slim ? 190 : low ? 200 : 300, z = slim ? 46 : low ? 38 : 66; const cx = midX(); big('반격', cx, y - z * .46, z); const x = cx - bw / 2, by = y + z * .34; board_(x - 3, x + bw + 3, by, 15, 'rgba(4,16,52,.66)'); if (k > 0) board_(x + bw * (1 - k) / 2, x + bw * (1 + k) / 2, by, 10, k < .25 ? GOLD : '#fff');
  if (S.after && T.left < T.T + .5) plate('적이 앞으로 나갔습니다. 지금 쏘세요', W / 2, slim ? 150 : low ? 74 : 92, slim ? 17 : 21, { c: GOLD });
}
/* 기세の段と、집중のたまり具合。右上のボタンの下。段が上がった時は、その場で大きく跳ねる */
const TONE = ['#c3cef0', '#ffffff', '#7cc4ff', GOLD, '#ff5a3c'];
function moodBoard(w, X) {
  if (faceoff(w)) return netMood(X); if (PIP.P.o || view.open > .5 || slimW() && w.duty && !w.run && note && w.t < 9) return; const K = X.keep, slim = slimW(), low = H < 480, r = K.rank, x = low ? W - 190 : W - (slim ? 14 : 26), y = low ? 36 : slim ? 101 : 118, z = low ? 56 : slim ? 68 : 100, bw = low ? 62 : slim ? 78 : 118, lo = r ? JUKE.STEPS[r - 1] : 0, hi = r < 4 ? JUKE.STEPS[r] : 100, k = clamp((K.mo - lo) / (hi - lo), 0, 1), J = S.jump, u = J ? J.t : 9, G = low ? 1.5 : 2.2, q = calm.matches || !J || u <= 0 ? 1 : u < .10 ? lerp(1, G * 1.12, u / .10) : u < .42 ? lerp(G * 1.12, G, (u - .10) / .32) : lerp(G, 1, smooth((u - .42) / .20)), h = low ? 6 : slim ? 7 : 10;
  const x1 = x - z * .66 - 8, y1 = y + z * .10, y2 = y1 + h + (low ? 7 : 8), full = S.primed, c = X.fo > 0 ? '#fff' : full ? GOLD : '#58c8ff';      // 字の左に、上から倍率・기세・집중
  if (q < 1.1) { board_(x1 - bw - 1.5, x1 + 1.5, y1, h + 3, 'rgba(4,16,52,.62)'); if (k > .02) board_(x1 - bw * k, x1, y1, h, TONE[r]); if (w.run && r) text(`×${JUKE.TIMES[r]}`, x1 + 2, y1 - z * .25 - 4, low ? 21 : slim ? 25 : 36, { a: 'right', c: '#fff', h: .8 }); }
  if (!touch) { board_(x1 - bw - 1.5, x1 + 1.5, y2, h + 3, 'rgba(4,16,52,.62)'); if (K.fo > 1) { g.globalAlpha = full && !calm.matches ? .70 + .30 * Math.sin(clock * 9) : 1; board_(x1 - bw * K.fo / 100, x1, y2, h, c); g.globalAlpha = 1; } text('집중', x1 - bw - 8, y2, 13, { a: 'right', f: KR, c: full ? GOLD : '#e8eeff', h: .8 }); }
  big(JUKE.RANK[r], x, y + (q - 1) * z * .46, z * q, { a: 'right', c: TONE[r], d: r === 4 ? REDD : BLU }); if (!touch && full) plate('Enter 집중', x1, y2 + 25, 17, { a: 'right', bg: GOLD, c: '#000' });
  if (S.why) { g.globalAlpha = clamp((1.1 - S.why.t) / .3, 0, 1); const under = low || slim && w.duty && !w.run; text(S.why.s, x1 - (under ? 0 : bw + 8), y1 + (under ? 19 : -16), 14, { a: 'right', f: KR, h: .9 }); g.globalAlpha = 1; }
}
/* 人どうしの戦いでは、기세は出さず、집중のたまり具合だけを出す(触る時はボタンの中にある) */
function netMood(X) { if (touch) return; const K = X.keep, low = H < 480, x1 = W - (low ? 178 : 26), y = low ? 30 : 92, bw = 150, full = S.primed; board_(x1 - bw - 1.5, x1 + 1.5, y, 13, 'rgba(4,16,52,.62)'); if (K.fo > 1) board_(x1 - bw * K.fo / 100, x1, y, 10, X.fo > 0 ? '#fff' : full ? GOLD : '#58c8ff'); text('집중', x1 - bw - 8, y, 14, { a: 'right', f: KR, c: full ? GOLD : '#e8eeff', h: .8 }); if (full) plate('Enter 집중', x1, y + 26, 17, { a: 'right', bg: GOLD, c: '#000' }); }
/* 初めて狙われた時。時間を止めて、押す物を教える */
function teach() {
  const slim = slimW(), y = H > W ? H * .20 : H < 480 ? H * .20 : H * .24, k = smooth(S.hold.t / .2); g.fillStyle = `rgba(4,16,52,${.46 * k})`; g.fillRect(0, 0, W, H);
  big('회피를 누르세요', W / 2, y, slim ? 50 : H < 480 ? 40 : 76, { c: GOLD, w: W - 36 }); plate(touch ? '적이 바로 뒤에서 쏘려고 합니다' : '적이 바로 뒤에서 쏘려고 합니다. Shift 키', W / 2, y + (slim ? 48 : H < 480 ? 40 : 66), slim ? 16 : 20);
}
/* 上の知らせの文を、回避のある戦いに合わせる(hud.js から) */
function retell(m, q) { if (q) m[0] = `미사일! ${clockOf(fight.me, q.dir)}시 방향`; else if (S.after || fight.me.juke || /조준 중/.test(m[0]) || (A => A && A.own && A.st !== 'come')(fight.rush.atk)) m[0] = ''; }

return { S, get still() { return S.still; }, get focus() { return smooth(S.fo); }, get dull() { return S.fo > 0 ? .055 ** smooth(S.fo) : 1; }, sink, begin, pace, frame, event, cam: look, trail, draw, hud, retell, push, mark: mark_, get cut() { return cutting() || !!S.hold; }, get close() { return !!S.cut; } };
})();
