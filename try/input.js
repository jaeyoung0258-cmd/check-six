'use strict';
/* ==================================================================
   入力。e.code で見るので、日本語・韓国語入力のままでも効く
   ================================================================== */
const held = new Set(), coarse = matchMedia('(pointer: coarse)'); let touch = coarse.matches;
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'f', KeyJ: 'f', KeyX: 'b', KeyK: 'b', KeyC: 'v', KeyL: 'v', KeyZ: 'e', KeyU: 'e', KeyG: 'g', KeyO: 'g' };
const ORDER_KEY = { KeyQ: 'cover', KeyE: 'mine', KeyR: 'free' };      // 編隊戦の時だけ
const stick = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 }, thumb = { fire: false, brake: false, look: false, flare: false, msl: false };
const once = { msl: 0, flare: 0, wait: 0 };       // 押した瞬間に効く物。msl は捉える直前に押しても効くよう、少しの間覚えておく
const askMissile = () => { once.msl = .35; }, askFlare = () => { once.flare = 1; once.wait = .45; };
const down = k => { for (const c of held) if (KEYS[c] === k) return 1; return 0; };
const FEEL = [[56, 1.45], [44, 1.25], [32, 1.1]];      // 指の幅 px と曲がり具合。小さく動かした時ほど細かく効く。prefs.feel 0 低い 1 普通 2 高い
function keys() {                             // y は「機首上げ」が +
  if (KC.on && KC.K.full && !fight?.over) return { x: 0, y: 0, fire: false, brake: false, look: false, easy: false, msl: false, flare: false };      // エースを落とした場面の間は、まっすぐ飛ばせておく
  let x = down('r') - down('l'), y = down('u') - down('d'); const m = Math.hypot(stick.dx, stick.dy);
  if (stick.id !== null && m > 6) { const [far, bend] = FEEL[prefs.feel] || FEEL[1], k = Math.min(1, (m - 6) / far) ** bend; x = stick.dx / m * k; y = -stick.dy / m * k; }
  if ((prefs.ctl === 'direct') !== prefs.flip) y = -y;                                       // 直接操縦は操縦桿と同じで、手前に引くと機首上げ
  const T = GRIP.read();
  return { x, y, quick: stick.id !== null ? 10 : 0, help: HANDS.help(), fire: !!down('f') || thumb.fire || HANDS.gun(), thr: T ? T.thr : undefined, brake: !!down('b') || thumb.brake || !!T?.brake, look: !!down('v') || thumb.look, easy: !!down('e'), msl: once.msl > 0 || (thumb.msl || held.has('KeyF') || !!down('m')) && GROUND.aiming(), flare: !!once.flare };
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (mode === 'clip') { if (e.code === 'Escape') CLIP.quit(); return; } if (mode === 'reel') return REEL.key(e); if (e.code === 'Escape' && $('clipBox')?.hidden === false) return CLIP.shut(); if (mode === 'review') return reviewKey(e); if (mode === 'drill') return drillKey(e); if (mode === 'demo') return demoKey(e); if (e.code === 'KeyM' && !e.repeat && !(TALE && mode === 'fight')) return toggleSound();      // 비행 일지 の空では、M は地図(knee.js)
 
  if (mode === 'fight') {
    if (UI.resting()) { if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) { if (!UI.shut()) goOn(); e.preventDefault(); } return; }      // 休んでいる間、矢印は釦を選ぶのに使う(ui.js)。飛ぶ鍵では再開しない
    if (RU.pick && (cardKey(e) || !['KeyP', 'Escape'].includes(e.code))) return;
    if (KEYS[e.code]) { if (KEYS[e.code] === 'g' && !e.repeat) askFlare(); if (KEYS[e.code] === 'm' && !e.repeat) askMissile(); held.add(e.code); if (touch) { touch = false; $('pad').hidden = true; } e.preventDefault(); }
    else if (e.repeat) return; else if (e.code === 'Escape' && fight.drill) { quitCase(); e.preventDefault(); } else if (e.code === 'KeyP' || e.code === 'Escape') { pause(true); e.preventDefault(); } else if (e.code === 'KeyF' || e.code === 'KeyI') askMissile(); else if (/^(Digit|Numpad)[0-9]$/.test(e.code)) { const m = bandList()[(+e.code.slice(-1) + 9) % 10]; if (m) doMove(m.id); e.preventDefault(); } else if (e.code === 'Tab' && fight.team) { flipBand(); e.preventDefault(); } else if (e.code === 'KeyY') { if (duo) doMove(duo); } else if (e.code === 'KeyB') { if (fight.drill?.wait) redoDemo(); else if (!fight.drill) doMove('boom'); } else if (e.code === 'KeyT') swapFoe(); else if (fight.team && ORDER_KEY[e.code]) orderTeam(ORDER_KEY[e.code]); else if (e.code === 'KeyV') toggleView(); else if (e.code === 'KeyH') setPref('hud', !prefs.hud);
  } else if (e.code === 'Space' && mode === 'end') e.preventDefault();                        // 撃ちっぱなしで再戦が始まるのを防ぐ
});
addEventListener('keyup', e => { held.delete(e.code); if (mode === 'end' && e.code === 'Space') e.preventDefault(); });
addEventListener('blur', () => { held.clear(); adrift(); if (mode === 'fight' && !fight.over) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) adrift(); if (document.hidden && mode === 'fight' && !fight.over) pause(true); });
addEventListener('contextmenu', e => { if (mode === 'fight') e.preventDefault(); });
addEventListener('pointerdown', e => { if (e.pointerType) touch = e.pointerType === 'touch'; if (touch && mode === 'fight') $('pad').hidden = false; if (!$('moves').hidden && !e.target.closest?.('#moves,#move')) openMoves(false); if (!$('orders').hidden && !e.target.closest?.('#orders,#order')) openOrders(false); }, true);

