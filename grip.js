'use strict';
/* ==================================================================
   操縦装置。スロットル、引き金、미사일、相手を見るスイッチ。触る時は右手の親指の側に並べる(並びと見た目は index.html の「戦闘中に押す物」)
   スロットル: 上から A/B(再燃焼)、MIL(再燃焼なしの全開)、IDLE、いちばん下が S/B(エアブレーキ)。手を離しても、その位置に残る
     prefs.thr が 'auto' の時は機体が推力を決め、レバーはそれを写す。レバーに触れた時から手動になる
     どこを触っても、そこから押し引きする。触れただけでは動かない(사격 のすぐ上をかすめても、力が跳ねない)。新しい戦いと新しい判は、いつも全開から始める(fresh)
     キーボードでは = と - で動かし、Backspace で自動に戻す
   적 보기: 押している間だけ相手を見る。短く押せば、もう一度押すまで見続ける。見続けている間は、白く灯って字が그만 보기になる
   따라가기: 舵だけを機体に任せて、表的を追う(sim.js の guide)。推力、引き金、機動は自分で扱う。押している間だけ追い、短く押せば、その1機を落とすまで追い続ける
              スティックを倒している間は、いつでも自分の操縦になる。離せばどうなるかを、釦の下の小さな字で示す
              弾が切れている間は 이탈 に変わり、相手から離れて弾を受け取りに行く(ammo.js)
   급강하: 相手より十分に高ければ、押すとすぐに突っ込み、すれ違って機首を起こすまで機体が飛ぶ(moves.js の boom)。高さは自分の手で取る。足りない間は、あとどれだけ上がればよいかを字と輪で示し、押し時には金色に光る(arms.js の cueDive)
              途中でスティックを倒せば自分で避けられ、すぐ離せば続きを飛ぶ。もう一度押せば止まる。引き金は自分で引く
   ================================================================== */
