'use strict';
/* ==================================================================
   戦闘機動。数字キーで呼び出すと、同じ飛行モデルの中で操縦だけを代わりに行う
   どの機体でも、出せるG・推力・失速速度はその場の値のまま。方向キーを押せば中断する
   name/short: 名前, steps: 段階の名前, use: いつ使うか, how: 何をするか
   ================================================================== */
const MOVES = [
  { id: 'break', name: '브레이크 턴', short: '브레이크', steps: ['최대 G로 꺾기'], use: '뒤에서 쏘려 하거나 미사일이 올 때', how: '적 쪽으로 가장 세게 꺾어 조준을 빗나가게 합니다. 속도를 많이 잃습니다.' },
  { id: 'hiyo', name: '하이 요요', short: '하이요요', steps: ['위로 빼기', '적 뒤로 넘기기', '내려오며 겨누기'], use: '너무 빨리 다가가 앞지르게 될 때', how: '속도를 높이로 바꿔 접근을 늦추고, 위에서 적의 뒤로 내려갑니다.' },
  { id: 'loyo', name: '로우 요요', short: '로우요요', steps: ['안쪽으로 내려가기', '당겨 올려 겨누기'], use: '뒤에서 도는데 각도가 안 줄 때', how: '선회 안쪽 아래로 내려가 속도를 얻고, 밑에서 당겨 올려 거리를 좁힙니다.' },
  { id: 'barrel', name: '배럴 롤', short: '배럴롤', steps: ['기수 들기', '크게 구르기', '수평 잡기'], use: '빠르게 따라붙는 적을 앞으로 보낼 때', how: '나선을 그려 앞으로 가는 거리를 줄입니다. 진행 방향은 그대로입니다.' },
  { id: 'immel', name: '임멜만 턴', short: '임멜만', steps: ['당겨 올리기', '반 바퀴 굴러 수평'], use: '속도가 남을 때 높이를 벌며 되돌아설 때', how: '반 바퀴 루프로 올라가 방향을 뒤집습니다. 속도가 높이로 바뀝니다.' },
  { id: 'splits', name: '스플릿 S', short: '스플릿S', steps: ['뒤집기', '당겨 내려가기'], use: '높이가 남을 때 속도를 벌며 되돌아설 때', how: '뒤집은 뒤 아래로 반 바퀴 돌아 방향을 뒤집습니다. 높이가 속도로 바뀝니다.' },
  { id: 'scissors', name: '시저스', short: '시저스', steps: ['적 쪽으로 번갈아 꺾기'], use: '적이 바로 뒤에서 옆으로 지나칠 때', how: '속도를 줄이며 좌우로 번갈아 꺾어, 적을 앞으로 밀어냅니다.' },
  { id: 'spiral', name: '디펜시브 스파이럴', short: '스파이럴', steps: ['내리꽂으며 돌기', '끌어올리기'], use: '느려진 채 바로 뒤를 잡혔을 때', how: '기수를 깊이 내리고 최대로 돌아 사격 각도를 주지 않습니다. 높이를 씁니다.' },
  { id: 'extend', name: '이탈 가속', short: '이탈', steps: ['G 풀고 가속'], use: '느려졌거나 싸움을 끊고 싶을 때', how: '적 반대쪽으로 기수를 살짝 내리고 G를 풀어 속도를 되찾습니다.' },
  { id: 'boom', name: '급강하 공격', short: '급강하', steps: ['솟구쳐 높이 벌기', '내리꽂으며 겨누기', '빠져나가며 솟구치기'], use: '적보다 높거나 속도가 남을 때', how: '위에서 내리꽂아 쏘고, 붙은 속도로 다시 높이 솟구칩니다. 돌면서 힘을 빼지 않으니 되풀이할 수 있습니다. 쏘는 건 직접 합니다.' }
];
const MOVE = Object.fromEntries(MOVES.map((m, i) => [m.id, Object.assign(m, { key: i + 1 })]));

/* 方向 w へ、合計 n G で曲がるための揚力 */
function bend(o, w, n) { const d = flat(w, o.f), yp = mad(UP, o.f, -o.f[1]), b = dot(yp, d), N = Math.max(1.02, Math.min(n, o.nAv)); return mad(yp, d, -b + Math.sqrt(Math.max(0, b * b + N * N - dot(yp, yp)))); }
let EDGE = 0;
const sideOf = (o, t) => Math.sign(dot(sub(t.pos, o.pos), cross(horiz(o.f), UP))) || 1;

