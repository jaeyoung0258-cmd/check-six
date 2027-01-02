'use strict';
/* ==================================================================
   編隊戦の結果と、戦闘リビューの分析。記録だけを読んで文にする。画面には依存しない
   返す形は debrief.js の explain、analyze.js の analyze と同じ。機体名と「○번기」は母音で終わるので、助詞は 가/를/는/와
   ================================================================== */
const MATE_TONE = [.40, .78, 1.15], HURT = { gun: $t('teamlog_1'), msl: $t('teamlog_2') };
const slotName = (w, o) => o.team || o.ward ? whoIs(w, o) : $t('teamlog_3', o.no);
/* その時刻の呼び名。自分が乗っていた機体は「나」 */
const nameAt = (w, o, now) => !o.team && o.slot === seatAt(w, now) ? $t('teamlog_4') : slotName(w, o);
const subjOf = s => s === $t('teamlog_4') ? $t('teamlog_5') : s === $t('teamlog_6') ? $t('teamlog_7') : $t('teamlog_8', s), objOf = s => s === $t('teamlog_6') ? $t('teamlog_9') : s === $t('teamlog_4') ? $t('teamlog_10') : $t('teamlog_11', s), andOf = s => s === $t('teamlog_6') ? $t('teamlog_12') : s === $t('teamlog_4') ? $t('teamlog_13') : $t('teamlog_14', s);
const tapeAt = (w, o, now) => { const R = w.tape[o.slot]; return R[clamp(Math.round((now - STEP) / TAPE), 0, R.length - 1)]; };
/* a から b を見た距離と角度。tail は b の真後ろから撃つと 0、正面からは π */
function geoAt(w, a, b, now) { const p = tapeAt(w, a, now), q = tapeAt(w, b, now), P = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], r = len(P) || 1, d = mul(P, 1 / r); return { r, tail: between([q[3], q[4], q[5]], d), off: between([p[3], p[4], p[5]], d) }; }
/* 表的が避けるためにしたこと */
function coped(w, m) { const t1 = m.end ?? w.t, R = w.tape[m.prey.slot], i = q => clamp(Math.round(q / TAPE), 0, R.length - 1); let g = 0; for (let k = i(m.now); k <= i(m.now + t1 - m.at); k++) g = Math.max(g, R[k][10]); const F = w.events.filter(e => e.k === 'flare' && e.who === m.prey && e.t >= m.at - .3 && e.t <= t1); return { flares: F.length, early: m.prey === w.me && F.length > 0 && !F.some(e => e.key), g }; }
const spanOf = s => { const m = Math.floor(s / 60), q = Math.round(s % 60); return `${m ? $t('teamlog_15', m) : ''}${m && q ? ' ' : ''}${q || !m ? $t('teamlog_16', q) : ''}`; };

/* 自分の機体が落ちた理由を一文で */
function whyFell(w, U, k) {
  const L = w.log, n = L.length, at = t => L[clamp(Math.round(t * 10), 0, n - 1)], cut = (a, b) => { const q = L.filter(l => l.t >= a && l.t <= b && l.who === k.of.slot); return q.length ? q : [at(b)]; }, by = k.by ? slotName(w, k.by) : $t('teamlog_6');
  if (k.how === 'crash') return $t('teamlog_17', andOf(by));
  if (k.how === 'ground') return cut(k.t - 4, k.t).some(l => l.st) ? $t('teamlog_18') : $t('teamlog_19');
  if (k.how === 'msl' && k.m) { const d = coped(w, k.m); return $t('teamlog_22', subjOf(by), U.dist(k.m.r0), fromWhere(k.m.tail0), k.m.K.name, evadeTip(k.m) ? '' : !d.flares && sows(k.of.type) ? $t('teamlog_20') : d.flares && d.g < k.of.p.tol * .7 ? $t('teamlog_21') : ''); }
  const h = w.hitLog.filter(h => h.on === k.of && h.t <= k.t).pop(), t = h ? h.t : k.t, l = at(t - .1), g = k.by ? geoAt(w, k.by, k.of, t) : null;
  if (cut(t - 2.5, t).some(l => l.st)) return $t('teamlog_23', by);
  if (g && g.tail > 2.3) return $t('teamlog_24', andOf(by));
  if (l.V < l.vs * 1.55) return $t('teamlog_25', U.spd(l.V, l.h), by);
  const q = cut(t - 1.5, t); if (q.reduce((s, l) => s + Math.abs(l.n), 0) / q.length < 2.2) return $t('teamlog_26', by);
  return $t('teamlog_27', objOf(by));
}

