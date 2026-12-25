'use strict';
/* ==================================================================
   機動の見本の中身。上手な操縦者が飛んだ記録を読み、場面ごとに「何をしているか」と「それで戦いがどう変わるか」を付ける
   言葉は LESSON、出す時刻は記録から決める。記録に起きていない事は言わない。画面には依存しない
   job: この機動が戦いで受け持つ役、steps: 段階ごとの働き(MOVES の steps と同じ数)、past: 相手が前へ出た時のひと言
   ================================================================== */
const LESSON = {
  escape: {
    '': { job: '기동을 부르지 않고 직접 도는 방어', steps: [] },
    break: { job: '쏘려는 적의 조준을 빗나가게 하는 방어', steps: ['세게 꺾을수록 적이 앞질러 겨눠야 할 각도가 커져, 기수가 따라오지 못합니다.'], past: '적은 같은 원을 돌지 못하고 바깥으로 밀려 나갔습니다.' },
    barrel: { job: '빠르게 덮쳐 오는 적을 앞으로 보내는 방어', steps: ['기수를 들어, 앞으로 나가는 속도부터 줄입니다.', '나는 나선으로 돌고 적은 곧장 날아옵니다. 같은 시간에 적이 더 멀리 나갑니다.', '날개를 바로 세우고, 적이 지나가는 쪽을 봅니다.'], past: '앞으로 덜 나간 내가 뒤에 남았습니다.' },
    scissors: { job: '적을 앞으로 밀어내 자리를 바꾸는 방어', steps: ['추력을 줄이고 번갈아 꺾습니다. 앞으로 덜 나가는 쪽이 뒤에 남습니다.'], past: '앞으로 덜 나간 내가 뒤에 남았습니다.' },
    spiral: { job: '느려졌을 때 쏠 틈을 주지 않고 버티는 방어', steps: ['기수를 내려 중력으로 속도를 지킵니다. 느려도 계속 돌 수 있어, 적이 겨눌 틈이 없습니다.', '땅에 가까워지기 전에 끌어올립니다.'], past: '따라 내려오다 너무 빨라진 적이 앞으로 나갔습니다.' },
    splits: { job: '높이를 써서 조준 밖으로 한 번에 빠지는 방어', steps: ['뒤집어서 양력을 아래로 돌립니다. 중력까지 보태져 더 작게 돕니다.', '적이 따라 뒤집기 전에 아래로 반 바퀴를 돌아 빠져나갑니다.'], past: '적은 내가 있던 쪽으로 그대로 지나갔습니다.' },
    extend: { job: '거리를 벌려 싸움을 끊는 방법', steps: ['G를 풀면 가장 빨리 가속합니다. 곧게 날기 때문에, 적이 가까우면 맞기 쉽습니다.'], past: '적이 나를 지나 앞으로 나갔습니다.' }
  },
  shoot: {
    '': { job: '기동을 부르지 않고 직접 쫓는 공격', steps: [] },
    hiyo: { job: '너무 빨리 다가갈 때, 앞지르지 않고 뒤에 남는 공격', steps: ['남는 속도를 높이로 바꿉니다. 그대로 따라 돌면 앞지르고 뒤를 내줍니다.', '위에서 적 쪽으로 눕힙니다. 느려진 만큼 작게 돌아 적의 원 안쪽으로 들어갑니다.', '모아 둔 높이를 속도로 되돌리며 적의 뒤로 내려옵니다.'] },
    loyo: { job: '각도가 안 줄 때, 안쪽으로 질러가 따라잡는 공격', steps: ['원 안쪽 아래로 질러갑니다. 속도를 얻으면서 적보다 짧은 길로 갑니다.', '밑에서 당겨 올리면 기수가 적의 앞까지 닿습니다. 이때 쏩니다.'] },
    break: { job: '최대 G로 각도를 줄이는 선회', steps: ['가장 센 G로 따라 돕니다. 각도는 빨리 줄지만 속도를 크게 잃습니다.'] },
    barrel: { job: '크게 구르며 접근을 늦추는 기동', steps: ['기수를 들어 다가가는 속도를 줄입니다.', '크게 굴러 거리를 법니다. 도는 동안 적을 놓치기 쉽습니다.', '수평으로 돌아와 다시 적을 겨눕니다.'] },
    extend: { job: '싸움에서 잠시 빠져 속도를 모으는 방법', steps: ['G를 풀고 가속합니다. 뒤를 잡고 있던 이점은 버리게 됩니다.'] }
  },
  lead: {
    '': { job: '기동을 부르지 않고 직접 돌아서는 반격', steps: [] },
    immel: { job: '남는 속도로 높이를 벌며 되돌아서는 반격', steps: ['속도를 높이로 바꾸며 위로 돕니다. 위로 갈수록 느려져 원이 작아집니다.', '몸을 바로 세우면 방향이 뒤집혀 있고, 적을 내려다보게 됩니다.'] },
    splits: { job: '남는 높이로 속도를 벌며 되돌아서는 반격', steps: ['뒤집어서 양력과 중력을 모두 아래로 씁니다.', '아래로 반 바퀴를 돌면 방향이 뒤집히고, 모자라던 속도가 돌아옵니다.'] },
    break: { job: '수평으로 가장 빨리 돌아서는 반격', steps: ['최대 G로 돌아 기수를 먼저 돌립니다. 끝날 때쯤에는 속도가 크게 줄어 있습니다.'] },
    spiral: { job: '내려가며 선회 속도를 지키는 방법', steps: ['내려가며 돌면 속도를 덜 잃고 계속 세게 돌 수 있습니다.', '방향이 잡히면 끌어올립니다. 쓴 높이만큼 낮아져 있습니다.'] },
    extend: { job: '맞붙지 않고 다음 만남을 준비하는 방법', steps: ['곧게 가속해 멀어집니다. 그동안 적이 먼저 돌아서면 뒤를 내줍니다.'] }
  },
  speed: {
    '': { job: '완만하게 돌며 속도를 기다리는 방법', steps: [] },
    extend: { job: '잃은 속도를 가장 빨리 되찾는 방법', steps: ['G를 풀면 항력이 줄고, 살짝 내려가면 중력이 보태져 가장 빨리 가속합니다.'] },
    splits: { job: '높이를 한꺼번에 속도로 바꾸는 방법', steps: ['뒤집어 기수를 아래로 떨어뜨립니다.', '내려가는 동안 높이가 속도로 바뀝니다. 방향도 뒤집힙니다.'] },
    spiral: { job: '내려가며 돌아 버티는 방법', steps: ['내려가며 돕니다. 도는 데 힘을 써서 속도는 잘 붙지 않습니다.', '끌어올려 수평으로 돌아옵니다.'] },
    break: { job: '급할 때만 쓰는 선회', steps: ['세게 꺾으면 남은 속도마저 잃습니다. 적이 이미 쏠 거리일 때만 씁니다.'] }
  },
  dodge: {
    '': { job: '경고를 보고 직접 피하는 방법', steps: [] },
    break: { job: '미사일이 따라 돌 수 없는 각도를 만드는 회피', steps: ['미사일 쪽으로 꺾습니다. 훨씬 빠른 미사일은 따라 도는 데 몇 배의 G가 필요합니다.'] },
    barrel: { job: '방향을 계속 바꿔 유도를 늦추는 회피', steps: ['기수를 들어 미사일이 오던 길에서 벗어납니다.', '방향이 계속 바뀌어, 미사일은 앞질러 갈 곳을 잡지 못합니다.', '수평으로 돌아와 적을 찾습니다.'] },
    spiral: { job: '배기열을 감추며 도는 회피', steps: ['추력을 줄여 배기를 식히며 내려갑니다. 플레어가 나보다 뜨겁게 보입니다.', '땅에 가까워지기 전에 끌어올립니다.'] },
    splits: { job: '아래로 꺾어 빠지는 회피', steps: ['뒤집어서 양력을 아래로 돌립니다.', '중력까지 보태 아래로 급하게 꺾습니다. 미사일은 그만큼 크게 돌아야 합니다.'] },
    extend: { job: '곧게 달아나는 방법', steps: ['곧게 달아나면 미사일이 가장 맞히기 쉽습니다.'] }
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
const whereIs = l => l.mo < PI / 4 ? '앞' : l.mo > PI * .75 ? '뒤' : '옆', degOf = v => Math.round(v * 180 / PI);

/* 見本の場面。[{ t, k, head, body }]。k: 'start' 始まり, 'step' 操作, 'gain' 戦いの変化, 'end' 結び */
function beatsOf(run, bare, say) {
  const w = run.w, d = w.drill, D = d.D, G = D.goal, id = run.move, T = lessonOf(G, id), L = traceOf(w), l0 = L[0], u = d.u, last = L[L.length - 1], B = [], add_ = (t, k, head, body, more) => B.push({ t, k, head, body, ...more });
  // 始まり。機動をしなかった時に何が起きるかも、同じ場面の記録から言う
  add_(0, 'start', D.name, `${D.arms ? D.see.split('. ')[0] + '.' : D.see}${bare ? ` ${bare}` : ''}`);
  const st = (d.steps || []).filter(s => s.st >= 0), done = (d.steps || []).find(s => s.st < 0 && s.t > .1), over = done ? done.t : last.t; if (id) MOVE[id].steps.forEach((name, i) => { const s = st.find(s => s.st === i); if (s) add_(s.t, 'step', name, T.steps[i] || '', { n: i + 1 }); });
  const t0 = st.length ? st[0].t : 0, hit = w.events.find(e => e.k === 'gun' && e.by === 'me' && e.hits > 0), gain = [];
  const behind = firstAt(L, t0 + .8, l => l.ok && l.mo < .80 && l.mt > 1.95 && l.r < 2200 * u, .5), was = l0.mo > PI / 2;
  if (G === 'escape') {
    const clear = firstAt(L, t0 + .4, l => l.miss > .20 && l.r < 1250 * u, 1.2), past = firstAt(L, t0 + .3, l => l.ahead > 25 && l.r < 900 * u && l.along > .35 && l.eo > .8, .4);
    const gone = past && l0.ahead < 0, both = gone && behind && was && behind.t - past.t < 1.6, at_ = l => L[Math.min(L.length - 1, Math.round(l.t / TAPE) + 14)];
    if (gone) gain.push([both ? behind.t : past.t, both ? '적이 지나쳐, 이제 내가 뒤에 있습니다' : '적이 나를 지나쳤습니다', T.past || '너무 빨리 들어온 적이 뒤에 머물지 못했습니다.']);
    if (clear && !(past && Math.abs(past.t - clear.t) < 1.2)) gain.push([clear.t, '적의 조준에서 벗어났습니다', `맞히려면 적은 기수를 ${degOf((L[Math.round(clear.t / TAPE) + 12] || clear).miss)}도나 더 앞으로 돌려야 합니다.`]);
    const face = !past && !behind && was && firstAt(L, t0 + 2, l => l.ok && l.mo < .9 && l.r > 260 * u, .5); if (face) gain.push([face.t, '적과 마주 보게 됐습니다', '뒤를 잡혔던 싸움이 서로 정면을 보는 싸움이 됐습니다.']);
    if (behind && was && !both) gain.push([behind.t, '이제 내가 적의 뒤에 있습니다', `쫓기던 싸움이 쫓는 싸움으로 바뀌었습니다. 적은 ${say.dist(at_(behind).r)} 앞입니다.`]);
  } else if (G === 'shoot') {
    const slow = id === 'hiyo' && l0.vc !== undefined && firstAt(L, t0 + .8, l => l.vc < 5, .3), v0 = Math.max(...L.slice(1, 30).map(l => l.vc)), aim = firstAt(L, t0 + 1.2, l => l.ok && l.aim < .075 && l.mt > 1.35 && l.r < 900 * u, .3), a0 = degOf(PI - l0.mt), a1 = aim ? degOf(PI - aim.mt) : 0;
    if (slow && v0 > 20 && !(aim && aim.t < slow.t)) gain.push([slow.t, '다가가기가 멈췄습니다', `1초에 ${Math.round(v0 / 10) * 10}m씩 좁혀지던 거리가 멈췄습니다. 이제 앞지르지 않습니다.`]);
    if (aim) gain.push([aim.t, '조준을 잡았습니다', a1 < a0 - 8 ? `적의 바로 뒤에서 ${a0}도 비켜 있던 각도가 ${a1}도까지 줄었습니다. 거리 ${say.dist(aim.r)}입니다.` : `적의 뒤 ${say.dist(aim.r)}에서 조준점이 적에게 닿았습니다.`]);
  } else if (G === 'lead') {
    const front = firstAt(L, t0 + 2, l => l.ok && l.mo < .75 && l.eo > l.mo + .5, .4); if (front) gain.push([front.t, '적보다 먼저 돌아섰습니다', `내 기수는 적에게서 ${degOf(front.mo)}도, 적의 기수는 나에게서 ${degOf(front.eo)}도 어긋나 있습니다.`]);
    if (behind && (!front || behind.t > front.t + 1.5)) gain.push([behind.t, '이제 내가 적의 뒤에 있습니다', `먼저 돌아선 만큼 뒤를 잡았습니다. 적은 ${say.dist(behind.r)} 앞입니다.`]);
  } else if (G === 'speed') {
    const M = w.know.me, need = Math.min(M.stall * 1.8, M.vs * .95), fast = firstAt(L, t0 + .5, l => l.V > need); if (fast) gain.push([fast.t, '싸울 속도를 되찾았습니다', `${say.kmh(l0)}에서 ${say.kmh(fast)}까지 올랐습니다. 다시 세게 돌 수 있습니다.`]);
  } else {
    const f = w.events.find(e => e.k === 'flare' && e.by === 'me'), m = w.tape.missiles.find(m => m.by_ === 'foe'); if (f) gain.push([f.now ?? f.t, '플레어를 뿌립니다', '미사일은 가장 뜨거운 곳을 쫓습니다. 꺾는 것과 함께 써야 효과가 있습니다.']);
    if (m && !(m.dmg > 0)) { const e = w.events.find(e => e.k === 'miss' && e.m === m), t = e ? e.t : m.now + (m.track[m.track.length - 1]?.[3] || 0); if (t < last.t) gain.push([t, '미사일이 빗나갔습니다', m.why === 'flare' ? '플레어를 나로 알고 쫓아갔습니다.' : '꺾인 각도를 따라 돌지 못했습니다.']); }
  }
  const fell = L.find(l => l.out), shot_ = hit && fell && fell.t < hit.t + 5 ? fell : hit; gain.sort((a, b) => a[0] - b[0]); { const i = gain.findIndex(g => g[1] === '조준을 잡았습니다'); if (hit && i >= 0 && hit.t < gain[i][0] + .4) gain.splice(i, 1); }
  if (hit && hit.t > t0 + 1 && (gain.length < 2 || hit.t - gain[gain.length - 1][0] < 4)) gain.push([shot_.t, shot_ === hit ? '명중했습니다' : '적을 떨어뜨렸습니다', { escape: '방어로 시작해 공격으로 끝났습니다.', shoot: '각도를 줄인 덕에 쏠 틈이 생겼습니다.', lead: '먼저 돌아선 덕에 쏠 틈이 생겼습니다.' }[G] || '되찾은 여유로 반격했습니다.']);
  gain.sort((a, b) => a[0] - b[0]); const best = { '명중했습니다': 1, '적을 떨어뜨렸습니다': 1, '미사일이 빗나갔습니다': 1 }; while (gain.length > 3) { let i = gain.findIndex((g, j) => !best[g[1]] && j !== gain.length - 1); if (i < 0) i = 0; gain.splice(i, 1); }
  for (const [t, head, body] of gain) add_(t, 'gain', head, body); const rank = { start: 0, step: 1, gain: 2 }; B.sort((a, b) => a.t - b.t || rank[a.k] - rank[b.k]);
  // 結び。最後の変化から少し飛ばして終える
  const tail = B[B.length - 1], end = Math.min(last.t, Math.max(over + .6, tail.t + (tail.k === 'gain' ? 1.8 : 2.6))), l1 = L[Math.min(L.length - 1, Math.round(end / TAPE))];
  B.push({ t: end, k: 'end', head: run.res.ok ? '이렇게 달라졌습니다' : RESULT_NO[run.res.why] || '잘 통하지 않았습니다', body: '', from: l0, to: l1, ok: run.res.ok }); return { beats: B, trace: L, end, job: T.job };
}
const RESULT_NO = { shot: '결국 격추됐습니다', hurt: '빠져나오기 전에 맞았습니다', chased: '적이 아직 뒤에 있습니다', ground: '땅에 부딪혔습니다', mslhit: '미사일에 맞았습니다', wide: '각도를 좁히지 못했습니다', lost: '적이 먼저 뒤를 잡았습니다', even: '서로 비슷하게 돌아섰습니다', sluggish: '아직 속도가 모자랍니다' };
/* 同じ場面で機動をしなかった記録から、何が起きたかをひと言で。困った事が起きていなければ空 */
function bareSays(run) {
  if (!run || run.no || run.res.ok) return ''; const w = run.w, e = w.events.find(e => e.k === 'gun' && e.by === 'foe' && e.hits > 0), y = run.res.why;
  if ((y === 'hurt' || y === 'shot') && e) return `그대로 돌기만 하면 ${Math.max(1, Math.round(e.t))}초 뒤에 맞습니다.`; return { chased: '그대로 돌기만 하면 적을 떼어 내지 못합니다.', wide: '그대로 따라 돌면 각도가 줄지 않습니다.', lost: '그대로 따라 돌면 적에게 뒤를 내줍니다.', even: '그냥 돌아서면 적도 비슷하게 돌아섭니다.', sluggish: '그대로 돌면 속도가 붙지 않습니다.', mslhit: '그대로 있으면 미사일에 맞습니다.' }[y] || '';
}
