'use strict';
/* ==================================================================
   編隊の機動の見本の中身。役(引きつける側、回り込む側)ごとの説明と、記録から場面を拾う決まり。lesson.js の編隊版で、画面には依存しない
   ================================================================== */
Object.assign(RESULT_NO, { mateshot: $t('lesson2_1'), matehurt: $t('lesson2_2'), apart: $t('lesson2_3'), none: $t('lesson2_4'), saved: $t('lesson2_5') });
/* 機動ごとの役目。段階ごとの働きを、自分の役(bait 引きつける側、hook 後ろへ回り込む側、out 場所を空ける側)で分ける */
const LESSON2 = {
  cross: { job: $t('lesson2_6'), any: [$t('lesson2_7'), $t('lesson2_8')] },
  split: { job: $t('lesson2_9'), any: [$t('lesson2_10')], bait: [, $t('lesson2_11')], hook: [, $t('lesson2_12')] },
  sand: { job: $t('lesson2_13'), bait: [$t('lesson2_14'), $t('lesson2_15')], hook: [$t('lesson2_16'), $t('lesson2_17')] },
  brack: { job: $t('lesson2_18'), any: [$t('lesson2_19')], bait: [, $t('lesson2_20')], hook: [, $t('lesson2_21')] },
  drag: { job: $t('lesson2_22'), bait: [$t('lesson2_23'), $t('lesson2_24')], hook: [$t('lesson2_25'), $t('lesson2_26')] }
};
/* 役によって呼び名が変わる段階 */
const STEP2 = { split: { bait: [, $t('lesson2_27')], hook: [, $t('lesson2_28')] }, sand: { bait: [$t('lesson2_29'), $t('lesson2_30')], hook: [$t('lesson2_31'), $t('lesson2_32')] }, drag: { hook: [$t('lesson2_33'), $t('lesson2_32')] } };
const stepOf = (id, st, role) => STEP2[id]?.[role]?.[st] || MOVE[id].steps[Math.min(st, MOVE[id].steps.length - 1)];
const lineOf = (id, st, role) => { const T = LESSON2[id]; return T?.[role]?.[st] || T?.any?.[st] || T?.hook?.[st] || ''; };
/* 無線。僚機が自分の分を始める時と、次の段階に移る時 */
const PAIR_SAY = { cross: ['in', 'face'], split: ['side', { bait: 'bait', hook: 'behind' }], sand: [{ bait: 'drag', hook: 'round' }, { bait: 'hold', hook: 'enter' }], brack: ['wide', { bait: 'turned', hook: 'enter' }], drag: [{ bait: 'run', hook: 'cut' }, { bait: 'back', hook: 'enter' }] };
const PAIR_WORD = { in: $t('lesson2_34'), face: $t('lesson2_35'), side: $t('lesson2_36'), bait: $t('lesson2_37'), behind: $t('lesson2_38'), drag: $t('lesson2_39'), round: $t('lesson2_40'), hold: $t('lesson2_41'), enter: $t('lesson2_42'), wide: $t('lesson2_43'), turned: $t('lesson2_44'), run: $t('lesson2_45'), cut: $t('lesson2_46'), back: $t('lesson2_47') };      // 鍵は声(snd/v_w*)の名前と同じ
const pairId = e => { const L = PAIR_SAY[e.id]?.[e.st]; return typeof L === 'string' ? L : L?.[e.role] || L?.hook || ''; }, sayPair = e => PAIR_WORD[pairId(e)] || '';
const pairOf = w => w.us.filter(o => o !== w.me)[0], callOf = (w, o) => o === w.me ? $t('lesson2_48') : $t('lesson2_49'), gaOf = (w, o) => o === w.me ? $t('lesson2_50') : $t('lesson2_51'), ulOf = (w, o) => o === w.me ? $t('lesson2_52') : $t('lesson2_53'), uiOf = (w, o) => o === w.me ? $t('lesson2_54') : $t('lesson2_55');

