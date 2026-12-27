'use strict';
/* ==================================================================
   비행 일지 の筋書き(1장、1950年8月15日 진해)。画面には依存しない(sim.js の stepFight から w.play として呼ばれる)
   画面に知らせたいことは w.fx に { k: 'leaf', what, … } として積む。受け取るのは scene.js
   場面 w.chap.beat は fly → guns → six → pair → title → melee → rain → home の順。どれにも長さの限りがあり、何もしなくても先へ進む
   いつも、敵か守る相手が近くにいるようにしてある(suwon の組み方)。何も起こらない時間は tools/test/leaf.py が測る
     fly    3機で飛ぶ。米軍の편대장が、地上のトラックを撃ちに降りていく。その後ろへ、야크が2機寄ってくる。こちらには気付いていない
     guns   その2機を撃つ。間に合わなければ덕수が先に落とす
     six    いきなり撃たれ、穴が2つか3つ開く。「뒤를 봐라」。正面から見た絵で時がほとんど止まり、横へ倒せば相手は前へ抜ける。逃せば撃たれ、덕수が後ろの敵を落としてくれる
     pair   덕수 が야크に追われて脇を抜けていく。その야크を撃てば받을 술が1되。逃しても덕수は必ず生きて戻る
     title  題が空に出る(cuts.js)。画面の側が終わりを知らせるまで待つ
     melee  残りが、自分と덕수の後ろへ同時に来る。どちらを先に片付けるかは自分で選ぶ。自分が撃たれた時は、덕수が追い払いに来る(낼 술)
     rain   덕수 の機体から煙が出て、最後の야크は소나기へ逃げる。追うか、덕수の隣にいるか。追って見失えば、後ろの雨の中から出てくる。隣にいれば、덕수の後ろへ出てくる
     home   편대장 が戻り、덕수が隣に来る
   機体に付ける物  job 今の役目(下の JOB)  on 追っている相手  rail 決めた道筋(RAIL)。rail がある間は、飛行の計算をせずに道筋の上を動く
   S  日誌に残す数(diary.js)。owe 덕수が自分を助けた  owed 自分が덕수を助けた  acts 頼まれていないのにした事
   ================================================================== */
