'use strict';
/* ==================================================================
   開始画面:機体選び、条件、性能の比較表。設定は setup.js、조작법 は manual.js
   ================================================================== */
/* 並べる順。小さな絵(thumbs.webp)も同じ順の 4×6 */
const HANGAR = ['p51', 'f86', 'f5a', 'f4d', 'a37', 'f4e', 'f5e', 'f16c', 'f15k', 'fa50', 'f35a', 'kf21', 'yak9p', 'il10', 'mig15', 'mig17', 'mig19s', 'su7', 'mig21', 'a5', 'mig23', 'su25', 'mig29'], BAY = HANGAR.filter(id => AIRCRAFT[id]);
const thumbAt = id => `background-position:${(HANGAR.indexOf(id) % 4) * 100 / 3}% ${(HANGAR.indexOf(id) >> 2) * 100 / 5}%`;      // 小さな絵の中の場所
const RIVAL = { p51: 'yak9p', f86: 'mig15', f5e: 'mig21', f16c: 'mig29', yak9p: 'p51', mig15: 'f86', mig21: 'f5e', mig29: 'f16c' }; fromTypes(RIVAL, t => AIRCRAFT[t.rival] ? t.rival : AIRCRAFT[t.kin].side === t.craft.side ? RIVAL[t.kin] : t.kin);
const GOAL = { goal: [$t('menu_1'), [['air', $t('menu_2')], ['column', $t('menu_3')], ['boats', $t('menu_4')], ['guns', $t('menu_5')], ['bridge', $t('menu_6')]]] };
const RULES = { pack: [$t('menu_7'), [[1, $t('menu_8')], [2, $t('menu_9')], [3, $t('menu_10')]]], size: [$t('menu_11'), Object.entries(SIZES).map(([k, [a, b]]) => [k, $t('menu_12', a, b)])], skill: [$t('menu_13'), [['rookie', $t('menu_14')], ['vet', $t('menu_15')]]], start: [$t('menu_16'), [['front', $t('menu_17')], ['behind', $t('menu_18')], ['ahead', $t('menu_19')]]], alt: [$t('menu_20'), [[600, '600m'], [1500, '1,500m'], [3000, '3,000m'], [6000, '6,000m']]], hour: [$t('menu_21'), Object.entries(HOURS).map(([k, v]) => [k, v[2]])], arms: [$t('menu_22'), [[true, $t('menu_23')], [false, $t('menu_24')]]] };
let noKeys = false;                            // キーボードのない端末

/* 国ごとにまとめて並べる。自分の欄は韓国、相手の欄は北朝鮮を開いておき、もう一方は見出しだけにする。選んだ機体のいる方は、いつも開く */
const fold = (box, g, open) => { const t = $(box).querySelector(`.grp[data-g=${g}]`); t.setAttribute('aria-expanded', open); for (const b of all(`#${box} button[data-g=${g}]:not(.grp)`)) b.hidden = !open; };
for (const [box, side] of [['mine', 'me'], ['theirs', 'foe']]) for (const g of side === 'me' ? ['rok', 'red'] : ['red', 'rok']) {
  const L = BAY.filter(id => AIRCRAFT[id].side === g), t = document.createElement('button'); t.type = 'button'; t.className = 'grp'; t.dataset.g = g; t.innerHTML = `${g === 'rok' ? $t('menu_25') : $t('menu_26')}<small>${$t('menu_27', L.length)}</small>`;
  $(box).lastElementChild.append(t, ...L.map(id => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.dataset.g = g; b.innerHTML = `<i style="${thumbAt(id)}"></i>${AIRCRAFT[id].name.replace('-', '&#8209;')}<small>${AIRCRAFT[id].year}</small>`;
    b.onclick = () => choose(side, id); return b;
  })); fold(box, g, g === (side === 'me' ? 'rok' : 'red')); t.onclick = () => fold(box, g, t.getAttribute('aria-expanded') !== 'true');
}
for (const [box, set] of [['goals', GOAL], ['rules', RULES]]) $(box).innerHTML = Object.entries(set).map(([k, [name, list]]) => `<span id="l-${k}">${name}</span><span class="pick" role="group" aria-labelledby="l-${k}">${list.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</span>`).join('');

