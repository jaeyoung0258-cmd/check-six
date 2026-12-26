'use strict';
/* ==================================================================
   함께 출격。ふたりが同じ組の敵と戦う連続出撃。画面には依存しない(tools/duo.js で確かめる)
   敵は1機ずつ、どちらかが預かる。預かった人の端末が動かし、預かった人だけを狙う。だから、狙われる側の決まり(hunt.js, juke.js)は、ひとりの時とまったく同じに働く
   もう片方の画面では、その敵も、相手の機体と同じように届いた姿で動く(o.net)。撃つことはでき、傷は合計で預かった人へ送る
   落とされた人、抜けた人の敵は、残った人が引き取る(adopt)。片方の敵がいなくなれば、もう片方が1機譲る。持ち主が替わるたびに番号(ep)が1つ上がり、大きい方が本物
   相手に掛かった敵を撃てば、その攻撃は途切れる(foil)。ふたりでいる意味はここにある
   時計は合わせない。届いた物が何ミリ秒前の姿かだけを使う
   組の顔ぶれは、両方で同じ種から作る。始めの置き場所だけは、先に座った人(host)が作って送る(E)
   w.net = N { duo, mate 相手の機体, bots 敵と爆撃機の並び(番号で呼ぶ。o.net が空なら自分の預かり), still 相手から最後に届いてからの秒 }
   ================================================================== */
