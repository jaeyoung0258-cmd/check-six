'use strict';
/* ==================================================================
   戦闘リビューの分析。記録だけを読んで、主導権の移り変わり・転機・各場面の良し悪しを文にする
   画面には依存しない。機体名は母音で終わる読みなので、助詞は 가/를/는/와 で固定
   有利さ adv = (相手から見た自分の角度 − 自分から見た相手の角度) / π。+1 = 真後ろを取った、−1 = 取られた
   ================================================================== */
const mmss = t => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;
const deg = a => Math.round(a * 180 / Math.PI);
const ro = s => s + (/[턴속]$/.test(s) ? '으로' : '로');
const FIX = {                                  // 外れた理由ごとの、次の撃ち方
  flare: '적이 플레어를 뿌린 직후라면 2~3초 기다렸다가 쏘는 편이 낫습니다.', gimbal: '적이 가로지를 때는 참고, 꼬리 쪽으로 돌아간 뒤 쏘세요.', rate: '적이 가로지를 때는 참고, 꼬리 쪽으로 돌아간 뒤 쏘세요.',
  cold: '적의 뒤쪽 45도 안에서 쏘면 배기열이 가려지지 않습니다.', slow: '더 가까이서 쏴야 추진제가 타는 동안 닿습니다.', turn: '적이 곧게 날거나 느려졌을 때 쏘면 따라갑니다.', ground: '적이 산을 등지고 낮게 날 때는 쏘지 마세요.', past: '조금 더 뒤로 돌아가서 쏘세요.'
};

