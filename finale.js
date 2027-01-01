'use strict';
/* ==================================================================
   戦いの終わりの画面(#end)の空。勝ち負けの字と数字は game.js の finish、runui.js の runEnd、meet.js の finish が書き、ここでは後ろの舞台だけを受け持つ
     戦っていた時刻と天気のまま、点を空に大きく立てる。勝てば、残った自分の編隊がその前を飛ぶ。負けたら、落とした相手が通り過ぎる。落ちた機体は、字の向こうで煙を引いて海へ落ちていく
     点  자유 대전 と맞대결は「落とした数:落とされた数」、지상 공격は「壊した数/目標の数」、연속 출격 と함께 출격は得点
   画面が出たことは毎フレーム見て知る(frame)。だから、結果を出す側は何も呼ばなくてよい。결과 から別の場面(전투 리뷰、격추 영상、次の戦い、表紙)へ移る側だけが、先に off か drop を呼ぶ
   ================================================================== */
const FINALE = (() => {
const root = $('end'), S = { st: 0, at: 0, w: null }, stage = document.createElement('div');      // st: 0 出ていない  1 白く隠している途中  2 舞台が立っている
stage.id = 'enStage'; stage.setAttribute('aria-hidden', 'true'); root.prepend(stage); $('enSide').insertBefore($('tally'), $('homeTip')); root.classList.add('sky'); PICK.grip(stage);
const slots = L => L.filter(o => !o.p.surf && craft[o.slot]).map(o => o.slot), up = L => L.filter(o => o.alive), down = L => L.length - up(L).length;

/* 何を立てて、誰を飛ばすか */
function plan() {
  const w = fight, me = w.me, R = w.run, N = w.net, lost = root.classList.contains('lost'), first = L => [...new Set([me, ...L])], wing = slots(first(up(w.us)).filter(o => o.alive));
  if (R) { const k = (N?.mates || []).reduce((s, m) => s + (m.tally?.[1] || 0), R.kills); return { word: num(+$('verdict').dataset.sum || 0), lead: slots(N ? [me, ...N.mates.filter(m => !m.gone)] : [me]), whole: true, fall: Math.min(3, k), gold: root.classList.contains('fresh') }; }
  if (N) { const M = MEET.S.end, t = M.S[MEET.S.T.seat()][3], a = M.w[t], b = M.w[1 - t]; return { word: `${a}:${b}`, foe: lost, lead: slots(lost ? w.them : [me]), whole: true, fall: +(M.L[2] !== 'left') }; }
  if (w.duty?.kind === 'strike') return { word: `${Math.min(struck(w), w.duty.need)}/${w.duty.need}`, lead: wing, fall: wing.length ? 0 : 1 };
  const got = w.team ? w.kills.filter(k => k.of.team && !k.ward).length : +!w.foe.alive, gone = w.team ? down(w.us) : +!me.alive, by = me.hitBy?.by, foe = !wing.length;
  const lead = foe ? slots([...new Set([by, ...w.them])].filter(o => o?.alive && o.team)) : wing; return { word: `${got}:${gone}`, foe, lead, fall: !lead.length ? got + gone : foe ? gone : got };
}
/* 戦っていた時刻と天気の空 */
const skyNow = () => { const w = fight, i = WX.S.name === 'storm' ? 5 : WX.S.name === 'own' ? 3 : w.run ? ERA_MAP[Math.min(w.run.era, ERA_MAP.length - 1)] : w.map >= 0 ? w.map : w.net ? MEET.S.end?.p ?? 0 : 1; return skyOf(i, hourNow); };

function raise(first) {
  S.st = 2; S.h = H; const q = plan(); bits = []; sweepBirds(); sweepBirds(); if (q.whole) { KC.stop(); WRECK.reset(); for (const s of q.lead) if (craft[s]) craft[s].root.scale.setScalar(1); } WRECK.veil(true);
  PICK.leave(true); PICK.enter('enStage', true); PICK.S.over = true; PICK.finale({ ...q, sky: skyNow(), left: Object.fromEntries(fight.all.map(o => [o.slot, o.msl ? o.msl.n : -1])), done: !first }); if (!$('share').hidden) SNAP.pose(); const m = $('mist'); m.style.transition = ''; if (first) PICK.dawn(); else m.style.opacity = 0; root.classList.add('up'); root.classList.toggle('in', first); thin(); drawTrack();
}
/* 空の点と同じことを言っている行(残りの機数)は、背の低い画面では省く。跡の図の場所を空けるため */
const SAME = [$t('squad_42'), $t('squad_49')], thin = () => { for (const e of $('tally').children) e.hidden = H < 520 && SAME.includes(e.firstChild.textContent.trim()); };
function frame() {
  if (mode !== 'end' || root.hidden || !fight) { if (S.st) off(); return; } if (S.st === 2 && S.h !== H) { S.h = H; thin(); } if (RU.pick || S.st === 2) return;      // 機体を選び直している間は、その画面(solo.js)が空を使っている
  if (!S.st) { const first = S.w !== fight; S.w = fight; S.st = 1; S.first = first && !calm.matches && !document.hidden; S.at = performance.now(); if (S.first) { const m = $('mist'); m.style.background = '#e9eff0'; m.style.transition = 'opacity .2s'; m.style.opacity = 1; } return; }
  if (!S.first || performance.now() - S.at > 230) try { raise(S.first); } catch (e) { console.error(e); PICK.leave(true); $('mist').style.opacity = 0; root.classList.remove('sky'); }      // 舞台を立てられなくても、結果の字と釦は出す
}
/* 舞台を片付ける。drop は、次の場面が白く抜けながら始まる時(solo.js の off が続きを受け持つ) */
function drop() { if (!S.st) return; S.st = 0; root.classList.remove('up', 'in'); WRECK.veil(false); if (!PICK.S.over) $('mist').style.opacity = 0; }
function off() { if (!S.st) return; const on = S.st === 2; drop(); if (!on) return; PICK.leave(true); if (fight) { for (const s of sides()) if (craft[s] && planeOf(s)) { stores(s, planeOf(s).msl ? planeOf(s).msl.n : -1); showPlane(s, planeOf(s), 0, true); } moveCamera(0, true); } dirty = true; }
return { S, frame, drop, off, stage };
})();
