'use strict';
/* ==================================================================
   操縦に使う物と、見え方、聞こえ方。표지 안쪽 の札で選ぶ。비행 일지 だけで使う
     GEAR.read(k)     keys() の答えに、傾きとゲームパッドと片手を足す(scene.js の keys_ から毎コマ)
     GEAR.kind        いま触っている物 touch / key / pad。初めて触れた物に合わせて、画面の案内が替わる
     GEAR.tilt(on)    傾きで操縦する。iPhone では、選んだ時に許しをもらう(約束。だめなら false)
     GEAR.level()     傾きの真ん中を、いまの持ち方に合わせ直す
     GEAR.rumble(p)   パッドを震わせる。p は navigator.vibrate と同じ [ms …]
     GEAR.dress()     左手、釦の場所、字幕の大きさ、色、揺れを画面に反映する
     GEAR.edit(done)  釦を指で動かす画面          GEAR.bind(行い, 種類) 次に押した鍵(釦)を、その行いに割り当てる(約束)
   prefs に置く物: hand 'left'  dev { tilt }  hue 'safe'  still 揺れを減らす  cap 0〜2  one 片手  ve vg 音  btn { 釦: [右へ, 上へ, 倍率] }  bind { 行い: 鍵 }  pad { 行い: 釦の番号 }
   ================================================================== */
const GEAR = (() => {
const S = { kind: '', ok: false, on: false, g: null, base: null, pad: null, was: [], wait: null, x: 0, y: 0, held: {}, menu: 0 };
const html = document.documentElement, get = (o, k, d) => o?.[k] ?? d;
/* 行い → いつもの鍵とパッドの釦(標準の並び: 0 A 1 B 2 X 3 Y 4 LB 5 RB 6 LT 7 RT 9 START) */
const ACTS = { fire: ['Space', [7, 0]], msl: ['KeyF', [5, 2]], look: ['KeyC', [4, 3]], brake: ['KeyX', [6, 1]], map: ['KeyM', [8, 11]] }, KINDS = { fire: 'f', msl: 'm', look: 'v', brake: 'b', map: 'n' };

/* ---------- 傾き ----------
   重さの向きを画面の右と上に直す。ハンドルのように回せば左右、手前に起こせば機首上げ。前後の真ん中は、飛び始めた時の持ち方 */
function onTilt(e) { if (e.beta === null || e.gamma === null) return; const b = e.beta * Math.PI / 180, c = e.gamma * Math.PI / 180, u = [-Math.cos(b) * Math.sin(c), Math.sin(b), Math.cos(b) * Math.cos(c)], a = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180, laid = PAGE.laid ? -Math.PI / 2 : 0, A = a + laid, right = u[0] * Math.cos(A) - u[1] * Math.sin(A), up = u[0] * Math.sin(A) + u[1] * Math.cos(A); S.g = [Math.atan2(right, Math.max(.05, Math.hypot(up, u[2]) * (up < 0 && u[2] < 0 ? -1 : 1))), Math.atan2(u[2], Math.hypot(right, up))]; S.ok = true; }
async function tilt(on) {
  removeEventListener('deviceorientation', onTilt); S.on = false; S.g = S.base = null; prefs.dev = { ...prefs.dev, tilt: false }; if (!on) { savePrefs(); return true; } const D = window.DeviceOrientationEvent; if (!D) return false;
  try { if (typeof D.requestPermission === 'function' && await D.requestPermission() !== 'granted') return false; } catch { return false; } S.ok = false; addEventListener('deviceorientation', onTilt); await new Promise(r => setTimeout(r, 450)); if (!S.ok) { removeEventListener('deviceorientation', onTilt); return false; } S.on = true; prefs.dev = { ...prefs.dev, tilt: true }; savePrefs(); return true;
}
const level = () => { S.base = S.g ? S.g[1] : null; }, curve = v => Math.sign(v) * Math.min(1, Math.max(0, Math.abs(v) - .05) / .95) ** 1.25;
function lean() { if (!S.on || !S.g) return null; if (S.base === null) S.base = S.g[1]; return [curve(-S.g[0] / .50), curve(-(S.g[1] - S.base) / .38)]; }

/* ---------- ゲームパッド ---------- */
const dead = v => Math.abs(v) < .14 ? 0 : Math.sign(v) * ((Math.abs(v) - .14) / .86) ** 1.35, padOf = () => { try { return [...navigator.getGamepads?.() || []].find(p => p && p.connected && p.buttons.length > 5) || null; } catch { return null; } };
const hit = (p, i) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > .35); }, act = (p, a) => (prefs.pad?.[a] !== undefined ? [prefs.pad[a]] : ACTS[a][1]).some(i => hit(p, i));
/* 紙の上では、釦を鍵に読み替える */
const KEYOF = { 0: 'Enter', 1: 'Escape', 9: 'Escape', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight', 5: 'ArrowRight', 4: 'ArrowLeft' };
function poll() {
  const p = padOf(); S.pad = p; if (!p) return; const now = p.buttons.map((_, i) => hit(p, i)), fresh = now.map((v, i) => v && !S.was[i]), any = fresh.some(Boolean) || Math.hypot(p.axes[0] || 0, p.axes[1] || 0) > .45; if (any) use('pad'); S.was = now; if (S.wait?.kind === 'pad') { const i = fresh.indexOf(true); if (i >= 0) S.wait.ok(i); return; }
  const fly = mode === 'fight' && !paused && document.body.classList.contains('inair'); if (fly) { if (fresh[9]) SCENE.pause(true); return; } if (SCENE.S.film && fresh.some(Boolean)) { SCENE.S.film.t = 1e9; return; } fresh.forEach((v, i) => { if (v && KEYOF[i]) { const t = document.activeElement && document.activeElement !== document.body ? document.activeElement : window; t.dispatchEvent(new KeyboardEvent('keydown', { key: KEYOF[i], code: KEYOF[i], bubbles: true, cancelable: true })); if (KEYOF[i] === 'Enter' && t.tagName === 'BUTTON') t.click(); } });
}
const rumble = p => { const v = S.kind === 'pad' && S.pad?.vibrationActuator; if (!v?.playEffect) return; const L = Array.isArray(p) ? p : [p], ms = L.reduce((a, b) => a + b, 0); try { v.playEffect('dual-rumble', { duration: Math.min(600, Math.max(60, ms * 2)), strongMagnitude: Math.min(1, ms / 130), weakMagnitude: .5 }); } catch {} };

/* ---------- いま触っている物 ---------- */
function use(k) { if (S.kind === k) return; S.kind = k; html.classList.toggle('bypad', k === 'pad'); if (k !== 'touch' && mode === 'fight') { touch = false; $('pad').hidden = true; document.body.classList.remove('fing'); } else if (k === 'touch') document.body.classList.add('fing'); if (typeof SCENE === 'object') { const a = SCENE.S.aid; if (a) { SCENE.help(''); SCENE.help(a); } } }
addEventListener('keydown', e => { if (e.isTrusted) use('key'); if (S.wait?.kind === 'key' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); S.wait.ok(e.code); } }, true); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') use('touch'); else if (e.pointerType === 'mouse' && S.kind === 'pad') use('key'); }, true);
let ticking = 0; const run = () => { ticking = requestAnimationFrame(run); poll(); }, wakeUp = () => { if (!ticking) run(); }; addEventListener('gamepadconnected', wakeUp); if (padOf()) wakeUp();