/* 任務の結果。守る機体や止める機体(w.wards)は、撃墜の数に入れない */
function explainDuty(w, U) {
  if (w.duty.kind === 'shadow') return shadowSum(w); if (w.duty.kind === 'strike') return [w.over.duty.ok ? $t('teamlog_28') : $t('teamlog_29'), strikeWhy(w)];
  const d = w.over.duty, W = w.wards, n = W.length, up = W.filter(o => o.alive), name = n ? W[0].p.name : '', B = w.them[0].p.name, left = w.them.filter(o => o.alive).length, got = w.kills.filter(k => k.of.team && !k.ward), lost = w.us.filter(o => !o.alive).length, mine = got.filter(k => k.tag === 'me' && k.how !== 'crash').length, end = w.kills.filter(k => k.me).pop(), T = spanOf(w.limit), hurt = up.length ? Math.round(up.reduce((s, o) => s + 100 - o.hp, 0) / up.length) : 100;
  const first = {
    saved: () => n > 1 ? up.length === n ? $t('teamlog_30', name, n) : $t('teamlog_31', name, n, up.length) : $t('teamlog_34', objOf(name), hurt ? $t('teamlog_32', hurt) : $t('teamlog_33')),
    lost: () => { const k = w.kills.filter(k => k.ward).pop(); return $t('teamlog_41', n > 1 ? $t('teamlog_35', name, n) : objOf(name), k ? ` ${$t('teamlog_40', n > 1 ? $t('teamlog_36') : '', mmss(k.t), k.by ? k.how === 'crash' ? $t('teamlog_42', andOf(slotName(w, k.by))) : $t('teamlog_38', slotName(w, k.by), HURT[k.how] || $t('teamlog_37')) : $t('teamlog_39'))}` : ''); },
    held: () => $t('teamlog_44', T), stopped: () => $t('teamlog_45', name, n, spanOf(w.t)),
    escaped: () => up.length === n ? $t('teamlog_46', name, n) : $t('teamlog_47', name, n, up.length),
    cleared: () => $t('teamlog_48', rollOf(w.them)), time: () => $t('teamlog_49', T, left),
    dead: () => $t('teamlog_52', w.us.length, d.why === 'dead' && w.duty.kind === 'hold' ? ` ${$t('teamlog_50', spanOf(w.t))}` : '', end ? ` ${$t('teamlog_51', whyFell(w, U, end))}` : '')
  }[d.why]();
  const tally = d.why === 'cleared' ? mine ? $t('teamlog_53', mine) : '' : got.length ? $t('teamlog_57', got.length, mine === got.length ? $t('teamlog_54') : mine ? $t('teamlog_55', mine) : $t('teamlog_56')) : '', toll = d.why === 'dead' ? '' : lost ? $t('teamlog_58', lost) : w.us.length > 1 ? $t('teamlog_59') : '';
  return [w.run ? $t('teamlog_60') : d.ok ? $t('teamlog_28') : $t('teamlog_29'), [first, tally, toll].filter(Boolean).join(' ')];
}

