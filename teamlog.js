'use strict';
/* ==================================================================
   編隊戦の結果と、戦闘リビューの分析。記録だけを読んで文にする。画面には依存しない
   返す形は debrief.js の explain、analyze.js の analyze と同じ。機体名と「○번기」は母音で終わるので、助詞は 가/를/는/와
   ================================================================== */
const MATE_TONE = [.40, .78, 1.15], HURT = { gun: '기총', msl: '미사일' };
const slotName = (w, o) => o.team || o.ward ? whoIs(w, o) : `${o.no}번기`;
/* その時刻の呼び名。自分が乗っていた機体は「나」 */
const nameAt = (w, o, now) => !o.team && o.slot === seatAt(w, now) ? '나' : slotName(w, o);
const subjOf = s => s === '나' ? '내가' : s === '적' ? '적이' : s + '가', objOf = s => s === '적' ? '적을' : s + '를', andOf = s => s === '적' ? '적과' : s + '와';
const tapeAt = (w, o, now) => { const R = w.tape[o.slot]; return R[clamp(Math.round((now - STEP) / TAPE), 0, R.length - 1)]; };
/* a から b を見た距離と角度。tail は b の真後ろから撃つと 0、正面からは π */
function geoAt(w, a, b, now) { const p = tapeAt(w, a, now), q = tapeAt(w, b, now), P = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], r = len(P) || 1, d = mul(P, 1 / r); return { r, tail: between([q[3], q[4], q[5]], d), off: between([p[3], p[4], p[5]], d) }; }
/* 表的が避けるためにしたこと */
function coped(w, m) { const t1 = m.end ?? w.t, R = w.tape[m.prey.slot], i = q => clamp(Math.round(q / TAPE), 0, R.length - 1); let g = 0; for (let k = i(m.now); k <= i(m.now + t1 - m.at); k++) g = Math.max(g, R[k][10]); return { flares: w.events.filter(e => e.k === 'flare' && e.who === m.prey && e.t >= m.at - .3 && e.t <= t1).length, g }; }
const spanOf = s => { const m = Math.floor(s / 60), q = Math.round(s % 60); return `${m ? `${m}분` : ''}${m && q ? ' ' : ''}${q || !m ? `${q}초` : ''}`; };

/* 自分の機体が落ちた理由を一文で */
function whyFell(w, U, k) {
  const L = w.log, n = L.length, at = t => L[clamp(Math.round(t * 10), 0, n - 1)], cut = (a, b) => { const q = L.filter(l => l.t >= a && l.t <= b && l.who === k.of.slot); return q.length ? q : [at(b)]; }, by = k.by ? slotName(w, k.by) : '적';
  if (k.how === 'crash') return `${andOf(by)} 부딪혔습니다.`;
  if (k.how === 'ground') return cut(k.t - 4, k.t).some(l => l.st) ? '낮은 고도에서 실속해 떨어졌습니다.' : '너무 낮게 내려가 지면에 부딪혔습니다.';
  if (k.how === 'msl' && k.m) { const d = coped(w, k.m); return `${subjOf(by)} ${U.dist(k.m.r0)} ${fromWhere(k.m.tail0)} 쏜 ${k.m.K.name}에 맞았습니다.${!d.flares && LOADOUT[k.of.type] ? ' 플레어는 쓰지 않았습니다.' : d.flares && d.g < k.of.p.tol * .7 ? ' 플레어는 뿌렸지만 선회가 약했습니다.' : ''}`; }
  const h = w.hitLog.filter(h => h.on === k.of && h.t <= k.t).pop(), t = h ? h.t : k.t, l = at(t - .1), g = k.by ? geoAt(w, k.by, k.of, t) : null;
  if (cut(t - 2.5, t).some(l => l.st)) return `실속해 조종이 안 되는 사이에 ${by}의 기총에 맞았습니다.`;
  if (g && g.tail > 2.3) return `${andOf(by)} 정면으로 마주 보고 쏘다가 맞았습니다.`;
  if (l.V < l.vs * 1.55) return `급선회로 ${U.spd(l.V, l.h)}까지 느려져 피할 힘이 없을 때 ${by}의 기총에 맞았습니다.`;
  const q = cut(t - 1.5, t); if (q.reduce((s, l) => s + Math.abs(l.n), 0) / q.length < 2.2) return `곧게 날다가 ${by}의 기총에 맞았습니다.`;
  return `뒤로 파고든 ${objOf(by)} 떨쳐 내지 못했습니다.`;
}

