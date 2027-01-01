'use strict';
/* ==================================================================
   人どうしの戦い(맞대결)の決まり。画面には依存しないので、画面なしで2つの世界をつないで確かめられる
   操作は、ひとりの時とまったく同じ。舵、推力、따라가기、기동、플레어で追い、逃げる。追われ方の形、粘り、輪が閉じる時の判定も hunt.js と juke.js の物をそのまま使う
   自分の機体は自分の端末だけが計算する。だから操縦に遅れはない。ほかの人の機体(o.net)は、届いた姿を、いまの時刻まで先へ進めて見せる(drift)
   時計   w.now は、その判の全員に共通の秒。届く物には送った側の w.now(ms)が付いている
   照準   相手を捉え続けると輪が閉じ(N.lock)、閉じてからの短い間だけ弾がまともに効く。相手の画面でも同じ時刻に同じ輪が閉じる
   避ける 輪が閉じる時に進路を大きく変えていれば、その1回は外れる。決めるのは狙われた側(judge)で、撃った側へ返す
   急降下 上から相手より速く突っ込んで狙うと、輪が速く閉じ、傷も重い(DIVE)。速さで引き離していく相手は、後ろからは捉えられない。だから、一撃して抜けていく戦い方が、回り続けるのと同じくらい強い
   粘り   後ろに付いた相手の粘りも、追われる側が数える。なくなると、近くにいた相手は勢い余って前へ出てしまい(swept)、離れていた相手は 따라가기 が外れる(lost)
   傷     弾が当たったかは撃った側が決め、これまでの合計だけを送る(give)。途中が抜けても、次に届いた合計で帳尻が合う。避けた間の傷は、受けた側が捨てる(safe)
   ミサイル  当たったかは、狙われた側が決めて返す(x)
   始まり 毎回、遠く離れて正面から。高さも速さも同じで、どちらにも有利はない。出会うまでの間に、高さを取るか、速さを付けるか、脇へ回るかを選べる(MEET)。撃てるのは、すれ違ってから(met)
   送る物は「今の状態」だけ。出来事は、しばらくの間ずっと載せておき、受けた側が番号で1度だけ効かせる
   ================================================================== */