/* 自分の機体を替えると、相手も同じ時代の機体になる。相手だけを替えればどの組み合わせでも戦える */
function choose(side, id) {
  prefs[side] = id; if (side === 'me') prefs.foe = RIVAL[id]; savePrefs(); showPrefs(); ready();
  Promise.all([board('me', prefs.me), board('foe', prefs.foe)]).then(ready).catch(e => { console.error(e); $('go').textContent = $t('menu_28'); });
}
/* 자유 대전의 지상 공격。選んだ条件で1回分を用意しておき、画面の絵と実際の出撃に同じ物を使う */
const SORTIE = { key: '', S: null, seed: (Math.random() * 1e9) | 0 };
function sortieNow() { const key = [prefs.goal, prefs.me, prefs.pack, prefs.skill, prefs.hour, SORTIE.seed].join(); if (SORTIE.key !== key) { SORTIE.key = key; SORTIE.S = makeSortie(prefs.goal, prefs.me, { us: prefs.pack, skill: prefs.skill, seed: SORTIE.seed, sun: (l => [SUN.x / l, SUN.z / l])(Math.hypot(SUN.x, SUN.z) || 1) }); } return SORTIE.S; }
function launchSortie() {
  if (!world || !craft.me || !craft.foe || craft.me.id !== prefs.me || craft.foe.id !== prefs.foe) return; const S = sortieNow(), w = newFight({ us: S.us, them: 1, me: S.me, foe: prefs.foe, skill: prefs.skill, start: 'front', alt: S.alt, arms: false, assist: prefs.aim > 0, seed: SORTIE.seed, at: S.duty.from.at, duty: S.duty }); w.alt = S.alt; w.sortie = S; SORTIE.seed = (Math.random() * 1e9) | 0; begin(w); say(S.task, INK, 6);
}
const sortieScene = dt => { const S = sortieNow(), r = PAGE.box($('scene')), q = $('facts').parentElement === $('scene') && PAGE.box($('facts')); GROUND.preview({ me: S.me, us: S.us, duty: S.duty }, SORTIE.key, dt, new DOMRect(r.left, r.top, r.width, q && q.height ? Math.max(120, q.top - r.top) : r.height)); };      // 札に隠れない所を真ん中にする
function ready() { const ok = mode !== 'load' && craft.me?.id === prefs.me && craft.foe?.id === prefs.foe; $('go').disabled = $('train').disabled = !ok; $('go').classList.toggle('wait', !ok); $('go').textContent = ok ? $t('menu_29') : $t('menu_30'); }

