'use strict';
/* ==================================================================
   機動訓練の画面。状況を選ぶと、2機の始まりの姿勢と勧める機動の経路が3Dの図に出る
   同じ姿勢から自分で飛び、決めた秒数が過ぎたら、目標を果たせたかを見て経路を比べる
   勧める順番は drilltab.js の数字で決まる。相手の腕ごとの、目標を果たした割合と最後まで戦った時の勝率
   ================================================================== */
const TR = { open: false, kind: 'solo', last: { solo: 'guns', pair: 'twing' }, id: 'guns', pick: '', run: null, ghost: null, mine: null, seen: {}, T: 0, end: 12, play: true, rest: 0, wait: 1, yaw: 0, side: 0, turn: 0, was: '', pitch: .62, zoom: 1, mid: null, size: 900, mid1: [0, 0, 0], size1: 900, base: 3000, log: { rookie: {}, vet: {} } };
const INKS = { me: [1.5, 1.5, 1.5], foe: [2.1, .30, .12], best: [2.0, 1.12, .10], other: [.62, 1.45, 1.75], mate: [.20, .95, 2.05] }, inkOf = k => mul(INKS[k], 1 / EXPO[prefs.hour]), RANK = { rookie: '신참', vet: '베테랑' };
try { const d = JSON.parse(localStorage.getItem('dogfight-drill') || '{}'); for (const k of ['rookie', 'vet']) if (d[k]) Object.assign(TR.log[k], d[k]); } catch {}
const saveLog = () => { try { localStorage.setItem('dogfight-drill', JSON.stringify(TR.log)); } catch {} };
const mark = (id, skill) => TR.log[skill][prefs.me + '.' + id] || 0;                          // 0 = まだ, 1 = 果たした, 2 = 上出来
const nameOf = m => m ? MOVE[m].name : TR.kind === 'pair' ? '각자 싸우기' : '기동 없이', shortOf = m => m ? MOVE[m].short : TR.kind === 'pair' ? '각자 싸우기' : '기동 없이', keyOf = m => !m ? 0 : TR.kind === 'pair' && !MOVE[m].pair ? '' : MOVE[m].key;
/* 一人の訓練と編隊の訓練。一覧も番号も別にする */
const inKind = d => !!d.pair === (TR.kind === 'pair'), casesOf = () => DRILLS.filter(inKind), setOf = () => TR.kind === 'pair' ? PAIRS : MOVES;

/* 表を読む。目標と勝率の平均が高い順(編隊の表は撃墜の欄の試行が少ないので、目標を重く見る)。勧めるのは機動のうち最も高い物。差が3点以内なら教本の機動を取り、機動なしの方がはっきり良い時だけ「기동 없이」 */
function rankCase(id, skill) {
  const R = DRILL_TAB[prefs.me + ':' + prefs.foe]?.[id]?.[skill]; if (!R) return [];
  return ['', ...DRILL[id].try].map((m, i) => R[i] ? { m, ok: R[i][0], great: R[i][1], win: R[i][2], seed: R[i][3], v: DRILL[id].pair ? R[i][0] * .8 + R[i][2] * .2 : (R[i][0] + R[i][2]) / 2 } : { m, no: 1, v: -1 }).sort((a, b) => b.v - a.v);
}
function bestMove(id, skill) { const L = rankCase(id, skill), book = L.find(r => r.m === DRILL[id].book), one = L.find(r => r.m && !r.no), top = one && book && !book.no && book.v >= one.v - 3 ? book : one, bare = L.find(r => !r.m); return !top ? DRILL[id].book : bare && bare.v > top.v + 10 ? '' : top.m; }
const shown = id => !prefs.hide || TR.seen[prefs.me + prefs.skill + id];                                 // 答えを見せてよいか

