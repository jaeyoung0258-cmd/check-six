'use strict';
/* ==================================================================
   만든 사람と出どころの、ポータル版(credits.js の代わり)
   元の題には実物の機体の名前が入っているので、画面には作った人と許諾だけを出し、外への道も置かない。題と頁は、まとめた物に入れる CREDITS.txt に全部ある(tools/portal.mjs)
   載せるのは、1권に出る音と、この言語で使う書体だけ
   ================================================================== */
const THANKS = [
  [$t('credits_3'), [['Fight2FlyPhoto', 'CC BY 3.0', $t('lite_1')], [$t('credits_1'), 'CC0']]],
  [$t('lite_2'), [['qubodup, ajhartman42295, florianreichelt, dmitryleeo, breiti, trijohnstone, willungawillunga, kyles, 2create, DangerLaef', 'CC0'], [$t('credits_1'), 'CC0']]],
  [$t('credits_68'), [['VSCO 2 Community Edition, Versilian Studios, Sam Gossner, Simon Dalzell', 'CC0']], $t('credits_69')],
  [$t('credits_71'), [['B612, The B612 Project Authors', 'OFL 1.1'], ...(LANG === 'ja' ? [['Zen Kaku Gothic New, The Zen Project Authors', 'OFL 1.1'], ['Klee One, The Klee Project Authors', 'OFL 1.1'], ['Shippori Mincho, The Shippori Mincho Project Authors', 'OFL 1.1'], ['Yomogi, The Yomogi Project Authors', 'OFL 1.1']] : [['Wanted Sans, ' + $t('credits_2'), 'OFL 1.1'], ['East Sea Dokdo, YoonDesign', 'OFL 1.1'], ['Song Myung, The Song Myung Project Authors', 'OFL 1.1'], ['Gowun Batang, The Gowun Batang Project Authors', 'OFL 1.1'], ['Nanum Pen Script, Nanum Brush Script, NHN Corporation, Sandoll Communications', 'OFL 1.1']])]],
  [$t('lite_3'), [['three.js authors', 'MIT']]]
];
function openSources() {
  if (!$('srList').firstChild) {
    $('srBack').querySelector('span').textContent = $t('leaf_src'); $('sources').setAttribute('aria-label', $t('leaf_src'));
    $('srList').innerHTML = `<h3>${$t('cr_h')}</h3><dl class="mk">${[1, 2, 3, 4, 5, 6].map(i => `<div><dt>${$t('cr_n' + i)}</dt><dd><p>${$t('cr_' + i)}</p></dd></div>`).join('')}</dl>` + THANKS.map(([h, L, how]) => `<h3>${h}</h3>${how ? `<p>${how}</p>` : ''}<ul class="thanks">${L.map(([who, lic, note]) => `<li>${who}<span>${lic}${note ? `. ${note}` : ''}</span></li>`).join('')}</ul>`).join('') + `<p>${$t('lite_4')}</p><p class="fic">${$t('leaf_land')}</p><p>${$t('leaf_fic')}</p>`;
  }
  $('sources').hidden = false; $('sources').lastElementChild.scrollTop = 0; if (!touch) $('srBack').focus({ preventScroll: true });
}
const shutSources = () => { $('sources').hidden = true; }; $('srBack').onclick = shutSources; addEventListener('keydown', e => { if (e.code === 'Escape' && !$('sources').hidden) { shutSources(); e.stopImmediatePropagation(); } }, true);
