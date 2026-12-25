'use strict';
/* ==================================================================
   結果を1枚の絵にして送る。絵は、いちばん点の高かった撃墜の瞬間(なければ終わりの場面)に、点と日付と成績を載せた物
   SNAP.want  撃墜の少し後の1コマを取っておく(game.js の tick が描いた直後に after を呼ぶ)
   SNAP.ready 終わりの画面が出たら、先に絵を作っておく。押してから作ると、送る許しが切れる端末がある
   ================================================================== */
const SNAP = (() => {
const S = { t: -1, v: 0, best: 0, pic: null, made: null }, HOME = 'https://jaeyoung0258-cmd.github.io/check-six/', LEAD = INK, SOFT = '#a7b5c6';
/* 今の画面を写し取る。描いた直後でないと、WebGL の絵は消えている */
function grab() { const c = renderer.domElement, k = Math.min(1, 1080 / Math.min(c.width, c.height)), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o; }
const reset = () => { S.t = -1; S.best = 0; S.pic = S.made = null; clearTimeout(S.wait); }, want = (v, wait = .32) => { if (v >= S.best) { S.v = v; S.t = clock + wait; } };
function after() { if (mode === 'end' && fight?.run && !S.pic) { try { S.pic = grab(); } catch { S.pic = null; } S.t = -1; return; } if (S.t < 0 || clock < S.t || mode !== 'fight') return; S.t = -1; if (RUSH.cut || ACEIN.on || RU.pick) return; try { S.pic = grab(); S.best = S.v; } catch {} }
function facts() {
  const R = fight.run, n = R.no - R.from * 4, D = R.daily, E = ERAS[R.from], ride = D && DAILY.plan(D).ride; return { score: `${num(R.score)}점`, top: D ? `오늘의 출격, ${DAILY.day(D)}` : '연속 출격', sub: D ? `${E.year}년 ${wa(AIRCRAFT[ride].name)}, ${DAILY.TWISTS[R.twist][0]}` : R.era >= ERAS.length ? `${E.year}년부터 기록 도전까지` : R.era > R.from ? `${E.year}년부터 ${ERAS[R.era].year}년까지` : `${E.year}년`, row: [['통과한 교전', `${n}번`], ['격추', `${R.kills}대`], ['완벽 회피', `${R.great_ || 0}번`]] };
}
const words = () => { const F = facts(); return `CHECK SIX ${F.top}\n${F.sub}\n${F.score}, ${F.row.map(q => q.join(' ')).join(', ')}\n${HOME}`; };
async function card() {
  await document.fonts.ready; const w = 1080, h = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), F = facts(), P = S.pic, G = $('grade').hidden ? '' : $('grade').textContent; c.width = w; c.height = h; x.fillStyle = '#0a1730'; x.fillRect(0, 0, w, h);
  if (P) { const k = Math.max(w / P.width, h / P.height); x.imageSmoothingQuality = 'high'; x.drawImage(P, (w - P.width * k) / 2, (h - P.height * k) * .45, P.width * k, P.height * k); }
  const shade = (y0, y1, a, b) => { const q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(7,14,28,${a})`); q.addColorStop(1, `rgba(7,14,28,${b})`); x.fillStyle = q; x.fillRect(0, y0, w, y1 - y0); }; shade(0, 330, .82, 0); shade(690, h, 0, .96);
  const T = (s, a, y, z, f, col = LEAD, al = 'left', wt = 700) => { x.font = `${wt} ${z}px ${f}`; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillStyle = col; x.fillText(s, a, y); }, N = `"Six Hud", ${KR}`;
  T('CHECK SIX', 64, 128, 74, '"Six Lat", "Six Title"', LEAD, 'left', 400); T(F.top, w - 64, 104, 34, KR, LEAD, 'right'); T(F.sub, w - 64, 150, 28, KR, '#c3cfda', 'right', 500); T(F.score, 64, 1120, F.score.length > 9 ? 84 : 118, N);
  if (G) { x.beginPath(); x.arc(w - 124, 1080, 58, 0, 7); x.lineWidth = 3; x.strokeStyle = LEAD; x.stroke(); T(G, w - 124, 1106, 72, HUD, LEAD, 'center'); } x.fillStyle = 'rgba(242,255,244,.35)'; x.fillRect(64, 1160, w - 128, 1.5);
  F.row.forEach(([a, b], i) => { T(a, 64 + i * 320, 1210, 28, KR, SOFT, 'left', 500); T(b, 64 + i * 320, 1262, 42, N); }); T(HOME.replace(/^https:\/\/|\/$/g, ''), w - 64, 1312, 22, HUD, SOFT, 'right', 400); return c;
}
const pack = (c, type, q) => new Promise(ok => c.toBlob(ok, type, q)), make = () => S.made || (S.made = card().then(async c => ({ jpg: new File([await pack(c, 'image/jpeg', .9)], 'check-six.jpg', { type: 'image/jpeg' }), png: await pack(c, 'image/png') })));
const ready = () => { S.made = null; clearTimeout(S.wait); S.wait = setTimeout(() => { if (mode === 'end' && fight?.run) make().then(q => { S.file = q; }, () => {}); }, 1100); };
/* 送る窓がある端末(主に携帯)では絵と字を渡す。ない所では絵と字を写し取り、それもだめなら字だけ */
async function send() {
  if (S.busy) return; S.busy = true; const b = $('share'), text = words(), said = s => { b.textContent = s; clearTimeout(S.back); S.back = setTimeout(() => { b.textContent = '공유'; }, 2600); };
  try {
    let q = null; try { q = await make(); } catch {} const files = q && [q.jpg];
    if (touch && navigator.share) { try { await navigator.share(files && navigator.canShare?.({ files }) ? { files, text } : { text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': q.png, 'text/plain': new Blob([text], { type: 'text/plain' }) })]); return said('그림 복사 완료'); } catch {}
    try { await navigator.clipboard.writeText(text); return said('글 복사 완료'); } catch {}
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); said(ok ? '글 복사 완료' : '보낼 수 없습니다');
  } finally { S.busy = false; b.focus({ preventScroll: true }); }
}
$('share').onclick = send;
return { S, reset, want, after, ready, card, send };
})();