/* なぜその機動か。状況の目標ごと */
const WHY_MOVE = {
  escape: { '': '[방향키로|왼쪽을 밀어] 적 쪽으로 돌며 버팁니다.', break: '가장 세게 꺾어, 적의 기수가 따라올 수 없는 각도를 만듭니다. 조준이 벗어나면 바로 풀어 속도를 되찾으세요.', barrel: '나선을 그리면 앞으로 가는 거리가 줄어, 빠른 적이 나를 지나쳐 앞으로 나갑니다.', scissors: '속도를 줄이며 번갈아 꺾으면, 더 빠른 적은 뒤에 머물지 못하고 앞으로 나갑니다.', spiral: '깊이 내려가며 돌면 속도가 지켜지고, 적은 쏠 각도를 잡기 어렵습니다.', splits: '뒤집어 아래로 빠지면 조준에서 한 번에 벗어나고, 높이가 속도로 바뀝니다.', extend: '힘을 풀고 내려가며 가속해 거리를 벌립니다. 이미 기총 거리 안이면 표적이 될 뿐입니다.' },
  shoot: { '': '감속하며 적의 앞을 겨누고 계속 따라 돕니다.', hiyo: '남는 속도를 높이로 바꿔 앞지르지 않고, 위에서 적의 뒤로 내려옵니다.', loyo: '원 안쪽 아래로 질러가 속도를 얻고, 밑에서 당겨 올려 각도를 줄입니다.', break: '낼 수 있는 최대 G로 계속 돌아 각도를 줄입니다. 속도를 많이 잃습니다.', barrel: '크게 구르며 거리를 줄이는 방법인데, 도는 적을 놓치기 쉽습니다.', extend: '가속하며 멀어집니다. 뒤를 잡고 있던 이점을 버리게 됩니다.', scissors: '' },
  lead: { '': '[방향키로|왼쪽을 밀어] 적 쪽으로 돌아섭니다.', immel: '남는 속도를 높이로 바꾸며 되돌아섭니다. 위에서 적을 내려다보게 됩니다.', splits: '아래로 반 바퀴 돌아 방향을 뒤집습니다. 느려도 당길 속도가 생깁니다.', break: '수평으로 가장 세게 돕니다. 빨리 돌아서지만 속도를 많이 잃습니다.', spiral: '내려가며 돌아 선회 속도를 지킵니다.', extend: '그대로 가속해 멀어집니다. 다음 만남까지 시간을 법니다.' },
  speed: { '': '완만하게 돌며 속도가 붙기를 기다립니다.', extend: 'G를 풀고 살짝 내려가면 항력이 줄어 가장 빨리 가속합니다.', splits: '뒤집어 내려가며 높이를 속도로 바꿉니다. 방향도 뒤집힙니다.', spiral: '내려가며 돌지만, 도는 동안에는 속도가 잘 붙지 않습니다.', break: '없는 속도를 더 잃습니다.' },
  dodge: { '': '경고를 보고 나서 손으로 피합니다.', break: '미사일 쪽으로 꺾으면 미사일이 따라 돌아야 할 각도가 가장 커집니다. 플레어를 함께 뿌리세요.', barrel: '방향이 계속 바뀌어 미사일의 유도가 늦어집니다. 플레어를 함께 뿌리세요.', spiral: '추력을 줄이고 내려가며 돌아 배기열을 감춥니다. 플레어를 함께 뿌리세요.', splits: '아래로 빠르게 꺾여 내려갑니다. 플레어를 함께 뿌리세요.', extend: '곧게 달아나면 미사일이 가장 맞히기 쉽습니다.' }
};
const WHO = {
  escape: { rookie: '신참은 속도를 살피지 않고 달려들어 잘 지나치고, 옆과 뒤로 빠진 적을 자주 놓칩니다.', vet: '베테랑은 멀리서도 맞히고 빠져나갈 쪽을 미리 읽습니다. 더 일찍 시작해야 합니다.' },
  shoot: { rookie: '신참은 쫓기면 한쪽으로 계속 돌기만 합니다.', vet: '베테랑은 도중에 선회를 풀거나 방향을 바꿉니다. 속도와 높이를 남겨 두세요.' },
  lead: { rookie: '신참은 지나치자마자 곧바로 나를 향해 돕니다.', vet: '베테랑은 자기 기체에 유리한 쪽을 골라, 돌아서거나 멀어졌다가 다시 옵니다.' },
  speed: { rookie: '신참은 바로 나를 향해 돌아옵니다.', vet: '베테랑은 내가 느린 것을 노려 바로 들어옵니다.' },
  dodge: { rookie: '신참은 미사일을 쏜 뒤에도 곧장 따라옵니다.', vet: '베테랑은 미사일을 피하느라 느려진 나를 기총으로 노립니다.' }
};
const RESULT = { kill: '적을 떨어뜨렸습니다', turned: '적의 뒤를 잡았습니다', free: '조준에서 벗어났습니다', chased: '아직 뒤를 잡혀 있습니다', hurt: '맞았습니다', shot: '격추됐습니다', ground: '지면에 부딪혔습니다', hit: '맞혔습니다', aimed: '조준을 잡았습니다', kept: '뒤를 지켰습니다', wide: '각도를 좁히지 못했습니다', lost: '적이 먼저 뒤를 잡았습니다', ahead: '적보다 먼저 돌아섰습니다', even: '서로 비슷하게 돌아섰습니다', fast: '싸울 속도를 되찾았습니다', sluggish: '아직 속도가 모자랍니다', mslhit: '미사일에 맞았습니다', flared: '미사일이 플레어를 쫓아갔습니다', dodged: '미사일을 피했습니다', still: '아직은 맞지 않았습니다' };

