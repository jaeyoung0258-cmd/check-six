'use strict';
/* ==================================================================
   編隊の訓練の画面。言葉、見本の場面分け、2機と相手の名札と図、結果の表
   機動の計算と状況は pairs.js、成功率は pairtab.js、訓練の画面そのものは train.js と demo.js
   ================================================================== */
const NOTES = {
  solo: '같은 자세에서 기동마다 80번씩 모의비행해 정한 추천입니다. 목표 달성은 정한 시간 안에 목표를 이룬 비율, 승률은 그 뒤 끝까지 싸워 이긴 비율이고, 둘의 평균이 높은 기동을 추천합니다. 차이가 거의 없으면 교본에 나오는 기동을 앞세웁니다. 이때 기동이 끝난 뒤의 조종은 중급자 정도로 흉내 냈습니다. 시범은 기동의 효과가 잘 드러나는 장면을 골라, 실수 없는 조종으로 난 것입니다.',
  pair: '같은 자세에서 기동마다 24번씩 모의비행해 정한 추천입니다. 목표 달성은 우리 편이 크게 다치지 않고 정한 시간 안에 목표를 이룬 비율이고, 격추는 이어서 25초를 더 싸워 둘 다 살아남고 적을 떨어뜨린 비율입니다. 추천은 목표 달성을 먼저 봅니다. 무장은 기총뿐입니다. [번호를 누르면|기동을 고르면] 내 기체와 요기가 함께 기동합니다. [방향키를 누르면|왼쪽을 밀면] 나는 바로 조종을 돌려받고, 요기는 자기 몫을 끝까지 합니다. 훈련의 요기는 늘 베테랑입니다.'
};
/* なぜその機動か */
Object.assign(WHY_MOVE, {
  face: { '': '각자 편한 쪽으로 돌아섭니다. 같은 쪽으로 돌면 한 대가 뒤처지고, 다른 쪽으로 돌면 서로 멀어집니다.', cross: '서로 안쪽으로 꺾어 엇갈리면, 둘이 같은 때에 돌아서고 간격도 지켜집니다.', split: '위와 옆으로 갈라졌다가 돌아섭니다. 적이 아직 멀어서 미리 갈라지면 서로 멀어지기 쉽습니다.', break: '나 혼자 가장 세게 돌아섭니다. 요기는 따로 돕니다.' },
  free2: { '': '각자 피합니다. 누가 끌고 누가 돌아설지 정하지 않아, 돌아설 때를 놓치기 쉽습니다.', split: '나는 위로, 요기는 옆으로 갈라지면 적은 한 대만 쫓을 수 있습니다. 남은 한 대가 바로 뒤로 들어갑니다.', sand: '적에게 더 가까운 쪽이 바깥으로 끌고 돌고, 다른 쪽이 뒤로 들어갑니다.', break: '나 혼자 가장 세게 꺾습니다. 요기는 따로 싸웁니다.' },
  save: { '': '맞추지 않고 각자 싸웁니다. 요기가 어느 쪽으로 돌지 몰라 자리를 잡기 어렵습니다.', sand: '요기가 바깥으로 적을 끌고 도는 동안, 나는 그 뒤로 들어갑니다. 적은 앞뒤로 끼입니다.', split: '갈라졌다가 되돌아 들어갑니다. 이미 요기가 쫓기고 있어 갈라지는 만큼 늦어집니다.', drag: '요기가 곧게 끌고 가고, 나는 옆에서 뒤로 들어갑니다. 적이 가까우면 곧게 나는 요기가 맞기 쉽습니다.' },
  lure: { '': '혼자 피하며 요기가 와 주기를 기다립니다.', sand: '바깥으로 세게 돌며 적을 끌고, 요기가 그 뒤로 들어옵니다. 요기가 가까이 있을 때 통합니다.', drag: '곧게 달아나며 시간을 벌면, 떨어져 있던 요기가 옆에서 적의 뒤로 들어옵니다. 적이 이미 쏠 거리면 위험합니다.', break: '혼자 가장 세게 꺾습니다. 조준은 벗어나지만 적은 그대로 남습니다.' },
  six: { '': '둘이 나란히 정면으로 들어갑니다. 스쳐 지난 뒤에 각자 돌아섭니다.', brack: '좌우로 벌려 들어갑니다. 적이 한쪽으로 돌면, 반대쪽이 그대로 뒤를 잡습니다.', split: '스치기 전에 위와 옆으로 갈라집니다.', drag: '한 대가 먼저 돌아 달아나며 끌고, 다른 한 대가 옆에서 뒤로 들어갑니다.' }
});
for (const k of ['face', 'free2', 'save', 'lure', 'six']) WHO[k] = { rookie: '신참은 뒤에 누가 붙어도 늦게 알아챕니다.', vet: '베테랑은 뒤를 잡히면 1초 안에 쫓기를 그만두고 피합니다. 들어가는 때를 더 잘 맞춰야 합니다.' };
Object.assign(RESULT, { mateshot: '요기를 잃었습니다', matehurt: '요기가 맞았습니다', faced: '둘 다 적을 정면에 두었습니다', apart: '요기와 너무 멀어졌습니다', matesix: '요기가 적의 뒤를 잡았습니다', mesix: '내가 적의 뒤를 잡았습니다', saved: '적은 떨어져 나갔지만, 아무도 뒤를 잡지 못했습니다', none: '아무도 적의 뒤를 잡지 못했습니다' });

