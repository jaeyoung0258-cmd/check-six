'use strict';
/* ==================================================================
   画面の文。言語ごとの中身は lang/ko.js、lang/en.js… にあり、index.html が選んだ1つだけを先に読む(LANG)
   $t('鍵', 値...)   値の入る所は {0} {1}…、名前は {@p51} と書く(names.js)
                     韓国語の助詞は {0:이/가}、{@p51:이/가}(終わりの音で選ぶ。{0?이/가} なら助詞だけ)
                     数で形が変わる言葉は、文の代わりに関数を置く
   鍵 + _p           ポータル版(window.PORTAL)だけで使う文。同じ鍵の文と入れ替わる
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
