'use strict';
/* ==================================================================
   연속 출격 で、最後の時代のエースを落とした後の場面。1950年から乗り継いできた5機が、年の順に1機ずつ並んで飛ぶ
     PARADE.show(w, then)  いまの戦いの上に、空ごと重ねて出す。続けるを押したら then(강화を選ぶ画面)を呼ぶ。空はそのまま残し、次の組の幕が下りた所で off が片付ける
     PARADE.off()          片付ける
     PARADE.S.wait         1機ずつ並んでいる間。勲章の知らせ(medals.js)は、そろうまで待つ
     PARADE.rides(R)       その出撃で、時代ごとに乗った型
   空と機体の並べ方は pick.js の parade。画面(#parade)は、下に見出しと数字と釦だけを置く
   形を読み終えられない時は、この場面を飛ばして先へ進む。その間の音楽は表紙の曲(music.js の menu)
   ================================================================== */
const PARADE = (() => {
const root = $('parade'), S = { on: false, wait: false }, SLOT = ['m2', 'm3', 'm4', 'f2'], SKY = 1, WAIT = 6000;      // SLOT: 古い順に4機を置く所。先頭は自分の機体(me)  SKY: 늦은 오후の거제도
const rides = R => { const plan = R.daily ? DAILY.plan(R.daily).rides : null; return ERAS.map((E, i) => { const L = [E.me, ...E.or], id = i === R.era ? R.ride : plan ? plan[i] : RUNLOG.rides[i]; return L.includes(id) ? id : E.me; }); };
const tags = ERAS.map(E => { const e = document.createElement('div'); e.innerHTML = `<small>${E.year}</small><b></b>`; $('pdTags').append(e); return e; });
function tag(i, x, y, k) { const e = tags[i]; e.style.opacity = k.toFixed(2); if (k > 0) e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`; }
/* 白く隠している間に、4機の形を用意して並べる */
async function show(w, then) {
  const R = w.run, me = w.me.type, L = rides(R), m = $('mist'), here = () => fight === w && RU.R === R && S.on; L[L.length - 1] = me; S.on = true; RU.busy = true; RU.pick = []; RU.pops = []; RU.big = null; RU.ride = RU.turn = () => {}; RU.drop = off; RU.at = clock; view.f0 = view.f; RU.yaw = sunSide(w.me.f); held.clear(); release(); letGo({ pointerId: stick.id }); openMoves(false); $('pad').hidden = true; document.body.classList.add('picking', 'riding');
  const skip = () => { S.on = false; music(''); RU.ride = RU.turn = RU.drop = null; document.body.classList.remove('riding'); RU.busy = false; m.style.opacity = 0; then(); };
  sndPull(L.map(sndEng), true); music('menu'); m.style.background = '#e9eff0'; m.style.transition = calm.matches ? '' : 'opacity .5s'; m.style.opacity = 1; const got = await Promise.race([Promise.all([...L.map(needKit), nap(calm.matches ? 60 : 520)]).then(() => true, () => false), nap(WAIT)]); m.style.transition = ''; if (!here()) { m.style.opacity = 0; return; } if (!got) return skip();
  try {
    if (paintNo(prefs.paint)) await Promise.all(L.map(id => readyCoat(kitNow[id], paintNo(prefs.paint)))); for (const id of L) for (const k of ['map', 'roughnessMap', 'bumpMap']) if (kitNow[id]?.skin[k]) { renderer.initTexture(kitNow[id].skin[k]); await nap(12); } if (!here()) { m.style.opacity = 0; return; }      // 絵を先に GPU へ送っておく。1機ずつ並ぶ途中で引っ掛からないように
    KC.stop(); WRECK.reset(); L.slice(0, -1).forEach((id, i) => { const s = SLOT[i]; if (craft[s]?.id !== id) { scrap(s); craft[s] = build(kitNow[id], id); seen[s] = {}; } }); dressAll();
    PICK.leave(); PICK.enter('pdStage'); PICK.S.over = true; PICK.world(SKY); L.forEach((id, i) => { tags[i].lastElementChild.textContent = wa(AIRCRAFT[id].name); tag(i, 0, 0, 0); });
    $('pdHead').textContent = $t('runui_132', ERAS[ERAS.length - 1].year); $('pdSay').textContent = $t('parade_1'); $('pdFacts').innerHTML = [[$t('halt_1'), num(R.score)], [$t('runui_185'), $t('runui_186', R.kills)], [$t('runui_190'), lasted(R.time + w.t)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    S.go = () => { if (!root.classList.contains('all')) return PICK.skip(); root.className = 'over'; PICK.bare(); music(''); RU.ride = RU.turn = null; document.body.classList.remove('riding'); if (paused) pause(false); then(); };
    root.className = ''; root.hidden = false; S.wait = true; bus.pace = 1; PICK.parade({ L: L.map((id, i) => ({ slot: SLOT[i] || 'me', era: i })), tag, all: () => { S.wait = false; if (root.className) return; root.classList.add('all'); stinger('rank', .8); if (!touch) $('pdGo').focus({ preventScroll: true }); } }); PICK.dawn(); RU.busy = false;
  } catch (e) { console.error(e); off(); skip(); }
}
function off() { root.hidden = true; S.wait = false; if (!S.on) return; S.on = false; music(''); RU.ride = RU.turn = RU.drop = null; document.body.classList.remove('riding'); PICK.leave(); if (fight) moveCamera(0, true); dirty = true; }
/* 鍵盤。Esc は釦と同じ。並んでいる途中の Enter と空白も同じ。ほかの鍵は受け付けない */
const key = e => { if (root.hidden || root.className === 'over') return false; if (e.code === 'Escape' || !root.className && /^(Enter|Space)$/.test(e.code)) { S.go?.(); e.preventDefault(); } return true; };
$('pdGo').onclick = () => S.go?.(); root.addEventListener('click', e => { if (!e.target.closest('button')) PICK.skip(); });
return { S, show, off, rides, key };
})();
