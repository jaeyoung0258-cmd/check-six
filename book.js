'use strict';
/* ==================================================================
   機体ごとの記録。どの型で何機落としたか、何度出たか、連続出撃の1つの時代でいちばん稼いだ点
   RUNLOG.book = { 型: { k 撃墜, n 出撃, b 最高点 } } (保存は runui.js)。数だけなので、別の端末の記録とは大きい方を残して合わさる(save.js)
   5機ごとに星が1つ付き、3つまで。飛んでいる機体と格納庫の機体には、その型で落とした数だけ撃墜の印が付く(marks.js)
   BOOK.add(型, { k, n, b })  足す。星が増えたら知らせる        BOOK.run(R)  連続出撃の終わりに、型ごとに分けて足す
   BOOK.leg(R)  時代が替わる時に呼び、それまでの点をその時代の機体に付ける(run.js)
   BOOK.tag(型)  選ぶ所に付ける小さな印        BOOK.line(型)  性能表の1行        BOOK.show()  印を付け直す
   ================================================================== */
const BOOK = (() => {
const NAME = ['', $t('book_1'), $t('book_2'), $t('book_3')], none = { k: 0, n: 0, b: 0 }, of = id => RUNLOG.book[id] || none, stars = k => Math.min(3, k / 5 | 0), STAR = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 .8l1.6 3.4 3.700.5-2.700 2.600.7 3.700L6 9.200 2.700 11l.7-3.700L.7 4.700l3.700-.5z"/></svg>';
for (const id in RUNLOG.book) { const q = RUNLOG.book[id], v = k => Number.isFinite(q?.[k]) ? Math.max(0, q[k]) : 0; if (AIRCRAFT[id] && !AIRCRAFT[id].ward) RUNLOG.book[id] = { k: v('k'), n: v('n'), b: v('b') }; else delete RUNLOG.book[id]; }
const aces = () => BAY.filter(id => of(id).k >= 5).length;
function add(id, { k = 0, n = 0, b = 0 }) {
  if (!BAY.includes(id)) return; const q = of(id), was = stars(q.k), now = RUNLOG.book[id] = { k: q.k + k, n: q.n + n, b: Math.max(q.b, Math.round(b)) }, s = stars(now.k);
  show(); if (s > was) { medalQ.push({ html: `<i class="fly" style="${thumbAt(id)}"></i><span><small>${wa(AIRCRAFT[id].name)}</small><b>${NAME[s]}</b></span>` }); if (medalQ.length === 1 && !medalT) nextMedal(); const N = aces(); if (N >= 5) award('types'); if (N >= BAY.length) award('fleet'); }
}
const leg = R => { const id = eraOf(R).me; (R.legs = R.legs || {})[id] = (R.legs[id] || 0) + R.score - (R.legS || 0); R.legS = R.score; };
function run(R) { leg(R); for (const id in R.legs) add(id, { k: R.by?.[id] || 0, n: 1, b: R.guest || R.duo ? 0 : R.legs[id] }); }
const tag = id => { const k = of(id).k; return k ? `<em class="st" aria-label="${$t('book_4', k)}">${STAR.repeat(stars(k))}${k}</em>` : ''; };
const line = id => { const q = of(id); return q.n ? [$t('book_4', num(q.k)), $t('book_5', num(q.n)), q.b ? $t('book_6', num(q.b)) : ''].filter(Boolean).join(', ') : $t('book_7'); };
function show() { for (const b of all('#hgBay button[data-id], #mtBay button[data-id]')) { b.querySelector('.st')?.remove(); b.insertAdjacentHTML('beforeend', tag(b.dataset.id)); } }
/* 勲章の画面の一覧 */
const list = () => BAY.map(id => `<li class="${of(id).k ? '' : 'no'}"><i style="${thumbAt(id)}"></i><b>${wa(AIRCRAFT[id].name)}</b><small>${of(id).k ? $t('book_9', of(id).k, of(id).b ? $t('book_8', num(of(id).b)) : '') : of(id).n ? $t('book_10') : $t('book_11')}</small>${stars(of(id).k) ? `<em class="st">${STAR.repeat(stars(of(id).k))}</em>` : ''}</li>`).join('');
return { of, add, leg, run, tag, line, show, list, aces };
})();