/* 1ステップぶんの操縦を返す。終わったら null。m = { id, t, st, s, side, h0, r0 } */
function flyMove(o, t, m, w, dt) {
  if (m.pair) return pairMine(w, o, m, dt);
  const s = aimAt(o, t, 0), f = o.f, r = cross(horiz(f), UP), room = o.pos[1] - o.ground, R = o.best, next = () => { m.st++; m.s = 0; }, tol = o.p.tol; m.t += dt; m.s += dt;
  const yp = mad(UP, f, -f[1]), chasing = s.r < 1300 ? s.a : s.dir, on = t.alive;
  switch (m.id) {
    case 'break': {
      const q = w && inbound(w, o), turned = between(horiz(f), m.h0); if ((!q && ((turned > 2.9 && m.t > 1.5) || (on && s.off < .45 && m.t > 1))) || m.t > 8 || o.V < o.Vs * 1.2) return null;
      return { L: bend(o, add(mul(r, m.side), [0, clamp(.04 - f[1] * 1.6, -.5, .6), 0]), o.nAv), thr: q && q.r > 450 && o.V > R.vs * .7 ? .15 : 1 };
    }
    case 'hiyo': {
      if (!on || m.t > 12) return null;
      // 真上ではなく相手の側へ傾けて引き、推力も絞る。まっすぐ引き上げると、その間に相手だけが回ってしまう
      if (m.st === 0) { if (f[1] > .50 || m.s > 2.6 || o.V < R.vs * .62) next(); else return { L: bend(o, add([0, 1, 0], mul(r, 1.4 * sideOf(o, t))), Math.min(o.nAv, tol)), thr: s.vc > 12 ? .2 : 1 }; }
      if (m.st === 1) { if (s.off < .35 || m.s > 6) next(); else return { L: toward(o, s.dir, Math.min(o.nAv, tol)), thr: s.vc > 40 && s.r < 900 ? .3 : 1 }; }
      if (s.off < .10 || m.s > 4 || (s.r < 260 && s.vc > 30)) return null; return { L: toward(o, chasing, o.nAv, losRate(o, t, s)), thr: s.vc > 45 && s.r < 700 ? .25 : 1 };
    }
    case 'loyo': {
      if (!on || m.t > 11) return null;
      if (m.st === 0) { if (f[1] < -.42 || m.s > 2.6 || room < 800) next(); else { const Q = mad(t.pos, t.f, t.V * 1.0), D = norm(sub(Q, o.pos)); return { L: toward(o, norm([D[0], D[1] - .55, D[2]]), Math.min(o.nAv, o.nSus + 1.5)), thr: 1 }; } }
      if (s.off < .12 || m.s > 6) return null; return { L: toward(o, chasing, o.nAv, losRate(o, t, s)), thr: holdSpeed(o, o.V, o.n) };
    }
    case 'barrel': {
      const T = 4.6, slow = on && s.off > 1.6 ? .3 : 1;
      if (m.st === 0) { if (f[1] > .24 || m.s > 2) { next(); m.a = 0; m.ax = mad(m.h0, UP, .04); } else return { L: bend(o, UP, Math.min(o.nAv, tol) * .85), thr: slow }; }
      if (m.st === 1) { m.a += 2 * PI / T * dt; if (m.a >= 2 * PI - .25) next(); else { const e1 = flat(UP, norm(m.ax)), e2 = cross(norm(m.ax), e1), e = add(mul(e1, Math.cos(m.a)), mul(e2, Math.sin(m.a) * m.side)), n = Math.min(o.nAv, tol * .62) * (1 + .38 * Math.cos(m.a)), L = mul(flat(e, f), n); return { L, thr: slow }; } }
      if ((o.u[1] > .9 && Math.abs(f[1]) < .22) || m.s > 2.6) return null; return { L: bend(o, [0, -f[1] * 3 + .02, 0], 3.2), thr: 1 };
    }
    case 'immel': {
      if (m.st === 0) { if ((dot(f, m.h0) < 0 && f[1] < .16) || m.s > 16) next(); else return { L: mul(cross(m.r0, f), Math.min(o.nAv * .96, tol)), thr: 1 }; }
      if ((o.u[1] > .93 && Math.abs(o.w) < .6) || m.s > 3) return null; return { L: yp, top: UP, thr: 1 };
    }
    case 'splits': {
      if (m.st === 0) { if (o.u[1] < -.88 || m.s > 3) next(); else return { L: mul(flat([0, -1, 0], f), .2), top: flat([0, -1, 0], f), thr: .6 }; }
      if ((dot(f, m.h0) < 0 && f[1] > -.10) || m.s > 16) return null; const fast = o.V > R.vc * 1.12; return { L: mul(cross(f, m.r0), Math.min(o.nAv, tol + .3)), thr: fast ? .25 : .8, brake: fast ? 1 : 0 };
    }
    case 'scissors': {
      if (!on || m.t > 16 || (s.off < .75 && m.t > 1.2) || o.V < o.Vs * 1.12) return null;
      const now = dot(s.dir, r); if (m.s > 1 && Math.sign(now) !== m.side && Math.abs(now) > .12 || w && w.rush && w.rush.hunt && m.s > 1.75) { m.side = Math.sign(now) !== m.side && Math.abs(now) > .12 ? Math.sign(now) : -m.side; m.s = 0; m.n = (m.n || 0) + 1; if (m.n > 6) return null; }
      const keep = o.V < o.Vs * 1.42; return { L: bend(o, add(mul(r, m.side), [0, clamp(.16 - f[1] * 1.4, -.5, .5), 0]), o.nAv * .94), thr: keep ? 1 : .08, brake: keep ? 0 : 1 };
    }
    case 'spiral': {
      if (m.st === 0) { const out = f[1] < -.25 ? o.V * o.V / (G0 * Math.max(1.4, Math.min(o.nAv, tol) - .7)) * (1 - Math.sqrt(1 - f[1] * f[1])) : 0; if (room < 420 + out * 1.35 - f[1] * o.V * 1.2 || m.s > 11 || (on && s.off < .9 && m.s > 2.5)) next(); else return { L: bend(o, add(mul(r, m.side), [0, clamp((-.74 - f[1]) * 1.8, -1.2, 1), 0]), o.nAv * .97), thr: .12, brake: o.V > R.vs * .95 ? 1 : 0 }; }
      if (f[1] > -.03 || m.s > 9) return null; return { L: mul(flat(UP, f), Math.min(o.nAv, tol + .4)), thr: 1 };
    }
    case 'extend': {
      if (m.t > 9 || (o.V > Math.max(R.vs * 1.38, m.V0 * 1.12) && m.t > 2)) return null; const away = on ? horiz(sub(o.pos, t.pos)) : m.h0, low = room < 900, D = norm(add(add(horiz(f), mul(away, .30)), [0, low ? .02 : -.30, 0])); return { L: toward(o, D, low ? 1.6 : 1.4), thr: 1 };
    }
    case 'boom': {                            // 上から一撃して、また上へ抜ける。先に高さを稼ぐ所も含む
      const k = clamp(R.vs / 120, .8, 1.8), dh = o.pos[1] - t.pos[1], need = boomRoom(o), hot = o.V * 3.6 * Math.sqrt(density(o.pos[1]) / 1.225) > o.p.vne * .92;
      if (m.st === 0) { if (!on || dh >= need || o.V < R.vs * .92 || m.s > 8) next(); else { const D = norm(add(mul(s.off > 1.9 ? horiz(f) : horiz(s.dir), .55), [0, .84, 0])); return { L: toward(o, D, Math.min(o.nAv, tol)), thr: 1 }; } }
      if (m.st === 1) { if (!on || (s.r < 150 * k + o.p.b && m.s > .5) || (m.s > 5 && s.off > 1.3) || (s.off > 1.15 && s.r < 480 * k && m.s > 2.5) || m.s > 18) { next(); m.y0 = o.pos[1]; } else return { L: s.off > 1.1 ? toward(o, norm(add(s.dir, [0, -.8, 0])), Math.min(o.nAv, tol)) : toward(o, chasing, o.nAv, s.r < 1100 * k ? losRate(o, t, s) : null), thr: hot ? .15 : 1, brake: hot ? 1 : 0 }; }
      if (o.V < R.vs * .98 || m.s > 5.5 || on && dh > need * 1.15 || o.pos[1] - m.y0 > need * 1.8) return null; return { L: toward(o, norm(add(mul(horiz(f), .62), [0, m.s < .5 ? .5 : .80, 0])), Math.min(o.nAv, tol)), thr: 1 };
    }
  }
  return null;
}
/* 一撃の前に欲しい、相手より上の高さ(m)。速い機体ほど大きい */
const boomRoom = o => clamp(o.best.vs * o.best.vs / (2 * G0) * .55, 230, 620);
function makeMove(o, t, id, side) {
  const h0 = Math.abs(o.f[1]) > .985 ? horiz(mul(o.u, -Math.sign(o.f[1]))) : horiz(o.f), s = aimAt(o, t, 0);
  return { id, t: 0, st: 0, s: 0, V0: o.V, side: side || (id === 'barrel' ? -sideOf(o, t) || 1 : sideOf(o, t)), h0, r0: cross(h0, UP) };
}