/* 勝敗とその中身 */
function explainTeam(w, U) {
  if (w.over.duty) return explainDuty(w, U);
  const K = w.kills, B = w.foe.p.name, n = w.them.length, alone = w.us.length === 1, got = K.filter(k => k.of.team), lost = K.length - got.length, by = tag => got.filter(k => k.tag === tag && k.how !== 'crash').length, mine = by('me'), mates = by('mate'), hit = got.filter(k => k.how === 'crash').length, self = got.length - mine - mates - hit;
  const parts = [mine && $t('teamlog_61', mine), mates && $t('teamlog_62', mates), hit && $t('teamlog_63', hit), self && $t('teamlog_64', self)].filter(Boolean).join(', '), toll = lost ? $t('teamlog_58', lost) : $t('teamlog_59'), end = K.filter(k => k.me).pop();
  if (w.over.win) {
    const all_ = $t('teamlog_11', rollOf(w.them)); if (alone) return [$t('teamlog_65'), hit || self ? $t('teamlog_66', all_, parts) : $t('teamlog_67', all_)];
    return [$t('teamlog_65'), `${mine === n ? $t('teamlog_68', all_) : mates === n ? $t('teamlog_69', all_) : $t('teamlog_70', all_, parts)} ${toll}`];
  }
  if (w.over.lose) {
    const why = end ? ` ${alone ? whyFell(w, U, end) : $t('teamlog_51', whyFell(w, U, end))}` : '';
    if (alone) return [$t('teamlog_72'), `${got.length ? $t('teamlog_73', n, got.length) : $t('teamlog_74', n)}${why}`];
    return [$t('teamlog_72'), $t('teamlog_80', w.us.length, !got.length ? $t('teamlog_75') : mine === got.length ? $t('teamlog_76', mine) : $t('teamlog_79', got.length, mine ? $t('teamlog_77', mine) : $t('teamlog_78')), why)];
  }
  if (w.over.both) return [$t('teamlog_81'), K[K.length - 1].how === 'crash' ? $t('teamlog_82') : $t('teamlog_83')];
  const a = w.us.filter(o => o.alive), b = w.them.filter(o => o.alive), hurt = L => 100 - L.reduce((s, o) => s + Math.max(0, o.hp), 0) / L.length, d = hurt(a) - hurt(b), p = w.over.pts;
  return [p > 4 ? $t('teamlog_84') : p < -4 ? $t('teamlog_85') : $t('teamlog_81'), $t('teamlog_92', spanOf(w.limit), alone ? $t('teamlog_13') : $t('teamlog_86', a.length), b.length, mine ? ` ${$t('teamlog_87', mine)}` : '', a.length === b.length && Math.abs(d) > 8 ? ` ${$t('teamlog_91', alone ? $t('teamlog_5') : $t('teamlog_88'), d > 0 ? $t('teamlog_89') : $t('teamlog_90'))}` : '')];
}

