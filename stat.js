'use strict';
/* ==================================================================
   使われ方を数える。人がどこまで遊んで、どこで離れるかを見るため。公開版だけで動く(index.html の COUNT が GoatCounter の名前。空なら何も送らない)
   STAT(名前)      その場面まで来た人がいた、という印を、開いてから1回だけ送る。送る物は、下の名前とその説明だけ。端末や人を見分ける物、来た道、記録は送らず、クッキーも使わない
   stay-30s …      画面を見ていた時間。裏に回っている間は数えない
   quit-場所       画面が隠れた時にいた所。戻ってきたら back-場所。本当に離れた人は、その差
   名前の説明は、GoatCounter の一覧で読む人のために韓国語で付ける
   ================================================================== */
const STAT = (() => {
if (!window.COUNT) return () => {};
const did = new Set(), line = [], AT = [[30, 'stay-30s'], [60, 'stay-1m'], [180, 'stay-3m'], [600, 'stay-10m']]; let seen = 0, busy = false, left = '', times = 0;
const SAY = { open: '들어옴', ready: '첫 화면이 뜸', run: '연속 출격 시작', daily: '오늘의 출격 시작', duty: '임무 시작', free: '자유 대전 시작', drill: '훈련 시작', meet: '둘이서 시작', first: '처음 온 사람 화면', 'first-skip': '처음 화면에서 바로 메뉴로', 'school-1': '첫 비행 시작', 'school-2': '첫 비행, 사격까지', 'school-3': '첫 비행, 추격까지', 'school-4': '첫 비행, 회피까지', 'school-5': '첫 비행, 실전까지', 'school-end': '첫 비행 끝냄', 'school-skip': '첫 비행 건너뜀', kill: '첫 격추', dodge: '처음 피함', dry: '탄이 떨어짐', again: '한 번 더 함', home: '홈 화면 안내', error: '오류', 'stay-30s': '30초 봄', 'stay-1m': '1분 봄', 'stay-3m': '3분 봄', 'stay-10m': '10분 봄' };
const PLACE = { load: '불러오는 중', cover: '표지', cards: '강화 고르기', pause: '일시정지', end: '결과', fight: '싸움', free: '자유 대전', duty: '임무', meet: '둘이서', drill: '훈련', school: '첫 비행', paint: '도색', review: '리뷰', demo: '시범', clip: '영상' };
const placed = s => { const [, k, n] = /^([a-z]+)-?(\d+)?$/.exec(s) || [0, s]; return (PLACE[k] || k) + (n ? ` ${n}번째` : ''); }, told = what => SAY[what] || what.replace(/^wave-(\d+)$/, '$1번째 싸움').replace(/^era-(\d+)$/, '다음 시대, $1년').replace(/^end-(\d+)$/, '$1번째 싸움에서 끝남').replace(/^(quit|back)-(.+)$/, (m, a, b) => `${placed(b)}에서 ${a === 'quit' ? '나감' : '돌아옴'}`);
const send = what => { const u = `https://${window.COUNT}.goatcounter.com/count?p=${encodeURIComponent(what)}&t=${encodeURIComponent(told(what))}&e=true&rnd=${Math.random().toString(36).slice(2, 8)}`; try { fetch(u, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }).catch(() => {}); } catch { new Image().src = u; } };
/* 続けて何本も送ると受け取ってもらえないので、少しずつ間を空ける。画面が隠れる時は、残りをすぐ送る */
const next = () => { if (busy || !line.length) return; busy = true; send(line.shift()); setTimeout(() => { busy = false; next(); }, 400); }, put = what => { line.push(what); next(); };
/* いまいる所。싸움 は、何番目かまで */
const where = () => { const m = typeof mode === 'string' ? mode : 'load', w = m === 'fight' && fight; if (!w) return m === 'menu' ? page : m; if (paused) return 'pause'; if (w.run && RU.pick) return 'cards'; return w.net ? 'meet' : w.school ? `school-${SCHOOL.S.n + 1}` : w.op ? 'duty' : w.drill ? 'drill' : w.run ? `fight-${Math.min(20, w.run.no - w.run.from * 4 + 1)}` : 'free'; };
setInterval(() => { if (document.hidden || typeof mode !== 'string' || mode === 'load') return; seen++; for (const [s, n] of AT) if (seen === s) put(n); }, 1000);
const gone = () => { if (left || times > 7) return; times++; left = where(); for (const q of line.splice(0)) send(q); send('quit-' + left); }, here = () => { if (left) { put('back-' + left); left = ''; } };
document.addEventListener('visibilitychange', () => document.hidden ? gone() : here()); addEventListener('pagehide', gone); addEventListener('pageshow', e => { if (e.persisted) here(); });
return what => { if (did.has(what)) return; did.add(what); put(what); };
})();
STAT('open');