/* 本番の前に同じ飛行モデルで先に飛ばしてみる。高さや速度が足りるかを調べる */
function rehearse(o, t, id, side, V) {
  const q = { ...o, fit: { ...o.fit }, ai: {}, trace: [], move: null, V: V || o.V }, e = { ...t, trace: [] }, m = makeMove(q, e, id, side), dt = 1 / 40, h0 = q.pos[1]; let slow = 9, low = 1e9, i = 0, top = h0, bottom = h0;
  for (; i < 720; i++) { const c = flyMove(q, e, m, null, dt); if (!c) break; fly(q, c, dt, () => .5); e.pos = mad(e.pos, e.f, e.V * dt); slow = Math.min(slow, q.V / q.Vs); low = Math.min(low, q.pos[1] - q.ground); top = Math.max(top, q.pos[1]); bottom = Math.min(bottom, q.pos[1]); if (!q.alive || q.stall) break; }
  return { ok: q.alive && !q.stall && slow > 1.06 && low > 180, slow, low, up: top - h0, down: h0 - bottom, turn: between(horiz(o.f), horiz(q.f)), time: i * dt, q };
}
/* 機動を始める。できない時は理由を返す { no: 'speed'|'height'|'target', need } */
function startMove(w, o, t, id, held) {
  if (MOVE[id]?.pair) return startPair(w, o, t, id, held);
  const s = aimAt(o, t, 0); if (!o.alive || o.stall || !MOVE[id]) return { no: 'stall' };
  if ((id === 'hiyo' || id === 'loyo') && (!t.alive || s.off > 1.75)) return { no: 'target' };
  const lean = dot(o.u, cross(horiz(o.f), UP)), dodge_ = w && w.rush && w.rush.hunter && o === w.me && Math.abs(lean) > .2 && (id === 'break' || id === 'spiral' || id === 'scissors' || id === 'barrel') ? -Math.sign(lean) : 0;      // 狙われている時は、今の旋回と逆へ切り返す
  const q0 = id === 'break' && w ? inbound(w, o) : null, side = held && held.x && (id === 'break' || id === 'spiral' || id === 'barrel' || id === 'scissors') ? Math.sign(held.x) : dodge_ && !q0 ? dodge_ : q0 ? Math.sign(dot(q0.dir, cross(horiz(o.f), UP))) || 1 : 0, m = makeMove(o, t, id, side);
  if (id === 'boom' && !t.alive) return { no: 'target' }; if (id === 'boom' && o.pos[1] - t.pos[1] < boomRoom(o) * .8 && o.V < o.best.vs * 1.08) return { no: 'power' };
  if (id !== 'break' && id !== 'scissors' && id !== 'boom') {
    const q = rehearse(o, t, id, side);
    if (!q.ok) {
      if (id === 'immel' || q.low > 180) { let V = o.V; for (let i = 0; i < 16 && V < o.p.vne / 3.6 * 1.25; i++) { V *= 1.05; if (rehearse(o, t, id, side, V).ok) return { no: 'speed', need: V }; } return { no: 'speed', need: 0 }; }
      return { no: 'height', need: q.down + (id === 'splits' ? 250 : 300) };
    }
  }
  if (o.move) endMove(w, o, o.move.on || t, 'next'); m.on = t; m.held = held ? { x: held.x, y: held.y } : { x: 0, y: 0 }; o.move = m; o.hold = 0;
  if (w) { m.ev = { t: w.t, t1: w.t, k: 'move', by: 'me', id, a: frameOf(o, t), b: null, end: '' }; w.events.push(m.ev); if (w.rush && o === w.me) HUNT.answer(w, id); } return { ok: true, m };
}
/* 機動の前後を比べるための値 */
function frameOf(o, t) { const s = aimAt(o, t, 0); return { off: s.off, tail: s.tail, r: s.r, vc: s.vc, V: o.V, h: o.pos[1], E: o.pos[1] + o.V * o.V / (2 * G0) }; }
function endMove(w, o, t, how) { const m = o.move; o.move = null; if (m && m.ev) { m.ev.t1 = w ? w.t : m.ev.t; m.ev.b = frameOf(o, t); m.ev.end = how; } }

