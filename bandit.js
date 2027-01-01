'use strict';
/* ==================================================================
   2편(1970年代)の、敵の操縦士。数は少なく、1機ずつが落ちにくい。飛び方はぜんぶ本物の機体の力の中(ai.js と moves.js をそのまま使う)
     BANDIT.take(w, { on, line, home, gap, calm })   任務の頭で1度
     BANDIT.step(w, P, dt)     毎歩。誰が追われ、誰が自機のうしろへ回るか
     BANDIT.fly(w, o, dt)      lookout.js の mind から。敵の1歩
     BANDIT.shaken(o)          うしろに付いたのに振り切られた(lookout.js から)。しばらく遠くへ抜ける
     o.habit                   うしろに付かれた時のくせ   up 上へ宙返り   down 背面から海面へ   stop 急に遅くなって前へ出させる   turn いつも同じ側へ急旋回
     on(出来事, 中身)          trick くせが出た(id は、うしろから見える動き。up down stop turn)   smoke 煙を引いて逃げ始めた   lost 線を越えて帰った   relief 大隊長が、うしろの敵を追い払った
   1機の流れ
     こちらを気にしながら回る → うしろから狙われて気付く → くせの機動で振り切る → 息をつく(いちばんの狙い目) → また回る
     その間に、別の1機が自機のうしろ上へ寄り、間合いが来ると詰めてくる。機関砲が当たると、煙を引いて海面へ下り、線の方へ逃げる
   ================================================================== */
