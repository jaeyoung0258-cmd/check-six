'use strict';
/* ==================================================================
   編隊の機動の見本の中身。役(引きつける側、回り込む側)ごとの説明と、記録から場面を拾う決まり。lesson.js の編隊版で、画面には依存しない
   ================================================================== */
Object.assign(RESULT_NO, { mateshot: '결국 요기를 잃었습니다', matehurt: '요기가 맞았습니다', apart: '서로 너무 멀어졌습니다', none: '아무도 뒤를 잡지 못했습니다', saved: '적은 떨어져 나갔지만 뒤를 잡지는 못했습니다' });
/* 機動ごとの役目。段階ごとの働きを、自分の役(bait 引きつける側、hook 後ろへ回り込む側、out 場所を空ける側)で分ける */
const LESSON2 = {
  cross: { job: '간격을 지키며 둘이 함께 돌아서는 방법', any: ['요기와 서로 안쪽으로 세게 꺾습니다. 둘이 같은 때에 돌아서고, 돌아선 뒤에도 나란히 남습니다.', '날개를 펴고 적을 정면에 둡니다. 적은 둘을 한꺼번에 상대해야 합니다.'] },
  split: { job: '적이 하나만 고르게 만들고, 남은 하나가 되받아치는 방어', any: ['나는 위로, 요기는 옆으로 갈라집니다. 적은 한 대만 따라갈 수 있습니다.'], bait: [, '적은 나를 따라옵니다. 나는 계속 돌며 끌고, 요기가 되돌아 들어옵니다.'], hook: [, '적은 요기를 따라갑니다. 나를 보는 적이 없으니 그대로 뒤로 내려갑니다.'] },
  sand: { job: '쫓는 적의 뒤로 들어가 앞뒤로 끼우는 반격', bait: ['요기와 먼 쪽으로 세게 돌며 적을 끌고 갑니다. 요기가 들어올 자리를 만들어 주는 몫입니다.', '요기가 적의 뒤로 들어왔습니다. 같은 쪽으로 계속 돌며 적의 눈을 붙들어 둡니다.'], hook: ['요기가 바깥으로 적을 끌고 돕니다. 나는 적이 아니라, 적의 뒤쪽 빈자리를 향해 돕니다.', '적은 요기를 보느라 뒤를 보지 못합니다. 그 뒤에서 거리를 좁힙니다.'] },
  brack: { job: '양옆에서 들어가, 어느 한쪽에는 뒤를 내주게 하는 공격', any: ['둘이 좌우로 벌립니다. 적은 둘을 한꺼번에 정면에 둘 수 없습니다.'], bait: [, '적이 나를 향해 돕니다. 정면으로 맞받아 눈을 붙들어 두면, 요기가 뒤로 들어갑니다.'], hook: [, '적이 요기 쪽으로 돕니다. 반대쪽에 있던 내가 그대로 뒤로 들어갑니다.'] },
  drag: { job: '한 대가 끌고 가고 다른 한 대가 뒤에서 잡는 함정', bait: ['곧게 달아나며 적을 데려갑니다. 요기가 멀어도 따라올 시간을 벌어 줍니다. 적이 이미 쏠 거리면 쓰지 않습니다.', '요기가 뒤에 붙었으면 돌아서서 함께 칩니다.'], hook: ['요기가 적을 데리고 곧게 달아납니다. 나는 옆에서 그 길을 질러갑니다.', '달아나는 요기만 보는 적의 뒤로 들어갑니다.'] }
};
/* 役によって呼び名が変わる段階 */
const STEP2 = { split: { bait: [, '적을 끌고 돌기'], hook: [, '적의 뒤로 내려가기'] }, sand: { bait: ['바깥으로 적을 끌고 돌기', '계속 끌며 버티기'], hook: ['적의 뒤쪽 빈자리로 돌기', '적의 뒤로 들어가기'] }, drag: { hook: ['옆에서 질러가기', '적의 뒤로 들어가기'] } };
const stepOf = (id, st, role) => STEP2[id]?.[role]?.[st] || MOVE[id].steps[Math.min(st, MOVE[id].steps.length - 1)];
const lineOf = (id, st, role) => { const T = LESSON2[id]; return T?.[role]?.[st] || T?.any?.[st] || T?.hook?.[st] || ''; };
/* 無線。僚機が自分の分を始める時と、次の段階に移る時 */
const PAIR_SAY = { cross: ['안쪽으로 꺾는다', '적을 정면에 뒀다'], split: ['옆으로 빠진다', { bait: '적은 내 쪽이다. 끌고 간다', hook: '적은 그쪽이다. 뒤로 들어간다' }], sand: [{ bait: '바깥으로 끌고 돈다', hook: '적 뒤로 돈다' }, { bait: '계속 끌고 있다', hook: '뒤로 들어간다' }], brack: ['옆으로 벌린다', { bait: '적이 내 쪽으로 돈다', hook: '뒤로 들어간다' }], drag: [{ bait: '달고 달아난다', hook: '옆에서 질러간다' }, { bait: '돌아선다', hook: '뒤로 들어간다' }] };
const sayPair = e => { const L = PAIR_SAY[e.id]?.[e.st]; return typeof L === 'string' ? L : L?.[e.role] || L?.hook || ''; };
const pairOf = w => w.us.filter(o => o !== w.me)[0], callOf = (w, o) => o === w.me ? '나' : '요기', gaOf = (w, o) => o === w.me ? '내가' : '요기가', ulOf = (w, o) => o === w.me ? '나를' : '요기를', uiOf = (w, o) => o === w.me ? '내' : '요기의';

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
  const w = run.w, d = w.drill, D = d.D, id = run.move, T = LESSON2[id] || { job: '맞추지 않고 각자 싸우기' }, L = tracePair(w), u = d.u, last = L[L.length - 1], B = [], add_ = (t, k, head, body, more) => B.push({ t, k, head, body, ...more }), M = MOVE[id], mate = pairOf(w), ms = mate.slot;
  add_(0, 'start', D.name, `${D.see}${bare ? ` ${bare}` : ''}`);
  const st = (d.steps || []).filter(s => s.st >= 0), done = (d.steps || []).find(s => s.st < 0 && s.t > .1), mateEnd = (d.mate || []).find(s => s.st < 0 && s.t > .1), over = Math.max(done ? done.t : 0, mateEnd ? mateEnd.t : 0) || last.t; if (M) M.steps.forEach((name, i) => { const A = st.filter(s => s.st === i), s = A.find(s => s.role) || A[0]; if (s) add_(A[0].t, 'step', stepOf(id, i, s.role), lineOf(id, i, s.role), { n: i + 1 }); });
  const t0 = st.length ? st[0].t : 0, l0 = L[0], gain = [], O = w.us, hurtAt = o => { const R = w.tape[o.slot], i = R.findIndex((p, j) => j && p[12] < R[0][12] - .5); return i < 0 ? 1e9 : i * TAPE; };
  // 相手が一方を選んだ時
  if ((id === 'split' || id === 'brack') && !st.some(s => s.st === 1 && s.role)) { const pick = [w.me, mate].map(o => { const q = o === w.me ? mate : w.me; return [o, firstAt(L, t0 + 1, l => l.ok && l.us[o.slot].eo < .55 && l.us[q.slot].eo > .95, .8)]; }).filter(x => x[1]).sort((a, b) => a[1].t - b[1].t)[0]; if (pick) gain.push([pick[1].t, `적이 ${pick[0] === w.me ? '나를' : '요기를'} 골랐습니다`, pick[0] === w.me ? '나는 계속 돌며 끌고, 자유로워진 요기가 뒤로 들어갑니다.' : '나를 보는 적은 이제 없습니다. 돌아서서 뒤로 들어갈 차례입니다.']); }
  // 追われていた側が照準から外れた時
  const hunted = D.goal === 'save' ? mate : D.goal === 'lure' ? w.me : null; if (hunted) { const h = hunted.slot, free = firstAt(L, t0 + .6, l => l.us[h].miss > .24 && l.us[h].r < 1500 * u, 1.1); if (free && free.t < hurtAt(hunted)) gain.push([free.t, `${hunted === w.me ? '내가' : '요기가'} 조준에서 벗어났습니다`, `맞히려면 적은 기수를 ${degOf((L[Math.round(free.t / TAPE) + 10] || free).us[h].miss)}도 더 앞으로 돌려야 합니다.`]); }
  // どちらかが後ろを取った時
  const six = D.goal === 'face' ? [] : O.map(o => [o, firstAt(L, t0 + 1, l => l.ok && l.us[o.slot].mo < .75 && l.us[o.slot].mt > 1.95 && l.us[o.slot].r < 1350 * u, .6)]).filter(x => x[1]).sort((a, b) => a[1].t - b[1].t); if (six.length) { const [o, l] = six[0], q = l.us[o.slot], o2 = o === w.me ? mate : w.me, other_ = l.us[o2.slot]; gain.push([l.t, `${gaOf(w, o)} 적의 뒤를 잡았습니다`, `거리 ${say.dist(q.r)}입니다. ${other_.eo < 1 && other_.r < 2600 * u ? `적은 아직 ${ulOf(w, o2)} 보고 있습니다.` : '이제 쫓기는 쪽은 적입니다.'}`]); }
  if (D.goal === 'face') { const f = firstAt(L, t0 + 2, l => l.ok && O.every(o => l.us[o.slot].mo < .70), .4); if (f) gain.push([f.t, '둘 다 적을 정면에 두었습니다', `요기와의 간격은 ${say.dist(f.gap)}입니다. 적은 혼자서 둘을 마주합니다.`]); }
  // 命中と撃墜。誰の弾かも言う
  const k = w.kills.find(k => k.of === w.foe), hits = w.hitLog.filter(h => h.on === w.foe), h0 = hits[0]; if (k) gain.push([k.t, k.by && k.how !== 'crash' ? `${gaOf(w, k.by)} 적을 떨어뜨렸습니다` : '적이 떨어졌습니다', k.by === mate ? '내가 할 일은 요기에게 쏠 틈을 만들어 주는 것이었습니다.' : k.by === w.me ? '요기가 적의 눈을 붙들어 둔 덕에 쏠 틈이 생겼습니다.' : '쫓기다가 조종을 잃었습니다.']);
  else if (h0) gain.push([h0.t, `${gaOf(w, h0.who || w.me)} 맞혔습니다`, '둘이 맞춘 덕에 쏠 틈이 생겼습니다.']);
  gain.sort((a, b) => a[0] - b[0]); for (let i = gain.length - 1; i > 0; i--) if (gain[i][0] - gain[i - 1][0] < .5 && gain[i][1] === gain[i - 1][1]) gain.splice(i, 1); while (gain.length > 3) { let i = gain.findIndex((g, j) => /조준에서|골랐/.test(g[1]) && j < gain.length - 1); if (i < 0) i = gain.length - 2; gain.splice(i, 1); }
  for (const [t, head, body] of gain) if (t <= last.t) add_(t, 'gain', head, body); const rank = { start: 0, step: 1, gain: 2 }; B.sort((a, b) => a.t - b.t || rank[a.k] - rank[b.k]);
  const tail = B[B.length - 1], end = Math.min(last.t, Math.max(Math.min(over, tail.t + 4) + .6, tail.t + (tail.k === 'gain' ? 1.8 : 2.6))), l1 = L[Math.min(L.length - 1, Math.round(end / TAPE))];
  B.push({ t: end, k: 'end', head: run.res.ok ? '이렇게 달라졌습니다' : RESULT_NO[run.res.why] || '잘 통하지 않았습니다', body: '', from: l0, to: l1, ok: run.res.ok }); return { beats: B, trace: L, end, job: T.job };
}
/* 機動をしなかった記録に起きた事をひと言で */
function bareSays2(run) {
  if (!run || run.no || run.res.ok) return ''; const w = run.w, e = w.hitLog.find(h => h.on !== w.foe), y = run.res.why;
  if ((y === 'hurt' || y === 'shot' || y === 'matehurt' || y === 'mateshot') && e) return `각자 싸우면 ${Math.max(1, Math.round(e.t))}초 뒤에 ${e.on === w.me ? '내가' : '요기가'} 맞습니다.`; return { chased: '각자 싸우면 적을 떼어 내지 못합니다.', apart: '각자 돌아서면 서로 멀어집니다.', none: '각자 싸우면 아무도 적의 뒤를 잡지 못합니다.' }[y] || '';
}

