'use strict';
/* ==================================================================
   機体の名前の後ろの助詞。文は母音で終わる名前に合わせて書いてあるので、読みが子音で終わる名前だけ、画面に出る時に直す
   KF-21 = 이십일(ㄹ) → 이, 을, 은, 과, 로   FA-50 = 오십 → 이, 을, 은, 과, 으로   MiG-23ML = …엘(ㄹ) → 이, 을, 은, 과, 로
   ================================================================== */
const JOSA = { 가: '이', 를: '을', 는: '은', 와: '과' }, ODD = /(KF-\u2060?21|FA-\u2060?50|MiG-\u2060?23ML)(가|를|는|와|로)(?![가-힣])/g;
const tidy = s => typeof s === 'string' && /KF-|FA-|23ML/.test(s) ? s.replace(ODD, (m, n, j) => n + (j === '로' ? n.endsWith('50') ? '으로' : '로' : JOSA[j])) : s;
if (typeof MutationObserver !== 'undefined') {
  const fix = n => { if (n.nodeType === 3) { const t = tidy(n.data); if (t !== n.data) n.data = t; } else if (n.nodeType === 1) { const w = document.createTreeWalker(n, 4); while (w.nextNode()) fix(w.currentNode); } };
  new MutationObserver(L => { for (const q of L) q.type === 'characterData' ? fix(q.target) : q.addedNodes.forEach(fix); }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