const pad = $('stick'), place = (el, x, y) => { const r = PAGE.box(pad); el.hidden = false; el.style.left = x - r.left + 'px'; el.style.top = y - r.top + 'px'; };
const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); };
const take = (id, x, y, list) => { Object.assign(stick, { id, list, at: performance.now(), seen: performance.now(), far: 0, x, y, x0: x, y0: y, dx: 0, dy: 0 }); place($('ring'), x, y); place($('knob'), x, y); };
const drag = (x, y) => {
  if (x === stick.x && y === stick.y) return; Object.assign(stick, { x, y, seen: performance.now() }); let dx = x - stick.x0, dy = y - stick.y0; const m = Math.hypot(dx, dy), M = 6 + (FEEL[prefs.feel] || FEEL[1])[0]; stick.far = Math.max(stick.far, m);
  if (m > M) { stick.x0 += dx * (1 - M / m); stick.y0 += dy * (1 - M / m); dx *= M / m; dy *= M / m; place($('ring'), stick.x0, stick.y0); }
  stick.dx = dx; stick.dy = dy; place($('knob'), stick.x0 + dx, stick.y0 + dy);
};
/* 触っている指。離した知らせだけを頼りにすると、それが届かなかった時に桿が倒れた所で固まり、次の判まで動かせない。
   iPhone では、1本を離すのと同時に別の指が触れた時や、端末が触る操作を途中で打ち切った時に、その知らせが抜ける(WebKit 277486、239014)。
   けれど触る知らせにはいつも、その瞬間に画面にある指の一覧(e.touches)が付いている。だから桿は一覧から読み、何かが届くたびに、もう無い指が押していた物を放す
     HOLDS  押している間だけ効く釦。[釦, 押しているか, 放す](grip.js も足す)
     met    知っている指。一覧にあるのに知らない指は、触れた知らせの方が抜けている
   桿が空いていれば、左半分に置いたままの指がそのまま桿になる(判が替わっても、置き直さなくてよい)。右の親指が釦を外して桿になっている時や、2.5秒も動きの無い指は、左に来た新しい指に譲る */
