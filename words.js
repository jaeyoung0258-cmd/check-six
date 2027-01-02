'use strict';
/* ==================================================================
   画面の文。言語ごとの中身は lang/ko.js、lang/en.js… にあり、index.html が選んだ1つだけを先に読む(LANG)
   $t('鍵', 値...)   値の入る所は {0} {1}…、名前は {@p51} と書く(names.js)
                     韓国語の助詞は {0:이/가}、{@p51:이/가}(終わりの音で選ぶ。{0?이/가} なら助詞だけ)
                     数で形が変わる言葉は、文の代わりに関数を置く
   鍵 + _p           ポータル版(window.PORTAL)だけで使う文。同じ鍵の文と入れ替わる
   [鍵盤|触る]       操作の呼び方。[X로|추력 레버를 내려] のように書いておくと、出す時に、いまの操作に合う方だけが残る。講評や任務の助言は、どちらで遊ぶ人にも同じ文を使うため
   言語を足す時      lang/ko.js を写して中身を訳し、index.html の LANGS に加える。書体は tools/fonts.py が文から抜き出す
   文を足す時        すべての言語に同じ鍵で足す。漏れと余りは tools/words.py が見つける
   ================================================================== */
const $t = (() => {
const W = window.WORDS || {}, NAME = /\{@(\w+)(?::([^}/]*)\/([^}]*))?\}/g, HOLE = /\{(\d)(?:([:?])([^}/]*)\/([^}]*))?\}/g;
/* 終わりの音。0 母音  8 ㄹ  そのほかは子音。数字と英字は、韓国語で読んだ時の音 */
const tail = s => { const c = s.charCodeAt(s.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : NAMES.tail[s.split(' ').pop()] ?? (/[LR178]$/.test(s) ? 8 : /[MN036]$/.test(s) ? 1 : 0); };
const with_ = (v, x, y) => { const t = tail(v.replace(/<[^>]*>$/, '')); return t && !(t === 8 && y === '로') ? x : y; };
const named = s => s.includes('{@') ? s.replace(NAME, (m, id, x, y) => { const v = NAMES[id]; return v === undefined ? m : x === undefined ? v : v + with_(v, x, y); }).trim() : s;
const fill = (s, a) => s.replace(HOLE, (m, i, k, x, y) => { const v = String(a[i] ?? ''); return !k ? v : (k === ':' ? v : '') + with_(v, x, y); });
if (window.PORTAL) for (const k in W) if (k.endsWith('_p')) W[k.slice(0, -2)] = W[k];
for (const k in W) if (typeof W[k] === 'string') W[k] = named(W[k]);
return (k, ...a) => { const w = W[k]; return w === undefined ? k : typeof w === 'function' ? named(w(...a)) : a.length ? fill(w, a) : w; };
})();
/* 1950年代の編の文は、韓国語のままコードに書いてある。画面に出す所で $k を通すと、英語と日本語で開いた時だけ訳(fifty_en.js と fifty_ja.js の text)になる。訳の表が無い時と、表に無い文は、そのまま返す
   数は # に置きかえて引く(#1 #2 は何番めの数か)。c は出す所の名で、'c:文' の鍵があればそちらが先 */
const $k = (() => {
  const NUM = /\d+/g, M = new Map(); let T = null;
  const table = () => { T = new Map(); for (const [k, v] of Object.entries(window.FIFTY_WORDS.text)) { T.set(k, v); if (k.includes('#')) T.set(k.replace(NUM, '#'), v); } };
  const look = s => { const v = T.get(s); if (v !== undefined) return v; const n = s.match(NUM), w = n && T.get(s.replace(NUM, '#')); if (!w) return; if (typeof w === 'function') return w(...n); let i = 0; return w.replace(/#(\d?)/g, (m, d) => n[d ? d - 1 : i++] ?? ''); };
  return (s, c = '') => { if (!window.FIFTY_WORDS || typeof s !== 'string') return s; const key = c + ':' + s; let v = M.get(key); if (v === undefined) { if (!T) table(); v = (c ? look(key) : undefined) ?? look(s) ?? s; if (M.size > 800) M.clear(); M.set(key, v); } return v; };
})();
/* 日本語だけの後始末。文や名前をつなぐ所は、どの言語でも '. ' や ', ' や半角の空きを使うので、日本語の字に接する分だけを、日本語の印に直す。名前の中の空き(F-51D マスタング)はそのまま。わざと空ける所には、全角の空きを使う */
const tidy = LANG !== 'ja' || TALE ? s => s : (() => {
  const J = '\\u3005-\\u3007\\u3041-\\u30ff\\u3400-\\u9fff', M = new Map(), R = (s, f, to) => [new RegExp(s, f || 'g'), to], RULES = [R(`([${J}])\\(([^()]*)\\)`, 'g', '$1（$2）'), R(`([\\w${J}）」)%])\\.(?=\\s*$|\\s*[${J}「（])`, 'g', '$1。'), R(`([${J}）」]) *, *`, 'g', '$1、'), R(`, +(?=[${J}「（])`, 'g', '、'), R(`([${J}）」]): +`, 'g', '$1：'), R('([。、：]) +', 'g', '$1'), R('分 +(?=\\d)', 'g', '分'), R('(\\S) +(?=[（、。])', 'g', '$1'), R(`([${J}）」]) +(?=[${J}「])`, 'g', '$1')], has = new RegExp(`[${J}]`);
  return s => { if (typeof s !== 'string' || !has.test(s)) return s; let v = M.get(s); if (v === undefined) { v = RULES.reduce((q, [r, to]) => q.replace(r, to), s); if (M.size > 600) M.clear(); M.set(s, v); } return v; };
})();
/* 操作の呼び方を選ぶ。画面に入った字は、入るたびにここを通る。計器の字(hud.js の say、squad.js の tellFeed)は自分で通す */
const wayOf = s => tidy(typeof s === 'string' && s.includes('|') && typeof touch === 'boolean' ? s.replace(/\[([^[\]|]*)\|([^[\]|]*)\]/g, (m, key, hand) => touch ? hand : key) : s);
if (typeof MutationObserver !== 'undefined') {
  const fix = n => { if (n.nodeType === 3) { const t = wayOf(n.data); if (t !== n.data) n.data = t; } else if (n.nodeType === 1) { const w = document.createTreeWalker(n, 4); while (w.nextNode()) fix(w.currentNode); } };
  new MutationObserver(L => { for (const q of L) q.type === 'characterData' ? fix(q.target) : q.addedNodes.forEach(fix); }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