/* 任務の結果。守る機体や止める機体(w.wards)は、撃墜の数に入れない */
function explainDuty(w, U) {
  if (w.duty.kind === 'shadow') return shadowSum(w); if (w.duty.kind === 'strike') return [w.over.duty.ok ? '임무 성공' : '임무 실패', strikeWhy(w)];
  const d = w.over.duty, W = w.wards, n = W.length, up = W.filter(o => o.alive), name = n ? W[0].p.name : '', B = w.them[0].p.name, left = w.them.filter(o => o.alive).length, got = w.kills.filter(k => k.of.team && !k.ward), lost = w.us.filter(o => !o.alive).length, mine = got.filter(k => k.tag === 'me' && k.how !== 'crash').length, end = w.kills.filter(k => k.me).pop(), T = spanOf(w.limit), eul = s => s + (/분$/.test(s) ? '을' : '를'), hurt = up.length ? Math.round(up.reduce((s, o) => s + 100 - o.hp, 0) / up.length) : 100;
  const first = {
    saved: () => n > 1 ? up.length === n ? `${name} ${n}대를 모두 지켜 냈습니다.` : `${name} ${n}대 가운데 ${up.length}대를 지켜 냈습니다.` : `${objOf(name)} 지켜 냈습니다. ${hurt ? `피해는 ${hurt}%입니다.` : '한 발도 맞지 않았습니다.'}`,
    lost: () => { const k = w.kills.filter(k => k.ward).pop(); return `${n > 1 ? `${name} ${n}대를 모두` : objOf(name)} 잃었습니다.${k ? ` ${n > 1 ? '마지막 기체는 ' : ''}${mmss(k.t)}에 ${k.by ? k.how === 'crash' ? `${andOf(slotName(w, k.by))} 부딪혔습니다.` : `${slotName(w, k.by)}의 ${HURT[k.how] || '공격'}에 떨어졌습니다.` : '떨어졌습니다.'}` : ''}`; },
    held: () => `${eul(T)} 버텨 냈습니다.`, stopped: () => `${name} ${n}대를 ${spanOf(w.t)} 만에 모두 떨어뜨렸습니다.`,
    escaped: () => up.length === n ? `${name} ${n}대를 모두 놓쳤습니다.` : `${name} ${n}대 가운데 ${up.length}대를 놓쳤습니다.`,
    cleared: () => `${rollOf(w.them)}를 모두 떨어뜨렸습니다.`, time: () => `${T} 안에 다 떨어뜨리지 못했습니다. 적 ${left}대가 남았습니다.`,
    dead: () => `우리 편 ${w.us.length}대가 모두 떨어졌습니다.${d.why === 'dead' && w.duty.kind === 'hold' ? ` ${eul(spanOf(w.t))} 버텼습니다.` : ''}${end ? ` 마지막에는 ${whyFell(w, U, end)}` : ''}`
  }[d.why]();
  const tally = d.why === 'cleared' ? mine ? `그중 ${mine}대는 내가 떨어뜨렸습니다.` : '' : got.length ? `적 ${got.length}대를 떨어뜨렸${mine === got.length ? '고, 모두 내 격추입니다.' : mine ? `고, 그중 ${mine}대는 내 격추입니다.` : '습니다.'}` : '', toll = d.why === 'dead' ? '' : lost ? `우리 편은 ${lost}대를 잃었습니다.` : w.us.length > 1 ? '우리 편은 한 대도 잃지 않았습니다.' : '';
  return [w.run ? '격추당함' : d.ok ? '임무 성공' : '임무 실패', [first, tally, toll].filter(Boolean).join(' ')];
}

/* 勝敗とその中身 */
function explainTeam(w, U) {
  if (w.over.duty) return explainDuty(w, U);
  const K = w.kills, B = w.foe.p.name, n = w.them.length, alone = w.us.length === 1, got = K.filter(k => k.of.team), lost = K.length - got.length, by = tag => got.filter(k => k.tag === tag && k.how !== 'crash').length, mine = by('me'), mates = by('mate'), hit = got.filter(k => k.how === 'crash').length, self = got.length - mine - mates - hit;
  const parts = [mine && `내가 ${mine}대`, mates && `요기가 ${mates}대`, hit && `충돌로 ${hit}대`, self && `스스로 추락한 적이 ${self}대`].filter(Boolean).join(', '), toll = lost ? `우리 편은 ${lost}대를 잃었습니다.` : '우리 편은 한 대도 잃지 않았습니다.', end = K.filter(k => k.me).pop();
  if (w.over.win) {
    const all_ = `${rollOf(w.them)}를`; if (alone) return ['승리', hit || self ? `${all_} 혼자서 모두 물리쳤습니다. ${parts}입니다.` : `${all_} 혼자서 모두 떨어뜨렸습니다.`];
    return ['승리', `${mine === n ? `${all_} 모두 내가 떨어뜨렸습니다.` : mates === n ? `요기가 ${all_} 모두 떨어뜨렸습니다.` : `${all_} 모두 떨어뜨렸습니다. ${parts}입니다.`} ${toll}`];
  }
  if (w.over.lose) {
    const why = end ? ` ${alone ? '' : '마지막에는 '}${whyFell(w, U, end)}` : '';
    if (alone) return ['패배', `${got.length ? `적 ${n}대 가운데 ${got.length}대를 떨어뜨렸지만 남은 적에게 졌습니다.` : `적 ${n}대를 상대로 한 대도 떨어뜨리지 못했습니다.`}${why}`];
    return ['패배', `우리 편 ${w.us.length}대가 모두 떨어졌습니다. ${!got.length ? '적은 한 대도 잃지 않았습니다.' : mine === got.length ? `적은 내가 떨어뜨린 ${mine}대만 잃었습니다.` : `적은 ${got.length}대를 잃었고, ${mine ? `그중 ${mine}대를 내가 떨어뜨렸습니다.` : '내가 떨어뜨린 적은 없습니다.'}`}${why}`];
  }
  if (w.over.both) return ['무승부', K[K.length - 1].how === 'crash' ? '마지막 남은 두 대가 부딪혀 양쪽이 모두 떨어졌습니다.' : '양쪽이 거의 동시에 모두 떨어졌습니다.'];
  const a = w.us.filter(o => o.alive), b = w.them.filter(o => o.alive), hurt = L => 100 - L.reduce((s, o) => s + Math.max(0, o.hp), 0) / L.length, d = hurt(a) - hurt(b), p = w.over.pts;
  return [p > 4 ? '판정승' : p < -4 ? '판정패' : '무승부', `${spanOf(w.limit)} 동안 결판이 나지 않았습니다. 남은 기체는 ${alone ? '나와' : `우리 편 ${a.length}대,`} 적 ${b.length}대입니다.${mine ? ` 내가 떨어뜨린 적은 ${mine}대입니다.` : ''}${a.length === b.length && Math.abs(d) > 8 ? ` 손상은 ${alone ? '내가' : '우리 편이'} 더 ${d > 0 ? '큽니다' : '적습니다'}.` : ''}`];
}

