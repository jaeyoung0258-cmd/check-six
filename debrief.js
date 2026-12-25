'use strict';
/* ==================================================================
   勝敗の理由:命中1発ごとに「なぜ当たったか」を分類し、いちばん多い原因を一文にする
   機体名は母音で終わる読みなので、助詞は 가/를/는/와 で固定
   U: 単位の書き方 { spd(m/s), alt(m) }
   ================================================================== */
const ENDS = { pilot: '조종석을 맞혔습니다', wing: '날개를 부러뜨렸습니다', tail: '꼬리날개를 부쉈습니다', fire: '불이 붙어 떨어졌습니다', engine: '엔진을 멈췄습니다', blast: '기체를 부쉈습니다', msl: '격추했습니다' };
const LOST = { pilot: '조종석에 맞았습니다', wing: '날개가 부러졌습니다', tail: '꼬리날개를 잃었습니다', fire: '불이 붙었습니다', engine: '엔진이 멈췄습니다', blast: '기체가 부서졌습니다', msl: '격추됐습니다' };
const ga = n => n + (/[LMNR013678]$/.test(n) ? '이' : '가');                       // 미사일 이름 뒤의 조사
const fromWhere = a => a < .7 ? '뒤에서' : a < 1.3 ? '뒤쪽 비스듬한 곳에서' : a < 2.2 ? '옆에서' : '정면에서';
/* 미사일 m 이 나는 동안 표적 쪽이 한 일 */
function dodged(w, m) {
  const side = m.by === w.me ? 'foe' : 'me', t1 = m.end ?? w.t, L = w.log.filter(l => l.t >= m.at && l.t <= t1), g = L.reduce((x, l) => Math.max(x, side === 'me' ? l.n : l.en), 0);
  return { flares: w.events.filter(e => e.k === 'flare' && e.by === side && e.t >= m.at - .3 && e.t <= t1).length, g };
}

