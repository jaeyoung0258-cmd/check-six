'use strict';
/* ==================================================================
   入力。e.code で見るので、日本語・韓国語入力のままでも効く
   ================================================================== */
const held = new Set(), coarse = matchMedia('(pointer: coarse)'); let touch = coarse.matches;
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'f', KeyJ: 'f', KeyX: 'b', KeyK: 'b', KeyC: 'v', KeyL: 'v', KeyZ: 'e', KeyU: 'e', KeyG: 'g', KeyO: 'g' };
const ORDER_KEY = { KeyQ: 'cover', KeyE: 'mine', KeyR: 'free' };      // 編隊戦の時だけ
const stick = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 }, thumb = { fire: false, brake: false, look: false, flare: false };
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
  return { x, y, quick: stick.id !== null ? 10 : 0, help: HANDS.help(), fire: !!down('f') || thumb.fire || HANDS.gun(), thr: T ? T.thr : undefined, brake: !!down('b') || thumb.brake || !!T?.brake, look: !!down('v') || thumb.look, easy: !!down('e'), msl: once.msl > 0, flare: !!once.flare };
}
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (mode === 'review') return reviewKey(e); if (mode === 'drill') return drillKey(e); if (mode === 'demo') return demoKey(e); if (e.code === 'KeyM' && !e.repeat) return toggleSound();
  if (mode === 'fight') {
    if (RU.pick && !paused && (cardKey(e) || !['KeyP', 'Escape', 'Enter', 'Space', 'Tab'].includes(e.code))) return; if (RU.pick && !paused && /Enter|Space|Tab/.test(e.code)) return;
    if (KEYS[e.code]) { if (KEYS[e.code] === 'g' && !e.repeat) askFlare(); held.add(e.code); if (touch) { touch = false; $('pad').hidden = true; } e.preventDefault(); if (paused) pause(false); }
    else if (e.repeat) return; else if (e.code === 'Escape' && fight.drill) { quitCase(); e.preventDefault(); } else if (e.code === 'KeyP' || e.code === 'Escape') { pause(!paused); e.preventDefault(); } else if (e.code === 'KeyF' || e.code === 'KeyI') { if (paused) pause(false); askMissile(); } else if (/^(Digit|Numpad)[1-9]$/.test(e.code)) { const m = bandList()[+e.code.slice(-1) - 1]; if (m) doMove(m.id); e.preventDefault(); } else if (e.code === 'Tab' && fight.team && !paused) { flipBand(); e.preventDefault(); } else if (e.code === 'KeyY') { if (duo) doMove(duo); } else if (e.code === 'KeyB' && fight.drill?.wait) redoDemo(); else if (e.code === 'KeyT') swapFoe(); else if (fight.team && ORDER_KEY[e.code]) orderTeam(ORDER_KEY[e.code]); else if (e.code === 'KeyV') toggleView(); else if (e.code === 'KeyH') setPref('hud', !prefs.hud);
  } else if (e.code === 'Space' && mode === 'end') e.preventDefault();                        // 撃ちっぱなしで再戦が始まるのを防ぐ
});
addEventListener('keyup', e => { held.delete(e.code); if (mode === 'end' && e.code === 'Space') e.preventDefault(); });
addEventListener('blur', () => { held.clear(); if (mode === 'fight' && !fight.over) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'fight' && !fight.over) pause(true); });
addEventListener('contextmenu', e => { if (mode === 'fight') e.preventDefault(); });
addEventListener('pointerdown', e => { if (e.pointerType) touch = e.pointerType === 'touch'; if (touch && mode === 'fight') $('pad').hidden = false; if (!$('moves').hidden && !e.target.closest?.('#moves,#move')) openMoves(false); }, true);

