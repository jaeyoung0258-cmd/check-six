'use strict';
/* ==================================================================
   조작법の画面。左に種類、右に中身。表紙と一時停止から開く
   ボタンの絵は戦闘中の物(index.html の #pad)と同じ形、機動の線は 64×64 の枠に描く(白 自分  青 요기  赤 적)
   ================================================================== */
const MANUAL = (() => {
const pen = matchMedia('(any-pointer: fine)').matches, hands_ = navigator.maxTouchPoints > 0 && (coarse.matches || !pen), S = { tab: hands_ ? 'pad' : 'key', from: null }, box = $('manual'), body = $('mnBody');
const K = s => s.split(' ').map(q => `<kbd>${q}</kbd>`).join(''), ring = (k, word, big) => `<span class="rk${big ? ' big' : ''}">${k ? pic(k) : ''}${word}</span>`, item = (k, name, say) => `<li><span class="k">${k}</span><div><b>${name}</b><p>${say}</p></div></li>`;
const STICK = '<svg width="62" height="62" viewBox="0 0 62 62" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="31" cy="31" r="29" stroke-opacity=".5"/><circle cx="40" cy="22" r="12" fill="rgba(242,255,244,.22)"/><path d="M31 27v8M27 31h8" stroke-opacity=".5"/></svg>', LEVER = '<svg width="46" height="62" viewBox="0 0 46 62" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M36 4v54" stroke-opacity=".6"/><path d="M39 4v10" stroke="#ff9a3c" stroke-width="4"/><path d="M39 50v8" stroke-width="4" stroke-opacity=".5"/><rect x="6" y="18" width="32" height="17" rx="2" fill="#0a1830"/><path d="M13 26.5h18" stroke-opacity=".7"/></svg>';
const PAD = () => `<ul class="keysay">${[
  item(STICK, '조종', '왼쪽 화면 아무 데나 대고 밀면 그쪽으로 돕니다. 멀리 밀수록 세게 꺾입니다.'),
  item(ring('', '사격', 1), '사격', '누르고 있는 동안 쏩니다. 둘레가 노래지면 지금 쏘면 맞는 때입니다.'),
  item(ring('missile', '미사일'), '미사일', '적을 앞에 두면 둘레가 차오릅니다. 노란 테두리면 쏠 수 있고, 버튼이 다 노래지면 피하기 어려운 때입니다.'),
  item(ring('flare', '플레어'), '플레어', '나에게 미사일이 날아오면 노랗게 깜박입니다. 그때 누르고 세게 꺾으세요.'),
  item(ring('loop', '기동'), '기동', '선회나 급강하 같은 기동을 기체가 끝까지 합니다. 눌러서 고르거나, 누른 채 밀어서 고릅니다. 도중에 조종하면 멈춥니다.'),
  item(ring('chase', '따라가기'), '따라가기', '짧게 누르면 그 적을 계속 쫓고, 다시 누르면 멈춥니다. 누르고 있으면 그동안만 쫓습니다. 추력과 사격은 직접 합니다.'),
  item(ring('eye', '적 보기'), '적 보기', '적이 있는 쪽을 봅니다. 짧게 누르면 계속 보고, 누르고 있으면 그동안만 봅니다.'),
  item(LEVER, '추력 레버', '위로 밀면 빨라지고 내리면 느려집니다. 손을 떼도 그대로 있습니다. 맨 위가 애프터버너(A/B), 맨 아래가 에어브레이크(S/B)입니다.'),
  item(ring('target', '표적'), '표적', '쫓을 적을 바꿉니다. 화면의 적이나 화살표를 건드려도 바뀝니다. 적이 여럿일 때만 나옵니다.'),
  item(ring('wing', '요기'), '요기', '요기에게 엄호, 공격, 자유 가운데 하나를 시킵니다. 요기가 있을 때만 나옵니다.')].join('')}</ul>`;
const KEY = () => `<ul class="keysay">${[
  item(K('↑ ↓ ← →'), '조종', 'W A S D로도 됩니다. 위아래 방향은 설정에서 바꿀 수 있습니다.'),
  item(K('마우스'), '마우스로 조종', '왼쪽 버튼을 누른 채 끌면 그쪽으로 돕니다. 오른쪽 버튼으로 쏘고, 휠로 추력을 바꿉니다. 적을 누르면 표적이 됩니다.'),
  item(K('Space'), '사격', '누르고 있는 동안 쏩니다. 조준점이 노래지면 지금 쏘면 맞는 때입니다.'),
  item(K('F'), '미사일', '마름모가 적에 붙으면 잡은 것입니다. 노란색이면 쏠 수 있고, 깜박이면 피하기 어려운 때입니다.'),
  item(K('G'), '플레어', '나에게 미사일이 날아오면 누르고 세게 꺾으세요. 누르고 있으면 이어서 나갑니다.'),
  item(`${K('1')}~${K('0')}`, '기동', '번호를 누르면 기체가 그 기동을 끝까지 합니다. 방향키를 누르면 멈춥니다.'),
  item(K('Shift'), '따라가기', '짧게 누르면 그 적을 계속 쫓고, 다시 누르면 멈춥니다. 누르고 있으면 그동안만 쫓습니다.'),
  item(K('- ='), '추력', '=로 올리고 -로 내립니다. Backspace를 누르면 기체가 알아서 맞춥니다.'),
  item(K('X Z'), '감속, 속도 지키며 선회', 'X는 에어브레이크입니다. Z를 누르고 있으면 속도를 잃지 않을 만큼만 꺾습니다.'),
  item(K('C V'), '적 보기, 시점', 'C를 누르고 있으면 적이 있는 쪽을 봅니다. V는 조종석과 기체 뒤를 오갑니다.'),
  item(K('T'), '표적 바꾸기', '쫓을 적을 바꿉니다. 적이 여럿일 때 씁니다.'),
  item(K('Q E R'), '요기에게 명령', 'Q 나를 엄호, E 내 표적 공격, R 자유 교전'),
  item(K('Tab Y'), '편대 기동', 'Tab을 누르면 번호가 편대 기동으로 바뀝니다. Y는 화면에 뜬 추천을 바로 합니다.'),
  item(K('Esc H M'), '일시정지, 계기, 소리', 'H는 화면 계기를, M은 소리를 켜고 끕니다.')].join('')}</ul>`;

/* ---------- 計器の図 ---------- */
const DIAL = () => { const kt = prefs.unit === 'kt', T = (x, y, s, o = '') => `<text x="${x}" y="${y}" ${o}>${s}</text>`, dot = (n, x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="#ffc83a"/><text x="${x}" y="${y + 4}" text-anchor="middle" fill="#0a1730" stroke="none" font-size="11.5" font-weight="700">${n}</text>`, tick = (x, d) => Array.from({ length: 11 }, (_, i) => `M${x} ${72 + i * 14}h${d * (i % 5 ? 5 : 10)}`).join('');
  return `<figure><svg viewBox="0 0 640 300" role="img" aria-label="화면 계기를 그린 그림" font-family="Six Hud,Six Text,monospace" font-size="13" fill="#f2fff4" stroke-linejoin="round"><path d="M0 0h640v300H0z" fill="rgba(6,16,36,.34)"/><g fill="none" stroke="#f2fff4" stroke-width="1.3">
  <path d="M206 72v140${tick(206, -1)}M434 72v140${tick(434, 1)}"/><path d="M200 142l-7-6v-9h-52v30h52v-9zM440 142l7-6v-9h62v30h-62v-9z" fill="rgba(6,16,34,.6)"/><path d="M211 142v-26M207 116h8" stroke-width="1.8"/></g>
  <path d="M206 92h4v22h-4z" fill="#6fe39a"/><path d="M212 170l9-5v10zM428 118l-9-5v10z" fill="#ff4a52"/>
  ${T(185, 147, kt ? '470' : '870', 'text-anchor="end" font-size="17" font-weight="700"')}${T(502, 147, kt ? '7,800' : '2,380', 'text-anchor="end" font-size="17" font-weight="700"')}${T(196, 60, kt ? 'KT' : 'KM/H', 'text-anchor="end" font-size="11"')}${T(446, 60, kt ? 'FT' : 'M', 'font-size="11"')}
  ${T(196, 233, 'G 5.2', 'text-anchor="end"')}${T(196, 250, 'M .82', 'text-anchor="end"')}${T(196, 267, 'PS +34', 'text-anchor="end"')}${T(196, 284, 'E +320', 'text-anchor="end"')}${T(446, 234, kt ? 'R 2,600' : 'R 790')}
  <g fill="none" stroke="#ffc83a" stroke-width="1.6"><circle cx="320" cy="126" r="24"/><path d="M320 93a33 33 0 1 1-31 44" stroke-width="2.6"/></g><path d="M298 126h12M330 126h12M320 128v14" stroke="#f2fff4" stroke-width="1.2" transform="translate(-8 26)"/><path d="M320 119l3 6 12 5v2l-12-2-1 6 3 2v1h-10v-1l3-2-1-6-12 2v-2l12-5z" fill="#0c1a30"/><circle cx="320" cy="126" r="2" fill="#ffc83a"/>
  ${T(320, 76, kt ? '1,500ft' : '460m', 'text-anchor="middle" font-size="14" font-weight="700"')}${T(320, 58, 'SHOOT', 'text-anchor="middle" font-weight="700" style="fill:#ffc83a"')}
  <path d="M598 196l14 11-14 11" fill="none" stroke="#ff4a52" stroke-width="2.6"/><text x="586" y="205" text-anchor="end" font-family="Six Text,sans-serif" font-weight="600">4시 1.3km</text><text x="586" y="222" text-anchor="end">+200m</text>
  ${dot(1, 128, 142)}${dot(2, 236, 170)}${dot(3, 192, 103)}${dot(4, 527, 142)}${dot(5, 364, 108)}${dot(6, 364, 72)}${dot(7, 124, 254)}${dot(8, 602, 176)}</svg></figure>
  <ol class="legend">${[['속도', '상자 안이 지금 속도입니다. 옆의 짧은 선은 5초 뒤의 속도입니다.'], ['빨간 표시', '적의 속도와 고도입니다. 내 상자와 나란하면 같습니다.'], ['초록 띠', '가장 잘 도는 속도입니다. 꺾을 때는 이 안에 머무르세요.'], ['고도', '눈금은 1,000 단위입니다. 아래의 R은 땅까지 남은 높이입니다.'], ['조준점', '적과 겹치면 노래집니다. 그때 쏘면 맞습니다. 바깥의 굵은 선이 길수록 가깝습니다.'], ['적 정보', '거리와 높이 차이입니다. VC는 다가가는 속도입니다.'], ['내 상태', 'G는 꺾는 세기, M은 음속의 몇 배인지입니다. PS가 +면 속도가 늘고 있고, E가 +면 적보다 에너지가 많습니다.'], ['화살표', '화면 밖에 있는 적의 방향과 거리입니다. 12시가 정면, 6시가 바로 뒤입니다.']].map(([b, s]) => `<li><div><b>${b}</b>${s}</div></li>`).join('')}</ol>`; };

const HOW = () => `<h3>쫓기</h3><p>적의 뒤에 붙어 있으면 기세가 오르고, 연속 출격에서는 점수가 최대 세 배까지 붙습니다. 중요한 것은 속도입니다. 속도 눈금의 <strong>빨간 표시가 적의 속도</strong>이니, 조금 빠르게 다가가다가 가까워지면 맞추세요. 너무 빠르면 적을 앞질러 버립니다.</p>
<h3>떨쳐내기</h3><p>적이 뒤에서 겨누면 내 기체 둘레에 빨간 고리가 생겨 좁아집니다. <strong>고리가 닫히기 전에 방향을 확 바꾸면</strong> 총알이 빗나갑니다. 같은 쪽으로 계속 돌기만 하면 맞습니다.</p><p>한 번 피했다고 적이 떨어지지는 않습니다. 기체 아래에 적이 어떻게 붙어 있는지 나옵니다. 기동을 열어 거기에 맞는 것을 고르면 적이 앞으로 밀려나옵니다.</p>
<h3>에너지</h3><p>높이와 속도를 합친 것이 에너지입니다. 세게 꺾을수록 줄고, 힘을 풀거나 내려가면 속도가 돌아옵니다. 적보다 높거나 빠를 때는 <strong>급강하 공격</strong>이 잘 통합니다. 느리고 낮게 돌기만 하면 금방 뒤를 잡힙니다.</p>
<h3>미사일과 플레어</h3><p>열을 쫓는 미사일이라 <strong>적의 뒤에서</strong>, 적이 애프터버너를 켰을 때 잘 잡힙니다. 나를 쫓는 미사일은 빨간 화살표로 나옵니다. 플레어를 뿌리면서 미사일이 오는 쪽으로 세게 꺾으세요. 실제 기체에는 이런 경보가 없는 것이 많지만, 게임에서는 알려 줍니다.</p>
<h3>요기와 함께</h3><p>파란 삼각형이 우리 편, 빨간 괄호가 적입니다. 요기에게 <strong>엄호</strong>를 시키면 내 뒤에 붙는 적부터 쫓고, <strong>공격</strong>은 내가 고른 적에게 함께 달려듭니다. <strong>자유</strong>는 스스로 고르게 둡니다. 요기가 뒤를 잡히면 노란 화살표가 나옵니다. 그때 표적을 바꾸면 요기를 쫓는 적이 바로 내 표적이 됩니다.</p><p>내가 격추되면 남은 요기를 이어받아 계속 싸웁니다.</p>${mode === 'menu' ? '<button type="button" id="mnTrain" class="slab sub">훈련에서 해 보기</button>' : ''}`;

/* ---------- 機動の線 ---------- */
const PATHS = {
  break: ['M32 60V40C32 25 41 17 56 17', '', 'M21 62V46'], hiyo: ['M8 50C18 48 22 14 34 13 45 12 50 30 53 41', '', 'M14 58C30 59 46 56 56 51'], loyo: ['M8 24C18 26 23 52 34 53 45 54 50 38 53 25', '', 'M12 13C28 8 44 8 56 12'], barrel: ['M5 43C19 43 22 14 34 14 44 14 45 34 35 34 26 34 32 44 58 42', '', 'M4 53H22'],
  immel: ['M6 52H34C54 52 54 14 34 14H14', '', ''], splits: ['M8 13H32C53 13 53 51 32 51H12', '', ''], scissors: ['M18 60C18 46 46 46 44 32 42 20 20 20 22 6', '', 'M44 62C46 50 18 48 19 35 20 25 40 24 42 15'], spiral: ['M12 8C54 7 56 21 32 23 8 25 10 35 33 37 52 39 50 47 36 50 28 52 30 56 44 58', '', ''], extend: ['M10 16C24 18 40 34 56 44', '', 'M6 34C8 46 20 50 26 42'], boom: ['M7 9C20 13 27 45 34 45 41 45 46 22 56 9', '', 'M20 54H44'],
  cross: ['M18 60V34C18 17 40 13 45 27L49 46', 'M46 60V34C46 17 24 13 19 27L15 46', ''], split: ['M28 56V38C28 25 19 20 8 16', 'M37 56V38C37 25 46 20 57 16', 'M32.5 63V52'], sand: ['M52 22C46 10 30 8 20 14', 'M20 58C38 60 52 52 55 41', 'M56 36C56 31 55 28 54 26'], brack: ['M26 60C9 48 9 28 25 17', 'M38 60C55 48 55 28 39 17', 'M32 5V20'], drag: ['M22 58V12', 'M58 46C50 60 34 62 25 56', 'M22 63V61']
};
const art = id => { const [a, b, c] = PATHS[id] || ['', '', '']; return `<svg viewBox="0 0 64 64" fill="none" stroke-width="2.2" stroke-linecap="square" aria-hidden="true">${c ? `<path d="${c}" stroke="#ff6a70" stroke-width="1.8" marker-end="url(#mkE)"/>` : ''}${b ? `<path d="${b}" stroke="#7cc0ff" marker-end="url(#mkM)"/>` : ''}<path d="${a}" stroke="#f2fff4" marker-end="url(#mkA)"/></svg>`; };
const HEADS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[['mkA', '#f2fff4'], ['mkM', '#7cc0ff'], ['mkE', '#ff6a70']].map(([id, c]) => `<marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto"><path d="M0 0L10 5 0 10z" fill="${c}"/></marker>`).join('')}</defs></svg>`;
const MOVES_ = () => { const row = (L, keys) => `<ul class="mvs">${L.map((m, i) => `<li>${art(m.id)}<div><b>${m.name}${keys ? `<kbd>${(i + 1) % 10}</kbd>` : ''}</b>${m.use}. ${m.how}</div></li>`).join('')}</ul>`; return `${HEADS}<h3>혼자 하는 기동</h3><p>${hands_ ? '기동 버튼을 누르고' : '번호를 눌러'} 고르면 기체가 끝까지 합니다. 속도나 높이가 모자라면 시작하지 않습니다.</p>${row(MOVES, pen)}<h3>요기와 하는 편대 기동</h3><p>역할을 나눠 함께 움직입니다. 요기가 있을 때 쓸 수 있습니다.</p>${row(PAIRS, pen)}`; };

const TABS = { ...(hands_ ? { pad: ['버튼', PAD] } : null), ...(pen || !hands_ ? { key: ['키보드', KEY] } : null), dial: ['계기 읽기', DIAL], how: ['싸우는 법', HOW], move: ['기동', MOVES_] };
function draw() { $('mnTabs').innerHTML = Object.entries(TABS).map(([k, [t]]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === S.tab}">${t}</button>`).join(''); body.innerHTML = TABS[S.tab][1](); body.scrollTop = 0; const b = $('mnTrain'); if (b) b.onclick = () => { close(); swipe(openDrill); }; }
function open(tab) { S.from = document.activeElement; if (typeof tab === 'string' && TABS[tab]) S.tab = tab; wake(); draw(); box.hidden = false; if (!touch) $('mnBack').focus({ preventScroll: true }); }
function close() { if (box.hidden) return; box.hidden = true; if (!touch) S.from?.focus?.({ preventScroll: true }); dirty = true; }
$('mnTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b || b.dataset.tab === S.tab) return; S.tab = b.dataset.tab; draw(); if (!touch) $('mnTabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); };
$('mnBack').onclick = close; $('cvManual').onclick = $('stManual').onclick = () => open();
return { open, close, art };
})();
