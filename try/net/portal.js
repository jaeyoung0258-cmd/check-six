'use strict';
/* ==================================================================
   ゲームのポータルとのつなぎ。どのポータルでも、ゲームの側は PORT だけを見る。公開版(PORTAL が空)では何もしない
   PORT.ready      SDK の用意。言語と記録の置き場所が要るポータルだけ待つ。広告よけなどで SDK が届かない時も、そのまま遊べる
   PORT.loaded()   読み込みが終わった(game.js の boot)
   PORT.tick()     毎フレーム。遊んでいるか止まっているかの変わり目だけを、始まりと止まりの合図として送る。同じ合図は続けて送らない
   PORT.rest()     出撃と出撃の間。広告の場所だけを用意してあり、ADS が false の間は何もしない(logbook.js の dawn)
   PORT.quiet      音を消す時(広告の間、CrazyGames の設定)。sound.js が見る
   ほかのポータルを足す時は、KINDS に同じ形で書く。src SDK の番地  wait 用意を待つ秒  init  loaded  play  stop  rest(消す)  cheer
   ================================================================== */
const PORT = (() => {
const ADS = false;      // 広告。申し込みが通って、入れると決めてから true にする
const C = () => window.CrazyGames.SDK, S = { on: false, touched: false, ad: false, mute: false, up: null };
const KINDS = {
  poki: {
    src: 'https://game-cdn.poki.com/scripts/v2/poki-sdk.js', wait: 0, init: () => PokiSDK.init(), loaded: () => PokiSDK.gameLoadingFinished(), play: () => PokiSDK.gameplayStart(), stop: () => PokiSDK.gameplayStop(), rest: hush => PokiSDK.commercialBreak(hush)
  },
  crazy: {
    src: 'https://sdk.crazygames.com/crazygames-sdk-v3.js', wait: 5,
    async init() {
      await C().init(); if (!/^(local|crazygames)$/.test(C().environment)) throw new Error(C().environment); C().game.loadingStart();
      const set = q => { S.mute = !!q?.muteAudio; hush(); }; set(C().game.settings); C().game.addSettingsChangeListener?.(set);
      if (!chosen()) LANG = langOf(C().user?.systemInfo?.locale || LANG);      // 自分で選んでいなければ、サイトの言語に合わせる
    },
    loaded: () => C().game.loadingStop(), play: () => C().game.gameplayStart(), stop: () => C().game.gameplayStop(), rest: hush => new Promise(ok => C().ad.requestAd('midgame', { adStarted: hush, adFinished: ok, adError: ok })), cheer: () => C().game.happytime()
  }
};
const K = KINDS[window.PORTAL] || null, chosen = () => { try { return LANGS.includes(JSON.parse(localStorage.getItem('dogfight-prefs') || '{}').lang); } catch { return false; } };
const fetch_ = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('SDK')); document.head.append(s); });
if (K) { S.up = fetch_(K.src).then(() => K.init()).then(() => true).catch(e => { console.warn('SDK なしで続ける', e?.message || e); return false; }); }
const ready = K && K.wait ? Promise.race([S.up, new Promise(r => setTimeout(r, K.wait * 1000))]) : Promise.resolve();
/* 用意ができてから、頼まれた順に送る */
let line = S.up || Promise.resolve(false); const say_ = what => { if (K?.[what]) line = line.then(ok => { if (ok) try { K[what](); } catch (e) { console.warn(what, e?.message || e); } return ok; }); };
const quiet = () => S.ad || S.mute, hush = () => { if (typeof tuneOut === 'function') tuneOut(); };
/* 遊んでいる間: 空を飛んでいて、止まっておらず、短い場面も流れていない時。紙の上にいる間は数えない。はじめの1回は、触るか鍵を押すまで待つ */
function tick() {
  if (!K) return; const on = S.touched && !S.ad && mode === 'fight' && !!fight && !paused && LOGBOOK.S.state === 'fly' && !SCENE.S.film; if (on === S.on) return;
  if (!on && paused && (document.hidden || !document.hasFocus())) return;      // よそを見ている間は、ポータルの側が数える
  S.on = on; say_(on ? 'play' : 'stop');
}
if (K) for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { if (typeof mode !== 'undefined' && mode === 'fight') S.touched = true; }, true);
async function rest() {
  if (!ADS || !K?.rest || !await Promise.race([S.up, new Promise(r => setTimeout(() => r(false), 800))])) return; S.on && tick(); let end; const limit = new Promise(r => { end = setTimeout(r, 90000); });
  try { await Promise.race([K.rest(() => { S.ad = true; hush(); }), limit]); } catch {} finally { clearTimeout(end); S.ad = false; hush(); }
}
/* ポータルの枠の中では、矢印や空白の鍵とホイールで、外のページが動かないようにする */
if (window.PORTAL) {
  addEventListener('keydown', e => { if (/^(Arrow(Up|Down|Left|Right)|Space|PageUp|PageDown|Home|End)$/.test(e.code) && !e.target.closest?.('input,textarea,button,summary,video')) e.preventDefault(); });
  addEventListener('wheel', e => { let b = e.target; while (b && b !== document.body && !(b.scrollHeight > b.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(b).overflowY))) b = b.parentElement; if (!b || b === document.body) e.preventDefault(); }, { passive: false });
}
return { ready, loaded: () => say_('loaded'), cheer: () => say_('cheer'), tick, rest, get quiet() { return quiet(); }, S };
})();