/* ---------- 出入り ---------- */
const caseOf = seed => ({ me: prefs.me, foe: prefs.foe, skill: prefs.skill, seed, at: PLACES[0], assist: prefs.aim > 0 });
function openDrill() {                        // 訓練は同じ時代の相手と行う
  if (mode !== 'menu' || !world) return; const b = $('train'); b.disabled = true; if (prefs.foe !== RIVAL[prefs.me]) { TR.foe0 = prefs.foe; prefs.foe = RIVAL[prefs.me]; savePrefs(); showPrefs(); ready(); }
  Promise.all([board('me', prefs.me), board('foe', prefs.foe)]).then(() => { ready(); if (mode === 'menu') { TR.mine = null; if (!drillFits(DRILL[TR.id], prefs.foe)) TR.id = casesOf()[0].id; TR.fresh = true; showBoard(); showCase(TR.id); $('dzGo').focus({ preventScroll: true }); } }).catch(e => { console.error(e); ready(); });
}
/* 訓練のために替えた相手を、開始画面へ戻る時に元へ戻す */
function giveBack() { const f = TR.foe0; if (!f) return; TR.foe0 = null; prefs.foe = f; savePrefs(); showPrefs(); board('foe', f).then(ready).catch(e => console.error(e)); }
function showBoard() {
  mode = 'drill'; TR.open = true; paused = false; fleet(TR.kind === 'pair' ? [2, 1] : [1, 1]); document.body.classList.remove('menu', 'cine'); document.body.classList.add('review'); for (const id of ['cover', 'menu', 'end', 'pad', 'hold', 'eye', 'stop', 'quit', 'redo', 'demo']) $(id).hidden = true; $('drill').hidden = false; bits = []; flash = 0; note = null; openMoves(false); openOrders(false); hint = { id: '', kase: '', t: 0, since: 0, jobs: null }; showHint(); sweepBirds(); sweepBirds(); mixSound();
}
function leaveBoard() {
  if (!TR.open) return; TR.open = false; document.body.classList.remove('review'); $('drill').hidden = $('demo').hidden = true; post.hole.w = 0; for (const s in craft) if (craft[s]) craft[s].root.scale.setScalar(1); for (const s of SIDES) if (craft[s]) craft[s].root.visible = true; bits = []; sweepBirds(); sweepBirds();
}