const TURN = n => n.k === 'won' ? n.head.replace('되찾음', '되찾은').replace('잡음', '잡은') : n.k === 'lost' ? n.head.replace('내줌', '내준').replace('잡힘', '잡힌') : n.k === 'fox' ? n.side === 'foe' ? `${n.head.replace(/^적 | 피격$/g, '')}에 맞은` : `${n.head.replace(/ 발사.*/, '')}을 맞힌` : n.side === 'foe' ? '기총에 맞은' : '기총을 맞힌';      // 転機の一文
function analyze(w, U) {
  if (w.team) return analyzeTeam(w, U);
  const L = w.log, { me, foe } = w, B = foe.p.name, notes = [], last = L.length - 1, T1 = w.over ? w.over.t : w.t; if (last < 5) return { sum: '', notes: [], tips: [], rows: [], adv: [], state: [], T1 };
  const at = t => L[Math.max(0, Math.min(last, Math.round(t * 10)))], cut = (a, b) => { const q = L.filter(l => l.t >= a && l.t <= b); return q.length ? q : [at(a)]; };
  const mean = (a, f) => a.reduce((x, l) => x + f(l), 0) / a.length, top = (a, f) => a.reduce((x, l) => Math.max(x, f(l)), -1e9), low = (a, f) => a.reduce((x, l) => Math.min(x, f(l)), 1e9);
  const E = (h, V) => h + V * V / (2 * G0), Em = l => E(l.h, l.V), Ee = l => E(l.eh, l.eV), rate = (n, V) => deg(G0 * Math.sqrt(Math.max(0, n * n - 1)) / Math.max(60, V)), add_ = (t, k, head, body, o = {}) => notes.push({ t, k, head, body, side: 'me', w: 5, ...o });
  const sm = l => U.spd(l.V, l.h), se = l => U.spd(l.eV, l.eh), drop = (a, b, foeSide) => foeSide ? `${U.num(a.eV, a.eh)}→${U.spd(b.eV, b.eh)}` : `${U.num(a.V, a.h)}→${U.spd(b.V, b.h)}`;

  // 有利さの流れ(1.4秒の移動平均)を、有利・不利の区間に分ける。1.5秒に満たない区間は数えない
  const raw = L.map(l => (l.tail - l.off) / Math.PI), adv = raw.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 7); j <= Math.min(last, i + 7); j++) { s += raw[j]; n++; } return s / n; });
  const hot0 = w.pass || 0, state = adv.map((a, i) => L[i].t < hot0 + .5 || L[i].d > 3200 ? 0 : a > .28 ? 1 : a < -.28 ? -1 : 0); let seg = [];
  for (let i = 0; i <= last; i++) { const s = seg[seg.length - 1]; if (s && s.k === state[i]) s.b = i; else seg.push({ k: state[i], a: i, b: i }); }
  seg = seg.filter(s => s.k && s.b - s.a >= 15).reduce((o, s) => { const p = o[o.length - 1]; if (p && p.k === s.k) p.b = s.b; else o.push({ ...s }); return o; }, []);
  const held = k => state.filter(s => s === k).length / 10, moves = w.events.filter(e => e.k === 'move' && e.b);

  // 初めのすれ違い
  if (w.pass) { const l = at(w.pass), d = Em(l) - Ee(l); add_(w.pass, 'merge', '첫 교차', `나 ${sm(l)}, ${U.alt(l.h)}. 적 ${se(l)}, ${U.alt(l.eh)}. ${Math.abs(d) < 150 ? '에너지는 비슷했습니다.' : d > 0 ? `속도와 높이를 합친 에너지는 내가 ${U.alt(d)} 앞섰습니다.` : `속도와 높이를 합친 에너지는 적이 ${U.alt(-d)} 앞섰습니다.`}`, { side: 'both', w: 4 }); }

  // 主導権が移った場面と、その理由
  seg.forEach((s, i) => {
    const prev = seg[i - 1], t = L[s.a].t, t0 = Math.max(hot0, prev ? Math.max(L[prev.b].t - 2, t - 7) : t - 6), q = cut(t0, t), a = q[0], b = q[q.length - 1], near = low(q, l => l.d), chaser = q.filter(l => l.off < .9 && l.tail > 1.3 && l.d < 750), fast = chaser.length ? top(chaser, l => l.vc) : 0, passed = top(q, l => l.vc), n = mean(q, l => Math.abs(l.n)), en = mean(q, l => Math.abs(l.en)), wm = Math.round(mean(q, l => rate(l.n, l.V))), we = Math.round(mean(q, l => rate(l.en, l.eV)));
    const mv = moves.filter(e => e.t < t && e.t1 > t0 - 1 && e.t1 - e.t > 1).pop(), rates = wm && we ? ` 선회율은 나 ${wm}°/초, 적 ${we}°/초였습니다.` : '';
    if (s.k < 0) {
      const [why, fix] = prev && prev.k > 0 && near < 520 && fast > 35 ? [`${U.num(fast)}${U.name()} 빠르게 다가가다 적을 앞질렀습니다.`, '가까워지기 전에 [X로 줄이거나 2번 하이 요요로|추력 레버를 내리거나 하이 요요로] 넘기면 뒤에 남을 수 있었습니다.']
        : b.V < b.mvs * .80 && a.V - b.V > 12 ? [`급하게 당기느라 ${drop(a, b)}까지 느려져 선회가 둔해졌습니다.`, '[Z로 속도를 지키며 돌면|덜 밀어서 속도를 지키며 돌면] 이 구간을 버틸 수 있었습니다.']
        : b.eh - b.h > 260 && b.eh - b.h > a.eh - a.h + 120 ? [`적이 ${U.alt(b.eh - b.h)} 위로 올라간 뒤 내려오며 뒤를 잡았습니다.`, '따라 올라가지 말고 속도를 모으며 적 아래로 파고드세요.']
        : n < 1.9 ? ['거의 곧게 나는 동안 적이 돌아 들어왔습니다.', '[C로|적 보기로] 적을 보면서 계속 적 쪽으로 꺾으세요.'] : [`적이 더 빨리 돌아 안쪽으로 들어왔습니다.${rates}`, wm < we ? '선회로 맞서기보다 [9번 |]이탈 가속이나 상승으로 거리를 벌리는 편이 나았습니다.' : ''];
      add_(t, 'lost', prev ? '주도권을 내줌' : '먼저 뒤를 잡힘', why, { fix, w: 7, side: 'foe', seg: s });
    } else {
      const why = mv ? `${ro(MOVE[mv.id].name)} 적의 뒤쪽으로 돌아갔습니다. 적과의 각도가 ${deg(mv.a.off)}°에서 ${deg(mv.b.off)}°로 줄었습니다.`
        : prev && prev.k < 0 && near < 520 && passed > 30 && b.off < 1.2 ? '적이 너무 빨리 다가와 나를 지나쳤습니다.' : b.eV < b.evs2 * .80 && a.eV - b.eV > 12 ? `${B}가 급선회로 ${drop(a, b, 1)}까지 느려진 틈에 안쪽으로 들어갔습니다.`
        : a.h - a.eh > 260 ? `${U.alt(a.h - a.eh)} 높은 곳에서 내려오며 뒤를 잡았습니다.` : en < 1.9 ? '적이 곧게 나는 동안 돌아 들어갔습니다.' : `더 빨리 돌아 안쪽으로 들어갔습니다.${rates}`;
      add_(t, 'won', prev ? '주도권을 되찾음' : '먼저 뒤를 잡음', why, { w: 7, seg: s });
    }
  });

  // ミサイル
  for (const e of w.events) if (e.k === 'fox') {
    const m = e.m, hit = m.dmg >= 3, k = m.K, pos = `${U.dist(m.r0)}, ${e.by === 'me' ? '적' : '내'} ${m.tail0 < .7 ? '바로 뒤' : m.tail0 < 1.3 ? '뒤쪽 비스듬한 곳' : m.tail0 < 2.2 ? '옆' : '정면'}`, d = dodged(w, m), over = m.live && w.over;
    if (e.by === 'me') add_(m.at, 'fox', `${k.name} 발사, ${hit ? '명중' : over ? '도달 전 종료' : '빗나감'}`, `${pos}에서 쐈습니다. ${hit ? m.dmg >= 60 ? '한 발로 크게 부쉈습니다.' : `${d.flares ? '플레어를 이겨 내고 ' : ''}가까이서 터져 손상 ${Math.round(m.dmg)}%를 줬습니다.` : over ? '닿기 전에 승부가 났습니다.' : `${WHY_LOST[m.why] || WHY_LOST.past}.`}`, { w: 8, fix: hit || over ? '' : m.tail0 > 1.5 && !k.front ? '적의 뒤쪽에서 쏘세요. 이 미사일은 배기열만 쫓습니다.' : FIX[m.why] || FIX.past, m });
    else { const q = cut(m.at, m.end ?? T1), g = q.find(l => l.n > me.p.tol * .7), f = w.events.find(x => x.k === 'flare' && x.by === 'me' && x.t >= m.at - .3 && x.t <= (m.end ?? T1)), act = [g && `${Math.max(.1, g.t - m.at).toFixed(1)}초 뒤 급선회`, f && `${Math.max(.1, f.t - m.at).toFixed(1)}초 뒤 플레어`].filter(Boolean).join(', ');
      add_(m.at, 'fox', `적 ${k.name} ${hit ? '피격' : over ? '비행 중 종료' : '회피'}`, `${pos}에서 날아왔습니다. ${act ? act + '. ' : '피하는 동작이 없었습니다. '}${hit ? `손상 ${Math.min(100, Math.round(m.dmg))}%를 입었습니다.` : over ? '' : m.why === 'flare' ? '플레어를 쫓아갔습니다.' : '따라오지 못했습니다.'}`.trim(), { side: 'foe', w: 8, fix: !hit ? '' : !f && me.p && LOADOUT[me.type] ? '경보가 울리면 먼저 [G로 |]플레어를 뿌리세요.' : !g ? '[1번 |]브레이크 턴으로 미사일 쪽으로 꺾어야 합니다.' : m.r0 < 900 ? '이 거리에서는 피하기 어렵습니다. 뒤를 잡히기 전에 막아야 합니다.' : '', m }); }
  }

  // 機関砲。4秒以内に続けて撃った分は1つにまとめる
  for (const side of ['me', 'foe']) {
    const G = []; for (const e of w.events) if (e.k === 'gun' && e.by === side) { const p = G[G.length - 1]; if (p && e.t - p.t1 < 4) { p.t1 = e.t1; p.n += e.n; p.hits += e.hits; p.dmg += e.dmg; } else G.push({ ...e }); }
    for (const g of G) if (g.hits) { const l = at((g.t + g.t1) / 2), mine = side === 'me'; add_(g.t, 'gun', mine ? `기총 ${g.hits}발 명중` : `기총 ${g.hits}발 피격`, `${U.dist(l.d)}에서 ${g.n}발 중 ${g.hits}발이 맞아 손상 ${Math.min(100, Math.round(g.dmg))}%.`, { side, w: 5 + Math.min(2, g.dmg / 40), dmg: g.dmg }); }
  }

  // 機動の結果
  for (const e of moves) if (e.t1 - e.t > .9) {
    const a = e.a, b = e.b, M = MOVE[e.id], gain = (b.tail - b.off - a.tail + a.off) / Math.PI, dE = b.E - a.E, dV = U.num(b.V, b.h) - U.num(a.V, a.h), hurt = w.hitLog.some(h => h.by === 'foe' && h.t >= e.t && h.t <= e.t1 + .5), spd = `속도 ${dV >= 0 ? '+' : ''}${dV}${U.name()}`, cutShort = e.end === 'hand' && e.t1 - e.t < 2;
    const under = a.tail < .8, kept = !under && b.off < .42 && b.tail > 1.6, flatly = Math.abs(b.h - a.h) < 25;
    const ok = e.id === 'extend' ? b.V > a.V + 8 : e.id === 'splits' || e.id === 'immel' ? gain > .1 || b.off < a.off - .7 : gain > .15 || (under && b.tail > a.tail + .4);
    add_(e.t, 'move', `${M.name}${e.end === 'stall' ? ', 실속' : cutShort ? ', 중단' : ok ? ', 효과 있음' : kept ? ', 자리 지킴' : ', 효과 적음'}`, `${(e.t1 - e.t).toFixed(1)}초. 적과의 각도 ${deg(a.off)}°→${deg(b.off)}°, ${spd}, ${flatly ? '높이 그대로' : `높이 ${b.h >= a.h ? '+' : '−'}${U.alt(Math.abs(b.h - a.h))}`}.${hurt ? ' 도중에 맞았습니다.' : ''}`, { w: 5, fix: ok || kept || cutShort ? '' : `${M.use} 쓰는 기동입니다.` });
  }

  // 失速、撃てたのに撃たなかった場面
  let was = 0; for (const l of L) { if (l.st && !was) add_(l.t, 'stall', '실속', `${sm(l)}까지 느려져 조종이 듣지 않았습니다.`, { w: 6, side: 'foe', fix: '속도 숫자가 노랗게 바뀌면 당기는 힘을 풀고 기수를 내리세요.' }); was = l.st; }
  const miss = []; { let run = null; for (const l of L) { const ok = l.t > hot0 + .5 && l.d < 750 && l.er < 1.3 / Math.max(60, l.d) + .003 && !l.fire && w.over?.t - l.t > .4; if (ok) { if (run) run.b = l.t; else run = { a: l.t, b: l.t, d: l.d }; } else if (run && l.t - run.b > .3) { if (run.b - run.a >= .5) miss.push(run); run = null; } } if (run && run.b - run.a >= .5) miss.push(run); }
  for (const r of miss.slice(0, 3)) add_(r.a, 'chance', '쏠 기회를 놓침', `${U.dist(r.d)}에서 ${(r.b - r.a + .1).toFixed(1)}초 동안 조준이 맞았지만 쏘지 않았습니다.`, { w: 5.5 });

  // 決着と転機
  const [head, why] = w.over ? explain(w, U) : ['', ''], end = { t: T1, k: 'end', head, body: why, side: w.over?.win ? 'me' : w.over?.lose ? 'foe' : 'both', w: 10 }; notes.push(end);
  const sign = w.over?.win ? 1 : w.over?.lose ? -1 : 0, blown = sign > 0 ? foe.blown : sign < 0 ? me.blown : null;
  let key = blown ? notes.find(n => n.m === blown.m) : null; // 主導権を取った場面が転機と言えるのは、それが決着まで続いた時だけ
  if (!key && sign) { const s = notes.filter(n => n.k === (sign > 0 ? 'won' : 'lost')).pop(), rest = s ? state.slice(s.seg.a) : []; if (s && (T1 - s.t < 25 || rest.filter(k => k === sign).length > rest.length * .5)) key = s; } if (!key && sign) key = notes.filter(n => n.k === 'gun' && n.side === (sign > 0 ? 'me' : 'foe')).sort((a, b) => b.dmg - a.dmg)[0]; if (key) { key.big = true; key.w = 9.5; }

  // 多すぎると読めないので、重い順に12個まで。近い時刻に同じ種類が続く時は重い方だけ残す
  notes.sort((a, b) => b.w - a.w); const keep = []; for (const n of notes) { if (keep.length >= 12) break; if (n.k !== 'end' && keep.some(k => k.k === n.k && Math.abs(k.t - n.t) < 2.5 && n.k !== 'fox')) continue; keep.push(n); } keep.sort((a, b) => a.t - b.t || a.w - b.w);

  // 数字の比較
  const H = L.filter(l => l.t >= hot0), avg = f => mean(H.length ? H : L, f), fox = by => w.events.filter(e => e.k === 'fox' && e.by === by), hits = by => fox(by).filter(e => e.m.dmg >= 3).length, acc = o => o.fired ? `${o.hits}/${o.fired} (${(100 * o.hits / o.fired).toFixed(o.hits / o.fired < .1 ? 1 : 0)}%)` : '없음';
  const rows = [['뒤를 잡은 시간', `${Math.round(held(1))}초`, `${Math.round(held(-1))}초`], ['평균 속도', U.spd(avg(l => l.V), avg(l => l.h)), U.spd(avg(l => l.eV), avg(l => l.eh))], ['평균 고도', U.alt(avg(l => l.h)), U.alt(avg(l => l.eh))], ['최대 G', top(L, l => l.n).toFixed(1), top(L, l => l.en).toFixed(1)], ['기총 명중', acc(me), acc(foe)]];
  if (me.msl || foe.msl) rows.push(['미사일 명중', me.msl ? `${hits('me')}/${fox('me').length}` : '없음', foe.msl ? `${hits('foe')}/${fox('foe').length}` : '없음']);

  // 次の試合への助言。はっきりした物から3つまで
  const tips = [], slow = H.filter(l => l.V < l.mvs * .78).length / Math.max(1, H.length), dE = avg(l => Em(l) - Ee(l)), shots = w.events.filter(e => e.k === 'gun' && e.by === 'me'), far = shots.length ? shots.reduce((s, e) => s + at((e.t + e.t1) / 2).d * e.n, 0) / Math.max(1, shots.reduce((s, e) => s + e.n, 0)) : 0, back = held(-1), stalls = notes.filter(n => n.k === 'stall').length, rush = notes.filter(n => n.k === 'lost' && /앞질/.test(n.body)).length, badFox = fox('me').filter(e => !(e.m.dmg >= 3) && !e.m.live), bare = fox('foe').filter(e => e.m.dmg >= 3 && !dodged(w, e.m).flares).length, vs = U.spd(mean(H.length ? H : L, l => l.mvs) * .78, avg(l => l.h));
  const tip = (v, s, good) => tips.push([v, s, !!good]);
  if (stalls) tip(9, `실속이 ${stalls}번 있었습니다. 속도 숫자가 노랗게 바뀌는 순간이 당기는 힘을 풀 때입니다.`);
  if (bare && LOADOUT[me.type]) tip(8.5, `미사일에 맞을 때 플레어를 쓰지 않았습니다. 경보가 울리면 [G와 1번을 함께 누르세요|플레어를 누르고 미사일 쪽으로 세게 꺾으세요].`);
  if (slow > .34 && !w.over?.win) tip(8, `전투의 ${Math.round(slow * 100)}%를 ${vs}보다 느리게 보냈습니다. [Z로|덜 밀어서] 속도를 지키며 돌고, 느려지면 [9번으로|이탈 가속으로] 되찾으세요.`);
  if (rush) tip(7.5, `빠르게 다가가다 앞지른 장면이 ${rush}번입니다. 적이 크게 보이기 전에 [X로 줄이거나 2번을|추력 레버를 내리거나 하이 요요를] 쓰세요.`);
  if (miss.length > 1) tip(7, `조준이 맞았는데 쏘지 않은 순간이 ${miss.length}번입니다. 조준점이 노래지면 바로 쏘세요.`);
  if (shots.length && me.fired > 60 && far > 620 && me.hits / me.fired < .06) tip(6.5, `기총을 평균 ${U.dist(far)}에서 쐈습니다. ${U.dist(400)} 안쪽에서 짧게 끊어 쏘면 명중률이 크게 오릅니다.`);
  if (badFox.length && !hits('me')) tip(6, `미사일이 모두 빗나갔습니다. [마름모가 노랗게 깜박일|미사일 버튼이 다 노래질] 때까지 기다렸다가 쏘세요.`);
  if (back > 15 && back > held(1)) tip(5.5, `뒤를 잡힌 시간이 ${Math.round(back)}초로 깁니다. 적이 ${U.dist(1000)} 안에 들어오기 전에 [1번 |]브레이크 턴을 쓰세요.`);
  if (w.over?.win && held(1) > held(-1) + 5) tip(3, `적의 뒤를 ${Math.round(held(1))}초 지킨 것이 승리로 이어졌습니다.`, 1); if (w.over?.win && dE > 200) tip(2.5, `에너지를 평균 ${U.alt(dE)} 앞선 채 싸웠습니다. 이 여유가 있으면 언제든 덤비거나 빠질 수 있습니다.`, 1);
  if (!tips.length && dE < -250) tip(2, `에너지가 평균 ${U.alt(-dE)} 뒤졌습니다. 교차한 뒤 바로 당기지 말고 속도부터 확보하세요.`); if (!tips.length) tip(1, w.over?.win ? '같은 조건에서 베테랑이나 불리한 시작으로 바꿔 보세요.' : '승부처 장면을 느리게 돌려 보고, 그 2초 전에 다른 기동을 골라 보세요.');
  tips.sort((a, b) => b[0] - a[0]);

  const sum = `${mmss(T1)} 동안 적의 뒤를 ${Math.round(held(1))}초 잡았고, 내 뒤를 ${Math.round(held(-1))}초 내줬습니다.${key ? ` 승부처는 ${mmss(key.t)}에 ${TURN(key)} 순간입니다.` : ''}`;
  return { head, sum, notes: keep, tips: tips.slice(0, 3).map(t => ({ s: t[1], good: t[2] })), rows, adv, state, T1 };
}
const WHY_LOST = { flare: '플레어를 쫓아갔습니다', gimbal: '적이 탐색기가 볼 수 있는 각도를 벗어났습니다', rate: '가로지르는 적을 탐색기가 놓쳤습니다', cold: '적이 기수를 돌려 배기열이 가려졌습니다', ground: '지형에 가려 놓쳤습니다', slow: '추진제가 다 타고 느려져 따라가지 못했습니다', turn: '적의 급선회를 따라 돌지 못했습니다', past: '가까이 지나치지 못했습니다' };
