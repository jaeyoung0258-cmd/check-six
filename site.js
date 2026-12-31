'use strict';
/* ==================================================================
   公開の番地で開いた비행 일지 と1950年代の編だけの仕事。前の版で full.js、home.js、fresh.js がしていた事のうち、紙の上でも要る物
   ポータル版と비공개 확인판 では読まない(window.SITE が無い)
   全体の画面  Android のブラウザだけ。紙を押した時に入る。飛んでいる間は、画面が変わる拍子に止まることがあるので入らない。途中で出てしまったら、止めて待つ
   戻る        Android では画面の端からなぞると「戻る」になる。飛んでいる間は出ていかず、止めるだけにする
   置き場      2度目からはすぐに開き、回線が無くても続きが読めるようにする(sw.js)。古い版の物もここで捨てる
   ================================================================== */
{
  const root = document.documentElement, ua = navigator.userAgent, droid = /Android/.test(ua), flying = () => mode === 'fight' && !paused && (!FIFTY || ['fly', 'tour'].includes(SCENE.S.state));
  /* 送る、写真と動画に残す、外への道は、押した1回を自分で使う(1回押して使えるのはどちらか片方だけ) */
  const KEEP = '#tdSend,#rpp,#rpm,a[href]'; let busy = false, dead = 0, been = false, armed = false;
  if (droid && matchMedia('(pointer: coarse)').matches && document.fullscreenEnabled && root.requestFullscreen && !CARRY.solo) {
    const enter = async () => { if (busy || dead > 1) return; busy = true; try { await root.requestFullscreen({ navigationUI: 'hide' }); been = true; dead = 0; try { await screen.orientation.lock('landscape'); } catch {} } catch { dead++; } finally { busy = false; } };
    addEventListener('click', e => { if (document.fullscreenElement || !prefs.full || flying() || e.target.closest?.(KEEP) || !been && e.target.closest?.('#cvBack')) return; enter(); }, true);      // 初めて入る時だけ、空へ戻る釦では入らない
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && flying()) SCENE.pause(true); });
  }
  if (droid) {
    addEventListener('pointerdown', () => { if (armed || !flying()) return; try { history.pushState({ six: 1 }, ''); armed = true; } catch {} }, true);
    addEventListener('popstate', () => { armed = false; if (flying()) SCENE.pause(true); });
  }
  if (!window.TRIAL && 'serviceWorker' in navigator && !/KAKAOTALK/i.test(ua)) { const t = setInterval(() => {
    if (!document.body.classList.contains('ready')) return; clearInterval(t); setTimeout(async () => {
      if (!FIFTY) try { await LATE.need(); } catch {}      // 1950年代の編には、後から読む章が無い
      try { await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); const r = await navigator.serviceWorker.ready; const [ver, war] = [false, true].map(q => Object.fromEntries(Object.entries(VER).filter(([f]) => f.startsWith('war/') === q))); r.active?.postMessage({ ver, war, have: performance.getEntriesByType('resource').map(q => q.name).filter(u => u.startsWith(location.origin)), all: CARRY.solo && !navigator.connection?.saveData }); } catch (e) { console.warn('sw', e); }
    }, 6000);
  }, 500); }
}
