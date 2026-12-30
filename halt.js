'use strict';
/* ==================================================================
   止めた時の画面(#stop)の後ろの絵と、いまの戦いの数字
     止めると、時間を止めたまま、カメラが自機の斜め前へ回り込む。이어서 하기 を押すと、自機の後ろへ戻ってから時間が動き出す。どちらの間も paused のまま
     回り込む先は、日の当たる側の斜め前のうち、近い敵が自機の向こうに写る向き
     止まらない戦い(人どうし)と、カメラが別の物を撮っている間(撃墜の場面、エースの登場、決着の後)は、回り込まずに字だけを出す
   ================================================================== */
const HALT = (() => {
const S = { e: 0, way: 0, out: null, D: 0, then: null }, IN = .85, OUT = .5;      // e: 0 後ろ … 1 斜め前  way: 1 行き、-1 帰り、0 止まっている
const wide = () => W > H * 1.05, side = () => wide() ? clamp(W * .32, H < 480 ? 236 : 300, H < 480 ? 300 : 372) : 0, may = () => mode === 'fight' && !fight.net && !fight.play && fight.me.alive && !fight.over && !KC.on && !ACEIN.on && !RU.pick;

/* どちら側から撮るか。24方位×4つの高さに点を付けて、いちばん良い所 */
function look() {
  const me = fight.me, v = vis(me), at = v.pos, f = horiz(v.n), r = cross(f, UP), L = me.p.len, room = wide() ? (W - side()) / W * .60 : .86, D = Math.max(L * .96 / (2 * Math.tan(wideFov(38) * PI / 360) * (W / H) * room), L * 1.02), sun = norm([SUN.x, SUN.y, SUN.z]);
  const near = fight.them.filter(o => o.alive && !o.p.surf).map(o => sub(vis(o)?.pos || o.pos, at)).sort((a, b) => len(a) - len(b)).slice(0, 3); let top = -1e9;
  for (const y of [-.12, .06, .20, .38]) for (let i = 0; i < 24; i++) {
    const a = i * PI / 12, out = norm(add(add(mul(f, Math.cos(a)), mul(r, Math.sin(a))), [0, y, 0])), p = add(at, mul(out, D)); let s = -Math.abs(dot(out, v.n) - .55) * 1.1 + clamp(dot(out, sun), -.5, .8) * .7 - Math.abs(y - .14) * .7 + clamp(dot(out, v.u), -.6, .4) * .4;
    for (const q of near) { const g = Math.acos(clamp(-dot(norm(sub(q, mul(out, D))), out), -1, 1)); if (g > .07 && g < .36) s += clamp(1.4 - len(q) / 2600, .12, 1) * .6; }
    if (p[1] < groundAt(p[0], p[2]) + 6) s -= 9; if (s > top) { top = s; S.out = out; }
  }
  S.D = D;
}
/* 後ろから見るカメラが決まった後で呼ぶ。そこから e の分だけ、斜め前へ寄せる */
function cam(dt) {
  if (!S.out) return; S.e = clamp(S.e + S.way * dt / (S.way > 0 ? IN : OUT), 0, 1); if (S.way > 0 && S.e === 1) S.way = 0; if (S.way < 0 && S.e === 0) { const go = S.then; clear(); go?.(); return; }
  const e = smooth(S.e), v = vis(fight.me), q = sub(view.pos, v.pos), d = len(q), o = swing(mul(q, 1 / d), S.out, e), F = swing(view.fwd, mul(S.out, -1), e), U = norm(add(mul(view.up, 1 - e), mul(UP, e))), fov = lerp(camera.fov, wideFov(38), e), p = add(v.pos, mul(o, lerp(d, S.D, e))), y = groundAt(p[0], p[2]) + 3; if (p[1] < y) p[1] = y;
  const x0 = CX, y0 = CY; CX = lerp(CX, (W - side()) / 2 + (wide() ? W * .01 : 0), e); CY = lerp(CY, H * (wide() ? .44 : .36), e); aimCamera(p, F, U, fov, true); partClouds(v.pos, e); CX = x0; CY = y0;
}
function clear() { S.e = S.way = 0; S.out = S.then = null; }
/* 止めた。操縦席から見ている時と、動きを減らす設定では、回り込みを見せずに置く */
function on() {
  if (S.out) { S.way = 1; S.then = null; return; } clear(); if (!may()) return; view.shake = 0; try { look(); } catch (e) { console.error(e); return clear(); } if (calm.matches || document.hidden || cam_() === 1) S.e = 1; else { S.way = 1; snd('wind', { v: .28, rate: 1.8 }); }
}
const cam_ = () => prefs.view === 'pit' ? 1 : 0;
/* 続ける。戻り終えたら then を呼ぶ。戻る絵がない時は false */
function back(then) { if (!S.out) return false; if (S.way < 0) return true; if (calm.matches || cam_()) { clear(); return false; } S.way = -1; S.then = then; dirty = true; snd('wind', { v: .22, rate: 2.2 }); return true; }

/* いまの戦いの数字 */
const clockOf = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;
function facts() {
  const w = fight, R = w.run, D = w.drill, L = [], left = Math.max(0, Math.ceil(w.limit - w.t)), hit = w.duty?.kind === 'strike', foes = w.them?.filter(o => !o.p.surf && (o.alive || !hit)) || []; if (hit) L.push([$t('solo_2'), `${Math.min(struck(w), w.duty.need)}/${w.duty.need}`]); if (R) L.push([$t('halt_1'), num(R.score)]); if (!D && (R || foes.length)) L.push([$t('runui_185'), $t('runui_186', R ? R.kills : w.kills ? w.kills.filter(k => k.of.team && !k.ward && k.tag === 'me').length : 0)]);
  if (!D && foes.length) L.push([$t('squad_49'), $t('runui_186', foes.filter(o => o.alive).length)]); if (w.me.alive) L.push([$t('halt_2'), `${Math.max(1, Math.round(w.me.hp))}%`]); if (!R && !D && left < 5999) L.push([$t('halt_3'), clockOf(left)]); return L;
}
function words() {
  const w = fight, R = w.run, b = w.op ? BRIEF[w.op] : w.sortie, s = b ? b.task : R ? $t('halt_4', R.era >= ERAS.length ? $t('runui_129') : $t('runui_102', eraOf(R).year, seasonOf(R)), [$t('runui_177'), $t('runui_178'), $t('runui_179'), $t('runui_180')][R.wave], rollOf(w.them)) : !SLIM && !w.drill && !w.duty && w.team ? $t('runui_203', $t('pick_m' + Math.max(0, w.map)), rollOf(w.them)) : ''; $('stopGoal').hidden = !s; $('stopGoal').textContent = wa(s);
  $('stFacts').innerHTML = facts().map(([a, n]) => `<div><dt>${a}</dt><dd>${n}</dd></div>`).join(''); $('stopSay').hidden = !R; $('stopSay').textContent = $t('game_5');
}
return { S, on, back, cam, clear, words, busy: () => S.way !== 0, leaving: () => S.way < 0 };
})();