/* いまの状況に合う機動。教本どおりの条件に合い、先に飛ばしてみて「このまま追う」より良くなる時だけ返す
   画面の番号を光らせるためのもので、勝手には始めない */
function advise(w, o, t) {
  if (!o.alive || !t.alive || o.stall || !w.hot) return ''; const k = caseNow(w, o, t), c = choices(w, o, t, k); if (k === 'msl') return c[0]; if (!c.length) return ''; let best = '', top = 0; const base = foresee(o, t, '') + EDGE;
  for (const id of c) { const v = merit(foresee(o, t, id) - base, prior(w, o, t, k, id), k); if (v > top) { top = v; best = id; } } return best;
}
/* 勧める強さ。先読みで得にならない物は勧めず、残った中では訓練の表の勝率の差(相手の腕ごと)を足して比べる */
let TRUST = 3;
const merit = (gain, known, k) => gain > (CHASE[k] ? -.5 : 0) ? gain + TRUST * known + (CHASE[k] ? .5 : 0) : -1;
/* いまの形が、訓練の10の状況のどれに近いか。どれでもなければ '' */
function caseNow(w, o, t) {
  const s = aimAt(o, t, 0), R = o.best, room = o.pos[1] - o.ground, u = scaleOf(w); if (inbound(w, o)) return 'msl';
  if (s.off > 1.5 && s.tail < .65 && s.r < 1900) return s.r < 480 * u && s.vc > 10 && s.off > 1.95 && s.off < 2.80 ? 'over' : o.V < o.Vs * 1.62 && s.r > 700 * u ? 'slow' : s.vc > 48 * u ? 'rush' : 'guns';
  if (s.off < 1.1 && s.tail > 1.3 && s.r < 1500 * u) return s.vc > 30 * u && PI - s.tail > .35 ? 'hot' : s.off > .22 && Math.abs(t.n) > 2 && s.vc < 25 ? 'lag' : '';
  if (o.V < o.Vs * 1.40 && s.tail > .8) return 'tired'; if (s.off > 1.9 && s.tail > 1.5 && s.r > 300) return o.V > R.vc * 1.12 ? 'pass' : room > 3200 && o.pos[1] - t.pos[1] > 260 ? 'high' : ''; return '';
}
/* 距離の物差し。2機の旋回半径が大きいほど、同じ状況でも間合いは広い */
const scaleOf = w => w.span || (w.span = clamp(.35 + .325 * (w.know.me.vs / w.know.me.ws + w.know.foe.vs / w.know.foe.ws) / 1000, .6, 1.12));
const tabOf = (w, o, t, k) => k ? DRILL_TAB[o.type + ':' + t.type]?.[k]?.[w.skill] : null, worth = r => r[2] / 100;      // 実戦で勧める時は、最後まで戦った勝率だけを見る
/* 表から見た、その機動の得。機動なしとの差(-1..1)。表のない組では 0 */
function prior(w, o, t, k, id) { const c = tabOf(w, o, t, k), r = c && c[DRILL[k].try.indexOf(id) + 1]; return r && DRILL[k].try.includes(id) ? worth(r) - worth(c[0]) : 0; }
/* 候補。追っている時は、訓練の表で相手の腕ごとに確かめた上位2つ。守りと互角の時は教本の条件に合う物から、表で勝率が下がる物を外す
   ミサイルは避けることが先なので、表で最も避けられた物を出す */
