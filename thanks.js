'use strict';
/* 音と字の出どころ credits.js。元の題には実物の機体の名前が入っているので、画面には作った人と許諾だけを出す。題と頁は、まとめた物に入れる CREDITS.txt に全部ある */
const THANKS = [
  [$t('credits_3'), [['Fight2FlyPhoto', 'CC BY 3.0', $t('lite_1')], [$t('credits_1'), 'CC0'], ['laribum, Julien_Matthey, StoneyJ, ikbenraar, Sandermotions, qubodup, hhoffren', 'CC0']]],
  [$t('lite_2'), [['qubodup, ajhartman42295, florianreichelt, dmitryleeo, breiti, trijohnstone, willungawillunga, kyles, 2create, DangerLaef', 'CC0'], [$t('credits_1'), 'CC0']]],
  [$t('credits_62'), [['Kokoro 82M, hexgrad', 'Apache 2.0'], ['Supertonic 3, Supertone', 'OpenRAIL-M']], $t('credits_63')],
  [$t('credits_68'), [['VSCO 2 Community Edition, Versilian Studios, Sam Gossner, Simon Dalzell', 'CC0']], $t('credits_69')],
  [$t('credits_71'), [['Saira Condensed, Omnibus-Type', 'OFL 1.1'], ['Wanted Sans, ' + $t('credits_2'), 'OFL 1.1'], ['B612, The B612 Project Authors', 'OFL 1.1']]],
  [$t('lite_3'), [['three.js authors', 'MIT']]]
];
function openSources() {
  if (!$('srList').firstChild) { $('srList').innerHTML = THANKS.map(([h, L, how]) => `<h3>${h}</h3>${how ? `<p>${how}</p>` : ''}<ul class="thanks">${L.map(([who, lic, note]) => `<li>${who}<span>${lic}${note ? `. ${note}` : ''}</span></li>`).join('')}</ul>`).join('') + `<p>${$t('lite_4')}</p>`; const shut = () => { $('sources').hidden = true; if (!touch) $('stSources')?.focus({ preventScroll: true }); }; $('srBack').onclick = shut; addEventListener('keydown', e => { if (e.code === 'Escape' && !$('sources').hidden) { shut(); e.stopImmediatePropagation(); } }, true); }
  $('sources').hidden = false; $('sources').lastElementChild.scrollTop = 0; if (!touch) $('srBack').focus({ preventScroll: true });
}
