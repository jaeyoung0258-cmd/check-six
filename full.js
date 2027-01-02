'use strict';
/* ==================================================================
   全体の画面。Android のブラウザだけで使う(iPhone は動画のほかに許していないので、ホーム画面への追加を案内する。home.js)
   はじめて押した時に入り、画面を横に固定する。入れない所(アプリの中のブラウザなど)では、1度試して終わる
   メニューで自分から出た時はそのままにして、次に大きな釦を押した時に入り直す。戦いの途中で出てしまった時は、止めて待つ
   設定の「전체 화면」を 끔 にすると入らない。共有やリンクの窓を開く釦では入らない(1回押して使えるのはどちらか片方だけなので)
   ================================================================== */
const FULL = (() => {
const root = document.documentElement, ua = navigator.userAgent, ios = /iP(hone|od)/.test(ua), can = /Android/.test(ua) && matchMedia('(pointer: coarse)').matches && !!document.fullscreenEnabled && !!root.requestFullscreen && !CARRY.solo, KEEP = '#share,#pass,#htGo,#mdHome,#mdMove,#stHome,#stKeep,#stMove,#mtAsk,#clip,#sgBox,#sgType,a[href],[data-sw=full]'; let off = false, busy = false, dead = 0;
const is = () => !!document.fullscreenElement;
async function enter() {
  if (!can || busy || is() || dead > 1) return; busy = true;
  try { await root.requestFullscreen({ navigationUI: 'hide' }); off = false; dead = 0; try { await screen.orientation.lock('landscape'); } catch {} } catch { dead++; } finally { busy = false; }
}
const set = on => { if (on) { off = false; dead = 0; enter(); } else if (is()) document.exitFullscreen().catch(() => {}); };
if (can) {
  addEventListener('click', e => { if (!prefs.full || is() || mode === 'fight' && !paused || e.target.closest?.(KEEP) || off && !e.target.closest?.('.slab:not(.sub)')) return; enter(); }, true);
  document.addEventListener('fullscreenchange', () => { if (is()) return; if (mode === 'fight' && fight && !fight.over && !fight.net && !paused) pause(true); else if (mode !== 'fight') off = true; });
}
/* 設定の行。iPhone では、ホーム画面への追加を開く釦になる */
const row = can ? [$t('full_1'), [[true, $t('full_2')], [false, $t('full_3')]]] : ios && !CARRY.solo && window.SITE ? [$t('full_1'), [['home', $t('full_4')]]] : null;
return { can, ios, is, enter, set, row };
})();