const DUO = (() => {
const { vec, r1, r2, r3, ms, ZONE } = DUEL, call_ = (w, k, who, more) => w.fx.push({ k: 'call', what: k, who, t: w.t, ...more });
/* 組ごとの種。両方の端末で、同じ敵の型・数・腕が出る */
function seedFor(R, M) { R.duo = true; R.mates = 1; R.rnd = seeded((M.seed | 0) + R.no * 7919 + 13); R.drawn = null; foeOf(R); return R; }
/* 次の組の世界。who = { me: 自分の id, seat: 0/1, mate: { id, name, type, paint } }  E: 置き場所(先に座った人は無しで作り、layout で書き出す) */
function build(R, M, prev, at, who) {
  if (prev && !prev.me.alive) { const b = prev.us.find(o => o !== prev.me && o.alive) || prev.me, f = horiz(b.f), o = prev.me, V = Math.max(b.V, o.Vs * 1.7), y = Math.max(b.pos[1], b.ground + 500); prev = { me: { ...o, pos: [b.pos[0] - f[2] * 90 - f[0] * 60, y + 25, b.pos[2] + f[0] * 90 - f[2] * 60], f, u: UP, cu: UP, nose: f, V, n: 1, w: 0, aoa: 0, strain: 0, brk: 0, thr: 1, hp: Math.max(70, o.hp), fit: { engine: 1, wingL: 1, wingR: 1, tail: 1, pilot: 1 }, took: {} }, us: prev.us }; prev.me.alive = true; prev.us = [prev.me, ...prev.us.filter(q => q !== o)]; }      // 落とされた人は、次の組から相手の横で戻る
  const met = !prev || prev.us.some(o => o !== prev.me && o.alive); seedFor(R, M); const w = nextWave(R, prev, at), q = who.mate; R.rnd = seeded((M.seed | 0) + R.no * 131 + who.seat * 977 + 5);      // 配る札は、それぞれ別に引く
  let m = w.us[1]; if (q.type && m.type !== q.type) { const p = makePlane(q.type, m.pos, m.f, m.V); for (const k of ['team', 'no', 'skill', 'slot', 'tag', 'tgt', 'soft', 'hp', 'kills']) p[k] = m[k]; p.u = p.cu = m.u; arm(p, eraOf(R).arms); w.all[w.all.indexOf(m)] = p; w.us[1] = p; for (const e of w.all) if (e.tgt === m) e.tgt = p; m = p; }
  const N = w.net = { duo: true, on: DUO, pal: q.id, M, key: `${M.i}/${R.no}`, mine: who.seat, mate: m, bots: [...w.them, ...w.wards], give: {}, took: {}, out: { m: [], x: [], l: 0, lT: 0 }, sent: 0, seen: {}, gifts: [], thanks: [], heard: 0, passed: false, cry: 0, rate: 1, still: 0, apart: !met || !!prev && len(sub(m.pos, w.me.pos)) > 900 };
  puppet(m, q.id); m.nick = q.name; m.paint = q.paint; m.ref.pos = m.pos; N.bots.forEach((o, i) => { o.bot = i; o.ep = 0; const seat = o.ward ? 0 : (i + R.no + R.era) % 2; o.keeper = seat; if (seat !== who.seat) puppet(o, q.id); else o.tgt = w.me; }); if (w.foe.net) w.foe = N.bots.find(o => !o.net) || w.foe; return w;
}
function puppet(o, id) { o.net = id; o.ref = DUEL.snap(o); o.off = [0, 0, 0]; o.woke = !o.lull; for (const G of o.guns) G.ammo = 1e7; o.ammo = 1e7; o.pup = null; o.juke = null; o.move = null; if (o.p0) { o.p = o.p0; o.p0 = null; } }
/* 置き場所を書き出す / そのとおりに置く。first: 時代の始まりで、ふたりの機体も置く */
function layout(w, first) {
  const N = w.net, m = N.mate, me = w.me; if (N.apart && !first) { const f = horiz(me.f), r = cross(f, UP); m.pos = add(me.pos, add(mul(r, 130), add(mul(f, -50), [0, 6, 0]))); m.f = m.nose = me.f; m.u = m.cu = me.u; m.V = me.V; m.ref = DUEL.snap(m); m.off = [0, 0, 0]; }      // 離れすぎた時は、組の始まりに横へ集める
  if (first) { const f = horiz(me.f), r = cross(f, UP); m.pos = add(me.pos, add(mul(r, 25), add(mul(f, -9), [0, 2, 0]))); m.f = m.nose = me.f; m.u = m.cu = me.u; m.V = me.V; m.ref = DUEL.snap(m); m.off = [0, 0, 0]; }      // 始まりの隊形。翼が重ならない間を空ける
  for (const o of N.bots) if (o.net) { o.ref = DUEL.snap(o); o.off = [0, 0, 0]; o.woke = !o.lull; }      // 奇襲などで動かした後の所から始める
  const at = o => [...vec(o.pos, r1), ...vec(o.f, r3), r1(o.V)]; return { e: N.bots.map(o => [...at(o), o.lull ? 1 : 0]), u: first || N.apart ? N.mine ? [at(m), at(me)] : [at(me), at(m)] : null };
}
function settle_(w, E) {
  const N = w.net, put = (o, q) => { o.pos = q.slice(0, 3); o.f = o.nose = norm(q.slice(3, 6)); o.u = o.cu = flat(UP, o.f); o.V = q[6]; o.trace = []; o.n = 1; o.ground = groundAt(o.pos[0], o.pos[2]); if (o.net) { o.ref = DUEL.snap(o); o.off = [0, 0, 0]; } if (o.route) { o.route.head = Math.atan2(o.f[0], -o.f[2]); o.route.h = Math.min(o.route.h, o.route.hug ? o.route.h : o.pos[1]); } };
  E.e.forEach((q, i) => { const o = N.bots[i]; if (!o || !q.slice(0, 7).every(isFinite)) return; put(o, q); o.lull = q[7] ? o.V : 0; o.woke = !q[7]; }); if (E.u && E.u.every(q => q.slice(0, 7).every(isFinite))) { put(w.me, E.u[N.mine]); put(N.mate, E.u[1 - N.mine]); }
  if (w.rush) w.rush.fan = null; if (!N.bots.some(o => o.lull) && w.rt.hush) w.rt.hush = null; if (N.bots.some(o => o.lull) && !w.rt.hush) { w.rt.hush = { end: 13 }; if (w.rush) w.rush.next = 99; }
}

/* ---------- 毎ステップ ---------- */
function step(w, dt) {
  const N = w.net, me = w.me, m = N.mate; for (const o of w.all) if (o.net && o.alive) DUEL.drift(o.ref, dt * o.ref.tk / Math.max(.03, N.rate)); note(w);
  if (!me.alive && !N.dead) { const h = me.hitBy && w.t - me.hitBy.t < 12 ? me.hitBy : null; N.dead = [me.crashed && !h ? 'crash' : me.why || 'blast', h ? h.how : 'ground', h && h.by && h.by.bot !== undefined ? h.by.bot : -1, me.crashed ? 1 : 0]; if (m.alive) for (const o of N.bots) if (!o.net) puppet(o, m.net); }
  if (w.over) return; const silent = N.still > 5;
  if (me.alive && (!m.alive || N.lone || silent)) for (const o of N.bots) if (o.net && o.alive) adopt(w, o);
  if (me.alive && m.alive && !silent && !w.cleared && (N.tick = (N.tick || 0) - dt) <= 0) {           // 手の空いた人へ1機譲る。攻撃の途中の敵は動かさない
    N.tick = .5; const mine = w.them.filter(o => o.alive && !o.net), his = w.them.filter(o => o.alive && o.net); if (mine.length > 1 && !his.length && !w.rt.hush && w.t > 3) { const A = w.rush?.atk?.o, o = mine.filter(o => o !== A && !o.pup && !o.ace && !(o.daze > 0) && w.rush?.turn?.o !== o).sort((a, b) => len(sub(a.pos, m.pos)) - len(sub(b.pos, m.pos)))[0]; if (o) { N.gifts.push([o.bot, ++N.sent]); if (N.gifts.length > 4) N.gifts.shift(); puppet(o, m.net); } }
  }
  if (m.alive && m.hunted?.alive) { if (!m.huntT && w.t > N.cry) { N.cry = w.t + 9; call_(w, 'help', m, { on: m.hunted }); } m.huntT = .5; } else if (m.huntT) m.huntT = Math.max(0, m.huntT - dt);
}
/* 相手の敵を引き取って、自分が動かす */
function adopt(w, o) {
  const R = o.ref; o.net = ''; o.ep = (o.ep || 0) + 1; o.pos = add(R.pos, o.off || [0, 0, 0]); o.f = R.f; o.u = R.u; o.cu = flat(UP, R.f); o.V = R.V; o.n = R.n; o.w = R.w; o.trace = []; o.stall = 0; o.tk = 0; o.keeper = w.net.mine; if (o.ward) { o.route.head = Math.atan2(o.f[0], -o.f[2]); o.route.h = Math.max(o.route.h, o.pos[1]); return; }
  o.ammo = 0; for (const G of o.guns) { G.ammo = G.g.rounds; o.ammo += G.ammo; } Object.assign(o.ai, { mode: 'fight', t: 0, pickT: .4, plan: null, rest_: 0, nx: 0, ny: 0, side: 0, blind: 0, lost: 0 }); o.tgt = w.me; if (o.V < o.Vs * 1.3) o.V = o.Vs * 1.4;
}

/* ---------- 傷 ---------- */
/* 相手が預かっている敵に、自分の弾が当たった。ひとりの時と同じ式で数えて、合計を送る。自分の弾でなければ飾り */
function hit(w, o, by, R, zone) {
  if (!o.net) return !!by.net; if (by !== w.me || o === w.net.mate) return true; const d = R.dmg * o.p.hard * o.soft * (.65 + .7 * w.rnd()) * (by.punch ? by.punch(o) : 1) * (w.rush ? JUKE.bite(w, by, o) : 1); ledger(w, o, zone, d); return true;
}
function ledger(w, o, zone, d) { const G = w.net.give, D = G[o.bot] || (G[o.bot] = [0, 0, 0, 0, 0, 0, 0]); D[0]++; D[1 + Math.max(0, ZONE.indexOf(zone))] += d; o.mineT = w.t; }
const blast = (w, o, d) => ledger(w, o, 'engine', d * .6);
function suffer(w, i, D) {
  const N = w.net, o = N.bots[i], was = N.took[i] || [0, 0, 0, 0, 0, 0, 0]; if (!o || !Array.isArray(D) || !(D[0] > was[0])) return; N.took[i] = D.slice(0, 7); if (o.net || !o.alive) return; const he = N.mate.p.guns[0].kind[0] === 'm' && N.mate.p.guns[0].kind !== 'm39' ? 0 : .7;
  let sum = 0; o.hisT = w.t; ZONE.forEach((zone, k) => { const d = clamp(+D[1 + k] - was[1 + k], 0, 300); if (d > .01) { sum += d; (o.ward ? dent : wound)(w, o, N.mate, { raw: d, he }, zone); } });
  const A = w.rush?.atk; if (A && A.o === o) { if (o.foil_ !== A.id) { o.foil_ = A.id; o.foil = 0; } o.foil += sum; if (o.foil > 7 && JUKE.foil(w, o)) { N.thanks.push([++N.sent, o.bot]); if (N.thanks.length > 3) N.thanks.shift(); w.fx.push({ k: 'run', what: 'saved', by: N.mate, o }); } } if (o.lull) o.hp = Math.min(o.hp, 99); if (o.fire && w.rnd() < .5) o.lit_ = o.lit_ || 1;
}

/* ---------- 送る・受ける ---------- */
const bitsOf = o => (o.firing ? 1 : 0) | (o.stall ? 2 : 0) | (o.fire ? 4 : 0) | (o.pup || o.juke ? 8 : 0) | (o.alive ? 16 : 0) | (o.lull ? 32 : 0);
/* 敵1機分。[番号, 位置3, 向き3, 上3, 速さ, G, ロール, 推力, 印, 体力, 部位4, 時間の速さ, 持ち主の番号] */
const botState = o => [o.bot, ...vec(o.pos, r1), ...vec(o.f, r3), ...vec(o.u, r2), r1(o.V), r1(o.n), r2(o.w), r1(o.thr), bitsOf(o), r1(Math.max(0, o.hp)), ...['engine', 'wingL', 'wingR', 'tail'].map(k => Math.round(o.fit[k] * 100)), r2(o.tk || 1), o.ep || 0];
function botPose(q) { return q.length > 21 && q.every(isFinite) ? { pos: q.slice(1, 4), f: norm(q.slice(4, 7)), u: flat(q.slice(7, 10), norm(q.slice(4, 7))), V: clamp(q[10], 10, 900), n: clamp(q[11], -5, 12), w: clamp(q[12], -20, 20), acc: 0, aoa: .03, thr: q[13], brk: 0, bits: q[14], hp: q[15], tk: clamp(q[20], .02, 2) } : null; }
function pack(w, more) {
  const N = w.net, o = w.me, O = N.out, F = { r: N.key, q: ++N.sent, s: DUEL.state(o, w.now), p: r2(N.rate), b: N.bots.filter(o => !o.net && o.alive).map(botState), ...more }, dead = N.bots.filter(o => !o.alive && o.fell).map(o => o.fell); if (dead.length) F.kb = dead;
  if (Object.keys(N.give).length) F.d = Object.fromEntries(Object.entries(N.give).map(([k, D]) => [k, D.map(r1)])); if (N.gifts.length) F.h = N.gifts; if (N.thanks.length) F.g = N.thanks; if (N.dead) F.k = N.dead; if (w.cleared) F.c = 1; if (o.alive && w.rush?.atk && w.rush.atk.st !== 'come') F.t = w.rush.atk.o.bot;
  for (const m of w.missiles) if (m.from === undefined && !m.sent && m.by.alive !== undefined && !m.by.net) { m.sent = 1; O.m.push([m.id, m.K.id, m.by === o ? -1 : m.by.bot, m.prey === o ? -1 : m.prey.bot ?? -2, vec(m.pos, r1), vec(m.v, r1), m.side, ms(w.now)]); if (O.m.length > 4) O.m.shift(); } const now = ms(w.now), M = O.m.filter(q => now - q[7] < 2500), X = O.x.filter(q => now - q[1] < 2500); if (M.length) F.m = M; if (X.length) F.x = X; if (O.l && now - O.lT < 2000) F.l = O.l; return F;
}
/* 敵が落ちた時(step から)。だれが落としたかも添えて、組が終わるまで載せておく(-1: 自分たちではない) */
function note(w) { const N = w.net; for (const o of N.bots) if (!o.alive && !o.fell && !o.net) { const h = o.hitBy && w.t - o.hitBy.t < 15 ? o.hitBy : null; o.fell = [o.bot, o.crashed && !h ? 'crash' : o.why || 'blast', h ? h.how : 'ground', h ? h.by === w.me ? N.mine : h.by === N.mate ? 1 - N.mine : -1 : -1, o.crashed ? 1 : 0]; } }
/* age: 送られてから今までの秒 */
function read(w, F, age) {
  const N = w.net, m = N.mate; if (!F || F.r !== N.key || !(F.q > N.heard) || !Array.isArray(F.s)) return false; N.heard = F.q; const R = DUEL.posed(F.s), rate = clamp(+F.p || 1, .02, 1), a = clamp(age, 0, .5); if (!R) return false;
  if (m.alive) { R.tk = (F.s[19] || 1) * rate; seat(m, R, a, F.s[0]); m.hp = Math.max(.1, F.s[18]); DUEL.wear(m, F.s); m.hunted = F.t !== undefined ? N.bots[F.t] || null : null; } if (Array.isArray(F.v)) m.tally = [+F.v[0] || 0, +F.v[1] || 0];
  for (const q of Array.isArray(F.b) ? F.b : []) { const o = N.bots[q[0]], B = Array.isArray(q) && botPose(q); if (!o || !B || !o.alive) continue; const ep = q[21] | 0, had = o.ep || 0; if (ep < had || ep === had && !o.net) continue; if (!o.net) puppet(o, m.net); o.ep = ep; B.tk *= rate; seat(o, B, a, F.s[0]); o.hp = Math.max(.1, B.hp); ['engine', 'wingL', 'wingR', 'tail'].forEach((k, i) => { o.fit[k] = clamp(q[16 + i] / 100, 0, 1); }); o.fire = B.bits & 4 ? 1 : 0; if (!(B.bits & 32)) { o.woke = true; if (!w.rt.hush) o.lull = 0; } }
  for (const [k, D] of Object.entries(F.d || {})) suffer(w, +k, D); for (const g of F.h || []) { const k = 'h' + g[1]; if (!N.seen[k]) { N.seen[k] = 1; const o = N.bots[g[0]]; if (o && o.net && o.alive && w.me.alive) adopt(w, o); } }
  for (const g of F.g || []) { const k = 'g' + g[0]; if (!N.seen[k]) { N.seen[k] = 1; w.fx.push({ k: 'run', what: 'rescue', who: m, o: N.bots[g[1]] }); if (w.run) w.run.score += 120; } }
  for (const q of F.kb || []) { const o = N.bots[q[0]]; if (!o || !o.alive) continue; fall(w, o, q[1], q[2], q[3] === N.mine ? w.me : q[3] === 1 - N.mine ? m : null, q[4]); o.fell = q.slice(0, 5); }
  if (Array.isArray(F.k) && m.alive) fall(w, m, F.k[0], F.k[1], N.bots[F.k[2]] || null, F.k[3]); if (F.c) N.passed = true;
  for (const D of F.m || []) { const k = 'm' + D[0]; if (N.seen[k]) continue; N.seen[k] = 1; launch(w, D); } for (const D of F.x || []) { const k = 'x' + D[0]; if (N.seen[k]) continue; N.seen[k] = 1; const q = w.missiles.find(q => q.nid === D[0]); if (q) { q.live = false; q.end = w.t; if (D[2]) w.fx.push({ k: 'burst', pos: q.tgt && q.tgt.pos || q.pos, on: q.prey, d: 1 }); w.missiles.splice(w.missiles.indexOf(q), 1); } }
  if (F.l && F.l !== m.popN) { m.popN = F.l; m.flares = 9; m.flareT = 0; popFlare(w, m); } return true;
}
function seat(o, R, age) { for (let k = age; k > 1e-4; k -= .02) DUEL.drift(R, Math.min(k, .02) * R.tk); const d = sub(o.pos, R.pos); o.ref = R; o.off = len(d) > 220 ? [0, 0, 0] : d; }
function fall(w, o, why, how, by, crashed) { const R = o.ref; o.alive = false; o.hp = 0; o.why = String(why); o.pup = null; if (R) { o.f = R.f; o.V = R.V; o.u = R.u; } if (crashed) { o.crashed = true; o.pos = [o.pos[0], groundAt(o.pos[0], o.pos[2]) + 1.5, o.pos[2]]; } if (by) o.hitBy = { by, how: how === 'msl' ? 'msl' : how === 'crash' ? 'crash' : 'gun', t: w.t }; else o.hitBy = null; }
function launch(w, D) {
  const N = w.net, K = Object.hasOwn(MISSILES, D[1]) ? MISSILES[D[1]] : null, by = D[2] < 0 ? N.mate : N.bots[D[2]], t = D[3] === -1 ? N.mate : N.bots[D[3]]; if (!K || !by || !t || !Array.isArray(D[4]) || !Array.isArray(D[5]) || ![...D[4], ...D[5]].every(isFinite)) return;
  const m = { id: 'n' + D[0], nid: D[0], from: 1, K, by, tgt: t, side: D[6], pos: D[4], v: D[5], t: 0, a: [0, 0, 0], jit: [0, 0, 0], tried: 0, best: 1e9, live: true, r0: len(sub(t.pos, D[4])), tail0: 0, off0: 0, hot0: 1, at: w.t, track: [], why: '', by_: by.tag, slot: by.slot, prey: t, now: w.now }; w.missiles.push(m); w.tape.missiles.push(m); w.fx.push({ k: 'fox', of: by, m });
}
const ended = (w, m, hit_) => { if (m.from !== undefined) return; const X = w.net.out.x; X.push([m.id, ms(w.now), hit_]); if (X.length > 6) X.shift(); };
const popped = w => { const O = w.net.out; O.l++; O.lT = ms(w.now); };
/* 自分が止まっている間に、相手がこの組を片付けていた。残りの敵を音もなく消して、すぐ札を選べるようにする */
function hurry(w) { for (const o of w.net.bots) if (o.alive) { o.alive = false; o.hp = 0; o.net = w.net.pal; o.crashed = o.sunk = true; o.popped = 1; o.fell = [o.bot, 'blast', 'ground', -1, 1]; } w.net.passed = true; }
/* 相手が抜けた。敵を引き取り、相手の機体は消す */
function alone(w) { const N = w.net, m = N.mate; if (N.lone) return; N.lone = true; if (m.alive) { m.alive = false; m.hp = 0; m.down = .01; m.crashed = m.sunk = true; m.popped = 1; } if (w.me.alive) for (const o of N.bots) if (o.net && o.alive) adopt(w, o); }
return { build, seedFor, layout, settle: settle_, step, hit, blast, ended, popped, pack, read, alone, adopt, hurry };
})();
