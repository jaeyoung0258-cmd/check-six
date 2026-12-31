'use strict';
/* ==================================================================
   仕上げ。どの画面にもある釦をつなぎ、いまの設定を画面へ写し、毎フレームの仕事を始める。자유 대전 の画面は free.js
   ================================================================== */
/* いまの設定を、画面にある物へ写す */
function showPrefs() { SETUP.show(); $('sound').setAttribute('aria-pressed', prefs.loud); BOOK.show(); if (!SLIM) FREE.show(); }
const ready = () => { if (!SLIM) FREE.ready(); };
let noKeys = false;                            // キーボードのない端末

$('sound').onclick = () => { wake(); toggleSound(); if (mode === 'fight') cv.focus({ preventScroll: true }); };
$('eye').onclick = () => { toggleView(); cv.focus({ preventScroll: true }); };
$('again').onclick = start; $('back').onclick = toMenu; if (!SLIM) $('replay').onclick = openReview; $('hold').onclick = () => paused && !HALT.leaving() ? goOn() : pause(true);
/* 止めた所から続ける。カメラが自機の後ろへ戻ってから動き出す(halt.js) */
const goOn = () => { if (HALT.back(() => pause(false))) { $('stop').hidden = true; SETUP.close(); MANUAL.close(); } else pause(false); cv.focus({ preventScroll: true }); };
$('goOn').onclick = goOn; $('leave').onclick = () => { pause(false); fight?.drill ? quitCase() : toMenu(); };
/* 연속 출격 を初めからやり直すと、ここまでの点が消える。その時だけ確かめる */
UI.sure($('anew'), () => fight?.run && fight.run.no > fight.run.from * 4 ? $t('menu_52') : '', () => { const d = fight?.drill; d ? launchCase(d.id, d.seed, d.want) : start(); });
addEventListener('resize', () => { if (!SLIM) RV.base = null; fit(); }); fit(); showPrefs();
noKeys = coarse.matches && !matchMedia('(any-pointer: fine)').matches; if (!SLIM) $('dzKeys').hidden = noKeys;
requestAnimationFrame(tick);
