'use strict';
/* ==================================================================
   設定の画面。左に種類、右に1つずつの行。どの行にも、何が変わるかを1行で添える
   行の形  pick いくつかから1つ  sw 入れる、切る  lv 0〜10 のつまみ  go 押すと何かが開く
   同じ値を変える釦は、自由対戦の条件(menu.js)や訓練(train.js)にもある。どこで押しても SETUP.put を通り、見た目は showPrefs() がまとめて合わせる
   ================================================================== */
const SETUP = (() => {
const DAY = '2026.12.27';                      // 公開した日。tools/stamp.py が書き換える
const phone_ = coarse.matches, S = { tab: 'hand', from: null }, box = $('setting'), body = $('stBody');
const pick = (k, list) => ({ html: id => `<span class="pick" role="group" aria-labelledby="${id}">${list.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</span>` });
const sw = k => ({ html: id => `<button type="button" class="sw" role="switch" data-sw="${k}" aria-labelledby="${id}"></button>` });
const lv = k => ({ html: id => `<span class="lv"><input type="range" min="0" max="10" step="1" data-lv="${k}" aria-labelledby="${id}"><output></output></span>` });
const go = (id_, word) => ({ html: () => `<button type="button" class="slab sub" id="${id_}">${word}</button>` });
/* [名前, ひと言, 部品, 出す時か] */
const TABS = {
  hand: ['조작', () => [
    ['사격', '자동은 맞는 순간에만 알아서 쏩니다. 그 대신 적의 공격이 더 아픕니다.', pick('auto', [[false, '직접'], [true, '자동']]), phone_],
    ['추력', `직접은 ${phone_ ? '오른쪽 레버로' : '-와 =로'} 맞춥니다. 자동은 기체가 싸우기 좋은 속도를 맞춥니다.`, pick('thr', [['hand', '직접'], ['auto', '자동']])],
    ['조종', '미는 쪽으로는 민 쪽으로 기체가 알아서 기울여 돕니다. 직접 롤은 좌우로 기울이고 당겨서 돕니다.', pick('ctl', [['auto', '미는 쪽으로'], ['direct', '직접 롤']])],
    ['위로 올라가기', phone_ ? '손가락을 어느 쪽으로 밀 때 기수가 올라갈지 정합니다.' : '어느 방향키로 기수가 올라갈지 정합니다.', pick('up', phone_ ? [[true, '위로 밀 때'], [false, '아래로 당길 때']] : [[true, '↑'], [false, '↓']])],
    ['조준 보조', '적이 조준점 가까이 오면 조준점이 살짝 붙습니다.', pick('aim', [[0, '끔'], [1, '약하게'], [2, '세게']])],
    ['손 감도', '높을수록 조금만 밀어도 세게 꺾입니다.', pick('feel', [[0, '낮게'], [1, '보통'], [2, '높게']]), phone_],
    ['진동', '쏘거나 맞을 때, 버튼을 누를 때 떨립니다.', sw('buzz'), phone_ && !!navigator.vibrate],
    ['기동 추천', '지금 쓰기 좋은 기동을 화면 아래에 띄웁니다.', sw('tips')],
    ['조작 안내', '처음 출격할 때 나오는 설명을 다시 봅니다.', go('stGuide', '다시 보기')]]],
  look: ['화면', () => [
    ['화질', '자동은 화면이 끊기지 않게 알아서 맞춥니다.', pick('gfx', [['auto', '자동'], ...LEVELS.map((q, i) => [String(i), q.name])])],
    ['시점', phone_ ? '싸우는 중에는 오른쪽 위 카메라 버튼으로도 바꿉니다.' : '싸우는 중에는 V로도 바꿉니다.', pick('view', [['out', '기체 뒤'], ['pit', '조종석']])],
    ['조준할 때 확대', '적을 겨누면 화면이 조금 당겨집니다.', sw('zoom')],
    ['화면 계기', `속도와 고도, 적 표시를 화면에 띄웁니다.${phone_ ? '' : ' 싸우는 중에는 H로도 바꿉니다.'}`, sw('hud')],
    ['단위', '', pick('unit', [['km', 'km/h, m'], ['kt', 'kt, ft']])],
    ['전체 화면', '주소창 없이 크게 봅니다.', sw('full'), FULL.can],
    ['전체 화면', '홈 화면에 추가해서 열면 주소창 없이 크게 봅니다.', go('stHome', '홈 화면에 추가'), !FULL.can && FULL.ios && !CARRY.solo && !!window.SITE]]],
  ear: ['소리', () => [
    ['소리', phone_ ? '음악, 효과음, 무전을 한꺼번에 켜고 끕니다.' : '음악, 효과음, 무전을 한꺼번에 켜고 끕니다. M으로도 바꿉니다.', sw('loud')],
    ['음악', '', lv('vm')], ['효과음', '엔진, 사격, 경고음', lv('vf')], ['무전', '관제와 요기, 적 에이스의 목소리', lv('vt')]]],
  log: ['기록', () => [
    ['다른 기기로 옮기기', '점수와 훈장, 도색을 링크에 담아 보냅니다.', go('stMove', '옮기기')],
    ['홈 화면에 추가', '전체 화면으로 열리고, 오래 열지 않아도 기록이 남습니다.', go('stKeep', '추가'), KEEPER.can()],
    ['기록 지우기', '점수, 훈장, 도색, 임무 기록이 모두 사라집니다. 설정은 남습니다.', go('stWipe', '지우기')],
    ['소리와 글꼴 출처', '게임에 쓴 소리와 글꼴을 만든 사람들입니다.', go('stSources', '보기')],
    ['정보', `버전 ${DAY}. 기록과 설정은 이 브라우저에만 저장합니다.${window.SITE ? ' 둘이서 할 때는 두 기기를 바로 잇기 때문에, 상대 기기에 내 IP 주소가 전해집니다.' : ''} 지형은 Copernicus Sentinel 2023 자료와 Terrain Tiles 표고로 만들었습니다.`, { html: () => '' }]]]
};
/* ---------- 値を変える ---------- */
const read = v => v === 'true' ? true : v === 'false' ? false : v;
function put(k, v) {
  if (k === 'loud') { if (prefs.loud !== v) toggleSound(); return showPrefs(); } if (k === 'up') return setPref('flip', (prefs.ctl === 'direct') === v);
  setPref(k, /^(alt|aim|feel|pack)$/.test(k) ? +v : v); if (k === 'buzz' && v) try { navigator.vibrate?.(24); } catch {}
}
document.addEventListener('click', e => { const b = e.target.closest?.('.pick button[data-k],.sw[data-sw]'); if (!b || b.disabled) return; if (b.dataset.sw) put(b.dataset.sw, b.getAttribute('aria-checked') !== 'true'); else put(b.dataset.k, read(b.dataset.v)); });
document.addEventListener('input', e => { const k = e.target.dataset?.lv; if (!k) return; setVol(k, +e.target.value); level(e.target); if (k !== 'vm') UI.tap('on'); });
const level = r => { r.value = prefs[r.dataset.lv]; fillOf(r); const o = r.parentElement.querySelector('output'); if (o) o.textContent = +r.value ? r.value : '끔'; };
/* いまの値を、画面にある全部の部品へ写す。menu.js の showPrefs から */
function show() {
  const now = k => k === 'up' ? upKey() : k === 'thr' ? prefs.thr || (touch ? 'hand' : 'auto') : prefs[k];
  for (const b of all('.pick button[data-k]')) b.setAttribute('aria-pressed', String(now(b.dataset.k)) === b.dataset.v); for (const b of all('.sw[data-sw]')) b.setAttribute('aria-checked', !!prefs[b.dataset.sw]);
  for (const r of all('input[data-lv]')) { level(r); r.closest('.set_').classList.toggle('off', !prefs.loud); }
}
const upKey = () => (prefs.ctl === 'direct') === prefs.flip;                                 // 上矢印で機首が上がる設定か

/* ---------- 画面 ---------- */
function draw() {
  $('stTabs').innerHTML = Object.entries(TABS).map(([k, [t]]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === S.tab}">${t}</button>`).join('');
  body.innerHTML = TABS[S.tab][1]().filter(r => r.length < 4 || r[3]).map(([t, s, q], i) => { const id = `st-${S.tab}${i}`, h = q.html(id); return `<div class="set_${h ? '' : ' wide'}"><div><b id="${id}">${t}</b>${s ? `<small>${s}</small>` : ''}</div>${h}</div>`; }).join(''); body.scrollTop = 0; show();
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; }; on('stGuide', e => { GUIDE.again(); e.target.textContent = '다음 출격부터 나옵니다'; e.target.disabled = true; }); on('stHome', KEEPER.add); on('stKeep', KEEPER.add); on('stMove', KEEPER.move); on('stSources', openSources); const w = $('stWipe'); if (w) UI.sure(w, '정말 지우기', wipe);
}
function wipe() { for (const k of ['run', 'run-spot', 'daily', 'daily-spot', 'medals', 'ops', 'paint', 'drill', 'tip']) try { localStorage.removeItem(`dogfight-${k}`); } catch {} location.reload(); }
function open(tab) { S.from = document.activeElement; if (typeof tab === 'string') S.tab = tab; wake(); draw(); box.hidden = false; if (!touch) $('stBack').focus({ preventScroll: true }); }
function close() { if (box.hidden) return; box.hidden = true; if (!touch) S.from?.focus?.({ preventScroll: true }); dirty = true; }
$('stTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === S.tab) return; S.tab = b.dataset.tab; draw(); if (!touch) $('stTabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
$('stBack').onclick = close; $('set').onclick = $('stSet').onclick = () => open();
return { open, close, show, put, upKey, DAY };
})();
