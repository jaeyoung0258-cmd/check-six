'use strict';
/* ==================================================================
   開始画面:機体選び、条件、設定、性能の比較表
   ================================================================== */
/* 並べる順。小さな絵(thumbs.webp)も同じ順の 4×6 */
const HANGAR = ['p51', 'f86', 'f5a', 'f4d', 'a37', 'f4e', 'f5e', 'f16c', 'f15k', 'fa50', 'f35a', 'kf21', 'yak9p', 'il10', 'mig15', 'mig17', 'mig19s', 'su7', 'mig21', 'a5', 'mig23', 'su25', 'mig29'], BAY = HANGAR.filter(id => AIRCRAFT[id]);
const thumbAt = id => `background-position:${(HANGAR.indexOf(id) % 4) * 100 / 3}% ${(HANGAR.indexOf(id) >> 2) * 100 / 5}%`;      // 小さな絵の中の場所
const RIVAL = { p51: 'yak9p', f86: 'mig15', f5e: 'mig21', f16c: 'mig29', yak9p: 'p51', mig15: 'f86', mig21: 'f5e', mig29: 'f16c' }; fromTypes(RIVAL, t => AIRCRAFT[t.rival] ? t.rival : AIRCRAFT[t.kin].side === t.craft.side ? RIVAL[t.kin] : t.kin);
const GOAL = { goal: ['할 일', [['air', '공중전'], ['column', '차량 공격'], ['boats', '함정 공격'], ['guns', '진지 공격'], ['bridge', '철교 폭격']]] };
const RULES = { pack: ['편대', [[1, '혼자'], [2, '2대'], [3, '3대']]], size: ['규모', Object.entries(SIZES).map(([k, [a, b]]) => [k, `${a}대${b}`])], skill: ['상대 실력', [['rookie', '신참'], ['vet', '베테랑']]], start: ['시작', [['front', '정면'], ['behind', '내가 뒤에서'], ['ahead', '적이 뒤에서']]], alt: ['고도', [[600, '600m'], [1500, '1,500m'], [3000, '3,000m'], [6000, '6,000m']]], hour: ['시간', Object.entries(HOURS).map(([k, v]) => [k, v[2]])], arms: ['무장', [[true, '미사일과 기총'], [false, '기총만']]] };
const ONOFF = [[true, '켬'], [false, '끔']], SETUP = { view: ['시점', [['out', '뒤에서'], ['pit', '조종석']]], ...Object.fromEntries(Object.entries(HANDS.ROWS).filter(([k, r]) => k !== 'loud' && (!r[2] || coarse.matches))), ...(FULL.row ? { full: FULL.row } : null), up: ['기수 올리기', [[true, '↑'], [false, '↓']]], zoom: ['조준 때 확대', ONOFF], hud: ['화면 계기', ONOFF], tips: ['기동 추천', ONOFF], talk: ['무전 음성', ONOFF], tune: ['음악', ONOFF], unit: ['단위', [['km', 'km/h, m'], ['kt', 'kt, ft']]], gfx: ['화질', [['auto', '자동'], ...LEVELS.map((q, i) => [String(i), q.name])]] };
let noKeys = false;                            // キーボードのない端末
const upKey = () => (prefs.ctl === 'direct') === prefs.flip;                                 // 上矢印で機首が上がる設定か

/* 国ごとにまとめて並べる。自分の欄は韓国、相手の欄は北朝鮮を開いておき、もう一方は見出しだけにする。選んだ機体のいる方は、いつも開く */
const fold = (box, g, open) => { const t = $(box).querySelector(`.grp[data-g=${g}]`); t.setAttribute('aria-expanded', open); for (const b of all(`#${box} button[data-g=${g}]:not(.grp)`)) b.hidden = !open; };
for (const [box, side] of [['mine', 'me'], ['theirs', 'foe']]) for (const g of side === 'me' ? ['rok', 'red'] : ['red', 'rok']) {
  const L = BAY.filter(id => AIRCRAFT[id].side === g), t = document.createElement('button'); t.type = 'button'; t.className = 'grp'; t.dataset.g = g; t.innerHTML = `${g === 'rok' ? '한국 공군' : '북한 공군'}<small>${L.length}종</small>`;
  $(box).lastElementChild.append(t, ...L.map(id => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.dataset.g = g; b.innerHTML = `<i style="${thumbAt(id)}"></i>${AIRCRAFT[id].name.replace('-', '&#8209;')}<small>${AIRCRAFT[id].year}</small>`;
    b.onclick = () => choose(side, id); return b;
  })); fold(box, g, g === (side === 'me' ? 'rok' : 'red')); t.onclick = () => fold(box, g, t.getAttribute('aria-expanded') !== 'true');
}
for (const [box, set] of [['goals', GOAL], ['rules', RULES], ['setup', SETUP]]) $(box).innerHTML = Object.entries(set).map(([k, [name, list]]) => `<span id="l-${k}">${name}</span><span class="pick" role="group" aria-labelledby="l-${k}">${list.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</span>`).join('');
for (const b of all('.pick button[data-k]')) b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; if (v === 'home') KEEPER.add(); else if (k === 'loud') { if (prefs.loud !== (v === 'true')) toggleSound(); showPrefs(); } else if (k === 'up') setPref('flip', (prefs.ctl === 'direct') === (v === 'true')); else setPref(k, /^(alt|aim|feel|pack)$/.test(k) ? +v : v === 'true' ? true : v === 'false' ? false : v); };

