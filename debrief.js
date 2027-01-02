'use strict';
/* ==================================================================
   勝敗の理由:命中1発ごとに「なぜ当たったか」を分類し、いちばん多い原因を一文にする
   機体名は母音で終わる読みなので、助詞は 가/를/는/와 で固定
   U: 単位の書き方 { spd(m/s), alt(m) }
   ================================================================== */
const ENDS = { pilot: $t('debrief_1'), wing: $t('debrief_2'), tail: $t('debrief_3'), fire: $t('debrief_4'), engine: $t('debrief_5'), blast: $t('debrief_6'), msl: $t('debrief_7') };
const LOST = { pilot: $t('debrief_8'), wing: $t('debrief_9'), tail: $t('debrief_10'), fire: $t('debrief_11'), engine: $t('debrief_12'), blast: $t('debrief_13'), msl: $t('debrief_14') };
const fromWhere = a => a < .7 ? $t('debrief_15') : a < 1.3 ? $t('debrief_16') : a < 2.2 ? $t('debrief_17') : $t('debrief_18');
/* 미사일 m 이 나는 동안 표적 쪽이 한 일 */
function dodged(w, m) {
  const side = m.by === w.me ? 'foe' : 'me', t1 = m.end ?? w.t, L = w.log.filter(l => l.t >= m.at && l.t <= t1), g = L.reduce((x, l) => Math.max(x, side === 'me' ? l.n : l.en), 0);
  const F = w.events.filter(e => e.k === 'flare' && e.by === side && e.t >= m.at - .3 && e.t <= t1); return { flares: F.length, early: side === 'me' && F.length > 0 && !F.some(e => e.key), g };      // early: まき時を待たずにまいた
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
  if (w.over.both) return me.why === 'crash' ? [$t('debrief_19'), $t('debrief_20')] : [$t('debrief_21'), $t('debrief_22')];

  // 미사일이 결정타였는지: 미사일로 떨어졌거나, 미사일에 크게 다친 뒤 떨어졌을 때
  const rocket = o => o.blown && (o.why === 'msl' || o.blown.m.dmg > 45 || !hitLog.some(h => h.by === o.blown.by)), after = { fire: $t('debrief_23'), engine: $t('debrief_24') };
  if (w.over.win && rocket(foe)) {
    const m = foe.blown.m, d = dodged(w, m); return [$t('debrief_25'), $t('debrief_31', U.dist(m.r0), fromWhere(m.tail0), m.K.name, after[foe.why] || $t('debrief_28'), d.flares ? $t(m.K.radar ? 'debrief_71' : 'debrief_29', B, d.flares) : foe.p && sows(foe.type) && !m.K.radar ? $t('debrief_30', B) : '').trim()];
  }
  if (w.over.lose && rocket(me)) {
    const m = me.blown.m, d = dodged(w, m), n = me.flares > 0 || d.flares; return [$t('debrief_32'), $t('debrief_38', B, U.dist(m.r0), fromWhere(m.tail0), m.K.name, m.K.radar ? $t(d.flares ? 'debrief_73' : 'debrief_72') : m.K.balk ? $t('debrief_74') : d.early ? $t('debrief_70') : d.flares ? d.g > me.p.tol * .8 ? $t('debrief_33') : $t('debrief_34') : d.g > me.p.tol * .8 ? n ? $t('debrief_35') : $t('debrief_36') : $t('debrief_37'))];
  }
  if (w.over.win) {
    if (foe.crashed && !foe.why) return [$t('debrief_25'), foe.stalls ? $t('debrief_39', B) : $t('debrief_40', B)];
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
    const t = c.t[c.t.length - 1], k = at(t), t0 = c.t[0], from = top(span(t0 - 9, t), l => l.eV), hi = top(span(t - 9, t), l => l.h), end = ENDS[foe.why] || ENDS.blast, zip = foe.why === 'fire' ? `${$t('debrief_41', c.num)} ` : `${$t('debrief_42', c.num)} `;
    return [$t('debrief_25'), {
      stall: $t('debrief_43', B, U.spd(k.eV, k.eh), zip, end),
      slow: $t('debrief_44', B, U.num(from, k.eh), U.spd(k.eV, k.eh), zip, end),
      over: $t('debrief_45', B, zip, end),
      above: $t('debrief_46', B, zip, end),
      nose: $t('debrief_47', zip, end),
      dive: $t('debrief_48', U.alt(hi - k.h), U.spd(k.V, k.h), zip, end),
      flee: $t('debrief_49', B, zip, end),
      six: $t('debrief_50', B, U.alt(k.d), zip, end)
    }[c.why] || $t('debrief_51', B, zip, end)];
  }

  if (w.over.lose) {
    if (me.crashed && !me.why) return [$t('debrief_52'), me.stall ? $t('debrief_53') : $t('debrief_54')];
    const c = tally('foe', (k, t) => {
      const old = span(t - 9, t), just = span(t - 1.5, t);
      if (span(t - 2.5, t).some(l => l.st)) return 'stall';
      if (slowM(k) && old.some(l => k.h - l.h > 350 && l.V - k.V > 18)) return 'climb';
      if (k.off < .6 && k.tail < .6) return 'nose';
      if (slowM(k)) return 'slow';
      if (mean(just, l => Math.abs(l.n)) < 2.2) return 'straight';
      return 'late';
    });
    const t = c.t[c.t.length - 1], k = at(t), all = foe.hits, part = c.num < all ? $t('debrief_55', all, c.num) : $t('debrief_56', all), floor = low(span(t - 9, t), l => l.h), end = LOST[me.why] || LOST.blast;
    return [$t('debrief_32'), {
      stall: $t('debrief_57', U.spd(low(span(c.t[0] - 4, t), l => l.V), k.h), end),
      climb: $t('debrief_58', B, U.alt(k.h - floor), U.spd(k.V, k.h), end),
      slow: $t('debrief_59', U.spd(k.V, k.h), end),
      nose: $t('debrief_60', part),
      straight: $t('debrief_61', part)
    }[c.why] || $t('debrief_62', B, end)];
  }

  // 時間切れ:与えた損傷と、相手の後ろを取っていた時間で判定
  const p = w.over.pts, mm = $t(w.quit === 1 ? 'debrief_75' : 'debrief_63', spanOf(w.limit)), em = Math.round(w.edge.me), ee = Math.round(w.edge.foe), dm = Math.round(100 - foe.hp), de = Math.round(100 - me.hp);
  const why = Math.abs(dm - de) * .3 >= Math.abs(em - ee) ? $t('debrief_64', dm, de) : $t('debrief_65', em, ee);
  return [p > 4 ? $t('debrief_66') : p < -4 ? $t('debrief_67') : $t('debrief_68'), `${mm} ${me.ammo <= 0 && w.quit !== 1 ? $t('debrief_69') : ''}${why}`];
}
