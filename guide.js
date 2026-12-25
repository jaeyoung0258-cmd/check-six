'use strict';
/* ==================================================================
   연속 출격の最初の数分で、装置を1つずつ教える。言葉を出し、使う物を光らせ、実際に使ったら次へ進む
   1つにつき1度だけで、済んだ物は RUNLOG.learn に残す。회피だけは時間を止めて教える(rush.js の teach)
   STEP: ready 出してよい時  done 出来たと見なす時  max この秒数で引っ込める(覚えたことにはしない物は again)  el 光らせる物  say [触る時, キーボード]
   ================================================================== */
const GUIDE = (() => {
const S = { id: '', t: 0, gap: 0, thr: 0, looked: 0, away: 0, w: null }, box = document.createElement('div'); box.id = 'guide'; box.hidden = true; box.setAttribute('role', 'status'); document.body.append(box);
const err = () => { const { me, foe } = fight; return foe.alive && me.alive ? aimAt(me, foe, 0) : { err: 9, r: 9e9, off: 9 }; }, L = () => RUNLOG.learn;
const STEP = {
  aim: { el: 'stick', max: 12, say: ['왼쪽을 밀면 그쪽으로 돕니다. 적을 조준점에 맞추세요', '방향키로 적을 조준점에 맞추세요'], ready: w => !RUNLOG.runs || !L().aim && w.rt.hush, done: () => { const s = err(); return s.r < 900 && s.err < .05; } },
  fire: { el: 'fire', max: 12, say: ['지금 사격을 누르고 계세요', '지금 Space를 누르고 계세요'], ready: w => { const s = err(); return !prefs.auto && w.me.ammo && s.r < 650 && s.err < .06; }, done: w => w.me.fired > S.fired + 12 },
  thr: { el: 'thr', max: 9, say: ['레버를 내려 속도를 초록 띠에 맞추세요. 거기서 가장 잘 돕니다', '- 와 = 로 추력을 바꿉니다. 속도 눈금의 초록 띠에서 가장 잘 돕니다'], ready: w => w.run.wave > 0 && w.t > 3 && (GRIP.hand() || !touch) && w.me.V > w.me.best.vs * 1.10, done: () => Math.abs(GRIP.p - S.thr) > .10 || !!GRIP.S.dir },
  look: { el: 'look', max: 9, say: ['적 보기를 누르면 적이 있는 쪽을 봅니다', 'C를 누르고 있으면 적이 있는 쪽을 봅니다'], ready: w => w.run.wave > 0 && w.t > 5 && S.away > 2, done: () => view.look > .5 },
  slow: { el: 'focus', max: 12, say: ['슬로우가 찼습니다. 누르면 4초 동안 적이 느려집니다', '슬로우가 찼습니다. Enter를 누르면 4초 동안 적이 느려집니다'], ready: w => w.rush?.keep.fo >= 100 && !(w.rush.fo > 0) && !w.cleared, done: w => w.rush.fo > 0 },
  msl: { el: 'msl', max: 9, say: ['미사일이 적을 잡았습니다. 둘레가 노랗게 되면 누르세요', '미사일이 적을 잡았습니다. F로 쏘세요'], ready: w => !!(w.me.msl?.on && w.me.msl.n), done: w => fight.events.some(e => e.k === 'fox' && e.by === 'me') }
};
const light = id => { for (const e of document.querySelectorAll('#pad .teach')) e.classList.remove('teach'); if (id && STEP[id].el !== 'stick') $(STEP[id].el)?.classList.add('teach'); };
function show(id) { S.id = id; S.t = 0; if (!id) { box.hidden = true; light(''); return; } S.fired = fight.me.fired; S.thr = GRIP.p; box.textContent = STEP[id].say[touch ? 0 : 1]; box.hidden = false; light(touch ? id : ''); shot(1500, .05, .3); }
function learnt(id) { L()[id] = 1; saveRun(); }
/* 毎コマ(game.js の advance から) */
function frame(dt) {
  const w = fight, X = w.rush, quiet = !w.run || w.net || w.over || !w.me.alive || RU.pick || paused || RUSH.cut || KC.on || ACEIN.on || view.open > .2; if (quiet) { if (S.id) show(''); return; } if (S.w !== w) { S.w = w; S.away = 0; if (!RUNLOG.runs && w.rt.hush && !w.run.no) w.rt.hush.end = 34; }
  { const p = w.foe.alive ? spot(vis(w.foe).pos) : null; S.away = p && !(p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H) ? S.away + dt : 0; } S.gap = Math.max(0, S.gap - dt); const busy = X?.atk && X.atk.st !== 'come' || X?.turn && S.id !== 'fire';
  if (S.id) { const q = STEP[S.id]; S.t += dt; if (q.done(w)) { learnt(S.id); S.gap = 1.6; shot(2100, .06, .4); return show(''); } if (S.t > q.max) { learnt(S.id); S.gap = 3; return show(''); } if (busy && S.id !== 'slow') { S.gap = 1; return show(''); } return; }
  if (busy || S.gap > 0 || w.cleared) return; for (const id in STEP) if (!L()[id] && STEP[id].ready(w)) return show(id);
}
return { S, frame, hide: () => S.id && show(''), again() { RUNLOG.learn = {}; saveRun(); } };
})();