const pad = $('stick'), place = (el, x, y) => { const r = pad.getBoundingClientRect(); el.hidden = false; el.style.left = x - r.left + 'px'; el.style.top = y - r.top + 'px'; };
const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); };
pad.addEventListener('pointerdown', e => { if (stick.id !== null) return; stick.id = e.pointerId; stick.at = performance.now(); stick.far = 0; stick.x0 = e.clientX; stick.y0 = e.clientY; stick.dx = stick.dy = 0; grab(pad, e); place($('ring'), e.clientX, e.clientY); place($('knob'), e.clientX, e.clientY); });
pad.addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return;
  let dx = e.clientX - stick.x0, dy = e.clientY - stick.y0; const m = Math.hypot(dx, dy), M = 6 + (FEEL[prefs.feel] || FEEL[1])[0]; stick.far = Math.max(stick.far, m);
  if (m > M) { stick.x0 += dx * (1 - M / m); stick.y0 += dy * (1 - M / m); dx *= M / m; dy *= M / m; place($('ring'), stick.x0, stick.y0); }
  stick.dx = dx; stick.dy = dy; place($('knob'), stick.x0 + dx, stick.y0 + dy);
});
const letGo = e => { if (e.pointerId !== stick.id) return; if (e.type === 'pointerup' && stick.far < 10 && performance.now() - stick.at < 260) HANDS.tap(e.clientX, e.clientY); stick.id = null; stick.dx = stick.dy = 0; $('ring').hidden = $('knob').hidden = true; };
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, letGo);
const press = (id, on) => { if (id === 'flare' && on && !thumb.flare) askFlare(); thumb[id] = on; $(id).classList.toggle('hit', on); }, release = () => { for (const k in thumb) press(k, false); GRIP.drop(); };
for (const id of Object.keys(thumb)) if (id !== 'look') { $(id).addEventListener('pointerdown', e => { grab($(id), e); press(id, true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $(id).addEventListener(t, () => press(id, false)); }
/* 押すたびに1回だけ効くボタン */
$('msl').addEventListener('pointerdown', e => { grab($('msl'), e); askMissile(); $('msl').classList.add('hit'); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('msl').addEventListener(t, () => $('msl').classList.remove('hit'));
/* 機動の一覧。開いている間は時間をゆっくり進める。一覧の中は「押した瞬間」に効かせる。離した時(click)だと、一覧を開いた指がそのまま下の項目を選んでしまう。外を押せば閉じる */
const openMoves = on => { if (on) fillMoves(); $('moves').hidden = !on; $('move').setAttribute('aria-expanded', on); };
function fillMoves() {                         // 今の帯の機動を並べる。僚機がいれば、もう一方の帯へ替えるボタンを頭に付ける
  const make = (html, f, cls) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; if (cls) b.className = cls; b.addEventListener('pointerdown', e => { e.preventDefault(); f(); }); b.onclick = e => { if (!e.detail) f(); }; return b; }, now = fight?.me?.move?.id, L = bandList().map((m, i) => make(`<b>${m.id === now ? '멈추기' : i + 1}</b>${m.name}`, () => { openMoves(false); doMove(m.id); }, m.id === now ? 'now' : ''));
  $('moves').replaceChildren(...(canPair() ? [make(band === 'pair' ? '혼자 하는 기동 보기' : '요기와 함께하는 편대 기동 보기', flipBand, 'flip')] : []), ...L);
}
fillMoves(); $('duo').addEventListener('pointerdown', e => { e.preventDefault(); if (duo) doMove(duo); });
$('move').addEventListener('pointerdown', e => { e.preventDefault(); openMoves($('moves').hidden); });
$('tip').addEventListener('pointerdown', e => { e.preventDefault(); doMove($('tip').dataset.id); });
/* 残りの数と、今撃ってよいかをボタンに出す */
let armShown = '';
function showArms(me) {
  const A = me.msl, s = A ? [A.n, me.flares, A.on ? 1 + cue.ok : A.lock > 0 ? .5 : 0].join() : 'none'; if (s === armShown) return; armShown = s; if (!A) return;
  $('mslN').textContent = A.n ? `×${A.n}` : '없음'; $('flareN').textContent = me.flares || '없음'; $('msl').className = !A.n ? 'out' : A.on ? ['lock', 'go', 'now'][cue.ok] : ''; $('flare').classList.toggle('out', !me.flares);
}