const LISTED = 'ontouchstart' in window, HOLDS = [], met = new Set(), left_ = t => PAGE.x(t) < W / 2;
function feel(e) {
  const L = Array.from(e.touches), born = e.type === 'touchstart' ? Array.from(e.changedTouches, t => t.identifier) : [], new_ = t => born.includes(t.identifier) || !met.has(t.identifier); if (stick.list && born.includes(stick.id)) letGo({ pointerId: stick.id });      // 前の指が残したままの番号で、新しい指が来た
  for (const [el, on, off] of HOLDS) if (on() && !L.some(t => el.contains(t.target))) off(e);
  if (stick.id === null || stick.list) {
    const t = L.find(t => t.identifier === stick.id && t.target === pad); if (t) drag(PAGE.x(t), PAGE.y(t)); else if (stick.id !== null) { const q = e.type === 'touchend' && Array.from(e.changedTouches).find(t => t.identifier === stick.id); letGo({ pointerId: stick.id, type: q ? 'pointerup' : '', clientX: q?.clientX, clientY: q?.clientY }); }
    const n = flying_() && L.find(q => q !== t && q.target === pad && (t ? new_(q) && left_(q) && (!left_(t) || performance.now() - stick.seen > 2500) : new_(q) || left_(q))); if (n) take(n.identifier, PAGE.x(n), PAGE.y(n), true);
  }
  if (flying_() && !thumb.fire && L.some(t => new_(t) && $('fire').contains(t.target))) press('fire', true); met.clear(); for (const t of L) met.add(t.identifier);
}
if (LISTED) for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(t, feel, { capture: true, passive: true });
const adrift = () => { letGo({ pointerId: stick.id }); feel({ type: '', touches: [], changedTouches: [] }); };      // 画面を離れた。もう何も触っていない
/* ペンと、一覧の無いブラウザの指 */
const lone = f => e => { if (!LISTED || e.pointerType !== 'touch') f(e); };
pad.addEventListener('pointerdown', lone(e => { if (stick.id !== null) return; grab(pad, e); take(e.pointerId, PAGE.x(e), PAGE.y(e), false); })); pad.addEventListener('pointermove', lone(e => { if (e.pointerId === stick.id && !stick.list) drag(PAGE.x(e), PAGE.y(e)); }));
/* マウス。左の釦を押したまま引くと、触る時の操縦桿と同じに効く。右の釦で撃ち、ホイールで推力を変える。機体を軽く押せば表的になる。輪は hud.js が描く */
cv.addEventListener('mousedown', e => { if (!flying_() || touch) return; e.preventDefault(); if (e.button === 2) { thumb.fire = true; return; } if (e.button || stick.id !== null) return; Object.assign(stick, { id: 'mouse', list: false, at: performance.now(), far: 0, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }); });
addEventListener('mousemove', e => { if (stick.id !== 'mouse') return; if (!(e.buttons & 1)) return letGo({ pointerId: 'mouse', type: 'pointercancel' }); let dx = e.clientX - stick.x0, dy = e.clientY - stick.y0; const m = Math.hypot(dx, dy), M = 6 + (FEEL[prefs.feel] || FEEL[1])[0]; stick.far = Math.max(stick.far, m); if (m > M) { stick.x0 += dx * (1 - M / m); stick.y0 += dy * (1 - M / m); dx *= M / m; dy *= M / m; } stick.dx = dx; stick.dy = dy; });
addEventListener('mouseup', e => { if (e.button === 2) { if (!touch) thumb.fire = false; } else if (stick.id === 'mouse') letGo({ pointerId: 'mouse', type: 'pointerup', clientX: e.clientX, clientY: e.clientY }); });
cv.addEventListener('wheel', e => { if (!flying_()) return; e.preventDefault(); GRIP.nudge(clamp(-e.deltaY, -120, 120) * .0009); }, { passive: false });
const letGo = e => { if (e.pointerId !== stick.id) return; if (e.type === 'pointerup' && stick.far < 10 && performance.now() - stick.at < 260) HANDS.tap(PAGE.x(e), PAGE.y(e)); stick.id = null; stick.dx = stick.dy = 0; $('ring').hidden = $('knob').hidden = true; };
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, lone(e => { if (!stick.list) letGo(e); }));
const press = (id, on) => { if (id === 'flare' && on && !thumb.flare) askFlare(); thumb[id] = on; $(id).classList.toggle('hit', on); }, release = () => { for (const k in thumb) press(k, false); GRIP.drop(); };
for (const id of ['fire', 'brake', 'flare', 'msl']) HOLDS.push([$(id), () => thumb[id], () => press(id, false)]);
for (const id of Object.keys(thumb)) if (id !== 'look') { $(id).addEventListener('pointerdown', e => { grab($(id), e); press(id, true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $(id).addEventListener(t, () => press(id, false)); }
/* 押すたびに1回だけ効くボタン */
$('msl').addEventListener('pointerdown', e => { grab($('msl'), e); askMissile(); thumb.msl = true; $('msl').classList.add('hit'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('msl').addEventListener(t, () => { thumb.msl = false; $('msl').classList.remove('hit'); });
/* 機動の一覧。開いている間は時間をゆっくり進める。一覧の中は「押した瞬間」に効かせる。離した時(click)だと、一覧を開いた指がそのまま下の項目を選んでしまう。外を押せば閉じる */
const openMoves = on => { if (on) fillMoves(); $('moves').hidden = !on; $('move').setAttribute('aria-expanded', on); };
/* 触る時の一覧は、役目ごとに3段に分け、いつ使う物かを添える。今の形に合う段が明るい */
const SHELF = [[$t('input_1'), { boom: $t('input_2'), hiyo: $t('input_3'), loyo: $t('input_4') }], [$t('input_5'), { break: $t('input_6'), barrel: $t('input_7'), scissors: $t('input_8'), spiral: $t('input_9') }], [$t('input_10'), { immel: $t('input_11'), splits: $t('input_12'), extend: $t('input_13') }]];
function shelfNow() {                         // 0 攻め 1 守り 2 切り替え
  const w = fight, me = w?.me; if (!me || !me.alive) return -1; const X = w.rush; if (X && (X.hunter || X.atk) || inbound(w, me)) return 1; const e = w.foe; if (!e?.alive) return -1; const s = aimAt(me, e, 0); return s.off < 1.2 && s.r < 1900 * HUNT.wide(me) || s.r < 2600 * HUNT.wide(me) && me.pos[1] - e.pos[1] > boomRoom(me) ? 0 : 2;
}
/* おおまかな見込み。だめなら薄く出す(押せば、足りない物を知らせる) */
function cannot(id) { const w = fight, me = w?.me; if (!me?.alive) return false; const room = me.pos[1] - me.ground, e = w.foe, s = e?.alive ? aimAt(me, e, 0) : null; return id === 'immel' ? me.V < me.best.vs * 1.18 : id === 'splits' ? room < me.V * me.V / (G0 * Math.max(2, me.p.tol - 1)) * 2 + 280 : id === 'spiral' ? room < 650 : id === 'boom' ? !s || !me.ammo : id === 'hiyo' || id === 'loyo' ? !s || s.off > 1.75 : false; }
function fillMoves() {                         // 今の帯の機動を並べる。僚機がいれば、もう一方の帯へ替えるボタンを頭に付ける
  const make = (html, f, cls) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; if (cls) b.className = cls; b.go = f; b.addEventListener('pointerdown', e => { e.preventDefault(); f(); }); b.onclick = e => { if (!e.detail) f(); }; return b; }, now = fight?.me?.move?.id, art = id => typeof MANUAL === 'object' ? MANUAL.art(id) : '', long = (s, n) => LANG === 'ja' && n > 3 && s.length > 5 ? `<u>${s}</u>` : s, go = id => () => { openMoves(false); doMove(id); }, flip = canPair() ? [make(band === 'pair' ? $t('input_14') : $t('input_15'), flipBand, 'flip')] : []; $('moves').classList.toggle('shelf', band !== 'pair');
  if (band === 'pair') return $('moves').replaceChildren(...flip, ...bandList().map((m, i) => make(`${m.id === now ? `<b>${$t('input_16')}</b>` : touch ? art(m.id) : `<b>${i + 1}</b>`}${m.name}`, go(m.id), m.id === now ? 'now' : '')));
  const hot = shelfNow(); $('moves').replaceChildren(...flip, ...SHELF.map(([name, L], i) => { const d = document.createElement('div'); d.className = i === hot ? 'hot' : ''; d.innerHTML = `<i>${name}</i>`; for (const [id, when] of Object.entries(L)) d.append(make(`${art(id)}${long(MOVE[id].short, Object.keys(L).length)}<b>${id === now ? $t('input_16') : when}</b>`, go(id), id === now ? 'now' : cannot(id) ? 'dim' : '')); return d; }));
}
fillMoves(); $('duo').addEventListener('pointerdown', e => { e.preventDefault(); if (duo) doMove(duo); });
/* 요기에게 하는 명령。3つを並べ、何をするのかを添える。いまの命令に枠が付く */
const TELL = { cover: [$t('input_17'), $t('input_18')], mine: [$t('input_1'), $t('input_19')], free: [$t('input_20'), $t('input_21')] };
const openOrders = on => { if (on) fillOrders(); $('orders').hidden = !on; $('order').setAttribute('aria-expanded', on); };
function fillOrders() { $('orders').replaceChildren(...Object.entries(TELL).map(([k, [a, b]]) => { const q = document.createElement('button'), f = () => { openOrders(false); orderTeam(k); }; q.type = 'button'; q.innerHTML = `${a}<small>${k === 'mine' && fight?.dry ? $t('input_22') : b}</small>`; q.go = f; if (k === 'mine' && fight?.dry) q.classList.add('now'); q.setAttribute('aria-pressed', fight?.order === k); q.addEventListener('pointerdown', e => { e.preventDefault(); f(); }); q.onclick = e => { if (!e.detail) f(); }; return q; })); }
/* 軽く押せば一覧が開く。押したまま滑らせて、離した所の物を選んでもよい */
for (const [btn, box, open] of [['move', 'moves', openMoves], ['order', 'orders', openOrders]]) {
  let from = null, over = null; const M = $(btn), light = b => { if (b === over) return; over?.classList.remove('over'); over = b; b?.classList.add('over'); };
  M.addEventListener('pointerdown', e => { e.preventDefault(); open($(box).hidden); from = $(box).hidden ? null : [PAGE.x(e), PAGE.y(e)]; shot(1700, .04, .28); });
  M.addEventListener('pointermove', e => { if (from && (over || Math.hypot(PAGE.x(e) - from[0], PAGE.y(e) - from[1]) > 22)) light(PAGE.at(PAGE.x(e), PAGE.y(e))?.closest?.(`#${box} button`) || null); });
  for (const t of ['pointerup', 'pointercancel']) M.addEventListener(t, () => { const b = t === 'pointerup' ? over : null; light(null); from = null; b?.go(); });
}
$('tip').addEventListener('pointerdown', e => { e.preventDefault(); doMove($('tip').dataset.id); });
/* 급강하。一度押せば、上がって突っ込み、抜けるまで続く。その間に押せば止まる(光らせるのは grip.js) */
$('boom').addEventListener('pointerdown', e => { grab($('boom'), e); doMove('boom'); });
/* 残りの数と、今押してよいかをボタンに出す。go もうすぐ、または撃てる  now いま  out 使えない。狙われている間の플레어も now にする */
let armShown = ''; const stateOf = (b, on) => { for (const c of ['lock', 'go', 'now', 'out']) b.classList.toggle(c, c === on); };
function showArms(me) {
  const A = me.msl, G = GROUND.aiming() ? GROUND.button(me) : null, [word, n, on] = G ? [G[1], G[2], G[3]] : A ? [$t('input_23'), A.n, !A.n ? 'out' : A.on ? ['lock', 'go', 'now'][cue.ok] : ''] : [$t('input_23'), 0, 'out'], hot = me.flares > 0 && !!inbound(fight, me), s = [word, n, on, me.flares, hot].join(); if (s === armShown) return; armShown = s;
  $('mslWord').textContent = word; $('mslN').textContent = n ? `×${n}` : $t('input_24'); stateOf($('msl'), on); $('flareN').textContent = me.flares || $t('input_24'); stateOf($('flare'), !me.flares ? 'out' : hot ? 'now' : ''); label($('flare'), hot ? $t('input_25') : $t('input_26'));
}

/* 続けて触っても、画面が拡大されないようにする。戦いの間は、触った瞬間にブラウザの仕事を止める(ポインターの知らせはその前に届いている)。
   ほかの画面では、2本指と、釦でない所の2度押しだけを止める。書式の touch-action だけでは、iPhone が見落とすことがある */
{
  const stop = e => { if (e.cancelable) e.preventDefault(); }, O = { passive: false }; let last = 0;
  document.addEventListener('touchstart', e => { if (e.touches.length > 1 || flying_() && !e.target.closest?.('#top,#quit,#redo')) stop(e); }, O);
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || flying_()) stop(e); }, O);
  document.addEventListener('touchend', e => { const t = performance.now(), near = t - last < 380; last = t; if (near && !e.target.closest?.('button,a,input,textarea,summary,label,video')) stop(e); }, O);
  for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, stop, O);
}
const flying_ = () => mode === 'fight' && !UI.resting() && !RU.pick;

/* 画面を横に倒している間の、指での送り。ふつうはブラウザが送り、その時は pointercancel が来る。26px なぞっても一覧が動いていなければ、ここで代わりに送る。
   送った指を離した時に、下のボタンが押されたことにならないようにする */
{
  let s = null; const listOf = el => { for (let p = el; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p; return null; };
  addEventListener('pointerdown', e => { s = null; if (!PAGE.laid || e.pointerType !== 'touch' || mode === 'fight' && !paused && !RU.pick) return; const el = listOf(e.target); if (el) s = { id: e.pointerId, el, y: PAGE.y(e), y0: PAGE.y(e), top: el.scrollTop, on: false }; }, true);
  addEventListener('pointermove', e => { if (!s || e.pointerId !== s.id) return; const y = PAGE.y(e); if (!s.on) { if (Math.abs(y - s.y0) < 26) return; if (Math.abs(s.el.scrollTop - s.top) > 1) { s = null; return; } s.on = true; s.y = y; } s.el.scrollTop -= y - s.y; s.y = y; }, true);
  const end = e => { if (!s || e.pointerId !== s.id) return; if (s.on && e.type === 'pointerup') { const stop = c => { c.preventDefault(); c.stopPropagation(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 350); } s = null; };
  addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
}
