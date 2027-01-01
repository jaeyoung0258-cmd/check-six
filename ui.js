'use strict';
/* ==================================================================
   画面の部品。どの画面でも同じ絵、同じ手ごたえになるように、ここにまとめる
   pic(名前)       24×24 の線の絵。HTML では <i data-ic="名前"></i> と書けば、読み込んだ時に差し替わる
   UI.tap(種類)    押した時の音と震え。go 進む  back 戻る  on 選ぶ、入れる  no できない
   UI.sure(釦, 言葉, 仕事)  取り返しのつかない釦。1度目は言葉を変えるだけで、3秒以内にもう1度押した時に実行する
   UI.shut()       重なっている小さな画面を1枚閉じる。閉じる物が無ければ false
   label(釦, 字, 絵)  絵の付いた釦の、字の所だけを替える。行き先が変わる釦は絵も  fillOf(つまみ) 埋まっている所を合わせる
   枠は、キーボードで動かしている間だけ出す(html.kb)。矢印で隣の釦へ、Esc で前の画面へ
   ================================================================== */
const ICON = {
  back: 'M14.5 5l-7 7 7 7', go: 'M9.5 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7.5', lock: 'M7.5 11V8a4.5 4.5 0 0 1 9 0v3M5.5 11h13v9.5h-13z',
  set: 'M4 7h8M18 7h2M4 17h2M12 17h8M15 4v6M9 14v6', book: 'M5 5.5A2.5 2.5 0 0 1 7.5 3H19v14H7.5A2.5 2.5 0 0 0 5 19.5zM5 19.5A2.5 2.5 0 0 0 7.5 21H19v-4M9 7.5h6M9 11h4', camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 10.3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', pause: 'M8.5 5v14M15.5 5v14',
  chase: 'M12 2.5l2.3 2.3L12 7.1 9.7 4.8zM5.5 15l6.5-5.5 6.5 5.5M5.5 21l6.5-5.5 6.5 5.5', eye: 'M2.5 12c2.8-4.2 6-6.3 9.5-6.3s6.7 2.1 9.5 6.3c-2.8 4.2-6 6.3-9.5 6.3S5.3 16.2 2.5 12zM12 9.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z',
  dive: 'M2.5 5.5c5 0 5.500 12.500 10 12.500 3.700 0 5-6.500 8.500-11.500M16.300 5.800l4.900.5.400 4.900', loop: 'M3 19h6.5c5.5 0 8.5-3.3 8.5-7.7A5.3 5.3 0 0 0 7.4 11.3C7.4 15.7 11 19 16 19h4.5M17.5 16l3 3-3 3', flick: 'M12 10.600a1.400 1.400 0 1 0 0 2.800a1.400 1.400 0 1 0 0-2.800M8.800 5.700L12 2.500l3.200 3.200M8.800 18.300L12 21.500l3.200-3.200M5.700 8.800L2.500 12l3.200 3.200M18.300 8.800L21.500 12l-3.200 3.200', flare: 'M12 3v4.5M12 16.5V21M3 12h4.5M16.5 12H21M5.6 5.6l3.2 3.2M15.2 15.2l3.2 3.2M18.4 5.6l-3.2 3.2M8.8 15.2l-3.2 3.2',
  target: 'M4 8.5V4h4.5M15.5 4H20v4.5M20 15.5V20h-4.5M8.5 20H4v-4.5M8 12h7.5M13 9.2l2.8 2.8-2.8 2.8', wing: 'M12 2.5l3 8-3-1.6-3 1.6zM5.5 12.5l3 8-3-1.6-3 1.6zM18.5 12.5l3 8-3-1.6-3 1.6z', gun: 'M5 20.5v-9C5 8 6 5 7 3.5 8 5 9 8 9 11.5v9zM15 20.5v-9c0-3.5 1-6.5 2-8 1 1.5 2 4.5 2 8v9z', missile: 'M20.5 3.5l-1.2 4.7-9.3 9.3-3.5-3.5 9.3-9.3zM8.5 12l-4.5 1 3.5 3.5M12 15.5l-1 4.5-3.5-3.5M5.5 18.5l-2 2',
  film: 'M4 5h16v14H4zM4 9h16M8.5 5v4M13 5v4M17.5 5v4M10.5 11.5v5l4-2.5z', chart: 'M4 4v16h16M7.5 15.5c2-6 4-8 6-4.5s3.5 1 6-5.5', share: 'M12 15V3.5M8 7.5l4-4 4 4M6.5 11H5v9.5h14V11h-1.5', home: 'M4 11.5l8-7 8 7M6.5 9.8v9.7h11V9.8', plane: 'M12 2.5l1.6 7L21 14v2l-7.4-1.8-.6 4.3 2.5 2v1L12 20.7l-3.5.8v-1l2.5-2-.6-4.3L3 16v-2l7.4-4.5z', list: 'M4 6h16M4 12h16M4 18h16', again: 'M18.5 9A7 7 0 1 0 19 13M18.5 4v5h-5'
};
const pic = (k, c = '') => `<svg class="ic${c ? ' ' + c : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const drawIcons = (box = document) => { for (const e of box.querySelectorAll('i[data-ic]')) e.outerHTML = pic(e.dataset.ic, e.className); };
drawIcons();

const UI = (() => {
const root = document.documentElement, S = { sure: null };
/* ---------- 音と震え ----------
   操縦席のスイッチのような、短く乾いた音。[種類, 遅れ, 高さ, 終わりの高さか鋭さ, 大きさ, 長さ] */
const CLICK = {
  on: [['n', 0, 3300, 1.5, .20, .012], ['t', 0, 1180, 760, .030, .020], ['n', .030, 2200, 1.4, .085, .013]],
  go: [['n', 0, 2500, 1.2, .22, .016], ['t', 0, 190, 64, .30, .15], ['n', .034, 1500, 1.1, .12, .022], ['n', .02, 420, .7, .10, .12]],
  back: [['n', 0, 1800, 1.4, .19, .014], ['t', 0, 560, 340, .040, .034]],
  no: [['t', 0, 152, 112, .17, .080], ['n', 0, 520, .8, .09, .040]]
};
function tap(k) {
  if (touch) try { navigator.vibrate?.(k === 'go' ? 14 : k === 'no' ? [10, 40, 10] : 7); } catch {}
  if (!ac || !prefs.loud || !bus.ui || ac.state !== 'running') return; const t = ac.currentTime + .003;
  for (const [w, at, f, q, v, d] of CLICK[k] || CLICK.on) {
    const g = ac.createGain(), a = t + at; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(v, a + .0015); g.gain.exponentialRampToValueAtTime(.0001, a + d * 3 + .004); g.connect(bus.ui); const end = a + d * 3 + .01;
    if (w === 'n') { const s = ac.createBufferSource(), b = filt('bandpass', f, q, g); s.buffer = bus.noise; s.connect(b); s.start(a, Math.random() * 1.8); s.stop(end); s.onended = () => g.disconnect(); }
    else { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(q, a + d * 2); o.connect(g); o.start(a); o.stop(end); o.onended = () => g.disconnect(); }
  }
}
/* 震えの設定を切っている時は、どこから頼まれても震わせない */
if (navigator.vibrate) { const go_ = navigator.vibrate.bind(navigator); try { navigator.vibrate = q => prefs.buzz ? go_(q) : false; } catch {} }
/* 飛んでいる間の釦は、それぞれの部品が鳴らす */
const resting = () => paused && !HALT.leaving() || !$('stop').hidden, flying = () => mode === 'fight' && !resting() && !RU.pick;
document.addEventListener('click', e => {
  const b = e.target.closest?.('button,summary,a[href]'); if (!b || b.disabled || flying()) return; wake();
  tap(b.dataset.tap || (b.matches('.bk,.x,#psShut,#clipBack') ? 'back' : b.matches('.slab:not(.sub),#cvRun,#cvDaily') ? 'go' : 'on'));
}, true);

/* ---------- 2度押しの確かめ ---------- */
function sure(b, word, job) {
  const off = () => { if (S.sure?.b !== b) return; clearTimeout(S.sure.t); b.innerHTML = S.sure.html; b.classList.remove('sure'); S.sure = null; };
  b.addEventListener('click', () => { const need = typeof word === 'function' ? word() : word; if (!need || S.sure?.b === b) { off(); return job(); } if (S.sure) S.sure.off(); S.sure = { b, html: b.innerHTML, off, t: setTimeout(off, 3200) }; b.textContent = need; b.classList.add('sure'); }); b.addEventListener('blur', off);
}

/* ---------- 戦いの外の知らせ ---------- */
/* 飛んでいる間の知らせは計器の画面に描く(hud.js の say)。表紙や結果の画面では計器を描かないので、こちらへ出す */
let noticeT = 0; function notice(s, sec = 5) { const e = $('tell'); clearTimeout(noticeT); e.textContent = s; e.classList.add('on'); noticeT = setTimeout(() => e.classList.remove('on'), sec * 1000); }

/* ---------- 全体を覆う板(설정、조작법、출처)の後ろ ----------
   開いた時の空を小さく写し、少しずつ引き伸ばしてぼかした絵を敷く(--pane)。写すのは描いた直後に1度だけ。表紙から開いた時は、閉じるまで下の景色を描かない(game.js の beat) */
const PANES = ['sources', 'setting', 'manual', 'rooms', SLIM ? 'medals' : ''].map($).filter(Boolean); let paned = false, ask = false;
if (!TALE) { const see = () => { const on = PANES.some(e => !e.hidden); if (on === paned) return; paned = on; if (on) { ask = true; dirty = true; } }, eye = new MutationObserver(see); for (const e of PANES) eye.observe(e, { attributes: true, attributeFilter: ['hidden'] }); }
function pane() {
  if (!ask) return; ask = false; try { let a = renderer.domElement; for (const w of [224, 112, 56, 28, 56, 112, 224, 448]) { const c = document.createElement('canvas'), x = c.getContext('2d'), h = Math.max(6, Math.round(w * H / W)); c.width = w; c.height = h; x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, w, h); a = c; } root.style.setProperty('--pane', `url(${a.toDataURL('image/jpeg', .82)})`); } catch {}
}

/* ---------- 縦に送れる所の端 ----------
   続きのある側だけ、字を薄く消す(.fa 上  .fb 下)。送った時と、大きさや中身が変わった時に見る */
if (!TALE && window.ResizeObserver) {
  const Q = '.sc,.full>.bd,#mtCard,#hgCard,#enSay', mark = e => { const n = /auto|scroll/.test(getComputedStyle(e).overflowY) ? e.scrollHeight - e.clientHeight : 0; e.classList.toggle('fa', n > 3 && e.scrollTop > 3); e.classList.toggle('fb', n > 3 && e.scrollTop < n - 3); };
  const ro = new ResizeObserver(L => { for (const x of L) mark(x.target); }), mo = new MutationObserver(L => { for (const e of new Set(L.map(x => x.target.closest?.(Q)))) if (e) mark(e); });
  for (const e of document.querySelectorAll(Q)) { ro.observe(e); mo.observe(e, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'open'] }); } addEventListener('scroll', e => { if (e.target.matches?.(Q)) mark(e.target); }, { capture: true, passive: true });
}

/* ---------- キーボード ---------- */
addEventListener('keydown', e => { if (/^(Tab|Arrow|Enter|Space)/.test(e.code)) root.classList.add('kb'); }, true); addEventListener('pointerdown', () => { root.classList.remove('kb'); }, true);
/* いま前に出ている画面。上に重なる物から順に見る */
const LAYERS = ['mtCall', 'mtRule', 'hgRules', 'clipBox', 'pass', 'specs', 'sources', 'setting', 'manual', 'medals', 'rooms', 'hang', 'cards', 'stop', 'end', 'cover', 'ops', 'meet', 'paints'], front = () => LAYERS.map($).find(e => e && !e.hidden && getComputedStyle(e).visibility !== 'hidden');
/* 重なっている小さな画面を1枚閉じる。閉じる物があれば true */
const shut = () => { const b = front(); if (b?.id === 'hang' && b.matches('.where')) { $('hgMap').click(); $('hgMap').focus({ preventScroll: true }); return true; } if (!b || !/^(mtCall|mtRule|hgRules|pass|specs|sources|setting|manual|medals|rooms)$/.test(b.id)) return false; ($({ mtCall: 'mtCallX', mtRule: 'mtRuleX', hgRules: 'hgRulesX', pass: 'psShut', specs: 'spClose' }[b.id]) || b.querySelector('.bk')).click(); return true; };
const ables = box => [...box.querySelectorAll('button,input,summary,a[href]')].filter(e => !e.disabled && e.offsetWidth && getComputedStyle(e).visibility !== 'hidden');
function step(box, k) {
  const L = ables(box), now = document.activeElement, at = L.includes(now) ? PAGE.box(now) : null; if (!at) { (box.querySelector('.slab:not(.sub):not([hidden]):enabled') || L[0])?.focus(); return; }
  const x = at.left + at.width / 2, y = at.top + at.height / 2, side = k === 'ArrowLeft' || k === 'ArrowRight', sign = k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1; let best = null, top = 1e9;
  for (const e of L) { if (e === now) continue; const r = PAGE.box(e), dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y, a = (side ? dx : dy) * sign, over = side ? Math.max(0, Math.max(at.top, r.top) - Math.min(at.bottom, r.bottom)) : Math.max(0, Math.max(at.left, r.left) - Math.min(at.right, r.right)), edge = side ? (sign > 0 ? r.left - at.right : at.left - r.right) : (sign > 0 ? r.top - at.bottom : at.top - r.bottom); if (a < 4 || edge < -Math.min(side ? at.width : at.height, side ? r.width : r.height) * .6) continue; const d = Math.max(0, edge) + over * 3 + Math.abs(side ? dy : dx) * .25; if (d < top) { top = d; best = e; } }
  if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); }
}
addEventListener('keydown', e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || flying() || !/^(menu|end|fight)$/.test(mode)) return; const f = document.activeElement, box = front(); if (!box) return;
  if (RU.pick && !resting() && /^(hang|cards)$/.test(box.id)) { if (mode === 'fight') return; if (cardKey(e)) return; if (e.code === 'Escape' && RU.quit) { RU.quit(); e.preventDefault(); } return; }      // 戦いの中では input.js が見る
  if (e.code === 'Escape' && mode !== 'fight') { if (shut()) return e.preventDefault(); const b = mode === 'menu' ? box.querySelector('.bk') : null; if (b && b.offsetWidth) { b.click(); e.preventDefault(); } return; }
  if (!/^Arrow/.test(e.code) || f?.matches?.('input:not([type=range])') || f?.type === 'range' && /Left|Right/.test(e.code)) return; e.preventDefault(); step(box, e.code);
});
return { tap, sure, notice, front, shut, resting, step, pane, covered: () => paned && !ask };
})();
/* つまみの、左から埋まっている所を合わせる */
const fillOf = r => r.style.setProperty('--k', `${(r.value - r.min) / (r.max - r.min || 1) * 100}%`);
/* 釦の字を替える。戦闘中の丸い釦では、長い言葉も輪に収まるように、字を 11px まで小さくする */
const label = (b, s, ic) => { const e = b.querySelector('span') || b; e.textContent = s; if (ic) b.querySelector('.ic path')?.setAttribute('d', ICON[ic]); if (b.parentElement?.id === 'pad') fitRound(b, e); };
const fitRound = (b, e) => { e.style.fontSize = ''; const w = e.offsetWidth, room = b.offsetWidth * .80; if (w > room && room > 0) e.style.fontSize = Math.max(11, parseFloat(getComputedStyle(e).fontSize) * room / w).toFixed(2) + 'px'; };