/* 地図の鍵(M)。押した瞬間に効かせる */
for (const [t, on] of [['keydown', true], ['keyup', false]]) addEventListener(t, e => { if (KEYS[e.code] === 'n' && !e.repeat && mode === 'fight' && !paused && typeof KNEE === 'object') KNEE.press(on); });

/* ---------- 毎コマ ---------- */
function read(k) {
  const T = lean(); if (T && stick.id === null) { k.x = clamp(k.x + T[0], -1, 1); k.y = clamp(k.y + (prefs.flip ? -T[1] : T[1]), -1, 1); if (Math.hypot(...T) > .08) k.quick = 10; }
  const p = S.pad; if (p && S.kind === 'pad') { const x = dead(p.axes[0] || 0) + (hit(p, 15) ? 1 : 0) - (hit(p, 14) ? 1 : 0), y = -dead(p.axes[1] || 0) + (hit(p, 12) ? 1 : 0) - (hit(p, 13) ? 1 : 0); if (x || y) { k.x = clamp(x, -1, 1); k.y = clamp(prefs.flip ? -y : y, -1, 1); k.quick = 10; } if (act(p, 'fire')) k.fire = true; if (act(p, 'look')) k.look = true; if (act(p, 'brake')) k.brake = true; const m = act(p, 'msl'); if (m && !S.held.msl) askMissile(); S.held.msl = m; if (m && GROUND.aiming()) k.msl = true; }
  /* 地図。パッドも、画面の釦と同じ動き。右スティックを下へ倒しても見られる */
  if (typeof KNEE === 'object' && p && S.kind === 'pad') { const m = act(p, 'map') || (p.axes[3] || 0) > .55; if (m !== !!S.held.map) { S.held.map = m; KNEE.press(m); } }
  if (prefs.one) single(k); return k;
}
/* 片手。照準が合えば、ひとりでに撃つ。ロケットと爆弾も、合った時に出る */
const HUSHED = new Set([7, 14, 17]);      // 撃たない장。ここでは、ひとりでに撃たない
function single(k) { const w = fight, me = w?.me, o = w?.foe; if (!me?.alive || !o?.alive || w.play?.off?.(o) || HUSHED.has(w.chap?.no ?? w.raw?.no)) return; const s = aimAt(me, o, 0), r = s.r; if (SCENE.S.fire && s.err < Math.max(.012, 9 / Math.max(60, r)) && r < me.p.sight.v * .95) k.fire = true; if (w.play.leaf?.rocket && me.ord && GROUND.aiming()) { const q = bearOn(w, me, o); if (q && q.K && q.fit < .55 && w.t > (S.held.auto || 0)) { S.held.auto = w.t + 1.1; askMissile(); } } }

