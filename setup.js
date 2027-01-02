'use strict';
/* ==================================================================
   設定の画面。左に種類、右に1つずつの行。どの行にも、何が変わるかを1行で添える
   行の形  pick いくつかから1つ  sw 入れる、切る  lv 0〜10 のつまみ  go 押すと何かが開く
   同じ値を変える釦は、自由対戦の条件(menu.js)や訓練(train.js)にもある。どこで押しても SETUP.put を通り、見た目は showPrefs() がまとめて合わせる
   ================================================================== */
const SETUP = (() => {
const DAY = '2027.01.02';                      // 公開した日。tools/stamp.py が書き換える
const phone_ = coarse.matches, S = { tab: 'hand', from: null }, box = $('setting'), body = $('stBody');
const pick = (k, list) => ({ html: id => `<span class="pick" role="group" aria-labelledby="${id}">${list.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</span>` });
const sw = k => ({ html: id => `<button type="button" class="sw" role="switch" data-sw="${k}" aria-labelledby="${id}"></button>` });
const lv = k => ({ html: id => `<span class="lv"><input type="range" min="0" max="10" step="1" data-lv="${k}" aria-labelledby="${id}"><output></output></span>` });
const go = (id_, word) => ({ html: () => `<button type="button" class="slab sub" id="${id_}">${word}</button>` });
/* [名前, ひと言, 部品, 出す時か] */
const TABS = {
  hand: [$t('setup_1'), () => [
    [$t('setup_2'), $t('setup_3'), pick('auto', [[false, $t('setup_4')], [true, $t('setup_5')]]), phone_],
    [$t('setup_6'), $t('setup_9', phone_ ? $t('setup_7') : $t('setup_8')), pick('thr', [['hand', $t('setup_4')], ['auto', $t('setup_5')]])],
    [$t('setup_10'), $t('setup_11'), pick('ctl', [['auto', $t('setup_12')], ['direct', $t('setup_13')]])],
    [$t('setup_14'), phone_ ? $t('setup_15') : $t('setup_16'), pick('up', phone_ ? [[true, $t('setup_17')], [false, $t('setup_18')]] : [[true, '↑'], [false, '↓']])],
    [$t('setup_19'), $t('setup_20'), pick('aim', [[0, $t('setup_21')], [1, $t('setup_22')], [2, $t('setup_23')]])],
    [$t('setup_24'), $t('setup_25'), pick('feel', [[0, $t('setup_26')], [1, $t('setup_27')], [2, $t('setup_28')]]), phone_],
    [$t('setup_29'), $t('setup_30'), sw('buzz'), phone_ && !!navigator.vibrate],
    [$t('setup_31'), $t('setup_32'), sw('tips')],
    [$t('school_25'), $t('school_26'), go('stSchool', $t('school_27')), !SLIM && mode === 'menu'],
    [$t('setup_33'), $t('setup_34'), go('stGuide', $t('setup_35'))]]],
  look: [$t('setup_36'), () => [
    [$t('setup_79'), $t('setup_80'), pick('lang', LANGS.map(l => [l, $t('lang_' + l)])), mode === 'menu'],      // 読み直すので、戦いの途中には出さない
    [$t('setup_37'), $t('setup_38'), pick('gfx', [['auto', $t('setup_5')], ...LEVELS.map((q, i) => [String(i), q.name])])],
    [$t('setup_39'), phone_ ? $t('setup_40') : $t('setup_41'), pick('view', [['out', $t('setup_42')], ['pit', $t('setup_43')]])],
    [$t('setup_44'), $t('setup_45'), sw('zoom')],
    [$t('setup_90'), $t('setup_91'), sw('cine')],
    [$t('setup_46'), $t('setup_48', phone_ ? '' : $t('setup_47')), sw('hud')],
    [$t('setup_49'), '', pick('unit', [['km', 'km/h, m'], ['kt', 'kt, ft']])],
    [$t('setup_50'), $t('setup_51'), sw('full'), FULL.can],
    [$t('setup_50'), $t('setup_52'), go('stHome', $t('setup_53')), !FULL.can && FULL.ios && !CARRY.solo && !!window.SITE]]],
  ear: [$t('setup_54'), () => [
    [$t('setup_54'), phone_ ? $t('setup_55') : $t('setup_56'), sw('loud')],
    [$t('setup_57'), '', lv('vm')], [$t('setup_58'), $t('setup_59'), lv('vf')], [$t('setup_60'), $t('setup_61'), lv('vt')]]],
  log: [$t('setup_62'), () => [
    [$t('sign_1'), $t('sign_2'), go('stCall', SLIM ? '' : MEET.own.name), !SLIM && mode === 'menu'],
    [$t('setup_63'), $t('setup_64'), go('stMove', $t('setup_65')), !SLIM],
    [$t('setup_53'), $t('setup_66'), go('stKeep', $t('setup_67')), KEEPER.can()],
    [$t('setup_68'), $t('setup_69'), go('stWipe', $t('setup_70'))],
    [$t('setup_71'), $t('setup_72'), go('stSources', $t('setup_73'))],
    [$t('setup_74'), $t('setup_76', DAY, window.SITE ? $t('setup_75') : '') + (window.COUNT ? $t('setup_87') : ''), { html: () => '' }]]]
};
/* ---------- 値を変える ---------- */
const read = v => v === 'true' ? true : v === 'false' ? false : v;
function put(k, v) {
  if (k === 'loud') { if (prefs.loud !== v) toggleSound(); return showPrefs(); } if (k === 'up') return setPref('flip', (prefs.ctl === 'direct') === v); if (k === 'lang') { if (v !== LANG) { prefs.lang = v; savePrefs(); location.reload(); } return; }
  setPref(k, /^(alt|aim|feel|pack)$/.test(k) ? +v : v); if (k === 'buzz' && v) try { navigator.vibrate?.(24); } catch {}
}
document.addEventListener('click', e => { const b = e.target.closest?.('.pick button[data-k],.sw[data-sw]'); if (!b || b.disabled) return; if (b.dataset.sw) put(b.dataset.sw, b.getAttribute('aria-checked') !== 'true'); else put(b.dataset.k, read(b.dataset.v)); });
document.addEventListener('input', e => { const k = e.target.dataset?.lv; if (!k) return; setVol(k, +e.target.value); level(e.target); if (k !== 'vm') UI.tap('on'); });
const level = r => { r.value = prefs[r.dataset.lv]; fillOf(r); const o = r.parentElement.querySelector('output'); if (o) o.textContent = +r.value ? r.value : $t('setup_21'); };
/* いまの値を、画面にある全部の部品へ写す。menu.js の showPrefs から */
function show() {
  const now = k => k === 'up' ? upKey() : k === 'thr' ? prefs.thr || (touch ? 'hand' : 'auto') : k === 'lang' ? LANG : prefs[k];
  for (const b of all('.pick button[data-k]')) b.setAttribute('aria-pressed', String(now(b.dataset.k)) === b.dataset.v); for (const b of all('.sw[data-sw]')) b.setAttribute('aria-checked', !!prefs[b.dataset.sw]);
  for (const r of all('input[data-lv]')) { level(r); r.closest('.set_').classList.toggle('off', !prefs.loud); }
}
const upKey = () => (prefs.ctl === 'direct') === prefs.flip;                                 // 上矢印で機首が上がる設定か

/* ---------- 画面 ---------- */
function draw() {
  $('stTabs').innerHTML = Object.entries(TABS).map(([k, [t]]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === S.tab}">${t}</button>`).join('');
  body.innerHTML = TABS[S.tab][1]().filter(r => r.length < 4 || r[3]).map(([t, s, q], i) => { const id = `st-${S.tab}${i}`, h = q.html(id); return `<div class="set_${h ? '' : ' wide'}"><div><b id="${id}">${t}</b>${s ? `<small>${s}</small>` : ''}</div>${h}</div>`; }).join(''); body.scrollTop = 0; show();
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; }; on('stGuide', e => { GUIDE.again(); e.target.textContent = $t('setup_77'); e.target.disabled = true; }); on('stHome', KEEPER.add); on('stKeep', KEEPER.add); on('stMove', KEEPER.move); on('stCall', () => SIGNUI.open({ then: draw })); on('stSchool', () => { close(); SCHOOL.start(); }); on('stSources', openSources); const w = $('stWipe'); if (w) UI.sure(w, $t('setup_78'), wipe);
}
function wipe() { for (const k of ['run', 'run-spot', 'daily', 'daily-spot', 'medals', 'ops', 'paint', 'drill', 'tip']) try { localStorage.removeItem(`dogfight-${k}`); } catch {} location.reload(); }
function open(tab) { S.from = document.activeElement; if (typeof tab === 'string') S.tab = tab; wake(); draw(); box.hidden = false; if (!touch) $('stBack').focus({ preventScroll: true }); }
function close() { if (box.hidden) return; box.hidden = true; if (!touch) S.from?.focus?.({ preventScroll: true }); dirty = true; }
$('stTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === S.tab) return; S.tab = b.dataset.tab; draw(); if (!touch) $('stTabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
$('stBack').onclick = close; $('set').onclick = $('stSet').onclick = () => open();
return { open, close, show, put, upKey, DAY };
})();
