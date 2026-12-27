'use strict';
/* ==================================================================
   画面に字を出す時の仕上げ。機体の名前の後ろの助詞と、操作の呼び方を直す
   操作の呼び方: 文の中に [キーボードでの言い方|触る時の言い方] と書いておくと、いまの操作に合う方だけが残る。講評や任務の助言は、どちらで遊ぶ人にも同じ文を使うため
   助詞: 文は母音で終わる名前に合わせて書いてあるので、読みが子音で終わる名前だけ、画面に出る時に直す
   KF-21 = 이십일(ㄹ) → 이, 을, 은, 과, 로   FA-50 = 오십 → 이, 을, 은, 과, 으로   MiG-23ML = …엘(ㄹ) → 이, 을, 은, 과, 로
   ================================================================== */
const JOSA = { 가: '이', 를: '을', 는: '은', 와: '과' }, ODD = /(KF-\u2060?21|FA-\u2060?50|MiG-\u2060?23ML)(가|를|는|와|로)(?![가-힣])/g;
const way = s => s.replace(/\[([^[\]|]*)\|([^[\]|]*)\]/g, (m, key, hand) => touch ? hand : key);
const tidy = s => { if (typeof s !== 'string') return s; if (s.includes('|')) s = way(s); return /KF-|FA-|23ML/.test(s) ? s.replace(ODD, (m, n, j) => n + (j === '로' ? n.endsWith('50') ? '으로' : '로' : JOSA[j])) : s; };
if (typeof MutationObserver !== 'undefined') {
  const fix = n => { if (n.nodeType === 3) { const t = tidy(n.data); if (t !== n.data) n.data = t; } else if (n.nodeType === 1) { const w = document.createTreeWalker(n, 4); while (w.nextNode()) fix(w.currentNode); } };
  new MutationObserver(L => { for (const q of L) q.type === 'characterData' ? fix(q.target) : q.addedNodes.forEach(fix); }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
