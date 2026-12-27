'use strict';
/* ==================================================================
   連続出撃と오늘의 출격 だけの版(LITE、ポータル版)で、読まないファイルの代わりに置く空の返事
   任務、地上攻撃、ふたりの対戦、訓練、リビュー、動画、共有、ホーム画面の案内のファイルは読まない(index.html の FULL_ONLY)
   共通のコードがそれらへ「いま要るか」と聞きに来る所にだけ、「要らない」と答える物を並べる。ここに無い名前は、LITE では通らない道の中にしか出てこない
   ================================================================== */
const NO = () => false, NOOP = () => {};
/* 地上と海の標的 ground.js, groundfx.js, station.js, shadow.js */
const onSurf = NO, ORDS = {}, RACKS = {}, GROUND = { S: {}, on: NO, aiming: NO, event: NO, hud: NO, advise: () => null, begin: NOOP, clear: NOOP, unview: NOOP, fell: NOOP }, shadowOn = NO, glanceSide = NO, BESIDE = { k: 0 };
/* 任務 missions.js, sortie.js, briefs.js, duty.js */
const SORTIES = {}, BRIEF = {}, OPS = { id: '', log: {} }, OPS_LIST = [], doneOps = () => 0;
/* ふたり versus.js, duo.js, meet.js。w.net は無いので、DUEL と DUO は呼ばれない */
const faceoff = NO;
/* 訓練、見本、リビュー、動画、共有 */
const TR = { foe0: null }, leaveReview = NOOP, leaveBoard = NOOP, giveBack = NOOP, CLIP = { S: { on: false }, reset: NOOP, keep: NOOP, offer: NOOP, after: NOOP, frame: NOOP }, SNAP = { reset: NOOP, want: NOOP, ready: NOOP, after: NOOP };
/* ホーム画面の案内、全体の画面、新しい版の知らせ home.js, full.js, fresh.js */
const KEEPER = { can: NO, tips: NOOP, add: NOOP, move: NOOP }, FULL = { can: false, ios: false, set: NOOP }, FRESH = { look: NOOP };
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