/* 自分の機体を替えると、相手も同じ時代の機体になる。相手だけを替えればどの組み合わせでも戦える */
function choose(side, id) {
  prefs[side] = id; if (side === 'me') prefs.foe = RIVAL[id]; savePrefs(); showPrefs(); ready();
  Promise.all([board('me', prefs.me), board('foe', prefs.foe)]).then(ready).catch(e => { console.error(e); $('go').textContent = '기체를 불러오지 못했습니다. 다시 골라 주세요'; });
}
/* 자유 대전의 지상 공격。選んだ条件で1回分を用意しておき、画面の絵と実際の出撃に同じ物を使う */
const SORTIE = { key: '', S: null, seed: (Math.random() * 1e9) | 0 };
function sortieNow() { const key = [prefs.goal, prefs.me, prefs.pack, prefs.skill, prefs.hour, SORTIE.seed].join(); if (SORTIE.key !== key) { SORTIE.key = key; SORTIE.S = makeSortie(prefs.goal, prefs.me, { us: prefs.pack, skill: prefs.skill, seed: SORTIE.seed, sun: (l => [SUN.x / l, SUN.z / l])(Math.hypot(SUN.x, SUN.z) || 1) }); } return SORTIE.S; }
function launchSortie() {
  if (!world || !craft.me || !craft.foe || craft.me.id !== prefs.me || craft.foe.id !== prefs.foe) return; const S = sortieNow(), w = newFight({ us: S.us, them: 1, me: S.me, foe: prefs.foe, skill: prefs.skill, start: 'front', alt: S.alt, arms: false, assist: prefs.aim > 0, seed: SORTIE.seed, at: S.duty.from.at, duty: S.duty }); w.alt = S.alt; w.sortie = S; SORTIE.seed = (Math.random() * 1e9) | 0; begin(w); say(S.task, INK, 6);
}
const sortieScene = dt => { const S = sortieNow(), r = PAGE.box($('scene')), q = $('facts').parentElement === $('scene') && PAGE.box($('facts')); GROUND.preview({ me: S.me, us: S.us, duty: S.duty }, SORTIE.key, dt, new DOMRect(r.left, r.top, r.width, q && q.height ? Math.max(120, q.top - r.top) : r.height)); };      // 札に隠れない所を真ん中にする
function ready() { const ok = mode !== 'load' && craft.me?.id === prefs.me && craft.foe?.id === prefs.foe; $('go').disabled = $('train').disabled = !ok; $('go').textContent = ok ? '출격' : '기체를 불러오는 중'; }

