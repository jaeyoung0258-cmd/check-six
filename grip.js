'use strict';
/* ==================================================================
   操縦装置。スロットル、引き金、미사일、相手を見るスイッチ。触る時は右手の親指の側に並べる(並びと見た目は index.html の「戦闘中に押す物」)
   スロットル: 上から A/B(再燃焼)、MIL(再燃焼なしの全開)、IDLE、いちばん下が S/B(エアブレーキ)。手を離しても、その位置に残る
     prefs.thr が 'auto' の時は機体が推力を決め、レバーはそれを写す。レバーに触れた時から手動になる
     キーボードでは = と - で動かし、0 で自動に戻す
   적 보기: 押している間だけ相手を見る。短く押せば、もう一度押すまで見続ける
   ================================================================== */
const GRIP = (() => {
const S = { p: 1, id: null, zone: '', dir: 0, show: 0, latch: false, lookAt: 0, on: {}, dressed: '' };
const MIL = .66, Z = { brk: .12, m0: .70, ab: .84 };      // レバーの位置の区切り。m0〜ab は MIL の溝
const flame = () => !!(fight && LOOK[fight.me.type].flame), hand = () => prefs.thr ? prefs.thr === 'hand' : touch;
const toThr = p => p < Z.brk ? .06 : !flame() ? lerp(.06, 1, (p - Z.brk) / (1 - Z.brk)) : p < Z.m0 ? lerp(.06, MIL, (p - Z.brk) / (Z.m0 - Z.brk)) : p < Z.ab ? MIL : lerp(.92, 1, (p - Z.ab) / (1 - Z.ab));
const toPos = (t, brk) => brk > .3 ? Z.brk * .4 : !flame() ? Z.brk + (1 - Z.brk) * clamp((t - .06) / .94, 0, 1) : t > .90 ? lerp(Z.ab, 1, clamp((t - .92) / .08, 0, 1)) : t > MIL ? (Z.m0 + Z.ab) / 2 : Z.brk + (Z.m0 - Z.brk) * clamp((t - .06) / (MIL - .06), 0, 1);
const zoneOf = p => p < Z.brk ? 'brk' : flame() && p >= Z.ab ? 'ab' : flame() && p >= Z.m0 ? 'mil' : 'dry';
/* レバーに出す字。% は MIL を 100 とする */
const word = p => { const z = zoneOf(p); return z === 'brk' ? fight?.me.p.brake ? 'S/B' : 'IDLE' : z === 'ab' ? 'A/B' : z === 'mil' ? 'MIL' : String(Math.round(toThr(p) / (flame() ? MIL : 1) * 100)); };
const buzz = q => { try { navigator.vibrate?.(q); } catch {} };
function move(p) { const was = zoneOf(S.p); S.p = clamp(p, 0, 1); if (flame() && S.p > Z.m0 - .04 && S.p < Z.ab) S.p = (Z.m0 + Z.ab) / 2; const z = zoneOf(S.p); if (z !== was) { buzz(z === 'ab' ? 22 : 10); shot(z === 'ab' ? 900 : 1700, .03, .22); } S.show = 2.6; }
/* 手動にする。今の推力の位置から始めるので、触れた瞬間に力が跳ねない */
function take() { if (hand()) return; S.p = toPos(fight.me.thr, fight.me.brk); setPref('thr', 'hand'); }
/* 操縦に渡す値。自動の時は null(sim.js の holdSpeed に任せる) */
const read = () => !hand() || !fight || fight.over || shadowOn() ? null : { thr: toThr(S.p), brake: S.p < Z.brk };

/* ---------- 触る ---------- */
{
  const b = document.createElement('div'); b.id = 'thr'; b.setAttribute('role', 'slider'); b.setAttribute('aria-label', '추력'); b.innerHTML = '<i></i><u class="ab">A/B</u><u class="mil">MIL</u><u class="dry">IDLE</u><u class="brk">S/B</u><b></b>'; $('pad').append(b); PADS.push('thr');
  const set_ = e => { const r = b.getBoundingClientRect(); move(1 - (e.clientY - r.top - 15) / (r.height - 30)); };
  b.addEventListener('pointerdown', e => { if (S.id !== null || !fight) return; grab(b, e); take(); S.id = e.pointerId; b.classList.add('hit'); set_(e); }); b.addEventListener('pointermove', e => { if (e.pointerId === S.id) set_(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, e => { if (e.pointerId === S.id) { S.id = null; b.classList.remove('hit'); } });
  const L = $('look'), off = () => { if (!S.lookAt) return; if (performance.now() - S.lookAt < 260) S.latch = !S.latch; else S.latch = false; S.lookAt = 0; see(S.latch); };
  L.addEventListener('pointerdown', e => { grab(L, e); S.lookAt = performance.now(); see(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) L.addEventListener(t, off);
}
function see(on) { thumb.look = on; $('look').classList.toggle('hit', on); }
const drop = () => { S.latch = false; S.lookAt = 0; S.id = null; S.dir = 0; see(false); };

/* ---------- キーボード ---------- */
addEventListener('keydown', e => {
  if (mode !== 'fight' || paused || RU.pick || e.ctrlKey || e.metaKey || e.altKey || !fight || shadowOn()) return; const up = /^(Equal|NumpadAdd)$/.test(e.code), dn = /^(Minus|NumpadSubtract)$/.test(e.code);
  if (up || dn) { e.preventDefault(); if (e.repeat) return; take(); S.dir = up ? 1 : -1; } else if (/^(Digit|Numpad)0$/.test(e.code) && hand()) { setPref('thr', 'auto'); say('추력 자동', INK, 1.4); }
});
addEventListener('keyup', e => { if (/^(Equal|NumpadAdd|Minus|NumpadSubtract)$/.test(e.code)) S.dir = 0; });

/* ---------- 見た目 ---------- */
/* 銃の呼び名。同じ口径でも型が違うので、機体ごとに書く */
const GUN = { p51: 'AN/M2 ×6', yak9p: 'B-20 ×3', f86: 'AN/M3 ×6', mig15: 'NR-23 N-37', mig17: 'NR-23 N-37', mig19s: 'NR-30 ×3', f4e: 'M61A1', f5e: 'M39A2 ×2', mig21: 'GSh-23', mig23: 'GSh-23L', f16c: 'M61A1', f15k: 'M61A1', fa50: 'M197', kf21: 'M61A2', mig29: 'GSh-30-1', su25: 'GSh-30-2' };
const gunOf = id => GUN[id] || '';
const put = (k, v, f) => { if (S.on[k] !== v) { S.on[k] = v; f(v); } };      // 変わった時だけ書き換える
const ring = (id, v) => put(id + 'k', Math.round(clamp(v, 0, 1) * 50) * 2, v => $(id).style.setProperty('--k', v));
function frame(dt) {
  if (S.dir && !paused && !RU.pick) move(S.p + S.dir * dt * .75); S.show = Math.max(0, S.show - dt); if (!touch || !fight) return; const me = fight.me, A = me.msl, auto = !hand(), p = auto ? toPos(me.thr, me.brk) : S.p, key = `${me.type}${flame()}${!!me.p.brake}`;
  put('body', key, () => { const c = $('thr').classList; c.toggle('noab', !flame()); c.toggle('nobrk', !me.p.brake); $('gunName').textContent = gunOf(me.type); });
  put('p', Math.round(p * 200), v => $('thr').style.setProperty('--p', v / 200)); put('w', auto ? 'AUTO' : word(p), v => { $('thr').lastChild.textContent = v; $('thr').setAttribute('aria-valuetext', v); }); put('z', `${auto ? 'auto ' : ''}${zoneOf(p)}`, v => { const e = $('thr'), h = e.classList.contains('hit'); e.className = `${v}${flame() ? '' : ' noab'}${me.p.brake ? '' : ' nobrk'}${h ? ' hit' : ''}`; });
  put('n', me.ammo, v => { $('left').textContent = v || '탄 없음'; $('fire').classList.toggle('out', !v); }); ring('fire', me.ammo / me.p.ammo); put('f', me.firing ? 1 : 0, v => $('fire').classList.toggle('live', !!v)); put('s', S.shoot && S.shoot > clock - .12 ? 1 : 0, v => $('fire').classList.toggle('shoot', !!v));
  put('move', me.alive && me.move ? me.move.id : '', v => { const b = $('move'); b.classList.toggle('run', !!v); b.innerHTML = v ? `<small>${MOVE[v].short}</small>기동` : '기동'; if (!$('moves').hidden) fillMoves(); });      // 機動の間は、ボタンが灯って名前が出る
  put('bare', A ? 0 : 1, v => $('pad').classList.toggle('bare', !!v)); if (A) { ring('msl', A.on ? 1 : A.n ? A.lock : 0); put('mk', A.K.name, v => { $('mslName').textContent = v; }); }
}
/* 照準が合っている間、hud.js が呼ぶ */
const cueShoot = () => { S.shoot = clock; };
return { S, read, frame, drop, word, hand, gunOf, cueShoot, get showing() { return hand() && (S.show > 0 || S.dir); }, get p() { return S.p; } };
})();