function explain(w, U) {
  if (w.team) return explainTeam(w, U);
  const { me, foe, log: L, hitLog } = w, n = L.length, A = me.p.name, B = foe.p.name;
  const at = t => L[clamp(Math.round(t * 10), 0, n - 1)], span = (a, b) => { const r = L.filter(l => l.t >= a && l.t <= b); return r.length ? r : [at(a)]; };
  const top = (a, f) => a.reduce((x, l) => Math.max(x, f(l)), -1e9), low = (a, f) => a.reduce((x, l) => Math.min(x, f(l)), 1e9), mean = (a, f) => a.reduce((x, l) => x + f(l), 0) / a.length;
  const slowE = l => l.eV < l.evs * 1.55, slowM = l => l.V < l.vs * 1.55, turnE = l => l.en > 2.2, turnM = l => l.n > 2.2;

  // 命中を原因別に数え、いちばん多いものを選ぶ
  const tally = (by, judge) => {
    const c = {};
    for (const h of hitLog) if (h.by === by) { const why = judge(at(h.t), h.t); (c[why] = c[why] || []).push(h.t); }
    const best = Object.entries(c).sort((a, b) => b[1].length - a[1].length)[0] || ['none', [w.over.t]]; return { why: best[0], num: best[1].length, t: best[1] };
  };
  if (w.over.both) return me.why === 'crash' ? ['공중 충돌', '서로 피하지 않아 부딪혔습니다. 마주 볼 때는 조금 비켜서 지나가야 합니다.'] : ['동시 격추', '정면에서 서로 물러서지 않아 둘 다 맞았습니다.'];

  // 미사일이 결정타였는지: 미사일로 떨어졌거나, 미사일에 크게 다친 뒤 떨어졌을 때
  const rocket = o => o.blown && (o.why === 'msl' || o.blown.m.dmg > 45 || !hitLog.some(h => h.by === o.blown.by)), after = { fire: '명중했고, 불이 붙어 떨어졌습니다', engine: '명중해 엔진을 멈췄습니다' };
  if (w.over.win && rocket(foe)) {
    const m = foe.blown.m, d = dodged(w, m); return ['격추', `${U.dist(m.r0)} ${fromWhere(m.tail0)} 쏜 ${ga(m.K.name)} ${after[foe.why] || '명중했습니다'}. ${d.flares ? `${B}가 플레어를 ${d.flares}번 뿌렸지만 속지 않았습니다.` : foe.p && LOADOUT[foe.type] ? `${B}는 플레어를 쓰지 못했습니다.` : ''}`.trim()];
  }
  if (w.over.lose && rocket(me)) {
    const m = me.blown.m, d = dodged(w, m), n = me.flares > 0 || d.flares; return ['격추당함', `${B}가 ${U.dist(m.r0)} ${fromWhere(m.tail0)} 쏜 ${m.K.name}에 맞았습니다. ${d.flares ? d.g > me.p.tol * .8 ? '플레어와 급선회를 다 썼지만 너무 가까운 거리였습니다.' : '플레어는 뿌렸지만 선회가 약했습니다. 미사일 쪽으로 최대로 꺾어야 합니다.' : d.g > me.p.tol * .8 ? n ? '급선회만으로는 떨치지 못했습니다. 플레어를 함께 써야 합니다.' : '급선회로 떨치지 못했습니다.' : '피하는 기동 없이 날고 있었습니다.'}`];
  }
  if (w.over.win) {
    if (foe.crashed && !foe.why) return ['격추', foe.stalls ? `${B}가 낮은 고도에서 실속해 떨어졌습니다.` : `쫓기던 ${B}가 너무 낮게 내려가 부딪혔습니다.`];
    const c = tally('me', (k, t) => {
      const past = span(t - 4, t), old = span(t - 9, t);
      if (span(t - 2.5, t).some(l => l.est)) return 'stall';
      if (past.some(l => l.off > 1.7 && l.d < 900 && l.tail < 1) && k.off < .8) return 'over';
      if (k.tail < .6) return k.eh - k.h > 220 ? 'above' : 'nose';
      if (slowE(k) && old.some(turnE) && top(old, l => l.eV) - k.eV > 25) return 'slow';
      if (old.some(l => l.h - k.h > 350 && k.V - l.V > 12)) return 'dive';
      if (k.tail > 2.4 && mean(span(t - 1.2, t), l => Math.abs(l.en)) < 2.2) return 'flee';
      return k.tail > 2 ? 'six' : 'side';
    });
    const t = c.t[c.t.length - 1], k = at(t), t0 = c.t[0], from = top(span(t0 - 9, t), l => l.eV), hi = top(span(t - 9, t), l => l.h), end = ENDS[foe.why] || ENDS.blast, zip = foe.why === 'fire' ? `${c.num}발을 맞혀 ` : `${c.num}발로 `;
    return ['격추', {
      stall: `선회에 끌려온 ${B}가 ${U.spd(k.eV, k.eh)}에서 실속한 틈에 ${zip}${end}.`,
      slow: `${B}가 급선회로 ${U.num(from, k.eh)}→${U.spd(k.eV, k.eh)}까지 느려진 틈에 ${zip}${end}.`,
      over: `덤벼든 ${B}를 급선회로 지나치게 만든 뒤, 앞으로 나온 순간 ${zip}${end}.`,
      above: `위에서 내려오는 ${B} 쪽으로 먼저 기수를 들어 ${zip}${end}.`,
      nose: `정면으로 마주친 순간 먼저 겨눠 ${zip}${end}.`,
      dive: `고도 ${U.alt(hi - k.h)}를 속도로 바꿔 ${U.spd(k.V, k.h)}로 따라붙은 뒤 ${zip}${end}.`,
      flee: `곧게 달아나는 ${B}를 사거리 안에서 놓치지 않고 ${zip}${end}.`,
      six: `${B}의 꼬리를 잡고 거리 ${U.alt(k.d)}에서 ${zip}${end}.`
    }[c.why] || `${B}의 옆을 파고들어 ${zip}${end}.`];
  }

  if (w.over.lose) {
    if (me.crashed && !me.why) return ['추락', me.stall ? '낮은 고도에서 실속해 회복할 높이가 없었습니다.' : '너무 낮게 내려가 부딪혔습니다. 급강하에서는 속도가 빠를수록 일찍 당겨야 합니다.'];
    const c = tally('foe', (k, t) => {
      const old = span(t - 9, t), just = span(t - 1.5, t);
      if (span(t - 2.5, t).some(l => l.st)) return 'stall';
      if (slowM(k) && old.some(l => k.h - l.h > 350 && l.V - k.V > 18)) return 'climb';
      if (k.off < .6 && k.tail < .6) return 'nose';
      if (slowM(k)) return 'slow';
      if (mean(just, l => Math.abs(l.n)) < 2.2) return 'straight';
      return 'late';
    });
    const t = c.t[c.t.length - 1], k = at(t), all = foe.hits, part = c.num < all ? `맞은 ${all}발 중 ${c.num}발이` : `맞은 ${all}발 모두`, floor = low(span(t - 9, t), l => l.h), end = LOST[me.why] || LOST.blast;
    return ['격추당함', {
      stall: `${U.spd(low(span(c.t[0] - 4, t), l => l.V), k.h)}까지 느려져 실속했고, 조종이 안 되는 사이에 ${end}.`,
      climb: `${B}를 따라 ${U.alt(k.h - floor)}를 올라가다 ${U.spd(k.V, k.h)}까지 느려졌을 때 ${end}.`,
      slow: `급선회로 속도를 다 써서 ${U.spd(k.V, k.h)}까지 느려졌고, 피할 힘이 없을 때 ${end}.`,
      nose: `${part} 정면 대결에서였습니다. 마주 보고 쏘면 서로 맞기 쉽습니다.`,
      straight: `${part} 곧게 날 때였습니다. 뒤를 잡히면 바로 급선회해야 합니다.`
    }[c.why] || `뒤로 파고든 ${B}를 떨쳐 내지 못해 ${end}.`];
  }

  // 時間切れ:与えた損傷と、相手の後ろを取っていた時間で判定
  const p = w.over.pts, mm = '2분 30초 동안 결판이 나지 않았습니다.', em = Math.round(w.edge.me), ee = Math.round(w.edge.foe), dm = Math.round(100 - foe.hp), de = Math.round(100 - me.hp);
  const why = Math.abs(dm - de) * .3 >= Math.abs(em - ee) ? `손상은 상대 ${dm}%, 나 ${de}%입니다.` : `상대 뒤를 잡은 시간이 나 ${em}초, 상대 ${ee}초입니다.`;
  return [p > 4 ? '판정승' : p < -4 ? '판정패' : '무승부', `${mm} ${me.ammo <= 0 ? '탄을 다 썼습니다. ' : ''}${why}`];
}