const GRIP = (() => {
const S = { p: 1, id: null, zone: '', dir: 0, show: 0, latch: false, lookAt: 0, on: {}, dressed: '', chase: 0, of: null, at: 0 };      // chase: 0 追わない 1 押している間 2 落とすまで
const MIL = .66, Z = { brk: .12, m0: .70, ab: .84 };      // レバーの位置の区切り。m0〜ab は MIL の溝
const flame = () => !!(fight && LOOK[fight.me.type].flame), hand = () => fight?.school ? false : prefs.thr ? prefs.thr === 'hand' : touch;
const toThr = p => p < Z.brk ? .06 : !flame() ? lerp(.06, 1, (p - Z.brk) / (1 - Z.brk)) : p < Z.m0 ? lerp(.06, MIL, (p - Z.brk) / (Z.m0 - Z.brk)) : p < Z.ab ? MIL : lerp(.92, 1, (p - Z.ab) / (1 - Z.ab));
const toPos = (t, brk) => brk > .3 ? Z.brk * .4 : !flame() ? Z.brk + (1 - Z.brk) * clamp((t - .06) / .94, 0, 1) : t > .90 ? lerp(Z.ab, 1, clamp((t - .92) / .08, 0, 1)) : t > MIL ? (Z.m0 + Z.ab) / 2 : Z.brk + (Z.m0 - Z.brk) * clamp((t - .06) / (MIL - .06), 0, 1);
const zoneOf = p => p < Z.brk ? 'brk' : flame() && p >= Z.ab ? 'ab' : flame() && p >= Z.m0 ? 'mil' : 'dry';
/* レバーに出す字。% は MIL を 100 とする */
const word = p => { const z = zoneOf(p); return z === 'brk' ? fight?.me.p.brake ? 'S/B' : 'IDLE' : z === 'ab' ? 'A/B' : z === 'mil' ? 'MIL' : String(Math.round(toThr(p) / (flame() ? MIL : 1) * 100)); };
/* 触れている間、レバーの脇に出す意味 */
const mean = (auto, p) => { const z = zoneOf(p); return auto ? $t('grip_1') : z === 'brk' ? fight?.me.p.brake ? $t('grip_2') : $t('grip_3') : z === 'ab' ? $t('grip_4') : z === 'mil' ? $t('grip_5') : $t('grip_6', word(p)); };
const when = e => e.timeStamp || performance.now();      // 押した時刻。コマが重い電話でも、短い押しを長い押しと取り違えないように、出来事の側の時刻を使う
const buzz = q => { try { navigator.vibrate?.(q); } catch {} };
function move(p) { const was = zoneOf(S.p); S.p = clamp(p, 0, 1); if (flame() && S.p > Z.m0 - .04 && S.p < Z.ab) S.p = (Z.m0 + Z.ab) / 2; const z = zoneOf(S.p); if (z !== was) { buzz(z === 'ab' ? 22 : 10); shot(z === 'ab' ? 900 : 1700, .03, .22); } S.show = 2.6; }
/* 手動にする。今の推力の位置から始めるので、触れた瞬間に力が跳ねない */
function take() { if (hand() || fight?.school) return; S.p = toPos(fight.me.thr, fight.me.brk); setPref('thr', 'hand'); say(touch ? $t('grip_7') : $t('grip_8'), INK, 2.4); }
/* 操縦に渡す値。自動の時は null(sim.js の holdSpeed に任せる) */
const read = () => !hand() || !fight || fight.over || shadowOn() ? null : { thr: toThr(S.p), brake: S.p < Z.brk };

/* ---------- 触る ---------- */
{
  const b = document.createElement('div'); b.id = 'thr'; b.setAttribute('role', 'slider'); b.setAttribute('aria-label', $t('grip_9')); b.innerHTML = '<i></i><u class="ab">A/B</u><u class="mil">MIL</u><u class="dry">IDLE</u><u class="brk">S/B</u><em></em><b></b>'; $('pad').append(b); PADS.push('thr');
  let y0 = 0, p0 = 0; const RUN = 1.2, slide = e => { const y = PAGE.y(e), q = p0 + (y0 - y) * RUN / (PAGE.box(b).height - 30), p = clamp(q, 0, 1); if (p !== q) { p0 = p; y0 = y; } move(p); };      // RUN: 指の動きに対するレバーの動き。端まで行った後は、戻した分だけすぐ戻る
  b.addEventListener('pointerdown', e => { if (S.id !== null || !fight) return; grab(b, e); take(); S.id = e.pointerId; b.classList.add('hit'); y0 = PAGE.y(e); p0 = S.p; S.show = 2.6; }); b.addEventListener('pointermove', e => { if (e.pointerId === S.id && PAGE.y(e) !== y0) slide(e); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, e => { if (e.pointerId === S.id) { S.id = null; b.classList.remove('hit'); } }); HOLDS.push([b, () => S.id !== null, () => { S.id = null; b.classList.remove('hit'); }]);
  const L = $('look'), off = e => { if (!S.lookAt) return; if (when(e) - S.lookAt < 260) S.latch = !S.was; else S.latch = false; S.lookAt = 0; see(S.latch); };
  L.addEventListener('pointerdown', e => { grab(L, e); S.was = S.latch; S.latch = false; S.lookAt = when(e); see(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) L.addEventListener(t, off); HOLDS.push([L, () => S.lookAt, off]);
  const C = document.createElement('button'); C.id = 'chase'; C.innerHTML = `${pic('chase')}<span>${$t('grip_10')}</span><small></small>`; $('pad').insertBefore(C, $('msl')); PADS.push('chase'); C.addEventListener('pointerdown', e => { grab(C, e); grip_(true, e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) C.addEventListener(t, e => grip_(false, e)); HOLDS.push([C, () => S.at, e => grip_(false, e)]);
}
/* 押した時と離した時。短く押したら、付けたまま(もう一度押すと外れる) */
const mayChase = () => mode === 'fight' && !!fight && !fight.over && !fight.drill && !byHand(fight) && !lost() && !shadowOn() && (!fight.play || SCENE.mayChase()), lost = () => fight?.net?.lost > fight.now;      // lost: 人が相手の時、振り切られてしばらく追えない
function grip_(on, e) {
  if (on) { if (!mayChase()) { if (lost()) deny($t('grip_11')); else if (fight?.play?.chase && mode === 'fight') follow(S.chase ? 0 : 2); return; } if (!fight.foe.alive && fight.team) { fight.gone = 9; aimNext(fight); } if (!fight.foe.alive) return deny($t('grip_12')); S.was2 = S.chase === 2; S.at = when(e); if (!S.chase) shot(1500, .05, .35); return follow(1); } if (!S.at) return; const quick = when(e) - S.at < 280; S.at = 0; follow(quick && !S.was2 ? 2 : 0);
}
/* 弾の知らせ(ammo.js から) */
let cutSaid = 0; const outWay = () => touch ? $t('grip_13') : 'Shift';
function ammo(e) {
  const me = fight.me, L = RUNLOG.learn;
  if (e.what === 'cut') { shot(520, .05, .3); if (!touch && cutSaid < 3 && !prefs.auto) { cutSaid++; say($t('grip_14'), INK, 1.4); } return; }
  if (e.what === 'dry') { STAT('dry'); buzz([14, 40, 14]); shot(380, .10, .5); showOrder(); if ((!fight.run || trips(fight)) && !e.left && me.msl?.n) say($t('grip_42', me.msl.n), GOLD, 2.8); return; }
  if (e.what === 'bare') return say($t('meet_137'), GOLD, 3);      // ふたりとも撃つ物がなくなった
  if (e.what === 'out') return fight.quit === 1 && say($t('grip_46'), INK, 2.6);
  if (e.what === 'load') { buzz(18); shot(900, .08, .5); shot(620, .10, .6); showOrder(); L.dry = 1; saveRun(); return say(e.left ? $t('grip_15', e.left) : $t('grip_16'), INK, 2.6); }
  if (e.what === 'hand') { if (e.o) { fleet([fight.us.length, fight.them.length]); trails[e.o.slot] = []; soot[e.o.slot] = []; shelve(e.o); showPlane(e.o.slot, e.o, 0, true); dressAll(); } voiceOrder('mine'); shot(1800, .05, .4); showOrder(); return tellFeed($t('grip_19', mates()[0]?.no || 2, e.o ? $t('grip_17') : $t('grip_18')), SKY, 4); }
}
/* 弾切れの間、上の知らせに出す文 */
const dryLine = () => { const D = fight.dry; if (!D) return null; const duel = faceoff(fight); if (duel && !D.left && fight.me.msl?.n) return null; const h = $('order').hidden ? '' : touch ? $t('grip_20') : $t('grip_21'); if (D.out) return [D.on ? $t('grip_43') : following() ? $t(trips(fight) ? 'grip_47' : 'grip_44') : $t(trips(fight) ? 'grip_48' : 'grip_45', touch ? $t('grip_25') : $t('grip_26')), GOLD]; return [!D.left ? duel ? $t('grip_38') : $t('grip_22') : duel && D.back ? D.bent > .35 ? $t('grip_40') : $t('grip_39', D.more) : D.on ? $t('grip_23') : following() ? $t('grip_24', touch || !h ? '' : `   ${h}`) : $t('grip_27', touch ? $t('grip_25') : $t('grip_26'), touch || !h ? '' : `   ${h}`), GOLD]; };
const deny = s => { say(s, INK, 1.8); shot(420, .06, .4); };
function follow(v) { S.chase = v; S.of = v ? fight.foe : null; $('chase').classList.toggle('on', !!v); $('chase').setAttribute('aria-pressed', !!v); }
const following = () => !!S.chase && mayChase();
function see(on) { thumb.look = on; const b = $('look'); b.classList.toggle('hit', on && !S.latch); b.classList.toggle('on', on && S.latch); b.setAttribute('aria-pressed', on); label(b, on && S.latch ? $t('grip_28') : shadowOn() || fight?.play?.kin ? $t('grip_29') : $t('grip_30')); }
/* 따라가기 の間の、推力の目安。このままでは行き過ぎる時 less、離されていく時 more。レバーの脇の小さな三角で知らせるだけで、動かすのは自分。手だけで飛ぶ 맞대결(versus.js の byHand)では、いつも出す */
function heed(me, foe) {
  if (!following() && !byHand(fight) || !hand() || !foe.alive || me.move || fight.rush?.hunter) return ''; const s = aimAt(me, foe, 0), k = HUNT.wide(me), q = me.V / me.best.vs;
  if (foe.V < me.best.vs * .62 && s.off < 1 && s.r < 2600) { const V = Math.max(me.Vs * 1.4, foe.V * 1.15, foe.V + clamp((s.r - 350) * .055, 0, 110)); return me.V > V + 12 && S.p > .02 ? 'less' : me.V < V - 12 && S.p < .95 ? 'more' : ''; }      /* 複葉機のように遅い相手は、遠くから速さを落としておかないと、撃つ間もなく通り過ぎる */
  if (s.r > 750 * k && s.off < .5 && s.tail > 1.5) return s.vc < clamp((s.r - 230 * k) * .11, 40, 130) - 12 && S.p < .95 ? 'more' : '';      /* 前を遠ざかる相手には、まず追い付く */
  if (s.off > .9 || s.r > 750 * k || s.tail < 1.5) return q > 1.36 && S.p > .4 ? 'less' : q < .88 && S.p < .9 ? 'more' : '';
  const want = clamp((s.r - 230 * k) * .11, -4, 60); return s.vc > want + 15 && S.p > .15 ? 'less' : s.vc < want - 22 && S.p < .95 && s.r > 330 * k ? 'more' : '';
}
const drop = () => { S.at = 0; if (S.chase) follow(0); S.latch = false; S.lookAt = 0; S.id = null; S.dir = 0; see(false); }, fresh = () => { S.p = 1; S.show = 0; };
/* 止めている間、付けたままの 따라가기 と 적 보기 を覚えておき、続ける時に戻す。止める知らせは続けて2度来ることがある(画面を離れた時) */
let kept = null;
function rest(on) {
  if (on) { if (kept?.w !== fight) kept = { w: fight, chase: S.chase === 2, look: S.latch }; return; } const K = kept; kept = null; if (!K || K.w !== fight || !fight) return;
  if (K.chase && mayChase() && fight.foe.alive) follow(2); if (K.look && !S.lookAt) { S.latch = true; see(true); }
}

/* ---------- キーボード ---------- */
addEventListener('keydown', e => {
  if (mode !== 'fight' || paused || RU.pick || e.ctrlKey || e.metaKey || e.altKey || !fight || shadowOn()) return; const up = /^(Equal|NumpadAdd)$/.test(e.code), dn = /^(Minus|NumpadSubtract)$/.test(e.code);
  if (/^Shift(Left|Right)$/.test(e.code) && (mayChase() || fight.play?.chase)) { e.preventDefault(); if (!e.repeat) { if (touch) { touch = false; $('pad').hidden = true; } grip_(true, e); } return; }
  if (up || dn) { e.preventDefault(); if (e.repeat) return; take(); S.dir = up ? 1 : -1; } else if (e.code === 'Backspace' && hand()) { setPref('thr', 'auto'); say($t('grip_31'), INK, 1.4); }
});
addEventListener('keyup', e => { if (/^Shift(Left|Right)$/.test(e.code)) return grip_(false, e); if (/^(Equal|NumpadAdd|Minus|NumpadSubtract)$/.test(e.code)) S.dir = 0; });

/* ---------- 見た目 ---------- */
/* 銃の呼び名。同じ口径でも型が違うので、機体ごとに書く */
const gunOf = id => NAMES['g_' + id] || '';
const put = (k, v, f) => { if (S.on[k] !== v) { S.on[k] = v; f(v); } };      // 変わった時だけ書き換える
const ring = (id, v) => put(id + 'k', Math.round(clamp(v, 0, 1) * 50) * 2, v => $(id).style.setProperty('--k', v));
function frame(dt) {
  if (S.chase && fight) { if (fight.play?.chase && S.chase === 2 && !mayChase() && fight.foe.alive) ; else if (!mayChase() || !fight.me.alive || S.of && !S.of.alive && S.chase === 2) follow(0); else { S.of = fight.foe; if (fight.team) fight.pin = Math.max(fight.pin || 0, .3); } }      // 追っていた1機を落としたら、そこで離す。次を追うかは、また自分で決める。追っている間は、表的が勝手に別の相手へ移らない(표적 を押すか、相手を触れば替わる)
  if (S.dir && !paused && !RU.pick) move(S.p + S.dir * dt * .75); S.show = Math.max(0, S.show - dt); if (!touch || !fight) return; const me = fight.me, A = me.msl, auto = !hand(), p = auto ? toPos(me.thr, me.brk) : S.p, key = `${me.type}${flame()}${!!me.p.brake}`;
  put('body', key, () => { const c = $('thr').classList; c.toggle('noab', !flame()); c.toggle('nobrk', !me.p.brake); $('gunName').textContent = gunOf(me.type); });
  put('p', Math.round(p * 200), v => $('thr').style.setProperty('--p', v / 200)); put('w', auto ? 'AUTO' : word(p), v => { $('thr').lastChild.textContent = v; $('thr').setAttribute('aria-valuetext', v); $('thr').lastChild.previousSibling.textContent = mean(auto, p); }); if ((S.heedT = (S.heedT || 0) - dt) <= 0) { S.heedT = .3; const c = heed(me, fight.foe); S.cue = c && c === S.cue0 ? c : ''; S.cue0 = c; } put('z', `${auto ? 'auto ' : ''}${S.cue ? S.cue + ' ' : ''}${zoneOf(p)}`, v => { const e = $('thr'), h = e.classList.contains('hit'); e.className = `${v}${flame() ? '' : ' noab'}${me.p.brake ? '' : ' nobrk'}${h ? ' hit' : ''}`; });
  const cam = fight.play?.cam || fight.play && me.type === 'ki9' && { t: 0, need: 1 }; put('kin', fight.play?.kin ? 1 : 0, () => see(!!thumb.look)); put('n', cam ? 'cam' : me.ammo, v => { $('left').textContent = v === 'cam' ? '' : v || $t('grip_32'); $('fire').classList.toggle('out', !v); }); const fill = ALERT.st === 'come' && ALERT.flare && !ALERT.done; put('fill', fill ? 1 : 0, v => $('flare').classList.toggle('fill', !!v)); ring('flare', fill ? ALERT.k : 0);      // 撃たれたら、まき時までの進みを太い弧で
   ring('fire', cam ? cam.t / cam.need : fight.dry ? fight.dry.k : me.ammo / me.p.ammo); put('cut', cam ? 2 : me.tug?.rest > 0 ? 1 : 0, v => { $('fire').classList.toggle('cut', v === 1); label($('fire'), v === 2 ? $k('촬영') : v ? $t('grip_33') : $t('grip_34')); }); put('dry', fight.dry?.left || fight.dry?.out ? 1 : 0, v => { const c = $('chase'); c.classList.toggle('now', !!v); label(c, v ? $t('grip_13') : $t('grip_10')); }); put('dry2', fight.dry ? 1 : 0, v => { $('order').classList.toggle('now', !!v); showOrder(); }); put('f', me.firing ? 1 : 0, v => $('fire').classList.toggle('live', !!v)); put('s', S.shoot && S.shoot > clock - .12 ? 1 : 0, v => $('fire').classList.toggle('shoot', !!v));
  { const st = !mayDive() ? 'none' : me.move?.id === 'boom' ? 'run' : !me.ammo ? 'out' : dive.on ? 'go' : dive.ready || !fight.foe.alive ? '' : 'low'; put('boom', st, v => { const b = $('boom'); b.hidden = v === 'none'; for (const c of ['run', 'go', 'out', 'low']) b.classList.toggle(c, c === v); b.setAttribute('aria-pressed', v === 'run'); label(b, v === 'run' ? $t('grip_41') : MOVE.boom.short); }); put('boomN', st === 'low' ? `↑${U.more(dive.lack)}` : '', v => { $('boomN').textContent = v; }); ring('boom', st === 'low' ? dive.k : 0); }      // 급강하。高さが足りない間は、あと何 m か。押し時は金色、飛んでいる間は白く灯り、押せば止まる
  put('move', me.alive && me.move && (me.move.id !== 'boom' || !mayDive()) ? me.move.id : '', v => { const b = $('move'); b.classList.toggle('run', !!v); label(b, v ? $t('grip_41') : $t('grip_35')); });      // 機動の間は白く灯り、押せば止まる(급강하 と同じ)。名前は上に出る(flair.js)
  put('mv', (fight.rush?.hunter || fight.play?.ring) && !me.move && !RUSH.cut ? 1 : 0, v => $('move').classList.toggle('go', !!v));      // 後ろに付かれている間は、기동 が使い時
  put('cs', S.chase === 2 ? 2 : S.chase === 1 && S.at && performance.now() - S.at > 280 ? 1 : 0, v => { $('chase').lastChild.textContent = ['', $t('grip_36'), $t('grip_37')][v]; });
  put('lost', lost() || fight.play?.chase && !mayChase() ? 1 : 0, v => $('chase').classList.toggle('out', !!v)); put('bare', A || me.ord ? 0 : 1, v => $('pad').classList.toggle('bare', !!v)); put('byhand', byHand(fight) ? 1 : 0, v => $('pad').classList.toggle('byhand', !!v)); put('noflr', !me.flares && (me.ord || A && !A.L.flares) ? 1 : 0, v => $('pad').classList.toggle('noflr', !!v)); put('ask', once.msl > 0 && A?.n > 0 && !A.on && !GROUND.aiming() ? 1 : 0, v => $('msl').classList.toggle('fill', !!v)); if (GROUND.aiming()) { const [name, , n] = GROUND.button(me), q = ordOf(me, fight.foe); ring('msl', q ? n / q.all : 0); put('mk', name, v => { $('mslName').textContent = v; }); } else if (A) { ring('msl', A.on ? 1 : A.n ? A.lock : 0); put('mk', A.K.short || A.K.name, v => { $('mslName').textContent = v; }); }
}
/* 照準が合っている間、hud.js が呼ぶ */
const cueShoot = () => { S.shoot = clock; }, nudge = d => { if (mode !== 'fight' || !fight || shadowOn()) return; take(); move(S.p + d); };      // nudge: ホイールから
return { S, follow, heed, ammo, dryLine, read, frame, drop, fresh, rest, word, hand, gunOf, cueShoot, nudge, following, get showing() { return hand() && (S.show > 0 || S.dir); }, get p() { return S.p; } };
})();
