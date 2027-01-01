'use strict';
/* ==================================================================
   入力。e.code で見るので、日本語・韓国語入力のままでも効く
   ================================================================== */
const held = new Set(), coarse = matchMedia('(pointer: coarse)'); let touch = coarse.matches;
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'f', KeyJ: 'f', KeyX: 'b', KeyK: 'b', KeyC: 'v', KeyL: 'v', KeyZ: 'e', KeyU: 'e', KeyG: 'g', KeyO: 'g' };
const ORDER_KEY = { KeyQ: 'cover', KeyE: 'mine', KeyR: 'free' };      // 編隊戦の時だけ
const stick = { id: null, x0: 0, y0: 0, dx: 0, dy: 0, z: 1, mute: false }, thumb = { fire: false, brake: false, look: false, flare: false, msl: false };
const once = { msl: 0, keep: 0, flare: 0, wait: 0 };       // 押した瞬間に効く物。msl は、まだ捉えていない時に押しても、少しの間覚えておいて、捉えた瞬間に撃つ。押し続ければ、離すまで待つ(keep)。続きは arms.js の askArms
const ASK = 1.6, askMissile = () => { const air = !GROUND.aiming(); once.msl = air ? ASK : .35; once.keep = air ? 1 : 0; if (air && !fight?.me.msl?.on) shot(1500, .04, .3); }, holdsMissile = () => thumb.msl || held.has('KeyF') || held.has('KeyI') || !!down('m'), askFlare = () => { once.flare = 1; once.wait = .45; };
const down = k => { for (const c of held) if (KEYS[c] === k) return 1; return 0; };
const FEEL = [[56, 1.45], [44, 1.25], [32, 1.1]];      // 指の幅 px と曲がり具合。小さく動かした時ほど細かく効く。prefs.feel 0 低い 1 普通 2 高い
function keys() {                             // y は「機首上げ」が +
  if (KC.on && KC.K.full && !fight?.over) return { x: 0, y: 0, fire: false, brake: false, look: false, easy: false, msl: false, flare: false };      // エースを落とした場面の間は、まっすぐ飛ばせておく
  let x = down('r') - down('l'), y = down('u') - down('d'); const m = Math.hypot(stick.dx, stick.dy);
  if (stick.id !== null && !stick.mute && m > 6) { const [far, bend] = FEEL[prefs.feel] || FEEL[1], k = Math.min(1, (m - 6) / (far * stick.z)) ** bend; x = stick.dx / m * k; y = -stick.dy / m * k; }
  if ((prefs.ctl === 'direct') !== prefs.flip) y = -y;                                       // 直接操縦は操縦桿と同じで、手前に引くと機首上げ
  const T = GRIP.read();
  return { x, y, quick: stick.id !== null ? 10 : 0, help: HANDS.help(), fire: !!down('f') || thumb.fire || HANDS.gun(), thr: T ? T.thr : undefined, brake: !!down('b') || thumb.brake || !!T?.brake, look: !!down('v') || thumb.look, easy: !!down('e'), msl: once.msl > 0 || holdsMissile() && GROUND.aiming(), seek: once.msl > 0 && !!fight?.hot && !!fight.me.msl?.n && !holdT(fight) && !GROUND.aiming(), flare: !!once.flare };
}
/* 狙いを付けると画角が絞られ、同じだけ曲がっても画面では倍近く動く。その分、指を遠くまで動かさないと曲がらないようにして、細かく合わせやすくする(行き先に倒す時だけ。左右がロールになる操縦では変えない)
   stick.z は指の幅の倍率。桿の輪はその半分だけ広がり、広がった分だけ薄くなる。狙われている間は画角が絞られず(game.js の zoomTo)、後ろに付かれた時とミサイルが来た時も元の幅に戻すので、逃げる時はいつもどおり大きく曲がる */