function choices(w, o, t, k) {
  const c = tabOf(w, o, t, k), both = r => r ? (r[0] + r[2]) / 200 : -1, top = c ? DRILL[k].try.map((id, i) => [id, both(c[i + 1])]).sort((a, b) => b[1] - a[1]) : [];
  if (k === 'msl') return [top.map(x => x[0]).find(id => id === 'break' || rehearse(o, t, id, 0).ok) || 'break'];
  return c && CHASE[k] ? top.filter(x => x[1] > both(c[0]) - .02 && x[0] !== 'break').slice(0, 2).map(x => x[0]) : suited(w, o, t).filter(id => prior(w, o, t, k || HOME[id], id) > -.06);
}
const CHASE = { hot: 1, lag: 1 }, HOME = { break: 'guns', barrel: 'rush', scissors: 'over', spiral: 'slow', hiyo: 'hot', loyo: 'lag', immel: 'pass', splits: 'high', extend: 'tired' };      // HOME: どの状況にも当たらない時に、表のどこを見るか
/* 教本の条件に合う機動の候補 */
function suited(w, o, t) {
  const s = aimAt(o, t, 0), room = o.pos[1] - o.ground, R = o.best, cross_ = PI - s.tail, c = [];
  if (s.off > 1.5 && s.tail < .65 && s.r < 1700) { if (s.r < 800 && s.vc > 25) c.push('scissors'); if (s.r < 800 && room > 2000) c.push('spiral'); if (s.vc > 45 && s.r < 900 && o.V > o.Vs * 1.8) c.push('barrel'); if (o.V > o.Vs * 1.5) c.push('break'); return c; }
  if (s.off < 1.1 && s.tail > 1.3 && s.r < 1600) { if (s.vc > 25 && s.r < 1200 && cross_ > .35) c.push('hiyo'); if (s.vc < 12 && s.off > .22 && Math.abs(t.n) > 2 && room > 1300 && s.r > 300) c.push('loyo'); }
  if (o.V < R.vs * .68 && s.tail > .8 && w.know.me.vmax > w.know.foe.vmax * .98) c.push('extend');      // 相手の方が速い時に離れようとすると、主導権を渡すだけになる
  if (s.off > 1.9 && s.tail > 1.5 && s.r > 400) { if (o.V > R.vc && Math.abs(o.f[1]) < .35) c.push('immel'); if (room > 2500 && Math.abs(o.f[1]) < .35) c.push('splits'); }
  return c;
}
/* id の機動をしたあと普通に追う場合の、9秒間の有利さ。id が空なら初めから追う。相手は、こちらを狙える時は追ってきて、それ以外は今の旋回を続ける */
function foresee(o, t, id) {
  const clone = a => ({ ...a, fit: { ...a.fit }, ai: {}, trace: [], move: null }), q = clone(o), e = clone(t), dt = 1 / 30, N = 270, hunts = aimAt(t, o, 0).off < .9; let m = id ? makeMove(q, e, id, 0) : null, sum = 0;
  if (id && id !== 'break' && id !== 'scissors' && !rehearse(o, t, id, 0).ok) return -99;
  for (let i = 0; i < N; i++) {
    let c = null; if (m) { c = flyMove(q, e, m, null, dt); if (!c) m = null; } const s = aimAt(q, e, 0), r = aimAt(e, q, 0);
    if (!c) c = { L: toward(q, s.r < 1300 ? s.a : s.dir, thrifty(q)), thr: holdSpeed(q, q.V, q.n), brake: s.vc > 60 && s.r < 500 ? 1 : 0 };
    const up = !m && saveFrom(q, .8); if (up) { c.L = up; c.top = null; }
    if (!e.ward) { const d = hunts ? { L: toward(e, r.r < 1300 ? r.a : r.dir, e.nAv), thr: holdSpeed(e, e.V, e.n) } : { L: mul(e.u, e.n), thr: e.thr }; const eu = saveFrom(e, .7); if (eu) d.L = eu; fly(q, c, dt, () => .5); fly(e, d, dt, () => .5); }
    else { fly(q, c, dt, () => .5); e.pos = mad(e.pos, e.f, e.V * dt); }                    // 任務の大きな機体はまっすぐ飛ぶだけ
    if (!q.alive) return -99; if (!e.alive) break;
    const near = s.r < 1800 ? 1 : 1800 / s.r; sum += dt * near * ((s.tail - s.off) / PI + (s.r < 850 && s.off < .22 && s.tail > .9 ? 1.2 * (1 - s.off / .22) : 0) - (s.r < 850 && r.off < .22 ? 1.4 * (1 - r.off / .22) : 0));
  }
  const E = a => a.pos[1] + a.V * a.V / (2 * G0); return sum + clamp((E(q) - E(e) - E(o) + E(t)) / 600, -1.5, 1.5) * 1.1;
}
