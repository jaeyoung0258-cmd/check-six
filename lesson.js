'use strict';
/* ==================================================================
   機動の見本の中身。上手な操縦者が飛んだ記録を読み、場面ごとに「何をしているか」と「それで戦いがどう変わるか」を付ける
   言葉は LESSON、出す時刻は記録から決める。記録に起きていない事は言わない。画面には依存しない
   job: この機動が戦いで受け持つ役、steps: 段階ごとの働き(MOVES の steps と同じ数)、past: 相手が前へ出た時のひと言
   ================================================================== */
const LESSON = {
  escape: {
    '': { job: $t('lesson_1'), steps: [] },
    break: { job: $t('lesson_2'), steps: [$t('lesson_3')], past: $t('lesson_4') },
    barrel: { job: $t('lesson_5'), steps: [$t('lesson_6'), $t('lesson_7'), $t('lesson_8')], past: $t('lesson_9') },
    scissors: { job: $t('lesson_10'), steps: [$t('lesson_11')], past: $t('lesson_9') },
    spiral: { job: $t('lesson_12'), steps: [$t('lesson_13'), $t('lesson_14')], past: $t('lesson_15') },
    splits: { job: $t('lesson_16'), steps: [$t('lesson_17'), $t('lesson_18')], past: $t('lesson_19') },
    extend: { job: $t('lesson_20'), steps: [$t('lesson_21')], past: $t('lesson_22') }
  },
  shoot: {
    '': { job: $t('lesson_23'), steps: [] },
    hiyo: { job: $t('lesson_24'), steps: [$t('lesson_25'), $t('lesson_26'), $t('lesson_27')] },
    loyo: { job: $t('lesson_28'), steps: [$t('lesson_29'), $t('lesson_30')] },
    break: { job: $t('lesson_31'), steps: [$t('lesson_32')] },
    barrel: { job: $t('lesson_33'), steps: [$t('lesson_34'), $t('lesson_35'), $t('lesson_36')] },
    extend: { job: $t('lesson_37'), steps: [$t('lesson_38')] }
  },
  lead: {
    '': { job: $t('lesson_39'), steps: [] },
    immel: { job: $t('lesson_40'), steps: [$t('lesson_41'), $t('lesson_42')] },
    splits: { job: $t('lesson_43'), steps: [$t('lesson_44'), $t('lesson_45')] },
    break: { job: $t('lesson_46'), steps: [$t('lesson_47')] },
    spiral: { job: $t('lesson_48'), steps: [$t('lesson_49'), $t('lesson_50')] },
    extend: { job: $t('lesson_51'), steps: [$t('lesson_52')] }
  },
  speed: {
    '': { job: $t('lesson_53'), steps: [] },
    extend: { job: $t('lesson_54'), steps: [$t('lesson_55')] },
    splits: { job: $t('lesson_56'), steps: [$t('lesson_57'), $t('lesson_58')] },
    spiral: { job: $t('lesson_59'), steps: [$t('lesson_60'), $t('lesson_61')] },
    break: { job: $t('lesson_62'), steps: [$t('lesson_63')] }
  },
  dodge: {
    '': { job: $t('lesson_64'), steps: [] },
    break: { job: $t('lesson_65'), steps: [$t('lesson_66')] },
    barrel: { job: $t('lesson_67'), steps: [$t('lesson_68'), $t('lesson_69'), $t('lesson_70')] },
    spiral: { job: $t('lesson_71'), steps: [$t('lesson_72'), $t('lesson_14')] },
    splits: { job: $t('lesson_73'), steps: [$t('lesson_74'), $t('lesson_75')] },
    extend: { job: $t('lesson_76'), steps: [$t('lesson_77')] }
  }
};
const lessonOf = (goal, move) => LESSON[goal]?.[move] || { job: '', steps: [] };

