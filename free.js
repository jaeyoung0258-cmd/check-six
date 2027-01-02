'use strict';
/* ==================================================================
   자유 대전の中身。할 일(공중전と地上攻撃)、조건、地上攻撃の用意。画面は solo.js、設定は setup.js
   選んだ物は prefs に入る。画面へ写すのは FREE.show()(menu.js の showPrefs から)、飛べるかどうかは FREE.ready()(ready から)
   ================================================================== */
const FREE = (() => {
const GOAL = [['air', $t('menu_2')], ['column', $t('menu_3')], ['boats', $t('menu_4')], ['guns', $t('menu_5')], ['bridge', $t('menu_6')]], HOW = { column: $t('menu_43'), boats: $t('menu_44'), guns: $t('menu_45'), bridge: $t('menu_46') };
const RULES = { pack: [$t('menu_7'), [[1, $t('menu_8')], [2, $t('menu_9')], [3, $t('menu_10')]]], size: [$t('menu_11'), Object.entries(SIZES).map(([k, [a, b]]) => [k, $t('menu_12', a, b)])], skill: [$t('menu_13'), [['rookie', $t('menu_14')], ['vet', $t('menu_15')]]], start: [$t('menu_16'), [['front', $t('menu_17')], ['behind', $t('menu_18')], ['ahead', $t('menu_19')]]], alt: [$t('menu_20'), [[600, '600m'], [1500, '1,500m'], [3000, '3,000m'], [6000, '6,000m']]], hour: [$t('menu_21'), Object.entries(HOURS).map(([k, v]) => [k, v[2]])], arms: [$t('menu_22'), [[true, $t('menu_23')], [false, $t('menu_24')]]] };
const key = (k, [v, t]) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`; $('hgGoal').innerHTML = GOAL.map(q => key('goal', q)).join('');
$('rules').innerHTML = Object.entries(RULES).map(([k, [name, list]]) => `<span id="l-${k}">${name}</span><span class="pick" role="group" aria-labelledby="l-${k}">${list.map(q => key(k, q)).join('')}</span>`).join('');

/* 自分の機体を替えると、相手も同じ時代の機体になる。相手だけを替えればどの組み合わせでも戦える。形を読んで並べるのは、空の舞台(pick.js)。地上攻撃の時だけ、ここで並べる */
function choose(side, id) {
  prefs[side] = id; if (side === 'me') prefs.foe = RIVAL[id]; savePrefs(); showPrefs(); ready();
}
/* 地上攻撃の時は、ここで機体を並べる。形を読んでいる途中で지상 공격 へ切り替えられた時の続きも、ここが受け持つ。毎回の表示から呼ばれるので、同じ組では1度だけ */
let lined = '';
function lineUp() {
  const key = prefs.me + prefs.foe; if (mode !== 'menu') return; if (craft.me?.id === prefs.me && craft.foe?.id === prefs.foe) { wanted.me = prefs.me; wanted.foe = prefs.foe; lined = ''; return; } if (lined === key) return; lined = key;      // もう並んでいる組に戻した時は、読んでいる途中の別の組を取りやめる
  Promise.all([board('me', prefs.me), board('foe', prefs.foe)]).then(ready).catch(e => { console.error(e); UI.notice(NO_KIT); }).finally(() => { if (lined === key) lined = ''; });
}
/* 맵を選ぶ。時刻と高度も、その맵の物に合わせる。後から조건 で替えられる */
function place(i) { if (prefs.map === i && prefs.hour === MAPS[i].hour) return; Object.assign(prefs, { hour: MAPS[i].hour, alt: MAP_ALT[i] }); setPref('map', i); }
/* 지상 공격。選んだ条件で1回分を用意しておき、画面の絵と実際の出撃に同じ物を使う */
const SORTIE = { key: '', S: null, seed: (Math.random() * 1e9) | 0 };
function sortieNow() { const key = [prefs.goal, prefs.me, prefs.pack, prefs.skill, prefs.hour, SORTIE.seed].join(); if (SORTIE.key !== key) { SORTIE.key = key; SORTIE.S = makeSortie(prefs.goal, prefs.me, { us: prefs.pack, skill: prefs.skill, seed: SORTIE.seed, sun: (l => [SUN.x / l, SUN.z / l])(Math.hypot(SUN.x, SUN.z) || 1) }); } return SORTIE.S; }
function launchSortie() {
  if (!world || !craft.me || !craft.foe || craft.me.id !== prefs.me || craft.foe.id !== prefs.foe) return; const S = sortieNow(), w = newFight({ us: S.us, them: 1, me: S.me, foe: prefs.foe, skill: prefs.skill, start: 'front', alt: S.alt, arms: false, assist: prefs.aim > 0, seed: SORTIE.seed, at: S.duty.from.at, duty: S.duty }); w.alt = S.alt; w.sortie = S; SORTIE.seed = (Math.random() * 1e9) | 0; begin(w); say(S.task, INK, 6);
}
/* 絵は、下の字にかからない高さに収める */
const sortieScene = dt => { const S = sortieNow(), r = PAGE.box($('hgStage')), h = clamp(PAGE.box($('hgTell')).top - r.top, 90, r.height); GROUND.preview({ me: S.me, us: S.us, duty: S.duty }, SORTIE.key, dt, { left: r.left + r.width * .07, right: r.right, top: r.top, width: r.width, height: h, bottom: r.top + h }); };

/* 選べる条件だけを見せる。土に向かう時と空で戦う時で、条件が違う */
function showFree() {
  if (page === 'free' && prefs.goal !== 'air') lineUp();
  const A = AIRCRAFT[prefs.me], B = AIRCRAFT[prefs.foe], land = prefs.goal !== 'air', Q = [A, B].map(p => LOADOUT[p.id]), any = Q[0] || Q[1], on = !!(any && prefs.arms);
  for (const [k, v] of [['pack', land], ['size', !land], ['start', !land], ['alt', !land], ['arms', !land]]) { const l = $('l-' + k); l.hidden = l.nextElementSibling.hidden = !v; } $('l-skill').textContent = land ? $t('menu_35') : $t('menu_13'); for (const b of all('#rules button[data-k=skill]')) b.textContent = b.dataset.v === 'vet' ? land ? $t('menu_36') : $t('menu_15') : land ? $t('menu_37') : $t('menu_14');
  for (const b of all('#rules button[data-k=arms]')) { b.disabled = !any; if (!any) b.setAttribute('aria-pressed', b.dataset.v === 'false'); }
  /* 一面の雲の中になる高度は選べない。高さの代わりに、訳を書く */
  const deck = v => !land && inDeck(prefs.map, v); if (deck(prefs.alt)) prefs.alt = MAP_ALT[prefs.map]; for (const b of all('#rules button[data-k=alt]')) { const [v, s] = RULES.alt[1].find(q => String(q[0]) === b.dataset.v), no = deck(v); b.disabled = no; b.textContent = no ? $t('solo_8') : s; no ? b.setAttribute('aria-label', `${s}, ${$t('solo_8')}`) : b.removeAttribute('aria-label'); b.setAttribute('aria-pressed', prefs.alt === v); }
  const note = land ? '' : !any ? $t('menu_38') : !on || Q[0] && Q[1] ? '' : $t('menu_39', wa((Q[0] ? B : A).name)); $('armNote').textContent = note; $('armNote').hidden = !note;
  /* 札に出す1行。ふつうの事(正面から、ミサイルあり)は書かない */
  const word = (k, v = prefs[k]) => RULES[k][1].find(q => String(q[0]) === String(v))?.[1] || '', S = land ? [word('pack'), `${$t('menu_35')} ${prefs.skill === 'vet' ? $t('menu_36') : $t('menu_37')}`, word('hour')] : [word('size'), word('skill'), prefs.start !== 'front' ? word('start') : on && afar(A.id, B.id) ? $t('solo_9') : '', word('alt'), word('hour'), any && !on ? $t('menu_24') : ''];
  if (typeof SOLO === 'object') SOLO.free({ land, how: HOW[prefs.goal] || '', arms: on && !land, rules: S.filter(Boolean).join(', '), load: land ? id => prefs.goal === 'bridge' ? bombsFor(id) : RACKS[id] || [] : null });
}
function readyFree() { if (typeof SOLO === 'object' && SOLO.S.run) return; const ok = mode !== 'load' && craft.me?.id === prefs.me && craft.foe?.id === prefs.foe; $('hgGo').disabled = $('train').disabled = !ok; $('hgGo').classList.toggle('wait', !ok); if (page === 'free') $('hgGo').textContent = ok ? $t('menu_29') : $t('menu_30'); }

return { show: showFree, ready: readyFree, choose, place, launch: launchSortie, scene: sortieScene };
})();
