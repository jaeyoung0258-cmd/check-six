'use strict';
/* ==================================================================
   開始画面:機体選び、条件、設定、性能の比較表
   ================================================================== */
/* 並べる順。小さな絵(thumbs.webp)も同じ順の 4×4 */
const HANGAR = ['p51', 'f86', 'f4e', 'f5e', 'f16c', 'f15k', 'fa50', 'kf21', 'yak9p', 'mig15', 'mig17', 'mig19s', 'mig21', 'mig23', 'su25', 'mig29'], BAY = HANGAR.filter(id => AIRCRAFT[id]);
const thumbAt = id => `background-position:${(HANGAR.indexOf(id) % 4) * 100 / 3}% ${(HANGAR.indexOf(id) >> 2) * 100 / 3}%`;      // 小さな絵の中の場所
const RIVAL = { p51: 'yak9p', f86: 'mig15', f5e: 'mig21', f16c: 'mig29', yak9p: 'p51', mig15: 'f86', mig21: 'f5e', mig29: 'f16c' }; fromTypes(RIVAL, t => AIRCRAFT[t.rival] ? t.rival : AIRCRAFT[t.kin].side === t.craft.side ? RIVAL[t.kin] : t.kin);
const RULES = { size: ['규모', Object.entries(SIZES).map(([k, [a, b]]) => [k, `${a}대${b}`])], skill: ['상대 실력', [['rookie', '신참'], ['vet', '베테랑']]], start: ['시작', [['front', '정면'], ['behind', '내가 뒤에서'], ['ahead', '적이 뒤에서']]], alt: ['고도', [[600, '600m'], [1500, '1,500m'], [3000, '3,000m'], [6000, '6,000m']]], hour: ['시간', Object.entries(HOURS).map(([k, v]) => [k, v[2]])], arms: ['무장', [[true, '미사일과 기총'], [false, '기총만']]] };
const ONOFF = [[true, '켬'], [false, '끔']], SETUP = { view: ['시점', [['out', '뒤에서'], ['pit', '조종석']]], ctl: ['조종', [['auto', '자동 뱅크'], ['direct', '직접 롤']]], up: ['기수 올리기', [[true, '↑'], [false, '↓']]], assist: ['조준 보조', ONOFF], zoom: ['조준 때 확대', ONOFF], hud: ['화면 계기', ONOFF], tips: ['기동 추천', ONOFF], talk: ['무전 음성', ONOFF], tune: ['음악', ONOFF], unit: ['단위', [['km', 'km/h, m'], ['kt', 'kt, ft']]], gfx: ['화질', [['auto', '자동'], ...LEVELS.map((q, i) => [String(i), q.name])]] };
let noKeys = false;                            // キーボードのない端末
const upKey = () => (prefs.ctl === 'direct') === prefs.flip;                                 // 上矢印で機首が上がる設定か

for (const [box, side] of [['mine', 'me'], ['theirs', 'foe']]) $(box).lastElementChild.append(...BAY.map(id => {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.innerHTML = `<i style="${thumbAt(id)}"></i>${AIRCRAFT[id].name.replace('-', '&#8209;')}`;
  b.onclick = () => choose(side, id); return b;
}));
for (const [box, set] of [['rules', RULES], ['setup', SETUP]]) $(box).innerHTML = Object.entries(set).map(([k, [name, list]]) => `<span id="l-${k}">${name}</span><span class="pick" role="group" aria-labelledby="l-${k}">${list.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</span>`).join('');
for (const b of all('.pick button[data-k]')) b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; if (k === 'up') setPref('flip', (prefs.ctl === 'direct') === (v === 'true')); else setPref(k, k === 'alt' ? +v : v === 'true' ? true : v === 'false' ? false : v); };

/* 自分の機体を替えると、相手も同じ時代の機体になる。相手だけを替えればどの組み合わせでも戦える */
function choose(side, id) {
  prefs[side] = id; if (side === 'me') prefs.foe = RIVAL[id]; savePrefs(); showPrefs(); ready();
  Promise.all([board('me', prefs.me), board('foe', prefs.foe)]).then(ready).catch(e => { console.error(e); $('go').textContent = '기체를 불러오지 못했습니다. 다시 골라 주세요'; });
}
function ready() { const ok = mode !== 'load' && craft.me?.id === prefs.me && craft.foe?.id === prefs.foe; $('go').disabled = $('train').disabled = !ok; $('go').textContent = ok ? '출격' : '기체를 불러오는 중'; }