/* 記録から、毎秒20回の位置関係を作る。mo / eo: 自分 / 相手の機首が相手 / 自分から外れている角度、mt: 相手の後ろにいるほど PI に近い、miss / aim: 相手 / 自分の機首が、当てるために向けるべき所から外れている角度、ahead: 相手が自分より前にいる m、along: 進む向きがどれだけ同じか */
function traceOf(w) {
  const A = w.tape.me, B = w.tape.foe, n = Math.min(A.length, B.length), L = [], as = (p, o) => ({ p: o.p, pos: p.slice(0, 3), nose: p.slice(3, 6), u: p.slice(6, 9), V: p[9], n: p[10], f: p.slice(15, 18), trace: [] }); let r0 = 0;
  for (let i = 0; i < n; i++) {
    const a = A[i], b = B[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], r = len(d) || 1, u = mul(d, 1 / r), na = [a[3], a[4], a[5]], nb = [b[3], b[4], b[5]];
    L.push({ t: i * TAPE, r, vc: i ? (r0 - r) / TAPE : 0, mo: between(na, u), eo: between(nb, mul(u, -1)), mt: PI - between(nb, u), miss: aimAt(as(b, w.foe), as(a, w.me), 0).err, aim: aimAt(as(a, w.me), as(b, w.foe), 0).err, ahead: dot(d, [a[15], a[16], a[17]]), along: a[15] * b[15] + a[16] * b[16] + a[17] * b[17], V: a[9], eV: b[9], h: a[1], hp: a[12], ehp: b[12], out: !(b[13] & 16), ok: !!(a[13] & 16) && !!(b[13] & 16) }); r0 = r;
  }
  return L;
}
const firstAt = (L, from, f, hold = 0) => { const n = Math.round(hold / TAPE); for (let i = Math.max(0, Math.round(from / TAPE)); i < L.length; i++) { if (!f(L[i])) continue; let k = 1; while (k <= n && i + k < L.length && f(L[i + k])) k++; if (k > n || i + k >= L.length) return L[i]; } return null; };
const whereIs = l => l.mo < PI / 4 ? $t('lesson_78') : l.mo > PI * .75 ? $t('lesson_79') : $t('lesson_80'), degOf = v => Math.round(v * 180 / PI);