/* ---------- 리뷰용 분석 ---------- */
function analyzeTeam(w, U) {
  const L = w.log, K = w.kills, last = L.length - 1, T1 = w.over ? w.over.t : w.t, notes = [], alone = w.us.length === 1; if (last < 5) return { sum: '', notes: [], tips: [], rows: [], cols: [], adv: [], state: [], T1 };
  const at = t => L[clamp(Math.round(t * 10), 0, last)], cut = (a, b) => { const q = L.filter(l => l.t >= a && l.t <= b); return q.length ? q : [at(a)]; }, mean = (a, f) => a.reduce((s, l) => s + f(l), 0) / Math.max(1, a.length), add_ = (t, k, head, body, o = {}) => notes.push({ t, k, head, body, side: 'me', w: 5, ...o });
  const slot = s => w.all.find(o => o.slot === s), flying = (o, t) => !o.down || o.down > t, left = (T, t) => T.filter(o => flying(o, t)).length, hot0 = w.pass || 0, gone_ = K.filter(k => k.me).map(k => [k.t, (w.turns.find(q => q.t > k.t) || { t: 1e9 }).t]), dead = l => gone_.some(([a, b]) => l.t > a && l.t < b);
  const where = g => $t('teamlog_224', U.dist(g.r), fromWhere(g.tail)), chasedFor = k => k.chased >= 3 ? $t('teamlog_93', Math.round(k.chased)) : '';

  // 初めのすれ違い
  if (w.pass) { const l = at(w.pass); add_(w.pass, 'merge', $t('teamlog_94'), $t('teamlog_97', alone ? $t('teamlog_95') : $t('teamlog_96', w.us.length), w.them.length, U.spd(l.V, l.h), U.alt(l.h)), { side: 'both', w: 4 }); }

  // 落ちた機体。空中衝突は1組で1つにまとめる
  for (const k of K) {
    if (k.ward || k.by?.ward) {                 // 守る機体・止める機体。ぶつかった戦闘機もここで書く
      const o = k.of, name = k.me ? $t('teamlog_4') : slotName(w, o), B = k.by ? k.tag === 'me' ? $t('teamlog_4') : slotName(w, k.by) : '', n = k.by ? w.hitLog.filter(h => h.who === k.by && h.on === o).length : 0, bad = !o.team;
      if (k.how === 'crash') { if (!k.ward || !K.some(q => q.how === 'crash' && q.of === k.by && q.by === o)) add_(k.t, 'down', $t('teamlog_98', andOf(name), B), k.ward ? $t('teamlog_99') : $t('teamlog_100', B), { side: bad ? 'foe' : 'me', w: 8, kill: k }); continue; }
      add_(k.t, 'down', bad ? $t('teamlog_101', name) : B === $t('teamlog_4') ? $t('teamlog_102', name) : B ? $t('teamlog_103', subjOf(B), name) : $t('teamlog_104', name), k.how === 'msl' && k.m ? $t('teamlog_105', U.dist(k.m.r0), fromWhere(k.m.tail0), k.m.K.name) : $t('teamlog_107', B && bad ? `${$t('teamlog_106', B)} ` : '', n), { side: bad ? 'foe' : 'me', w: 9, kill: k, m: k.m }); continue;
    }
    const of = k.of, by = k.by, byMe = k.tag === 'me', name = k.me ? $t('teamlog_4') : slotName(w, of), hits = by ? w.hitLog.filter(h => h.who === by && h.on === of) : [], g = by && k.how !== 'ground' ? geoAt(w, by, of, hits.length ? hits[hits.length - 1].t : k.now) : null, B = by ? byMe ? $t('teamlog_4') : slotName(w, by) : '';
    if (k.how === 'crash') { if (of.team) continue; add_(k.t, 'down', k.me ? $t('teamlog_108', andOf(B)) : $t('teamlog_98', andOf(name), B), k.me ? $t('teamlog_109') : $t('teamlog_110'), { side: 'both', w: k.me ? 9 : 7.5, kill: k, fix: k.me ? $t('teamlog_111') : '' }); continue; }
    if (of.team) {
      if (k.how === 'ground') { add_(k.t, 'down', $t('teamlog_104', name), by ? $t('teamlog_114', B === $t('teamlog_4') ? $t('teamlog_112') : $t('teamlog_113', B)) : $t('teamlog_115'), { w: byMe ? 8.5 : 7, kill: k }); continue; }
      const how = k.how === 'msl' && k.m ? $t('teamlog_118', U.dist(k.m.r0), fromWhere(k.m.tail0), k.m.K.name) : $t('teamlog_119', where(g), hits.length);
      add_(k.t, 'down', byMe ? $t('teamlog_102', name) : $t('teamlog_103', subjOf(B), name), `${how}${k.how === 'gun' && k.why === 'fire' ? $t('teamlog_120') : ''}${k.chased >= 4 ? ` ${$t('teamlog_121', Math.round(k.chased))}` : ''}`, { w: byMe ? 9 : 7.5, kill: k, m: k.m }); continue;
    }
    if (k.me) { add_(k.t, 'down', $t('teamlog_60'), `${whyFell(w, U, k)}${k.chased >= 3 && k.how !== 'ground' ? ` ${chasedFor(k)}` : ''}`, { side: 'foe', w: 9, kill: k, m: k.m, fix: k.chased >= 5 && left(w.us, k.t) > 0 ? $t('teamlog_122') : k.how !== 'msl' || !k.m ? '' : evadeTip(k.m) || (sows(of.type) && !coped(w, k.m).flares ? $t('teamlog_123') : '') }); continue; }
    // 僚機。助けられたかどうかも見る
    const l = at(k.t), me = slot(l.who), mine = me && flying(me, k.t - .1) ? geoAt(w, me, of, k.now) : null, near = mine && mine.r < 3000, free = near && !cut(k.t - 3, k.t).some(l => l.dg), help = k.chased >= 2.5 && k.how !== 'ground', prey = slot(l.tgt);
    k.missed = help && free; add_(k.t, 'down', k.how === 'ground' ? $t('teamlog_104', name) : $t('teamlog_101', name), `${k.how === 'ground' ? by ? $t('teamlog_125', B) : $t('teamlog_115') : k.how === 'msl' && k.m ? $t('teamlog_126', subjOf(B), U.dist(k.m.r0), fromWhere(k.m.tail0), k.m.K.name) : $t('teamlog_127', subjOf(B), where(g), hits.length)}${help ? ` ${chasedFor(k)}` : ''}${mine && help ? near && !free ? $t('teamlog_128') : prey === by ? ` ${$t('teamlog_129', U.dist(mine.r))}` : prey && flying(prey, k.t) ? ` ${$t('teamlog_130', U.dist(mine.r), objOf(slotName(w, prey)))}` : ` ${$t('teamlog_131', U.dist(mine.r))}` : ''}`, { side: 'foe', w: 7.5 + (k.missed ? .6 : 0), kill: k, fix: k.missed ? $t('teamlog_132', objOf(B)) : '' });
  }
  // 乗り換え
  for (const q of w.turns.slice(1)) { const o = slot(q.slot), l = at(q.t + .1), n = left(w.them, q.t); add_(q.t, 'swap', $t('teamlog_133', o.no), $t('teamlog_134', U.spd(l.V, l.h), U.alt(l.h), left(w.us, q.t), n), { w: 6.5 }); }

  // ミサイル。撃墜になった弾は上に書いた
  for (const e of w.events) if (e.k === 'fox' && e.by !== 'mate') {
    const m = e.m, k = m.K, hit = m.dmg >= 3, over = m.live && w.over, fatal = K.some(q => q.m === m && q.of === m.prey); if (fatal) continue; const pos = $t('teamlog_135', U.dist(m.r0), fromWhere(m.tail0));
    if (e.by === 'me') add_(m.at, 'fox', $t('teamlog_139', k.name, hit ? $t('teamlog_136') : over ? $t('teamlog_137') : $t('teamlog_138')), $t('teamlog_142', slotName(w, m.prey), pos, hit ? $t('teamlog_140', Math.min(100, Math.round(m.dmg))) : over ? $t('teamlog_141') : `${WHY_LOST[m.why] || WHY_LOST.past}.`), { w: hit ? 7 : 6, fix: hit || over ? '' : nextShot(m), m });
    else if (m.prey.slot === seatAt(w, m.now)) { const d = coped(w, m), act = [d.g > m.prey.p.tol * .7 && $t('teamlog_144'), d.flares && $t(k.radar ? 'teamlog_225' : 'teamlog_145', d.flares)].filter(Boolean);
      add_(m.at, 'fox', $t('teamlog_149', k.name, hit ? $t('teamlog_146') : over ? $t('teamlog_147') : $t('teamlog_148')), `${subjOf(slotName(w, m.by))} ${pos} ${act.length === 2 ? `${$t(k.radar ? 'teamlog_226' : 'teamlog_150', d.flares)} ` : act.length ? act[0] + '. ' : $t('teamlog_151')}${hit ? $t('teamlog_152', Math.min(100, Math.round(m.dmg))) : over ? '' : m.why === 'flare' ? $t('teamlog_153') : k.radar ? shookBy(m) : $t('teamlog_154')}`.trim(), { side: 'foe', w: hit ? 7.5 : 6, fix: !hit ? '' : evadeTip(m) ? evadeTip(m) : !d.flares && sows(m.prey.type) ? $t('teamlog_123') : d.g < m.prey.p.tol * .7 ? $t('teamlog_155') : '', m }); }
  }

  // 編隊の機動。呼んだ時に誰が追われていたかと、その後の15秒ほどに起きた事を書く
  for (const e of w.events) if (e.k === 'move' && e.mate && e.on) {
    const on = e.on, E = slotName(w, on), me = slot(seatAt(w, e.t)), P = [me, e.mate], call_ = o => o === me ? $t('teamlog_156') : $t('teamlog_3', o.no), sub_ = o => o === me ? $t('teamlog_5') : subjOf($t('teamlog_3', o.no)), prey = P.find(o => (g => g.r < 2000 && g.off < .62 && g.tail < 1.7)(geoAt(w, on, o, e.t))), end = Math.min(T1, (e.t1 || e.t) + 12), k = K.find(k => k.of === on && k.t >= e.t && k.t <= end), fell = K.find(k => P.includes(k.of) && k.by === on && k.t >= e.t && k.t <= end); let six = null;
    for (let t = e.t + 1.5; t <= end && !six; t += .5) { if (!flying(on, t)) break; const o = P.find(o => flying(o, t) && (g => g.r < 1400 && g.off < .7 && g.tail < 1.2)(geoAt(w, o, on, t))); if (o) six = [t, o]; }
    const then = k ? $t('teamlog_157', Math.max(1, Math.round(k.t - e.t)), k.by ? sub_(k.by) : '', objOf(E)) : fell ? $t('teamlog_158', sub_(fell.of)) : six ? $t('teamlog_159', Math.max(1, Math.round(six[0] - e.t)), sub_(six[1])) : $t('teamlog_160');
    add_(e.t, 'move', `${MOVE[e.id].name}`, $t('teamlog_162', prey ? `${$t('teamlog_161', subjOf(E), call_(prey))} ` : '', e.mate.no, then), { side: k || six && !fell ? 'me' : fell ? 'foe' : 'both', w: k ? 8 : fell ? 7.5 : 6.8 });
  }

  // 後ろに付かれていた時間。1秒以内の途切れはつなぐ
  const runs = []; for (const l of L) if (l.dg && !dead(l)) { const r = runs[runs.length - 1]; if (r && l.t - r.b <= 1 && r.who === l.who) r.b = l.t; else runs.push({ a: l.t, b: l.t, who: l.who }); }
  for (const r of runs) {
    const dur = r.b - r.a, me = slot(r.who); if (dur < 4 || K.some(k => k.of === me && k.t > r.a && k.t < r.b + 2)) continue;
    const rate = {}; for (let t = r.a; t <= r.b; t += .5) for (const e of w.them) if (flying(e, t)) { const g = geoAt(w, e, me, t); if (g.r < 2000 && g.off < .62 && g.tail < 1.7) rate[e.slot] = (rate[e.slot] || 0) + 1; } const id = Object.entries(rate).sort((a, b) => b[1] - a[1])[0], e = id && slot(id[0]), E = e ? slotName(w, e) : $t('teamlog_6'), shot_ = e && K.find(k => k.of === e && Math.abs(k.t - r.b) < 2), aid = e && !shot_ && w.us.find(m => m !== me && flying(m, r.b) && (g => g.r < 1300 && g.off < .6 && g.tail < 1.2)(geoAt(w, m, e, r.b))), hurt = w.hitLog.filter(h => h.on === me && h.t >= r.a && h.t <= r.b + .3).length, n = mean(cut(r.a, r.b), l => Math.abs(l.n)), some_ = Object.keys(rate).length > 1;
    const out = shot_ ? shot_.tag === 'me' ? $t('teamlog_163', objOf(E)) : shot_.by ? $t('teamlog_164', subjOf(slotName(w, shot_.by)), objOf(E)) : $t('teamlog_165', subjOf(E)) : aid ? $t('teamlog_166', subjOf(slotName(w, aid))) : n > 2.6 ? $t('teamlog_167') : $t('teamlog_168');
    r.out = out; add_(r.a, 'tail', $t('teamlog_169', E), $t('teamlog_172', Math.round(dur), some_ && Object.values(rate).sort((a, b) => b - a)[1] > 5 ? $t('teamlog_170') : '', hurt ? ` ${$t('teamlog_171', hurt)}` : '', out), { side: 'foe', w: 5.5 + Math.min(2, dur / 8), fix: dur > 8 && !shot_ && !aid && left(w.us, r.a) > 1 ? $t('teamlog_173') : '' });
  }

  // 命令と失速
  for (const q of w.orders) { const t1 = Math.min(T1, q.t + 30), n = K.filter(k => k.tag === 'mate' && k.of.team && k.how !== 'crash' && k.t > q.t && k.t <= t1).length, m = left(w.us, q.t) - 1; add_(q.t, 'order', $t('teamlog_174', ORDER[q.k].name), n ? $t('teamlog_175', Math.round(t1 - q.t), n) : $t('teamlog_176', m), { w: n ? 5.2 : 4.2 }); }
  let was = 0; for (const l of L) { if (l.st && !was && !dead(l)) add_(l.t, 'stall', $t('teamlog_177'), $t('teamlog_178', U.spd(l.V, l.h)), { w: 6, side: 'foe', fix: $t('teamlog_179') }); was = l.st; }

  // 決着と転機。数の差が最後に自分の側(相手の側)へ傾いた撃墜を転機とする
  const [head, why] = w.over ? explainTeam(w, U) : ['', ''], sign = !w.over ? 0 : w.over.win ? 1 : w.over.lose ? -1 : w.over.pts > 4 ? 1 : w.over.pts < -4 ? -1 : 0; notes.push({ t: T1, k: 'end', head, body: why, side: sign > 0 ? 'me' : sign < 0 ? 'foe' : 'both', w: 10 });
  let D = 0, key = w.over?.duty && /lost|stopped/.test(w.over.duty.why) ? K.filter(k => k.ward).pop() : null; if (!key) for (const k of K) { if (k.ward) continue; const d0 = D; D += k.of.team ? 1 : -1; if (sign && d0 * sign <= 0 && D * sign > 0) key = k; else if (sign && D * sign <= 0) key = null; }
  const big = key && notes.find(n => n.kill === key); if (big) { big.big = true; big.w = 9.6; }

  // 重い順に14個まで。同じ種類が近い時刻に続く時は重い方だけ
  notes.sort((a, b) => b.w - a.w); const keep_ = []; for (const n of notes) { if (keep_.length >= 14) break; if (n.k !== 'end' && n.k !== 'down' && n.k !== 'fox' && keep_.some(k => k.k === n.k && Math.abs(k.t - n.t) < 3)) continue; keep_.push(n); } keep_.sort((a, b) => a.t - b.t || a.w - b.w);

  // 図の上の帯
  const raw = L.map(l => (l.tail - l.off) / Math.PI), adv = raw.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 5); j <= Math.min(last, i + 5); j++) { s += raw[j]; n++; } return s / n; }), state = L.map((l, i) => l.t < hot0 || dead(l) ? 0 : l.dg ? -1 : adv[i] > .28 && l.d < 2600 ? 1 : 0), held = k => state.filter(s => s === k).length / 10;

  // 機体ごとの表
  const flown = new Set(w.turns.map(q => q.slot)), cols = ['', $t('teamlog_180'), $t('teamlog_181'), $t('teamlog_182')], rows = [...w.us, ...w.them, ...w.wards].map(o => { const k = K.find(k => k.of === o); return [flown.has(o.slot) ? alone ? $t('teamlog_4') : $t('teamlog_183', o.no) : slotName(w, o), o.ward ? '' : `${o.kills}`, o.ward ? '' : o.fired ? `${o.hits}/${o.fired}` : $t('teamlog_184'), k ? `${mmss(k.t)} ${k.how === 'crash' ? $t('teamlog_185') : k.how === 'ground' ? $t('teamlog_124') : o.team ? $t('teamlog_43') : $t('teamlog_60')}` : $t('teamlog_186', Math.max(1, Math.ceil(o.hp)))]; });

  // 助言。はっきりした物から3つまで
  const tips = [], tip = (v, s, good) => tips.push([v, s, !!good]), H = L.filter(l => l.t >= hot0 && !dead(l)), slow = H.filter(l => l.V < l.mvs * .78).length / Math.max(1, H.length), vs = U.spd(mean(H, l => l.mvs) * .78, mean(H, l => l.h)), back = held(-1), front = held(1), stalls = notes.filter(n => n.k === 'stall').length, gun = w.events.filter(e => e.k === 'gun' && e.by === 'me'), fired = gun.reduce((s, e) => s + e.n, 0), hits = gun.reduce((s, e) => s + e.hits, 0), far = fired ? gun.reduce((s, e) => s + at((e.t + e.t1) / 2).d * e.n, 0) / fired : 0, saves = K.filter(k => k.missed).length, mineK = K.filter(k => k.of.team && !k.ward && k.tag === 'me' && k.how !== 'crash').length, matesK = K.filter(k => k.of.team && k.tag === 'mate' && k.how !== 'crash').length, foxes = w.events.filter(e => e.k === 'fox' && e.by === 'me'), shot_ = K.filter(k => k.me && k.how === 'msl' && k.m).map(k => k.m), hard = shot_.find(m => evadeTip(m)), bare = shot_.some(m => !evadeTip(m) && sows(m.prey.type) && !coped(w, m).flares), told = new Set(w.orders.map(q => q.k)), mateT = w.us.reduce((s, o) => s + (flown.has(o.slot) ? 0 : (o.down || T1) - hot0), 0);
  if (saves) tip(9, $t('teamlog_187', saves));
  if (hard) tip(8.7, evadeTip(hard)); if (bare) tip(8.6, $t('teamlog_188')); if (shot_.some(m => !evadeTip(m) && coped(w, m).early)) tip(8.5, $t('analyze_124'));
  if (stalls) tip(8.4, $t('teamlog_189', stalls));
  if (back > 12 && !alone && !told.has('cover')) tip(8, $t('teamlog_190', Math.round(back)));
  else if (back > 15 && back > front) tip(7, $t('teamlog_191', Math.round(back), Math.round(front), U.dist(1000)));
  if (alone && !w.duty && !w.over?.win && T1 > 20) tip(6.8, $t('teamlog_192'));
  if (slow > .34 && !w.over?.win) tip(7.6, $t('teamlog_193', Math.round(slow * 100), vs));
  if (!alone && !matesK && mateT > 60 && !told.has('mine') && !w.over?.win) tip(6.5, $t('teamlog_194'));
  if (fired > 60 && far > 620 && hits / fired < .06) tip(6.2, $t('teamlog_195', U.dist(far), U.dist(400)));
  if (foxes.length > 1 && !foxes.some(e => e.m.dmg >= 3) && !foxes.some(e => e.m.live)) tip(6, $t('teamlog_196'));
  if (w.over?.win && key && key.of.team && !key.ward) { const n = [left(w.us, key.t), left(w.them, key.t)]; if (n[1]) tip(4, $t('teamlog_199', mmss(key.t), n[0], n[1]), 1); }
  if (mineK > 1) tip(3.6, $t('teamlog_200', mineK), 1); if (w.over?.win && !alone && !K.some(k => !k.of.team && !k.ward)) tip(3.4, $t('teamlog_201'), 1);
  // 任務の助言。守る機体を撃った相手を、その時に自分が狙っていたかを見る
  if (w.duty) {
    const d = w.duty, shot_ = w.hitLog.filter(h => h.on.ward && !h.on.team && h.who), off = shot_.filter(h => at(h.t).tgt !== h.who.slot).length, name = w.wards[0]?.p.name, mineHit = w.hitLog.filter(h => !h.on.ward && !h.on.team && h.on.slot === at(h.t).who), flat_ = mineHit.filter(h => mean(cut(h.t - .8, h.t), l => Math.abs(l.n)) < 2).length, chase = H.length ? H.filter(l => { const o = slot(l.tgt); return o && !o.ward; }).length / H.length : 0;
    if (d.kind === 'guard' && shot_.length > 9 && off / shot_.length > .5) tip(w.over?.win ? 5 : 8.8, $t('teamlog_204', name, shot_.length, off === shot_.length ? $t('teamlog_202') : ` ${$t('teamlog_203', off)}`));
    if (d.kind === 'hold' && !w.over?.win && mineHit.length > 3 && flat_ / mineHit.length > .5) tip(8.8, $t('teamlog_205', mineHit.length, flat_, U.dist(1000)));
    if (d.kind === 'stop' && !w.over?.win && chase > .3) tip(8.8, $t('teamlog_206', Math.round(chase * 100), name));
    if (!tips.length) tip(1, w.over?.win ? $t('teamlog_207') : $t('teamlog_208'));
  }
  if (!tips.length) tip(1, w.over?.win ? $t('teamlog_209') : $t('teamlog_208'));
  tips.sort((a, b) => b[0] - a[0]);

  const got = K.filter(k => k.of.team && !k.ward).length, lost = K.filter(k => !k.of.team && !k.ward).length, turn = !big || (alone && sign < 0) ? '' : key.of.team ? key.how === 'ground' ? $t('teamlog_210', subjOf(slotName(w, key.of))) : $t('teamlog_211', key.tag === 'me' ? $t('teamlog_5') : subjOf(slotName(w, key.by)), objOf(slotName(w, key.of))) : key.me ? $t('teamlog_212') : `${subjOf(slotName(w, key.of))} ${key.how === 'ground' ? $t('teamlog_213') : $t('teamlog_214')}`;
  const tally_ = got && lost ? $t('teamlog_215', got, lost) : got ? $t('teamlog_216', got) : lost ? alone ? $t('teamlog_217') : $t('teamlog_218', lost) : w.duty ? $t('teamlog_219') : $t('teamlog_220'), big_ = w.duty?.kind === 'stop' ? K.filter(k => k.ward).length : 0, sum = $t('teamlog_223', mmss(T1), big_ ? `${$t('teamlog_221', w.wards[0].p.name, big_)} ` : '', tally_, Math.round(front), Math.round(back), turn ? ` ${$t('teamlog_222', mmss(key.t), turn)}` : '');
  return { head, sum, notes: keep_, tips: tips.slice(0, 3).map(t => ({ s: t[1], good: t[2] })), rows, cols, adv, state, T1 };
}
