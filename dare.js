'use strict';
/* ==================================================================
   도전 링크。오늘의 출격 の結果を送る時に、同じ日の出撃と、超えるべき点を番地に載せて渡す(#dare=日付-点)。開いた人は表紙を通らず、そのまま同じ出撃に出る
   日付が同じなら中身も同じなので(daily.js の plan)、渡すのは日付と点だけでよい。端末の時計や地域で日がずれるので、次の日までは受け付ける
   きょうの日付なら、きょうの記録にも残る。ほかの日の出撃は、点を比べるだけで、端末の記録には触らない(daily.js の finish、runui.js の keepSpot)
   試合の側は R.dare を見る。左上の点の横に超えるべき点を出し、超えた時と終わった時に知らせる(runui.js)
   ================================================================== */
const DARE = (() => {
const HEAD = '#dare=', S = { on: null };
const real = d => { const y = d / 1e4 | 0, m = (d / 100 | 0) % 100, k = d % 100, t = new Date(y, m - 1, k); return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === k && d >= 20260101 && t < Date.now() + 2 * 864e5; };
const read = hash => { const m = /^#dare=(\d{8})-(\d{1,8})$/.exec(hash), d = m && +m[1], s = m && +m[2]; return m && s > 0 && real(d) ? { d, s } : null; };
const link = (d, s) => `${HOME_URL}${HEAD}${d}-${Math.round(s)}`;
/* 開いた時の番地。読んだら消して、読み込み直しても同じ出撃が何度も始まらないようにする */
if (location.hash.startsWith(HEAD)) { S.on = read(location.hash); try { history.replaceState(null, '', location.pathname + location.search); } catch {} }
/* 開いたままの頁に、別の도전 が来た時 */
addEventListener('hashchange', () => { if (!location.hash.startsWith(HEAD)) return; const q = read(location.hash); try { history.replaceState(null, '', location.pathname + location.search); } catch {} if (q && mode === 'menu' && !RU.busy) { S.on = q; go(); } });
const plan = () => S.on && DAILY.plan(S.on.d);
function go() { const q = S.on; if (!q) return false; S.on = null; STAT('dare'); DAILY.start(q.d, q.s); return true; }
return { S, read, link, plan, go };
})();
