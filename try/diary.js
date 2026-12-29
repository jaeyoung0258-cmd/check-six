'use strict';
/* ==================================================================
   日誌の文を選ぶ。画面にもゲームにも依存しない
   DIARY.M[長]          その長の決まり: b 何冊目(1 鉛筆、2 ボールペン、3 打った字)  date 日付  real 장 아래의 기록  acts 頼まれずにした事の文
                        page(記録) 書く行  fall(記録) 落とされた時の行(無ければ、いつもの物)  idle(日誌) 次の장との間に入る、出撃の無い日の行  pre その장の前に、その本の紙で入る行  years 前に入る年月の場面
                        q 뒷면 の数の名前4つ  num(記録, 帯の値) その値。{ v, u } の u は 's' 秒 'm' メートル
   DIARY.ORDER          めくる順。44 は다시 4장。ポータル版(LITE)は1권の6つだけ
   DIARY.page(長, 記録) → { L: [[鍵, 値…], …], n: [낼 술, 받을 술, 구멍] }
     記録  owe 덕수が自分を助けた数  owed 自分が덕수を助けた数  kills 落とした数  holes 開いた穴  erase 消した数。ほかは長ごと
   文は鍵のまま残す。言葉(lang/)を替えて開いても、同じ日の同じ文が、その言葉で出る
   DIARY.text(行)  鍵と値を文にする。数は、韓国語では「한 두 세…」、英語では「one two three…」、日本語では「一 二 三…」と読む
   ================================================================== */