/* ---------- 状況を見せる ---------- */
function showCase(id, move) {
  TR.id = id; TR.mine = null; const open = shown(id), best = bestMove(id, prefs.skill), m = TR.pick = move ?? (open ? best : ''), seed = demoSeed(id, m);
  let r = mockDrill(id, m, caseOf(seed), EXPERT); if (r.no) { TR.pick = ''; r = mockDrill(id, '', caseOf(seed), EXPERT); } r.seed = seed; r.blank = !open && move === undefined; TR.run = r; TR.ghost = null; useRun(r); TR.wait = 1.1; TR.play = !r.blank; showPlay(); listCases(); reveal(move === undefined);
}
function useRun(r) {                          // 記録 r を図に使う
  const w = fight = r.w; know = w.know; TR.T = 0; TR.end = Math.max(1, Math.min((w.tape.me.length - 2) * TAPE, w.drill.D.T)); TR.base = w.tape.me[0][1]; for (const s of sides()) { const o = planeOf(s); setSeat(craft[s], false); RV.o[s] = { type: o.type, p: o.p, fit: { engine: 1 }, side: s }; }
  // 全機の経路が入る球
  const n = r.blank ? 1 : 1e9, P = [...sides().flatMap(s => w.tape[s].slice(0, n)), ...(TR.ghost ? TR.ghost.w.tape.me : [])], lo = [0, 1, 2].map(i => Math.min(...P.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...P.map(p => p[i]))); TR.mid1 = mul(add(lo, hi), .5); TR.size1 = Math.max(260, ...P.map(p => len(sub(p, TR.mid1)))) + 60;
  if (TR.was !== w.drill.id) { TR.was = w.drill.id; TR.yaw = 0; TR.turn = bestSide(P); if (!TR.mid) TR.side = TR.turn; }
  if (!TR.mid) { TR.mid = TR.mid1; TR.size = TR.size1; } $('dzSeek').max = TR.end; stirCase();
}
/* 経路がいちばん広がって見える向き。宙返りを真横に近い所から、旋回を後ろの上から見ることになる */
function bestSide(P) {
  let best = 0, top = -1; const c = Math.cos(TR.pitch), s = Math.sin(TR.pitch), step = Math.max(1, Math.floor(P.length / 90)); for (let k = -7; k <= 7; k++) {
    const a = k * .15, X = [Math.cos(a), 0, -Math.sin(a)], Y = [-Math.sin(a) * s, c, -Math.cos(a) * s]; let n = 0, mx = 0, my = 0, xx = 0, yy = 0, xy = 0; for (let i = 0; i < P.length; i += step) { const x = dot(P[i], X), y = dot(P[i], Y); n++; mx += x; my += y; xx += x * x; yy += y * y; xy += x * y; }
    mx /= n; my /= n; const area = Math.sqrt(Math.max(0, (xx / n - mx * mx) * (yy / n - my * my) - (xy / n - mx * my) ** 2)) * (1 - .035 * Math.abs(k)); if (area > top) { top = area; best = a; }
  } return best;
}
const reveal = on => { const li = $('dzList').querySelector('.on'), p = $('dzNotes').firstElementChild; if (TR.fresh) { p.scrollTop = 0; TR.fresh = false; return; } if (!on || !li) return; const a = PAGE.box(li), b = PAGE.box(p); if (a.top < b.top + 6 || a.bottom > b.bottom) p.scrollBy({ top: Math.min(a.top - b.top - 8, Math.max(0, a.bottom - b.bottom + 8)), behavior: calm.matches ? 'auto' : 'smooth' }); };
const stirCase = () => { TR.rest = note ? 2.6 : .8; dirty = true; };
function drillScene(dt) {
  if (note && (note.t -= dt) < 0) note = null; const T0 = TR.T; if (TR.play) { if (TR.wait > 0) { TR.wait -= dt; if (TR.wait <= 0 && TR.T >= TR.end) { TR.T = 0; TR.wait = .9; bits = []; } } else { TR.T += dt; if (TR.T >= TR.end) { TR.T = TR.end; TR.wait = 1.8; } } } const T = TR.T, step = T > T0 ? T - T0 : 0, w = fight;
  for (const s of sides()) pose(s, T, dt); drillCamera(dt); growPlanes(few ? 42 : 58); world.update(camera, dt); light(add(seen.me.pos, [0, 9000, 0])); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd;
  if (!TR.run.blank) { ladder(w.tape.foe, T, inkOf('foe'), 1); if (w.team) for (const o of w.us) if (o !== w.me) ladder(w.tape[o.slot], T, inkOf('mate'), .9); if (TR.ghost) ladder(TR.ghost.w.tape.me, -1, inkOf('best'), .75); ladder(w.tape.me, T, inkOf(TR.mine ? 'me' : TR.pick === bestMove(TR.id, prefs.skill) ? 'best' : 'other'), 1); }
  for (const s of sides()) { const o = RV.o[s], v = seen[s]; if (!o.sunk) { jets(o, v, o.alive ? o.thr : 0, RV.k[s]); if (step > 0) smokeFrom(o, v, step); fx.streak(v.pos, [v.pos[0], Math.max(0, groundAt(v.pos[0], v.pos[2])), v.pos[2]], len(sub(v.pos, view.pos)) * .0006, 2, toneOf(s, T), .22); } }
  playShots(T0, T, step); fx.end(); if (document.activeElement !== $('dzSeek') || TR.play) { $('dzSeek').value = T; fillOf($('dzSeek')); } $('dzTime').textContent = `${T.toFixed(1)}초`;
}
/* 経路を、翼端を結ぶはしごで描く。横木は1秒ごとで、傾きがそのまま機体の傾き。縦の細い線は始めた高度からの差 */
function ladder(R, T, col, gain) {
  const n = Math.min(R.length, Math.ceil(TR.end / TAPE) + 1), now = T / TAPE; let a = null, b = null; for (let i = 0; i < n; i += 2) {
    const p = R[i], P = [p[0], p[1], p[2]], far = len(sub(P, view.pos)), side = cross([p[3], p[4], p[5]], [p[6], p[7], p[8]]), hw = far * .0095, l = mad(P, side, -hw), r = mad(P, side, hw), k = gain * (T < 0 ? .8 : i <= now ? 1 : .50), wd = far * (T >= 0 && i <= now ? .0019 : .0014);
    if (a) { fx.streak(a, l, wd, 3, col, k); fx.streak(b, r, wd, 3, col, k); } if (i % 20 === 0) { fx.streak(l, r, wd, 3, col, k); if (Math.abs(P[1] - TR.base) > far * .02) fx.streak(P, [P[0], TR.base, P[2]], far * .0005, 3, col, k * .28); } a = l; b = r; if (p[13] & 8) break;
  }
}
function drillCamera(dt) {
  const box = PAGE.box($('dzView')), k = 1 - Math.exp(-dt * 3.2); CX = box.left + box.width / 2; CY = box.top + box.height / 2; cam.pit = 0; view.shake = 0; TR.mid = add(mul(TR.mid, 1 - k), mul(TR.mid1, k)); TR.size += (TR.size1 - TR.size) * k; TR.side += (TR.turn - TR.side) * k;
  const fov = 44, F = H / 2 / Math.tan(fov * PI / 360), yaw = TR.side + TR.yaw + (calm.matches ? 0 : .10 * Math.sin(clock * .23)), c = Math.cos(TR.pitch), d = TR.size * (F / (Math.min(box.width, box.height * 1.25) * .46) + .25) * TR.zoom, p = add(TR.mid, mul([Math.sin(yaw) * c, Math.sin(TR.pitch), Math.cos(yaw) * c], d)), low = groundAt(p[0], p[2]) + 14; if (p[1] < low) p[1] = low;
  view.fov = fov; view.f = norm(sub(TR.mid, p)); view.u = UP; aimCamera(p, view.f, UP, fov, true); post.hole.set(TR.mid[0], TR.mid[1], TR.mid[2], TR.size * 1.15);
}
function labelCase() {
  const w = fight, box = PAGE.box($('dzView')); labelReview(box, TR.T); const e = w.events.find(e => e.k === 'move' && e.by === 'me' && TR.T >= e.t - .05 && TR.T <= e.t1), small = box.width < 560, y = box.top + (small ? 16 : 26);
  if (note) text(note.s, CX, y, small ? 14 : 17, { f: KR, c: note.c }); else if (TR.run.blank) text('어떤 기동을 쓰겠습니까', CX, y, small ? 15 : 19, { f: KR, c: GOLD }); else if (e) text(MOVE[e.id].name, CX, y, small ? 16 : 20, { f: KR, c: GOLD }); else if (TR.T >= TR.end - .05) { const r = TR.mine?.res || TR.run.res; if (r) text(RESULT[r.why], CX, y, small ? 16 : 20, { f: KR, c: r.ok ? '#b9f5c9' : '#ffb3bb' }); }
}