/* 見本の場面。[{ t, k, head, body }]。k: 'start' 始まり, 'step' 操作, 'gain' 戦いの変化, 'end' 結び */
function beatsOf(run, bare, say) {
  const w = run.w, d = w.drill, D = d.D, G = D.goal, id = run.move, T = lessonOf(G, id), L = traceOf(w), l0 = L[0], u = d.u, last = L[L.length - 1], B = [], add_ = (t, k, head, body, more) => B.push({ t, k, head, body, ...more });
  // 始まり。機動をしなかった時に何が起きるかも、同じ場面の記録から言う
  add_(0, 'start', D.name, `${D.arms ? seeOf(D, w.foe.type).split('. ')[0] + '.' : D.see}${bare ? ` ${bare}` : ''}`);
  const st = (d.steps || []).filter(s => s.st >= 0), done = (d.steps || []).find(s => s.st < 0 && s.t > .1), over = done ? done.t : last.t; if (id) MOVE[id].steps.forEach((name, i) => { const s = st.find(s => s.st === i); if (s) add_(s.t, 'step', name, T.steps[i] || '', { n: i + 1 }); });
  const t0 = st.length ? st[0].t : 0, hit = w.events.find(e => e.k === 'gun' && e.by === 'me' && e.hits > 0), gain = [];
  const behind = firstAt(L, t0 + .8, l => l.ok && l.mo < .80 && l.mt > 1.95 && l.r < 2200 * u, .5), was = l0.mo > PI / 2;
  if (G === 'escape') {
    const clear = firstAt(L, t0 + .4, l => l.miss > .20 && l.r < 1250 * u, 1.2), past = firstAt(L, t0 + .3, l => l.ahead > 25 && l.r < 900 * u && l.along > .35 && l.eo > .8, .4);
    const gone = past && l0.ahead < 0, both = gone && behind && was && behind.t - past.t < 1.6, at_ = l => L[Math.min(L.length - 1, Math.round(l.t / TAPE) + 14)];
    if (gone) gain.push([both ? behind.t : past.t, both ? $t('lesson_81') : $t('lesson_82'), T.past || $t('lesson_83')]);
    if (clear && !(past && Math.abs(past.t - clear.t) < 1.2)) gain.push([clear.t, $t('lesson_84'), $t('lesson_85', degOf((L[Math.round(clear.t / TAPE) + 12] || clear).miss))]);
    const face = !past && !behind && was && firstAt(L, t0 + 2, l => l.ok && l.mo < .9 && l.r > 260 * u, .5); if (face) gain.push([face.t, $t('lesson_86'), $t('lesson_87')]);
    if (behind && was && !both) gain.push([behind.t, $t('lesson_88'), $t('lesson_89', say.dist(at_(behind).r))]);
  } else if (G === 'shoot') {
    const slow = id === 'hiyo' && l0.vc !== undefined && firstAt(L, t0 + .8, l => l.vc < 5, .3), v0 = Math.max(...L.slice(1, 30).map(l => l.vc)), aim = firstAt(L, t0 + 1.2, l => l.ok && l.aim < .075 && l.mt > 1.35 && l.r < 900 * u, .3), a0 = degOf(PI - l0.mt), a1 = aim ? degOf(PI - aim.mt) : 0;
    if (slow && v0 > 20 && !(aim && aim.t < slow.t)) gain.push([slow.t, $t('lesson_90'), $t('lesson_91', Math.round(v0 / 10) * 10)]);
    if (aim) gain.push([aim.t, $t('lesson_92'), a1 < a0 - 8 ? $t('lesson_93', a0, a1, say.dist(aim.r)) : $t('lesson_94', say.dist(aim.r))]);
  } else if (G === 'lead') {
    const front = firstAt(L, t0 + 2, l => l.ok && l.mo < .75 && l.eo > l.mo + .5, .4); if (front) gain.push([front.t, $t('lesson_95'), $t('lesson_96', degOf(front.mo), degOf(front.eo))]);
    if (behind && (!front || behind.t > front.t + 1.5)) gain.push([behind.t, $t('lesson_88'), $t('lesson_97', say.dist(behind.r))]);
  } else if (G === 'speed') {
    const M = w.know.me, need = Math.min(M.stall * 1.8, M.vs * .95), fast = firstAt(L, t0 + .5, l => l.V > need); if (fast) gain.push([fast.t, $t('lesson_98'), $t('lesson_99', say.kmh(l0), say.kmh(fast))]);
  } else {
    const f = w.events.find(e => e.k === 'flare' && e.by === 'me'), m = w.tape.missiles.find(m => m.by_ === 'foe'); if (f) gain.push([f.now ?? f.t, $t('lesson_100'), $t('lesson_101')]);
    if (m && !(m.dmg > 0)) { const e = w.events.find(e => e.k === 'miss' && e.m === m), t = e ? e.t : m.now + (m.track[m.track.length - 1]?.[3] || 0); if (t < last.t) gain.push([t, $t('lesson_102'), m.why === 'flare' ? $t('lesson_103') : $t('lesson_104')]); }
  }
  const fell = L.find(l => l.out), shot_ = hit && fell && fell.t < hit.t + 5 ? fell : hit; gain.sort((a, b) => a[0] - b[0]); { const i = gain.findIndex(g => g[1] === $t('lesson_92')); if (hit && i >= 0 && hit.t < gain[i][0] + .4) gain.splice(i, 1); }
  if (hit && hit.t > t0 + 1 && (gain.length < 2 || hit.t - gain[gain.length - 1][0] < 4)) gain.push([shot_.t, shot_ === hit ? $t('lesson_105') : $t('lesson_106'), { escape: $t('lesson_107'), shoot: $t('lesson_108'), lead: $t('lesson_109') }[G] || $t('lesson_110')]);
  gain.sort((a, b) => a[0] - b[0]); const best = Object.fromEntries([$t('lesson_105'), $t('lesson_106'), $t('lesson_102')].map(s => [s, 1])); while (gain.length > 3) { let i = gain.findIndex((g, j) => !best[g[1]] && j !== gain.length - 1); if (i < 0) i = 0; gain.splice(i, 1); }
  for (const [t, head, body] of gain) add_(t, 'gain', head, body); const rank = { start: 0, step: 1, gain: 2 }; B.sort((a, b) => a.t - b.t || rank[a.k] - rank[b.k]);
  // 結び。最後の変化から少し飛ばして終える
  const tail = B[B.length - 1], end = Math.min(last.t, Math.max(over + .6, tail.t + (tail.k === 'gain' ? 1.8 : 2.6))), l1 = L[Math.min(L.length - 1, Math.round(end / TAPE))];
  B.push({ t: end, k: 'end', head: run.res.ok ? $t('lesson_111') : RESULT_NO[run.res.why] || $t('lesson_112'), body: '', from: l0, to: l1, ok: run.res.ok }); return { beats: B, trace: L, end, job: T.job };
}
const RESULT_NO = { shot: $t('lesson_113'), hurt: $t('lesson_114'), chased: $t('lesson_115'), ground: $t('lesson_116'), mslhit: $t('lesson_117'), wide: $t('lesson_118'), lost: $t('lesson_119'), even: $t('lesson_120'), sluggish: $t('lesson_121') };
/* 同じ場面で機動をしなかった記録から、何が起きたかをひと言で。困った事が起きていなければ空 */
function bareSays(run) {
  if (!run || run.no || run.res.ok) return ''; const w = run.w, e = w.events.find(e => e.k === 'gun' && e.by === 'foe' && e.hits > 0), y = run.res.why;
  if ((y === 'hurt' || y === 'shot') && e) return $t('lesson_122', Math.max(1, Math.round(e.t))); return { chased: $t('lesson_123'), wide: $t('lesson_124'), lost: $t('lesson_125'), even: $t('lesson_126'), sluggish: $t('lesson_127'), mslhit: $t('lesson_128') }[y] || '';
}