const DIARY = (() => {
/* 술の貸し借り。差し引きした数で書く(表には両方の線が残る) */
const debt = r => { const d = r.owe - r.owed; return d > 0 ? ['pen_d7', d] : d < 0 ? ['pen_d8', -d] : r.owe ? ['pen_d9'] : null; }, redone = (r, k = 'pen_d4') => r.erase ? [k, r.erase] : null;
function first(r) { const h = r.holes; return [['pen_d1'], redone(r) || (!h ? ['pen_d3'] : !r.kills ? ['pen_d6', h] : r.kills > 2 ? ['pen_d5', r.kills, h] : ['pen_d2', h]), debt(r) || ['pen_d10']]; }
function trucks(r) { const n = r.trucks; return [['pen_2_1'], !n ? ['pen_2_4'] : r.last === 'away' ? ['pen_2_3', n] : ['pen_2_2', n], debt(r) || redone(r) || (r.rockets > 5 && n ? ['pen_2_5'] : ['pen_2_6'])]; }
/* 落とした桁の数 */
function bridge(r) { return [r.spans === 2 ? ['pen_5_1'] : r.spans ? ['pen_5_4', r.spans] : ['pen_5_5'], ...(r.mig ? [['pen_5_10']] : []), ['pen_5_2'], ['pen_5_3'], redone(r)].filter(Boolean); }
/* 当たった数、弾の残り、聞かずに撃たれた穴 */
function voice(r) { return [['pen_3_1'], ['pen_3_2'], r.hits ? ['pen_3_4', r.hits] : !r.shots ? ['pen_3_6'] : r.left > 0 ? ['pen_3_5', r.shots] : ['pen_3_3'], redone(r) || (r.doubt > 2 && r.holes ? ['pen_3_7', r.holes] : null)].filter(Boolean); }
/* ポータル版。花札で物を賭ける行は、向こうの決まり(賭け事)に触れるので出さない */
const LITE_ = typeof LITE !== 'undefined' && LITE;
/* F-51D が積む弾。1장 と6장 は、減ると黙って足しているので、数はここで止める */
const AMMO = 1880, shots_ = n => Math.min(n, AMMO);
const M = {
  1: { b: 1, date: 'pen_date1', real: 'leaf_real1', page: first, acts: { tip: 'pen_a1', rain: 'pen_a2' }, idle: () => ['pen_day1'], q: ['shots', 'hits', 'first', 'six'], num: (r, t) => [shots_(t.shots), t.hits, [t.first, 'm'], [t.six, 's']] },
  2: { b: 1, date: 'pen_date2', real: 'leaf_real2', page: trucks, acts: { roof: 'pen_a3' }, idle: () => LITE_ ? [] : ['pen_day2'], q: ['trucks', 'chain', 'rockets', 'time'], num: r => [r.trucks, r.chain, r.rockets, [Math.round(r.time), 's']], fall: r => [['pen_2_1'], [r.why === 'shot' ? 'pen_2_7' : 'pen_f7']] },
  3: { b: 1, date: 'pen_date3', real: 'leaf_real3', page: voice, acts: {}, idle: B => ['pen_day3', ...(B?.seen?.a2?.includes?.('roof') ? ['pen_day4'] : []), 'pen_day5'], q: ['trust', 'doubt', 'shots', 'held'], num: (r, t) => [r.trust, r.doubt, t.shots, [Math.round(r.held), 's']], fall: r => [['pen_3_1'], ['pen_3_7', Math.max(1, r.holes || 1)]] },
  /* 日付だけの頁 */
  4: { b: 1, date: 'pen_date4', void: 1, slips: 0 },
  5: { b: 1, date: 'pen_date5', real: 'leaf_real5', page: bridge, acts: {}, q: ['high', 'taken', 'spans', 'looks'], num: r => [[r.high, 'm'], r.holes, r.spans, r.looks], fall: r => [['pen_5_6'], [r.why === 'shot' ? r.beat === 'sea' ? 'pen_5_8' : 'pen_5_7' : r.why === 'bridge' ? 'pen_5_9' : 'pen_f7']], cold: 1 },
  6: { b: 1, date: 'pen_date6', real: 'leaf_real6', page: r => [['pen_6_1'], ['pen_6_2'], redone(r)].filter(Boolean), acts: {}, q: ['shots', 'hits', 'six', 'time'], num: (r, t) => [shots_(t.shots), t.hits, [t.six, 's'], [Math.round(r.time), 's']], fall: r => [['pen_6_1'], [r.why === 'hill' ? 'pen_6_4' : r.why === 'shot' ? 'pen_6_3' : r.why === 'yak' ? 'pen_f1' : 'pen_f7']] },
  /* @full */
  7: { b: 2, years: 60, date: 'ink_date7', real: 'leaf_real7', page: r => [['ink_7_1'], ['ink_7_2'], ['ink_7_3'], ['ink_7_4'], redone(r, 'ink_d4')].filter(Boolean), acts: { tree: 'ink_a7' }, idle: () => ['ink_day1', 'ink_day2', 'ink_day3'], q: ['turned', 'past', 'near', 'lost'], num: r => [r.turned, r.past, [r.near > 9000 ? 0 : r.near, 'm'], r.lost],
    fall: r => r.why === 'fired' ? [['ink_7_1'], ['ink_7g'], ['ink_f4']] : r.why === 'close' ? [['ink_7_1'], ['ink_7h'], ['ink_7f']] : [['ink_7_1'], ['ink_7i'], [r.why === 'sea' || r.wet ? 'ink_f2' : 'ink_f1']] },
  14: { b: 3, years: 61, pre: ['memo_day1'], date: 'memo_date14', real: 'leaf_real14', page: r => [['memo_14_1'], ['memo_14_2'], ['memo_14_3'], redone(r, 'memo_d4')].filter(Boolean), acts: { close: 'memo_a14' }, idle: () => ['memo_day2', 'memo_day3'], q: ['stood', 'broke', 'close', 'fuel'], num: r => [r.stood, r.broke, [r.close > 9000 ? 0 : r.close, 'm'], [r.fuel, '%']],
    fall: r => r.why === 'fired' ? [['memo_14d'], ['memo_14e'], ['memo_f4']] : r.why === 'push' ? [['memo_14d'], ['memo_14f'], ['memo_14g']] : [['memo_14d'], ['memo_14_1'], ['memo_f3']] },
  /* 孫が、空いていた頁に書き足す */
  44: { b: 1, hand: 'mine', date: 'pen_date44', real: 'leaf_real44', slips: 0, rub: ['pen_44_1', 'pen_44_2'], dead: 10, page: r => !r.blocked ? [['mine_44_5']] : r.blocked === 4 ? [['mine_44_1'], ['mine_44_2']] : [['mine_44_3', r.blocked], ['mine_44_4', r.blocked]], acts: {}, q: ['blocked', 'grand', 'shots', 'dgrand'], num: r => [r.blocked, r.grand, shots_(r.shots), [r.dgrand, 'm']] },
  17: { b: 3, date: 'memo_date17', real: 'leaf_real17', slips: 0, page: () => [['memo_17_1'], ['memo_17_2']], acts: {}, q: ['dkid', 'button', 'together', 'landed'], num: r => [[r.dkid, 'm'], [r.button, 's'], [r.together, 's'], r.landed] }
  /* @end */
}, ORDER = LITE_ ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7, 14, 44, 17], MADE = ORDER.length;      // MADE: ここまでの장を飛べる
const page = (no, r) => ({ L: M[no].page(r), n: [r.owe, r.owed, r.holes] });
/* 落とされた時の頁。最後の行が、消しゴムで消す行。海の上で撃たれたら、降りる所も海 */
const fallen = r => { const F = M[r.no]?.fall?.(r); return F?.length > 2 ? F : fallen_(r); };
const fallen_ = r => [...(M[r.no]?.fall?.(r) || [['pen_d1'], [r.chase || r.why === 'mate' || r.why === 'yak' || r.why === 'shot' ? 'pen_f1' : 'pen_f7']]), [{ sea: M[r.no]?.cold ? 'pen_f9' : 'pen_f2', hill: 'pen_f3', mate: 'pen_f4', yak: 'pen_f6', bridge: 'pen_f10' }[r.why] || (r.wet ? M[r.no]?.cold ? 'pen_f9' : 'pen_f2' : 'pen_f5')]];
/* 数の読み方 */
const KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], TEN = ['', '열', '스물', '서른'], EN = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const JA = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'], ja = n => n < 1 || n > 99 ? String(n) : (n > 19 ? JA[n / 10 | 0] : '') + (n > 9 ? '十' : '') + JA[n % 10];
const read = n => { const l = typeof LANG === 'string' ? LANG : 'ko'; return typeof n !== 'number' ? n : l === 'ja' ? ja(n) : l !== 'ko' ? EN[n] || String(n) : n === 20 ? '스무' : n > 0 && n < 40 ? TEN[n / 10 | 0] + KO[n % 10] : String(n); };
/* 単位がすぐ後ろに付く数は、読まずに数字のまま書く(33%、31m、12초) */
const UNIT = '(?=[\\s\\u00a0\\u2060]?(?:%|％|퍼센트|m(?![a-z])|미터|meters?|초|일째|sec|秒|メートル))';
/* 韓国語で数字のまま書く数(40から上)は、数える言葉をすぐ後ろに付ける(412발、60번)。読んで書く数は離したまま(세 번) */
const text = ([k, ...v]) => { let s = $t(k, ...v.map(read)); const N = v.filter(n => typeof n === 'number').sort((a, b) => b - a); for (const n of N) if (read(n) !== String(n)) s = s.replace(new RegExp(read(n) + UNIT, 'gi'), n); else if (typeof LANG !== 'string' || LANG === 'ko') s = s.replace(new RegExp(`(^|[^\\d.-])${n} (?=[발대개번되장칸])`, 'g'), `$1${n}`); return s; };
return { M, ORDER, MADE, AMMO, page, fallen, read, text };
})();
if (typeof module !== 'undefined') module.exports = DIARY;