/* ---------- 一覧と説明 ---------- */
const pct = v => `${Math.round(v)}%`, fig = id => { const d = fight.drill.from, foe = fight.tape.foe[0], me = fight.tape.me[0]; return `적은 ${U.dist(d.r)} ${d.off > 1.9 ? '뒤' : d.off > 1.1 ? '옆' : '앞'}, 속도 ${U.spd(foe[9], foe[1])}. 나는 ${U.spd(me[9], me[1])}, 고도 ${U.alt(me[1])}.`; };
function listCases() {
  const skill = prefs.skill, other = skill === 'vet' ? 'rookie' : 'vet', chip = (id, k) => { const m = bestMove(id, k), r = rankCase(id, k).find(r => r.m === m); return `<span${k === skill ? ' class="on"' : ''}>${RANK[k]} <b>${m ? `[${keyOf(m)} |]` : ''}${shortOf(m)}</b>${r ? ` ${pct(r.ok)}` : ''}</span>`; }, done = casesOf().filter(d => mark(d.id, skill)).length, able = casesOf().filter(d => drillFits(d, prefs.foe));
  $('dzWho').textContent = `${wa(AIRCRAFT[prefs.me].name)} 대 ${wa(AIRCRAFT[prefs.foe].name)}${done ? `. ${RANK[skill]} 상대로 ${able.length}개 가운데 ${done}개 성공` : ''}${TR.foe0 ? '. 훈련은 같은 시대의 상대와 합니다' : ''}`;
  $('dzKeyMate').hidden = TR.kind !== 'pair'; for (const b of all('#dzKind button')) b.setAttribute('aria-pressed', b.dataset.v === TR.kind); $('dzNote').textContent = NOTES[TR.kind]; $('dzList').innerHTML = casesOf().map(d => { const no = !drillFits(d, prefs.foe), on = d.id === TR.id, s = mark(d.id, skill); return `<li${on ? ' class="on"' : ''}><button type="button" data-id="${d.id}" ${no ? 'disabled' : ''} aria-expanded="${on}"><i class="${s ? 'ok' : ''}">${s ? '✓' : d.no}</i><span><b>${d.name}</b>${no ? '<em>이 시대 기체에는 미사일이 없습니다</em>' : `<em>${shown(d.id) ? chip(d.id, 'rookie') + chip(d.id, 'vet') : '추천은 해 본 뒤에 나옵니다'}</em>`}</span></button>${on ? detail(d) : ''}</li>`; }).join('');
  for (const b of all('#dzList button[data-id]')) b.onclick = () => showCase(b.dataset.id); for (const b of all('#dzList button[data-m]')) b.onclick = () => showCase(TR.id, b.dataset.m);
  const R = !!TR.mine; $('dzCard').hidden = !R; const had = !!DM.seen[demoKeyOf(TR.id, R ? TR.want ?? bestMove(TR.id, skill) : TR.pick)], open = shown(TR.id) && !TR.run.blank; $('dzGo').textContent = R ? '다시 해 보기' : !open || had ? '이 상황에서 해 보기' : '시범 보고 해 보기'; $('dzNext').hidden = !R; $('dzDemo').hidden = !open || !(R || had);
}
function detail(d) {
  const L = rankCase(d.id, prefs.skill), best = bestMove(d.id, prefs.skill), open = shown(d.id), W1 = WHY_MOVE[d.goal], top = L.find(r => r.m === best), bare = L.find(r => !r.m), cur = TR.mine ? null : TR.pick, r = cur !== null && cur !== best ? L.find(r => r.m === cur) : null;
  let s = `<div class="case"><p>${d.see} ${d.pair ? figPair() : fig(d.id)}</p><p class="goal">${d.T}초 안에 ${DRILL_GOAL[d.goal]}</p>`; if (!open) return s + '</div>';
  const rival = top && [...L].filter(r => !r.no && r.m !== best && r.win >= top.win + 12).sort((a, b) => b.win - a.win)[0];
  const near = L.filter(r => r.m && r.m !== best && !r.no && top && r.v > top.v - 6).map(r => r.m), say = r ? `<b>${nameOf(cur)}</b> ${W1[cur] || ''}` : `<b>${best || d.pair ? `추천: ${nameOf(best)}` : '추천: 기동을 부르지 않고 직접 조종'}</b> ${W1[best] || ''} ${WHO[d.goal][prefs.skill]}${near.length ? ` ${near.map(nameOf).join(', ')}도 비슷하게 통합니다.` : best && bare && bare.v > top.v - 6 ? d.pair ? ' 각자 싸워도 결과는 비슷합니다.' : ' 직접 돌아도 결과는 비슷합니다.' : ''}${rival ? ` 다만 ${d.pair ? '격추까지 이어진 비율은' : '끝까지 싸운 승률은'} ${nameOf(rival.m)}(${pct(rival.win)}) 쪽이 더 높습니다.` : ''}${top && Math.max(top.v, bare?.v || 0) < 25 ? ' 다만 이 자세에서는 무엇을 해도 어렵습니다. 여기까지 몰리지 않는 것이 먼저입니다.' : ''}`;
  s += `<p>${say}</p><p class="gap">${skillGap(d.id)}</p><div class="cols"><span>기동</span><span>목표 달성</span><span>${d.pair ? '격추' : '승률'}</span></div>`;
  s += L.map(r => `<button type="button" data-m="${r.m}" class="mv${r.m === best ? ' best' : ''}" ${r.no ? 'disabled' : ''} aria-pressed="${r.m === cur}"><kbd>${keyOf(r.m)}</kbd><b>${nameOf(r.m)}</b>${r.no ? '<em>높이나 속도가 모자라 할 수 없음</em>' : `<i><u style="width:${r.ok}%"></u></i><span>${pct(r.ok)}</span><span>${pct(r.win)}</span>`}</button>`).join('');
  return s + '</div>';
}
/* 相手の腕で何が変わるか。表の数字だけから言う */
function skillGap(id) {
  const [a, b] = ['rookie', 'vet'].map(k => { const m = bestMove(id, k), r = rankCase(id, k).find(r => r.m === m); return r && !r.no ? { m, ok: Math.round(r.ok), n: m || DRILL[id].pair ? nameOf(m) : '직접 조종' } : null; }); if (!a || !b) return '';
  if (a.m !== b.m) return `신참에게는 ${a.n}(${a.ok}%)${iga(a.n)}, 베테랑에게는 ${b.n}(${b.ok}%)${iga(b.n)} 더 잘 통합니다.`;
  return Math.abs(a.ok - b.ok) >= 12 ? `추천은 같지만 목표 달성은 신참에게 ${a.ok}%, 베테랑에게 ${b.ok}%입니다.` : '신참과 베테랑 모두에게 같은 기동이 통합니다.';
}
/* 飛んだ結果。始めと終わり、勧める機動で飛んだ時の値を並べる */
function showResult() {
  if (fight.team) return showPairResult();
  const M = TR.mine, r = M.res, w = M.w, d = w.drill.D, best = bestMove(d.id, w.skill), L = rankCase(d.id, w.skill), g = TR.ghost, a = w.tape.me[0], b = w.tape.me[Math.min(w.tape.me.length - 1, Math.round(TR.end / TAPE))], gap = (q, i) => len(sub(q.tape.me[i], q.tape.foe[i]));
  const i1 = Math.min(w.tape.me.length, w.tape.foe.length) - 1, g1 = g ? Math.min(g.w.tape.me.length, g.w.tape.foe.length) - 1 : 0, gb = g?.w.tape.me[g1], rate = m => { const q = L.find(x => x.m === m); return q && !q.no ? pct(q.ok) : null; }, used = M.used[0], row = (k, x, y, z) => `<tr><td>${k}</td><td>${x}</td><td>${y}</td>${g ? `<td>${z}</td>` : ''}</tr>`;
  $('dzHead').textContent = r.ok ? r.great ? '아주 잘했습니다' : '성공' : '실패'; $('dzHead').className = r.ok ? 'ok' : 'no';
  const said = `${RESULT[r.why]}${r.why === 'hurt' ? `(${pct(r.hurt)})` : ''}.`, how = best ? `추천은 [${keyOf(best)}번 |]${nameOf(best)}${rate(best) ? `(모의비행 목표 달성 ${rate(best)})` : ''}입니다.` : `추천은 기동을 부르지 않고 직접 조종하는 것입니다${rate('') ? `(모의비행 목표 달성 ${rate('')})` : ''}.`;
  const cmp = !used ? best ? ` 기동을 쓰지 않았습니다. ${how}` : ' 추천대로 직접 조종했습니다.' : used === best ? ` 추천대로 ${nameOf(best)}${josa(nameOf(best))} 썼습니다.${rate(best) ? ` 모의비행에서는 ${rate(best)}가 목표를 이뤘습니다.` : ''}` : ` ${nameOf(used)}의 모의비행 목표 달성은 ${rate(used) || '재지 않았습니다'}${rate(used) ? '입니다' : ''}. ${how}`;
  // 失敗の理由が操縦の抜けにある時は、それも伝える
  const flares = w.events.some(e => e.k === 'flare' && e.by === 'me'), tip = r.ok ? '' : d.arms && !flares ? ` 플레어를 쓰지 않았습니다. ${touch ? '플레어 버튼을' : 'G를'} 함께 누르세요.` : used && (w.drill.hands || 0) < .8 ? ` 기동이 끝난 뒤에는 그대로 날았습니다. 이어서 ${touch ? '왼쪽을 밀어' : '방향키로'} 적 쪽으로 계속 도세요.` : '';
  $('dzSay').textContent = said + cmp + tip;
  $('dzRows').innerHTML = `<tr><th></th><th>시작</th><th>끝</th>${g ? `<th>${shortOf(g.move)} 시범</th>` : ''}</tr>` + row('거리', U.dist(gap(w, 0)), w.foe.alive ? U.dist(gap(w, i1)) : '격추', g ? U.dist(gap(g.w, g1)) : '') + row('속도', U.spd(a[9], a[1]), U.spd(b[9], b[1]), g ? U.spd(gb[9], gb[1]) : '') + row('고도', U.alt(a[1]), U.alt(b[1]), g ? U.alt(gb[1]) : '') + row('받은 피해', '', pct(Math.min(100, r.hurt)), g ? pct(Math.min(100, g.res.hurt)) : '');
}
const closed = s => { const c = s.charCodeAt(s.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : false; }, josa = s => closed(s) ? '을' : '를', iga = s => closed(s) ? '이' : '가';

/* ---------- 自分で飛ぶ ---------- */
/* この機動の見本をまだ見ていなければ先に見せ、同じ場面から始める */
function flyCase() {
  const id = TR.id, R = TR.mine, m = R ? TR.want : TR.pick; if (R) return launchCase(id, TR.run.seed, m); if (TR.run.blank) return launchCase(id, TR.run.seed); if (!DM.seen[demoKeyOf(id, m)] && openDemo(id, m)) return; launchCase(id, demoSeed(id, m), m);
}
function launchCase(id, seed, want) {           // want: 光らせておく機動。答えを隠している時は undefined
  const w = stageDrill(id, caseOf(seed)); w.alt = w.drill.D.alt; Object.assign(w.drill, { wait: true, seed, want }); TR.want = want; leaveBoard(); begin(w); $('quit').hidden = false; $('redo').hidden = want === undefined; lead();
}
/* 時間が止まっている間:勧める番号を光らせておく */
function lead() { const d = fight.drill, id = d.want ?? (shown(d.id) ? bestMove(d.id, fight.skill) : ''); hint.id = id; hint.kase = ''; hint.since = 1; showHint(); }
/* 毎フレーム。止まっている間に何か入力されたら時間を動かす */
function drillWait(k) { const d = fight.drill; if (!d?.wait) return; if (k.x || k.y || k.fire || k.brake || k.msl || k.flare || fight.me.move) { d.wait = false; $('redo').hidden = true; if (!fight.me.move) { hint.id = ''; showHint(); } d.led = !!fight.me.move; say(`목표: ${DRILL_GOAL[d.D.goal]}`, INK, 3); } }
function drillSay() {                         // 止まっている間の案内
  if (fight.drill.res) { const r = fight.drill.res; return [RESULT[r.why], r.ok ? '#b9f5c9' : '#ffb3bb']; } return fight.drill.wait ? [fight.drill.D.name, GOLD] : null;
}
/* 決めた秒数が過ぎたら、少しの間ゆっくり流して結果を出してから、図に戻る */
function drillEnd(dt) { const d = fight.drill; if (!d || d.wait) return false; { const k = keys(); if (!fight.me.move && !d.res && (k.x || k.y)) d.hands = (d.hands || 0) + dt; } if (d.led && !fight.me.move && !d.res && !fight.over) { d.led = false; say('기동이 끝났습니다. 이어서 직접 조종하세요', INK, 2.6); } if (!d.res && !fight.over && fight.now >= d.D.T) { d.res = judgeDrill(fight); d.stop = 1.1; shot(d.res.ok ? 1500 : 420, .22, .9); } if (d.res && (d.stop -= dt) <= 0) { endCase(); return true; } return false; }
function drillLines() { const d = fight.drill, id = hint.id, best = bestMove(d.id, fight.skill), n = W < 520, y = n ? 122 : H < 480 ? 90 : 116; sayBox = [W / 2 - 170, n ? 74 : H < 480 ? 44 : 62, W / 2 + 170, y + 34]; text(id ? touch ? `노란 버튼(${nameOf(id)})을 누르면 시작합니다` : `${keyOf(id)}번 ${nameOf(id)}${josa(nameOf(id))} 누르면 시작합니다` : shown(d.id) && !best ? '방향키로 직접 조종하면 시작합니다'.replace('방향키로', touch ? '왼쪽을 밀어' : '방향키로') : touch ? '기동을 고르거나 왼쪽을 밀면 시작합니다' : '1~9번 기동이나 방향키로 시작합니다', W / 2, y, n ? 14 : 16, { f: KR, w: 600, h: .7 }); text(`목표: ${d.D.T}초 안에 ${DRILL_GOAL[d.D.goal]}`, W / 2, y + 23, n ? 14 : 16, { f: KR, w: 600, h: .7 }); }
function endCase() {
  const w = fight, d = w.drill, id = d.id, best = bestMove(id, w.skill), res = d.res || judgeDrill(w), used = w.events.filter(e => e.k === 'move' && e.by === 'me').map(e => e.id), s = prefs.me + '.' + id; for (const x of sides()) setSeat(craft[x], false);
  TR.id = id; TR.seen[prefs.me + w.skill + id] = 1; if (res.ok) { TR.log[w.skill][s] = Math.max(TR.log[w.skill][s] || 0, res.great ? 2 : 1); saveLog(); }
  TR.pick = used[0] || ''; TR.mine = { w, res, used }; TR.run = { w, res, seed: d.seed }; const g = mockDrill(id, best, caseOf(d.seed), EXPERT); TR.ghost = g.no ? null : { ...g, move: best }; TR.mid = null; showBoard(); useRun(TR.run); TR.wait = .8; TR.play = true; showPlay(); listCases(); showResult(); $('dzNotes').firstElementChild.scrollTop = 0; $('dzGo').focus({ preventScroll: true });
}
function quitCase() { const id = TR.id; for (const s of sides()) setSeat(craft[s], false); TR.mid = null; showBoard(); showCase(id); }
function nextCase(step = 1) { const L = casesOf().filter(d => drillFits(d, prefs.foe)), i = L.findIndex(d => d.id === TR.id), d = L[(i + step + L.length) % L.length]; showCase(d.id); }

/* ---------- 操作 ---------- */
function drillKey(e) {
  const c = e.code, do_ = f => { if (!e.repeat || c.startsWith('Arrow')) f(); e.preventDefault(); }, on = document.activeElement?.tagName === 'BUTTON' && document.activeElement.closest('#drill');
  if (c === 'Escape') do_(toMenu); else if (c === 'ArrowUp' || c === 'ArrowDown') do_(() => nextCase(c === 'ArrowDown' ? 1 : -1)); else if (/^(Digit|Numpad)\d$/.test(c) && shown(TR.id)) do_(() => { const n = +c.slice(-1), m = n ? setOf()[n - 1]?.id : ''; if (m === undefined) return; if (['', ...DRILL[TR.id].try].includes(m)) showCase(TR.id, m); else { note = { s: `${nameOf(m)}: 이 상황에 쓰는 기동이 아닙니다`, c: GOLD, t: 2.2 }; stirCase(); } });
  else if (c === 'Enter' && !on) do_(flyCase); else if (c === 'KeyP' || (c === 'Space' && !on)) do_(playCase); else if ((c === 'ArrowLeft' || c === 'ArrowRight') && document.activeElement !== $('dzSeek')) do_(() => seekCase(TR.T + (c === 'ArrowLeft' ? -.5 : .5))); else if (c === 'KeyM' && !e.repeat) toggleSound();
}
const playCase = () => { if (!TR.play && TR.T >= TR.end) { TR.T = 0; } TR.play = !TR.play; TR.wait = 0; showPlay(); stirCase(); }, showPlay = () => { $('dzPlay').classList.toggle('on', TR.play); $('dzPlay').setAttribute('aria-label', TR.play ? '멈추기' : '재생'); };
const seekCase = t => { TR.T = clamp(t, 0, TR.end); TR.play = false; showPlay(); bits = []; stirCase(); };
$('dzPlay').onclick = playCase; $('dzSeek').oninput = () => { fillOf($('dzSeek')); seekCase(+$('dzSeek').value); }; $('dzGo').onclick = () => flyCase(); $('dzNext').onclick = () => nextCase(); $('dzBack').onclick = () => toMenu(); $('quit').onclick = quitCase; $('train').onclick = openDrill;
/* 一人の訓練と編隊の訓練を切り替える */
for (const b of all('#dzKind button')) b.onclick = () => { if (TR.kind === b.dataset.v || mode !== 'drill') return; TR.last[TR.kind] = TR.id; TR.kind = b.dataset.v; TR.mine = null; TR.mid = null; TR.was = ''; fleet(TR.kind === 'pair' ? [2, 1] : [1, 1]); const id = TR.last[TR.kind]; showCase(drillFits(DRILL[id], prefs.foe) ? id : casesOf()[0].id); $('dzNotes').firstElementChild.scrollTop = 0; };
