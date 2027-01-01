'use strict';
/* ==================================================================
   公開版(window.SITE がある所)だけの仕事。新しい版が出たら表紙で知らせ、2度目からは手元の物で開けるようにする(sw.js)
   ホーム画面に置いた物は、閉じずに何日も使われる。戻って来た時と、戦いから表紙へ戻った時に、いま出ている版と見比べる
   ================================================================== */
const FRESH = (() => {
if (!window.SITE || !window.VER) return { look() {} };
const S = { at: performance.now(), found: false }, mine = JSON.stringify(VER), show = () => { $('cvNew').hidden = !S.found; };
async function look(gap = 10) {
  if (S.found || performance.now() - S.at < gap * 60e3) return show(); S.at = performance.now();
  try { const r = await fetch('index.html', { cache: 'no-cache' }), m = r.ok && /window\.VER = (\{[^}]*\});/.exec(await r.text()); S.found = !!m && m[1] !== mine; } catch {} show();
}
$('cvNew').onclick = () => location.reload(); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
/* 読み終えて少し落ち着いてから、置き場を作る。ホーム画面に置いた人には、残りの機体と音も少しずつ全部置く(合わせて20MBほど)。1950年代の編の絵と音(war/、45MB)は、遊んだ人の分だけ残す */
if (!window.TRIAL && 'serviceWorker' in navigator && !/KAKAOTALK/i.test(navigator.userAgent)) { const t = setInterval(() => {
  if (!document.body.classList.contains('ready')) return; clearInterval(t); setTimeout(async () => {
    try { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); const r = await navigator.serviceWorker.ready; const [ver, war] = [false, true].map(q => Object.fromEntries(Object.entries(VER).filter(([f]) => f.startsWith('war/') === q))); r.active?.postMessage({ ver, war, have: performance.getEntriesByType('resource').map(q => q.name).filter(u => u.startsWith(location.origin)), all: CARRY.solo && !navigator.connection?.saveData }); } catch (e) { console.warn('sw', e); }
  }, 2500);
}, 500); }
return { look, S };
})();
