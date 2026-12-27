'use strict';
/* ==================================================================
   ひとりで飛ぶ最初の数分で、装置を1つずつ教える。言葉を出し、使う物を光らせ、実際に使ったら次へ進む
   1つにつき1度だけで、済んだ物は RUNLOG.learn に残す。狙われた時の避け方だけは、時間を止めて教える(rush.js の teach)
   STEP: ready 出してよい時  done 出来たと見なす時  max この秒数で引っ込める(覚えたことにはしない物は again)  el 光らせる物  chased 後ろに付かれている間に出す物  say [触る時, キーボード]
   ================================================================== */
const GUIDE = (() => {
const S = { id: '', t: 0, gap: 0, thr: 0, looked: 0, away: 0, w: null }, box = document.createElement('div'); box.id = 'guide'; box.hidden = true; box.setAttribute('role', 'status'); document.body.append(box); PADS.push('guide');
const err = () => { const { me, foe } = fight; return foe.alive && me.alive ? aimAt(me, foe, 0) : { err: 9, r: 9e9, off: 9 }; }, L = () => RUNLOG.learn;
const STEP = {
  aim: { el: 'stick', max: 12, say: ['화면 왼쪽을 밀어서 적을 조준점에 맞추세요', '방향키를 누르거나 마우스로 끌어서 적을 조준점에 맞추세요'], ready: w => w.run ? !RUNLOG.runs || w.rt.hush : w.hot, done: () => { const s = err(); return s.r < 900 && s.err < .05; } },
  fire: { el: 'fire', max: 12, say: ['지금 사격을 누르세요. 1초씩 끊어 쏩니다', '지금 Space를 누르세요. 1초씩 끊어 쏩니다'], ready: w => { const s = err(); return !prefs.auto && w.me.ammo && s.r < 650 && s.err < .06; }, done: w => w.me.fired > S.fired + 12 },
  burst: { el: 'fire', max: 9, say: ['계속 누르면 탄만 줄어듭니다. 떼었다 다시 누르세요', '계속 누르면 탄만 줄어듭니다. Space를 떼었다 다시 누르세요'], ready: w => !prefs.auto && w.me.tug?.n > 1 && w.me.tug.rest > 0, done: w => S.t > .3 && !w.me.tug.t && !w.me.tug.rest },
  chase: { el: 'chase', max: 14, say: ['따라가기를 짧게 누르면 기체가 적을 쫓아갑니다', 'Shift를 짧게 누르면 기체가 적을 쫓아갑니다. 추력과 사격은 직접 합니다'], ready: w => { const s = err(); return !w.rt?.hush && w.t > 2 && s.off > .25 && s.r < 2600; }, done: () => GRIP.following() },
  thr: { el: 'thr', max: 11, say: ['추력 레버로 속도를 빨간 표시에 맞추세요. 적의 속도입니다', '-와 =로 추력을 바꿉니다. 속도 눈금의 빨간 표시가 적의 속도입니다'], ready: w => { const s = err(); return (GRIP.hand() || !touch) && GRIP.following() && s.off < .6 && s.r < 700 * HUNT.wide(w.me) && s.vc > 12; }, done: () => Math.abs(GRIP.p - S.thr) > .10 || !!GRIP.S.dir },
  boom: { el: 'move', max: 14, say: ['적보다 높습니다. 기동에서 급강하 공격을 고르세요', '적보다 한참 높습니다. 0을 누르면 급강하 공격입니다'], ready: w => { const s = err(); return L().chase && w.t > 1 && !w.rt?.hush && s.r < 2400 && w.me.pos[1] - w.foe.pos[1] > boomRoom(w.me); }, done: w => w.me.move?.id === 'boom' },
  look: { el: 'look', max: 9, say: ['적 보기를 누르면 적이 있는 쪽을 봅니다', 'C를 누르고 있으면 적이 있는 쪽을 봅니다'], ready: w => (!w.run || w.run.wave > 0) && w.t > 5 && S.away > 2.5, done: () => view.look > .5 },
  shake: { el: 'move', max: 8, chased: 1, say: ['뒤에 적이 붙었습니다. 기동을 누르고 노란 줄에서 고르세요', '뒤에 붙은 적은 기동으로 떼어 냅니다. 1번이나 4번을 눌러 보세요'], ready: w => !!w.rush?.hunter && w.rush.n?.atk > 1, done: w => !!w.me.move },
  swap: { el: 'swap', max: 9, say: ['표적을 누르면 다음 적으로 바뀝니다', 'T를 누르면 다음 적으로 바뀝니다. 화면의 적을 눌러도 됩니다'], ready: w => many() && w.t > 14 && targets().filter(o => o.alive).length > 1 && L().chase, done: w => S.foe !== w.foe && w.pin > 0 },
  order: { el: 'order', max: 9, say: ['요기를 누르면 명령을 내릴 수 있습니다', 'Q 엄호, E 공격, R 자유. 요기에게 내리는 명령입니다'], ready: w => mates().length > 0 && w.t > 20 && L().swap, done: w => w.order !== S.order },
  msl: { el: 'msl', max: 9, say: ['미사일 버튼이 노랄 때 누르세요', '미사일이 적을 잡았습니다. F로 쏘세요'], ready: w => !!(w.me.msl?.on && w.me.msl.n), done: w => fight.events.some(e => e.k === 'fox' && e.by === 'me') }
};
const light = id => { for (const e of document.querySelectorAll('#pad .teach')) e.classList.remove('teach'); if (id && STEP[id].el !== 'stick') $(STEP[id].el)?.classList.add('teach'); };
function show(id) { S.id = id; S.t = 0; if (!id) { box.hidden = true; light(''); return; } S.fired = fight.me.fired; S.thr = GRIP.p; S.foe = fight.foe; S.order = fight.order; box.textContent = STEP[id].say[touch ? 0 : 1]; box.hidden = false; S.box = null; light(touch ? id : ''); shot(1500, .05, .3); }
function learnt(id) { L()[id] = 1; saveRun(); }
/* 毎コマ(game.js の advance から) */
function frame(dt) {
  const w = fight, X = w.rush, quiet = w.net || w.drill || shadowOn() || onSurf(w.foe) || w.dry || w.over || !w.me.alive || RU.pick || paused || RUSH.cut || KC.on || ACEIN.on || view.open > .2; if (quiet) { if (S.id) show(''); return; } if (S.w !== w) { S.w = w; S.away = 0; if (w.run && !RUNLOG.runs && w.rt.hush && !w.run.no) w.rt.hush.end = 34; }
  { const p = w.foe.alive ? spot(vis(w.foe).pos) : null; S.away = p && !(p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H) ? S.away + dt : 0; } S.gap = Math.max(0, S.gap - dt); const busy = X?.atk && X.atk.st !== 'come' || !!X?.hunter;
  if (S.id) { const q = STEP[S.id]; S.t += dt; if (q.done(w)) { learnt(S.id); S.gap = 1.6; shot(2100, .06, .4); return show(''); } if (S.t > q.max) { learnt(S.id); S.gap = 3; return show(''); } if (busy && !(q.chased && X.hunter && !X.atk)) { S.gap = 1; return show(''); } return; }
  if (S.gap > 0 || w.cleared) return; const chased = X?.hunter && !X.atk; if (busy && !chased) return; for (const id in STEP) if (!L()[id] && !STEP[id].chased === !chased && STEP[id].ready(w)) return show(id);
}
/* 案内の箱に、画面の下寄りの字が隠れないように上へ逃がす。x0〜x1 が箱に掛からなければそのまま */
function clear(x0, x1, y, h) { if (!S.id) return y; const r = S.box ||= PAGE.box(box); return r.width && x1 > r.left && x0 < r.right && y + h > r.top - 6 && y < r.bottom ? r.top - 6 - h : y; }
return { S, frame, clear, hide: () => S.id && show(''), again() { RUNLOG.learn = {}; saveRun(); } };
})();
