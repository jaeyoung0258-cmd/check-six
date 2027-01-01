'use strict';
/* ==================================================================
   오늘의 한 장。日付から決まる出撃。その日は、だれが開いても同じ장、同じ空
     TODAY.key(日)      '20261227'     TODAY.plan(鍵) → { key, no 長, n 空と場所の番号 }
     TODAY.date(鍵)     その言葉での日付   TODAY.lines(no, 記録, 続いた日数) → DIARY と同じ形の行
     TODAY.dead(鍵)     6·25 で同じ月日に戻らなかった操縦士の番号(leaf_dead)。いなければ 0
     TODAY.card(頁)     書かれた1枚を絵にする(約束)   TODAY.send(絵, 鍵) 送る。できない所では保存
     TODAY.link(鍵)     開くと同じ空から始まる住所(?log&today=20261227)
   ================================================================== */
const TODAY = (() => {
const LITE_ = typeof LITE !== 'undefined' && LITE, POOL = LITE_ ? [1, 2, 3, 5, 6] : [1, 2, 3, 5, 6, 7, 14], pad = n => String(n).padStart(2, '0'), key = (d = new Date()) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()), ok = k => /^20\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(k);
const days = k => Math.round(Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6)) / 864e5), mix = n => { n = Math.imul(n ^ n >>> 16, 0x45d9f3b); n = Math.imul(n ^ n >>> 16, 0x45d9f3b); return (n ^ n >>> 16) >>> 0; };
/* 7日で7つを1度ずつ(ポータル版は5日で5つ)。並びは、ひと回りごとに替わる */
function plan(k) { const N = POOL.length, d = days(k), w = Math.floor(d / N), L = [...POOL]; let s = mix(w + 11); for (let i = L.length - 1; i > 0; i--) { s = mix(s + i); const j = s % (i + 1); [L[i], L[j]] = [L[j], L[i]]; } return { key: k, no: L[d % N], n: 1 + mix(d * 7 + 3) % 3 }; }
const date = k => $t('memo_today', +k.slice(0, 4), +k.slice(4, 6), +k.slice(6)), dead = k => LITE_ ? 0 : ['0704', '0910', '', '0416', '0421', '0109', '0405', '0306', '0613'].indexOf(k.slice(4)) + 1;
/* その장の日付から、天気を除いた所 */
const base = no => { const s = $t(DIARY.M[no].date); return LANG === 'ko' ? (s.match(/^.*\d(일|월)/) || [s])[0] : LANG === 'ja' ? s.split('　')[0] : s.split('.')[0]; };
const RESULT = { 1: r => ['memo_tk1', r.kills], 2: r => ['memo_tk2', r.trucks], 3: r => ['memo_tk3', String(Math.round(r.held))], 5: r => ['memo_tk5', r.spans], 6: r => ['memo_tk6', String(Math.round(r.time))], /* @full */ 7: r => ['memo_tk7', r.turned], 14: r => ['memo_tk14', r.stood] /* @end */ };
const lines = (no, r, run) => { const q = RESULT[no](r); return [['memo_td1', no], q[1] === 0 ? ['memo_tk0'] : q, no === 7 || no === 14 ? null : r.holes ? ['memo_tdh', r.holes] : ['memo_td0'], r.erase ? ['memo_d4', r.erase] : null, run > 1 ? ['memo_run', String(run)] : null].filter(Boolean); };
const text = L => L[0] === 'memo_td1' ? $t('memo_td1', base(L[1])) : DIARY.text(L);
const link = k => `${location.origin}${location.pathname}?log&today=${k}`;

/* ---------- 送る絵。ポータル版には無い ---------- */
/* @full */
const round = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
async function card(P) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), F = (px, w = 500) => `${w} ${px}px "Six Text",sans-serif`; c.width = 1200; c.height = 675; g.fillStyle = '#23271f'; g.fillRect(0, 0, 1200, 675); g.fillStyle = '#15181c'; round(g, 34, 26, 1132, 623, 40); g.fill(); g.fillStyle = '#f4f5f6'; round(g, 50, 42, 1100, 591, 28); g.fill(); g.textBaseline = 'alphabetic';
  g.fillStyle = '#20242c'; g.font = F(36, 700); g.fillText($t('leaf_log'), 96, 112); g.fillStyle = '#5b636d'; g.font = F(29); g.fillText(date(P.d), 96, 154); g.fillStyle = '#c9ced4'; g.fillRect(96, 176, 1008, 1.5);
  if (P.photo) await new Promise(r => { const im = new Image(); im.onload = () => { g.save(); round(g, 96, 204, 456, 256, 12); g.clip(); g.drawImage(im, 96, 204, 456, 256.5); g.restore(); r(); }; im.onerror = r; im.src = P.photo; });
  g.fillStyle = '#20242c'; let y = 240; for (const L of P.L) { let s = text(L), px = 34; g.font = F(px); while (g.measureText(s).width > 500 && px > 22) g.font = F(--px); g.fillText(s, 594, y); y += 54; }
  P.q.forEach(([v, t], i) => { const x = 96 + i * 252; g.fillStyle = '#20242c'; g.font = F(34, 700); g.fillText(v, x, 540); g.fillStyle = '#5b636d'; let px = 21; g.font = F(px); while (g.measureText(t).width > 236 && px > 14) g.font = F(--px); g.fillText(t, x, 572); });
  g.fillStyle = '#5b636d'; g.font = F(20); g.textAlign = 'right'; g.fillText($t('say_title').replace(/[“”「」]/g, '') + ' / CHECK SIX', 1104, 112); return new Promise(r => c.toBlob(r, 'image/png'));
}
let dl = null; const inside = !!self.claude?.use; if (inside) self.claude.use('downloads').then(d => { dl = d; }, () => {});
async function send(blob, k) {
  const f = new File([blob], `check-six-${k}.png`, { type: 'image/png' }), url = link(k); try { if (!inside && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], text: url }); return 1; } } catch (e) { if (e.name === 'AbortError') return 0; }
  try { await navigator.clipboard?.writeText(url); } catch {} if (dl) { try { await dl.save({ filename: f.name, data: f }); return 2; } catch (e) { return e.code === 'declined' ? 0 : 3; } } const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000); return 2;
}
/* @end */
return { key, ok, plan, date, dead, base, lines, text, days, POOL, /* @full */ link, card, send /* @end */ };
})();
if (typeof module !== 'undefined') module.exports = TODAY;
