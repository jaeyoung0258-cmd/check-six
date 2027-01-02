'use strict';
/* ==================================================================
   ひとりで飛ぶ最初の数分で、装置を1つずつ教える。言葉を出し、使う物を光らせ、実際に使ったら次へ進む
   1つにつき1度だけで、済んだ物は RUNLOG.learn に残す。狙われた時の避け方だけは、時間を止めて教える(rush.js の teach)
   STEP: ready 出してよい時  done 出来たと見なす時  max この秒数で引っ込めて、覚えたことにする  gone 出す訳がなくなった時。覚えたことにはせず、次の機会にまた出す  el 光らせる物  chased 後ろに付かれている間に出す物  any 狙われていてもいなくても出す物  say [触る時, キーボード]
   ================================================================== */
const GUIDE = (() => {
const S = { id: '', t: 0, gap: 0, thr: 0, looked: 0, away: 0, w: null }, box = document.createElement('div'); box.id = 'guide'; box.hidden = true; box.setAttribute('role', 'status'); document.body.append(box); PADS.push('guide');
const err = () => { const { me, foe } = fight; return foe.alive && me.alive ? aimAt(me, foe, 0) : { err: 9, r: 9e9, off: 9 }; }, L = () => RUNLOG.learn;
const STEP = {
  aim: { el: 'stick', max: 12, say: [$t('guide_1'), $t('guide_2')], ready: w => w.run ? !RUNLOG.runs || w.rt.hush : w.hot && (!w.bvr || w.met), done: () => { const s = err(); return s.r < 900 && s.err < .05; } },
  fire: { el: 'fire', max: 12, say: [$t('guide_3'), $t('guide_4')], ready: w => { const s = err(); return !prefs.auto && w.me.ammo && s.r < 650 && s.err < .06; }, done: w => w.me.fired > S.fired + 12 },
  burst: { el: 'fire', max: 9, say: [$t('guide_5'), $t('guide_6')], ready: w => !prefs.auto && w.me.tug?.n > 1 && w.me.tug.rest > 0, done: w => S.t > .3 && !w.me.tug.t && !w.me.tug.rest },
  chase: { el: 'chase', max: 14, say: [$t('guide_7'), $t('guide_8')], ready: w => { const s = err(); return !w.rt?.hush && w.t > 2 && s.off > .25 && s.r < 2600; }, done: () => GRIP.following() },
  thr: { el: 'thr', max: 11, say: [$t('guide_9'), $t('guide_10')], ready: w => { const s = err(); return (GRIP.hand() || !touch) && GRIP.following() && s.off < .6 && s.r < 700 * HUNT.wide(w.me) && s.vc > 12; }, done: () => Math.abs(GRIP.p - S.thr) > .10 || !!GRIP.S.dir },
  climb: { el: 'boom', max: 13, say: [$t('guide_26'), $t('guide_27')], ready: w => L().chase && !L().boom && w.t > 10 && !w.rt?.hush && dive.lack > 0 && dive.k > .25 && w.me.V > w.me.best.vs * .9 && !w.me.move, done: () => dive.ready },
  boom: { el: 'boom', max: 14, say: [$t('guide_11'), $t('guide_12')], ready: w => L().chase && w.t > 1 && !w.rt?.hush && dive.on, done: w => w.me.move?.id === 'boom' },
  look: { el: 'look', max: 9, say: [$t('guide_13'), $t('guide_14')], ready: w => (!w.run || w.run.wave > 0) && w.t > 5 && S.away > 2.5, done: () => view.look > .5 },
  shake: { el: 'move', max: 8, chased: 1, say: [$t('guide_15'), $t('guide_16')], ready: w => !!w.rush?.hunter && w.rush.n?.atk > 1, done: w => !!w.me.move },
  flick: { el: 'move', max: 10, say: [$t('guide_23'), $t('guide_23')], ready: w => touch && L().chase && w.t > 9 && !w.me.move, done: () => !!L().flick },
  swap: { el: 'swap', max: 9, say: [$t('guide_17'), $t('guide_18')], ready: w => many() && w.t > 14 && targets().filter(o => o.alive).length > 1 && L().chase, done: w => S.foe !== w.foe && w.pin > 0 },
  order: { el: 'order', max: 9, say: [$t('guide_19'), $t('guide_20')], ready: w => mates().length > 0 && w.t > 20 && L().swap, done: w => w.order !== S.order },
  msl: { el: 'msl', max: 9, say: [$t('guide_21'), $t('guide_22')], ready: w => !!(w.hot && w.me.msl?.on && w.me.msl.n), done: w => fight.events.some(e => e.k === 'fox' && e.by === 'me') },
  flare: { el: 'flare', max: 9, any: 1, say: [$t('guide_24'), $t('guide_25')], ready: () => !!ALERT.st && ALERT.flare && !ALERT.radar, gone: () => !ALERT.st, done: w => fight.events.some(e => e.k === 'flare' && e.by === 'me' && e.key) },
  chaff: { el: 'flare', max: 12, any: 1, say: [$t('guide_28'), $t('guide_29')], ready: () => !!ALERT.st && ALERT.flare && !!ALERT.radar, gone: () => !ALERT.st, done: w => fight.events.some(e => e.k === 'flare' && e.by === 'me' && e.key) }
};
const light = id => { for (const e of document.querySelectorAll('#pad .teach')) e.classList.remove('teach'); if (id && STEP[id].el !== 'stick') $(STEP[id].el)?.classList.add('teach'); };
function show(id) { S.id = id; S.t = 0; if (!id) { box.hidden = true; light(''); return; } S.fired = fight.me.fired; S.thr = GRIP.p; S.foe = fight.foe; S.order = fight.order; box.textContent = STEP[id].say[touch ? 0 : 1]; box.hidden = false; S.box = null; light(touch ? id : ''); shot(1500, .05, .3); }
function learnt(id) { L()[id] = 1; saveRun(); }
/* 毎コマ(game.js の advance から) */
function frame(dt) {
  const w = fight, X = w.rush, quiet = w.net || w.school || w.drill || shadowOn() || onSurf(w.foe) || w.dry || w.over || !w.me.alive || RU.pick || paused || RUSH.cut || KC.on || ACEIN.on || view.open > .2 || FLAIR.S.w > .3; if (quiet) { if (S.id) show(''); return; } if (S.w !== w) { S.w = w; S.away = 0; if (w.run && !RUNLOG.runs && w.rt.hush && !w.run.no) w.rt.hush.end = 34; }
  { const p = w.foe.alive ? spot(vis(w.foe).pos) : null; S.away = p && !(p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H) ? S.away + dt : 0; } S.gap = Math.max(0, S.gap - dt); const busy = X?.atk && X.atk.st !== 'come' || !!X?.hunter;
  if (S.id) { const q = STEP[S.id]; S.t += dt; if (q.done(w)) { learnt(S.id); S.gap = 1.6; shot(2100, .06, .4); return show(''); } if (S.t > q.max) { learnt(S.id); S.gap = 3; return show(''); } if (q.gone?.()) { S.gap = 2; return show(''); } if (busy && !q.any && !(q.chased && X.hunter && !X.atk)) { S.gap = 1; return show(''); } return; }
  if (S.gap > 0 || w.cleared || w.back) return; const chased = X?.hunter && !X.atk; for (const id in STEP) if (!L()[id] && (STEP[id].any || (!busy || chased) && !STEP[id].chased === !chased) && STEP[id].ready(w)) return show(id);
}
/* 案内の箱に、画面の下寄りの字が隠れないように上へ逃がす。x0〜x1 が箱に掛からなければそのまま */
function clear(x0, x1, y, h) { if (!S.id) return y; const r = S.box ||= PAGE.box(box); return r.width && x1 > r.left && x0 < r.right && y + h > r.top - 6 && y < r.bottom ? r.top - 6 - h : y; }
return { S, frame, clear, hide: () => S.id && show(''), again() { RUNLOG.learn = {}; saveRun(); } };
})();
