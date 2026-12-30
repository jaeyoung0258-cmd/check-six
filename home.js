'use strict';
/* ==================================================================
   記録を守る窓。ホーム画面に追加、別の端末へ移す、届いた記録と合わせる
   ブラウザの記録は、履歴を消した時や、iPhone で長く開かなかった時に消える。ホーム画面に置けば残る
   ホーム画面の案内は公開版(window.SITE がある所)で、触る端末の時だけ出す
   ================================================================== */
const KEEPER = (() => {
const ua = navigator.userAgent, ios = /iP(hone|ad|od)/.test(ua) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, kakao = /KAKAOTALK/i.test(ua), box = $('pass'), URL_ = window.SITE ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://jaeyoung0258-cmd.github.io/check-six/', can = () => !!window.SITE && navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches && !CARRY.solo;
const SHARE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8.500 7L12 3.500 15.500 7M7 10.500H5.500V20.500h13V10.500H17"/></svg>', words = q => [q.best ? $t('home_1', num(q.best)) : '', q.medals ? $t('home_2', q.medals) : '', $t('home_3', num(q.kills))].filter(Boolean).join(', '); let from = null, back = '';
const link = async () => `${URL_}#save=${await CARRY.pack()}`, tell = s => { $('psNote').textContent = s; };
const ICON = '<img src="icon/180.png" alt="">';
function open(html, title, pic_ = '') { from = document.activeElement; box.setAttribute('aria-label', title); $('psBody').innerHTML = `<h2>${pic_}${title}</h2>${html}<p id="psNote" role="status"></p>`; box.hidden = false; $('psShut').focus({ preventScroll: true }); }
function shut() { if (box.hidden) return; box.hidden = true; if (back) { try { history.replaceState(null, '', location.pathname + location.search); } catch {} back = ''; } if (!touch) from?.focus?.({ preventScroll: true }); }
/* 記録を番地に載せてから案内する。iPhone は今の番地をそのままホーム画面へ置くので、開いた時に記録が付いてくる */
async function add() {
  STAT('home'); if (window.ASK_HOME) { const e = window.ASK_HOME; window.ASK_HOME = null; try { await e.prompt(); await e.userChoice; } catch {} return tips(); }
  if (kakao) { open(`<p>${$t('home_4')}</p><button id="psGo" class="slab">${$t('home_5')}</button>`, $t('home_6')); const url = await link(); $('psGo').onclick = () => { location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`; }; return; }
  open(ios ? `<ol><li>${$t('home_7', SHARE_ICON)}</li><li>${$t('home_8')}</li></ol><p>${$t('home_9')}</p>` : `<ol><li>${$t('home_10')}</li><li>${$t('home_11')}</li></ol><p>${$t('home_12')}</p>`, $t('home_13'), ICON);
  if (ios) { const s = await CARRY.pack(); if (box.hidden) return; try { history.replaceState(null, '', `${location.pathname}#save=${s}`); back = s; } catch {} }
}
function move() {
  open(`<p>${$t('home_14')}</p><button id="psSend" class="slab">${$t('home_15')}</button><label for="psIn">${$t('home_16')}</label><div class="row"><input id="psIn" inputmode="url" autocomplete="off" spellcheck="false" placeholder="${$t('home_17')}"><button id="psTake" class="slab sub">${$t('home_18')}</button></div>`, $t('home_19'));
  const made = link(); $('psSend').onclick = async () => { const url = await made; if (touch && navigator.share) { try { await navigator.share({ title: $t('home_20'), url }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); tell($t('home_21')); } catch { $('psIn').value = url; $('psIn').select(); tell($t('home_22')); } };
  $('psTake').onclick = async () => { const d = await CARRY.unpack($('psIn').value); if (!d) return tell($t('home_23')); merge(d); }; $('psIn').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('psTake').click(); if (e.key === 'Escape') shut(); };
}
const merge = d => { CARRY.take(d); back = ''; tell($t('home_24')); setTimeout(() => { try { history.replaceState(null, '', location.pathname + location.search); } catch {} location.reload(); }, 500); };
function ask(d) { const mine = CARRY.sum({ run: RUNLOG, medals: MED }), his = CARRY.sum(d); open(`<dl><div><dt>${$t('home_25')}</dt><dd>${words(his)}</dd></div><div><dt>${$t('home_26')}</dt><dd>${words(mine)}</dd></div></dl><p>${$t('home_27')}</p><button id="psJoin" class="slab">${$t('home_18')}</button>`, $t('home_28')); $('psJoin').onclick = () => merge(d); }
/* 結果の画面の1行。記録ができた頃に、3回まで */
function tips() { const p = $('homeTip'); let n = 0; try { n = +localStorage.getItem('dogfight-tip') || 0; } catch {} const on = can() && n < 3 && RUNLOG.runs > 1 && mode === 'end' && !!fight?.run; p.hidden = !on; if (on && ios) p.querySelector('span').textContent = $t('home_29'); if (on) try { localStorage.setItem('dogfight-tip', n + 1); } catch {} if (!/Firefox/.test(ua)) try { navigator.storage?.persist?.().catch(() => {}); } catch {} }      // Firefox はここで許可の窓を出すので頼まない
const rows = () => { $('mdHome').hidden = !can(); $('mdSay').textContent = CARRY.solo ? $t('home_30') : can() ? $t('home_31') : $t('home_32'); };
$('psShut').onclick = shut; box.onclick = e => { if (e.target === box) shut(); }; $('mdHome').onclick = $('htGo').onclick = add; $('mdMove').onclick = move; addEventListener('keydown', e => { if (e.code === 'Escape' && !box.hidden) { shut(); e.stopImmediatePropagation(); } }, true); rows(); addEventListener('beforeinstallprompt', rows);
if (CARRY.offer) { const t = setInterval(() => { if (!document.body.classList.contains('ready') || mode !== 'menu') return; clearInterval(t); ask(CARRY.offer); }, 200); }
/* Android では、画面の端からなぞると「戻る」になる。戦っている間は出ていかず、止めるだけにする(iPhone は、番地を足すとかえって戻る動きが付くので触らない) */
if (window.SITE && /Android/.test(ua)) { let armed = false; addEventListener('pointerdown', () => { if (mode !== 'fight' || armed) return; try { history.pushState({ six: 1 }, ''); armed = true; } catch {} }, true); addEventListener('popstate', () => { armed = false; if (mode === 'fight' && !fight.over && !paused) pause(true); }); }
return { add, move, tips, shut, ask, can };
})();