const faceoff = w => !!w?.net && !w.net.duo;      // 人どうしで撃ち合う戦いか。ふたりで組む方(duo.js)は false
const byHand = w => !!w?.net?.hand;               // そのうち、따라가기、기동、급강하、자동 사격 が無く、自分の手だけで飛ぶ種類(DUEL.MODES の hand)か
const DUEL = (() => {
const ZONE = ['engine', 'pilot', 'body', 'tail', 'wingL', 'wingR'], READY = 2.3, MEET = 12, PASS = 1500;      // READY: 始めの、まだ操縦できない秒数  MEET: ふたりともまっすぐ飛べば、この秒に出会う  PASS: すれ違ったと見なす間合い(m)
/* 撃ち合いの決まりの、もとの値
   ring 輪が閉じるまで(秒)  burst 弾が効く間  rest 次に狙えるまで  cap 1回の傷の上限  far 狙える遠さ(m)  lean 輪が閉じた後、弾が相手の方へ寄る幅(ラジアン)
   loose 輪の外で当てた弾の効き目  spill 輪の外の弾で1秒に与えられる傷の上限  hold 後ろに付いた相手の粘り  edge 後ろ寄りにいる側が、切り込む力をため切るまでの秒  inside その力がたまり始める間合い(m。cut)  refit 1判で弾を受け取れる回数(ammo.js)。いまは、どの種類でも 0。飛んでいる間に弾は増えない
   gap 始まりの、ふたりの間の距離(m)。無ければ、MEET 秒後に出会う距離  hot 始めから撃ってよいか  pure 相手の後ろで、これより離れていれば、따라가기 が機銃の狙いではなく相手そのものへ機首を向ける(m)。ミサイルは機首の先の物しか捉えないので(どれも halls.js)  tame ミサイル1発の重さ。.24 で無傷の機体の4割ほど、.6 でたいてい1発 */
const RULE = { ring: 1.3, burst: 1.1, rest: 1.6, cap: 28, far: 900, lean: .15, loose: .30, spill: 5, hold: 3.5, edge: 7, inside: 800, refit: 0, tame: .24, more: 0 };
/* 맞대결の種類。卓(table.js)の mode の番号が、そのままここの番号。足す時は後ろへ。書いていない決まりは RULE のまま
   name 名前の文(lang/)の鍵  T 1判の長さ(秒)  more 편대전で、1つの隊が1人増えるごとに延びる秒  wins 先に何判取れば終わるか  hand 自分の手だけで飛ぶ
   手だけで飛ぶ種類には、輪も、寄っていく弾も、追う側への手助けも、弾の補充もない。弾は銃ごとの本当の重さで効く
   real 弾の重さに掛ける値。機首を1秒ほど合わせ続ければ落ちるくらい  front 相手の正面から当てた弾の効き目。向かい合っての相撃ちより、後ろへ回る方が早く決まるように  bulk 弾が当たる大きさ(0 実寸  1 画面で見える大きさ。bulk) */
const MODES = [{ name: 'meet_84', T: 120, more: 20, wins: 3 }, { name: 'meet_129', T: 240, wins: 2, hand: 1, real: .6, front: .3, bulk: 1, ring: 0, edge: 0, hold: 1e9 }].map(m => ({ ...RULE, ...m })), modeOf = M => MODES[M.mode | 0] || MODES[0], ruleOf = M => ({ ...modeOf(M), ...HALLS[M.e]?.rule });      // ruleOf: 時代(halls.js)で違う分も重ねた、その試合の決まり
const GAIN = 1.55, NEAR = 330, LOST = 2.2;      // GAIN: 弾の重さ  NEAR: これより近くで粘りがなくなると、前へ出てしまう(m)  LOST: その後、따라가기 を使えない秒
const IDLE = 20;      // 편대전で、人がみな落ちて 컴퓨터 だけが残ってから、判定までの秒
/* 上からの一撃に付ける得。ring 輪が閉じるまでを縮める割合  least それでも、これより速くは閉じない(秒)。避ける間を残すため  hurt 1回の傷を重くする割合  most 重くした後の上限。無傷の機体(100)が1回で落ちないように  away 相手がこれより速く遠ざかる間は、後ろからは捉えられない(旋回に一番よい速さに対する割合) */
const DIVE = { ring: .3, least: .8, hurt: .5, most: 90, away: .08 };
const ms = v => Math.round(v * 1000), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, r4 = v => Math.round(v * 1e4) / 1e4, vec = (v, f) => [f(v[0]), f(v[1]), f(v[2])], num3 = a => Array.isArray(a) && a.length > 2 && isFinite(a[0] + a[1] + a[2]);
/* 機体の差をならす、1回の射撃の重さ。同じ腕なら五分に近くなるように、遠くから正面で始める決まりで、ふたりの操縦(回り続ける人と、急降下をくり返す人)をまねた試合をくり返して決めた。格闘で不利な機体ほど、当てた時は重い。頑丈さの違い(p.hard)は、ここでは数えない */
const EVEN = { p51: .83, yak9p: .97, il10: 1.36, f86: .52, mig15: 1.68, mig17: .57, f4e: 1.42, mig21: 1.31, f5e: 1.10, mig23: 2.81, f4d: 3.58, mig19s: .52, f5a: .83, a5: .70, f16c: 1.32, mig29: .84, f15k: .89, kf21: .63, f35a: 1.04, fa50: 1.4 }, punch = (o, w) => (EVEN[o.type] || 1) * (PACK[o.type] || 1) ** ((w.us.length - 1) / 3);
/* 편대전で、EVEN にさらに掛ける重さ。4대4 の時の値で、2대2 と 3대3 はその間。まわりに何機もいると、回り合いの得手不得手より通りすがりの一撃が物を言うので、1대1 の釣り合いのままでは片方へ大きく傾く。ここに無い機体は 1。tools/test/evens.js でくり返し戦わせて決めた */
const PACK = { p51: 1.12, yak9p: .9, il10: .97, f86: 1.32, mig15: .62, mig17: 1.32, f4d: .96, f4e: .9, mig23: 1.12, f5a: 1.15, f5e: .8, mig19s: .87, mig21: 1.22, a5: 1.1, f16c: .95, f15k: .86, kf21: .96, f35a: 2, fa50: .82 };
/* 手だけで飛ぶ種類で、機体ごとの回る力(揚力と、回った時の速さの残り方)に掛ける値。輪も 기동 も無いので、よく回る機体がいつも勝ってしまう。弾を重くしても埋まらなかった差を、ここで縮める。hands どうしの試合をくり返して決めた */
const FAIR = { p51: 1.01, yak9p: .98, il10: 1.05, f86: 1.03, mig15: 1.04, mig17: .96, f4e: 1.03, mig21: 1.08, f5e: .98, mig23: 1.11, f4d: 1.08, mig19s: .87, f5a: .96, a5: .96 }, trim = (p, k = 1) => k === 1 ? p : { ...p, K: p.K / (k * k), CL: p.CL.map(([m, c]) => [m, c * k]), best: null };
const late = w => { const k = w.net.rule.T / 120; return clamp((w.t - MEET - 20 * k) / (55 * k), 0, 1); };      // 長引くほど、輪は速く閉じ、1回の傷は重くなる。1判が長い種類では、その分ゆっくり
const fxr = (w, what, more) => w.fx.push({ k: 'rush', what, ...more });

/* ------------------------------------------------------------------
   1判の世界を作る。M = { i 試合, n 何判目, seed, c: [x, 高さ, z, 向き], a: ミサイル, S: [[id, 名前, 機体, 隊(0,1), 塗装]...], w: [勝ち数, 勝ち数] }
   どの人の世界でも、自分の隊が w.us、自分が w.me になる。置き場所は、隊の番号だけから決めるので、全員の世界で同じになる
   ------------------------------------------------------------------ */
const V0 = (type, alt) => { const A = AIRCRAFT[type], k = perfAt(A, alt, 4, A.tol); return Math.min(k.vmax * .82, k.vc * 1.06); }, far = (type, alt) => V0(type, alt) * MEET;      // far: 出会う所から、始める所までの距離(m)
function make(M, mine) {
  const S = M.S.map((q, i) => ({ seat: i, id: q[0], name: q[1], type: q[2], team: q[3], paint: q[4] })), I = S.find(q => q.id === mine), us = [I, ...S.filter(q => q.team === I.team && q !== I)], them = S.filter(q => q.team !== I.team), [x, alt, z, th] = M.c;
  const w = newFight({ me: I.type, foe: them[0].type, us: us.length, them: them.length, skill: 'vet', start: 'front', alt, arms: false, seed: (M.seed | 0) + 7919 * I.seat, at: [x, z], assist: true });
  const rule = ruleOf(M), N = w.net = { on: DUEL, M, rule, hand: !!rule.hand, key: `${M.i}/${M.n}`, mine: I.seat, S, by: [], foes: [], sent: 0, lock: null, lockN: 0, past: null, spill: rule.spill, rest: 0, give: {}, took: {}, safe: [], lost: 0, out: { m: [], x: [], e: [], n: 0, l: 0, lT: 0 }, dead: null };
  const seat = (L, Q, side) => Q.forEach((q, i) => {
    let o = L[i]; if (o.type !== q.type) { const p = makePlane(q.type, o.pos, o.f, o.V); for (const k of ['team', 'no', 'skill', 'slot', 'tag', 'tgt', 'soft', 'assist']) p[k] = o[k]; Object.assign(p.ai, o.ai); w.all[w.all.indexOf(o)] = p; L[i] = p; for (const e of w.all) if (e.tgt === o) e.tgt = p; o = p; }
    arm(o, true, loadIn(M, q.type)); if (rule.hand) o.p = trim(o.p, FAIR[q.type]); if (q !== I) { for (const G of o.guns) G.ammo = 1e7; o.ammo = 1e7; } o.net = q === I ? '' : q.id; o.seat = q.seat; o.nick = q === I ? '' : q.name; o.paint = q.paint; o.soft = 1; o.hardy = 2.8; if (q !== I) { o.know = perfAt(o.p, alt, 4, o.p.tol); if (side) N.foes.push(o); } N.by[q.seat] = o;
  });
  seat(w.us, us, 0); seat(w.them, them, 1); w.me = w.us[0]; w.foe = w.them[0]; w.me.bold = true; w.know.me = perfAt(w.me.p, alt, 4, w.me.p.tol); w.know.foe = w.foe.know; if (w.team) { w.mixed = w.foe.know; w.me.tgt = w.foe; } w.quiet = rule.hot ? 0 : MEET + 5.7;      // quiet: この時刻までは、ミサイルが相手を捉えない。すれ違ってすぐに撃ち合いで決まらないように
  const e = [Math.sin(th), 0, -Math.cos(th)], C = [x, alt, z];
  for (const q of S) {                         // 正面から。まっすぐ飛べば、MEET 秒後(gap があれば、その距離を詰めた時)に真ん中で、左右 110m 離れてすれ違う
    const o = N.by[q.seat], no = S.filter(p => p.team === q.team && p.seat < q.seat).length, s = q.team ? -1 : 1, f = mul(e, s), V = V0(q.type, alt);
    o.V = V; o.pos = add(C, add(mul(f, -(rule.gap ? rule.gap / 2 : V * MEET) - no * 60), mul(cross(f, UP), 55 + no * 90))); o.f = o.nose = f; o.u = o.cu = UP; o.n = 1; o.w = 0; o.trace = []; o.ground = groundAt(o.pos[0], o.pos[2]);
    if (o !== w.me) { o.ref = snap(o); o.off = [0, 0, 0]; }
  }
  w.alt = alt; w.limit = N.rule.T + N.rule.more * (us.length - 1); w.hot = false; w.gap = 1e9; return w;
}
/* すれ違ったか。ここから撃てる。どちらかが、相手の真横より後ろへ回った時。いつまでも出会わない時も始まる */
function met(w) { if (w.net.rule.hot) return true; const d = sub(w.foe.pos, w.me.pos), r = len(d) || 1, u = mul(d, 1 / r); return r < PASS && (dot(w.me.f, u) < -.17 || dot(w.foe.f, u) > .17) || w.t > MEET + 12; }
const spent = o => !(o.ammo > 0) && !(o.msl && o.msl.n > 0);      // 撃つ物がもう無いか
const snap = o => ({ pos: o.pos, f: o.f, u: o.u, V: o.V, n: o.n, w: o.w, acc: 0, tk: 1, aoa: 0, thr: o.thr, brk: 0, bits: 16, hp: o.hp });

/* ---------- ほかの人の機体 ---------- */
/* 同じ引き方のまま飛び続けるとして、姿を dt だけ先へ進める。飛行の式(sim.js の fly)の、向きを変える所と同じ */
function drift(R, dt) {
  const V = Math.max(22, R.V + R.acc * dt); if (R.bits & 8) { R.u = spin(R.u, R.f, R.w * dt); R.pos = mad(R.pos, R.f, V * dt); R.V = V; return; }
  const f = norm(mad(R.f, sub(mul(R.u, R.n), mad(UP, R.f, -R.f[1])), G0 / V * dt)); R.u = spin(flat(R.u, f), f, R.w * dt); R.f = f; R.V = V; R.pos = mad(R.pos, f, V * dt); const k = Math.min(1, dt * 1.6); R.acc *= 1 - k; R.w *= 1 - k;
}
/* 描く位置は、先へ進めた姿に、前の見え方との差を足した物。差は 0.15 秒ほどで消える */
function drive(o, w, dt) {
  const R = o.ref, e = Math.exp(-dt * 7), k = 1 - Math.exp(-dt * 24); o.off = mul(o.off, e); o.pos = add(R.pos, o.off); o.ground = groundAt(o.pos[0], o.pos[2]); if (o.pos[1] < o.ground + 3) o.pos = [o.pos[0], o.ground + 3, o.pos[2]];
  o.f = R.f; o.V = R.V; o.n = R.n; o.w = R.w; o.thr = R.thr; o.brk = R.brk; o.tk = R.tk === 1 ? 0 : R.tk; o.aoa += (R.aoa - o.aoa) * k; o.stall = R.bits & 2 ? 1 : 0; o.M = o.V / soundV(o.pos[1]); o.age++;
  const n = norm(add(mul(R.f, Math.cos(o.aoa)), mul(R.u, Math.sin(o.aoa)))); o.nose = norm(add(mul(o.nose, 1 - k), mul(n, k))); o.u = flat(add(mul(o.u, 1 - k), mul(R.u, k)), o.nose); if (!isFinite(o.u[0])) o.u = R.u; o.cu = flat(UP, o.f); return true;
}
const cmd = (w, o) => ({ L: UP, fire: !!(o.ref.bits & 1) && !w.over && !w.net.blind, thr: o.ref.thr, msl: false, flare: false });

/* 飛ばしている人が途中で抜けた機体。その場で消し、だれの撃墜にも数えない(table.js から) */
function drop(w, i) { const o = w.net.by[i]; if (!o || !o.net || !o.alive || w.over) return; o.alive = false; o.hp = 0; o.why = 'left'; o.crashed = o.sunk = true; o.popped = 1; o.down = Math.max(.01, w.t); w.fx.push({ k: 'net', what: 'gone', o }); }

/* 自分が落ちた知らせ。送る物(pack)に載せ続ける。落ちたのがその判の最後の1歩だと、次の step は来ないことがあるので、送る前にも見る */
function fell(w) { const N = w.net, me = w.me, h = me.hitBy && w.t - me.hitBy.t < 12 ? me.hitBy : null; if (N.dead) return; N.dead = [ms(w.now), me.crashed && !h ? 'crash' : me.why || 'blast', h ? h.how : 'ground', h && h.by && h.by.seat !== undefined ? h.by.seat : -1, me.crashed ? 1 : 0]; N.lock = null; }
/* ---------- 毎ステップ(stepFight の始めと、JUKE.step から) ---------- */
function step(w, dt) {
  const N = w.net, me = w.me; for (const o of w.all) if (o.net && o.alive && !w.over) drift(o.ref, dt * o.ref.tk); else if (o.net && o.alive) { drift(o.ref, dt); o.ref.n += (1 - o.ref.n) * dt; o.ref.w *= 1 - 2 * dt; }
  N.rest = Math.max(0, N.rest - dt); N.spill = Math.min(N.rule.spill * 1.5, N.spill + N.rule.spill * dt);
  if (!N.rule.refit && !w.over) { N.bare = !w.missiles.length && w.all.every(o => !o.alive || (o.net ? o.bits_ & 128 : spent(o))) ? (N.bare || 0) + dt : 0; if (N.bare === dt) w.fx.push({ k: 'net', what: 'bare' }); if (N.bare > 3) w.limit = Math.min(w.limit, w.t); }      // 補充のない種類で、全員が弾もミサイルも使い切ったら、もう決まりようがないので、そこで時間切れにする
  if (!me.alive) fell(w);
  if (w.team && !N.idle && !w.over && w.all.every(o => !o.alive || N.S[o.seat].id.includes('~'))) { N.idle = w.limit > w.t + IDLE ? 2 : 1; if (N.idle > 1) w.limit = w.t + IDLE; }      // 残りは 컴퓨터 だけ。落ちた人を長く待たせない
  for (const m of w.missiles) if (m.from !== undefined && m.prey === me && !m.told_ && m.tgt !== me) verdict(w, m, Math.max(0, MISS.indexOf(m.why)), 0); cut(w, dt); if (N.loan > 0 && !me.flung) { const q = Math.min(N.loan, 16 * dt); N.loan -= q; me.V -= q; } if (!w.over) aim(w, dt);      // 抜ける時に借りた速さは、2秒ほどで返す
}
/* 互いに回り合うだけで決着が付かない時は、相手の後ろ寄りにいる側が、少しずつ内側へ切り込めるようにする。追われる側は、切り返しか기동で崩さなければならない */
function cut(w, dt) {
  const N = w.net, me = w.me, o = w.foe, k = HUNT.wide(me); if (!N.rule.edge) return; let on = false; if (w.hot && !w.over && me.alive && o.alive && !me.flung && !(N.lost > w.now)) { const s = aimAt(me, o, 0), q = aimAt(o, me, 0); on = s.r < N.rule.inside * k && s.off < 1.7 && s.off < q.off - .25; }
  N.edge = clamp((N.edge || 0) + (on ? dt / N.rule.edge : -dt / 1.5), 0, 1); me.lift = 1 + .28 * N.edge; me.push = 1 + .30 * N.edge;
}
/* どれだけ上から、相手より速く突っ込んでいるか(0-1)。下を向いた角度と、速さの差だけで決める。だから기동でも、手で操縦しても同じ。相手の正面から撃つ時は 0 */
const swoop = (me, o) => { const s = aimAt(me, o, 0); return s.tail < .9 ? 0 : Math.sqrt(clamp((-me.f[1] - .12) / .25, 0, 1) * clamp(((me.V - o.V) / me.best.vs - .04) / .16, 0, 1)); };
/* 自分の照準。捉え続ければ輪が閉じ、閉じてからの間だけ弾がまともに効く */
function aim(w, dt) {
  const N = w.net, me = w.me; if (!N.rule.ring) return; let L = N.lock; if (!w.rush || !me.alive || !w.hot || me.flung || w.t < READY) { N.lock = null; return; }
  const o = L ? L.o : w.foe, on = o.alive && caught(w, o, L);
  if (!L) { if (on && N.rest <= 0) { const T = N.rule.ring * (1 - .35 * late(w)), dive = swoop(me, o); N.lock = { o, id: ++N.lockN, st: 'wind', t0: w.now, Tf: w.now + Math.max(Math.min(T, DIVE.least), T * (1 - DIVE.ring * dive)) + Math.min(.45, o.wire || 0), B: N.rule.burst, slip: 0, given: 0, dive }; } return; }
  if (!o.alive) { N.lock = null; return; } if (L.st === 'wind') { L.slip = on ? Math.max(0, L.slip - dt) : L.slip + dt; if (L.slip > .32) { N.lock = null; N.rest = .35; return; } if (w.now >= L.Tf) { L.st = 'fire'; w.fx.push({ k: 'net', what: 'open', o }); } }
  else if (w.now > L.Tf + L.B) { N.past = L; N.lock = null; N.rest = N.rule.rest; }
}
function caught(w, o, L) {
  const me = w.me, s = aimAt(me, o, 0); if (!(s.r < w.net.rule.far * Math.sqrt(HUNT.wide(me)) && s.off < .7 && s.err < (L ? .24 : .13) + 8 / Math.max(40, s.r) && !me.stall && me.ammo > 0 && !groundBetween(me.pos, o.pos))) return false;
  if (s.tail > 2 && s.vc < -DIVE.away * me.best.vs) { w.net.fled = w.now; return false; } return true;      // 前を、こちらより速く遠ざかっていく
}
/* 画面の一言に使う。outrun: 向きも間合いも合っているのに、相手が速く遠ざかるので輪ができない  diving: いまの輪は、上から突っ込んで掛けた物 */
const outrun = w => !w.net.lock && w.now - (w.net.fled ?? -9) < .6, diving = w => (w.net.lock?.dive || 0) > .35;
const open = w => !!(w.net.lock && w.net.lock.st === 'fire');
/* 輪が閉じた後の弾は、少しなら自分から相手の方へ寄っていく。だから、避けなければ当たる。撃たれる側の画面でも同じ向きに飛ぶ */
const auto = w => { if (!open(w)) return false; const s = aimAt(w.me, w.net.lock.o, 0); return s.err < w.net.rule.lean + .03 && s.r < 1300; };
function bore(w, o) { const N = w.net, a = o.aim_, t = o === w.me ? open(w) ? N.lock.o : null : a && w.now > a.Tf - .1 && a.id !== o.beat ? N.by[a.to] : null; if (!t || !t.alive) return o.nose; const s = aimAt(o, t, 0); return s.err < 1e-3 || s.err > .5 ? o.nose : norm(spin(o.nose, norm(cross(o.nose, s.a)), Math.min(s.err, N.rule.lean))); }

/* ---------- 狙われている側 ---------- */
/* 相手から届いた輪を、ひとりの時と同じ X.atk に写す。同時に2人なら、先に閉じる方だけを見せる */
function guard(w) {
  const N = w.net, X = w.rush, me = w.me; let b = null; if (!w.over && me.alive) for (const o of w.them) { const a = o.aim_; if (a && o.alive && a.to === N.mine && w.now < a.Tf + a.B && !me.flung) if (!b || a.Tf < b.a.Tf) b = { o, a }; }
  let A = X.atk; if (A && (!b || b.o !== A.o || b.a.id !== A.nid)) { X.atk = null; if (A.jink > 1 && !A.said) fxr(w, 'slip', { o: A.o }); fxr(w, 'gone', { o: A.o }); A = null; }
  if (b && !A && b.a.id !== b.o.beat) { const T = Math.max(.25, b.a.Tf - w.now); A = X.atk = { id: ++X.id, nid: b.a.id, o: b.o, own: false, hunt: X.hunter?.o === b.o, st: 'wind', t: 0, T, left: T, burst: b.a.B, Tf: b.a.Tf }; X.n.atk++; fxr(w, 'wind', { o: b.o }); }
  if (A) { A.left = A.Tf - w.now; if (A.st === 'wind' && A.left < .3) A.sway = Math.max(A.sway || 0, JUKE.sway(me)); if (A.st === 'wind' && A.left <= 0) { A.st = 'fire'; judge(w, A); fxr(w, 'fire', { o: A.o }); } if (A.jink > 1 && !A.said && A.left < -.45) { A.said = 1; fxr(w, 'slip', { o: A.o }); } }
}
/* 守りの機動が効いている間か。続けているだけでは、次の輪は避けられない */
const evading = me => HUNT.evading(me) && me.move.t < 4;
/* 輪が閉じた瞬間。進路を変えていたかを見て、この1回の弾が外れるかを決める(物差しは juke.js の press と同じ) */
function judge(w, A) {
  const N = w.net, X = w.rush, me = w.me, s = A.sway || 0; A.jink = s > JUKE.DUCK[1] || evading(me) ? 2 : s > JUKE.DUCK[0] ? 1 : 0; if (!A.jink) return;
  N.safe.push([A.Tf - .05, A.Tf + A.burst + .12, A.jink > 1 ? 0 : .5]); if (N.safe.length > 6) N.safe.shift(); if (A.jink < 2) return; A.o.beat = A.nid; X.n.slip++; JUKE.feat(w, 'slip'); send(w, A.o, 'slip', [A.nid]);
}
/* 後ろに付いた人を見付けて、hunt.js の刺客と同じ記録を作る。形、粘り、定石の扱いは、そのまま hunt.js の watch に任せる */
function stalked(w, dt) {
  const X = w.rush, me = w.me, k = HUNT.wide(me); if (!w.hot || w.over || me.flung) return; for (const o of w.them) {
    const s = o.alive && !(o.bits_ & 8) && !(o.turnT > w.t) ? aimAt(o, me, 0) : null, on = s && s.r < 1000 * k && s.off < .75 && s.tail > 2; o.tailT_ = on ? (o.tailT_ || 0) + dt : 0; if (!(o.tailT_ > .35)) continue;
    const hold = w.net.rule.hold; X.hunter = { o, t: 0, k: 'stick', dv: 0, V: 0, off: 0, shots: 0, grip: hold, top: hold, sway: 0, T: 1e9, g: 1 }; if (X.atk && X.atk.o === o) X.atk.hunt = true; X.n.hunt = (X.n.hunt || 0) + 1; fxr(w, 'six', { o }); return;
  }
}
/* 後ろの相手の粘りがなくなった(hunt.js の watch から)。返り値は、その離れ方 */
function shake(w, H) {
  const me = w.me, o = H.o, near = H.r < NEAR * HUNT.wide(me), a = o.aim_; if (a) o.beat = a.id; o.turnT = w.t + LOST; o.tailT_ = 0; const T = near ? clamp(H.r / 300, .75, 1.2) : 0, side = Math.sign(dot(sub(o.pos, me.pos), cross(me.f, flat(UP, me.f)))) || 1; send(w, o, near ? 'swept' : 'lost', [side, r2(T)]); return near ? 'over' : 'shaken';
}
const KIND = ['slip', 'lost', 'swept'];
/* 相手に起きた出来事を、次に送る物へ載せる */
function send(w, o, what, more = []) { const O = w.net.out; O.e.push([++O.n, ms(w.now), o.seat, KIND.indexOf(what), ...more]); if (O.e.length > 4) O.e.shift(); }

/* ---------- 撃った側に返ってきた物 ---------- */
function told(w, o, D) {
  const N = w.net, me = w.me, what = KIND[D[3]]; if (w.over || !me.alive || w.now - D[1] / 1000 > 1.2) return;
  if (what === 'slip') { if (N.lock && N.lock.id === D[4]) { N.past = N.lock; N.lock = null; N.rest = N.rule.rest; } w.fx.push({ k: 'net', what: 'missed', o }); return; }
  if (me.flung) return; N.lock = null; N.rest = LOST; N.lost = w.now + LOST; if (what === 'swept' && len(sub(o.pos, me.pos)) < 700) sweep(w, o, D[4] < 0 ? -1 : 1, clamp(+D[5] || 1, .6, 1.4)); w.fx.push({ k: 'net', what: me.flung ? 'swept' : 'lost', o });
}
/* 勢い余って、相手の脇を抜ける。道筋は hunt.js の相手が抜ける時(juke.js の goBy)と同じ形。どちらへ抜けるかは、倒している方向で変わる */
function sweep(w, o, side, T) {
  const me = w.me, f = o.f, u = JUKE.roof(o, f), r = cross(f, u), k = clamp((me.p.b + o.p.b) / 21, .9, 1.5), at = (x, y, z) => add(mul(f, x), add(mul(u, y), mul(r, z * side))); if (me.move) endMove(w, me, me.move.on || o, 'hand'); me.hold = me.stall = me.save = 0;
  me.flung = { t: 0, by: o, s: side, V: me.V, end: 1.05 * T, K: [[0, sub(me.pos, o.pos)], [.45 * T, at(-100, 6, 30 * k)], [.85 * T, at(12, 9 * k, 40 * k)], [1.05 * T, at(72, 11 * k, 42 * k)]] }; me.trace = [];
}
function flung(o, w, dt) {
  const P = o.flung, e = P.by; P.t += dt; const g = e.f, u = JUKE.roof(o, g), r = cross(g, u), k = clamp(P.t / P.end, 0, 1); JUKE.place(o, add(e.pos, JUKE.glide(P.K, P.t)), dt, e.V + 420); const x = clamp(o.sx || 0, -1, 1), y = clamp(o.sy || 0, -1, 1);
  o.nose = JUKE.turnTo(o.nose, norm(add(g, add(mul(r, .22 * x * k), mul(u, .22 * y * k)))), 6 * dt); o.u = flat(spin(JUKE.roof(o, o.nose), o.nose, P.s * .5 * Math.sin(k * PI) * (1 - Math.abs(x)) + x * .9 * k), o.nose); o.cu = JUKE.roof(o, o.nose); o.n = 2; o.w = 0; o.thr = 1; o.aoa = 0;
  if (P.t >= P.end) { o.flung = null; o.f = o.nose = norm(add(g, add(mul(r, .10 * P.s + .22 * x), mul(u, .22 * y)))); o.V = clamp(e.V + 40, o.Vs * 1.35, o.p.vne / 3.6 * 1.1); w.net.loan = Math.max(0, o.V - P.V); o.u = flat(o.u, o.f); o.cu = JUKE.roof(o, o.f); o.n = 1; o.trace = []; o.strain = Math.min(o.strain, .3); w.fx.push({ k: 'net', what: 'landed', o: e }); } return true;
}

/* ---------- 傷 ---------- */
/* 自分の弾が o に当たった(sim.js の wound から)。true なら、その場では傷を付けない。1度の輪で与える傷には上限があり、長引くほど上がる。遠い弾は効き目が落ちる */
function hit(w, o, by, R, zone) {
  if (by !== w.me || !o.net) return !!o.net; const N = w.net; if (N.rule.real) return give(w, o, zone, R.dmg * o.p.hard * N.rule.real * (.65 + .7 * w.rnd()) * lerp(N.rule.front, 1, smooth((aimAt(by, o, 0).tail - .6) / .6))); const P = N.past, L = N.lock && N.lock.st === 'fire' ? N.lock : P && w.now < P.Tf + P.B + 1.1 ? P : null, hot = L && L.o === o, far = clamp(1.25 - len(sub(o.pos, by.pos)) / 1100, .45, 1.1); let d = R.dmg * (.65 + .7 * w.rnd()) * GAIN * far * punch(by, w) * (hot ? 1 : N.rule.loose);
  if (hot) { const c = N.rule.cap * punch(by, w) * (1 + .6 * late(w)), cap = Math.max(c, Math.min(DIVE.most, c * (1 + DIVE.hurt * L.dive))); d = Math.min(d * cap / c * clamp(1.25 - L.given / cap, .1, 1), Math.max(0, cap - L.given)); L.given += d; } if (!hot) { d = Math.min(d, N.spill); N.spill -= d; } return give(w, o, zone, d);
}
/* 手だけで飛ぶ種類の、弾が当たる大きさ(実寸の何倍か)。遠い機体は、画面では実寸より大きく描いている(game.js の wideAt)。見えている機体に当てたのに抜けることがないように、横向きの電話の画面で見える大きさに合わせる */
const bulk = (w, t) => { const n = (t.p.b + t.p.len) / 2 * 338 / Math.max(12, len(sub(t.pos, w.me.pos))), k = (n > 14 ? Math.sqrt(108 * n) : 38.9 * (n / 14) ** .25) / n; return 1 + Math.max(0, k - 1) * w.net.rule.bulk; };
/* 与えた傷を合計に足す */
function give(w, o, zone, d) { const G = w.net.give, D = G[o.seat] || (G[o.seat] = [0, 0, 0, 0, 0, 0, 0, 0]); D[0]++; D[1] = ms(w.now); D[2 + ZONE.indexOf(zone)] += d; return true; }
/* 相手が数えた合計から、まだ受けていない分を受ける。避けていた間の分は捨てる */
function suffer(w, o, D) {
  const N = w.net, me = w.me, was = N.took[o.seat] || [0, 0, 0, 0, 0, 0, 0, 0]; if (!Array.isArray(D) || D.length < 8 || !(D[0] > was[0])) return; N.took[o.seat] = D.slice(0, 8); if (!me.alive || w.over) return; const T = D[1] / 1000; let k = 1; for (const s of N.safe) if (T > s[0] && T < s[1]) k = Math.min(k, s[2]);
  let n = 0; ZONE.forEach((zone, i) => { const d = clamp(+D[2 + i] - was[2 + i], 0, 60) * k; if (!(d > .01)) return; wound(w, me, o, { raw: d * me.soft, he: o.p.guns[0].kind === 'm2' || o.p.guns[0].kind === 'm3' ? 0 : .8 }, zone); if (n++ < 2) sting_(w, me, o, zone); }); if (n && me.hp > 0 && me.hp < 4) { me.hp = 0; me.why = me.fire ? 'fire' : 'blast'; }      // 残りわずかなら、そこで終わらせる
}
function sting_(w, me, by, zone) {             // 当たった所の火花
  const h = me.p.hull, B = zone === 'engine' ? [h.eng[0], h.eng[1]] : zone === 'pilot' ? h.pit : zone === 'tail' ? [h.body[0], h.body[0] + 2] : [h.body[0] * .4, h.body[1] * .6], z = zone === 'wingL' ? -1 : zone === 'wingR' ? 1 : 0, at = z ? [h.wing[0] - 1.2, h.wing[5], z * h.wing[4] * (.3 + .5 * w.rnd())] : [lerp(B[0], B[1], w.rnd()), h.body[2] + h.body[3] * (w.rnd() - .3), (w.rnd() - .5) * h.body[4] * 1.6], r = cross(me.nose, me.u);
  w.fx.push({ k: 'hit', pos: add(me.pos, add(mul(me.nose, at[0]), add(mul(me.u, at[1]), mul(r, at[2])))), on: me, by, he: by.p.guns[0].kind[0] === 'm' ? 0 : 1, zone, at });
}

/* ---------- その判の時計 ---------- */
/* 始まりから実際に R 秒たった今、世界をあと何秒進めればよいか。lag は、まだ計算していない端数 */
const due = (w, R, lag) => clamp(R - w.now - lag, 0, .3);

/* ---------- ミサイル ---------- */
const MISS = ['turn', '', 'flare', 'chaff', 'notch', 'slow', 'link'];      // 外れた訳の送り方。1 は命中
function verdict(w, m, what, dmg) { if (m.from === undefined || m.told_) return; m.told_ = 1; w.net.out.x.push([m.from, m.nid, what, ms(w.now), r1(dmg || 0)]); if (w.net.out.x.length > 6) w.net.out.x.shift(); }
function launch(w, o, D) {                     // ほかの人が撃ったミサイルを、同じ所から飛ばす
  const N = w.net, K = Object.hasOwn(MISSILES, D[1]) ? MISSILES[D[1]] : null, t = N.by[D[2]]; if (!K || !t || !num3(D[4]) || !num3(D[5])) return; const T0 = D[3] / 1000, m = { id: `${o.seat}:${D[0]}`, nid: D[0], from: o.seat, K, by: o, tgt: t, side: D[6], pos: D[4], v: D[5], t: 0, a: [0, 0, 0], jit: [0, 0, 0], tried: 0, best: 1e9, live: true, r0: len(sub(t.pos, D[4])), tail0: 0, off0: 0, hot0: 1, at: w.t, track: [], why: '', by_: o.tag, slot: o.slot, prey: t, now: w.now, tame: N.rule.tame / t.p.hard };
  for (let k = Math.min(1.2, w.now - T0); k > 0; k -= .02) { const P = sub(t.pos, m.pos); boost(m, K, m.t > (K.radar ? .5 : .35) ? chase(m, K, P, mul(t.f, t.V)) : null, Math.min(k, .02)); m.track.push([m.pos[0], m.pos[1], m.pos[2], m.t]); } w.missiles.push(m); w.tape.missiles.push(m); w.events.push({ t: w.t, k: 'fox', by: o.tag, m }); w.fx.push({ k: 'fox', of: o, m });
}
function settle(w, D) {                        // 狙われた側から返ってきた結果
  const N = w.net, m = w.missiles.find(m => (m.from ?? N.mine) === D[0] && (m.nid ?? m.id) === D[1]), v = D.v; if (!m) return; if (D[2] === 1) { m.dmg = D[4]; m.live = false; m.end = w.t; w.fx.push({ k: 'burst', pos: v ? add(v.pos, mul(v.nose, -2)) : m.pos, on: v, d: 1 }); w.events.push({ t: w.t, k: 'burst', by: m.by.tag, m, d: 1, dmg: D[4] }); w.missiles.splice(w.missiles.indexOf(m), 1); }
  else { m.tgt = null; m.why = MISS[D[2]] || 'turn'; m.dud = 1; }
}

/* ---------- 送る・受ける ---------- */
/* 自分の今の姿と、まだ伝わっていないかもしれない出来事 */
/* 機体の姿を数の並びにする。state と posed は対になっている */
const state = (o, now) => [ms(now), ...vec(o.pos, r2), ...vec(o.f, r4), ...vec(o.u, r3), r2(o.V), r2(o.n), r2(o.w), r1(clamp(o.ps ? (o.ps / o.V - o.f[1]) * G0 : 0, -60, 60)), r3(o.aoa), r2(o.thr), r2(o.brk), (o.firing ? 1 : 0) | (o.stall ? 2 : 0) | (o.fire ? 4 : 0) | (o.flung ? 8 : 0) | (o.alive ? 16 : 0) | (o.refit_ ? 32 : 0) | (o.msl && o.msl.on && o.msl.n > 0 && !o.msl.K.radar ? 64 : 0) | (spent(o) ? 128 : 0) | (RADAR.tracks(o) ? 256 : 0), r1(Math.max(0, o.hp)), o.tk > 1 ? o.tk : 1, ...FITS.map(k => Math.round(o.fit[k] * 100))], FITS = ['engine', 'wingL', 'wingR', 'tail'];
function posed(s) {
  if (!Array.isArray(s) || s.length < 24 || !s.every(v => isFinite(v))) return null; const R = { pos: s.slice(1, 4), f: norm(s.slice(4, 7)), u: s.slice(7, 10), V: clamp(s[10], 10, 1500), n: clamp(s[11], -5, 14), w: clamp(s[12], -20, 20), acc: clamp(s[13], -60, 60), aoa: clamp(s[14], -.5, .8), thr: s[15], brk: s[16], bits: s[17], hp: s[18], tk: clamp(s[19], .02, 2) }; R.u = flat(R.u, R.f); return isFinite(R.u[0] + R.f[0]) ? R : null;
}
const wear = (o, s) => { FITS.forEach((k, i) => { o.fit[k] = clamp(s[20 + i] / 100, 0, 1); }); o.fire = s[17] & 4 ? 1 : 0; };
function pack(w) {
  const N = w.net, o = w.me, O = N.out; o.refit_ = !!(w.dry && w.dry.left && w.dry.k > .04); const F = { r: N.key, q: ++N.sent, s: state(o, w.now) }; if (o.move) F.v = o.move.id; { const T = RADAR.of(o); if (T && T.trk && T.of) F.g = T.of.seat; }      // g: レーダーで捉えている相手の席
  const L = N.lock; if (L) F.a = [L.o.seat, L.id, ms(L.Tf), ms(L.B)]; if (Object.keys(N.give).length) F.d = Object.fromEntries(Object.entries(N.give).map(([k, D]) => [k, D.map(r1)]));
  for (const m of w.missiles) if (m.by === o && !m.sent) { m.sent = 1; O.m.push([m.id, m.K.id, m.prey.seat, ms(w.now), vec(m.pos, r1), vec(m.v, r1), m.side]); if (O.m.length > 3) O.m.shift(); }
  const now = ms(w.now), M = O.m.filter(q => now - q[3] < 3000), X = O.x.filter(q => now - q[3] < 3000); if (M.length) F.m = M; if (X.length) F.x = X; { const E = O.e.filter(q => now - q[1] < 2000); if (E.length) F.e = E; } if (O.l && now - O.lT < 2000) F.l = [O.l, O.lT]; if (!o.alive) fell(w); if (N.dead) F.k = N.dead; return F;
}
/* o を飛ばしている人から届いた物。知らない形や、おかしな数は捨てる */
function read(w, id, F) {
  const N = w.net, o = N.by.find(q => q && q.net === id), s = F && F.s; if (!o || F.r !== N.key || !(F.q > (o.heard || 0))) return false; const T = s?.[0] / 1000, R = posed(s); if (!R) return false; o.heard = F.q;
  if (o.alive && !w.over) { for (let k = clamp(w.now - T, 0, .6); k > 1e-4; k -= .02) drift(R, Math.min(k, .02) * R.tk); const d = sub(o.pos, R.pos); o.ref = R; o.off = len(d) > 160 ? [0, 0, 0] : d; o.gap_ = len(d); }
  { const v = clamp(w.now - T, 0, .6); o.wire = o.wire === undefined ? v : lerp(o.wire, v, .08); }      // wire: 相手の姿が届くまでの遅れ。その分だけ輪をゆっくり閉じれば、相手の画面で見えている長さは、線の速さによらず同じになる
  o.hp = o.alive ? Math.max(.1, s[18]) : 0; o.bits_ = R.bits; o.eye_ = F.g; wear(o, s);
  { const v = !!(R.bits & 32) && o.alive && !w.over; if (v && !o.refit_ && !(w.now - o.refitT < 4)) { o.refitT = w.now; w.fx.push({ k: 'net', what: 'refit', o }); } o.refit_ = v; }      // 弾を受け取っている相手。いまは避けられないので、狙い時
  const a = F.a; o.aim_ = Array.isArray(a) && a.length > 3 ? { to: a[0], id: a[1], Tf: a[2] / 1000, B: clamp(a[3] / 1000, 0, 3) } : null;
  if (F.v !== o.move_) { o.move_ = F.v; if (typeof F.v === 'string' && Object.hasOwn(MOVE, F.v) && o === w.foe && !w.over && (s => s.off < 1 && s.r < 1500)(aimAt(w.me, o, 0))) fxr(w, 'ploy', { o, id: F.v }); }      // 追っている相手が始めた機動の名前を出す
  if (o.team && F.d && F.d[N.mine]) suffer(w, o, F.d[N.mine]);
  if (Array.isArray(F.e)) for (const D of F.e) if (Array.isArray(D) && D[0] > (o.evSeen || 0)) { o.evSeen = D[0]; if (D[2] === N.mine) told(w, o, D); }
  for (const D of F.m || []) { const k = `${o.seat}:${D[0]}`; if (N.seen?.[k]) continue; (N.seen || (N.seen = {}))[k] = 1; if (!w.over) launch(w, o, D); }
  for (const D of F.x || []) { const k = `x${o.seat}:${D[0]}:${D[1]}`; if (N.seen?.[k]) continue; (N.seen || (N.seen = {}))[k] = 1; const q = D.slice(); q.v = o; settle(w, q); }
  if (Array.isArray(F.l) && F.l[0] !== o.popN) { if (o.popN !== undefined || F.l[0] === 1) { o.flares = 9; o.flareT = 0; popFlare(w, o); } o.popN = F.l[0]; }
  if (Array.isArray(F.k) && o.alive) { const by = N.by[F.k[3]] || null; o.alive = false; o.hp = 0; o.why = String(F.k[1]); if (F.k[4]) { o.crashed = true; o.pos = [R.pos[0], groundAt(R.pos[0], R.pos[2]) + 1.5, R.pos[2]]; } else { o.f = R.f; o.V = R.V; o.u = R.u; } if (by) o.hitBy = { by, how: F.k[2] === 'msl' ? 'msl' : F.k[2] === 'ground' ? 'ground' : 'gun', t: w.t }; }
  return true;
}
/* フレアをまいた、避けた、などを次に送る物へ載せる(missile.js と juke.js から) */
const popped = w => { const O = w.net.out; O.l++; O.lT = ms(w.now); };

/* 後ろからしか捉えられないミサイルを、いま撃つ値打ちがあるか。相手がいまの旋回を続けるなら当たるか、すぐ脇を抜ける時。画面の知らせ(arms.js の cue)も、人の代わりに撃つ時も、これを見る */
const apt = (me, t, K) => { const f = flyout(me, t, K, 0); return f.hit || f.why === 'gimbal' && f.miss < 25; };
function ripe(w, m, dt) { const me = w.me, A = me.msl; if (!A || !A.on || A.K.front || A.r < 400 || w.missiles.some(a => a.by === me && a.live && a.tgt)) { m.ripe = 0; return false; } if ((m.cue = (m.cue || 0) - dt) <= 0) { m.cue = .15; m.good = apt(me, w.foe, A.K); } m.ripe = clamp((m.ripe || 0) + (m.good ? dt : -dt), 0, .6); return m.ripe > .3 && m.rnd() < dt * 3; }
/* ------------------------------------------------------------------
   人の代わりに飛ばす相手(연습 상대)と、席を外した間の操縦。使う物は人と同じで、따라가기、스틱、기동、플레어、추력だけ
   q: { wit 狙われたことに気付いて動ける割合, move そのうち기동を使う割合, fit 追われ方に合う기동を選べる割合, seed }
   ------------------------------------------------------------------ */
function brain(w, m, q, dt) {
  if (byHand(w)) return hands(w, m, q.hand || q, dt); const me = w.me, e = w.foe, X = w.rush, N = w.net, rnd = m.rnd || (m.rnd = seeded(q.seed || 7)); if (!me.alive || w.over) return { x: 0, y: 0 }; const H = X && X.hunter, A = X && X.atk, mis = inbound(w, me), key = A && (A.st === 'wind' || A.st === 'fire') ? 'g' + A.id : mis && mis.eta < 2.6 ? 'm' + mis.m.id : ''; m.t = (m.t || 0) + dt;
  if (key && m.key !== key) { m.key = key; m.t = 0; m.when = rnd() < (q.wit ?? .6) ? .28 + .34 * rnd() : 99; m.how = rnd() < (q.move ?? .4) ? 'move' : 'hand'; m.done = 0; const r = cross(me.f, roofed(me)); m.side = -Math.sign(dot(me.u, r)) || (rnd() < .5 ? -1 : 1); }      // 切り返す向き。今の傾きと逆
  const R = N?.rule; if (R?.gap) { const k = RADAR.fly(w, m, q, dt); if (k) return k; }      // 함께 출격 には決まり(rule)が無い
  let flare = false; if (key && !m.done && m.t > m.when) { m.done = 1; m.hand = 0; if (key[0] === 'm') { if (me.flares > 0) { flare = true; m.hand = 1.1; } else if (!startMove(w, me, mis.m.by, 'break', { x: 0, y: 0 }).ok) m.hand = mis.eta + .2; } else if (m.how === 'hand' || me.move && HUNT.WEAR[me.move.id]) m.hand = Math.max(.6, A.left + .3); else { const ids = Object.keys(HUNT.WEAR), id = H && rnd() < (q.fit ?? .5) ? HUNT.BOOK[H.shape] : H ? ids[Math.floor(rnd() * ids.length)] : 'break'; if (!startMove(w, me, H ? H.o : e, id, { x: 0, y: 0 }).ok) m.hand = Math.max(.6, A.left + .3); } }
  if (m.hand > 0) { m.hand -= dt; return { x: m.side, y: .3, quick: 10, help: 0, thr: 1, flare }; }
  /* 追う。推力は、近付き過ぎたら緩め、離されたら開く */
  const s = e.alive ? aimAt(me, e, 0) : null, k = HUNT.wide(me); if (s && (m.look = (m.look || 0) - dt) <= 0) { m.look = .45; const want = clamp((s.r - 260 * k) * .11, -6, 60); m.thr = s.off > .9 || s.r > 800 * k || s.tail < 1.4 ? 1 : s.vc > want + 14 ? .25 : s.vc < want - 14 ? 1 : m.thr ?? 1; m.cut = s.tail >= 1.4 && s.vc > want + 40 && s.off < .9; }
  /* 出会うまで。判ごとに、まっすぐ、上から(高さを取って頭の上を抜ける)、脇からのどれかで入ってくる */
  if (s && N && !key && !w.hot && s.off < 1.4) { m.way ??= Math.floor(w.rnd() * 3); if (m.way === 1 || m.way && s.r > 1200) { const right = dot(s.dir, cross(horiz(me.f), UP)), side = m.way > 1 ? m.off ??= w.rnd() < .5 ? -.5 : .5 : 0, p = Math.min(m.way > 1 ? .08 : me.p.engine === 'prop' ? .26 : .36, (me.V / me.best.vs - .85) * 2); return { x: clamp((right - side) * 1.6, -.45, .45), y: clamp((p - me.f[1]) * 3, -.35, .45), quick: 10, help: 0, thr: 1, flare }; } }
  if (N && N.lost > w.now && s) { if ((m.aim = (m.aim || 0) - dt) <= 0) { m.aim = .25; const r = cross(me.f, me.cu), x = dot(s.dir, r), y = dot(s.dir, me.cu), a = Math.round((Math.atan2(y, x) + (rnd() - .5) * .7) / (PI / 4)) * PI / 4; m.c = s.off > .12 ? { x: Math.cos(a), y: Math.sin(a) } : { x: 0, y: 0 }; } return { ...m.c, quick: 10, help: 0, thr: m.thr ?? 1, brake: !!m.cut, fire: autoGun(w) }; }      // 따라가기 が外れている間は、親指で大まかに向ける
  if (s && !key && !me.move && !(H && H.grip < H.top) && (m.plan = (m.plan ?? 2) - dt) <= 0) { m.plan = 1.6 + 1.6 * rnd(); if (rnd() < (q.wise ?? 0)) { const id = advise(w, me, e); if (id) startMove(w, me, e, id, { x: 0, y: 0 }); } }      // 互いに回り合っている時は、요요などで崩す
  const S = me.msl; const back = R?.pure && S && S.n && s && s.tail > 1.5 && s.r > R.pure && s.r < 3200 && !(w.quiet > w.t); return { x: 0, y: 0, quick: 10, help: 1, thr: m.thr ?? 1, brake: !!m.cut, fire: autoGun(w), flare, seek: !!back, msl: R?.pure ? ripe(w, m, dt) : !!(S && S.on && s && s.r > 350 && (s.tail > 1.2 || R?.gap && S.K.front && s.r > 1100) && rnd() < dt * .8) };
}
const roofed = o => JUKE.roof(o, o.f);
/* 手だけで飛ぶ相手(MODES の hand)。人の目と親指をまねる: 見えた物には少し遅れて応じ、倒す向きも強さも少しずれ、狙われても気付かないことがある。따라가기 も 기동 も使わない
   q: { wit 狙われたことに気付いて動ける割合, lag 見てから倒すまで(秒), slop 倒す向きのずれ(ラジアン), wise 回り合いを上下に崩す割合, care 速さを大事にする度合い(0 いつも力いっぱい引く  1 遅くなる前に緩め、遅ければ降りながら回る), pull いちばん強く倒す時の深さ(1 いっぱいまで), seed, away 席を外した間。追わず、撃たず、水平に飛ぶだけ } */
function hands(w, m, q, dt) {
  const me = w.me, e = w.foe, X = w.rush, N = w.net, room = me.pos[1] - me.ground; if (!me.alive || w.over) return { x: 0, y: 0 }; if (q.away) return { x: 0, y: clamp((room < 700 ? .12 : 0) - me.f[1], -.3, .5), help: 0, thr: .9 };
  const rnd = m.rnd || (me.assist = .62, me.aid = .6, m.rnd = seeded(q.seed || 7)), slip = (q.slop ?? .3) * 2, A = X && X.atk, mis = inbound(w, me), key = A && (A.st === 'wind' || A.st === 'fire') ? 'g' + A.id : mis && mis.eta < 2.6 ? 'm' + mis.m.id : ''; m.t = (m.t || 0) + dt;
  if (key && m.key !== key) { m.key = key; m.t = 0; m.when = rnd() < (q.wit ?? .5) ? (key[0] === 'g' ? Math.max(.25, A.left - .75) : .28) + .34 * rnd() : 99; m.done = 0; m.side = -Math.sign(dot(me.u, cross(me.f, roofed(me)))) || (rnd() < .5 ? -1 : 1); }      // 輪が閉じる少し前に、今の傾きと逆へ切り返す
  let flare = false; if (key && !m.done && m.t > m.when) { m.done = 1; flare = key[0] === 'm' && me.flares > 0; m.hand = flare ? 1.1 : key[0] === 'm' ? mis.eta + .2 : Math.max(.5, A.left + .25); }
  if (N.rule.gap) { const k = RADAR.fly(w, m, q, dt); if (k) return k; }
  /* 輪の無い種類では、後ろから機首を向けられたのを見て、間を置いて切り返す */
  if (!N.rule.ring && w.hot && e.alive && !(m.cool > w.t)) { const th = aimAt(e, me, 0), on = th.r < 800 * HUNT.wide(me) && th.off < .3 && th.tail > 1.2; if (!on) m.due = 0; else if (!m.due) { m.due = w.t + .3 + .6 * rnd(); if (rnd() > (q.wit ?? .5)) { m.due = 0; m.cool = w.t + 1.4; } } else if (w.t > m.due) { m.due = 0; m.cool = w.t + 1.5 + rnd(); m.hand = .6 + .5 * rnd(); m.side = -Math.sign(dot(me.u, cross(me.f, roofed(me)))) || 1; } }
  if (m.hand > 0) { m.hand -= dt; return { x: m.side, y: room < 260 ? .8 : .25, quick: 10, help: 0, thr: 1, flare }; }
  const s = e.alive ? aimAt(me, e, 0) : null, k = HUNT.wide(me), go = (c, more) => ({ x: c.x, y: c.y, quick: 10, help: 0, thr: m.thr ?? 1, brake: !!m.cut, flare, ...more }); if (!s) return go({ x: 0, y: 0 });
  /* 推力。近付き過ぎたら緩め、離されたら開く。回っている間は、速過ぎて大回りになる前に緩める(care が小さい人ほど、気付くのが遅い) */
  if ((m.look = (m.look || 0) - dt) <= 0) { m.look = .6; const want = clamp((s.r - 260 * k) * .11, -6, 60), v = me.V / me.best.vs - .8 * (1 - (q.care ?? .6)); m.thr = s.off > .6 && w.hot ? v > 1.3 ? .1 : v > 1.1 ? .4 : 1 : s.r > 800 * k || s.tail < 1.4 ? 1 : s.vc > want + 14 ? .25 : s.vc < want - 14 ? 1 : m.thr ?? 1; m.cut = s.off > .6 ? w.hot && v > 1.45 : s.tail >= 1.4 && s.vc > want + 40; }
  /* 出会うまで。判ごとに、まっすぐ、上から、脇からのどれかで入ってくる */
  if (!w.hot && s.off < 1.4) { m.way ??= Math.floor(w.rnd() * 3); if (m.way === 1 || m.way && s.r > 1200) { const right = dot(s.dir, cross(horiz(me.f), UP)), side = m.way > 1 ? m.off ??= w.rnd() < .5 ? -.5 : .5 : 0, p = Math.min(m.way > 1 ? .08 : me.p.engine === 'prop' ? .26 : .36, (me.V / me.best.vs - .85) * 2); return go({ x: clamp((right - side) * 1.6, -.45, .45), y: clamp((p - me.f[1]) * 3, -.35, .45) }, { thr: 1 }); } }
  /* 舵。lag ごとに、ひとつ前に見えた所へ倒す。相手が真横より後ろなら、近い側へ水平に回る。遅ければ降りながら、速ければ上へ逃がしながら回る。回り合いが続いたら、上か下へ外して崩す */
  if ((m.beat = (m.beat || 0) - dt) <= 0) {
    m.beat = (q.lag ?? .2) * (.75 + .5 * rnd()); m.long = s.off > .8 && w.hot ? (m.long || 0) + m.beat : 0; const care = q.care ?? .6, v = me.V / me.best.vs, near = s.r < 1100 && s.off < .7;
    if (m.long > 5 && !(m.plan > w.t)) { m.long = 0; if (rnd() < (q.wise ?? .5)) { m.plan = w.t + 1.4 + rnd(); m.tip = v > .95 ? .35 + .3 * rnd() : -.25 - .2 * rnd(); } }
    const out = w.dry && w.dry.left ? AMMO.away(w, me) : null; let D = out || (near ? s.a : s.off < 1.2 ? norm(add(mul(s.dir, .55), mul(s.a, .45))) : s.dir); if (out) ; else if (s.off > 1.5) { const h = horiz(me.f), t = horiz(s.dir), b = Math.atan2(dot(cross(h, t), UP), dot(h, t)); if (!m.turn || Math.abs(b) < 2.5) m.turn = Math.sign(b) || 1; D = norm(add(spin(h, UP, m.turn * 1.5), [0, clamp(s.dir[1], -.3, .25), 0])); } else m.turn = 0;
    if (!out && (!near || s.off > .35)) { let y = v < .95 ? -Math.min(.42, (.95 - v) * 2.2) * clamp((room - 260) / 400, 0, 1) : v > 1.12 && me.pos[1] - e.pos[1] < 200 ? Math.min(.3, (v - 1.12) * .9) : 0; y *= care; if (m.plan > w.t && !near) y += m.tip; if (y) D = norm([D[0], Math.min(D[1], y < 0 ? lerp(9, .06, care) : 9) + y, D[2]]); }
    if (near && s.err < .3) D = norm(add(mul(me.nose, 1 - (q.calm ?? .5)), mul(D, q.calm ?? .5)));      // 照準に近い時は、行き過ぎないように小さく倒す
    const L = toward(me, D, near && s.off < .5 ? me.nAv : lerp(me.nAv, reach(me), care), near && !out ? losRate(me, e, s) : null), c = sub(L, mad(UP, me.f, -me.f[1])), r = cross(me.f, me.cu), was = m.see, g1 = clamp((len(L) - 1) / Math.max(.5, me.nAv - 1), 0, 1) ** .8;
    m.see = { a: Math.atan2(dot(c, me.cu), dot(c, r)), g: len(c) > .05 ? Math.max(g1, Math.min(1, len(c) * .2)) : 0 }; const o = was || m.see, a = o.a + (rnd() - .5) * slip * (.4 + .6 * Math.min(1, s.err / .2)), g = clamp(o.g * (.85 + .3 * rnd()), 0, q.pull ?? 1); m.c = { x: Math.cos(a) * g, y: Math.sin(a) * g };
    if (me.f[1] < -.05 && room + me.f[1] * me.V * 3.2 < 140) m.c = { x: m.c.x * .5, y: Math.max(m.c.y, .8) };
    const L_ = N.lock; m.trig = me.ammo > 0 && w.hot && (L_ && L_.st === 'fire' ? s.err < .22 : s.r < 700 * k && s.err < .07);
  }
  /* 미사일。後ろの方から、少し離れて捉えた時に撃つ。機銃が当たりそうな間合いでは撃たない */
  const S = me.msl, ask = S && S.n > 0 && w.hot && !(w.quiet > w.t) && s.r > 450 && s.r < (S.K.front ? 6500 : 2600 * k) && s.off < .7 && (S.K.front ? s.r > 1100 || s.tail > 1 : s.tail > 1) && !(m.wait > w.t) && !w.missiles.some(a => a.by === me && a.live); m.hold = ask && S.on ? (m.hold || 0) + dt : 0; const shot = m.hold > .5; if (shot) m.wait = w.t + 9 + 8 * rnd(); return go(m.c, { fire: !!m.trig, msl: shot, seek: !!ask && s.off < .5 });
}

return { bulk, far, met, drift, drop, snap, state, posed, wear, spark: sting_, ZONE, vec, r1, r2, r3, ms, auto, bore, due, make, step, drive, cmd, evading, guard, stalked, shake, hit, flung, verdict, pack, read, popped, open, outrun, diving, apt, brain, MODES, modeOf, ruleOf, READY, MEET, EVEN, FAIR };
})();
