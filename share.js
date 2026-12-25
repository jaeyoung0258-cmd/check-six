'use strict';
/* ==================================================================
   結果を1枚の絵にして送る。絵は、いちばん点の高かった撃墜の瞬間(なければ終わりの場面)に、点と日付と成績を載せた物
   SNAP.want  撃墜の少し後の1コマを取っておく(game.js の tick が描いた直後に呼ぶ)
   ================================================================== */
const SNAP = (() => {
const S = { t: -1, v: 0, best: 0, pic: null }, HOME = 'https://jaeyoung0258-cmd.github.io/check-six/', WIDE = 720;
/* 今の画面を写し取る。描いた直後でないと、WebGL の絵は消えている */
function grab() { const c = renderer.domElement, k = Math.min(1, WIDE / Math.min(c.width, c.height)), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o; }
const reset = () => { S.t = -1; S.best = 0; S.pic = null; }, want = (v, wait = .32) => { if (v >= S.best) { S.v = v; S.t = clock + wait; } };
function after() { if (S.t < 0 || clock < S.t || mode !== 'fight') return; S.t = -1; if (RUSH.cut || ACEIN.on || RU.pick) return; try { S.pic = grab(); S.best = S.v; } catch {} }
/* 送る中身。画面ごとに変わる */
function facts() {
  const w = fight, R = w?.run, row = [...$('tally').children].map(e => [e.firstChild.textContent.trim(), e.querySelector('b').textContent]); if (!R) return { top: w?.op ? BRIEF[w.op].name : `${w.me.p.name} 대 ${w.foe.p.name}`, sub: w?.op ? BRIEF[w.op].date : '자유 대전', big: $('verdict').textContent, row: row.slice(0, 3), text: `CHECK SIX, ${$('verdict').textContent}` };
  const T = R.daily ? DAILY.TWISTS[R.twist][0] : '', top = R.daily ? `오늘의 출격 ${DAILY.day(R.daily)}` : '연속 출격', sub = R.daily ? `${ERAS[R.from].year}년 ${wa(AIRCRAFT[DAILY.plan(R.daily).ride].name)}, ${T}` : `${ERAS[R.from].year}년부터 ${R.era >= ERAS.length ? '기록 도전' : `${ERAS[R.era].year}년`}까지`, score = `${num(R.score)}점`; return { top, sub, big: score, row: [['통과한 교전', `${R.no - R.from * 4}번`], ['격추', `${R.kills}대`], ['완벽 회피', `${R.great_ || 0}번`]], text: `CHECK SIX ${top}\n${sub}\n${score}, 교전 ${R.no - R.from * 4}번 통과, ${R.kills}대 격추` };
}
async function card() {
  await document.fonts.ready; const w = 1080, h = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), F = facts(), P = S.pic; c.width = w; c.height = h; x.fillStyle = '#0a1730'; x.fillRect(0, 0, w, h);
  if (P) { const k = Math.max(w / P.width, h / P.height); x.drawImage(P, (w - P.width * k) / 2, (h - P.height * k) * .45, P.width * k, P.height * k); } const shade = (y0, y1, a, b) => { const q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(7,14,28,${a})`); q.addColorStop(1, `rgba(7,14,28,${b})`); x.fillStyle = q; x.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0)); }; shade(0, 330, .82, 0); shade(690, h, 0, .96);
  const T = (s, a, y, z, f, col = INK, al = 'left', wt = 700) => { x.font = `${wt} ${z}px ${f}`; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillStyle = col; x.fillText(s, a, y); }; T('CHECK SIX', 64, 128, 74, '"Six Lat", "Six Title"', INK, 'left', 400); T(F.top, w - 64, 104, 34, KR, INK, 'right'); T(F.sub, w - 64, 150, 28, KR, '#c3cfda', 'right', 500);
  T(F.big, 64, 1120, F.big.length > 9 ? 84 : 118, `"Six Hud", ${KR}`); const G = $('grade').hidden ? '' : $('grade').textContent; if (G) { x.beginPath(); x.arc(w - 124, 1080, 58, 0, 7); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); T(G, w - 124, 1106, 72, HUD, INK, 'center'); }
  x.fillStyle = 'rgba(242,255,244,.35)'; x.fillRect(64, 1160, w - 128, 1.5); F.row.forEach(([a, b], i) => { const at = 64 + i * 320; T(a, at, 1210, 28, KR, '#a7b5c6', 'left', 500); T(b, at, 1262, 42, `"Six Hud", ${KR}`); }); T(HOME.replace(/^https:\/\/|\/$/g, ''), w - 64, 1312, 22, HUD, '#a7b5c6', 'right', 400); return new Promise(ok => c.toBlob(ok, 'image/jpeg', .90));
}
async function send() {
  const b = $('share'), said = s => { b.textContent = s; clearTimeout(S.back); S.back = setTimeout(() => { b.textContent = '공유'; }, 2400); }, F = facts(), text = `${F.text}\n${HOME}`; if (S.busy) return; S.busy = true; try {
    if (navigator.share) { let files; try { const f = new File([await card()], 'check-six.jpg', { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] })) files = [f]; } catch {} try { await navigator.share(files ? { files, text } : { text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); said('복사했습니다'); } catch { said('보낼 수 없습니다'); }
  } finally { S.busy = false; }
}
$('share').onclick = send;
return { S, reset, want, after, card, send, grab };
})();