/* ---------- 리뷰용 분석 ---------- */
function analyzeTeam(w, U) {
  const L = w.log, K = w.kills, last = L.length - 1, T1 = w.over ? w.over.t : w.t, notes = [], alone = w.us.length === 1; if (last < 5) return { sum: '', notes: [], tips: [], rows: [], cols: [], adv: [], state: [], T1 };
  const at = t => L[clamp(Math.round(t * 10), 0, last)], cut = (a, b) => { const q = L.filter(l => l.t >= a && l.t <= b); return q.length ? q : [at(a)]; }, mean = (a, f) => a.reduce((s, l) => s + f(l), 0) / Math.max(1, a.length), add_ = (t, k, head, body, o = {}) => notes.push({ t, k, head, body, side: 'me', w: 5, ...o });
  const slot = s => w.all.find(o => o.slot === s), flying = (o, t) => !o.down || o.down > t, left = (T, t) => T.filter(o => flying(o, t)).length, hot0 = w.pass || 0, gone_ = K.filter(k => k.me).map(k => [k.t, (w.turns.find(q => q.t > k.t) || { t: 1e9 }).t]), dead = l => gone_.some(([a, b]) => l.t > a && l.t < b);
  const where = (g) => `${U.dist(g.r)} ${fromWhere(g.tail)}`, chasedFor = k => k.chased >= 3 ? `${Math.round(k.chased)}초 동안 쫓기던 끝이었습니다.` : '';

  // 初めのすれ違い
  if (w.pass) { const l = at(w.pass); add_(w.pass, 'merge', '첫 교차', `${alone ? '혼자서' : `우리 ${w.us.length}대가`} 적 ${w.them.length}대와 스쳐 지났습니다. 내 속도 ${U.spd(l.V, l.h)}, 고도 ${U.alt(l.h)}.`, { side: 'both', w: 4 }); }

  // 落ちた機体。空中衝突は1組で1つにまとめる
  for (const k of K) {
    if (k.ward || k.by?.ward) {                 // 守る機体・止める機体。ぶつかった戦闘機もここで書く
      const o = k.of, name = k.me ? '나' : slotName(w, o), B = k.by ? k.tag === 'me' ? '나' : slotName(w, k.by) : '', n = k.by ? w.hitLog.filter(h => h.who === k.by && h.on === o).length : 0, bad = !o.team;
      if (k.how === 'crash') { if (!k.ward || !K.some(q => q.how === 'crash' && q.of === k.by && q.by === o)) add_(k.t, 'down', `${andOf(name)} ${B} 충돌`, k.ward ? '부딪힌 충격으로 떨어졌습니다.' : `${B}에 너무 가까이 붙었습니다.`, { side: bad ? 'foe' : 'me', w: 8, kill: k }); continue; }
      add_(k.t, 'down', bad ? `${name} 격추당함` : B === '나' ? `${name} 격추` : B ? `${subjOf(B)} ${name} 격추` : `${name} 추락`, k.how === 'msl' && k.m ? `${U.dist(k.m.r0)} ${fromWhere(k.m.tail0)} 쏜 ${k.m.K.name}에 맞았습니다.` : `${B && bad ? `${B}의 ` : ''}기총 ${n}발을 맞고 떨어졌습니다.`, { side: bad ? 'foe' : 'me', w: 9, kill: k, m: k.m }); continue;
    }
    const of = k.of, by = k.by, byMe = k.tag === 'me', name = k.me ? '나' : slotName(w, of), hits = by ? w.hitLog.filter(h => h.who === by && h.on === of) : [], g = by && k.how !== 'ground' ? geoAt(w, by, of, hits.length ? hits[hits.length - 1].t : k.now) : null, B = by ? byMe ? '나' : slotName(w, by) : '';
    if (k.how === 'crash') { if (of.team) continue; add_(k.t, 'down', k.me ? `${andOf(B)} 충돌` : `${andOf(name)} ${B} 충돌`, k.me ? '서로 피하지 않아 둘 다 떨어졌습니다.' : '둘 다 떨어졌습니다.', { side: 'both', w: k.me ? 9 : 7.5, kill: k, fix: k.me ? '마주 볼 때는 조금 비켜서 지나가세요.' : '' }); continue; }
    if (of.team) {
      if (k.how === 'ground') { add_(k.t, 'down', `${name} 추락`, by ? `${B === '나' ? '나에게' : `${B}에게`} 쫓기다 너무 낮게 내려가 부딪혔습니다.` : '너무 낮게 내려가 부딪혔습니다.', { w: byMe ? 8.5 : 7, kill: k }); continue; }
      const how = k.how === 'msl' && k.m ? `${U.dist(k.m.r0)} ${fromWhere(k.m.tail0)} 쏜 ${k.m.K.name}${/[25P4]$/.test(k.m.K.name) ? '가' : '이'} 명중했습니다.` : `${where(g)} 기총 ${hits.length}발을 맞혔습니다.`;
      add_(k.t, 'down', byMe ? `${name} 격추` : `${subjOf(B)} ${name} 격추`, `${how}${k.how === 'gun' && k.why === 'fire' ? ' 불이 붙어 떨어졌습니다.' : ''}${k.chased >= 4 ? ` ${Math.round(k.chased)}초 동안 뒤를 쫓은 끝이었습니다.` : ''}`, { w: byMe ? 9 : 7.5, kill: k, m: k.m }); continue;
    }
    if (k.me) { add_(k.t, 'down', '격추당함', `${whyFell(w, U, k)}${k.chased >= 3 && k.how !== 'ground' ? ` ${chasedFor(k)}` : ''}`, { side: 'foe', w: 9, kill: k, m: k.m, fix: k.chased >= 5 && left(w.us, k.t) > 0 ? '뒤를 잡히면 [Q로|요기 버튼으로] 엄호를 부르세요. 요기가 그 적부터 상대합니다.' : k.how === 'msl' && LOADOUT[of.type] && !coped(w, k.m).flares ? '경보가 울리면 먼저 [G로 |]플레어를 뿌리세요.' : '' }); continue; }
    // 僚機。助けられたかどうかも見る
    const l = at(k.t), me = slot(l.who), mine = me && flying(me, k.t - .1) ? geoAt(w, me, of, k.now) : null, near = mine && mine.r < 3000, free = near && !cut(k.t - 3, k.t).some(l => l.dg), help = k.chased >= 2.5 && k.how !== 'ground', prey = slot(l.tgt);
    k.missed = help && free; add_(k.t, 'down', `${name} ${k.how === 'ground' ? '추락' : '격추당함'}`, `${k.how === 'ground' ? by ? `${B}에게 쫓기다 너무 낮게 내려가 부딪혔습니다.` : '너무 낮게 내려가 부딪혔습니다.' : k.how === 'msl' && k.m ? `${subjOf(B)} ${U.dist(k.m.r0)} ${fromWhere(k.m.tail0)} 쏜 ${k.m.K.name}에 맞았습니다.` : `${subjOf(B)} ${where(g)} 기총 ${hits.length}발을 맞혔습니다.`}${help ? ` ${chasedFor(k)}` : ''}${mine && help ? near && !free ? ' 나도 그때 쫓기고 있었습니다.' : prey === by ? ` 나는 ${U.dist(mine.r)} 거리에서 그 적을 노리고 있었습니다.` : prey && flying(prey, k.t) ? ` 나는 ${U.dist(mine.r)} 떨어진 곳에서 ${objOf(slotName(w, prey))} 쫓고 있었습니다.` : ` 나는 ${U.dist(mine.r)} 떨어져 있었습니다.` : ''}`, { side: 'foe', w: 7.5 + (k.missed ? .6 : 0), kill: k, fix: k.missed ? `[T로|표적 버튼으로] ${objOf(B)} 골라 쏘면 구할 수 있습니다.` : '' });
  }
  // 乗り換え
  for (const q of w.turns.slice(1)) { const o = slot(q.slot), l = at(q.t + .1), n = left(w.them, q.t); add_(q.t, 'swap', `${o.no}번기로 이어서 싸움`, `속도 ${U.spd(l.V, l.h)}, 고도 ${U.alt(l.h)}에서 넘겨받았습니다. 남은 기체는 우리 ${left(w.us, q.t)}대, 적 ${n}대였습니다.`, { w: 6.5 }); }

  // ミサイル。撃墜になった弾は上に書いた
  for (const e of w.events) if (e.k === 'fox' && e.by !== 'mate') {
    const m = e.m, k = m.K, hit = m.dmg >= 3, over = m.live && w.over, fatal = K.some(q => q.m === m && q.of === m.prey); if (fatal) continue; const pos = `${U.dist(m.r0)} ${fromWhere(m.tail0)} 쐈습니다.`;
    if (e.by === 'me') add_(m.at, 'fox', `${k.name} 발사, ${hit ? '명중' : over ? '도달 전 종료' : '빗나감'}`, `${slotName(w, m.prey)}에게 ${pos} ${hit ? `가까이서 터져 손상 ${Math.min(100, Math.round(m.dmg))}%를 줬습니다.` : over ? '닿기 전에 승부가 났습니다.' : `${WHY_LOST[m.why] || WHY_LOST.past}.`}`, { w: hit ? 7 : 6, fix: hit || over ? '' : m.tail0 > 1.5 && !k.front ? '적의 뒤쪽에서 쏘세요. 이 미사일은 배기열만 쫓습니다.' : FIX[m.why] || FIX.past, m });
    else if (m.prey.slot === seatAt(w, m.now)) { const d = coped(w, m), act = [d.g > m.prey.p.tol * .7 && '급선회했습니다', d.flares && `플레어를 ${d.flares}번 뿌렸습니다`].filter(Boolean);
      add_(m.at, 'fox', `적 ${k.name} ${hit ? '피격' : over ? '비행 중 종료' : '회피'}`, `${subjOf(slotName(w, m.by))} ${pos} ${act.length === 2 ? `플레어를 ${d.flares}번 뿌리며 급선회했습니다. ` : act.length ? act[0] + '. ' : '피하는 동작이 없었습니다. '}${hit ? `손상 ${Math.min(100, Math.round(m.dmg))}%를 입었습니다.` : over ? '' : m.why === 'flare' ? '미사일이 플레어를 쫓아갔습니다.' : '미사일이 따라오지 못했습니다.'}`.trim(), { side: 'foe', w: hit ? 7.5 : 6, fix: !hit ? '' : !d.flares && LOADOUT[m.prey.type] ? '경보가 울리면 먼저 [G로 |]플레어를 뿌리세요.' : d.g < m.prey.p.tol * .7 ? '[1번 |]브레이크 턴으로 미사일 쪽으로 꺾어야 합니다.' : '', m }); }
  }

  // 編隊の機動。呼んだ時に誰が追われていたかと、その後の15秒ほどに起きた事を書く
  for (const e of w.events) if (e.k === 'move' && e.mate && e.on) {
    const on = e.on, E = slotName(w, on), me = slot(seatAt(w, e.t)), P = [me, e.mate], call_ = o => o === me ? '내' : `${o.no}번기`, sub_ = o => o === me ? '내가' : subjOf(`${o.no}번기`), prey = P.find(o => (g => g.r < 2000 && g.off < .62 && g.tail < 1.7)(geoAt(w, on, o, e.t))), end = Math.min(T1, (e.t1 || e.t) + 12), k = K.find(k => k.of === on && k.t >= e.t && k.t <= end), fell = K.find(k => P.includes(k.of) && k.by === on && k.t >= e.t && k.t <= end); let six = null;
    for (let t = e.t + 1.5; t <= end && !six; t += .5) { if (!flying(on, t)) break; const o = P.find(o => flying(o, t) && (g => g.r < 1400 && g.off < .7 && g.tail < 1.2)(geoAt(w, o, on, t))); if (o) six = [t, o]; }
    const then = k ? `${Math.max(1, Math.round(k.t - e.t))}초 뒤 ${k.by ? sub_(k.by) : ''} ${objOf(E)} 떨어뜨렸습니다.` : fell ? `${sub_(fell.of)} 그 적에게 떨어졌습니다.` : six ? `${Math.max(1, Math.round(six[0] - e.t))}초 뒤 ${sub_(six[1])} 그 적의 뒤를 잡았습니다.` : '적의 뒤를 잡지는 못했습니다.';
    add_(e.t, 'move', `${MOVE[e.id].name}`, `${prey ? `${subjOf(E)} ${call_(prey)} 뒤에 붙었을 때 ` : ''}${e.mate.no}번기와 함께 했습니다. ${then}`, { side: k || six && !fell ? 'me' : fell ? 'foe' : 'both', w: k ? 8 : fell ? 7.5 : 6.8 });
  }

  // 後ろに付かれていた時間。1秒以内の途切れはつなぐ
  const runs = []; for (const l of L) if (l.dg && !dead(l)) { const r = runs[runs.length - 1]; if (r && l.t - r.b <= 1 && r.who === l.who) r.b = l.t; else runs.push({ a: l.t, b: l.t, who: l.who }); }
  for (const r of runs) {
    const dur = r.b - r.a, me = slot(r.who); if (dur < 4 || K.some(k => k.of === me && k.t > r.a && k.t < r.b + 2)) continue;
    const rate = {}; for (let t = r.a; t <= r.b; t += .5) for (const e of w.them) if (flying(e, t)) { const g = geoAt(w, e, me, t); if (g.r < 2000 && g.off < .62 && g.tail < 1.7) rate[e.slot] = (rate[e.slot] || 0) + 1; } const id = Object.entries(rate).sort((a, b) => b[1] - a[1])[0], e = id && slot(id[0]), E = e ? slotName(w, e) : '적', shot_ = e && K.find(k => k.of === e && Math.abs(k.t - r.b) < 2), aid = e && !shot_ && w.us.find(m => m !== me && flying(m, r.b) && (g => g.r < 1300 && g.off < .6 && g.tail < 1.2)(geoAt(w, m, e, r.b))), hurt = w.hitLog.filter(h => h.on === me && h.t >= r.a && h.t <= r.b + .3).length, n = mean(cut(r.a, r.b), l => Math.abs(l.n)), some_ = Object.keys(rate).length > 1;
    const out = shot_ ? shot_.tag === 'me' ? `${objOf(E)} 직접 떨어뜨려 벗어났습니다.` : shot_.by ? `${subjOf(slotName(w, shot_.by))} ${objOf(E)} 떨어뜨려 줬습니다.` : `${subjOf(E)} 떨어져 벗어났습니다.` : aid ? `${subjOf(slotName(w, aid))} 그 적의 뒤에 붙어 떼어 냈습니다.` : n > 2.6 ? '계속 꺾어서 떨쳐 냈습니다.' : '적이 다른 쪽으로 돌아갔습니다.';
    r.out = out; add_(r.a, 'tail', `${E}에게 뒤를 잡힘`, `${Math.round(dur)}초 동안 쫓겼습니다.${some_ && Object.values(rate).sort((a, b) => b - a)[1] > 5 ? ' 두 대가 함께 붙은 때도 있었습니다.' : ''}${hurt ? ` 그사이 ${hurt}발을 맞았습니다.` : ''} ${out}`, { side: 'foe', w: 5.5 + Math.min(2, dur / 8), fix: dur > 8 && !shot_ && !aid && left(w.us, r.a) > 1 ? '[Q로|요기 버튼으로] 엄호를 부르면 요기가 그 적부터 상대합니다.' : '' });
  }

  // 命令と失速
  for (const q of w.orders) { const t1 = Math.min(T1, q.t + 30), n = K.filter(k => k.tag === 'mate' && k.of.team && k.how !== 'crash' && k.t > q.t && k.t <= t1).length, m = left(w.us, q.t) - 1; add_(q.t, 'order', `명령: ${ORDER[q.k].name}`, n ? `그 뒤 ${Math.round(t1 - q.t)}초 안에 요기가 ${n}대를 떨어뜨렸습니다.` : `요기 ${m}대가 따랐습니다.`, { w: n ? 5.2 : 4.2 }); }
  let was = 0; for (const l of L) { if (l.st && !was && !dead(l)) add_(l.t, 'stall', '실속', `${U.spd(l.V, l.h)}까지 느려져 조종이 듣지 않았습니다.`, { w: 6, side: 'foe', fix: '속도 숫자가 노랗게 바뀌면 당기는 힘을 풀고 기수를 내리세요.' }); was = l.st; }

  // 決着と転機。数の差が最後に自分の側(相手の側)へ傾いた撃墜を転機とする
  const [head, why] = w.over ? explainTeam(w, U) : ['', ''], sign = !w.over ? 0 : w.over.win ? 1 : w.over.lose ? -1 : w.over.pts > 4 ? 1 : w.over.pts < -4 ? -1 : 0; notes.push({ t: T1, k: 'end', head, body: why, side: sign > 0 ? 'me' : sign < 0 ? 'foe' : 'both', w: 10 });
  let D = 0, key = w.over?.duty && /lost|stopped/.test(w.over.duty.why) ? K.filter(k => k.ward).pop() : null; if (!key) for (const k of K) { if (k.ward) continue; const d0 = D; D += k.of.team ? 1 : -1; if (sign && d0 * sign <= 0 && D * sign > 0) key = k; else if (sign && D * sign <= 0) key = null; }
  const big = key && notes.find(n => n.kill === key); if (big) { big.big = true; big.w = 9.6; }

  // 重い順に14個まで。同じ種類が近い時刻に続く時は重い方だけ
  notes.sort((a, b) => b.w - a.w); const keep_ = []; for (const n of notes) { if (keep_.length >= 14) break; if (n.k !== 'end' && n.k !== 'down' && n.k !== 'fox' && keep_.some(k => k.k === n.k && Math.abs(k.t - n.t) < 3)) continue; keep_.push(n); } keep_.sort((a, b) => a.t - b.t || a.w - b.w);

  // 図の上の帯
  const raw = L.map(l => (l.tail - l.off) / Math.PI), adv = raw.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 5); j <= Math.min(last, i + 5); j++) { s += raw[j]; n++; } return s / n; }), state = L.map((l, i) => l.t < hot0 || dead(l) ? 0 : l.dg ? -1 : adv[i] > .28 && l.d < 2600 ? 1 : 0), held = k => state.filter(s => s === k).length / 10;

  // 機体ごとの表
  const flown = new Set(w.turns.map(q => q.slot)), cols = ['', '격추', '기총 명중', '결과'], rows = [...w.us, ...w.them, ...w.wards].map(o => { const k = K.find(k => k.of === o); return [flown.has(o.slot) ? alone ? '나' : `나(${o.no}번기)` : slotName(w, o), o.ward ? '' : `${o.kills}`, o.ward ? '' : o.fired ? `${o.hits}/${o.fired}` : '없음', k ? `${mmss(k.t)} ${k.how === 'crash' ? '충돌' : k.how === 'ground' ? '추락' : o.team ? '격추' : '격추당함'}` : `생존 ${Math.max(1, Math.ceil(o.hp))}%`]; });

  // 助言。はっきりした物から3つまで
  const tips = [], tip = (v, s, good) => tips.push([v, s, !!good]), H = L.filter(l => l.t >= hot0 && !dead(l)), slow = H.filter(l => l.V < l.mvs * .78).length / Math.max(1, H.length), vs = U.spd(mean(H, l => l.mvs) * .78, mean(H, l => l.h)), back = held(-1), front = held(1), stalls = notes.filter(n => n.k === 'stall').length, gun = w.events.filter(e => e.k === 'gun' && e.by === 'me'), fired = gun.reduce((s, e) => s + e.n, 0), hits = gun.reduce((s, e) => s + e.hits, 0), far = fired ? gun.reduce((s, e) => s + at((e.t + e.t1) / 2).d * e.n, 0) / fired : 0, saves = K.filter(k => k.missed).length, mineK = K.filter(k => k.of.team && !k.ward && k.tag === 'me' && k.how !== 'crash').length, matesK = K.filter(k => k.of.team && k.tag === 'mate' && k.how !== 'crash').length, foxes = w.events.filter(e => e.k === 'fox' && e.by === 'me'), bare = K.some(k => k.me && k.how === 'msl' && k.m && LOADOUT[k.of.type] && !coped(w, k.m).flares), told = new Set(w.orders.map(q => q.k)), mateT = w.us.reduce((s, o) => s + (flown.has(o.slot) ? 0 : (o.down || T1) - hot0), 0);
  if (saves) tip(9, `쫓기던 요기 ${saves}대를 가까이에서 잃었습니다. 도와 달라는 말이 나오면 [T로|구하기를 눌러] 요기를 쫓는 적을 고르세요. 그 적이 바로 표적이 됩니다.`);
  if (bare) tip(8.6, '미사일에 맞을 때 플레어를 쓰지 않았습니다. 경보가 울리면 [G와 1번을 함께 누르세요|플레어를 누르고 미사일 쪽으로 세게 꺾으세요].');
  if (stalls) tip(8.4, `실속이 ${stalls}번 있었습니다. 속도 숫자가 노랗게 바뀌는 순간이 당기는 힘을 풀 때입니다.`);
  if (back > 12 && !alone && !told.has('cover')) tip(8, `뒤를 잡힌 시간이 ${Math.round(back)}초입니다. 이때 [Q로|요기 버튼으로] 엄호를 부르면 요기가 나를 쫓는 적부터 상대합니다.`);
  else if (back > 15 && back > front) tip(7, `뒤를 잡힌 시간이 ${Math.round(back)}초로, 적의 뒤를 잡은 ${Math.round(front)}초보다 깁니다. 적이 ${U.dist(1000)} 안에 들어오기 전에 [1번 |]브레이크 턴으로 꺾으세요.`);
  if (alone && !w.duty && !w.over?.win && T1 > 20) tip(6.8, '한 대를 오래 쫓으면 다른 한 대가 뒤로 돌아옵니다. 한 번 겨눠서 못 맞히면 [9번 |]이탈 가속으로 빠졌다가 다시 들어가세요.');
  if (slow > .34 && !w.over?.win) tip(7.6, `전투의 ${Math.round(slow * 100)}%를 ${vs}보다 느리게 보냈습니다. [Z로|덜 밀어서] 속도를 지키며 돌고, 느려지면 [9번으로|이탈 가속으로] 되찾으세요.`);
  if (!alone && !matesK && mateT > 60 && !told.has('mine') && !w.over?.win) tip(6.5, '요기가 한 대도 떨어뜨리지 못했습니다. [E로|요기 버튼의 공격으로] 내 표적을 함께 치게 하면 한 대씩 확실히 줄일 수 있습니다.');
  if (fired > 60 && far > 620 && hits / fired < .06) tip(6.2, `기총을 평균 ${U.dist(far)}에서 쐈습니다. ${U.dist(400)} 안쪽에서 짧게 끊어 쏘면 명중률이 크게 오릅니다.`);
  if (foxes.length > 1 && !foxes.some(e => e.m.dmg >= 3) && !foxes.some(e => e.m.live)) tip(6, '미사일이 모두 빗나갔습니다. [마름모가 노랗게 깜박일|미사일 버튼이 다 노래질] 때까지 기다렸다가 쏘세요.');
  if (w.over?.win && key && key.of.team && !key.ward) { const n = [left(w.us, key.t), left(w.them, key.t)]; if (n[1]) tip(4, `${mmss(key.t)}에 ${n[0]}대 ${n[1]}${n[1] === 3 ? '으로' : '로'} 앞선 뒤 수의 우위를 지켰습니다.`, 1); }
  if (mineK > 1) tip(3.6, `혼자서 ${mineK}대를 떨어뜨렸습니다.`, 1); if (w.over?.win && !alone && !K.some(k => !k.of.team && !k.ward)) tip(3.4, '요기를 한 대도 잃지 않았습니다.', 1);
  // 任務の助言。守る機体を撃った相手を、その時に自分が狙っていたかを見る
  if (w.duty) {
    const d = w.duty, shot_ = w.hitLog.filter(h => h.on.ward && !h.on.team && h.who), off = shot_.filter(h => at(h.t).tgt !== h.who.slot).length, name = w.wards[0]?.p.name, mineHit = w.hitLog.filter(h => !h.on.ward && !h.on.team && h.on.slot === at(h.t).who), flat_ = mineHit.filter(h => mean(cut(h.t - .8, h.t), l => Math.abs(l.n)) < 2).length, chase = H.length ? H.filter(l => { const o = slot(l.tgt); return o && !o.ward; }).length / H.length : 0;
    if (d.kind === 'guard' && shot_.length > 9 && off / shot_.length > .5) tip(w.over?.win ? 5 : 8.8, `${name}가 맞은 ${shot_.length}발${off === shot_.length ? '은 모두' : ` 가운데 ${off}발은`} 내가 다른 적을 볼 때 나왔습니다. 공격받고 있다는 말이 나오면 [T로|표적 버튼으로] 그 적부터 잡으세요.`);
    if (d.kind === 'hold' && !w.over?.win && mineHit.length > 3 && flat_ / mineHit.length > .5) tip(8.8, `내가 맞은 ${mineHit.length}발 가운데 ${flat_}발은 곧게 날 때 나왔습니다. 적이 ${U.dist(1000)} 안으로 들어오면 [1번|브레이크 턴]으로 꺾으세요.`);
    if (d.kind === 'stop' && !w.over?.win && chase > .3) tip(8.8, `전투의 ${Math.round(chase * 100)}%를 전투기를 쫓는 데 썼습니다. ${name}부터 떨어뜨려야 임무가 끝납니다.`);
    if (!tips.length) tip(1, w.over?.win ? '리뷰에서 위험했던 장면을 골라 보고, 그때 누가 누구를 쫓고 있었는지 살펴보세요.' : '승부처 장면을 느리게 돌려 보고, 그 2초 전에 누가 누구를 쫓고 있었는지 살펴보세요.');
  }
  if (!tips.length) tip(1, w.over?.win ? '같은 규모에서 베테랑을 상대하거나 2대4로 늘려 보세요.' : '승부처 장면을 느리게 돌려 보고, 그 2초 전에 누가 누구를 쫓고 있었는지 살펴보세요.');
  tips.sort((a, b) => b[0] - a[0]);

  const got = K.filter(k => k.of.team && !k.ward).length, lost = K.filter(k => !k.of.team && !k.ward).length, turn = !big || (alone && sign < 0) ? '' : key.of.team ? key.how === 'ground' ? `${subjOf(slotName(w, key.of))} 추락한` : `${key.tag === 'me' ? '내가' : subjOf(slotName(w, key.by))} ${objOf(slotName(w, key.of))} 떨어뜨린` : key.me ? '내가 격추당한' : `${subjOf(slotName(w, key.of))} ${key.how === 'ground' ? '추락한' : '떨어진'}`;
  const tally_ = got && lost ? `적 ${got}대를 떨어뜨리고 우리 편 ${lost}대를 잃었습니다.` : got ? `적 ${got}대를 떨어뜨렸습니다.` : lost ? alone ? '적을 떨어뜨리지 못했습니다.' : `우리 편 ${lost}대를 잃었습니다.` : w.duty ? '떨어진 전투기는 없습니다.' : '떨어진 기체는 없습니다.', big_ = w.duty?.kind === 'stop' ? K.filter(k => k.ward).length : 0, sum = `${mmss(T1)} 동안 ${big_ ? `${w.wards[0].p.name} ${big_}대를 떨어뜨렸습니다. ` : ''}${tally_} 내가 적의 뒤를 잡은 시간은 ${Math.round(front)}초, 뒤를 잡힌 시간은 ${Math.round(back)}초입니다.${turn ? ` 승부처는 ${mmss(key.t)}에 ${turn} 순간입니다.` : ''}`;
  return { head, sum, notes: keep_, tips: tips.slice(0, 3).map(t => ({ s: t[1], good: t[2] })), rows, cols, adv, state, T1 };
}