const ERA = { p51: '1950년', yak9p: '1950년', f86: '1953년', mig15: '1953년', f5e: '1980년대', mig21: '1980년대', f16c: '1990년대', mig29: '1990년대' };
fromTypes(ERA, t => t.when);
const wa = n => n.replace(/(MiG|Yak|Tu|Il|An|La|Su|KF|FA|RB|RC|AIM|[BCF])-(?=\d)/g, '$1-\u2060');
function showPrefs() {
  const A = AIRCRAFT[prefs.me], B = AIRCRAFT[prefs.foe], same = ERA[A.id] === ERA[B.id];
  for (const b of all('#mine button')) b.setAttribute('aria-pressed', b.dataset.id === prefs.me); for (const b of all('#theirs button')) b.setAttribute('aria-pressed', b.dataset.id === prefs.foe);
  for (const b of all('.pick button[data-k]')) b.setAttribute('aria-pressed', String(b.dataset.k === 'up' ? upKey() : prefs[b.dataset.k]) === b.dataset.v);
  const Q = [A, B].map(p => LOADOUT[p.id]), any = Q[0] || Q[1], on = any && prefs.arms;
  for (const b of all('#rules button[data-k=arms]')) { b.disabled = !any; if (!any) b.setAttribute('aria-pressed', b.dataset.v === 'false'); }
  $('armNote').textContent = !any ? '1950년대 초에는 공대공 유도 미사일이 없었습니다.' : !on || (Q[0] && Q[1]) ? '' : `${wa((Q[0] ? B : A).name)}에는 미사일도 플레어도 없습니다.`; $('armNote').hidden = !$('armNote').textContent;
  $('duel').innerHTML = `<span class="plate">${wa(A.name)}</span><span class="sr"> 대 </span><span class="plate foe">${wa(B.name)}</span>`; $('when').textContent = `${same ? ERA[A.id] + ', ' : ''}한산도 상공. ${on ? '미사일과 기총으로' : '기총만으로'} ${prefs.size === '1x1' ? '붙는 1대1 공중전' : `싸우는 ${SIZES[prefs.size].join('대')} 편대전`}`; $('sound').setAttribute('aria-pressed', prefs.loud); $('teamKeys').hidden = noKeys || prefs.size === '1x1'; facts(A, B);
}
/* 比較表。左の数字はゲームの飛行モデルで計算した値、括弧は公表値 */
let factsFor = '';
function facts(A, B) {
  const key = A.id + B.id + prefs.arms; if (factsFor === key) return; factsFor = key; const N = v => Math.round(v).toLocaleString('en-US');
  const top = (p, h) => Math.min(perfAt(p, h, 2).vmax, p.vne * 1.01 / 3.6 / Math.sqrt(density(h) / 1.225)) * 3.6, low = [A, B].map(p => perfAt(p, 0, 2)), mid = [A, B].map(p => perfAt(p, 3000, 2)), P = [A, B], cell = (v, real, unit, at) => `${v}${unit}${real ? ` <small>(${real}${at ? ', ' + at : ''})</small>` : ''}`;
  const row = (name, val, show, more = 1) => { const v = P.map(val), w = v[0] === v[1] ? 0 : (v[0] > v[1]) === (more > 0) ? 1 : 2; return `<tr><td>${name}</td>${P.map((p, i) => `<td${w === i + 1 ? ' class="up"' : ''}>${show(v[i], p, i)}</td>`).join('')}</tr>`; };
  $('facts').innerHTML = `<table><thead><tr><th>게임에서 잰 값 (공표값)</th><th>${wa(A.name)}</th><th>${wa(B.name)}</th></tr></thead><tbody>`
    + row('해면 최고속도', p => top(p, 0), (v, p) => cell(N(v), p.spec.해면 && N(p.spec.해면), 'km/h')) + row('고공 최고속도', p => top(p, p.spec.최고[1]), (v, p) => cell(N(v), N(p.spec.최고[0]), 'km/h', (p.spec.최고[1] / 1000).toFixed(1).replace('.0', '') + 'km'))
    + row('해면 상승률', p => low[P.indexOf(p)].roc, (v, p) => cell(v < 100 ? v.toFixed(1) : N(v), p.spec.상승, 'm/s')) + row('지속 선회율, 3,000m', p => mid[P.indexOf(p)].ws, v => `${(v / DEG).toFixed(1)}°/초`)
    + row('실속 속도', p => low[P.indexOf(p)].stall, v => `${N(v * 3.6)}km/h`, -1) + `<tr><td>무장</td>${P.map(p => `<td style="white-space:normal;font-family:inherit">${p.spec.무장}, ${N(p.spec.탄약)}발${prefs.arms && LOADOUT[p.id] ? `<br>${MISSILES[LOADOUT[p.id].kind].name} ${LOADOUT[p.id].n}발, 플레어 ${LOADOUT[p.id].flares}개` : ''}</td>`).join('')}</tr></tbody></table>`;
  // 左の絵の幅が足りない時は、表を選択欄の下に置く
  const narrow = matchMedia('(max-width:860px) and (orientation:portrait)').matches || $('scene').clientWidth < 470 || innerHeight < 480; if (narrow) $('brief').insertBefore($('facts'), $('brief').lastElementChild); else $('scene').append($('facts'));
}
$('pairSum').textContent = `편대 기동 ${PAIRS.length}가지`; for (const [id, L] of [['moveList', MOVES], ['pairList', PAIRS]]) $(id).innerHTML = L.map((m, i) => `<li><kbd>${i + 1}</kbd><b>${m.name}</b> ${m.use}. ${m.how}</li>`).join('');
$('sound').onclick = () => { wake(); toggleSound(); if (mode === 'fight') cv.focus({ preventScroll: true }); };
$('eye').onclick = () => { toggleView(); cv.focus({ preventScroll: true }); };
$('go').onclick = start; $('again').onclick = start; $('back').onclick = toMenu; $('replay').onclick = openReview; $('hold').onclick = () => paused ? goOn() : pause(true);
const goOn = () => { pause(false); cv.focus({ preventScroll: true }); };
$('goOn').onclick = goOn; $('stop').onclick = e => { if (e.target.id === 'stop') goOn(); }; $('leave').onclick = () => { pause(false); fight?.drill ? quitCase() : toMenu(); }; $('anew').onclick = () => { const d = fight?.drill; d ? launchCase(d.id, d.seed, d.want) : start(); };
addEventListener('resize', () => { RV.base = null; factsFor = ''; fit(); facts(AIRCRAFT[prefs.me], AIRCRAFT[prefs.foe]); }); fit(); showPrefs();
{ const pen = matchMedia('(any-pointer: fine)').matches; noKeys = matchMedia('(pointer: coarse)').matches && !pen; for (const p of all('#how .key, #dzKeys')) p.hidden = noKeys; showPrefs(); for (const p of all('#how .tap')) p.hidden = !(navigator.maxTouchPoints > 0) || (pen && !matchMedia('(pointer: coarse)').matches); }
requestAnimationFrame(tick);
