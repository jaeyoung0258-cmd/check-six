'use strict';
/* ==================================================================
   日誌の文を選ぶ。画面にもゲームにも依存しない
   DIARY.page(長, 記録)  → { L: [[鍵, 値…], …], n: [낼 술, 받을 술, 구멍] }
     記録  owe 덕수が自分を助けた数  owed 自分が덕수を助けた数  kills 落とした数  holes 開いた穴  erase 消した数
   3行は、初めの行(その日の事実)、穴、술の貸し借り。貸し借りは差し引きした数で書く(表には両方の線が残る)
   文は鍵のまま残す。言葉(lang/)を替えて開いても、同じ日の同じ文が、その言葉で出る
   DIARY.text(行)  鍵と値を文にする。数は、韓国語では「한 두 세…」、英語では「one two three…」、日本語では「一 二 三…」と読む
   ================================================================== */
const DIARY = (() => {
function first(r) {
  const h = r.holes, d = r.owe - r.owed;
  return [['pen_d1'],
    r.erase ? ['pen_d4', r.erase] : !h ? ['pen_d3'] : !r.kills ? ['pen_d6', h] : r.kills > 2 ? ['pen_d5', r.kills, h] : ['pen_d2', h],
    d > 0 ? ['pen_d7', d] : d < 0 ? ['pen_d8', -d] : r.owe ? ['pen_d9'] : ['pen_d10']];
}
const BOOK_ = { 1: first }, page = (no, r) => ({ L: BOOK_[no](r), n: [r.owe, r.owed, r.holes] });
/* 落とされた時の頁。最後の行が、消しゴムで消す行。海の上で撃たれたら、降りる所も海 */
const fallen = r => [['pen_d1'], [r.chase || r.why === 'mate' || r.why === 'yak' || r.why === 'shot' ? 'pen_f1' : 'pen_f7'], [{ sea: 'pen_f2', hill: 'pen_f3', mate: 'pen_f4', yak: 'pen_f6' }[r.why] || (r.wet ? 'pen_f2' : 'pen_f5')]];
/* 頼まれていない事をした時の文。したことのない物は、余白にうすい下線だけが見える */
const ACTS = { 1: { tip: 'pen_a1', rain: 'pen_a2' } };
/* 数の読み方 */
const KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], TEN = ['', '열', '스물', '서른'], EN = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const JA = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'], ja = n => n < 1 || n > 99 ? String(n) : (n > 19 ? JA[n / 10 | 0] : '') + (n > 9 ? '十' : '') + JA[n % 10];
const read = n => { const l = typeof LANG === 'string' ? LANG : 'ko'; return l === 'ja' ? ja(n) : l !== 'ko' ? EN[n] || String(n) : n === 20 ? '스무' : n < 40 ? TEN[n / 10 | 0] + KO[n % 10] : String(n); };
const text = ([k, ...v]) => $t(k, ...v.map(read));
return { page, fallen, read, text, ACTS };
})();
if (typeof module !== 'undefined') module.exports = DIARY;