/* ---------- 図 ---------- */
/* 相手を中に置き、機首を上にした、上から見た図。始まりと終わりを並べると、2機の位置がどう変わったかが分かる */
function glyphPair(name, l, i) {
  const w = fight, at = s => w.tape[s][Math.min(i, w.tape[s].length - 1)], e = at('foe'), f = horiz([e[15], e[16], e[17]]), r = cross(f, UP), P = w.us.map(o => { const a = at(o.slot), d = sub(a, e), g_ = horiz([a[15], a[16], a[17]]); return { o, x: dot(d, r), y: dot(d, f), a: Math.atan2(dot(g_, r), dot(g_, f)) * 180 / PI, up: !!(a[13] & 16) }; }), far = Math.max(260, ...P.map(p => Math.hypot(p.x, p.y))), gone = !(e[13] & 16);
  const plane = (c, k = 1) => `<path transform="scale(${k})" d="M0-10 2-3 10 3v2.5L2 3.2 1.6 7.5 4.5 10v1.5L0 10.2l-4.5 1.3V10l2.9-2.5L-2 3.2l-8 2.3V3L-2-3Z" fill="${c}"/>`, put = p => { const m = Math.hypot(p.x, p.y) || 1, R = 12 + 26 * Math.sqrt(m / far); return `<g transform="translate(${(50 + p.x / m * R).toFixed(1)} ${(50 - p.y / m * R).toFixed(1)}) rotate(${p.a.toFixed(0)})" opacity="${p.up ? 1 : .4}">${plane(p.o === w.me ? '#ffc61a' : '#7cc0ff', .82)}</g>`; };
  const near = P.filter(p => p.up).map(p => ({ p, q: l.us[p.o.slot] })), hunter = near.filter(x => x.q.mt > 1.95 && x.q.mo < .9).sort((a, b) => a.q.r - b.q.r)[0], prey = near.filter(x => x.q.eo < .75).sort((a, b) => a.q.r - b.q.r)[0], where = x => x.q.eo < PI / 4 ? '앞' : x.q.eo > PI * .7 ? '뒤' : '옆';
  const big = gone ? '적 격추' : hunter ? `${gaOf(w, hunter.p.o)} 적 뒤 ${U.dist(hunter.q.r)}` : prey && prey.q.mo > 1.4 ? `적이 ${prey.p.o === w.me ? '내' : '요기'} 뒤 ${U.dist(prey.q.r)}` : near.every(x => x.q.mo < .8) ? '둘 다 적을 마주 봄' : near.length ? `적까지 ${U.dist(Math.min(...near.map(x => x.q.r)))}` : '';
  const W_ = near.map(where), more = gone || !near.length ? '' : near.length > 1 && W_[0] === W_[1] ? `둘 다 적의 ${W_[0]}` : near.map((x, i) => `${callOf(w, x.p.o)}는 ${W_[i]}`).join(', ');
  return `<figure><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 50 41 4a47 47 0 0 1 18 0Z" fill="rgba(255,86,54,${gone ? 0 : .26})"/><g transform="translate(50 50)" opacity="${gone ? .45 : 1}">${plane('#ff3b4e')}</g>${P.map(put).join('')}</svg><figcaption>${name}<strong>${big}</strong>${more ? `<small>${more}</small>` : ''}</figcaption></figure>`;
}
/* 見本の上に重ねる名札と円すい。相手が狙っている機体と、相手を狙っている機体だけに円すいを出す */
function labelPair() {
  const D = DM, w = fight, l = D.trace[Math.min(D.trace.length - 1, Math.round(D.T / TAPE))], u = w.drill.u, box = PAGE.box($('dmView')), fade = r => smooth((2600 * u - r) / (1100 * u)), reach = s => Math.min(planeOf(s).p.sight.v * 1.05, 900 * u), S = sides(); let lead = null;
  if (l.ok) {
    const prey = S.filter(s => s !== 'foe' && l.us[s].up).map(s => ({ s, q: l.us[s], a: fade(l.us[s].r) * smooth((1.30 - l.us[s].eo) / .7) })).sort((a, b) => b.a - a.a)[0], hunt = S.filter(s => s !== 'foe' && l.us[s].up).map(s => ({ s, q: l.us[s], a: fade(l.us[s].r) * smooth((1.15 - l.us[s].mo) / .7) * (l.us[s].mt > 1.1 ? 1 : .35) })).sort((a, b) => b.a - a.a)[0];
    if (prey) gunCone('foe', reach('foe'), '255,86,54', prey.a * (prey.q.miss < .08 && prey.q.r < reach('foe') ? .85 : .48)); if (hunt) gunCone(hunt.s, reach(hunt.s), hunt.s === 'me' ? '255,215,106' : '125,205,255', hunt.a * (hunt.q.aim < .08 && hunt.q.r < reach(hunt.s) ? .85 : .44));
    lead = hunt && prey && hunt.a > prey.a + .1 ? ['us', hunt] : prey ? ['foe', prey] : null; if (lead) { const [k, x] = lead, near = x.q.r < 1500 * u; DM.duel = k === 'us' ? [x.s, 'foe'] : ['foe', x.s]; aimRing(DM.duel[0], k === 'us' ? x.s === 'me' ? '255,225,140' : '150,215,255' : '255,150,125', x.a, near, box); }
  }
  const used = []; for (const s of [...S].sort((a, b) => (b === 'foe') - (a === 'foe'))) {
    const o = RV.o[s], p = spot(seen[s].pos); if (!p.on || p.x < 0 || p.x > W || p.y < box.top - 20 || p.y > box.bottom + 10) continue; const small = box.width < 560, r = Math.max(20, RV.k[s] * o.p.len * .5 * focal() / p.z), x = clamp(p.x, box.left + 60, box.right - 60), hit = y => used.some(q => Math.abs(q[0] - x) < 96 && Math.abs(q[1] - y) < 38), Y = [p.y - r - 24, p.y + r + 14, p.y - r - 64, p.y + r + 54], y = Y.find(y => y > box.top + 8 && y < box.bottom - 26 && !hit(y)) ?? Y[0]; used.push([x, y]);
    text(s === 'me' ? '나' : s === 'foe' ? '적' : '요기', x, y, small ? 15 : 17, { f: KR, c: s === 'me' ? '#ffe39a' : s === 'foe' ? '#ff8a96' : SKY }); text(o.alive ? U.spd(o.V, o.pos[1]) : '격추', x, y + 17, small ? 12.5 : 14, { w: 600, f: KR });
  }
  if (l.ok && lead) { const [k, x] = lead, A = spot(seen[x.s].pos), B = spot(seen.foe.pos), gap = Math.hypot(A.x - B.x, A.y - B.y); if (A.on && B.on && gap > 190) { const y = (A.y + B.y) / 2 + 20; if (y > box.top + 10 && y < box.bottom) text(U.dist(x.q.r), (A.x + B.x) / 2, y, 15, { f: NUM, c: '#dfeaec' }); } }
  if (D.rate > 1.4 && !D.stop) text('빠르게 재생', CX, box.top + 14, 13, { f: KR, w: 600, c: '#e8eeff' }); else if (D.stop) text('멈춤', CX, box.top + 14, 15, { f: KR, c: GOLD });
}

