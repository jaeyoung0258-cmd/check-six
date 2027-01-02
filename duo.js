'use strict';
/* ==================================================================
   동반 출격。ふたりから4人までが、同じ組の敵と戦う連続出撃。画面には依存しない(tools/test/wing.js で確かめる)
   敵は1機ずつ、だれかが預かる。預かった人の端末が動かし、預かった人だけを狙う。だから、狙われる側の決まり(hunt.js, juke.js)は、ひとりの時とまったく同じに働く
   ほかの人の画面では、その敵も、人の機体と同じように届いた姿で動く(o.net)。撃つことはでき、傷は合計で預かった人へ送る
   1組 = 1出撃(run.js)。組ごとに基地から出直し、みんなが横に並んで始まる。弾を使い切って先に戻った人(o.home)は F.o で知らせ、敵を残して戻った時は、残った敵の体力(E.l)も host が送る
   落とされた人、戻った人、抜けた人の敵は、残った人が手分けして引き取る(adopt)。手の空いた人がいれば、2機以上預かっている人が1機譲る。持ち主が替わるたびに番号(ep)が1つ上がり、大きい方が本物。同じ番号なら、席の小さい人の分
   ほかの人に掛かった敵を撃てば、その攻撃は途切れる(foil)。いっしょに飛ぶ意味はここにある
   時計は合わせない。届いた物が何ミリ秒前の姿かだけを使う
   組の顔ぶれは、どの端末でも同じ種から作る。始めの置き場所だけは、進みを書く人(table.js の host)が作って送る(E)
   出撃の途中から来た人は、戦っている所へそのまま入る。その人の画面では、みんなの今の便りから世界をそろえ(dropIn)、ほかの人の画面では機体が1つ増える(come)。敵は増えず、手の空いた人として1機譲り受ける
   w.net = N { duo, mine 自分の席, by 席ごとの機体(抜けた席は null), mates ほかの人の機体, mate そのうち見守る1機, bots 敵と爆撃機の並び(番号で呼ぶ。o.net が空なら自分の預かり。o.own は持ち主の席), lone ほかの人がみな抜けた, last いちばん後に抜けた人の機体, host 置き場所を自分が決める }
     late 途中から入った, had この出撃で1度でも席に着いた人の番号
     人の機体には seat 席, net その人の番号, still この組の便りが最後に届いてからの秒(table.js の fly が書く), gone 抜けた, home 先に戻った時刻, newly この組から加わった, got その人から届いた傷の合計 が付く
   ================================================================== */