const ringZ = () => 1 + (stick.z - 1) / 2;
function soften(dt) {
  const w = fight, me = w.me, on = cam.zoom && !cam.pit && prefs.ctl !== 'direct' && me.alive && !me.move && !w.over && !w.rush?.hunter && !inbound(w, me), want = on ? clamp(Math.tan(30 * DEG) / Math.tan(view.fov * DEG / 2), 1, 2) ** .75 : 1;
  const z = stick.z + clamp(want - stick.z, -6 * dt, 1.8 * dt); if (z !== stick.z) { stick.z = z; const r = $('ring').style; r.scale = ringZ().toFixed(3); r.backgroundColor = `rgba(6,16,34,${(.18 - .20 * (z - 1)).toFixed(3)})`; }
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
/* 右の釦が並ぶ所より左が、操縦桿の場所。釦を外した右の親指は、桿にしない(mute)。軽くたたいて表的を選ぶことだけはできる。비행 일지 は左手用と片手用の並びがあるので、どこでも桿にする */
const reachX = () => TALE ? 1e9 : Math.max(W / 2, W - SR - (H < 480 ? 270 : 300)), mine_ = t => PAGE.x(t) < reachX();
const take = (id, x, y, list) => { Object.assign(stick, { id, list, mute: x >= reachX(), at: performance.now(), seen: performance.now(), far: 0, x, y, x0: x, y0: y, dx: 0, dy: 0 }); if (stick.mute) return; place($('ring'), x, y); place($('knob'), x, y); };
const drag = (x, y) => {
  if (x === stick.x && y === stick.y) return; Object.assign(stick, { x, y, seen: performance.now() }); let dx = x - stick.x0, dy = y - stick.y0; const m = Math.hypot(dx, dy), M = 6 + (FEEL[prefs.feel] || FEEL[1])[0] * stick.z; stick.far = Math.max(stick.far, m); if (stick.mute) return;
  if (m > M) { stick.x0 += dx * (1 - M / m); stick.y0 += dy * (1 - M / m); dx *= M / m; dy *= M / m; place($('ring'), stick.x0, stick.y0); }
  stick.dx = dx; stick.dy = dy; place($('knob'), stick.x0 + dx, stick.y0 + dy);
};
/* 触っている指。離した知らせだけを頼りにすると、それが届かなかった時に桿が倒れた所で固まり、次の判まで動かせない。
   iPhone では、1本を離すのと同時に別の指が触れた時や、端末が触る操作を途中で打ち切った時に、その知らせが抜ける(WebKit 277486、239014)。
   けれど触る知らせにはいつも、その瞬間に画面にある指の一覧(e.touches)が付いている。だから桿は一覧から読み、何かが届くたびに、もう無い指が押していた物を放す
     HOLDS  押している間だけ効く釦。[釦, 押しているか, 放す](grip.js も足す)
     met    知っている指。一覧にあるのに知らない指は、触れた知らせの方が抜けている
   桿が空いていれば、左半分に置いたままの指がそのまま桿になる(判が替わっても、置き直さなくてよい)。真ん中より右の指が桿になっている時や、2.5秒も動きの無い指は、左に来た新しい指に譲る。釦を外した右の親指は場所をふさがない */
const LISTED = 'ontouchstart' in window, HOLDS = [], met = new Set(), left_ = t => PAGE.x(t) < W / 2;
function feel(e) {
  const L = Array.from(e.touches), born = e.type === 'touchstart' ? Array.from(e.changedTouches, t => t.identifier) : [], new_ = t => born.includes(t.identifier) || !met.has(t.identifier); if (stick.list && born.includes(stick.id)) letGo({ pointerId: stick.id });      // 前の指が残したままの番号で、新しい指が来た
  for (const [el, on, off] of HOLDS) if (on() && !L.some(t => el.contains(t.target))) off(e);
  if (stick.id === null || stick.list) {
    const t = L.find(t => t.identifier === stick.id && t.target === pad); if (t) drag(PAGE.x(t), PAGE.y(t)); else if (stick.id !== null) { const q = e.type === 'touchend' && Array.from(e.changedTouches).find(t => t.identifier === stick.id); letGo({ pointerId: stick.id, type: q ? 'pointerup' : '', clientX: q?.clientX, clientY: q?.clientY }); }
    const free = stick.id === null, may = q => free ? new_(q) || left_(q) : stick.mute || new_(q) && left_(q) && (!left_(t) || performance.now() - stick.seen > 2500), n = flying_() && (L.find(q => q !== t && q.target === pad && mine_(q) && may(q)) || free && L.find(q => q.target === pad && new_(q))); if (n) take(n.identifier, PAGE.x(n), PAGE.y(n), true);
  }
  if (flying_() && !thumb.fire && L.some(t => new_(t) && $('fire').contains(t.target))) press('fire', true); met.clear(); for (const t of L) met.add(t.identifier);
}
if (LISTED) for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(t, feel, { capture: true, passive: true });
const adrift = () => { letGo({ pointerId: stick.id }); feel({ type: '', touches: [], changedTouches: [] }); };      // 画面を離れた。もう何も触っていない
/* ペンと、一覧の無いブラウザの指 */
const lone = f => e => { if (!LISTED || e.pointerType !== 'touch') f(e); };
pad.addEventListener('pointerdown', lone(e => { if (stick.id !== null) return; grab(pad, e); take(e.pointerId, PAGE.x(e), PAGE.y(e), false); })); pad.addEventListener('pointermove', lone(e => { if (e.pointerId === stick.id && !stick.list) drag(PAGE.x(e), PAGE.y(e)); }));
/* マウス。左の釦を押したまま引くと、触る時の操縦桿と同じに効く。右の釦で撃ち、ホイールで推力を変える。機体を軽く押せば表的になる。輪は hud.js が描く */
cv.addEventListener('mousedown', e => { if (!flying_() || touch) return; e.preventDefault(); if (e.button === 2) { thumb.fire = true; return; } if (e.button || stick.id !== null) return; Object.assign(stick, { id: 'mouse', list: false, mute: false, at: performance.now(), far: 0, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }); });
addEventListener('mousemove', e => { if (stick.id !== 'mouse') return; if (!(e.buttons & 1)) return letGo({ pointerId: 'mouse', type: 'pointercancel' }); let dx = e.clientX - stick.x0, dy = e.clientY - stick.y0; const m = Math.hypot(dx, dy), M = 6 + (FEEL[prefs.feel] || FEEL[1])[0] * stick.z; stick.far = Math.max(stick.far, m); if (m > M) { stick.x0 += dx * (1 - M / m); stick.y0 += dy * (1 - M / m); dx *= M / m; dy *= M / m; } stick.dx = dx; stick.dy = dy; });
addEventListener('mouseup', e => { if (e.button === 2) { if (!touch) thumb.fire = false; } else if (stick.id === 'mouse') letGo({ pointerId: 'mouse', type: 'pointerup', clientX: e.clientX, clientY: e.clientY }); });
cv.addEventListener('wheel', e => { if (!flying_()) return; e.preventDefault(); GRIP.nudge(clamp(-e.deltaY, -120, 120) * .0009); }, { passive: false });
const letGo = e => { if (e.pointerId !== stick.id) return; if (e.type === 'pointerup' && stick.far < 10 && performance.now() - stick.at < 260) HANDS.tap(PAGE.x(e), PAGE.y(e)); stick.id = null; stick.mute = false; stick.dx = stick.dy = 0; $('ring').hidden = $('knob').hidden = true; };
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, lone(e => { if (!stick.list) letGo(e); }));
const press = (id, on) => { if (id === 'flare' && on && !thumb.flare) askFlare(); thumb[id] = on; $(id).classList.toggle('hit', on); }, release = () => { for (const k in thumb) press(k, false); GRIP.drop(); };
for (const id of ['fire', 'brake', 'flare', 'msl']) HOLDS.push([$(id), () => thumb[id], () => press(id, false)]);
for (const id of Object.keys(thumb)) if (id !== 'look') { $(id).addEventListener('pointerdown', e => { grab($(id), e); press(id, true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $(id).addEventListener(t, () => press(id, false)); }
/* 押すたびに1回だけ効くボタン */
$('msl').addEventListener('pointerdown', e => { grab($('msl'), e); askMissile(); thumb.msl = true; $('msl').classList.add('hit'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('msl').addEventListener(t, () => { thumb.msl = false; $('msl').classList.remove('hit'); });
/* 기동 は、弾いて使うだけ。1950年代の編だけは、まだ一覧(#moves)からも選べて、左右とも急旋回のまま(PICKS)。その編の操作も替える時は、PICKS と、それを見ている所を一緒に消す */
const PICKS = FIFTY;
/* 機動の一覧。開いている間は時間をゆっくり進める。一覧の中は「押した瞬間」に効かせる。離した時(click)だと、一覧を開いた指がそのまま下の項目を選んでしまう。外を押せば閉じる */
let flickOff = () => {}; const openMoves = on => { flickOff(); if (!PICKS) return; if (on) fillMoves(); $('moves').hidden = !on; $('move').setAttribute('aria-expanded', on); };
/* 弾く向きと、その機動。右から反時計回りに45度ずつ。[機動, 曲がる側(右 1、左 -1)]。1つの向きに1つだけ置き、どちらへ曲がるかは左の親指の向きで決める(moves.js の startMove)
   左右は切り返しの守り。右で急に曲がり、寄ってきたら左でシザースへつなぐ。上は宙返り、下は裏返って降りる。左の斜めは攻め、右の斜めは守り
   右下は、後ろに付かれていれば 스파이럴、そうでなければ 이탈。どちらも遅くなった時に下へ抜ける物で、同時には要らない */
const WAYS = PICKS ? [['break', 1], ['barrel'], ['immel'], ['hiyo'], ['break', -1], ['loyo'], ['splits'], ['spiral']] : [['break'], ['barrel'], ['immel'], ['hiyo'], ['scissors'], ['loyo'], ['splits'], ['spiral']];
const PAIRWAYS = [['break'], ['cross'], ['brack'], ['sand'], ['split'], 0, ['drag'], 0];      // 편대 기동 の訓練の間
const sixed = () => { const w = fight, me = w.me; return !!w.rush?.hunter || !!inbound(w, me) || w.them.some(o => { if (!o.alive || o.ward) return false; const s = aimAt(me, o, 0); return s.off > 1.3 && s.tail < .8 && s.r < 2600 * HUNT.wide(me); }); };      // 誰かが後ろからこちらを向いている
const wayAt = i => { if (PICKS) return WAYS[i]; const q = (band === 'pair' ? PAIRWAYS : WAYS)[i]; if (!q || q[0] !== 'spiral' || !fight) return q; const id = fight.drill?.want || hint.id; return id === 'spiral' || id !== 'extend' && sixed() ? q : ['extend']; };
const waySlot = id => MOVE[id]?.pair ? PAIRWAYS.findIndex(q => q && q[0] === id) : WAYS.findIndex(q => q[0] === (id === 'extend' && !PICKS ? 'spiral' : id)), wayName = id => $t('way_' + waySlot(id));
const wayArt = id => { const i = waySlot(id); return i < 0 ? '' : `<svg class="wy" viewBox="0 0 16 16" aria-hidden="true"${i ? ` style="rotate:${-45 * i}deg"` : ''}><path d="${i || !PICKS ? 'M2 8h11M9 4l4 4-4 4' : 'M2 8h12M5 4.500L1.500 8 5 11.500M11 4.500L14.500 8 11 11.500'}"/></svg>`; };      // 名前に添える矢印
/* 触る時の一覧は、役目ごとに3段に分け、いつ使う物かと、弾く向きを添える。今の形に合う段が明るい */
const SHELF = [[$t('input_1'), { boom: $t('input_2'), hiyo: $t('input_3'), loyo: $t('input_4') }], [$t('input_5'), { break: $t('input_6'), barrel: $t('input_7'), scissors: $t('input_8'), spiral: $t('input_9') }], [$t('input_10'), { immel: $t('input_11'), splits: $t('input_12'), extend: $t('input_13') }]];
function shelfNow() {                         // 0 攻め 1 守り 2 切り替え
  const w = fight, me = w?.me; if (!me || !me.alive) return -1; if (w.play?.shelf) return w.play.shelf(); const X = w.rush; if (X && (X.hunter || X.atk) || inbound(w, me)) return 1; const e = w.foe; if (!e?.alive) return -1; const s = aimAt(me, e, 0); return s.off < 1.2 && s.r < 1900 * HUNT.wide(me) || s.r < 2600 * HUNT.wide(me) && me.pos[1] - e.pos[1] > boomRoom(me) ? 0 : 2;
}
/* おおまかな見込み。だめなら薄く出す(押せば、足りない物を知らせる) */
function cannot(id) { const w = fight, me = w?.me; if (!me?.alive) return false; { const q = w.play?.cannot?.(id) ?? null; if (q !== null) return q; } const room = me.pos[1] - me.ground, e = w.foe, s = e?.alive ? aimAt(me, e, 0) : null; return id === 'immel' ? me.V < me.best.vs * 1.18 : id === 'splits' ? room < me.V * me.V / (G0 * Math.max(2, me.p.tol - 1)) * 2 + 280 : id === 'spiral' ? room < 650 : id === 'boom' ? !s || !me.ammo : id === 'hiyo' || id === 'loyo' ? !s || s.off > 1.75 : false; }
function fillMoves() {                         // 今の帯の機動を並べる。僚機がいれば、もう一方の帯へ替えるボタンを頭に付ける
  if (!PICKS) return; const make = (html, f, cls) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; if (cls) b.className = cls; b.go = f; b.addEventListener('pointerdown', e => { e.preventDefault(); f(); }); b.onclick = e => { if (!e.detail) f(); }; return b; }, now = fight?.me?.move?.id, art = id => typeof MANUAL === 'object' ? MANUAL.art(id) : '', long = (s, n) => LANG === 'ja' && n > 3 && s.length > 5 ? `<u>${s}</u>` : s, go = id => () => { openMoves(false); if (!RUNLOG.learn.listed) RUNLOG.learn.listed = 1; doMove(id); }, flip = canPair() ? [make(band === 'pair' ? $t('input_14') : $t('input_15'), flipBand, 'flip')] : []; $('moves').classList.toggle('shelf', band !== 'pair');
  if (band === 'pair') return $('moves').replaceChildren(...flip, ...bandList().map((m, i) => make(`${m.id === now ? `<b>${$t('input_16')}</b>` : touch ? art(m.id) : `<b>${i + 1}</b>`}${m.name}`, go(m.id), m.id === now ? 'now' : '')));
  const hot = shelfNow(); $('moves').replaceChildren(...flip, ...SHELF.map(([name, L], i) => { const d = document.createElement('div'); d.className = i === hot ? 'hot' : ''; d.innerHTML = `<i>${name}</i>`; for (const [id, when] of Object.entries(L)) d.append(make(`${art(id)}${long(MOVE[id].short, Object.keys(L).length)}<b>${touch && id !== now ? wayArt(id) : ''}${id === now ? $t('input_16') : when}</b>`, go(id), id === now ? 'now' : cannot(id) ? 'dim' : '')); return d; }));
}
fillMoves(); $('duo').addEventListener('pointerdown', e => { e.preventDefault(); if (duo) doMove(duo); });
/* 요기에게 하는 명령。3つを並べ、何をするのかを添える。いまの命令に枠が付く */
const TELL = { cover: [$t('input_17'), $t('input_18')], mine: [$t('input_1'), $t('input_19')], free: [$t('input_20'), $t('input_21')] };
const openOrders = on => { if (on) fillOrders(); $('orders').hidden = !on; $('order').setAttribute('aria-expanded', on); };
function fillOrders() { $('orders').replaceChildren(...Object.entries(TELL).map(([k, [a, b]]) => { const q = document.createElement('button'), f = () => { openOrders(false); orderTeam(k); }; q.type = 'button'; q.innerHTML = `${a}<small>${k === 'mine' && fight?.dry ? $t('input_22') : b}</small>`; q.go = f; if (k === 'mine' && fight?.dry) q.classList.add('now'); q.setAttribute('aria-pressed', fight?.order === k); q.addEventListener('pointerdown', e => { e.preventDefault(); f(); }); q.onclick = e => { if (!e.detail) f(); }; return q; })); }
/* 軽く押せば一覧が開く。押したまま滑らせて、離した所の物を選んでもよい(1950年代の編の 기동 は、편대 기동 を選んでいる時だけ。ふだんは弾く) */
for (const [btn, box, open, mine] of [...PICKS ? [['move', 'moves', openMoves, () => band === 'pair']] : [], ['order', 'orders', openOrders, () => true]]) {
  let from = null, over = null; const M = $(btn), light = b => { if (b === over) return; over?.classList.remove('over'); over = b; b?.classList.add('over'); };
  M.addEventListener('pointerdown', e => { if (!mine()) return; e.preventDefault(); open($(box).hidden); from = $(box).hidden ? null : [PAGE.x(e), PAGE.y(e)]; shot(1700, .04, .28); });
  M.addEventListener('pointermove', e => { if (from && (over || Math.hypot(PAGE.x(e) - from[0], PAGE.y(e) - from[1]) > 22)) light(PAGE.at(PAGE.x(e), PAGE.y(e))?.closest?.(`#${box} button`) || null); });
  for (const t of ['pointerup', 'pointercancel']) M.addEventListener(t, () => { const b = t === 'pointerup' ? over : null; light(null); from = null; b?.go(); });
}
/* 기동 の弾き。押したまま弾くと、その向きの機動がすぐ始まる。飛んでいる途中で弾けば、次の機動へつながる
   押し続けると、向きと機動の板(#wheel)が釦の左に出る。真ん中へ戻して離せば、やめる。軽く押しただけの時は、板を少しの間だけ見せる(1950年代の編では一覧が開く)。機動の間に軽く押せば止まる(급강하 と同じ)
   板には、いつ使うかも添える。守りの4つは、追われている時に自分の機体の下に出る言葉(rush.js)と同じ。今の形に合う仲間は薄い黄、いちばん合う1つは黄 */
const flickBox = document.createElement('div'); flickBox.id = 'wheel'; flickBox.hidden = true; flickBox.className = PICKS ? '' : 'say'; flickBox.setAttribute('aria-hidden', 'true'); $('pad').append(flickBox);
{
  const M = $('move'), FAR = 24, SLOW = 150, PEEK = 1800, tick = () => { shot(1900, .03, .22); try { navigator.vibrate?.(8); } catch {} }; let G = null, late = 0;      // FAR: これだけ動けば弾いたと見る(px)  SLOW: 板が出るまで(ms)  PEEK: 軽く押した時に板を見せておく長さ(ms)
  const KIN = { hiyo: 0, loyo: 0, break: 1, barrel: 1, scissors: 1, spiral: 1, immel: 2, splits: 2, extend: 2 }, WHEN = { break: $t('rush_17'), barrel: $t('rush_14'), scissors: $t('rush_16'), spiral: $t('rush_15'), hiyo: $t('input_3'), loyo: $t('input_4'), immel: $t('input_11'), splits: $t('input_12'), extend: $t('input_13') };
  if (!PICKS) { $('move').removeAttribute('aria-expanded'); $('move').querySelector('.ic').outerHTML = pic('flick'); }
  const wayOf = (x, y) => Math.hypot(x, y) < FAR ? -1 : (Math.round(Math.atan2(-y, x) * 4 / PI) + 8) % 8, flying = () => { const m = fight?.me.move; return m && (m.id !== 'boom' || !mayDive()) ? m : null; };
  const mark = () => { if (!G) return; for (const e of flickBox.children) e.classList.toggle('over', +e.dataset.w === G.way); const l = Math.hypot(G.dx, G.dy), k = Math.min(1, 13 / Math.max(1, l)); flickBox.querySelector('u').style.translate = `${G.dx * k}px ${G.dy * k}px`; };
  const show = () => {
    if (!fight) return; const hot = PICKS ? -1 : shelfNow(), best = PICKS ? '' : hint.id || prefs.tips && HUNT.BOOK[fight.rush?.hunter?.shape] || '';
    flickBox.innerHTML = [3, 2, 1, 4, -1, 0, 5, 6, 7].map(i => { const id = i < 0 ? '' : wayAt(i)?.[0]; return i < 0 ? `<i data-w="-1">${G ? '<u></u>' : $t('way_8')}</i>` : !id ? '<i></i>' : `<span data-w="${i}" data-id="${id}" class="${cannot(id) ? 'dim' : ''}${PICKS && i === 4 ? ' left' : ''}${id === best ? ' best' : !best && KIN[id] === hot ? ' hot' : ''}">${MANUAL.art(id)}${MOVE[id].short}${!PICKS && WHEN[id] ? `<small>${WHEN[id]}</small>` : ''}</span>`; }).join(''); flickBox.hidden = false; mark();
  };
  flickOff = () => { clearTimeout(late); if (G) clearTimeout(G.timer); G = null; flickBox.hidden = true; M.classList.remove('hit'); };
  const flick = way => { const q = wayAt(way); if (!q) return; const [id, side] = q, m = fight.me.move, L = RUNLOG.learn; if (!L.flick) { L.flick = 1; saveRun(); } if (m && m.id === id && (!side || m.side === side)) return; doMove(id, side); };
  const up = e => { if (!G || e.pointerId !== undefined && e.pointerId !== G.id) return; const { way, moved, t0 } = G; flickOff(); if (e.type !== 'pointerup' || !flying_()) return; if (way >= 0) return flick(way); if (moved) return; const m = flying(); if (m) return doMove(m.id); if (PICKS) return openMoves(true); if (e.timeStamp - t0 < 400) { show(); late = setTimeout(flickOff, PEEK); } };
  M.addEventListener('pointerdown', e => { if (PICKS && band === 'pair' || !fight) return; grab(M, e); shot(1700, .04, .28); if (!$('moves').hidden) return openMoves(false); const seen = !flickBox.hidden; flickOff(); G = { id: e.pointerId, x: PAGE.x(e), y: PAGE.y(e), dx: 0, dy: 0, way: -1, moved: false, t0: e.timeStamp, seen: e.timeStamp, timer: setTimeout(show, SLOW) }; if (seen) show(); M.classList.add('hit'); });
  M.addEventListener('pointermove', e => { if (!G || e.pointerId !== G.id) return; G.seen = e.timeStamp; G.dx = PAGE.x(e) - G.x; G.dy = PAGE.y(e) - G.y; const w = wayOf(G.dx, G.dy); if (w !== G.way) { G.way = w; if (w >= 0) { G.moved = true; tick(); } } if (!flickBox.hidden) mark(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) M.addEventListener(t, up);
  HOLDS.push([M, () => !!G, e => up({ type: e.type === 'touchend' || e.timeStamp - G.seen < 700 ? 'pointerup' : 'pointercancel' })]);      // 離した知らせが抜けた時。すぐ気付けば弾いたことにし、遅ければやめたことにする
}
if (PICKS) $('tip').addEventListener('pointerdown', e => { e.preventDefault(); doMove($('tip').dataset.id); }); else $('tip').classList.add('sign');      // ふだんは、弾く向きの矢印を付けた札で、押す物ではない
/* 급강하。一度押せば、上がって突っ込み、抜けるまで続く。その間に押せば止まる(光らせるのは grip.js) */
$('boom').addEventListener('pointerdown', e => { grab($('boom'), e); doMove('boom'); });
/* 残りの数と、今押してよいかをボタンに出す。go もうすぐ、または撃てる  now いま  late まだ撃てない  out 使えない。미사일 は、押して待つ間は 조준 중、捉えたら 락온、当たる見込みが高ければ 지금 */
let armShown = ''; const stateOf = (b, on) => { for (const c of ['lock', 'go', 'now', 'late', 'out']) b.classList.toggle(c, c === on); };
function showArms(me) {
  const A = me.msl, G = GROUND.aiming() ? GROUND.button(me) : null, [word, n, on] = G ? [G[1], G[2], G[3]] : A ? [A.on && A.n ? cue.ok === 2 ? $t('input_25') : $t('input_30') : once.msl > 0 && A.n ? $t('input_28') : $t('input_23'), A.n, !A.n ? 'out' : !fight.hot || holdT(fight) ? 'late' : A.on ? ['lock', 'go', 'now'][cue.ok] : once.msl > 0 ? 'go' : ''] : [$t('input_23'), 0, 'out'], late = A && A.n && !G ? holdT(fight) : 0, F = !me.flares ? 'out' : ALERT.st === 'now' ? 'now' : ALERT.st && ALERT.flare && !ALERT.done ? 'go' : '', s = [word, n, on, late, me.flares, F].join(); if (s === armShown) return; armShown = s;
  $('mslWord').textContent = word; $('mslN').textContent = late ? $t('input_29', late) : n ? `×${n}` : $t('input_24'); stateOf($('msl'), on); $('flareN').textContent = me.flares || $t('input_24'); stateOf($('flare'), F); label($('flare'), F === 'now' ? $t('input_25') : F === 'go' ? $t('input_27') : $t('input_26'));      // 락온 で 준비、まき時に 지금
}

/* 続けて触っても、画面が拡大されないようにする。戦いの間は、触った瞬間にブラウザの仕事を止める(ポインターの知らせはその前に届いている)。
   ほかの画面では、2本指と、釦でない所の2度押しだけを止める。書式の touch-action だけでは、iPhone が見落とすことがある */
{
  const stop = e => { if (e.cancelable) e.preventDefault(); }, O = { passive: false }; let last = 0;
  document.addEventListener('touchstart', e => { if (e.touches.length > 1 || flying_() && !e.target.closest?.('#top,#quit,#redo,#ff')) stop(e); }, O);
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