/* ---------- 鍵の割り当て ---------- */
function bind(a, kind) { return new Promise(r => { const end = v => { S.wait = null; if (v === null) return r(null); const box = kind === 'key' ? 'bind' : 'pad'; prefs[box] = { ...prefs[box], [a]: v }; savePrefs(); keysOf(); r(v); }; S.wait = { kind, ok: v => end(v === 'Escape' ? null : v) }; if (kind === 'pad') wakeUp(); setTimeout(() => { if (S.wait) end(null); }, 7000); }); }
const KEY0 = { ...KEYS, KeyF: 'm', KeyI: 'm', KeyM: 'n' }; function keysOf() { for (const c in KEYS) delete KEYS[c]; Object.assign(KEYS, KEY0); const B = prefs.bind || {}; for (const a in B) { for (const c in KEYS) if (KEYS[c] === KINDS[a]) delete KEYS[c]; KEYS[B[a]] = KINDS[a]; } }
const nameOf = c => ({ Space: 'Space', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', Enter: 'Enter' }[c] || String(c).replace(/^(Key|Digit|Numpad)/, '')), keyName = a => nameOf(prefs.bind?.[a] || ACTS[a][0]), PADS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3'], padName = a => { const i = prefs.pad?.[a] ?? ACTS[a][1][0]; return PADS[i] || String(i); };

/* ---------- 釦の場所と大きさ ---------- */
const BTNS = { fire: '#fire', msl: '#msl', look: '#look', brake: '#brake' };
function placeAll() { for (const [k, s] of Object.entries(BTNS)) { const e = document.querySelector(s), q = prefs.btn?.[k]; if (!e) continue; e.style.translate = q ? `${q[0]}px ${-q[1]}px` : ''; e.style.scale = q ? q[2] : ''; } }
function edit(done) {
  const box = document.createElement('div'), pad_ = $('pad'); box.id = 'gedit'; box.innerHTML = `<div class="ge"></div><p>${$t('gear_mv')}</p><div class="gb"><button type="button" data-z="-1">${$t('gear_sm')}</button><button type="button" data-z="1">${$t('gear_lg')}</button><button type="button" data-z="0">${$t('gear_rs')}</button><button type="button" data-z="ok">${$t('gear_ok')}</button></div>`; document.body.append(box); let at = null; const B = { ...prefs.btn }, L = {}, stage = box.firstChild, left = prefs.hand === 'left';
  for (const [k, [x, y, d]] of Object.entries({ fire: [78, 84, 96], msl: [176, 62, 76], look: [78, 196, 76], brake: [176, 150, 70] })) { const e = document.createElement('i'); e.dataset.k = k; e.textContent = $t('gear_' + k); e.style.cssText = `${left ? 'left' : 'right'}:${x - d / 2}px;bottom:${y - d / 2}px;width:${d}px;height:${d}px`; stage.append(e); L[k] = e; const put = () => { const q = B[k] || [0, 0, 1]; e.style.translate = `${q[0]}px ${-q[1]}px`; e.style.scale = q[2]; }; e.put = put; put(); let s = null; e.onpointerdown = q => { q.preventDefault(); at = k; for (const z in L) L[z].classList.toggle('on', z === k); try { e.setPointerCapture(q.pointerId); } catch {} const b = B[k] || [0, 0, 1]; s = [PAGE.x(q), PAGE.y(q), ...b]; }; e.onpointermove = q => { if (!s) return; B[k] = [Math.round(s[2] + PAGE.x(q) - s[0]), Math.round(s[3] - PAGE.y(q) + s[1]), s[4]]; put(); }; e.onpointerup = e.onpointercancel = () => { s = null; }; }
  void pad_; for (const b of box.querySelectorAll('[data-z]')) b.onclick = () => { const z = b.dataset.z; if (z === 'ok') { prefs.btn = Object.keys(B).length ? B : undefined; savePrefs(); placeAll(); box.remove(); done?.(); return; } if (z === '0') { for (const k in B) delete B[k]; for (const k in L) L[k].put(); return; } const k = at || 'fire', q = B[k] || [0, 0, 1]; B[k] = [q[0], q[1], clamp(Math.round((q[2] + z * .1) * 10) / 10, .7, 1.7)]; L[k].put(); };
}

/* ---------- 見え方 ----------
   색약용: 赤と金を、だれにも見分けの付く橙と青に替え、輪を太くする。HUD の画布に色を渡す所で読み替える */
const SAFE = { '#ff5a62': '#ff8c1a', '#ffc61a': '#5cc8ff', '#ffffff': '#ffffff' }, low = v => typeof v === 'string' ? SAFE[v.toLowerCase()] || v : v;
for (const p of ['fillStyle', 'strokeStyle']) { const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, p); Object.defineProperty(g, p, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, prefs.hue === 'safe' ? low(v) : v); } }); }
function dress() { html.classList.toggle('lefty', prefs.hand === 'left'); html.classList.toggle('safe', prefs.hue === 'safe'); html.style.setProperty('--cap', [.84, 1, 1.32][prefs.cap ?? 1]); placeAll(); keysOf(); vols(); }
/* 音の4つ。無線 vt と音楽 vm は前からある。発動機 ve と銃 vg は、その道の途中に1つずつ */
function vols() { if (!ac || !bus.own) return; const t = ac.currentTime, v = k => ((prefs[k] ?? 10) / 10) ** 1.7; if (!bus.ownV) { bus.ownV = gain(1, bus.muf); for (const k of ['own', 'far', 'farM', 'farF', 'farB']) { bus[k].disconnect(); bus[k].connect(bus.ownV); } bus.gunV = gain(1, bus.low); bus.gun.disconnect(); bus.gun.connect(bus.gunV); } bus.ownV.gain.setTargetAtTime(v('ve'), t, .03); bus.gunV.gain.setTargetAtTime(v('vg'), t, .03); }
{ const s = document.createElement('style'); s.textContent = `
.lefty #pad>button{right:auto!important;left:calc(var(--x)*1px - var(--d)*.5px)!important}.lefty.tale #rest{left:auto;right:86px}.lefty .fing #jot{left:auto;right:calc(168px + var(--sr))}.lefty #aid.on .th{margin-left:calc(100vw - 172px)}.lefty #word17{right:auto;left:calc(var(--sl,0px) + 26px)}
#rad{font-size:calc(clamp(14px,var(--u)*3.9,22px)*var(--cap,1))!important}#jot{font-size:calc(var(--u)*7.4*var(--cap,1))}:lang(ja) #jot{font-size:calc(var(--u)*5.4*var(--cap,1))!important}#say{zoom:var(--cap,1)}
@media (max-width:760px){.tale:is(.brk,.rkt) #rad{right:84px}.lefty.tale:is(.brk,.rkt) #rad{left:84px;right:0}}
.safe #mark i{border-color:#5cc8ff;border-width:4px;box-shadow:0 0 16px #5cc8ffaa}
#gedit{position:fixed;inset:0;z-index:14;background:#7fa9d3 url(${at('sky.webp')}) center/cover}#gedit i{position:absolute;display:grid;place-items:center;border-radius:50%;background:#0a162c4d;box-shadow:inset 0 0 0 2px #fff;color:#fff;font:600 14px/1.2 "Six Text",sans-serif;touch-action:none;cursor:move}#gedit i.on{background:#0a162c99;box-shadow:inset 0 0 0 3px #fff}#gedit p{position:absolute;left:6%;top:9%;margin:0;color:#fff;font:600 17px/1.5 "Six Text",sans-serif;text-shadow:0 1px 6px #0009}#gedit .gb{position:absolute;left:6%;top:24%;display:flex;gap:8px;flex-wrap:wrap}#gedit .gb button{min-height:46px;padding:0 16px;border:0;border-radius:3px;background:#dfe2d2;color:#2c3029;font:500 15px/1 "Six Text",sans-serif;cursor:pointer}`; document.head.append(s); }
/* 前に傾きを選んでいた時。iPhone でない端末は、そのまま使える。iPhone は、最初に触れた時にもう一度許しをもらう */
function start() { dress(); if (prefs.dev?.tilt) { const D = window.DeviceOrientationEvent; if (typeof D?.requestPermission === 'function') addEventListener('pointerup', () => tilt(true), { once: true }); else tilt(true); } }
return { S, ACTS, read, tilt, level, rumble, dress, edit, bind, keyName, padName, use, start, vols, poll, onTilt, get kind() { return S.kind || (touch ? 'touch' : 'key'); } };
})();
GEAR.start();