const BANDIT = (() => {
const S = { w: null, on: null, t: 0, line: -9800, home: [0, 0, -1], hunter: null, go: 0, since: 0, calm: 0, gap: [10, 16], runs: 0 }, MOVE_OF = { up: 'immel', down: 'splits', stop: 'scissors', turn: 'break' }, LOOKS = { immel: 'up', hiyo: 'up', splits: 'down', deck: 'down', scissors: 'stop', break: 'turn' };
const brain = o => o.b_ ||= { m: null, press: 0, rest: 0, deck: 0, n: 0, jt: 0, js: 1, spent: 0, side: Math.random() < .5 ? -1 : 1, see: .35 + Math.random() * .4 };
const live = w => w.them.filter(o => o.alive && !o.sunk && !o.rail), sky = o => o.pos[1] - o.ground, apart = (a, b) => len(sub(a.pos, b.pos));
const ctl = (w, o, D, top, thr = 1, more) => { const k = SKILL.vet, t = o.tgt?.p ? o.tgt : w.me, c = command(o, { D: norm(D), top, thr }, false, aimAt(o, t, k.lag), k, t); return more ? Object.assign(c, more) : c; };

/* ---------- うしろに付かれた時 ---------- */
/* 真うしろは、座席と胴体の陰になって見えない。横へ出るほど、近いほど早く気付く。1度逃げた後は用心深い。曳光弾が脇を抜ければ、すぐに跳ねる */
function pressed(w, o, b, dt) { const q = LOOKOUT.aimOn(o, w.me), on = w.me.alive && q.r < (b.n ? 920 : 800) && q.tail < 1.0 && q.nose < .30, k = (q.tail < .5 ? .30 : .30 + 1.1 * smooth((q.tail - .5) / .4)) * (q.r < 450 ? 1.7 : 1) * (b.n ? 1.3 : 1) + (w.me.firing && q.r < 1100 && q.nose < .14 ? 1.3 : 0); b.press = on ? b.press + dt * k : Math.max(0, b.press - dt * .5); return b.press > b.see; }
/* くせの機動を始める。高さや速さが足りなければ、急旋回に替える */
function begin(w, o, b) {
  const me = w.me, side = o.habit === 'turn' ? (o.side_ ||= Math.random() < .5 ? -1 : 1) : 0; let id = MOVE_OF[o.habit] || 'break'; if (id === 'splits' && sky(o) < 900) id = 'deck';
  if (id === 'splits' && !rehearse(o, me, id, side).ok) id = 'deck'; if (id === 'immel') id = ['immel', 'hiyo', 'break'].find(k => k === 'break' || rehearse(o, me, k, side).ok);
  b.n++; b.press = 0; if (id === 'deck') b.deck = 6 + 3 * Math.random(); else { b.m = makeMove(o, me, id, side); b.m.ahead = true; } S.on?.('trick', { o, id: LOOKS[id], n: b.n, did: id });
}
/* 海面すれすれを、左右に振りながら逃げる。煙を引いた機体(b.flee)は、もう強くは振れない。to が無ければ、いまの向きのまま相手から離れる */
function low(w, o, b, dt, to, y = 70) {
  const me = w.me, h = sky(o); b.jt -= dt; if (b.jt <= 0) { b.jt = .9 + 1.1 * Math.random(); b.js = -b.js; b.jk = .25 + .75 * Math.random(); } const d = to || horiz(add(mul(horiz(o.f), 1.4), horiz(sub(o.pos, me.pos)))), near = apart(o, me) < 1300, D = norm(add(d, add(mul(cross(d, UP), near ? b.js * b.jk * (b.flee ? .20 : b.calm ? .10 : .55) : 0), [0, clamp((y - h) / 520 - o.f[1] * .7, -.45, .30), 0])));
  return { L: toward(o, D, h < 260 && o.f[1] < -.12 ? o.nAv : near ? Math.min(o.nAv, b.flee ? 2.6 : b.calm ? 3.4 : o.nSus + 2.2) : Math.max(2.5, o.nSus)), thr: 1, fire: false };
}
/* 追われている側の、ふだんの飛び方。相手の方へゆるく回り続ける。回る速さ(rad/s)を決めて、そのぶんのGしか引かない。力を失わないので、こちらは無理をせずにうしろへ回り込める
   うしろの遠くにいる間は見えていないので、もっとゆるい */
const pull = (o, w) => Math.sqrt(1 + (o.V * w / G0) ** 2);
function wary(w, o, b) {
  const me = w.me, d = sub(me.pos, o.pos), r = len(d) || 1, u = mul(d, 1 / r), R = horiz(cross(horiz(o.f), UP)), side = Math.sign(dot(u, R)) || b.side, y = clamp((Math.min(me.pos[1], 2600) - 150 - o.pos[1]) / 1500, -.22, .22), tail = between(o.f, mul(u, -1)), rate = tail < 1.2 ? r > 1000 ? .055 : .085 : r > 2600 ? .13 : .10;
  return ctl(w, o, add(mul(horiz(o.f), .55), add(mul(R, side), [0, o.V < o.best.vs ? Math.min(y, -.03) : y, 0])), pull(o, rate), clamp(.75 + (o.best.vs * 1.12 - o.V) / 30, .2, 1));
}
/* 息をつく。まっすぐ、機首を少し下げて速さを取り戻す。機動で速さを失うほど長くかかる。いちばんの狙い目 */
const breathe = (w, o) => ctl(w, o, add(horiz(o.f), [0, sky(o) > 900 ? -.13 : sky(o) < 500 ? .08 : .0, 0]), 1.5), weary = o => clamp((o.best.vs * .98 - o.V) / 9, 2, 5.5);
/* 遠くへ抜けて、向き直る支度をする */
function away(w, o, b) { const me = w.me, d = horiz(sub(o.pos, me.pos)), r = apart(o, me); return ctl(w, o, add(mul(horiz(o.f), 1.3), add(mul(d, r < 2600 ? 1 : .2), [0, clamp((1900 - o.pos[1]) / 2600, -.12, .16), 0])), 2.4, clamp(.72 + (222 - o.V) / 30, .2, 1)); }

/* ---------- 自機のうしろへ回る ---------- */
/* 間合いを待つ所。自機のうしろ上、1.5km、高さは 600m ほど上。MiG-17 は F-4 より力が弱いので、まず速さと高さを取ってから、降りる勢いで詰める */
function stalk(w, o) {
  const me = w.me, f = horiz(me.f), P0 = add(me.pos, mul(f, -1500)), P = [P0[0], clamp(me.pos[1] + 560, me.ground + 400, Math.max(2500, me.pos[1] + 120)), P0[2]], d = sub(P, o.pos), D = len(d); 
  if (o.V < o.best.vs * 1.10) return ctl(w, o, add(mul(horiz(o.f), 1.2), add(mul(horiz(d), .8), [0, sky(o) > 700 ? -.10 : .0, 0])), 2, 1);
  const V = Math.max(o.best.vs * 1.25, me.V + clamp((dot(d, f) + 200) / 12, -20, 90)); return ctl(w, o, sub(add(P, mul(f, me.V * 4)), o.pos), D > 2500 ? 4.2 : 3.4, clamp(.7 + (V - o.V) / 24, .15, 1));
}
/* 詰める。自機の通った跡を追い、1km を切ったら前を狙って、短く区切って撃つ。初めの曳光弾は、まず当たらず、脇を抜けていく。叫ばれても曲がらずにいると(bite)、狙いが定まって当たり始める */
function creep(w, o, dt) {
  const me = w.me, k = SKILL.vet, q = LOOKOUT.aimOn(me, o), b = brain(o), slow = o.V < o.best.vs * 1.08, V = me.V + clamp((q.r - 420) / 8, 2, 95), thr = slow ? 1 : clamp(.8 + (V - o.V) / 22, .1, 1); if (q.r < 260 && q.vc > 20 || q.tail > 1.9 && q.r < 1500) return wingPilot(o, w, dt);
  if (q.r > 1000 || q.nose > .6) { const T = clamp((q.r - 600) / 420, 0, 2.2), P = add(me.pos, mul(me.f, me.V * T * .55 - 260)); b.aim = 0; return ctl(w, o, sub(P, o.pos), slow ? Math.max(2.4, o.nSus + .6) : 99, thr); }
  const s = aimAt(o, me, k.lag); b.aim = s.off < .3 ? (b.aim || 0) + dt : 0; b.cool = Math.max(0, (b.cool || 0) - dt); const near = LOOKOUT.S, bite = near.th === o && near.st === 'shout' ? smooth((near.t - 2.3) / 2) : 0, sway = k.wob * (1.1 + s.r / 800) * (1 + 1.6 * Math.exp(-b.aim / 1.1)) * (1 - .8 * bite), on = !b.cool && s.r < 980 && s.err < me.p.len * .30 / s.r * 1.3 + sway + (s.r > 560 ? .012 : 0);
  b.burst = on ? (b.burst || 0) + dt : Math.max(0, (b.burst || 0) - dt); if (b.burst > .8) { b.burst = 0; b.cool = s.r > 560 ? 1.1 : .7; }
  return command(o, { D: wobble(o, s.a, sway, dt, w.rnd), top: slow ? Math.max(3, o.nSus + 1) : 99, thr, track: s.off < .35, brake: q.vc > 60 && q.r < 420 ? 1 : 0 }, on, s, k, me);
}

/* 始めたくせの機動と、そのあとの海面すれすれを続ける。していなければ null */
function drill(w, o, b, dt) {
  if (b.m) {
    const q = flyMove(o, w.me, b.m, w, dt); if (q && b.m.t < 9 && !o.stall) { const up = saveFrom(o, .70); return { L: up || q.L, thr: q.thr, brake: up ? 0 : q.brake, fine: up ? null : q.fine, top: up ? null : q.top, fire: false }; }
    const was = b.m.id; b.m = null; o.ai.plan = null; if (b.more) { b.more = 0; if (apart(o, w.me) < 2400) { begin(w, o, b); return drill(w, o, b, 0); } } if (was === 'splits') b.deck = 3 + 2 * Math.random(); else b.rest = weary(o) + Math.random();
  }
  if (b.deck > 0) { b.deck -= dt; if (b.deck <= 0) b.rest = weary(o) + 1.5 * Math.random(); return low(w, o, b, dt); } return null;
}

/* ---------- 1歩 ---------- */
function fly_(w, o, dt) {
  const b = brain(o), me = w.me; b.rest = Math.max(0, b.rest - dt); b.spent = Math.max(0, b.spent - dt);
  if (!b.flee && o.hp < 62 && o.hitBy?.by?.team === 0) { b.flee = 1; b.m = null; b.deck = 0; o.ai.plan = null; S.on?.('smoke', o); } if (b.flee) { if (o.pos[2] < S.line) { WAR.park(o); S.on?.('lost', o); } const c = low(w, o, b, dt, S.home); c.thr = .6; return c; }
  if (inbound(w, o)) { b.m = null; return wingPilot(o, w, dt); }      // ミサイルは、ai.js の避け方で避ける
  const trick = drill(w, o, b, dt); if (trick) return trick;
  if (o.tgt !== me) return wingPilot(o, w, dt);
  if ((o !== S.hunter || !S.go) && pressed(w, o, b, dt)) { begin(w, o, b); return fly_(w, o, 0); }
  if (b.rest > 0) return breathe(w, o); if (b.spent > 0) return away(w, o, b); return o === S.hunter ? S.go ? creep(w, o, dt) : stalk(w, o) : wary(w, o, b);
}

/* ---------- 役目 ---------- */
/* うしろへ回るのは、いつも1機だけ。まず待ち場所へ寄り、間が空いて、うしろに入れた時に詰める。振り切られたら抜けて、また間を置く
   残りは、追われているか、大隊長の相手をしている。最後の1機は、追われながらも隙があれば向かってくる */
function quit_(o, sec, near) { brain(o).spent = sec; if (S.hunter === o) S.hunter = null; S.go = 0; S.calm = (S.gap[0] + (S.gap[1] - S.gap[0]) * Math.random()) * (near ? 1 : .45); }      // 本当にうしろまで来た時(near)は、次まで長く空ける
function step(w, P, dt) {
  const me = w.me, h = S.hunter, mate = w.us.find(o => o !== me && o.alive); S.calm = Math.max(0, S.calm - dt);
  if (h && (!h.alive || h.sunk || h.b_?.flee || h.b_?.spent > 0 || h.b_?.m)) { S.hunter = null; S.go = 0; } else if (h && S.go) {
    S.since += dt; const on = LOOKOUT.S.th === h; S.hold = on ? (S.hold || 0) + dt : 0; if (S.hold > 7.5) { const near = mate && apart(mate, h) < 4200; quit_(h, 9, 1); if (near) S.on?.('relief', h); } else if (!on && S.since > 11) { const q = LOOKOUT.aimOn(me, h); if (S.since > 30 || q.tail > 1.0 || q.r > 1700 || q.r > 1000 && q.vc < 4) quit_(h, 6); }      // うしろに入れないまま、ぐるぐる回り続けない
  }
  /* 間合いを待っているうちに、自機に追われ始めたら、その役は別の1機に譲る */
  S.eyed = h && !S.go && w.foe === h && apart(me, h) < 3000 ? (S.eyed || 0) + dt : 0; if (S.eyed > 2.5) { S.hunter = null; S.ripe = S.eyed = 0; S.calm = Math.max(S.calm, 3); }
  if ((S.t -= dt) > 0) return; S.t = .4; const L = live(w).filter(o => !o.b_?.flee), prey = L.includes(w.foe) ? w.foe : null; if (!L.length) return;
  if (!S.hunter && !P.peace) { const A = L.filter(o => { const b = brain(o); return !b.m && b.deck <= 0 && b.spent <= 0 && (o !== prey || L.length === 1 && b.press <= 0 && S.calm <= 0); }), score = o => { const q = LOOKOUT.aimOn(me, o); return -q.r / 2600 - q.nose * .4 - q.tail * .5; }; if (A.length) { S.hunter = A.reduce((a, o) => score(o) > score(a) ? o : a); S.since = S.go = 0; S.hunter.ai.plan = null; } }
  if (S.hunter && !S.go && S.calm <= 0) { const q = LOOKOUT.aimOn(me, S.hunter); S.ripe = (S.ripe || 0) + .4; if (q.r < 2700 && q.tail < 1.1 && S.hunter.V > me.V - 14 && (S.hunter.pos[1] > me.pos[1] + 120 || S.hunter.V > me.V + 24) || S.ripe > 15 && q.r < 2400 && q.tail < 1.25 || L.length === 1 && S.ripe > 12) { S.go = 1; S.ripe = S.since = S.hold = 0; S.runs++; S.hunter.ai.plan = null; } }
  for (const o of L) { const t = o === S.hunter || o === prey || !mate ? me : mate; if (o.tgt !== t) setMark(o, t); o.ai.pickT = 1.2; o.ai.rest_ = 0; if (t === me) o.ai.mode = 'fight'; }
}
function shaken(o) { if (S.w !== fight || !o.team) return; quit_(o, 7 + 5 * Math.random(), 1); }
function take(w, { on = null, line = -9800, home = [0, 0, -1], gap = [13, 20], calm = 8 } = {}) { Object.assign(S, { w, on, line, home, gap, calm, t: 0, hunter: null, go: 0, since: 0, hold: 0, runs: 0 }); }
/* 隣が撃たれたのを見て、すぐに強く曲がり、まだ追われていれば、続けて自分のくせで逃げる */
const spook = (w, o) => { if (!o.alive || o.b_?.m) return; const h = o.habit; o.habit = 'turn'; begin(w, o, brain(o)); o.habit = h; brain(o).more = 1; };
return { S, take, step, shaken, spook, fly: fly_, low, brain, begin, drill, pressed, stalk, creep, breathe };
})();
