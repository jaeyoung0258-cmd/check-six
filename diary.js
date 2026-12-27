'use strict';
/* ==================================================================
   日誌の文を選ぶ。画面にもゲームにも依存しない
   DIARY.M[長]          その長の決まり: b 何冊目(1 鉛筆、2 ボールペン、3 打った字)  date 日付  real 장 아래의 기록  acts 頼まれずにした事の文
                        page(記録) 書く行  fall(記録) 落とされた時の行(無ければ、いつもの物)  idle(日誌) 次の장との間に入る、出撃の無い日の行
                        q 뒷면 の数の名前4つ  num(記録, 帯の値) その値。{ v, u } の u は 's' 秒 'm' メートル
   DIARY.ORDER          めくる順。44 は다시 4장
   DIARY.page(長, 記録) → { L: [[鍵, 値…], …], n: [낼 술, 받을 술, 구멍] }
     記録  owe 덕수が自分を助けた数  owed 自分が덕수を助けた数  kills 落とした数  holes 開いた穴  erase 消した数。ほかは長ごと
   文は鍵のまま残す。言葉(lang/)を替えて開いても、同じ日の同じ文が、その言葉で出る
   DIARY.text(行)  鍵と値を文にする。数は、韓国語では「한 두 세…」、英語では「one two three…」、日本語では「一 二 三…」と読む
   ================================================================== */
const DIARY = (() => {
/* 술の貸し借り。差し引きした数で書く(表には両方の線が残る) */
const debt = r => { const d = r.owe - r.owed; return d > 0 ? ['pen_d7', d] : d < 0 ? ['pen_d8', -d] : r.owe ? ['pen_d9'] : null; }, redone = r => r.erase ? ['pen_d4', r.erase] : null;
function first(r) { const h = r.holes; return [['pen_d1'], redone(r) || (!h ? ['pen_d3'] : !r.kills ? ['pen_d6', h] : r.kills > 2 ? ['pen_d5', r.kills, h] : ['pen_d2', h]), debt(r) || ['pen_d10']]; }
function trucks(r) { const n = r.trucks; return [['pen_2_1'], !n ? ['pen_2_4'] : r.last === 'away' ? ['pen_2_3', n] : ['pen_2_2', n], debt(r) || redone(r) || (r.rockets > 5 && n ? ['pen_2_5'] : ['pen_2_6'])]; }
const M = {
  1: { b: 1, date: 'pen_date1', real: 'leaf_real1', page: first, acts: { tip: 'pen_a1', rain: 'pen_a2' }, idle: () => ['pen_day1'], q: ['shots', 'hits', 'first', 'six'], num: (r, t) => [t.shots, t.hits, [t.first, 'm'], [t.six, 's']] },
  2: { b: 1, date: 'pen_date2', real: 'leaf_real2', page: trucks, acts: { roof: 'pen_a3' }, idle: () => ['pen_day2'], q: ['trucks', 'chain', 'rockets', 'time'], num: r => [r.trucks, r.chain, r.rockets, [Math.round(r.time), 's']], fall: r => [['pen_2_1'], [r.why === 'shot' ? 'pen_2_7' : 'pen_f7']] },
  3: { b: 1, date: 'pen_date3', real: 'leaf_real3', acts: {} }
}, ORDER = [1, 2, 3], MADE = 2;      // MADE: ここまでの장を飛べる
const page = (no, r) => ({ L: M[no].page(r), n: [r.owe, r.owed, r.holes] });
/* 落とされた時の頁。最後の行が、消しゴムで消す行。海の上で撃たれたら、降りる所も海 */
const fallen = r => [...(M[r.no]?.fall?.(r) || [['pen_d1'], [r.chase || r.why === 'mate' || r.why === 'yak' || r.why === 'shot' ? 'pen_f1' : 'pen_f7']]), [{ sea: 'pen_f2', hill: 'pen_f3', mate: 'pen_f4', yak: 'pen_f6' }[r.why] || (r.wet ? 'pen_f2' : 'pen_f5')]];
/* 数の読み方 */
const KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], TEN = ['', '열', '스물', '서른'], EN = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const JA = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'], ja = n => n < 1 || n > 99 ? String(n) : (n > 19 ? JA[n / 10 | 0] : '') + (n > 9 ? '十' : '') + JA[n % 10];
const read = n => { const l = typeof LANG === 'string' ? LANG : 'ko'; return typeof n !== 'number' ? n : l === 'ja' ? ja(n) : l !== 'ko' ? EN[n] || String(n) : n === 20 ? '스무' : n < 40 ? TEN[n / 10 | 0] + KO[n % 10] : String(n); };
const text = ([k, ...v]) => $t(k, ...v.map(read));
return { M, ORDER, MADE, page, fallen, read, text };
})();
if (typeof module !== 'undefined') module.exports = DIARY;