const ERA = { p51: $t('menu_31'), yak9p: $t('menu_31'), f86: $t('menu_32'), mig15: $t('menu_32'), f5e: $t('menu_33'), mig21: $t('menu_33'), f16c: $t('menu_34'), mig29: $t('menu_34') };
fromTypes(ERA, t => t.when);
const wa = n => n.replace(/(MiG|Yak|Tu|Il|An|La|Su|KF|FA|RB|RC|AIM|PL|[ABCF])-(?=\d)/g, '$1-\u2060');
function showPrefs() {
  const A = AIRCRAFT[prefs.me], B = AIRCRAFT[prefs.foe], same = ERA[A.id] === ERA[B.id];
  for (const [box, p] of [['mine', A], ['theirs', B]]) { for (const b of all(`#${box} button[data-id]`)) b.setAttribute('aria-pressed', b.dataset.id === p.id); fold(box, p.side, true); }
  SETUP.show();
  const land = prefs.goal !== 'air'; $('theirs').hidden = land; for (const [k, on] of [['pack', land], ['size', !land], ['start', !land], ['alt', !land], ['arms', !land]]) { const l = $('l-' + k); l.hidden = l.nextElementSibling.hidden = !on; } $('l-skill').textContent = land ? $t('menu_35') : $t('menu_13'); for (const b of all('#rules button[data-k=skill]')) b.textContent = land ? b.dataset.v === 'vet' ? $t('menu_36') : $t('menu_37') : b.dataset.v === 'vet' ? $t('menu_15') : $t('menu_14');
  const Q = [A, B].map(p => LOADOUT[p.id]), any = Q[0] || Q[1], on = any && prefs.arms;
  for (const b of all('#rules button[data-k=arms]')) { b.disabled = !any; if (!any) b.setAttribute('aria-pressed', b.dataset.v === 'false'); }
  $('armNote').textContent = !any ? $t('menu_38') : !on || (Q[0] && Q[1]) ? '' : $t('menu_39', wa((Q[0] ? B : A).name)); if (land) { const L = prefs.goal === 'bridge' ? bombsFor(A.id) : RACKS[A.id] || []; $('armNote').textContent = $t('menu_41', L.map(([k, n]) => $t('menu_40', ORDS[k].name, ORDS[k].word, n)).join(', ')); } $('armNote').hidden = !$('armNote').textContent;
  $('duel').innerHTML = `<span class="plate">${wa(A.name)}</span><span class="sr"> ${$t('menu_42')} </span><span class="plate foe">${land ? SORTIES[prefs.goal] : wa(B.name)}</span>`; $('when').textContent = land ? { column: $t('menu_43'), boats: $t('menu_44'), guns: $t('menu_45'), bridge: $t('menu_46') }[prefs.goal] : $t('menu_51', same ? ERA[A.id] + ', ' : '', on ? $t('menu_47') : $t('menu_48'), prefs.size === '1x1' ? $t('menu_49') : $t('menu_50', SIZES[prefs.size].join($t('menu_42')))); $('sound').setAttribute('aria-pressed', prefs.loud); facts(A, land ? null : B); BOOK.show(); for (const id of ['mine', 'theirs']) centre($(id).lastElementChild);
}
/* 選んだ機体の札。中身は polar.js。選びながら見られるように左の絵の下に重ね、縦長の画面でだけ選択欄の下に置く */
function facts(A, B) {
  const narrow = PAGE.is('(max-width:860px) and (orientation:portrait)'), box = $('facts'), home = narrow ? $('rules').parentElement : $('scene'); if (box.parentElement !== home || narrow && box.nextElementSibling !== $('rules')) home.insertBefore(box, narrow ? $('rules') : null); SPEC.card(box, A.id, B?.id || '', { arms: prefs.arms, say: B ? undefined : $('armNote').textContent });
}
/* 選んだ機体が、横に流れる列の中で見える所へ来るようにする */
function centre(box) { const b = box.querySelector('[aria-pressed=true]'); if (b && box.scrollWidth > box.clientWidth + 4) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: 'instant' }); }
for (const id of ['mine', 'theirs', 'mtBay']) { const d = $(id).lastElementChild; new ResizeObserver(() => centre(d)).observe(d); }
$('sound').onclick = () => { wake(); toggleSound(); if (mode === 'fight') cv.focus({ preventScroll: true }); };
$('eye').onclick = () => { toggleView(); cv.focus({ preventScroll: true }); };
$('go').onclick = start; $('again').onclick = start; $('back').onclick = toMenu; $('replay').onclick = openReview; $('hold').onclick = () => paused ? goOn() : pause(true);
const goOn = () => { pause(false); cv.focus({ preventScroll: true }); };
$('goOn').onclick = goOn; $('leave').onclick = () => { pause(false); fight?.drill ? quitCase() : toMenu(); };
/* 연속 출격 を初めからやり直すと、ここまでの点が消える。その時だけ確かめる */
UI.sure($('anew'), () => fight?.run && fight.run.no > fight.run.from * 4 ? $t('menu_52') : '', () => { const d = fight?.drill; d ? launchCase(d.id, d.seed, d.want) : start(); });
addEventListener('resize', () => { RV.base = null; fit(); facts(AIRCRAFT[prefs.me], prefs.goal !== 'air' ? null : AIRCRAFT[prefs.foe]); }); fit(); showPrefs();
noKeys = coarse.matches && !matchMedia('(any-pointer: fine)').matches; $('dzKeys').hidden = noKeys;
requestAnimationFrame(tick);