const DUO = (() => {
const { vec, r1, r2, r3, ms, ZONE } = DUEL, call_ = (w, k, who, more) => w.fx.push({ k: 'call', what: k, who, t: w.t, ...more });
const here = M => M.S.flatMap((q, i) => q[0][0] === '~' ? [] : [i]);      // 人のいる席。抜けた席の番号は「~席」(table.js)
/* 組ごとの種。どの端末でも、同じ敵の型・数・腕が出る */
function seedFor(R, M) { R.duo = true; R.mates = Math.max(1, here(M).length - 1); R.heads = M.h || R.mates; R.rnd = seeded((M.seed | 0) + R.no * 7919 + 13); R.drawn = null; foeOf(R); return R; }
/* その人が選んだ型の機体に替える */
function swap(w, R, m, type) {
  const p = makePlane(type, m.pos, m.f, m.V); for (const k of ['team', 'no', 'skill', 'slot', 'tag', 'tgt', 'soft', 'hp', 'kills']) p[k] = m[k]; p.u = p.cu = m.u; arm(p, eraOf(R).arms); w.all[w.all.indexOf(m)] = w.us[w.us.indexOf(m)] = p; for (const e of w.all) if (e.tgt === m) e.tgt = p; return p;
}
/* 次の出撃の世界。mine: 自分の席  prev: 前の出撃の世界(時代の始まりには無し)  at: 始める場所  left: 残した敵の体力  置き場所は、host なら layout で決めて書き出し、ほかの人は届いた物を settle で当てはめる */
function build(R, M, prev, at, mine, left) {
  const old = prev?.net?.by || []; seedFor(R, M); const w = nextWave(R, prev && { me: prev.me }, at, left), me = w.me, P = here(M); R.rnd = seeded((M.seed | 0) + R.no * 131 + mine * 977 + 5);      // 配る札は、それぞれ別に引く
  const N = w.net = { duo: true, on: DUO, M, key: `${M.i}/${M.n}`, mine, by: M.S.map(() => null), mates: [], bots: [...w.them, ...w.wards], give: {}, out: { m: [], x: [], l: 0, lT: 0 }, had: new Set(M.S.map(q => q[0])), sent: 0, seen: {}, gifts: [], thanks: [], passed: false, lone: false, cry: 0, rate: 1, tick: 0, host: false, get mate() { return this.mates.find(m => m.alive) || this.mates[0]; } }; N.by[mine] = me;
  for (const i of P) {
    if (i === mine) continue; const q = M.S[i], same = prev?.net.M.S[i]?.[0] === q[0]; let m = w.us[N.mates.length + 1]; if (m.type !== q[2]) m = swap(w, R, m, q[2]); if (same && old[i]) m.kills = old[i].kills; puppet(m, q[0]);
    Object.assign(m, { seat: i, nick: q[1], paint: q[4], still: 0, heard: 0, got: {}, gone: false, newly: !!prev && !same }); N.by[i] = m; N.mates.push(m);
  }
  N.bots.forEach((o, i) => { o.bot = i; o.ep = 0; o.own = o.ward ? P[0] : P[(i + R.no + R.era) % P.length]; if (o.own !== mine) puppet(o, N.by[o.own].net); else o.tgt = me; }); if (w.foe.net) w.foe = N.bots.find(o => !o.net) || w.foe; return w;
}
function puppet(o, id) { o.net = id; o.ref = DUEL.snap(o); o.off = [0, 0, 0]; o.woke = !o.lull; for (const G of o.guns) G.ammo = 1e7; o.ammo = 1e7; o.pup = null; o.move = null; if (o.p0) { o.p = o.p0; o.p0 = null; } }
/* 横に並ぶ所。[右, 前, 上] m。翼が重ならない間を空ける */
const LINE = [[25, -9, 2], [-25, -9, 2], [50, -18, 4]], at_ = o => [...vec(o.pos, r1), ...vec(o.f, r3), r1(o.V)];
/* みんなの機体を並べて、置き場所を書き出す / そのとおりに置く */
function layout(w, left) {
  const N = w.net, me = w.me, f = horiz(me.f), r = cross(f, UP), U = N.by.map(() => null); N.mates.forEach((m, k) => { const [x, z, y] = LINE[k]; m.pos = add(me.pos, add(mul(r, x), add(mul(f, z), [0, y, 0]))); m.pos[1] = Math.max(m.pos[1], groundAt(m.pos[0], m.pos[2]) + 120); m.f = m.nose = me.f; m.u = m.cu = me.u; m.V = me.V; m.ref = DUEL.snap(m); m.off = [0, 0, 0]; U[m.seat] = at_(m); }); U[N.mine] = at_(me);
  for (const o of N.bots) if (o.net) { o.ref = DUEL.snap(o); o.off = [0, 0, 0]; o.woke = !o.lull; }      // 奇襲などで動かした後の所から始める
  return { e: N.bots.map(o => [...at_(o), o.lull ? 1 : 0]), u: U, l: left || null };
}
/* m の横。始まりの並び(LINE)の外側 */
function beside(o, m) { const f = horiz(m.f), p = add(m.pos, add(mul(cross(f, UP), 90), add(mul(f, -40), [0, 6, 0]))); p[1] = Math.max(p[1], groundAt(p[0], p[2]) + 120); o.pos = p; o.f = o.nose = m.f; o.u = o.cu = flat(UP, m.f); o.V = m.V; }
function settle_(w, E) {
  const N = w.net, fine = q => Array.isArray(q) && q.length > 6 && q.slice(0, 7).every(isFinite), put = (o, q) => { o.pos = q.slice(0, 3); o.f = o.nose = norm(q.slice(3, 6)); o.u = o.cu = flat(UP, o.f); o.V = q[6]; o.trace = []; o.n = 1; o.ground = groundAt(o.pos[0], o.pos[2]); if (o.net) { o.ref = DUEL.snap(o); o.off = [0, 0, 0]; } if (o.route) { o.route.head = Math.atan2(o.f[0], -o.f[2]); o.route.h = Math.min(o.route.h, o.route.hug ? o.route.h : o.pos[1]); } };
  E.e.forEach((q, i) => { const o = N.bots[i]; if (!o || !fine(q)) return; put(o, q); o.lull = q[7] ? o.V : 0; o.woke = !q[7]; }); E.u?.forEach((q, i) => { const o = N.by[i]; if (o && fine(q)) put(o, q); }); { const q = !fine(E.u?.[N.mine]) && E.u?.find(fine); if (q) { put(w.me, q); beside(w.me, w.me); } }
  if (w.rush) w.rush.fan = null; if (!N.bots.some(o => o.lull) && w.rt.hush) w.rt.hush = null; if (N.bots.some(o => o.lull) && !w.rt.hush) { w.rt.hush = { end: 13 }; if (w.rush) w.rush.next = 99; }
}

/* ---------- 途中から入る ---------- */
/* 戦いの途中で入った人の世界を、今の姿にそろえる。始まりの置き場所(E)を当てはめた後に呼ぶ。P: 飛んでいる人たちの便り [[席, F, 送られてからの秒]]
   落ちた敵は音もなく消し、受け持ちは無しから始める。初めから席があって遅れて出た人だけは、まだだれも引き取っていない自分の敵を、そのまま持つ */
function dropIn(w, P, E) {
  const N = w.net, me = w.me, was = w.them.filter(o => o.lull), had = !!E.u?.[N.mine], told = new Set(P.flatMap(q => (q[1].b || []).map(b => b[0]))); w.since = Math.max(...P.map(q => q[1].s[0])) / 1000; N.late = w.since > 3; w.limit -= w.since; for (let t = 0; t < w.since; t += .1) tire(w, t);
  for (const o of N.bots) if (!had || told.has(o.bot) || o.own !== N.mine) { puppet(o, '-'); o.own = 9; }      // 9: まだ分からない。同じ番号なら席の小さい人の分になるので、だれの便りでも通るように
  for (const [s, F] of P) {
    const m = N.by[s]; m.popN = F.l; if (F.o) { m.home = .01; vanish(m); } else if (F.k || !(F.s[17] & 16)) vanish(m);
    for (const q of F.kb || []) { const o = N.bots[q[0]]; if (o?.alive) { vanish(o); o.fell = q.slice(0, 5); } } for (const g of F.g || []) N.seen[`g${s} ${g[0]}`] = true; for (const g of F.h || []) N.seen[`h${s} ${g[1]}`] = true;      // 前にこの席にいた人への贈り物は、もう済んだ物
  }
  for (const [s, F, age] of P) { read(w, s, F, age); for (const q of F.b || []) { const o = N.bots[q[0]]; let v = q[22] | 0; if (o) for (const A of slung(o).slice().reverse()) { A.n = v % 10; v = v / 10 | 0; } } }
  for (const o of N.bots) if (o.own === 9) o.own = P[0][0];      // 譲られている途中の敵は、受け取った人の便りですぐに分かる
  for (const o of [...N.mates, ...N.bots]) if (o.net && o.alive) { const R = o.ref; Object.assign(o, { pos: R.pos, f: R.f, nose: R.f, u: R.u, cu: flat(UP, R.f), V: R.V, off: [0, 0, 0], trace: [] }); }
  if (was.some(o => o.alive && o.woke)) { for (const o of was) o.lull = 0; w.rt.hush = null; if (w.rush) w.rush.next = w.t + 3; }
  const foes = N.bots.filter(o => o.alive), many = m => foes.filter(o => N.by[o.own] === m).length, m = N.mates.filter(m => m.alive).sort((a, b) => many(b) - many(a))[0]; if (m && !N.late) beside(me, m); else if (m) {      // 敵をいちばん多く抱えた人の近くで、敵からいちばん遠い所から、その人へ向かって飛ぶ。始まってすぐなら、並びの横に付く
    const d = 1500 * HUNT.wide(me), gap = p => Math.min(...foes.map(o => len(sub(o.pos, p)))), L = Array.from({ length: 12 }, (_, k) => { const p = add(m.pos, mul(spin([0, 0, -1], UP, k * PI / 6), d)); p[1] = Math.max(p[1] + 200, Math.max(0, groundAt(p[0], p[2])) + 350); return p; }), p = L.sort((a, b) => gap(b) - gap(a))[0];
    me.pos = p; me.f = me.nose = horiz(sub(m.pos, p)); me.u = me.cu = UP; me.trace = []; me.n = 1; me.ground = groundAt(p[0], p[2]); me.safe = w.t + 3;
  }
  const o = (w.them.some(o => o.alive) ? w.them : w.wards).filter(o => o.alive).sort((a, b) => len(sub(a.pos, me.pos)) - len(sub(b.pos, me.pos)))[0]; if (o) { w.foe = me.tgt = o; if (w.mixed) w.know.foe = o.know || w.mixed; }
}
/* 席 i に、途中から人が入ってきた。初めの姿 R の所に、機体を1つ増やす。抜けた人の席なら、その機体と入れ替える */
function come(w, M, i, R) {
  const N = w.net, q = M.S[i], was = N.by[i], m = enlist(makePlane(q[2], R.pos, R.f, R.V), 0, was ? was.no : w.us.length + 1, 'vet'), put = L => { if (was) L[L.indexOf(was)] = m; else L.push(m); }; arm(m, eraOf(w.run).arms); m.soft = 1; puppet(m, q[0]);
  Object.assign(m, { seat: i, nick: q[1], paint: q[4], still: 0, heard: 0, got: {}, gone: false, newly: true }); put(w.us); put(w.all); put(N.mates); N.by[i] = m; N.M = M; N.lone = false; N.had.add(q[0]); for (const k in N.seen) if (k.slice(1).startsWith(i + ' ')) delete N.seen[k];      // 番号は人ごとに 1 から数えるので、前の人の分は忘れる
  if (!w.tape[m.slot]) w.tape[m.slot] = w.tape.me.map(() => [m.pos[0], -9000, m.pos[2], ...m.nose, ...m.u, m.V, 1, 0, 100, 0, 0, ...m.f]); return m;      // 録画は、どの機体も同じ長さでないと時刻が合わない。来る前の分は、見えない所に置く
}

/* ---------- 毎ステップ ---------- */
function step(w, dt) {
  const N = w.net, me = w.me; for (const o of w.all) if (o.net && o.alive) DUEL.drift(o.ref, dt * o.ref.tk / Math.max(.03, N.rate)); for (const o of N.bots) o.mute = o.net ? (o.mute || 0) + dt : 0; note(w);
  if (me.home && !me.alive && !N.left) { N.left = 1; for (const o of N.bots) if (!o.net) puppet(o, '-'); }      // 先に戻った。敵は、残った人が引き取る
  if (!me.alive && !me.home && !N.dead) { const h = me.hitBy && w.t - me.hitBy.t < 12 ? me.hitBy : null; N.dead = [me.crashed && !h ? 'crash' : me.why || 'blast', h ? h.how : 'ground', h && h.by && h.by.bot !== undefined ? h.by.bot : -1, me.crashed ? 1 : 0]; if (N.mates.some(m => m.alive)) for (const o of N.bots) if (!o.net) puppet(o, '-'); }
  if (w.over) return; const able = N.by.filter(o => o && o.alive && !o.home && (o === me || o.still < 5)), up = me.alive && !me.home;      // 敵を預かれる人。席の順
  if (up) for (const o of N.bots) if (o.net && o.alive && (!able.includes(N.by[o.own]) || o.mute > 5) && able[o.bot % able.length] === me) adopt(w, o);      // 持ち主のいなくなった敵と、便りの途絶えた敵(mute)を、残った人で分ける。だれの画面でも同じ答えになる
  if (up && !w.cleared && (N.tick -= dt) <= 0) {           // 手の空いた人へ1機譲る。攻撃の途中の敵と、撃ったミサイルがまだ飛んでいる敵は動かさない
    N.tick = .5; const A = w.rush?.atk?.o, L = w.them.filter(o => o.alive && !o.net), idle = able.filter(m => m !== me && !w.them.some(o => o.alive && N.by[o.own] === m)); if (L.length > 1 && idle.length && !w.rt.hush && w.t > 3) { const [o, m] = L.filter(o => o !== A && !o.pup && !o.ace && !(o.daze > 0) && w.rush?.turn?.o !== o && w.rush?.hunter?.o !== o && !w.missiles.some(q => q.by === o)).flatMap(o => idle.map(m => [o, m, len(sub(o.pos, m.pos))])).sort((a, b) => a[2] - b[2])[0] || []; if (o) { N.gifts.push([o.bot, ++N.sent, m.seat]); if (N.gifts.length > 4) N.gifts.shift(); o.own = m.seat; puppet(o, m.net); } }
  }
  for (const m of N.mates) if (m.alive && m.hunted?.alive) { if (!m.huntT && w.t > N.cry) { N.cry = w.t + 9; call_(w, 'help', m, { on: m.hunted }); } m.huntT = .5; } else if (m.huntT) m.huntT = Math.max(0, m.huntT - dt);
}
/* ほかの人の敵を引き取って、自分が動かす */
function adopt(w, o) {
  const R = o.ref; o.net = ''; o.ep = (o.ep || 0) + 1; o.pos = add(R.pos, o.off || [0, 0, 0]); o.f = R.f; o.u = R.u; o.cu = flat(UP, R.f); o.V = R.V; o.n = R.n; o.w = R.w; o.trace = []; o.stall = 0; o.tk = 0; o.own = w.net.mine; if (o.ward) { o.route.head = Math.atan2(o.f[0], -o.f[2]); o.route.h = Math.max(o.route.h, o.pos[1]); return; }
  o.ammo = 0; for (const G of o.guns) { G.ammo = G.g.rounds; o.ammo += G.ammo; } Object.assign(o.ai, { mode: 'fight', t: 0, pickT: .4, plan: null, rest_: 0, nx: 0, ny: 0, side: 0, blind: 0, lost: 0 }); o.tgt = w.me; if (o.V < o.Vs * 1.3) o.V = o.Vs * 1.4;
}

/* ---------- 傷 ---------- */
/* ほかの人が預かっている敵に、自分の弾が当たった。ひとりの時と同じ式で数えて、合計を送る。自分の弾でなければ飾り */
function hit(w, o, by, R, zone) {
  if (!o.net) return !!by.net; if (by !== w.me || w.net.mates.includes(o)) return true; const d = R.dmg * o.p.hard * o.soft * (.65 + .7 * w.rnd()) * (by.punch ? by.punch(o) : 1) * (w.rush ? JUKE.bite(w, by, o) : 1); ledger(w, o, zone, d); return true;
}
function ledger(w, o, zone, d) { const G = w.net.give, D = G[o.bot] || (G[o.bot] = [0, 0, 0, 0, 0, 0, 0]); D[0]++; D[1 + Math.max(0, ZONE.indexOf(zone))] += d; o.mineT = w.t; }
const blast = (w, o, d) => ledger(w, o, 'engine', d * .6);
/* 人 m から、自分の預かる敵 i への傷の合計が届いた。預かっていない時も、どこまで数えたかは覚えておく。後で引き取った時に、済んだ分をもう1度付けないように */
function suffer(w, m, i, D) {
  const N = w.net, o = N.bots[i], was = m.got[i] || [0, 0, 0, 0, 0, 0, 0]; if (!o || !Array.isArray(D) || !(D[0] > was[0])) return; m.got[i] = D.slice(0, 7); if (o.net || !o.alive) return; const he = m.p.guns[0].kind[0] === 'm' && m.p.guns[0].kind !== 'm39' ? 0 : .7;
  let sum = 0; o.hisT = w.t; ZONE.forEach((zone, k) => { const d = clamp(+D[1 + k] - was[1 + k], 0, 300); if (d > .01) { sum += d; (o.ward ? dent : wound)(w, o, m, { raw: d, he }, zone); } });
  const A = w.rush?.atk; if (A && A.o === o) { if (o.foil_ !== A.id) { o.foil_ = A.id; o.foil = 0; } o.foil += sum; if (o.foil > 7 && JUKE.foil(w, o)) { N.thanks.push([++N.sent, o.bot, m.seat]); if (N.thanks.length > 3) N.thanks.shift(); w.fx.push({ k: 'run', what: 'saved', by: m, o }); } } if (o.lull) o.hp = Math.min(o.hp, 99); if (o.fire && w.rnd() < .5) o.lit_ = o.lit_ || 1;
}

/* ---------- 送る・受ける ---------- */
const bitsOf = o => (o.firing ? 1 : 0) | (o.stall ? 2 : 0) | (o.fire ? 4 : 0) | (o.pup ? 8 : 0) | (o.alive ? 16 : 0) | (o.lull ? 32 : 0) | (RADAR.tracks(o) ? 64 : 0) | (o.flareT > 0 ? 128 : 0);
/* 敵1機分。[番号, 位置3, 向き3, 上3, 速さ, G, ロール, 推力, 印, 体力, 部位4, 時間の速さ, 持ち主の番号, ミサイルの残り(種類ごとに1桁。途中から来た人だけが読む)] */
const botState = o => [o.bot, ...vec(o.pos, r1), ...vec(o.f, r3), ...vec(o.u, r2), r1(o.V), r1(o.n), r2(o.w), r1(o.thr), bitsOf(o), r1(Math.max(0, o.hp)), ...['engine', 'wingL', 'wingR', 'tail'].map(k => Math.round(o.fit[k] * 100)), r2(o.tk || 1), o.ep || 0, slung(o).reduce((s, A) => s * 10 + Math.min(9, A.n), 0)];
function botPose(q) { return q.length > 21 && q.every(isFinite) ? { pos: q.slice(1, 4), f: norm(q.slice(4, 7)), u: flat(q.slice(7, 10), norm(q.slice(4, 7))), V: clamp(q[10], 10, 900), n: clamp(q[11], -5, 12), w: clamp(q[12], -20, 20), acc: 0, aoa: .03, thr: q[13], brk: 0, bits: q[14], hp: q[15], tk: clamp(q[20], .02, 2) } : null; }
function pack(w, more) {
  const N = w.net, o = w.me, O = N.out, F = { r: N.key, q: ++N.sent, s: DUEL.state(o, w.now), p: r2(N.rate), b: N.bots.filter(o => !o.net && o.alive).map(botState), ...more }, dead = N.bots.filter(o => !o.alive && o.fell).map(o => o.fell); if (dead.length) F.kb = dead;
  if (Object.keys(N.give).length) F.d = Object.fromEntries(Object.entries(N.give).map(([k, D]) => [k, D.map(r1)])); if (N.gifts.length) F.h = N.gifts; if (N.thanks.length) F.g = N.thanks; if (N.dead) F.k = N.dead; if (o.home) F.o = 1; if (w.cleared) F.c = 1; if (o.alive && w.rush?.atk && w.rush.atk.st !== 'come') F.t = w.rush.atk.o.bot;
  for (const m of w.missiles) if (m.from === undefined && !m.sent && m.by.alive !== undefined && !m.by.net) { m.sent = 1; O.m.push([m.id, m.K.id, m.by === o ? -1 : m.by.bot, m.prey === o ? -1 : m.prey.bot ?? -2, vec(m.pos, r1), vec(m.v, r1), m.side, ms(w.now)]); if (O.m.length > 4) O.m.shift(); } const now = ms(w.now), M = O.m.filter(q => now - q[7] < 2500), X = O.x.filter(q => now - q[1] < 2500); if (M.length) F.m = M; if (X.length) F.x = X; if (O.l && now - O.lT < 2000) F.l = O.l; return F;
}
/* 敵が落ちた時(step から)。だれが落としたか(席)も添えて、組が終わるまで載せておく(-1: 人ではない) */
function note(w) { const N = w.net; for (const o of N.bots) if (!o.alive && !o.fell && !o.net) { const h = o.hitBy && w.t - o.hitBy.t < 15 ? o.hitBy : null; o.fell = [o.bot, o.crashed && !h ? 'crash' : o.why || 'blast', h ? h.how : 'ground', h ? N.by.indexOf(h.by) : -1, o.crashed ? 1 : 0]; } }
/* s の席の人から届いた物。age: 送られてから今までの秒。この組の、まだ見ていない便りなら true */
function read(w, s, F, age) {
  const N = w.net, m = N.by[s]; if (!m || m === w.me || m.gone || !F || F.r !== N.key || !(F.q > m.heard) || !Array.isArray(F.s)) return false; const R = DUEL.posed(F.s), rate = clamp(+F.p || 1, .02, 1), a = clamp(age, 0, .5), once = k => N.seen[k] ? false : N.seen[k] = true; if (!R) return false; m.heard = F.q;
  if (F.o) goHome(w, m); if (m.alive && !m.home) { R.tk = (F.s[19] || 1) * rate; seat(m, R, a); m.bits_ = R.bits; m.hp = Math.max(.1, F.s[18]); DUEL.wear(m, F.s); m.hunted = F.t !== undefined ? N.bots[F.t] || null : null; } if (Array.isArray(F.v)) m.tally = [+F.v[0] || 0, +F.v[1] || 0];
  for (const q of Array.isArray(F.b) ? F.b : []) { const o = Array.isArray(q) && N.bots[q[0]], B = o && botPose(q); if (!B || !o.alive) continue; const ep = q[21] | 0, had = o.ep || 0; if (ep < had || ep === had && s > o.own) continue; if (!o.net || o.own !== s) puppet(o, m.net); o.own = s; o.ep = ep; o.mute = 0; B.tk *= rate; seat(o, B, a); o.hp = Math.max(.1, B.hp); ['engine', 'wingL', 'wingR', 'tail'].forEach((k, i) => { o.fit[k] = clamp(q[16 + i] / 100, 0, 1); }); o.fire = B.bits & 4 ? 1 : 0; o.bits_ = B.bits & 64 ? 256 : 0; o.eye_ = s; if (!(B.bits & 128)) o.sown = 0; else if (!o.sown) { o.sown = 1; o.flares = Math.max(1, o.flares); o.flareT = 0; popFlare(w, o); } if (!(B.bits & 32)) { o.woke = true; if (!w.rt.hush) o.lull = 0; } }
  for (const [k, D] of Object.entries(F.d || {})) suffer(w, m, +k, D); for (const g of F.h || []) { const o = N.bots[g[0]]; if (!o || !once(`h${s} ${g[1]}`) || !o.net || !o.alive) continue; if (g[2] === N.mine && w.me.alive && !w.me.home) adopt(w, o); else if (o.own === s && N.by[g[2]]) o.own = g[2]; }      // ほかの人への贈り物でも、だれの物になったかは覚える
  for (const g of F.g || []) if (g[2] === N.mine && once(`g${s} ${g[0]}`)) { w.fx.push({ k: 'run', what: 'rescue', who: m, o: N.bots[g[1]] }); if (w.run) w.run.score += 120; }
  for (const q of F.kb || []) { const o = N.bots[q[0]]; if (!o || !o.alive) continue; fall(w, o, q[1], q[2], N.by[q[3]] || null, q[4]); o.fell = q.slice(0, 5); }
  if (Array.isArray(F.k) && m.alive) fall(w, m, F.k[0], F.k[1], N.bots[F.k[2]] || null, F.k[3]); if (F.c) N.passed = true;
  for (const D of F.m || []) if (once(`m${s} ${D[0]}`)) launch(w, m, D); for (const D of F.x || []) { if (!once(`x${s} ${D[0]}`)) continue; const q = w.missiles.find(q => q.from === s && q.nid === D[0]); if (q) { q.live = false; q.end = w.t; if (D[2]) w.fx.push({ k: 'burst', pos: q.tgt && q.tgt.pos || q.pos, on: q.prey, d: 1 }); w.missiles.splice(w.missiles.indexOf(q), 1); } }
  if (F.l && F.l !== m.popN) { m.popN = F.l; m.flares = 9; m.flareT = 0; popFlare(w, m); } return true;
}
function seat(o, R, age) { for (let k = age; k > 1e-4; k -= .02) DUEL.drift(R, Math.min(k, .02) * R.tk); const d = sub(o.pos, R.pos); o.ref = R; o.off = len(d) > 220 ? [0, 0, 0] : d; }
function fall(w, o, why, how, by, crashed) { const R = o.ref; o.alive = false; o.hp = 0; o.why = String(why); o.pup = null; if (R) { o.f = R.f; o.V = R.V; o.u = R.u; } if (crashed) { o.crashed = true; o.pos = [o.pos[0], groundAt(o.pos[0], o.pos[2]) + 1.5, o.pos[2]]; } if (by) o.hitBy = { by, how: how === 'msl' ? 'msl' : how === 'crash' ? 'crash' : 'gun', t: w.t }; else o.hitBy = null; }
/* 人 s が撃った、またはその人の敵が撃ったミサイル */
function launch(w, s, D) {
  const N = w.net, K = Object.hasOwn(MISSILES, D[1]) ? MISSILES[D[1]] : null, by = D[2] < 0 ? s : N.bots[D[2]], t = D[3] === -1 ? s : N.bots[D[3]]; if (by?.bot !== undefined) for (const A of slung(by)) if (A.K === K && A.n > 0) A.n--; if (!K || !by || !t || !Array.isArray(D[4]) || !Array.isArray(D[5]) || ![...D[4], ...D[5]].every(isFinite)) return;
  const m = { id: `n${s.seat} ${D[0]}`, nid: D[0], from: s.seat, K, by, tgt: t, side: D[6], pos: D[4], v: D[5], t: 0, a: [0, 0, 0], jit: [0, 0, 0], tried: 0, best: 1e9, live: true, r0: len(sub(t.pos, D[4])), tail0: 0, off0: 0, hot0: 1, at: w.t, track: [], why: '', by_: by.tag, slot: by.slot, prey: t, now: w.now }; w.missiles.push(m); w.tape.missiles.push(m); w.fx.push({ k: 'fox', of: by, m });
}
const ended = (w, m, hit_) => { if (m.from !== undefined) return; const X = w.net.out.x; X.push([m.id, ms(w.now), hit_]); if (X.length > 6) X.shift(); };
const popped = w => { const O = w.net.out; O.l++; O.lT = ms(w.now); };
/* 自分が止まっている間に、ほかの人がこの組を片付けて、先へ進んでいた。残りの敵を音もなく消して、すぐ札を選べるようにする */
function hurry(w) { for (const o of w.net.bots) if (o.alive) { if (!o.net) puppet(o, '-'); vanish(o); o.fell = [o.bot, 'blast', 'ground', -1, 1]; } w.net.passed = true; }
/* 席 s の人が抜けた。機体は消し、敵は残った人が引き取る(step)。初めて知った時だけ true */
function gone(w, s) { const N = w.net, m = N.by[s]; if (!m || m === w.me || m.gone) return false; m.gone = true; N.last = m; if (m.alive) vanish(m); N.lone = N.mates.every(m => m.gone); return true; }
/* ほかの人がみな抜けた。残りの敵は、すぐに引き取る */
function alone(w) { const N = w.net; for (const m of N.mates) gone(w, m.seat); if (w.me.alive && !w.me.home) for (const o of N.bots) if (o.net && o.alive) adopt(w, o); }
return { build, seedFor, layout, settle: settle_, dropIn, come, step, hit, blast, ended, popped, pack, read, gone, alone, adopt, hurry };
})();