/* 記録から、毎秒20回の位置関係を作る。us[slot] = { r, mo, eo, mt, miss, aim }。意味は traceOf と同じで、mt と eo は同じ角度(相手の真後ろにいる時に PI) */
function tracePair(w) {
  const E = w.tape.foe, S = w.us.map(o => o.slot), n = Math.min(E.length, ...S.map(s => w.tape[s].length)), L = [], as = (p, o) => ({ p: o.p, pos: p.slice(0, 3), nose: p.slice(3, 6), u: p.slice(6, 9), V: p[9], n: p[10], f: p.slice(15, 18), trace: [] }), on = p => !!(p[13] & 16);
  for (let i = 0; i < n; i++) {
    const b = E[i], l = { t: i * TAPE, out: !on(b), us: {}, gap: len(sub(w.tape[S[0]][i].slice(0, 3), w.tape[S[1]][i].slice(0, 3))) }; let near = 1e9;
    for (const o of w.us) { const a = w.tape[o.slot][i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], r = len(d) || 1, u = mul(d, 1 / r), q = l.us[o.slot] = { r, mo: between(a.slice(3, 6), u), eo: between(b.slice(3, 6), mul(u, -1)), miss: aimAt(as(b, w.foe), as(a, o), 0).err, aim: aimAt(as(a, o), as(b, w.foe), 0).err, ok: on(a) && on(b), up: on(a), hp: a[12] }; q.mt = q.eo; const v = q.eo + r / 2600; if (q.up && v < near) { near = v; l.prey = o.slot; } }
    l.ok = !l.out; l.r = l.us.me.r; L.push(l);
  }
  return L;
}
/* 見本の場面。言うのは記録に起きた事だけ */
function beatsPair(run, bare, say) {
  const w = run.w, d = w.drill, D = d.D, id = run.move, T = LESSON2[id] || { job: $t('lesson2_56') }, L = tracePair(w), u = d.u, last = L[L.length - 1], B = [], add_ = (t, k, head, body, more) => B.push({ t, k, head, body, ...more }), M = MOVE[id], mate = pairOf(w), ms = mate.slot;
  add_(0, 'start', D.name, `${D.see}${bare ? ` ${bare}` : ''}`);
  const st = (d.steps || []).filter(s => s.st >= 0), done = (d.steps || []).find(s => s.st < 0 && s.t > .1), mateEnd = (d.mate || []).find(s => s.st < 0 && s.t > .1), over = Math.max(done ? done.t : 0, mateEnd ? mateEnd.t : 0) || last.t; if (M) M.steps.forEach((name, i) => { const A = st.filter(s => s.st === i), s = A.find(s => s.role) || A[0]; if (s) add_(A[0].t, 'step', stepOf(id, i, s.role), lineOf(id, i, s.role), { n: i + 1 }); });
  const t0 = st.length ? st[0].t : 0, l0 = L[0], gain = [], O = w.us, hurtAt = o => { const R = w.tape[o.slot], i = R.findIndex((p, j) => j && p[12] < R[0][12] - .5); return i < 0 ? 1e9 : i * TAPE; };
  // 相手が一方を選んだ時
  if ((id === 'split' || id === 'brack') && !st.some(s => s.st === 1 && s.role)) { const pick = [w.me, mate].map(o => { const q = o === w.me ? mate : w.me; return [o, firstAt(L, t0 + 1, l => l.ok && l.us[o.slot].eo < .55 && l.us[q.slot].eo > .95, .8)]; }).filter(x => x[1]).sort((a, b) => a[1].t - b[1].t)[0]; if (pick) gain.push([pick[1].t, $t('lesson2_57', pick[0] === w.me ? $t('lesson2_52') : $t('lesson2_53')), pick[0] === w.me ? $t('lesson2_58') : $t('lesson2_59'), 1]); }
  // 追われていた側が照準から外れた時
  const hunted = D.goal === 'save' ? mate : D.goal === 'lure' ? w.me : null; if (hunted) { const h = hunted.slot, free = firstAt(L, t0 + .6, l => l.us[h].miss > .24 && l.us[h].r < 1500 * u, 1.1); if (free && free.t < hurtAt(hunted)) gain.push([free.t, $t('lesson2_60', hunted === w.me ? $t('lesson2_50') : $t('lesson2_51')), $t('lesson2_61', degOf((L[Math.round(free.t / TAPE) + 10] || free).us[h].miss)), 1]); }
  // どちらかが後ろを取った時
  const six = D.goal === 'face' ? [] : O.map(o => [o, firstAt(L, t0 + 1, l => l.ok && l.us[o.slot].mo < .75 && l.us[o.slot].mt > 1.95 && l.us[o.slot].r < 1350 * u, .6)]).filter(x => x[1]).sort((a, b) => a[1].t - b[1].t); if (six.length) { const [o, l] = six[0], q = l.us[o.slot], o2 = o === w.me ? mate : w.me, other_ = l.us[o2.slot]; gain.push([l.t, $t('lesson2_62', gaOf(w, o)), $t('lesson2_65', say.dist(q.r), other_.eo < 1 && other_.r < 2600 * u ? $t('lesson2_63', ulOf(w, o2)) : $t('lesson2_64'))]); }
  if (D.goal === 'face') { const f = firstAt(L, t0 + 2, l => l.ok && O.every(o => l.us[o.slot].mo < .70), .4); if (f) gain.push([f.t, $t('lesson2_66'), $t('lesson2_67', say.dist(f.gap))]); }
  // 命中と撃墜。誰の弾かも言う
  const k = w.kills.find(k => k.of === w.foe), hits = w.hitLog.filter(h => h.on === w.foe), h0 = hits[0]; if (k) gain.push([k.t, k.by && k.how !== 'crash' ? $t('lesson2_68', gaOf(w, k.by)) : $t('lesson2_69'), k.by === mate ? $t('lesson2_70') : k.by === w.me ? $t('lesson2_71') : $t('lesson2_72')]);
  else if (h0) gain.push([h0.t, $t('lesson2_73', gaOf(w, h0.who || w.me)), $t('lesson2_74')]);
  gain.sort((a, b) => a[0] - b[0]); for (let i = gain.length - 1; i > 0; i--) if (gain[i][0] - gain[i - 1][0] < .5 && gain[i][1] === gain[i - 1][1]) gain.splice(i, 1); while (gain.length > 3) { let i = gain.findIndex((g, j) => g[3] && j < gain.length - 1); if (i < 0) i = gain.length - 2; gain.splice(i, 1); }
  for (const [t, head, body] of gain) if (t <= last.t) add_(t, 'gain', head, body); const rank = { start: 0, step: 1, gain: 2 }; B.sort((a, b) => a.t - b.t || rank[a.k] - rank[b.k]);
  const tail = B[B.length - 1], end = Math.min(last.t, Math.max(Math.min(over, tail.t + 4) + .6, tail.t + (tail.k === 'gain' ? 1.8 : 2.6))), l1 = L[Math.min(L.length - 1, Math.round(end / TAPE))];
  B.push({ t: end, k: 'end', head: run.res.ok ? $t('lesson2_75') : RESULT_NO[run.res.why] || $t('lesson2_76'), body: '', from: l0, to: l1, ok: run.res.ok }); return { beats: B, trace: L, end, job: T.job };
}
/* 機動をしなかった記録に起きた事をひと言で */
function bareSays2(run) {
  if (!run || run.no || run.res.ok) return ''; const w = run.w, e = w.hitLog.find(h => h.on !== w.foe), y = run.res.why;
  if ((y === 'hurt' || y === 'shot' || y === 'matehurt' || y === 'mateshot') && e) return $t('lesson2_77', Math.max(1, Math.round(e.t)), e.on === w.me ? $t('lesson2_50') : $t('lesson2_51')); return { chased: $t('lesson2_78'), apart: $t('lesson2_79'), none: $t('lesson2_80') }[y] || '';
}