/* ---------- 一覧と結果 ---------- */
/* 始まりの姿勢を数字で。相手がどちらの後ろ(前)にいるか、僚機はどちら側にいるか */
function figPair() {
  const w = fight, e = w.tape.foe[0], a = w.tape.me[0], m = w.tape[pairOf(w).slot][0], P = sub(e, a), Q = sub(e, m), f = horiz([a[15], a[16], a[17]]), side = dot(sub(m, a), cross(f, UP)) > 0 ? '오른쪽' : '왼쪽', off = between([a[3], a[4], a[5]], norm(P)), near = len(Q) < len(P) * .85 ? '요기' : '나', r = Math.min(len(P), len(Q)); return `적은 ${near === '요기' ? '요기의' : '내'} ${off > 1.9 ? '뒤' : off > 1.1 ? '옆' : '앞'} ${U.dist(r)}, 속도 ${U.spd(e[9], e[1])}. 요기는 내 ${side} ${U.dist(len(sub(m, a)))}. 나는 ${U.spd(a[9], a[1])}, 고도 ${U.alt(a[1])}.`;
}
function showPairResult() {
  const M = TR.mine, r = M.res, w = M.w, d = w.drill.D, best = bestMove(d.id, w.skill), L = rankCase(d.id, w.skill), g = TR.ghost, end = q => { const n = Math.min(...['me', 'foe', pairOf(q).slot].map(s => q.tape[s].length)) - 1; return s => q.tape[s][n]; }, start = s => w.tape[s][0], rate = m => { const q = L.find(x => x.m === m); return q && !q.no ? pct(q.ok) : null; }, used = M.used.find(m => MOVE[m].pair) || M.used[0], row = (k, x, y, z) => `<tr><td>${k}</td><td>${x}</td><td>${y}</td>${g ? `<td>${z}</td>` : ''}</tr>`;
  $('dzHead').textContent = r.ok ? r.great ? '아주 잘했습니다' : '성공' : '실패'; $('dzHead').className = r.ok ? 'ok' : 'no';
  const how = best ? `추천은 ${keyOf(best) ? `[${keyOf(best)}번 |]` : ''}${nameOf(best)}${rate(best) ? `(모의비행 목표 달성 ${rate(best)})` : ''}입니다.` : `추천은 각자 싸우는 것입니다${rate('') ? `(모의비행 목표 달성 ${rate('')})` : ''}.`;
  const cmp = !used ? best ? ` 편대 기동을 쓰지 않았습니다. ${how}` : '' : used === best ? ` 추천대로 ${nameOf(best)}${josa(nameOf(best))} 썼습니다.${rate(best) ? ` 모의비행에서는 ${rate(best)}가 목표를 이뤘습니다.` : ''}` : ` ${nameOf(used)}의 모의비행 목표 달성은 ${rate(used) || '재지 않았습니다'}${rate(used) ? '입니다' : ''}. ${how}`;
  $('dzSay').textContent = `${RESULT[r.why] || ''}.${cmp}${!r.ok && used && (w.drill.hands || 0) < .8 ? ` 기동이 끝난 뒤에는 그대로 날았습니다. 이어서 ${touch ? '왼쪽을 밀어' : '방향키로'} 적 쪽으로 계속 도세요.` : ''}`;
  const Z = (q, at) => { const e = at('foe'), a = at('me'), m = at(pairOf(q).slot), D_ = (x, y) => U.dist(len(sub(x, y))), gone = !(e[13] & 16); return { me: gone ? '격추' : D_(a, e), mate: gone ? '격추' : D_(m, e), gap: D_(a, m), V: U.spd(a[9], a[1]) }; }, a = Z(w, start), b = Z(w, end(w)), c = g ? Z(g.w, end(g.w)) : null, hurt = q => q ? pct(Math.min(100, q)) : '없음';
  $('dzRows').innerHTML = `<tr><th></th><th>시작</th><th>끝</th>${g ? `<th>${shortOf(g.move)} 시범</th>` : ''}</tr>` + row('나와 적', a.me, b.me, c?.me) + row('요기와 적', a.mate, b.mate, c?.mate) + row('나와 요기', a.gap, b.gap, c?.gap) + row('내 속도', a.V, b.V, c?.V) + row('내 피해', '', hurt(r.hurt), hurt(g?.res.hurt)) + row('요기 피해', '', hurt(r.mate?.hurt), hurt(g?.res.mate?.hurt));
}