const CHAP = (() => {
const SITE = { at: [-3000, 4200], alt: 1450, head: .62 }, V0 = 122;      // 初めの場所と向き。통영 の海の上
const tell = (w, what, more) => w.fx.push({ k: 'leaf', what, ...more }), live = o => o.alive && !gone(o), axes = o => { const f = horiz(o.f); return [f, cross(f, UP)]; }, far = (a, b) => len(sub(a.pos, b.pos));
const set_ = (o, P, f, V) => { o.pos = P; o.f = o.nose = norm(f); o.u = o.cu = flat(UP, o.f); Object.assign(o, { V, n: 1, w: 0, aoa: 0, stall: 0, trace: [], rail: null, move: null, sunk: false }); };
/* 自分から見た [前, 上, 右] m の所へ置く */
const bring = (w, o, [x, y, z], V, turn = 0) => { const [f, r] = axes(w.me), P = add(w.me.pos, add(mul(f, x), add(mul(r, z), [0, y, 0]))); P[1] = Math.max(P[1], groundAt(P[0], P[2]) + 160); set_(o, P, turn ? spin(f, UP, turn) : f, V); tell(w, 'bring', { o }); };
/* 前の方の、近い陸 */
function coastAhead(o) { const f = horiz(o.f); for (const d of [1900, 2400, 3000, 3700, 4500]) for (const a of [-.25, .1, -.5, .4, -.8, .7]) { const P = mad(o.pos, spin(f, UP, a), d), y = groundAt(P[0], P[2]); if (y > 3 && y < 160) return [P[0], y, P[2]]; } return [o.pos[0] + f[0] * 2600, 0, o.pos[2] + f[2] * 2600]; }
/* 役目ごとの落ちにくさ。最後の1機は、소나기 の場面までは落ちない(当たれば逃げる) */
const tough = (w, o) => () => { const C = w.chap; return (C.extra || 0) > 2 && C.beat !== 'rain' && C.beat !== 'home' && !w.them.some(q => q !== o && live(q)) ? 0 : { run: .15, tail: .35, prey: .35, six: .35 }[o.job] || 1; };
/* 舞台の外で待たせる。見えず、撃てず、動かない */
const park = o => { o.job = 'park'; o.rail = { k: 'park' }; o.sunk = true; o.on = null; o.trigger = false; o.pos = [o.pos[0], 9000 + o.no * 200, o.pos[2]]; };
const off = o => o.sunk || o.job === 'park', yaks = w => w.them.filter(live), idle = w => yaks(w).filter(q => (off(q) || unseen(w, q.pos)) && q !== w.chap.keep);
/* 落とした機体の代わりに、もう1機。同じ枠を、無傷の機体に戻して使う。早く片付けても、その後が空かないように。3機まで */
function renew(w) {
  const C = w.chap, o = (C.extra || 0) < 3 && w.them.find(q => !q.alive && q.down && (q.sunk || w.t - q.down > 9) && unseen(w, q.pos)); if (!o) return null; C.extra = (C.extra || 0) + 1;
  const q = makePlane(o.type, o.pos, o.f, V0), keep = { no: o.no, team: o.team, slot: o.slot, tag: o.tag, skill: o.skill, guard: o.guard, p: o.p, know: o.know, ai: { ...o.ai, mode: 'merge', t: 0 }, soft: 1.25 }; for (const k in o) delete o[k]; Object.assign(o, q, keep); park(o); tell(w, 'renew', { o }); return o;
}
/* 画面に映っていない所か。eye は scene.js が毎コマ入れる */
const unseen = (w, p) => { const E = w.chap.eye, d = sub(p, E ? E.p : w.me.pos); return between(E ? E.f : w.me.nose, norm(d)) > (E ? E.a : .80) + .08; };
/* 自分から見た位置 */
const rel = (me, o) => { const [f, r] = axes(me), P = sub(o.pos, me.pos); return [dot(P, f), P[1], dot(P, r)]; };

/* 写しに残らない関数を付け直す。始める時と、保存した戦いを開く時(store.js) */
function revive(w) { const m = w.chap.mate; m.guard = () => m.hp > 45 ? .5 : 0; for (const o of w.them) o.guard = tough(w, o); }
function make({ seed, site = SITE } = {}) {
  const w = newFight({ me: 'p51', foe: 'yak9p', us: 3, them: 4, skill: 'rookie', start: 'front', alt: site.alt, arms: false, seed: seed || (Math.random() * 1e9) | 0, at: site.at }), me = w.me, m = w.us[1], L = w.us[2], [A, B, C, D] = w.them, f = [Math.sin(site.head), 0, -Math.cos(site.head)];
  Object.assign(w, { hot: true, limit: 9e9, play: API, chap: { no: 1, beat: 'fly', t: 0, T: 0, k: 0, mate: m, lead: L, bait: [A, B], keep: B, wake: [], eye: null, steer: 0, touch: -9, tip: 0, wet: 0, lines: {}, rolls: [], way: w.rnd() < .5 ? -1 : 1, S: { owe: 0, owed: 0, kills: 0, holes: 0, dodge: 0, erase: 0, shots: 0, alone: false, rain: '', acts: [] } } });
  set_(me, [site.at[0], site.alt, site.at[1]], f, V0); me.hardy = 2.4; me.job = 'me'; for (const o of w.us) { o.p = { ...o.p }; o.soft = 1; }
  bring(w, m, [22, 2.5, 25], V0); m.job = 'wing'; bring(w, L, [46, 5, -21], V0); L.job = 'lead'; L.guard = 0; L.paint = 'stock'; L.skill = 'vet'; m.skill = 'vet';
  for (const o of w.them) { o.p = { ...o.p, best: null }; o.soft = 1.25; } revive(w); A.soft = B.soft = 2.4; for (const o of w.them) park(o); w.foe = A; w.fx.length = 0; return w;
}
const go = (w, beat) => { const C = w.chap; C.beat = beat; C.t = 0; C.k = 0; tell(w, 'beat', { beat }); };
const once = (w, id) => w.chap.lines[id] ? false : (w.chap.lines[id] = 1);

/* ---------- 毎ステップ ---------- */
function step(w, dt) {
  const C = w.chap, me = w.me, m = C.mate; if (C.dead || C.over) { C.t += dt; return; } C.t += dt; C.T += dt; const W = C.wake; W.push({ pos: m.pos, f: m.f, u: m.u, n: m.n, V: m.V }); if (W.length > 1200) W.splice(0, 700);
  if (Math.hypot(me.sx, me.sy) > .3) C.steer += dt; C.S.shots = me.fired; if (me.ammo < 300) for (const G of me.guns) { G.ammo = G.g.rounds; }      // 1장では、弾切れを教えない
  for (const o of w.them) if (o.job === 'run' && !o.rail) { const r = far(o, me); o.away = (o.away || 0) + dt; if (r > 3000 || o.away > 3 && r > 900 && unseen(w, o.pos)) park(o); }
  if (C.beat !== 'rain' && C.beat !== 'home') { const L = yaks(w); if (L.length === 1) { L[0].fire = 0; L[0].hp = Math.max(L[0].hp, 30); } }
  BEAT[C.beat](w, C, me, m, dt); if (!w.foe || !live(w.foe) || off(w.foe)) { const L = yaks(w).filter(o => !off(o)); if (L.length) w.foe = nearer(w, L); } mischief(w, C, me, m, dt); touchy(w, C, me, m);
}
const nearer = (w, L) => L.reduce((a, b) => !a || far(b, w.me) < far(a, w.me) ? b : a, null);
/* 逃げていく */
const flee = o => { if (!live(o) || off(o)) return; o.job = 'run'; o.rail = null; o.on = null; o.trigger = false; o.away = 0; o.push = 1.3; };
/* 덕수 を、遠くで追いかけている事にして舞台から下げる */
const leaveMate = m => { m.job = 'far'; m.away = 0; m.on = null; m.trigger = false; };

/* 같은 데서 세 번 지웠다。いちばん困っている相手を덕수が引き受け、後の波も1機ずつになる */
function aid(w) {
  const C = w.chap, m = C.mate, R = C.rolls.find(r => r.kind !== 'mate'), o = R?.o || yaks(w).find(q => !off(q) && q !== C.keep); if (R) C.rolls.splice(C.rolls.indexOf(R), 1); if (!o || !live(o) || !live(m)) return; o.rail = null; o.trigger = false; o.job = 'run'; o.away = 0; o.push = 1; if (off(m) || far(m, w.me) > 900) { bring(w, m, [-150, 34, 46 * C.way], w.me.V + 24); m.sunk = false; } m.rail = null; m.on = o; m.job = 'hunt'; m.punch = 5;
}
const BEAT = {
  fly(w, C, me, m) {
    const L = C.lead; if (C.t > .9 && once(w, 'lead')) tell(w, 'radio', { id: 'down' }); if (C.t > 1.4 && once(w, 'stick')) tell(w, 'teach', { id: 'stick' });
    if (C.t > 2.5 && once(w, 'dive')) { L.job = 'strafe'; L.away = 0; tell(w, 'strafe', { o: L }); }
    if (C.t > 2.1 && once(w, 'come')) { const s = C.way; C.bait.forEach((o, i) => { bring(w, o, [1060 + 95 * i, -36 + 14 * i, (290 + 80 * i) * s], 88, -s * .42); o.job = 'bait'; }); w.foe = C.bait[0]; }
    if (C.t > 4.4 && once(w, 'rock')) { m.rock = 2.0; tell(w, 'spot'); } if (C.t > 6.5 && C.steer > .8 || C.t > 8.5) go(w, 'guns');
  },
  guns(w, C, me, m, dt) {
    const L = C.bait.filter(live), hit = C.bait.find(o => !live(o) || o.hp < 96), near = nearer(w, L); if (near && far(near, me) < 640 && once(w, 'fire')) tell(w, 'teach', { id: 'fire' }); if (near && far(near, me) < 540 && once(w, 'ahead')) tell(w, 'ahead');
    if (hit && !C.woke) { C.woke = C.t; for (const o of L) if (o !== hit) { flee(o); C.keep = o; } if (live(hit)) hit.job = 'limp'; }
    if (hit && !live(hit)) { if (!C.fell) { C.fell = C.t; leaveMate(m); for (const o of L) if (o !== hit) flee(o); } if (C.t - C.fell > 2.3) go(w, 'six'); return; }
    /* 長く掛かった時は、덕수 が片付ける */
    if (C.t > (C.woke ? C.woke + 6 : 15) && !m.on) { m.on = hit || near; if (m.on) { m.job = 'hunt'; m.punch = 5; if (unseen(w, m.pos) || far(m, m.on) > 700) { const o = m.on, [f] = axes(o); set_(m, add(o.pos, add(mul(f, -430), [0, 60, 0])), f, o.V + 30); tell(w, 'bring', { o: m }); } } }
    if (C.t > 23 && m.on && live(m.on)) down(w, m.on, m);
  },
  /* k: 0 忍び寄る  1 輪が閉じるのを待つ(時はほとんど止まっている)  2 振り切った  3 撃たれている  4 덕수 が撃つ */
  six(w, C, me, m, dt) {
    let o = C.six; if (!o) { o = C.six = w.them[2]; set_(o, add(me.pos, add(mul(me.f, -430), [0, 60, 0])), me.f, me.V); o.job = 'six'; o.rail = { k: 'six', t: 0, b: norm([-me.f[0], .16, -me.f[2]]), d0: 430, d1: 165, T: 1.0, up: .10, side: .12 }; if (me.move) endMove(w, me, o, 'next'); C.hush = 1; tell(w, 'bring', { o }); tell(w, 'cut', { on: 1, o }); if (!off(m)) park(m); }
    /* 前ばかり見ていた所へ、いきなり1連射。穴が2つか3つ開いてから、声がする */
    if (C.k === 0) { o.trigger = C.t < .5; if (C.t > .14 && !C.left && !C.nick) C.nick = C.left = 2 + (w.rnd() * 2 | 0); if (C.left && (C.gun = (C.gun || 0) - dt) <= 0) { C.gun = .10; C.left--; pierce(w, o, 2.5); } if (C.t > .62) { C.k = 1; C.left = 0; o.trigger = false; me.safe = w.t + 1; me.sure = 1; tell(w, 'six', { o }); } }
    if (C.k === 2) { const t = C.t - C.at; if (t > .95 && once(w, 'by')) { C.hush = 0; o.rail = { k: 'by', t: 0, K: s => [[0, [-150, 14, -8 * s]], [.42, [-40, 9, 34 * s]], [.80, [40, 11, 40 * s]], [1.25, [190, 16, 26 * s]]], side: C.side }; o.job = 'prey'; w.foe = o; tell(w, 'cut', { on: 0 }); } if (t > 1.5 && me.move) endMove(w, me, o, 'done'); if (t > 4.2 || !live(o) && t > 1.6) go(w, 'pair'); }
    if (C.k === 3) { const t = C.t - C.at; o.trigger = t < 1.0; if (t > .16 && C.left > 0 && (C.gun = (C.gun || 0) - dt) <= 0) { C.gun = .75 / C.holes; C.left--; pierce(w, o, 12 / C.holes + 3); } if (t > 1.25) { C.k = 4; C.at = C.t; const [f] = axes(me); set_(m, add(o.pos, add(mul(f, -190), [0, 34, 0])), f, me.V + 6); m.job = 'hunt'; m.on = o; m.rail = { k: 'six', t: 0, b: norm([-f[0], .13, -f[2]]), d0: 400, d1: 330, T: 1.2, up: .115, side: .02, aim: o }; tell(w, 'bring', { o: m }); } }
    if (C.k === 4) { const t = C.t - C.at; m.trigger = t > .5 && t < 1.55; if (t > 1.3 && live(o)) { C.S.owe++; down(w, o, m); tell(w, 'bymate', { o }); } if (t > 2.8) { C.hush = 0; tell(w, 'cut', { on: 0 }); m.rail = null; leaveMate(m); go(w, 'pair'); } }
  },
  pair(w, C, me, m, dt) {
    if (!C.k) { C.k = 1; const L = idle(w), o = L.includes(w.them[3]) ? w.them[3] : L[0]; if (!o) return go(w, 'melee'); C.rolls = [{ kind: 'mate', o, first: 1, T: 13 }]; } run_(w, C, dt); if (!C.rolls.length) go(w, 'title');
  },
  /* 題。画面の側が終わりを知らせる(C.go)まで、敵は出さない */
  title(w, C) { if (!C.k) { C.k = 1; C.go = 0; C.hush = 1; tell(w, 'title'); } if (C.go) { C.hush = 0; go(w, 'melee'); } },
  /* 残りが何度も来る。1度目は、傷付いて前を逃げる1機と、それに見とれている自分の後ろの1機。2度目は덕수と自分へ同時に。3度目は上から。太陽を背にした1機の影が先に翼の上を通り、1秒ほどして撃ってくる。前へ抜けたその1機を追うか、덕수の後ろの1機を追うか */
  melee(w, C, me, m, dt) {
    if (!C.k) { C.k = 1; C.wave = 0; C.rest = 1; C.rolls = []; C.keep = null; for (const o of w.them) if (live(o)) { o.soft = 1.25; o.hp = Math.max(o.hp, 78); o.fire = 0; o.fit.engine = 1; } } run_(w, C, dt); if (C.rolls.length) { C.rest = 0; if (C.t < 44) return; for (const R of C.rolls) flee(R.o); C.rolls = []; }
    if (!C.rolls.length && (C.rest += dt) > .8) {
      const L = idle(w); while (C.wave < 3 && L.length < 2) { const q = renew(w); if (!q) break; L.push(q); } const n = yaks(w).length; if (C.wave > 2 || C.t > 34 || !n) return go(w, 'rain'); if (L.length < Math.min(n, 2) && C.rest < 3.2) return; const t = [['limp', 'me'], ['mate', 'me'], ['top', 'mate']][C.wave++], K = C.aided ? [t.find(k => k !== 'mate')] : L.length > 1 ? t.slice(0, L.length) : [w.rnd() < .6 ? 'mate' : 'me']; if (!L.length) return go(w, 'rain'); 
      K.forEach((kind, i) => C.rolls.push({ kind, o: L[i], T: kind === 'limp' ? 13 : kind === 'top' ? 9 : 12, wait: kind === 'limp' ? 0 : K[0] === 'top' && i ? 3.4 : i * 1.3, lag: 1.7 + .75 * K.slice(0, i).filter(k => k === 'mate').length })); C.rest = 0;
    }
  },
  /* 덕수 が煙を引き、最後の야크は소나기へ逃げる。k: 1 選ぶ  2 追った  3 덕수 の隣にいた  4 終わり */
  rain(w, C, me, m, dt) {
    const o = C.k === 5 ? C.keep : C.keep && live(C.keep) ? C.keep : C.keep = idle(w)[0] || yaks(w)[0] || renew(w); if (!o) { if (C.t < 5 && (C.extra || 0) < 3) return; return go(w, 'home'); }
    if (!C.k) {
      if (C.t < .3) return; C.k = 1; C.at = C.t; const s = C.way, [f, r] = axes(me); if (off(m) || unseen(w, m.pos) || far(m, me) > 900) { set_(m, add(me.pos, add(mul(f, -200), add(mul(r, -s * 90), [0, 20, 0]))), f, me.V + 70); m.rail = { k: 'by', t: 0, K: q => [[0, [-200, 20, -90 * q]], [1.2, [20, 12, -46 * q]], [2.4, [170, 16, -90 * q]], [3.2, [250, 18, -130 * q]]], side: s }; tell(w, 'bring', { o: m }); } m.job = 'limphome'; m.smoke_ = 1; m.fit.engine = .55; m.way = -s;
      if (off(o) || unseen(w, o.pos) || far(o, me) > 900) set_(o, add(me.pos, add(mul(f, 520), add(mul(r, s * 330), [0, 60, 0]))), spin(f, UP, -s * .5), me.V * .95); o.rail = null; o.trigger = false; o.job = 'torain'; o.hp = 58; o.soft = 1.5; o.fit.engine = .7; w.foe = o; tell(w, 'bring', { o }); tell(w, 'fork', { o, m });
    }
    const t = C.t - C.at, dm = far(m, me), dO = far(o, me);
    if (C.k === 1) { const s = aimAt(me, o, 0); if (t > 3.5) { if (dm < 260 && dm < dO) { C.k = 3; C.S.rain = 'stay'; C.at2 = C.t; } else if (s.off < .5 && dO < 900 || t > 9) { C.k = dO < dm ? 2 : 3; C.S.rain = C.k === 2 ? 'chase' : 'stay'; C.at2 = C.t; } } }
    if (C.k === 2) { const u = C.t - C.at2, q = w.rain ? w.rain(o.pos) : 0; C.lostT = q > .35 && dO > 240 ? (C.lostT || 0) + STEP : 0; if (off(o) || u > 15 || C.lostT > .8) { park(o); C.S.rain = 'lost'; tell(w, 'lost'); C.k = 5; C.at2 = C.t; C.amb = 0; } }
    /* 見失った相手が、後ろの雨の中から出てくる。덕수 が引き返してきて落とす */
    if (C.k === 5) {
      if (!C.amb) { if (C.t - C.at2 < .8) return; C.amb = 1; C.at3 = C.t; me.hp = Math.max(me.hp, 24); me.safe = w.t + 3.2; me.sure = 1; set_(o, add(me.pos, add(mul(me.f, -420), [0, 50, 0])), me.f, me.V); o.job = 'six'; o.soft = 1.5; o.rail = { k: 'six', t: 0, b: norm([-me.f[0], .14, -me.f[2]]), d0: 420, d1: 175, T: 1, up: .10, side: .10 }; w.foe = o; tell(w, 'bring', { o }); }
      const v = C.t - C.at3; o.trigger = live(o) && v > .5 && v < 1.6; if (v > .7 && C.amb === 1) { C.amb = 2; C.left = JUKE.sway(me) > .5 ? 1 : 2 + (w.rnd() * 3 | 0); C.gun = 0; tell(w, 'ambush', { o }); } if (C.left > 0 && (C.gun -= dt) <= 0) { C.gun = .17; C.left--; pierce(w, o, 2.5); if (!C.left) tell(w, 'hit', { o }); }
      if (v > 1.7 && C.amb === 2) { C.amb = 3; o.rail = { k: 'by', t: 0, K: q => [[0, [-175, 18, 8 * q]], [.55, [-40, 12, 30 * q]], [.95, [40, 14, 36 * q]], [1.6, [210, 18, 24 * q]]], side: -C.way }; o.job = 'prey'; rescue(w, C, o, true); } if (v > 2.7 && C.amb === 3 && live(o)) down(w, o, m); if (v > 3.7) go(w, 'home'); return;
    }
    if (C.k === 3) { if (!C.back) { if (C.t - C.at2 < 1.2) return; C.back = 1; m.job = 'weave'; if (!off(o)) park(o); C.rolls = [{ kind: 'mate', o, T: 11, from: 'rain' }]; } run_(w, C, dt); if (!C.rolls.length) { C.k = 4; C.at2 = C.t; } }
    if (C.k === 4 && C.t - C.at2 > 1.2) go(w, 'home');
  },
  home(w, C, me, m) {
    if (!C.k) { C.k = 1; for (const o of w.them) flee(o); m.rail = null; m.on = null; m.trigger = false; if (off(m) || unseen(w, m.pos)) bring(w, m, [-90, 10, -46], me.V + 24); m.job = 'wing'; const L = C.lead; bring(w, L, [-170, 46, -30], me.V + 46); L.job = 'lead'; if (w.them.some(live)) tell(w, 'gone'); tell(w, 'radio', { id: 'form', wait: .05 }); }
    if (C.t > 2.6) { C.over = true; C.t = 0; tell(w, 'home'); }
  }
};

/* ---------- 後ろに付く役。kind: mate 덕수 の後ろへ  me 自分の後ろへ。T は、輪と案内が出てから何秒で終わるか ---------- */
function run_(w, C, dt) { for (const R of C.rolls.slice()) { if (R.wait > 0) { R.wait -= dt; continue; } R.t = (R.t || 0) + dt; if (ROLL[R.kind](w, C, R, dt)) C.rolls.splice(C.rolls.indexOf(R), 1); } }
const ROLL = {
  /* st: 1 脇を抜けていく  2 追われている  3 助けた  4 ひとりで抜けた */
  mate(w, C, R, dt) {
    const me = w.me, m = C.mate, o = R.o; if (!R.st) {
      if (!live(o)) return true; const s = R.side = -C.way, V = me.V + 80, see = !off(m) && !unseen(w, m.pos) && far(m, me) < 800 && rel(me, m)[0] > 60; R.st = 1; R.t = 0; m.on = null; m.trigger = false;
      if (!see) { set_(m, add(me.pos, add(mul(me.f, -300), [0, 26, 0])), me.f, V); m.rail = { k: 'by', t: 0, K: s => [[0, [-300, 26, 120 * s]], [1.2, [6, 15, 50 * s]], [2.3, [250, 28, 74 * s]], [3.6, [470, 40, 110 * s]]], side: s }; C.wake = []; for (let i = 0; i < 300; i++) C.wake.push({ pos: mad(m.pos, me.f, -(300 - i) * STEP * V), f: me.f, u: UP, n: 1, V }); set_(o, mad(m.pos, me.f, -330), me.f, V); o.rail = { k: 'tail', t: 0, lag: R.lag || 1.7 }; tell(w, 'bring', { o: m }); }
      else { const [f, r] = axes(m); set_(o, add(m.pos, add(mul(f, -560), add(mul(r, s * 260), [0, 260, 0]))), norm(add(mul(f, .8), add(mul(r, -s * .3), [0, -.3, 0]))), m.V + 60); o.rail = { k: 'dive', t: 0, T: 2.0, lag: R.lag || 1.7, from: o.pos }; }
      m.job = 'weave'; m.ph = s > 0 ? .9 : 4.0; o.job = 'tail'; o.on = m; o.hp = Math.max(o.hp, 100); tell(w, 'bring', { o }); tell(w, 'hunted', { o, first: R.first, from: R.from });
    }
    const front = rel(me, o)[0]; if (R.st === 1 && R.t > .8 && (front > 40 || R.t > 4)) { R.st = 2; R.on = R.t; if (C.rolls.length < 2 || !w.foe || !live(w.foe) || off(w.foe)) w.foe = o; tell(w, 'teach', { id: 'tap', o }); }
    const hot = live(o) && w.hitLog.reduce((n, h) => n + (h.on === o && h.by === 'me' && h.t > w.t - 8 ? 1 : 0), 0) > 2; o.trigger = live(o) && R.st < 3 && R.t > 1.5 && Math.sin(R.t * 2.4) > .25;
    if (R.st < 3 && (!live(o) || hot)) { R.st = 3; R.end = R.t; C.S.owed++; o.trigger = false; flee(o); tell(w, 'saved', { o, n: C.S.owed, first: R.first }); }
    /* 덕수 はひとりで抜ける。翼に穴は開くが、落ちない */
    if (R.st === 2 && R.t - R.on > R.T + (C.touch > w.t - 6 || w.foe === o && aimAt(me, o, 0).off < .22 ? 7 : 0)) { R.st = 4; R.end = R.t; C.S.alone = true; o.trigger = false; flee(o); pierceMate(w, o, m); tell(w, 'alone', { o }); }
    return R.st > 2 && R.t - R.end > (R.first ? 1.8 : 1.0);
  },
  /* 傷付いて、煙を引きながら目の前を逃げる。落とすのはたやすいが、その間、덕수の後ろは空く */
  limp(w, C, R, dt) {
    const me = w.me, o = R.o; if (!R.st) { R.st = 1; R.t = 0; const [f, r] = axes(me), s = C.way; if (off(o) || unseen(w, o.pos) || far(o, me) > 900) { set_(o, add(me.pos, add(mul(f, -260), add(mul(r, s * 70), [0, 60, 0]))), f, me.V + 90); o.rail = { k: 'by', t: 0, K: q => [[0, [-260, 60, 70 * q]], [1.1, [40, 34, 46 * q]], [2.2, [330, 16, 60 * q]]], side: s }; tell(w, 'bring', { o }); } o.job = 'limp'; o.hp = Math.min(o.hp, 46); o.soft = 1.7; o.fit.engine = .55; o.smoke_ = 1; w.foe = o; tell(w, 'wounded', { o }); }
    if (!live(o)) return R.end ? R.t - R.end > .6 : !(R.end = R.t); if (R.t > R.T) { flee(o); return true; } return false;
  },
  /* 上から。太陽を背にして横切るので、影が先に翼の上を通る。輪も声も無い。影を見て動いていれば外れる。st: 1 日の当たる所へ出るのを待つ  2 影  3 撃つ  4 前へ抜けた */
  top(w, C, R, dt) {
    const me = w.me, o = R.o; if (!live(o)) return !R.end ? (R.end = R.t, false) : R.t - R.end > .6;
    if (!R.st) { R.st = 1; R.t = 0; R.s = w.rnd() < .5 ? -1 : 1; } if (R.st === 1) { if ((w.lit ? w.lit() : 1) < .55 && R.t < 4) return false; R.st = 2; R.at = R.t; const s = R.s; o.job = 'six'; o.trigger = false; o.fire = 0; set_(o, add(me.pos, mul(w.sunDir || [.3, .68, .66], 170)), me.f, me.V + 40); o.rail = { k: 'over', t: 0, T: .36, S: w.sunDir || [.3, .68, .66], side: s }; tell(w, 'bring', { o }); tell(w, 'over', { o, side: s }); }
    const t = R.t - R.at; if (R.st === 2 && t > 1.34) { R.st = 3; R.ok = JUKE.sway(me) > .42 || !!me.move; o.trigger = true; me.safe = w.t + 1.4; me.sure = 1; w.foe = o; if (R.ok) { C.S.dodge++; tell(w, 'slip', { o, again: 1, top: 1 }); } else { R.left = R.holes = 2 + (w.rnd() * 4 | 0); R.gun = .05; } }
    if (R.st === 3) { if (!R.ok && R.left > 0 && (R.gun -= dt) <= 0) { R.gun = .6 / R.holes; R.left--; pierce(w, o, 26 / R.holes + 2.5); if (!R.left) tell(w, 'hit', { o, n: R.holes, top: 1 }); } if (t > 2.05) { R.st = 4; o.trigger = false; o.job = 'prey'; o.soft = 1.5; } }
    if (R.st === 4 && t > R.T) { flee(o); return true; } return false;
  },
  /* 덕수 が声で知らせ、輪が閉じる時に進路を変えていれば外れる。時は止めない。st: 1 忍び寄る  2 輪  3 撃つ  4 前へ抜けた */
  me(w, C, R, dt) {
    const me = w.me, o = R.o; if (!live(o)) return !R.end ? (R.end = R.t, false) : R.t - R.end > .6; if (!R.st) { R.st = 1; R.t = 0; const [f] = axes(me); set_(o, add(me.pos, add(mul(f, -760), [0, 90, 0])), f, me.V); o.job = 'six'; o.rail = { k: 'six', t: 0, b: norm([-f[0], .12, -f[2]]), d0: 760, d1: 240, T: 1.6, up: .10, side: (w.rnd() - .5) * .3 }; tell(w, 'bring', { o }); R.go = w.rnd() < .5 ? -1 : 1; if (off(C.mate)) { bring(w, C.mate, [-60, 20, -C.way * 60], me.V + 40); C.mate.job = 'weave'; C.mate.ph = 2; } }
    if (R.st === 1 && R.t > .5) { R.st = 2; tell(w, 'ring', { o, T: 2.1, side: R.go }); }
    if (R.st === 2 && R.t > 2.6) { R.st = 3; R.ok = JUKE.sway(me) > .42 || !!me.move; o.trigger = true; me.safe = w.t + 1.4; me.sure = 1; if (R.ok) { C.S.dodge++; tell(w, 'slip', { o, again: 1 }); } else { R.left = R.holes = 3 + (w.rnd() * 5 | 0); R.gun = .05; } }
    if (R.st === 3) { if (!R.ok && R.left > 0 && (R.gun -= dt) <= 0) { R.gun = .7 / R.holes; R.left--; pierce(w, o, 32 / R.holes + 2.5); if (!R.left) tell(w, 'hit', { o, n: R.holes }); } if (R.t > 3.5) { R.st = 4; o.trigger = false; const a = rel(me, o); o.rail = { k: 'by', t: 0, K: s => [[0, a], [.45, [-60, 8, 34 * s]], [.85, [30, 10, 42 * s]], [1.3, [180, 16, 30 * s]]], side: R.go < 0 ? 1 : -1 }; o.job = 'prey'; if (!R.ok && !C.rolls.some(q => q.kind === 'mate' && q.st < 3)) rescue(w, C, o); if (C.rolls.length < 2) w.foe = o; } }
    if (R.st === 4 && R.t > R.T) { flee(o); return true; }
  }
};
/* 덕수 が後ろから来て、自分を撃った相手を追い払う。kill なら落とす */
function rescue(w, C, o, kill) {
  const me = w.me, m = C.mate, s = rel(me, o)[2] > 0 ? 1 : -1, [f, r] = axes(me); set_(m, add(me.pos, add(mul(f, -230), add(mul(r, 38 * s), [0, 36, 0]))), f, me.V + 60); m.rail = { k: 'by', t: 0, K: q => [[0, [-230, 36, 38 * q]], [1.1, [-6, 21, 30 * q]], [2.1, [170, 20, 16 * q]], [3.0, [290, 26, 34 * q]]], side: s };
  m.job = 'hunt'; m.on = o; m.trigger = true; m.offT = 1.5; tell(w, 'bring', { o: m }); C.S.owe++; if (!kill) { o.hp = Math.min(o.hp, 44); o.smoke_ = 1; o.fit.engine = .55; o.soft = 1.7; } tell(w, 'bymate', { o, again: C.S.owe > 1 });
}
/* 弾が当たったことにする。穴の数が日誌の「맞은 자리」になる */
function pierce(w, by, d) {
  const me = w.me, z = ['wingL', 'wingR', 'tail', 'body', 'wingR', 'wingL'][w.rnd() * 6 | 0], h = me.p.hull.body, s = z === 'wingL' ? -1 : z === 'wingR' ? 1 : 0, at = [z === 'tail' ? h[0] + 1 : lerp(h[0], h[1], .35 + .3 * w.rnd()), h[2] + (w.rnd() - .3) * h[3], s ? s * (1.4 + 3.2 * w.rnd()) : (w.rnd() - .5) * h[4]], r = cross(me.nose, me.u);
  me.hp -= d; me.took[z] = (me.took[z] || 0) + 1; w.chap.S.holes++; (w.chap.S.marks ||= []).push([+(at[2] / me.p.b * 2).toFixed(2), +(at[0] / me.p.len * 2).toFixed(2)]); me.hitBy = { by, how: 'gun', t: w.t }; w.fx.push({ k: 'hit', pos: add(me.pos, add(mul(me.nose, at[0]), add(mul(me.u, at[1]), mul(r, at[2])))), on: me, by, he: .8, zone: z, at }); if (me.hp <= 0) { me.hp = 0; me.why = 'blast'; }
}
function pierceMate(w, by, m) { const r = cross(m.nose, m.u); for (const z of [-3.1, 1.8, 2.9]) { m.took.wingR = (m.took.wingR || 0) + 1; w.fx.push({ k: 'hit', pos: add(m.pos, mul(r, z)), on: m, by, he: .9, zone: z < 0 ? 'wingL' : 'wingR', at: [0, 0, z] }); } m.hp = Math.min(m.hp, 62); }
/* 決めた所で落とす */
function down(w, o, by) { o.hp = 0; o.why = w.rnd() < .6 ? 'fire' : 'wing'; if (o.why === 'fire') o.fire = 1; o.rail = null; o.trigger = false; o.hitBy = { by, how: 'gun', t: w.t }; }

/* ---------- 頼まれていない事と、ぶつかること ---------- */
/* 덕수 の翼の先に張り付く。소나기 を抜ける。どちらも案内はしない */
function mischief(w, C, me, m, dt) {
  const act = id => { if (C.S.acts.includes(id)) return; C.S.acts.push(id); tell(w, 'act', { id }); }; if (!off(m) && !m.rail && live(m)) { const [x, y, z] = rel(m, me); C.tip = Math.abs(x) < 9 && Math.abs(y) < 5 && Math.abs(z) > 7 && Math.abs(z) < 16.5 ? C.tip + dt : Math.max(0, C.tip - dt); if (C.tip > 1.6) act('tip'); } const q = w.rain ? w.rain(me.pos) : 0; C.wet = q > .4 ? C.wet + dt : 0; if (C.wet > 1.6) act('rain');
}
function touchy(w, C, me, m) { if (!me.alive || C.hush) return; for (const o of w.all) { if (o === me || o === C.lead || !live(o) || off(o) || o.rail && o.rail.k !== 'tail') continue; const d = far(o, me); if (d > 14) continue; const [x, y, z] = rel(o, me); if (Math.abs(y) < 2.2 && (Math.abs(z) < 5.5 && Math.abs(x) < 8.5 || Math.abs(x) < 2.4 && Math.abs(z) < 10)) { me.hp = 0; me.why = 'crash'; C.hit = o === m ? 'mate' : 'yak'; if (o !== m) down(w, o, me); else pierceMate(w, me, m); w.fx.push({ k: 'boom', pos: me.pos }); return; } } }

/* ---------- 画面からの返事 ---------- */
/* 横へ倒した。side は自分から見た向き(右 1) */
function dodge(w, side) { const C = w.chap, o = C.six, me = w.me; if (C.beat !== 'six' || C.k !== 1) return; C.k = 2; C.at = C.t; C.side = side; C.S.dodge++; o.trigger = true; o.offT = .7; me.safe = w.t + 2.5; me.sure = 1; o.rail.free = 1; startMove(w, me, o, 'break', { x: side, y: 0 }); tell(w, 'slip', { o }); }
/* 輪が閉じるまで動かなかった */
function miss(w) { const C = w.chap; if (C.beat !== 'six' || C.k !== 1) return; C.k = 3; C.at = C.t; C.left = C.holes = 4 + (w.rnd() * 6 | 0); C.gun = 0; w.me.safe = w.t + 3; w.me.sure = 1; tell(w, 'hit', { o: C.six, n: C.holes }); }

/* ---------- 飛ばし方。返す物は sim.js の fly() への指令 ---------- */
const at_ = (o, V, L, more) => ({ L: saveFrom(o, .7) || L, fire: !!o.trigger, thr: clamp(.55 + (V - o.V) / 16, .05, 1), brake: o.V > V + 12 ? 1 : 0, ...more });
const steerTo = (o, f, r, x, y, top) => toward(o, norm(add(f, add(mul(r, clamp(x, -.5, .5)), [0, clamp(y, -.22, .22), 0]))), top);
const JOB = {
  wing: (w, o, me, dt) => { const C = w.chap; if (o.rock > 0) o.rock -= dt; return Object.assign(keep(w, o, me, dt, C.beat === 'home' || C.over ? [(C.sun || 1) * -20, 1.5, -4] : C.beat === 'fly' ? [22, 2.5, -20] : [-24, 3, -34]), { fire: false }); },
  /* 편대장。初めは自分の前。やがて、地上のトラックを撃ちに降りていく */
  lead: (w, o, me, dt) => Object.assign(keep(w, o, me, dt, [-19, 4.5, -41]), { fire: false }),
  strafe(w, o, me, dt) {
    o.away = (o.away || 0) + dt; const G = o.goal || (o.goal = coastAhead(o)), d = sub(G, o.pos), D = norm(o.away < 1.1 ? add(horiz(o.f), [0, -.35, 0]) : len(d) > 900 ? d : add(horiz(o.f), [0, .30, 0])), low = o.pos[1] - groundAt(o.pos[0], o.pos[2]); if (o.away > 20 || o.away > 7 && unseen(w, o.pos)) park(o);
    return at_(o, me.V + 40, toward(o, low < 260 ? norm(add(horiz(o.f), [0, .35, 0])) : D, 3.6), { fire: o.away > 4 && low > 260 && len(d) < 1700 && len(d) > 900 && Math.sin(w.t * 5) > -.4 });
  },
  /* 気付かずに、前をまっすぐ飛んでいる。自分の前へ、ゆるく寄ってくる */
  bait(w, o, me, dt) {
    const C = w.chap, [f, r] = axes(me), [d, y0, z0] = rel(me, o), A = o === C.bait[0], i = (A ? -14 : 34) * C.way, y = A ? -12 : 4, want = C.beat === 'fly' ? 620 : 290 + (A ? 0 : 60); if (d < 0 || Math.atan2(Math.abs(z0), d) > .95) { if (unseen(w, o.pos) && (o.lost = (o.lost || 0) + dt) > .5) { o.lost = 0; bring(w, o, [1050, y, i], me.V); } } else o.lost = 0;
    return at_(o, me.V + clamp((want - d) * .12, -62, 22), steerTo(o, f, r, (i - z0) / 460, (y - y0) / 600 + Math.sin(w.t * .8 + o.no) * .012, 2.4), { fire: false });
  },
  /* 傷付いて、ゆるく逃げる */
  limp(w, o, me) { const [f, r] = axes(o), s = Math.sign(Math.sin(w.t * .9 + o.no)) || 1; return at_(o, me.V * .86, steerTo(o, f, r, s * .5, -.06, 2.6), { fire: false }); },
  /* 前へ押し出された。しばらく目の前にいる */
  prey(w, o, me) { const [f, r] = axes(me), [d, y, z] = rel(me, o); return at_(o, me.V + clamp((290 - d) * .14, -20, 34), steerTo(o, f, r, (Math.sin(w.t * 1.3) * 70 - z) / 260, (14 - y) / 300, 3.2), { fire: false }); },
  run(w, o, me) { const f = horiz(o.f), a = horiz(sub(o.pos, me.pos)), y = clamp((o.ground + 1300 - o.pos[1]) / 1500, -.12, .16); return at_(o, me.V + 42, toward(o, norm(add(add(mul(a, .6), f), [0, y, 0])), 3.4), { fire: false }); },
  /* 소나기 へ逃げ込む。追えば追い付けるくらいの速さで */
  torain(w, o, me) { const P = w.rainAt ? w.rainAt(o.pos) : null, d = far(o, me), D = P ? norm([P[0] - o.pos[0], (900 - o.pos[1]) * .5, P[2] - o.pos[2]]) : horiz(o.f), r = cross(horiz(D), UP); return at_(o, me.V + clamp((330 - d) * .06, -26, 16), toward(o, norm(add(D, mul(r, Math.sin(w.t * .9) * .3))), 3), { fire: false }); },
  /* 煙を引いて、ゆっくり帰る */
  limphome(w, o, me) { const [f, r] = axes(o), [d] = rel(me, o); return at_(o, me.V + clamp((60 - d) * .06, -16, 10), steerTo(o, f, r, .10 * (o.way || 1), 0, 2), { fire: false }); },
  far(w, o, me, dt) { o.away = (o.away || 0) + dt; const b = w.them.find(q => q.job === 'run' && live(q)), D = b ? norm(sub(b.pos, o.pos)) : horiz(add(horiz(sub(o.pos, me.pos)), horiz(o.f))); if (o.away > 1.2 && unseen(w, o.pos) || o.away > 7) park(o); return at_(o, me.V + 40, toward(o, D, 3), { fire: false }); },
  /* 追って撃つ */
  hunt(w, o, me, dt) { const t = o.on; if (!t || !live(t)) { o.job = 'wing'; return JOB.wing(w, o, me, dt); } const s = aimAt(o, t, .06); o.V += clamp(t.V + clamp((s.r - 230) * .2, -12, 60) - o.V, -10, 16) * dt; return { L: saveFrom(o, .7) || toward(o, s.r < 1100 ? s.a : s.dir, o.nAv, s.r < 900 ? losRate(o, t, s) : null), fire: s.r < 620 && s.err < .02 + 7 / s.r, thr: 1 }; },
  /* 追われて逃げる。いつも自分の前にいるように、間合いを合わせる */
  weave(w, o, me) { const C = w.chap, [f, r] = axes(me), t = w.t, hot = C.rolls.some(R => R.kind === 'mate' && R.st === 2 && (C.touch > w.t - 6 || R.t > 8)), P = add(me.pos, add(mul(f, hot ? 430 : 500), add(mul(r, Math.sin(t * .8 + (o.ph || 0)) * 150), [0, 34 + Math.sin(t * .62) * 42, 0]))), d = sub(P, o.pos); return at_(o, me.V + clamp(dot(d, f) * .16, -30, 34), toward(o, norm(add(d, mul(f, me.V * 1.9))), 4.6), { fire: false }); },
  six: (w, o) => at_(o, w.me.V, mad(UP, o.f, -o.f[1])), tail: (w, o) => at_(o, w.me.V, mad(UP, o.f, -o.f[1])), park: () => ({ L: UP, fire: false, thr: .5 })
};
function mind(w, o, dt) { if (o.offT > 0 && (o.offT -= dt) <= 0) o.trigger = false; if (!o.alive || w.chap.over && o.team) return { L: mad(UP, o.f, -o.f[1]), fire: false, thr: .7 }; return (JOB[o.job] || JOB.run)(w, o, w.me, dt); }

/* ---------- 決めた道筋 ---------- */
const tailAt = (o, w, R) => { const W = w.chap.wake, q = W[Math.max(0, W.length - 1 - Math.round(R.lag / STEP))]; if (!q) return null; const r = cross(q.f, q.u); return [q, add(q.pos, add(mul(r, Math.sin(R.t * 1.1) * 6), mul(q.u, 4 + Math.sin(R.t * 1.7) * 3)))]; };
const RAIL = {
  park: () => {},
  /* 自分の後ろ。b は自分から見た向き、d は間合い */
  six(o, w, dt, R) {
    const me = w.me, f = me.f, u = JUKE.roof(me, f), r = cross(f, u), back = norm(add(mul(f, -1), add(mul(u, R.up), mul(r, R.side)))); R.d = lerp(R.d0, R.d1, smooth(R.t / R.T)); if (R.free) { JUKE.place(o, mad(o.pos, o.f, o.V * dt), dt); o.nose = o.f; o.u = flat(norm(add(o.u, mul(UP, dt * 2))), o.f); return; }
    R.b = JUKE.turnTo(R.b, back, 2.4 * dt); JUKE.place(o, add(me.pos, mul(R.b, R.d)), dt, me.V * 1.4 + 60); const t = R.aim || me, a = aimAt(o, t, 0); o.nose = norm(add(a.a, [0, Math.sin(w.t * 2.3) * .004, 0])); o.u = flat(norm(add(UP, mul(me.u, .5))), o.nose); o.cu = o.u; o.n = 1.2; o.w = 0; o.thr = 1;
  },
  /* 덕수 が通った跡を、lag 秒遅れてたどる */
  tail(o, w, dt, R) { const Q = tailAt(o, w, R); if (!Q) return; const [q, P] = Q; o.pos = P; o.f = q.f; o.u = o.cu = q.u; o.V = q.V; o.n = q.n; o.w = 0; o.thr = 1; const s = aimAt(o, o.on, .10); o.nose = norm(add(mul(o.f, 1.2), s.a)); o.u = flat(o.u, o.nose); },
  /* 上から降ってきて、その跡に乗る */
  dive(o, w, dt, R) { const Q = tailAt(o, w, R); if (!Q) return; const k = smooth(R.t / R.T); JUKE.place(o, add(mul(add(R.from, mul(o.on.f, o.on.V * R.t)), 1 - k), mul(Q[1], k)), dt, o.on.V + 160); o.nose = JUKE.turnTo(o.nose, aimAt(o, o.on, .1).a, 3 * dt); o.u = flat(norm(add(UP, mul(o.on.u, k))), o.nose); o.cu = o.u; o.n = 1.5; o.w = 0; o.thr = 1; if (R.t >= R.T) o.rail = { k: 'tail', t: R.t, lag: R.lag }; },
  /* 太陽と自分の間を、右から左(side が負なら左から右)へ横切ってから、後ろの上へ回り、撃ちながら前へ抜ける */
  over(o, w, dt, R) {
    const me = w.me, [f, r] = axes(me), k = R.t / R.T; if (k < 1) { JUKE.place(o, add(me.pos, add(mul(R.S, 170), add(mul(f, 10 * k - 5), mul(r, (30 * k - 15) * R.side)))), dt, me.V + 120); o.nose = o.f; o.u = flat(UP, o.f); o.cu = o.u; o.w = 0; o.thr = 1; return; }
    const a = rel(me, o); o.rail = { k: 'by', t: 0, K: s => [[0, a], [.95, [-205, 128, 34 * s]], [1.60, [-70, 46, 26 * s]], [2.10, [50, -4, 24 * s]], [2.85, [235, -26, 14 * s]]], side: R.side };
  },
  /* 脇を抜けて前へ。K は自分から見た [前, 上, 右] の時間割 */
  by(o, w, dt, R) {
    const me = w.me, [f, r] = axes(me), K = R.L || (R.L = R.K(R.side)), end = K[K.length - 1][0], q = JUKE.glide(K, Math.min(R.t, end)); JUKE.place(o, add(me.pos, add(mul(f, q[0]), add(mul(r, q[2]), [0, q[1], 0]))), dt, me.V + 420); o.nose = JUKE.turnTo(o.nose, o.f, 6 * dt); o.u = flat(spin(JUKE.roof(o, o.nose), o.nose, -R.side * .45 * Math.sin(Math.min(1, R.t / end) * PI)), o.nose); o.cu = o.u; o.n = 1.6; o.w = 0; o.thr = 1; if (R.t >= end) { o.rail = null; o.f = norm(o.f); o.nose = o.f; o.V = Math.min(o.V, me.V + 90); o.trace = []; }
  }
};
function ride(o, w, dt) { const R = o.rail; R.t = (R.t || 0) + dt; (RAIL[R.k] || CUTS.RAIL[R.k])(o, w, dt, R); o.ground = groundAt(o.pos[0], o.pos[2]); o.M = o.V / soundV(o.pos[1]); }

/* ---------- 数える ---------- */
function count(w) {
  const C = w.chap, me = w.me; for (const o of w.all) if (!o.alive && !o.down) { o.down = Math.max(.01, w.t); o.rail = null; const by = o.hitBy?.by; if (o === me) { C.dead = { t: w.t, why: me.crashed ? me.ground < 1 ? 'sea' : 'hill' : me.why === 'crash' ? C.hit || 'yak' : 'shot', wet: groundAt(me.pos[0], me.pos[2]) < 1 }; tell(w, 'dead'); continue; } if (by === me) { me.kills++; C.S.kills++; if (typeof POCKET === 'object') POCKET.kill(w, o); } tell(w, 'down', { o, mine: by === me }); }
}
/* 何かが起きている時か。試験(leaf.py)が、空いた時間を測るのに使う */
const busy = w => { const C = w.chap, me = w.me; return !!(C.hush || C.over || C.rolls.length || w.them.some(o => live(o) && !off(o) && (far(o, me) < 1200 || far(o, me) < 1800 && aimAt(me, o, 0).off < .9)) || me.firing || me.hitBy && w.t - me.hitBy.t < .3); };
/* ほかの長(tale.js から)でも使う道具 */
const kit = { set: set_, bring, park, axes, far, at: at_, steerTo, pierce, pierceMate, down, flee, JOB, RAIL, unseen, once };
const API = { no: 1, tell, SITE, make, revive, step, mind, ride, count, busy, dodge, miss, unseen, off, live, yaks, rel, kit, aid }; return API;
})();
