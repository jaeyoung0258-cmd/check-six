'use strict';
/* ==================================================================
   ひとりで飛ぶ最初の数分で、装置を1つずつ教える。文ではなく絵で見せる
   触る時: 使う釦の上に指が出て、押し方(長く、短く、動かす向き)をまねて見せる。鍵盤の時: 押す鍵の絵が出て、押す間だけ黄色く沈む
   下の短い言葉は、絵だけでは分からない時の手がかり。画面を読み上げて遊ぶ人には、文の方(say)を渡す
   1つにつき1度だけで、済んだ物は RUNLOG.learn に残す。狙われた時の避け方(break)だけは、時間を止めている間に出す(rush.js の teach)
   STEP: ready 出してよい時  done 出来たと見なす時  max この秒数で引っ込める(覚えたことにはしない物は again)  chased 後ろに付かれている間に出す物
         el 指を置く物  act 指と鍵の動き(ACT)  keys 鍵の並び  lit どの鍵を沈めるか  word 短い言葉  say [触る時, 鍵盤] の文
   ================================================================== */
const GUIDE = (() => {
const S = { id: '', t: 0, gap: 0, thr: 0, looked: 0, away: 0, w: null, box: null, P: null };
const err = () => { const { me, foe } = fight; return foe.alive && me.alive ? aimAt(me, foe, 0) : { err: 9, r: 9e9, off: 9 }; }, L = () => RUNLOG.learn;
/* 照準から相手への、画面の上の向き。操縦の上下が逆の設定なら、動かす向きも逆にする */
function toFoe() {
  const { me, foe } = fight, c = spot(mad(vis(me).pos, vis(me).n, 1000)), p = spot(vis(foe).pos), e = p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H ? p : edgeOf(p, 40, 70, H - 70), dx = e.x - c.x, dy = e.y - c.y, l = Math.hypot(dx, dy) || 1, up = (prefs.ctl === 'direct') !== prefs.flip ? -1 : 1;
  return { from: c, to: e, l, x: dx / l, y: dy / l, hx: dx / l, hy: dy / l * up };
}
const tooFast = () => err().vc > 0 || GRIP.p > .5 && err().r < 500, WASD = [['W', 1, 0], ['A', 0, 1], ['S', 1, 1], ['D', 2, 1], ['↑', 4.4, 0], ['←', 3.4, 1], ['↓', 4.4, 1], ['→', 5.4, 1]], steer = d => [d.hy < -.38 && 'W', d.hy < -.38 && '↑', d.hy > .38 && 'S', d.hy > .38 && '↓', d.hx < -.38 && 'A', d.hx < -.38 && '←', d.hx > .38 && 'D', d.hx > .38 && '→'];
const STEP = {
  aim: { el: 'rest', act: 'drag', keys: WASD, lit: () => steer(toFoe()), dir: toFoe, line: 1, max: 12, word: $t('guide_23'), say: [$t('guide_1'), $t('guide_2')], ready: w => (w.run ? !RUNLOG.runs || w.rt.hush : w.hot) && err().err > .07, done: () => { const s = err(); return s.r < 900 && s.err < .05; } },
  fire: { el: 'fire', act: 'beat', keys: [['Space', 0, 0, 5]], max: 12, word: $t('guide_24'), say: [$t('guide_3'), $t('guide_4')], ready: w => { const s = err(); return !prefs.auto && w.me.ammo && s.r < 650 && s.err < .06; }, done: w => w.me.fired > S.fired + 12 },
  burst: { el: 'fire', act: 'beat', keys: [['Space', 0, 0, 5]], max: 9, word: $t('guide_25'), say: [$t('guide_5'), $t('guide_6')], ready: w => !prefs.auto && w.me.tug?.n > 1 && w.me.tug.rest > 0, done: w => S.t > .3 && !w.me.tug.t && !w.me.tug.rest },
  chase: { el: 'chase', act: 'tap', keys: [['Shift', 0, 0, 2.6]], max: 14, word: $t('guide_26'), say: [$t('guide_7'), $t('guide_8')], ready: w => { const s = err(); return !w.rt?.hush && w.t > 2 && s.off > .25 && s.r < 2600; }, done: () => GRIP.following() },
  thr: { el: 'thr', act: 'slide', keys: [['−', 0, 0], ['=', 1, 0]], lit: () => [tooFast() ? '−' : '='], dir: () => ({ hx: 0, hy: tooFast() ? 1 : -1 }), max: 11, word: $t('guide_27'), say: [$t('guide_9'), $t('guide_10')], ready: w => { const s = err(); return (GRIP.hand() || !touch) && GRIP.following() && s.off < .6 && s.r < 700 * HUNT.wide(w.me) && s.vc > 12; }, done: () => Math.abs(GRIP.p - S.thr) > .10 || !!GRIP.S.dir },
  boom: { el: 'move', act: 'tap', keys: [['0', 0, 0]], max: 14, word: $t('guide_28'), say: [$t('guide_11'), $t('guide_12')], ready: w => { const s = err(); return L().chase && w.t > 1 && !w.rt?.hush && s.r < 2400 && w.me.pos[1] - w.foe.pos[1] > boomRoom(w.me); }, done: w => w.me.move?.id === 'boom' },
  look: { el: 'look', act: 'hold', keys: [['C', 0, 0]], max: 9, word: $t('guide_29'), say: [$t('guide_13'), $t('guide_14')], ready: w => (!w.run || w.run.wave > 0) && w.t > 5 && S.away > 2.5, done: () => view.look > .5 },
  shake: { el: 'move', act: 'tap', keys: [['1', 0, 0], ['4', 1, 0]], lit: () => [S.t % 2.6 < 1.3 ? '1' : '4'], max: 8, chased: 1, word: $t('guide_30'), say: [$t('guide_15'), $t('guide_16')], ready: w => !!w.rush?.hunter && w.rush.n?.atk > 1, done: w => !!w.me.move },
  swap: { el: 'swap', act: 'tap', keys: [['T', 0, 0]], max: 9, word: $t('guide_31'), say: [$t('guide_17'), $t('guide_18')], ready: w => many() && w.t > 14 && targets().filter(o => o.alive).length > 1 && L().chase, done: w => S.foe !== w.foe && w.pin > 0 },
  order: { el: 'order', act: 'tap', keys: [['Q', 0, 0], ['E', 1, 0], ['R', 2, 0]], lit: () => ['QER'[S.t / 1.3 % 3 | 0]], max: 9, word: $t('guide_32'), say: [$t('guide_19'), $t('guide_20')], ready: w => mates().length > 0 && w.t > 20 && L().swap, done: w => w.order !== S.order },
  msl: { el: 'msl', act: 'tap', keys: [['F', 0, 0]], max: 9, word: $t('guide_33'), say: [$t('guide_21'), $t('guide_22')], ready: w => !!(w.me.msl?.on && w.me.msl.n), done: w => fight.events.some(e => e.k === 'fox' && e.by === 'me') },
  break: { el: 'rest', act: 'swing', keys: WASD, lit: () => (Math.sin(S.t * 3.4) < 0 ? ['A', '←'] : ['D', '→']), word: '', say: [$t('rush_20'), $t('rush_21')], ready: () => false, done: () => false }
};
/* 指と鍵の動き。t 秒の時の [横, 縦, 押しているか(0〜1), 濃さ]。d は動かす向き */
const ease = k => k * k * (3 - 2 * k), up_ = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
const ACT = {
  drag: (t, d) => { const u = t % 2.1, k = up_(u, .25, .95), a = Math.min(up_(u, 0, .15), 1 - up_(u, 1.75, 2.0)); return [d.hx * 46 * k, d.hy * 46 * k, u > .12 && u < 1.8 ? 1 : 0, a]; },
  slide: (t, d) => { const u = t % 2.0, k = up_(u, .25, 1.1), a = Math.min(up_(u, 0, .15), 1 - up_(u, 1.7, 1.95)); return [0, d.hy * 52 * (k - .4), u > .12 && u < 1.75 ? 1 : 0, a]; },
  beat: t => { const u = t % 1.5; return [0, 0, u < .95 ? 1 : 0, 1]; }, tap: t => { const u = t % 1.3; return [0, 0, u > .25 && u < .5 ? 1 : 0, 1]; }, hold: t => { const u = t % 2.2; return [0, 0, u > .3 && u < 1.8 ? 1 : 0, 1]; }, swing: t => [Math.sin(t * 3.4) * 46, 0, 1, 1]
};
/* ---------- 絵 ---------- */
const box = document.createElement('div'), NS = 'http://www.w3.org/2000/svg'; box.id = 'guide'; box.hidden = true; box.innerHTML = '<svg aria-hidden="true"><defs><linearGradient id="gdFade" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#f2fff4" stop-opacity=".95"/><stop offset="1" stop-color="#f2fff4" stop-opacity="0"/></linearGradient><linearGradient id="gdEdge" x1="0" y1="0" x2="0" y2="1"><stop offset=".4" stop-color="#081226" stop-opacity=".85"/><stop offset=".95" stop-color="#081226" stop-opacity="0"/></linearGradient></defs><path class="ln"/><path class="hd"/><g class="ks"></g><g class="fg"><circle class="rp" r="20"/><g transform="rotate(-32)"><path class="bd" d="M-15 0a15 16 0 0 1 30 0l3 70h-36z"/><path class="nl" d="M-8 -3a8 9 0 0 1 16 0v5a8 5 0 0 1-16 0z"/></g></g></svg><b id="gdSay" aria-hidden="true"></b><span class="sr" role="status"></span>'; document.body.append(box); PADS.push('gdSay');
const [svg, say_, sr] = box.children, $q = s => svg.querySelector(s), ln = $q('.ln'), hd = $q('.hd'), ks = $q('.ks'), fg = $q('.fg'), rp = $q('.rp');
/* 鍵を並べる。[字, 左から, 上から, 幅]。1つの幅は、画面の高さで決める。mid: 避け方を教える時は、閉じてくる輪の左の空いた所に置く */
function layKeys(K, mid) { const u = (H < 420 ? 30 : H < 600 ? 34 : 42) * (mid && H >= 480 ? 1.25 : 1), R = RUSH.S.ring, room = R ? R.x - R.r : W * .3, r = u - 4, wide = Math.max(...K.map(([, x, , w = 1]) => x + w)) * u, tall = (Math.max(...K.map(k => k[2])) + 1) * u, x0 = mid ? clamp(room / 2, wide / 2 + 16 + SL, W / 2) - wide / 2 : H < 480 ? 16 + SL : clamp(W * .20, wide / 2 + 16 + SL, W * .5) - wide / 2, y0 = mid ? H < 480 ? H * .5 : H * .34 + 116 : H - (H < 480 ? 116 : 148) - tall; ks.replaceChildren(...K.map(([s, x, y, w = 1]) => { const q = document.createElementNS(NS, 'g'); q.dataset.k = s; q.innerHTML = `<g><rect width="${w * u - 4}" height="${r}" rx="5"/><text x="${(w * u - 4) / 2}" y="${r / 2}" font-size="${s.length > 1 ? r * .42 : r * .5}">${s}</text></g>`; q.setAttribute('transform', `translate(${x0 + x * u} ${y0 + y * u})`); return q; })); return { x: x0 + wide / 2, y: y0 + tall + 6 }; }
function place(id) {
  const q = STEP[id]; S.P = null; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); say_.textContent = q.word; say_.hidden = !q.word; sr.textContent = q.say[touch ? 0 : 1]; ks.replaceChildren(); fg.style.display = touch ? '' : 'none';
  if (touch) { const r = $(q.el) && PAGE.box($(q.el)), ok = r && r.width; S.P = { x: ok ? r.left + r.width / 2 : W * .16, y: ok ? r.top + r.height / 2 : H * .74, top: ok && q.el !== 'thr' ? r.top : null, side: ok && r.left + r.width / 2 > W / 2 ? -1 : 1 }; fg.children[1].setAttribute('transform', `rotate(${S.P.side < 0 ? -32 : 32})`); }      // 右の釦には右手の親指、左には左手の親指
  else S.P = { ...layKeys(q.keys, id === 'break'), side: 0 };
  const P = S.P, low = H < 480; say_.style.cssText = touch && !low ? `left:${clamp(P.x, 96, W - 96)}px;top:${(P.top ?? P.y - 52) - 42}px;translate:-50% 0` : touch && q.el === 'chase' ? `left:${12 + SL}px;top:${P.y + 48}px` : touch && q.el === 'thr' ? `right:${W - P.x + 32}px;top:${PAGE.box($('thr')).top + 8}px` : touch ? P.side < 0 ? `right:${W - P.x + 58}px;top:${P.y - 15}px` : `left:${P.x + (q.act === 'drag' ? 74 : 54)}px;top:${P.y - 15}px` : `left:${P.x}px;top:${P.y}px;translate:-50% 0`; S.box = null;
}
/* 毎コマの動き */
function move_() {
  const q = STEP[S.id], d = q.dir ? q.dir() : { hx: 0, hy: 0 }, [x, y, dn, a] = calm.matches ? [d.hx * 46, q.act === 'slide' ? d.hy * 30 : d.hy * 46, 1, 1] : ACT[q.act](S.t, d), P = S.P;
  if (touch) { fg.setAttribute('transform', `translate(${(P.x + x).toFixed(1)} ${(P.y + y).toFixed(1)}) scale(${dn ? .94 : 1.06})`); fg.style.opacity = a; rp.style.opacity = dn ? .9 : 0; rp.setAttribute('r', dn ? 24 + 5 * Math.sin(S.t * 7) : 14); $(q.el)?.classList.toggle('teach', !!dn && q.act !== 'drag' && q.act !== 'swing'); }
  else { const on = new Set(dn ? (q.lit ? q.lit() : q.keys.map(k => k[0])) : []); for (const k of ks.children) k.classList.toggle('on', on.has(k.dataset.k)); }
  /* 照準から相手へ引く、動かす向きの線 */
  const v = q.line ? d : null; if (!v || v.l < 46) { ln.setAttribute('d', ''); hd.setAttribute('d', ''); return; } const r0 = 22, r1 = Math.min(v.l - 26, 150), X = r => v.from.x + v.x * r, Y = r => v.from.y + v.y * r; ln.setAttribute('d', `M${X(r0)} ${Y(r0)}L${X(r1 - 8)} ${Y(r1 - 8)}`); hd.setAttribute('d', `M${X(r1 + 3)} ${Y(r1 + 3)}L${X(r1 - 11) - v.y * 9} ${Y(r1 - 11) + v.x * 9}L${X(r1 - 11) + v.y * 9} ${Y(r1 - 11) - v.x * 9}Z`);
}
const light = () => { for (const e of document.querySelectorAll('#pad .teach')) e.classList.remove('teach'); };
function show(id) { light(); S.id = id; S.t = 0; if (!id) { box.hidden = true; return; } S.fired = fight.me.fired; S.thr = GRIP.p; S.foe = fight.foe; S.order = fight.order; place(id); S.hand = touch; S.size = W + H; move_(); box.hidden = false; if (id !== 'break') shot(1500, .05, .3); }
function learnt(id) { L()[id] = 1; saveRun(); }
/* 毎コマ(game.js の advance から) */
function frame(dt) {
  if (S.id && (S.hand !== touch || S.size !== W + H)) { place(S.id); S.hand = touch; S.size = W + H; }
  if (RUSH.cut) { if (S.id !== 'break') show('break'); S.t += dt; return move_(); } if (S.id === 'break') show('');
  const w = fight, X = w.rush, quiet = w.net || w.drill || shadowOn() || onSurf(w.foe) || w.dry || w.over || !w.me.alive || RU.pick || paused || KC.on || ACEIN.on || view.open > .2; if (quiet) { if (S.id) show(''); return; } if (S.w !== w) { S.w = w; S.away = 0; if (w.run && !RUNLOG.runs && w.rt.hush && !w.run.no) w.rt.hush.end = 34; }
  { const p = w.foe.alive ? spot(vis(w.foe).pos) : null; S.away = p && !(p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H) ? S.away + dt : 0; } S.gap = Math.max(0, S.gap - dt); const busy = X?.atk && X.atk.st !== 'come' || !!X?.hunter;
  if (S.id) { const q = STEP[S.id]; S.t += dt; if (q.done(w)) { learnt(S.id); S.gap = 1.6; shot(2100, .06, .4); return show(''); } if (S.t > q.max) { learnt(S.id); S.gap = 3; return show(''); } if (busy && !(q.chased && X.hunter && !X.atk)) { S.gap = 1; return show(''); } return move_(); }
  if (S.gap > 0 || w.cleared) return; const chased = X?.hunter && !X.atk; if (busy && !chased) return; for (const id in STEP) if (!L()[id] && !STEP[id].chased === !chased && STEP[id].ready(w)) return show(id);
}
/* 案内の言葉に、画面の下寄りの字が隠れないように上へ逃がす。x0〜x1 が掛からなければそのまま */
function clear(x0, x1, y, h) { if (!S.id || S.id === 'break') return y; const r = S.box ||= PAGE.box(say_); return r.width && x1 > r.left && x0 < r.right && y + h > r.top - 6 && y < r.bottom ? r.top - 6 - h : y; }
return { S, frame, clear, show, hide: () => S.id && show(''), again() { RUNLOG.learn = {}; saveRun(); } };
})();
