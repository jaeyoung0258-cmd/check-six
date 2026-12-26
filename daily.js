'use strict';
/* ==================================================================
   오늘의 출격。日付から、時代・機体・条件・出てくる敵の並び・配られる札が決まる。同じ日なら、だれが開いても同じ
   決め方は run.js の R.daily(日付の数)と R.twist。乱数は組ごとに日付から作り直すので、途中の飛び方が違っても次の敵は変わらない
   端末には、きのうまでの続けた日数と、きょうの最高点だけを残す
   ================================================================== */
const DAILY = (() => {
const KEY = 'dogfight-daily', LOG = { d: 0, best: 0, no: 0, kills: 0, tries: 0, streak: 0, last: 0 }; try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in LOG) if (Number.isFinite(d[k])) LOG[k] = d[k]; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(LOG)); } catch {} }, stamp = d => d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(), today = () => stamp(new Date()), before = () => stamp(new Date(Date.now() - 864e5));
/* 条件 [名前, 説明, 使える時代か] */
const TWISTS = { guns: ['기총만', '이 출격에는 미사일이 없습니다', E => E.arms], half: ['탄약 절반', '교전마다 기총탄을 절반만 싣습니다', () => true], wing: ['요기와 함께', '처음부터 요기 한 대가 붙습니다', () => true], vet: ['모두 베테랑', '적이 모두 베테랑입니다', E => ERAS.indexOf(E) > 0], thin: ['얇은 장갑', '맞으면 더 크게 다칩니다', () => true], tight: ['짧은 신호', '적이 겨누고 쏘기까지가 더 짧습니다', () => true] };
/* その日の中身。前の日と同じ時代や条件が続かないように、並べ替えた順に使う */
function plan(d = today()) {
  const n = Math.round(Date.UTC(d / 1e4 | 0, (d / 100 | 0) % 100 - 1, d % 100) / 864e5), turn = (len, salt) => { const k = Math.floor(n / len), r = seeded(k * 7919 + salt), L = [...Array(len).keys()]; for (let i = len - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L[n % len]; };
  const era = turn(ERAS.length, 11), E = ERAS[era], rides = ERAS.map((E, i) => { const L = [E.me, ...E.or]; return L[Math.floor(seeded(n * 31 + i * 7 + 5)() * L.length)]; }), T = Object.keys(TWISTS).filter(k => TWISTS[k][2](E)), twist = T[Math.floor(seeded(n * 17 + 3)() * T.length)]; return { d, era, rides, ride: rides[era], twist, hour: LAPS[turn(4, 23)], seed: n * 104729 % 2147483647 };
}
const day = d => `${(d / 100 | 0) % 100}월 ${d % 100}일`, fresh = () => LOG.d === today() ? LOG : { best: 0, no: 0, kills: 0, tries: 0 };
/* 表紙のボタンの字 */
function face() { const P = plan(), F = fresh(), s = $('cvDailySay'), on = readSpot('daily'); s.textContent = on ? `이어서, 지금 ${num(on.score)}점` : F.tries ? `오늘 ${num(F.best)}점${LOG.streak > 1 ? `, ${LOG.streak}일째` : ''}` : `${wa(AIRCRAFT[P.ride].name)}, ${TWISTS[P.twist][0]}`; }
function start() { const P = plan(); return startRun(P.era, readSpot('daily'), P); }
/* 落とされた時。きょうの記録を更新したら true */
function finish(R) {
  if (R.daily !== LOG.d) { LOG.streak = LOG.last && (LOG.last === before() || LOG.last === R.daily) ? LOG.streak + 1 : 1; Object.assign(LOG, { d: R.daily, best: 0, no: 0, kills: 0, tries: 0 }); } LOG.last = R.daily; LOG.tries++; const up = R.score > LOG.best; if (up) Object.assign(LOG, { best: R.score, no: R.no - R.from * 4, kills: R.kills }); keep(); face(); return up;
}
$('cvDaily').onclick = () => { wake(); start(); }; document.addEventListener('visibilitychange', () => { if (!document.hidden) face(); });
return { plan, start, finish, face, day, today, TWISTS, LOG };
})(); DAILY.face();