const ERA = { p51: '1950년', yak9p: '1950년', f86: '1953년', mig15: '1953년', f5e: '1980년대', mig21: '1980년대', f16c: '1990년대', mig29: '1990년대' };
fromTypes(ERA, t => t.when);
const wa = n => n.replace(/(MiG|Yak|Tu|Il|An|La|Su|KF|FA|RB|RC|AIM|PL|[ABCF])-(?=\d)/g, '$1-\u2060');
function showPrefs() {
  const A = AIRCRAFT[prefs.me], B = AIRCRAFT[prefs.foe], same = ERA[A.id] === ERA[B.id];
  for (const [box, p] of [['mine', A], ['theirs', B]]) { for (const b of all(`#${box} button[data-id]`)) b.setAttribute('aria-pressed', b.dataset.id === p.id); fold(box, p.side, true); }
  for (const b of all('.pick button[data-k]')) b.setAttribute('aria-pressed', String(b.dataset.k === 'up' ? upKey() : b.dataset.k === 'thr' ? prefs.thr || (touch ? 'hand' : 'auto') : prefs[b.dataset.k]) === b.dataset.v);
  const land = prefs.goal !== 'air'; $('theirs').hidden = land; for (const [k, on] of [['pack', land], ['size', !land], ['start', !land], ['alt', !land], ['arms', !land]]) { const l = $('l-' + k); l.hidden = l.nextElementSibling.hidden = !on; } $('l-skill').textContent = land ? '대공포화' : '상대 실력'; for (const b of all('#rules button[data-k=skill]')) b.textContent = land ? b.dataset.v === 'vet' ? '정확하게' : '느슨하게' : b.dataset.v === 'vet' ? '베테랑' : '신참';
  const Q = [A, B].map(p => LOADOUT[p.id]), any = Q[0] || Q[1], on = any && prefs.arms;
  for (const b of all('#rules button[data-k=arms]')) { b.disabled = !any; if (!any) b.setAttribute('aria-pressed', b.dataset.v === 'false'); }
  $('armNote').textContent = !any ? '1950년대 초에는 공대공 유도 미사일이 없었습니다.' : !on || (Q[0] && Q[1]) ? '' : `${wa((Q[0] ? B : A).name)}에는 미사일도 플레어도 없습니다.`; if (land) { const L = prefs.goal === 'bridge' ? bombsFor(A.id) : RACKS[A.id] || []; $('armNote').textContent = `${L.map(([k, n]) => `${ORDS[k].name} ${ORDS[k].word} ${n}발`).join(', ')}과 기총으로 공격합니다.`; } $('armNote').hidden = !$('armNote').textContent;
  $('duel').innerHTML = `<span class="plate">${wa(A.name)}</span><span class="sr"> 대 </span><span class="plate foe">${land ? SORTIES[prefs.goal] : wa(B.name)}</span>`; $('when').textContent = land ? { column: '산길을 달아나는 차량 행렬에 낮게 내려가 쏩니다', boats: '바다 위를 달아나는 배들을 가라앉힙니다', guns: '사방에서 쏘아 올리는 대공포 진지를 부숩니다', bridge: '좁은 물목에 놓인 철교에 폭탄을 떨어뜨립니다' }[prefs.goal] : `${same ? ERA[A.id] + ', ' : ''}한산도 상공. ${on ? '미사일과 기총으로' : '기총만으로'} ${prefs.size === '1x1' ? '붙는 1대1 공중전' : `싸우는 ${SIZES[prefs.size].join('대')} 편대전`}`; $('sound').setAttribute('aria-pressed', prefs.loud); $('teamKeys').hidden = noKeys || (land ? prefs.pack < 2 : prefs.size === '1x1'); facts(A, land ? null : B); BOOK.show(); for (const id of ['mine', 'theirs']) centre($(id).lastElementChild);
}
/* 選んだ機体の札。中身は polar.js。選びながら見られるように左の絵の下に重ね、縦長の画面でだけ選択欄の下に置く */
function facts(A, B) {
  const narrow = PAGE.is('(max-width:860px) and (orientation:portrait)'), box = $('facts'), home = narrow ? $('brief') : $('scene'); if (box.parentElement !== home || narrow && box.nextElementSibling !== $('rules')) home.insertBefore(box, narrow ? $('rules') : null); SPEC.card(box, A.id, B?.id || '', { arms: prefs.arms, say: B ? undefined : $('armNote').textContent });
}
/* 選んだ機体が、横に流れる列の中で見える所へ来るようにする */
function centre(box) { const b = box.querySelector('[aria-pressed=true]'); if (b && box.scrollWidth > box.clientWidth + 4) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: 'instant' }); }
for (const id of ['mine', 'theirs', 'mtBay']) { const d = $(id).lastElementChild; new ResizeObserver(() => centre(d)).observe(d); }
$('pairSum').textContent = `편대 기동 ${PAIRS.length}가지`; for (const [id, L] of [['moveList', MOVES], ['pairList', PAIRS]]) $(id).innerHTML = L.map((m, i) => `<li><kbd>${(i + 1) % 10}</kbd><b>${m.name}</b> ${m.use}. ${m.how}</li>`).join('');
$('sound').onclick = () => { wake(); toggleSound(); if (mode === 'fight') cv.focus({ preventScroll: true }); };
$('eye').onclick = () => { toggleView(); cv.focus({ preventScroll: true }); };
$('go').onclick = start; $('again').onclick = start; $('back').onclick = toMenu; $('replay').onclick = openReview; $('hold').onclick = () => paused ? goOn() : pause(true);
const goOn = () => { pause(false); cv.focus({ preventScroll: true }); };
$('goOn').onclick = goOn; $('stop').onclick = e => { if (e.target.id === 'stop') goOn(); }; $('leave').onclick = () => { pause(false); fight?.drill ? quitCase() : toMenu(); }; $('anew').onclick = () => { const d = fight?.drill; d ? launchCase(d.id, d.seed, d.want) : start(); };
addEventListener('resize', () => { RV.base = null; fit(); facts(AIRCRAFT[prefs.me], prefs.goal !== 'air' ? null : AIRCRAFT[prefs.foe]); }); fit(); showPrefs();
{ const pen = matchMedia('(any-pointer: fine)').matches; noKeys = matchMedia('(pointer: coarse)').matches && !pen; for (const p of all('#how .key, #how .keyed, #dzKeys')) p.hidden = noKeys; showPrefs(); for (const p of all('#how .tap')) p.hidden = !(navigator.maxTouchPoints > 0) || (pen && !matchMedia('(pointer: coarse)').matches); }
requestAnimationFrame(tick);
