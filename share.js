'use strict';
/* ==================================================================
   結果を1枚の絵にして送る。絵は、終わりの画面の舞台(空に立てた点の前を自分の機体が飛ぶ。finale.js)を縦長に撮り直した物に、日付と成績を載せた物
   SNAP.pose  舞台を撮る。舞台が立つ瞬間、画面が白く隠れている間に finale.js が呼ぶ
   SNAP.want  撃墜の少し後の1コマを取っておく(game.js の tick が描いた直後に after を呼ぶ)。舞台を撮れなかった時に使う
   SNAP.ready 終わりの画面が出たら、先に絵を作っておく。押してから作ると、送る許しが切れる端末がある
   ================================================================== */
const SNAP = (() => {
const S = { t: -1, v: 0, best: 0, pic: null, stage: null, of: null, made: null }, HOME = 'https://jaeyoung0258-cmd.github.io/check-six/', LEAD = INK, SOFT = '#a7b5c6';
/* 今の画面を写し取る。描いた直後でないと、WebGL の絵は消えている */
function grab() { const c = renderer.domElement, k = Math.min(1, 1080 / Math.min(c.width, c.height)), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o; }
const reset = () => { S.t = -1; S.best = 0; S.pic = S.stage = S.of = S.made = null; clearTimeout(S.wait); }, want = (v, wait = .32) => { if (v >= S.best) { S.v = v; S.t = clock + wait; } };
function after() { if (mode === 'end' && fight?.run && !S.pic) { try { S.pic = grab(); } catch { S.pic = null; } S.t = -1; return; } if (S.t < 0 || clock < S.t || mode !== 'fight') return; S.t = -1; if (RUSH.cut || ACEIN.on || RU.pick) return; try { S.pic = grab(); S.best = S.v; } catch {} }
function facts() {
  const R = fight.run, n = R.no - R.from * 4, D = R.daily, E = ERAS[R.from], ride = D && DAILY.plan(D).ride; return { score: $t('share_1', num(R.score)), top: D ? $t('share_2', DAILY.day(D)) : $t('share_3'), sub: D ? $t('share_4', E.year, wa(AIRCRAFT[ride].name), DAILY.TWISTS[R.twist][0]) : R.era >= ERAS.length ? $t('share_5', E.year) : R.era > R.from ? $t('share_6', E.year, ERAS[R.era].year) : $t('share_7', E.year), row: [[$t('share_8'), $t('share_9', n)], [$t('share_10'), $t('share_11', R.kills)], [$t('share_12'), $t('share_11', R.best || 0)]] };
}
const words = () => { const F = facts(); return [`CHECK SIX ${F.top}`, F.sub, `${F.score}, ${F.row.map(q => q.join(' ')).join(', ')}`, HOME].map(tidy).join('\n'); };
/* 舞台を撮る。1つの戦いに1度だけ */
function pose() { if (S.of === fight) return; S.of = fight; try { S.stage = PICK.photo(1080, 1350, { left: 20, top: 178, width: 1040, height: 820 }); } catch (e) { console.error(e); S.stage = null; } }
async function card() {
  await document.fonts.ready; const w = 1080, h = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), F = facts(), sky = S.of === fight && S.stage, P = sky || S.pic, G = $('grade').hidden ? '' : $('grade').textContent, mark = $('enMark').hidden ? '' : $('enMark').textContent, fresh = $('end').classList.contains('fresh'); c.width = w; c.height = h; x.fillStyle = '#0a1730'; x.fillRect(0, 0, w, h);
  if (P) { const k = Math.max(w / P.width, h / P.height); x.imageSmoothingQuality = 'high'; x.drawImage(P, (w - P.width * k) / 2, (h - P.height * k) * .45, P.width * k, P.height * k); }
  const shade = (y0, y1, a, b) => { const q = x.createLinearGradient(0, y0, 0, y1); for (let i = 0; i <= 8; i++) { const u = i / 8; q.addColorStop(u, `rgba(5,12,28,${lerp(a, b, u * u * (3 - 2 * u))})`); } x.fillStyle = q; x.fillRect(0, y0, w, y1 - y0); }; shade(0, 300, sky ? .70 : .82, 0); shade(sky ? 880 : 690, h, 0, .95);
  const T = (s, a, y, z, f, col = LEAD, al = 'left', wt = 700, W = 0) => { s = tidy(s); x.font = `${wt} ${z}px ${f}`; if (W) while (z > 20 && x.measureText(s).width > W) x.font = `${wt} ${--z}px ${f}`; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillStyle = col; x.fillText(s, a, y); }, N = `"Six Hud", ${KR}`, BIG = '"Six Lat", "Six Title"', EDGE = 64;
  T('CHECK SIX', EDGE, 126, 78, BIG, LEAD, 'left', 400); T(F.top, w - EDGE, 98, 36, KR, LEAD, 'right'); T(F.sub, w - EDGE, 142, 28, KR, '#d3dde6', 'right', 500, 560);
  if (!sky) T(F.score, EDGE, 1096, F.score.length > 9 ? 84 : 112, N); else if (mark) T(mark, EDGE, 1106, 38, KR, fresh ? GOLD : LEAD, 'left', 700, G ? 760 : 940);
  if (G) { x.beginPath(); x.arc(w - EDGE - 54, 1080, 52, 0, 7); x.fillStyle = 'rgba(5,12,28,.42)'; x.fill(); x.lineWidth = 4; x.strokeStyle = G === 'S' || G === 'A' ? GOLD : LEAD; x.stroke(); T(G, w - EDGE - 54, 1104, 66, HUD, G === 'S' || G === 'A' ? GOLD : LEAD, 'center'); }
  x.fillStyle = 'rgba(242,255,244,.32)'; x.fillRect(EDGE, 1160, w - EDGE * 2, 1.5); F.row.forEach(([a, b], i) => { T(a, EDGE + i * 322, 1208, 28, KR, SOFT, 'left', 500); T(b, EDGE + i * 322, 1268, 54, N); }); T(HOME.replace(/^https:\/\/|\/$/g, ''), w - EDGE, 1318, 23, HUD, SOFT, 'right', 400); return c;
}
const pack = (c, type, q) => new Promise(ok => c.toBlob(ok, type, q)), make = () => S.made || (S.made = card().then(async c => ({ jpg: new File([await pack(c, 'image/jpeg', .9)], 'check-six.jpg', { type: 'image/jpeg' }), png: await pack(c, 'image/png') })));
const ready = () => { S.made = null; clearTimeout(S.wait); let n = 0; const go = () => { if (mode !== 'end' || !fight?.run) return; if (S.of !== fight && n++ < 6) { S.wait = setTimeout(go, 400); return; } make().then(q => { S.file = q; }, () => {}); }; S.wait = setTimeout(go, 1100); };      // 舞台を撮るまで、少し待つ
/* 送る窓がある端末(主に携帯)では絵と字を渡す。ない所では絵と字を写し取り、それもだめなら字だけ */
async function send() {
  if (S.busy) return; S.busy = true; const b = $('share'), text = words(), said = s => { label(b, s); clearTimeout(S.back); S.back = setTimeout(() => label(b, $t('share_13')), 2600); };
  try {
    let q = null; try { q = await make(); } catch {} const files = q && [q.jpg];
    if (touch && navigator.share) { try { await navigator.share(files && navigator.canShare?.({ files }) ? { files, text } : { text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': q.png, 'text/plain': new Blob([text], { type: 'text/plain' }) })]); return said($t('share_14')); } catch {}
    try { await navigator.clipboard.writeText(text); return said($t('share_15')); } catch {}
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); said(ok ? $t('share_15') : $t('share_16'));
  } finally { S.busy = false; b.focus({ preventScroll: true }); }
}
$('share').onclick = send;
return { S, reset, want, after, ready, pose, card, send };
})();
