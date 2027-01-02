'use strict';
/* ==================================================================
   조작법の画面。左に種類、右に中身。表紙と一時停止から開く
   ボタンの絵は戦闘中の物(index.html の #pad)と同じ形、機動の線は 64×64 の枠に描く(白 自分  青 요기  赤 적)
   ================================================================== */
const MANUAL = (() => {
const pen = matchMedia('(any-pointer: fine)').matches, hands_ = navigator.maxTouchPoints > 0 && (coarse.matches || !pen), S = { tab: hands_ ? 'pad' : 'key', from: null }, box = $('manual'), body = $('mnBody');
const K = s => s.split(' ').map(q => `<kbd>${q}</kbd>`).join(''), ring = (k, word, big) => `<span class="rk${big ? ' big' : ''}">${k ? pic(k) : ''}${word}</span>`, item = (k, name, say) => `<li><span class="k">${k}</span><div><b>${name}</b><p>${say}</p></div></li>`;
const STICK = '<svg width="62" height="62" viewBox="0 0 62 62" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="31" cy="31" r="29" stroke-opacity=".5"/><circle cx="40" cy="22" r="12" fill="rgba(242,255,244,.22)"/><path d="M31 27v8M27 31h8" stroke-opacity=".5"/></svg>', LEVER = '<svg width="46" height="62" viewBox="0 0 46 62" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M36 4v54" stroke-opacity=".6"/><path d="M39 4v10" stroke="#ff9a3c" stroke-width="4"/><path d="M39 50v8" stroke-width="4" stroke-opacity=".5"/><rect x="6" y="18" width="32" height="17" rx="2" fill="#0a1830"/><path d="M13 26.5h18" stroke-opacity=".7"/></svg>';
const PAD = () => `<ul class="keysay">${[
  item(STICK, $t('manual_1'), $t('manual_2')),
  item(ring('', $t('manual_3'), 1), $t('manual_3'), $t('manual_4')),
  item(ring('missile', $t('manual_5')), $t('manual_5'), $t('manual_6')),
  item(ring('flare', $t('manual_7')), $t('manual_7'), $t('manual_8')),
  item(ring('flick', $t('manual_9')), $t('manual_9'), $t('manual_10')),
  item(ring('dive', $t('moves_54')), $t('moves_54'), $t('manual_100')),
  item(ring('chase', $t('manual_11')), $t('manual_11'), $t('manual_12')),
  item(ring('eye', $t('manual_13')), $t('manual_13'), $t('manual_14')),
  item(LEVER, $t('manual_15'), $t('manual_16')),
  item(ring('target', $t('manual_17')), $t('manual_17'), $t('manual_18')),
  item(ring('wing', $t('manual_19')), $t('manual_19'), $t('manual_20'))].join('')}</ul>`;
const KEY = () => `<ul class="keysay">${[
  item(K('↑ ↓ ← →'), $t('manual_1'), $t('manual_21')),
  item(K($t('manual_22')), $t('manual_23'), $t('manual_24')),
  item(K('Space'), $t('manual_3'), $t('manual_25')),
  item(K('F'), $t('manual_5'), $t('manual_26')),
  item(K('G'), $t('manual_7'), $t('manual_27')),
  item(`${K('1')}~${K('0')}`, $t('manual_9'), $t('manual_28')),
  item(K('B'), $t('moves_54'), $t('manual_100')),
  item(K('Shift'), $t('manual_11'), $t('manual_29')),
  item(K('- ='), $t('manual_30'), $t('manual_31')),
  item(K('X Z'), $t('manual_32'), $t('manual_33')),
  item(K('C V'), $t('manual_34'), $t('manual_35')),
  item(K('T'), $t('manual_36'), $t('manual_37')),
  item(K('Q E R'), $t('manual_38'), $t('manual_39')),
  item(K('Tab Y'), $t('manual_40'), $t('manual_41')),
  item(K('Esc H M'), $t('manual_42'), $t('manual_43'))].join('')}</ul>`;

/* ---------- 計器の図 ---------- */
const DIAL = () => { const kt = prefs.unit === 'kt', T = (x, y, s, o = '') => `<text x="${x}" y="${y}" ${o}>${s}</text>`, dot = (n, x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="#ffc83a"/><text x="${x}" y="${y + 4}" text-anchor="middle" fill="#0a1730" stroke="none" font-size="11.5" font-weight="700">${n}</text>`, tick = (x, d) => Array.from({ length: 11 }, (_, i) => `M${x} ${72 + i * 14}h${d * (i % 5 ? 5 : 10)}`).join('');
  return `<figure><svg viewBox="0 0 640 300" role="img" aria-label="${$t('manual_60')}" font-family="Six Hud,Six Text,monospace" font-size="13" fill="#f2fff4" stroke-linejoin="round"><path d="M0 0h640v300H0z" fill="rgba(6,16,36,.34)"/><g fill="none" stroke="#f2fff4" stroke-width="1.3">
  <path d="M206 72v140${tick(206, -1)}M434 72v140${tick(434, 1)}"/><path d="M200 142l-7-6v-9h-52v30h52v-9zM440 142l7-6v-9h62v30h-62v-9z" fill="rgba(6,16,34,.6)"/><path d="M211 142v-26M207 116h8" stroke-width="1.8"/></g>
  <path d="M206 92h4v22h-4z" fill="#6fe39a"/><path d="M212 170l9-5v10zM428 118l-9-5v10z" fill="#ff4a52"/>
  ${T(185, 147, kt ? '470' : '870', 'text-anchor="end" font-size="17" font-weight="700"')}${T(502, 147, kt ? '7,800' : '2,380', 'text-anchor="end" font-size="17" font-weight="700"')}${T(196, 60, kt ? 'KT' : 'KM/H', 'text-anchor="end" font-size="11"')}${T(446, 60, kt ? 'FT' : 'M', 'font-size="11"')}
  ${T(196, 233, 'G 5.2', 'text-anchor="end"')}${T(196, 250, 'M .82', 'text-anchor="end"')}${T(196, 267, 'PS +34', 'text-anchor="end"')}${T(196, 284, 'E +320', 'text-anchor="end"')}${T(446, 234, kt ? 'R 2,600' : 'R 790')}
  <g fill="none" stroke="#ffc83a" stroke-width="1.6"><circle cx="320" cy="126" r="24"/><path d="M320 93a33 33 0 1 1-31 44" stroke-width="2.6"/></g><path d="M298 126h12M330 126h12M320 128v14" stroke="#f2fff4" stroke-width="1.2" transform="translate(-8 26)"/>${SLIM ? '<path d="M320 119l3 6 12 5v2l-12-2-1 6 3 2v1h-10v-1l3-2-1-6-12 2v-2l12-5z" fill="#0c1a30"/>' : `<image href="${sideArt('mig29', 'l')}" x="298" y="114" width="44" height="22"/>`}<circle cx="320" cy="126" r="2" fill="#ffc83a"/>
  ${T(320, 76, kt ? '1,500ft' : '460m', 'text-anchor="middle" font-size="14" font-weight="700"')}${T(320, 58, 'SHOOT', 'text-anchor="middle" font-weight="700" style="fill:#ffc83a"')}
  <path d="M598 196l14 11-14 11" fill="none" stroke="#ff4a52" stroke-width="2.6"/><text x="586" y="205" text-anchor="end" font-family="Six Text,sans-serif" font-weight="600">${$t('manual_61')}</text><text x="586" y="222" text-anchor="end">+200m</text>
  ${dot(1, 128, 142)}${dot(2, 236, 170)}${dot(3, 192, 103)}${dot(4, 527, 142)}${dot(5, 364, 108)}${dot(6, 364, 72)}${dot(7, 124, 254)}${dot(8, 602, 176)}</svg></figure>
  <ol class="legend">${[[$t('manual_44'), $t('manual_45')], [$t('manual_46'), $t('manual_47')], [$t('manual_48'), $t('manual_49')], [$t('manual_50'), $t('manual_51')], [$t('manual_52'), $t('manual_53')], [$t('manual_54'), $t('manual_55')], [$t('manual_56'), $t('manual_57')], [$t('manual_58'), $t('manual_59')]].map(([b, s]) => `<li><div><b>${b}</b>${s}</div></li>`).join('')}</ol>`; };

const SP = LANG === 'ja' ? '' : ' ';      // 日本語は、太い字の前後を空けない
/* 節ごとに、強化の札の絵(cards.webp)を印に使う */
const tip = (art_, head, ...L) => `<section class="how">${picture(art_)}<div><h3>${head}</h3>${L.map(p => `<p>${p}</p>`).join('')}</div></section>`;
const HOW = () => tip('tail', $t('manual_63'), `${$t('manual_64')}${SP}<strong>${$t('manual_65')}</strong>${$t('manual_66')}`)
  + tip('mirror', $t('manual_67'), `${$t('manual_68')}${SP}<strong>${$t('manual_69')}</strong>${SP}${$t('manual_70')}`, $t('manual_71'))
  + tip('hawk', $t('manual_72'), `${$t('manual_73')}${SP}<strong>${$t('manual_74')}</strong>${$t('manual_75')}`)
  + tip('flare', $t('manual_76'), `${$t('manual_77')}${SP}<strong>${$t('manual_78')}</strong>${$t('manual_79')}`, ...(SLIM ? [] : [$t('manual_104'), $t('manual_105')]))      // 사람과 붙는 1970년대 と 2010~20년대 は、避け方が違う(halls.js)
  + tip('mate', $t('manual_80'), `${$t('manual_81')}${SP}<strong>${$t('manual_82')}</strong>${$t('manual_83')}${SP}<strong>${$t('manual_84')}</strong>${$t('manual_85')}${SP}<strong>${$t('manual_86')}</strong>${$t('manual_87')}`, $t('manual_88'))
  + (mode === 'menu' && !LITE ? `<button type="button" id="mnTrain" class="slab sub">${$t('manual_62')}</button>` : '');

/* ---------- 機動の線 ---------- */
const PATHS = {
  break: ['M32 60V40C32 25 41 17 56 17', '', 'M21 62V46'], hiyo: ['M8 50C18 48 22 14 34 13 45 12 50 30 53 41', '', 'M14 58C30 59 46 56 56 51'], loyo: ['M8 24C18 26 23 52 34 53 45 54 50 38 53 25', '', 'M12 13C28 8 44 8 56 12'], barrel: ['M5 43C19 43 22 14 34 14 44 14 45 34 35 34 26 34 32 44 58 42', '', 'M4 53H22'],
  immel: ['M6 52H34C54 52 54 14 34 14H14', '', ''], splits: ['M8 13H32C53 13 53 51 32 51H12', '', ''], scissors: ['M18 60C18 46 46 46 44 32 42 20 20 20 22 6', '', 'M44 62C46 50 18 48 19 35 20 25 40 24 42 15'], spiral: ['M12 8C54 7 56 21 32 23 8 25 10 35 33 37 52 39 50 47 36 50 28 52 30 56 44 58', '', ''], extend: ['M10 16C24 18 40 34 56 44', '', 'M6 34C8 46 20 50 26 42'], boom: ['M7 9C20 13 27 45 34 45 41 45 46 22 56 9', '', 'M20 54H44'],
  cross: ['M18 60V34C18 17 40 13 45 27L49 46', 'M46 60V34C46 17 24 13 19 27L15 46', ''], split: ['M28 56V38C28 25 19 20 8 16', 'M37 56V38C37 25 46 20 57 16', 'M32.5 63V52'], sand: ['M52 22C46 10 30 8 20 14', 'M20 58C38 60 52 52 55 41', 'M56 36C56 31 55 28 54 26'], brack: ['M26 60C9 48 9 28 25 17', 'M38 60C55 48 55 28 39 17', 'M32 5V20'], drag: ['M22 58V12', 'M58 46C50 60 34 62 25 56', 'M22 63V61']
};
const art = id => { const [a, b, c] = PATHS[id] || ['', '', '']; return `<svg viewBox="0 0 64 64" fill="none" stroke-width="2.2" stroke-linecap="square" aria-hidden="true">${c ? `<path d="${c}" stroke="#ff6a70" stroke-width="1.8" marker-end="url(#mkE)"/>` : ''}${b ? `<path d="${b}" stroke="#7cc0ff" marker-end="url(#mkM)"/>` : ''}<path d="${a}" stroke="#f2fff4" marker-end="url(#mkA)"/></svg>`; };
const HEADS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[['mkA', '#f2fff4'], ['mkM', '#7cc0ff'], ['mkE', '#ff6a70']].map(([id, c]) => `<marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto"><path d="M0 0L10 5 0 10z" fill="${c}"/></marker>`).join('')}</defs></svg>`;
document.body.insertAdjacentHTML('beforeend', HEADS);      // 矢じり。조작법 と、戦闘中の기동の一覧(input.js)が使う
const MOVES_ = () => { const row = (L, keys) => `<ul class="mvs">${L.map((m, i) => `<li>${art(m.id)}<div><b>${m.name}${keys ? `<kbd>${(i + 1) % 10}</kbd>` : hands_ && !m.pair ? wayArt(m.id) : ''}</b>${$t('manual_99', m.use, m.how)}</div></li>`).join('')}</ul>`; return `<h3>${$t('manual_91')}</h3><p>${$t(hands_ ? 'manual_89' : 'manual_92')}</p><p>${$t('manual_101')}${SLIM ? '' : SP + $t('manual_102')}</p>${row(MOVES, pen)}<h3>${$t('manual_93')}</h3><p>${$t('manual_94')}${hands_ ? SP + $t('manual_90') : ''}</p>${row(PAIRS, pen)}`; };

const TABS = { ...(hands_ ? { pad: [$t('manual_95'), PAD] } : null), ...(pen || !hands_ ? { key: [$t('manual_96'), KEY] } : null), dial: [$t('manual_97'), DIAL], how: [$t('manual_98'), HOW], move: [$t('manual_9'), MOVES_] };
function draw() { $('mnTabs').innerHTML = Object.entries(TABS).map(([k, [t]]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === S.tab}">${t}</button>`).join(''); body.innerHTML = (!SLIM && mode === 'menu' && /pad|key/.test(S.tab) ? `<div class="set_"><div><b>${$t('school_25')}</b><small>${$t('school_26')}</small></div><button type="button" id="mnSchool" class="slab sub">${$t('school_27')}</button></div>` : '') + TABS[S.tab][1](); body.scrollTop = 0; const b = $('mnTrain'), f = $('mnSchool'); if (b) b.onclick = () => { close(); swipe(openDrill); }; if (f) f.onclick = () => { close(); SCHOOL.start(); }; }
function open(tab) { S.from = document.activeElement; if (typeof tab === 'string' && TABS[tab]) S.tab = tab; wake(); draw(); box.hidden = false; if (!touch) $('mnBack').focus({ preventScroll: true }); }
function close() { if (box.hidden) return; box.hidden = true; if (!touch) S.from?.focus?.({ preventScroll: true }); dirty = true; }
$('mnTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === S.tab) return; S.tab = b.dataset.tab; draw(); if (!touch) $('mnTabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
$('mnBack').onclick = close; $('cvManual').onclick = $('stManual').onclick = () => open();
return { open, close, art };
})();
