'use strict';
/* ==================================================================
   1950年代の編の、任務の戦い。何機も飛ぶ空と、その筋書きを進める仕組み。任務ごとの中身は tour.js、5번 の終わりの一騎打ちだけは ace.js
     WAR.enter(D, n)   任務 D の n 番目の区切りから始める。D: { me, foe 自機と相手の型, realm 土地, cast(w) 機体を並べる, parts [区切りごとの筋書き] }
   筋書きは、待ちながら進む関数(function*)で書く。1歩(1/120秒)ごとに続きから動く
     yield* wait(秒)   yield* till(条件, 最大の秒)
   相手の飛び方
     ふだんは team.js と ai.js の決まりで、自分で考えて飛ぶ。自機を狙う時だけは、1機ずつ順に(P.h)後ろから来て、輪(P.ring)が閉じてから撃つ。輪の決まりと守り方は一騎打ちと同じ
     筋書きで動かす機体には rail を付ける。曲がり方は flyer.js(本物と同じく、傾けてから引く)
     敵の弾で自機が傷付くのは、輪を外せなかった時だけ
   ================================================================== */
const WAR = (() => {
const S = { on: false, w: null, D: null, n: 0, state: '', tip: null, told: {}, shown: 0, white: 0, black: 0, R: 0, rate: 1, slow: null, dt: 0, real: 0, dead: 0, eye: null, shot: null, calm: 0, btn: {} }, root = document.documentElement;
const tell = (w, what, more) => w.fx.push({ k: 'war', what, ...more }), far = (a, b) => len(sub(a.pos, b.pos)), D2 = PI / 180, dirOf = (az, el = 0) => [Math.sin(az * D2) * Math.cos(el * D2), Math.sin(el * D2), -Math.cos(az * D2) * Math.cos(el * D2)];
const axes = o => { const f = horiz(o.f); return [f, cross(f, UP)]; }, rel = (me, o) => { const [f, r] = axes(me), d = sub(o.pos, me.pos); return [dot(d, f), d[1], dot(d, r)]; };
/* 自機から見た [前, 上, 右] の点 */
const from = (o, q) => { const [f, r] = axes(o); return add(o.pos, add(mul(f, q[0]), add(mul(r, q[2]), [0, q[1], 0]))); };

/* ---------- 筋書きの部品 ---------- */
function* wait(T) { let t = 0; while (t < T) t += yield; }
function* till(f, T = 1e9) { let t = 0; while (!f()) { if (t >= T) return false; t += yield; } return true; }

/* ---------- 機体 ---------- */
const know_ = {}, knowOf = id => know_[id] ||= perfAt(AIRCRAFT[id], 2500, 4, AIRCRAFT[id].tol);
/* 出番の前と後。計算にも画面にも出ない */
const park = o => { Object.assign(o, { alive: false, popped: 1, crashed: true, sunk: true, rail: null, trigger: false, firing: false, chaser: null, tgt: null }); return o; };
/* 役の終わった機体を片付ける。画面に見えている間は背を向けて飛び去らせ、見えなくなってから消す。目の前でふっと消えないように。own なら今の飛び方のまま去る */
const depart = (w, o, own) => { if (!o.alive || o.sunk) return; if (!VIEW.sees(o)) return park(o); const a = norm(add(mul(horiz(o.f), .6), horiz(sub(o.pos, w.me.pos)))); Object.assign(o, { trigger: false, firing: false, tgt: null, chaser: null }); if (!own || !o.rail) o.air = null; o.rail = { ...(own && o.rail || head(() => [a[0], .10, a[2]], Math.max(o.V, o.team ? 230 : 150))), k: 'leave' }; (w.left || (w.left = [])).push(o); };
/* 置いて、出番にする */
function put(o, p, f, V, more) { Object.assign(o, { pos: p.slice(), f: norm(f), V, n: 1, w: 0, aoa: 0, stall: 0, trace: [], move: null, alive: true, popped: 0, crashed: false, sunk: false, hp: 100, fire: 0, burned: 0, why: '', took: {}, hitBy: null, fall: 0, spin: 0, rail: null, trigger: false, counted: 0, air: null, wreck: null, lit_: 0, sx: 0, sy: 0, tough: 0, unseen: 0 }); o.nose = o.f; o.u = o.cu = flat(UP, o.f); for (const k in o.fit) o.fit[k] = 1; for (const G of o.guns) G.ammo = G.g.rounds; o.ammo = o.guns.reduce((s, G) => s + G.ammo, 0); o.ground = groundAt(p[0], p[2]); Object.assign(o.ai, { mode: 'fight', t: 0, plan: null, wait: 0, lock: 0, pickT: .4, pass: 1, side: 1, rest_: 0 }); Object.assign(o, more); o.fresh = 1; return o; }
function join_(w, type, team, more) { const L = team ? w.them : w.us, o = enlist(makePlane(type, [0, 5000, 0], [0, 0, -1], 140), team, L.length + 1, 'vet'); o.know = knowOf(type); arm(o, false); L.push(o); w.all.push(o); park(o); Object.assign(o, { keep_: more, ...more }); return o; }
function make(D) {
  const w = newFight({ me: D.me, foe: D.foe, us: 1, them: 1, skill: 'vet', start: 'front', alt: 2000, arms: false, seed: (Math.random() * 1e9) | 0, at: [0, 0] }), me = w.me, jet = me.p.engine !== 'prop';
  Object.assign(w, { team: true, order: 'free', turns: [{ now: 0, t: 0, slot: 'me' }], limit: 9e9, pin: 0, orders: [], hot: true, tick: 0, pass: 0, odds: 1 }); w.foe.know = knowOf(D.foe); w.mixed = w.know.foe;
  Object.assign(me, { grip: 1.5, bold: 1, safe: 9e9, sure: 1, reins: D.reins || (jet ? 6 : 4.4), tracer: 0, skim: o => saveFrom(o, .80, 10, 1.4), p: { ...me.p, best: null, roll: me.p.roll.map(([v, d]) => [v, d * (jet ? 1.15 : 1.6)]), rollT: Math.min(me.p.rollT, .16), gOn: Math.max(me.p.gOn, 11) } });
  w.play = { D, t: 0, T: 0, beat: 'war', log: [], h: null, hunters: 0, prowl: 0, lull: 3, ring: null, sting: null, used: '', last: '', runs: 0, kills: 0, mine: 0, hurt: 0, mode: '', grip: 1, same: S.same || 0, view: VIEW, off: q => q.sunk || !q.alive || !!q.hide, step, mind, ride, count, tight: MIG52.tight, flair: 1, dive: () => mayDive_(w), swap: () => !w.play.keep && !w.play.mute && !w.play.hold && live_(w).length > 1, move: id => allow(w, id), shelf: () => w.play.ring || w.play.h && ON_ME[w.play.h.mode] ? 1 : 0, cannot: () => null, chase: () => mayFollow(w), track: window.PART2 ? null : climb_, run: null, armor: 100 };
  park(w.foe); return w;
}
/* 따라가기 は、うしろへ回った相手にも向き直る。ただし、こちらが狙われている間は、前にいる相手だけ */
const mayFollow = w => { const o = w.foe, h = w.play.h; return !w.play.mute && o.alive && !o.sunk && !o.hide && !w.me.rail && !w.play.hold && (rel(w.me, o)[0] > 8 || !(h && ON_ME[h.mode])); };
/* 급강하。相手が見えていて、下に余裕がある時だけ */
const live_ = w => w.them.filter(o => o.alive && !o.sunk && !o.hide), mayDive_ = w => { const P = w.play, me = w.me; return !P.mute && !P.hold && !P.cam && !P.dry && !me.rail && !P.off(w.foe) && !P.D.nodive && me.pos[1] - me.ground > 520; };
/* 横転と 시저스 は、すぐ撃ち返せるように短くまとめた形(ace.js と同じ) */
const allow = (w, id) => { const T = { barrel: 2.2, scissors: 3.0 }[id]; if (!T || w.play.D.long) return true; MIG52.startTight(w, id, T); return false; };

/* ---------- 毎ステップ ---------- */
function step(w, dt) {
  const P = w.play, me = w.me; P.t += dt; P.T += dt; P.look?.(dt); if (w.left) w.left = w.left.filter(o => o.rail?.k === 'leave' && (VIEW.sees(o) && far(o, me) < 5200 || (park(o), false))); for (const o of w.all) { if (o.offT > 0 && (o.offT -= dt) <= 0) o.trigger = false; if (o !== me) for (const G of o.guns) G.ammo = G.g.rounds; if (o !== me && o.alive && !o.sunk && !o.pin && o.pos[1] < o.ground + 46 && !(o.rail && o.rail.k === 'sink')) { o.pos[1] += (o.ground + 46 - o.pos[1]) * Math.min(1, dt * 5); if (o.f[1] < .06) { o.f = norm([o.f[0], .06, o.f[2]]); o.u = flat(o.u, o.f); } } const hold = o.tough || (!o.team && o !== me && typeof o.guard === 'number' && o.guard < .5 ? 40 : 0); if (hold && o.alive) { o.fire = 0; o.hp = Math.max(o.hp, hold); for (const k in o.fit) o.fit[k] = 1; } }      // 名のある僚機と守る相手は、筋書きが落とすまで落ちない(火が付くかどうかは guard を見ないので、ここで消す)
  if (me.alive && !me.sunk) { for (const k in me.fit) me.fit[k] = 1; me.fire = 0; empty_(w, dt); skim(w, dt); aimed(w, dt); stings(w, dt); }
  if (S.failed && (S.failed.t += dt) > S.failed.T) { S.failed = null; return again(); }
  if (!!P.mute !== !!P.mute_) { P.mute_ = P.mute; if (P.mute) GRIP.drop(); } if (P.cam) snap_(w, dt); command_(w, dt); if (P.run && !S.failed && !S.dead && w.me.alive) { const q = P.run.next(dt); if (q.done) { P.run = null; next(w); } } hunt(w, dt);
}
/* 写真銃。相手を円に入れたまま押していると、フィルムが回る。P.cam = { need 要る秒, far 届く距離, t, on, done, away 相手が急に折れて逃げている間 } */
function snap_(w, dt) { const P = w.play, C = P.cam; if (C.see) C.on = !!C.see(w.me); else { const o = w.foe, off = P.off(o), s = off ? null : aimAt(w.me, o, 0); C.on = !!s && !C.away && s.r < (C.far || 340) && s.off < (C.wide || .085); } if (P.trig && !P.mute) { C.tick = (C.tick || 0) - dt; if (C.tick <= 0) { C.tick = 1 / 14; if (ac && prefs.loud) tick_(2900 + 500 * Math.random(), .011, .16, 0); } if (C.on) { C.t += dt; if (C.t >= C.need) C.done = 1; } } }
/* 地面と海。まともに当たれば終わり、浅ければ削って滑る */
function skim(w, dt) { const P = w.play, me = w.me, h = me.pos[1] - groundAt(me.pos[0], me.pos[2]); P.wall = Math.max(0, (P.wall || 0) - dt); if (h > 6 || me.rail) return; if (-me.f[1] * me.V > 34) { me.hp = 0; me.why = 'crash'; return; } me.pos[1] += 4.2 - Math.min(4.2, h); me.f = norm([me.f[0], Math.max(me.f[1], .03), me.f[2]]); me.u = flat(me.u, me.f); if (P.wall <= 0) { P.wall = .5; harm(w, 9); view.shake = Math.max(view.shake, .8); } }
/* 탄은 실은 만큼이 전부다. 다 쓰면 뒤에 바짝 붙어 요기에게 넘긴다. 요기의 예광탄이 어깨 너머로 지나가 맞힌다. free: false 인 임무는 그 임무가 정한다 */
function empty_(w, dt) {
  const P = w.play, me = w.me, Q = P.give; if (me.ammo > 0 || !me.guns.length) { P.give = P.press = null; if (P.out) P.out = P.dry = 0; const few = P.D.free === false ? P.D.few || 0 : Math.min(420, me.guns.reduce((s, G) => s + G.g.rounds, 0) * .25);      /* 사진총을 단 연습기처럼 처음부터 몇 발 안 실은 기체가 '남은 탄'을 알리지 않게, 실은 탄의 4분의 1보다 적을 때만 */ if (!P.low && me.ammo > 0 && me.ammo < few && !P.mute && !P.hold && !P.cam && w.foe?.alive) { P.low = 1; COMM.note(`탄 ${me.ammo}발 남음`, '원이 금색일 때 쏜다'); } return; } P.dry = 1; if (P.D.free === false || P.mute || P.hold || P.cam || me.rail) return; if (!P.out) { P.out = 1; COMM.note('탄이 떨어졌다', '뒤에 바짝 붙어 요기에게 넘긴다'); tell(w, 'dry'); }
  if (Q) { const e = Q.e, R = ROUNDS[Q.m.guns[0].g.kind]; Q.t += dt; for (; e.alive && Q.n < Math.min(Q.t, .55) * 38; Q.n++) { const p = from(me, [-20, 5.5, 8 * Q.s]), v = R.v + me.V, d = norm(add(sub(mad(e.pos, e.f, e.V * far(me, e) / v), p), [0, 1, 2].map(() => (w.rnd() - .5) * 5))); w.shots.push({ by: Q.m, run: Q.run, R, pos: mad(p, d, w.rnd() * v * dt), v: mul(d, v), age: 0, lit: Q.n % 2 === 0, id: Q.n }); } if (Q.t > .3 + far(me, e) / R.v) { if (e.alive) { e.hp = 0; e.why = 'fire'; e.hitBy = { by: Q.m, how: 'gun', t: w.t }; } P.give = null; } return; }
  const e = w.foe, m = w.us.filter(o => o !== me && o.alive && !o.sunk && !o.hide && !o.peace).sort((a, b) => far(a, me) - far(b, me))[0], g = e && (typeof e.guard === 'function' ? e.guard(me) : e.guard ?? 1); P.press = null; if (!m || !e || !e.alive || e.sunk || e.hide || !e.team || g < .5) return;
  const s = aimAt(me, e, 0), on = s.r < 520 && s.off < .32; e.press = clamp((e.press || 0) + (on ? dt : -dt * .4), 0, 3); P.press = { on, k: e.press / 2 }; if (e.press > 2) { e.press = 0; P.give = { e, m, t: 0, n: 0, s: w.rnd() < .5 ? -1 : 1, run: { t: w.t, t1: w.t, k: 'gun', by: m.tag, who: m, n: 0, hits: 0, dmg: 0 } }; w.events.push(P.give.run); }
}
function harm(w, d, why) { const me = w.me; if (S.calm) return; if (me.hp < 40) d *= .5 + .0125 * me.hp;      /* 거의 다 죽어 가면 조금 덜 상한다。한 번 더 빠져나갈 틈을 준다 */ me.hp -= d; w.play.hurt += d; if (me.hp <= 0) { me.hp = 0; me.why = me.why || MIG52.wayOut(me, why); } }
/* 落ちた機体を数える */
function count(w) { const P = w.play; for (const o of w.all) if (!o.alive && !o.counted && !o.sunk) { o.counted = 1; if (P.h?.o === o) drop(w, 2.2); if (o === w.me) { tell(w, 'lost'); continue; } if (o.team) { P.kills++; const mine = o.hitBy?.by === w.me; if (mine) P.mine++; tell(w, 'down', { o, mine }); } } }
/* 戦いの場所(P.arena = [x, y, z, 半径])から離れすぎた機体は、いったん戻る */
const strayed_ = (w, o) => { const A = w.play.arena; if (!A) return false; const d = Math.hypot(o.pos[0] - A[0], o.pos[2] - A[2]); if (d > A[3]) o.back_ = 1; else if (d < A[3] * .6) o.back_ = 0; return o.back_; };
function homeTo(w, o) { const A = w.play.arena, d = sub([A[0], A[1], A[2]], o.pos), h = Math.hypot(d[0], d[2]), D = norm([d[0], clamp(d[1] / h, -.2, .2) * h, d[2]]); return { L: toward(o, D, Math.max(2.5, o.nSus)), thr: 1, fire: false }; }
/* 筋書きの無い機体の考え。自機を狙う機体は、撃つ番が来るまで撃たない */
function mind(w, o, dt) {
  if (o.rail || !o.alive) return { L: UP, thr: 1, fire: !!o.trigger }; let c; if (o.with) c = keep(w, o, o.with, dt, o.seat); else if (o.idle) c = { L: mad(UP, o.f, -o.f[1]), fire: false, thr: .75 }; else c = strayed_(w, o) ? homeTo(w, o) : wingPilot(o, w, dt); if (o.tgt === w.me || o.peace || !o.team && o.tgt?.mercy) c.fire = false; return c;
}

/* ---------- 自機を狙う1機 ---------- */
/* mode: far 遠くから大きな弾を2発、それから詰める  fast 速さに任せて抜ける  near 後ろに張り付く。どれも最後は前へ抜けて(past)、そこがこちらの番 */
const ON_ME = { far: 1, fast: 1, near: 1 }, BOOK = { far: 'break', fast: 'barrel', near: 'scissors' }, DODGE = { break: 1, barrel: 1, scissors: 1, spiral: 1, splits: 1, immel: 1 };
const AT = { jet: { far: [-860, 190, 170], fast: [-600, 225, 240], near: [-430, 90, 110] }, prop: { far: [-640, 150, 130], fast: [-480, 180, 190], near: [-330, 70, 90] } };
const swerve = me => { if (me.move && DODGE[me.move.id] && me.move.t > .35) return 2; const s = JUKE.sway(me); return s > JUKE.DUCK[1] ? 2 : s > JUKE.DUCK[0] ? 1 : 0; };
/* 次に来る1機を選ぶ。画面の外にいて近い物から。いなければ、少し待つ */
function hunt(w, dt) {
  const P = w.play, me = w.me; if (P.h?.auto && P.h.o.rail?.k !== 'hunt') drop(w, 3); /* 筋書きが、狙っていた機体を別の役に移した */ if (P.h || !P.prowl || !me.alive || me.rail || S.shot) return; if ((P.lull -= dt) > 0) return; const L = w.them.filter(o => o.alive && !o.sunk && !o.rail && !o.meek && !o.surf_ && (!VIEW.sees(o) || far(o, me) > 2600)).sort((a, b) => far(a, me) - far(b, me)); if (!L.length) { P.lull = .4; return; }
  charge(w, L[0]);
}
function charge(w, o, m) {
  const P = w.play, me = w.me, K = AT[o.p.engine === 'prop' ? 'prop' : 'jet'], L = ['fast', 'far', 'near'], k = m || (P.runs < 3 ? (P.D.order || L)[P.runs] : L.filter(q => q !== P.last)[w.rnd() * 2 | 0]), g = w.rnd() < .5 ? -1 : 1, a = K[k]; P.last = k; P.runs++; /* もう後ろに見えている機体は、そこから来る。見ている前で場所を飛ばさない */ const c = rel(me, o), here = o.alive && !o.sunk && VIEW.sees(o) && c[0] < -140 && c[0] > -1300 && Math.abs(c[2]) < 620; if (!here) { const p = from(me, [a[0], a[1], a[2] * g]), gr = groundAt(p[0], p[2]) + 60; if (p[1] < gr) p[1] = gr; o.pos = p; o.f = o.nose = norm(add(horiz(me.f), [0, -a[1] / -a[0], 0])); o.u = o.cu = flat(UP, o.f); } o.V = me.V + (o.p.engine === 'prop' ? 55 : 110); o.stall = 0; o.air = null; o.rail = { k: 'hunt' }; o.fresh = 1; P.h = { o, mode: k, t: 0, shots: 0, next: 0, grip: 1, fooled: 0, res: null, side: g, auto: 1 }; P.used = ''; me.chaser = o; tell(w, 'run', { o, shape: k });
}
/* 手を離す。間を置いて次が来る */
function drop(w, T) { const P = w.play, h = P.h; P.h = null; P.lull = T ?? lerp(P.rest || 5, (P.rest || 5) * 1.7, w.rnd()); P.mode = ''; if (P.ring && !P.ring.st) P.ring = null; if (h?.o.alive) { h.o.trigger = false; if (h.o.rail?.k === 'hunt') { h.o.rail = null; h.o.air = null; Object.assign(h.o.ai, { mode: 'run', t: 0, pickT: 2.5 }); } } }
function warn(w, shape, T, toll, burst) { const P = w.play, h = P.h; T *= lerp(1, .86, clamp(P.runs / 8, 0, 1)) * (P.same > 1 ? 1.12 : 1); P.shape = shape; P.ring = { t: 0, T, toll: toll * (P.D.toll || 1), burst, st: 0, ok: 0, o: h.o }; h.res = null; tell(w, 'ring', { o: h.o, shape }); }
function aimed(w, dt) {
  const P = w.play, R = P.ring, me = w.me; if (!R) return; const o = R.o; R.t += dt; if (R.st) { if (R.t > R.T + R.burst + .2) { P.ring = null; if (P.h) P.h.shots++; } return; } if (!o.alive) { P.ring = null; return; } R.ok = swerve(me); if (R.t < R.T) return;
  let lv = R.ok; const id = me.move && DODGE[me.move.id] && lv > 1 ? me.move.id : '', book = !!id && BOOK[P.shape] === id; if (id && id === P.used && !book) { lv = 0; tell(w, 'read'); } if (lv > 1) P.used = id;
  R.st = 1; R.lv = lv; if (!R.mute) { o.trigger = true; o.offT = R.burst; } const L = me.trace, q = L[Math.max(0, L.length - 1 - Math.round(.55 / STEP))]; R.ghost = lv > 1 && q ? { p: q.pos, v: mul(q.f, q.V), a: mul(sub(mul(q.u, q.n), mad(UP, q.f, -q.f[1])), G0), t: .55 } : null;
  if (lv <= 1 && !R.mute) P.sting = { o, left: 4, wait: clamp(far(o, me) / 900, .12, .6), d: R.toll * Math.max(.5, 1 - .13 * Math.max(0, P.same - 2)) * (lv ? .5 : 1) / 4 }; const h = P.h; if (h) { h.res = { lv, id, book }; if (book || lv > 1 && P.shape === 'near') h.grip -= book ? .5 : .2; } tell(w, 'shot', { o, lv, id, book, mute: R.mute });
}
function stings(w, dt) {
  const P = w.play, Q = P.sting, me = w.me; if (!Q) return; if ((Q.wait -= dt) > 0) return; if (Q.left === 4) tell(w, 'hurt', { o: Q.o }); Q.wait = .11; Q.left--; const h = me.p.hull.body, r = cross(me.nose, me.u), z = ['wingL', 'body', 'wingR', 'tail'][w.rnd() * 4 | 0], s = z === 'wingL' ? -1 : z === 'wingR' ? 1 : 0, at = [z === 'tail' ? h[0] + 1 : lerp(h[0], h[1], .30 + .3 * w.rnd()), h[2] + (w.rnd() - .3) * h[3], s ? s * (1.4 + 3.2 * w.rnd()) : (w.rnd() - .5) * h[4]];
  me.took[z] = (me.took[z] || 0) + 1; me.hitBy = { by: Q.o, how: 'gun', t: w.t }; harm(w, Q.d); w.fx.push({ k: 'hit', pos: add(me.pos, add(mul(me.nose, at[0]), add(mul(me.u, at[1]), mul(r, at[2])))), on: me, by: Q.o, he: Q.o.guns[0].g.kind === 'm2' ? .2 : 1.1, zone: z, at }); if (Q.left <= 0) P.sting = null;
}
/* 相手の機首を向ける先。外れると決まった弾は、避けずに飛んでいた時に居たはずの所へ */
function aimPoint(w, o) { const me = w.me, R = w.play.ring, G = R?.st && R.o === o ? R.ghost : null; if (!G) return aimAt(o, me, .05).a; G.t += STEP; const T = G.t + far(me, o) / 900; return norm(sub(add(add(G.p, mul(G.v, T)), mul(G.a, T * T / 2)), o.pos)); }
/* 自機のうしろにいて見えない間は、間合いを作るために少し無理な動きもさせる。見える所では、必ず本物の曲がり方 */
const ahead = o => { const me = fight?.me; return !!me && dot(sub(o.pos, me.pos), me.f) > -12; };
function steer(o, D, rate, V, dt, roll = 0) {
  if (ahead(o)) { if (!o.air) FLYER.take(o); return FLYER.pilot(o, D, V, dt, { g: Math.min(o.p.engine === 'prop' ? 6.6 : 8, rate * 180 / G0), down: -22, up: 14, p: 3.0, floor: 34, roll: roll || null }); }
  o.air = null; const R = o.rail, a = between(o.f, D), want = Math.min(a * 3.2, rate); R.w = (R.w || 0) + clamp(want - (R.w || 0), -rate * 3 * dt, rate * 2.4 * dt); const f0 = o.f, f1 = a < 1e-4 ? o.f : JUKE.turnTo(o.f, D, R.w * dt); o.V += clamp(V - o.V, -95 * dt, 70 * dt);
  const k = mul(sub(f1, f0), o.V / Math.max(dt, 1e-4)); R.a = R.a ? add(mul(R.a, 1 - Math.min(1, dt * 7)), mul(k, Math.min(1, dt * 7))) : k; const up = norm(add(add(R.a, [0, G0, 0]), mul(o.u, 2))), q = 1 - Math.exp(-dt * 6.5); o.u = flat(add(mul(o.u, 1 - q), mul(flat(up, f1), q)), f1); o.f = f1; o.nose = norm(add(f1, mul(o.u, clamp(len(R.a) * .0011, 0, .07)))); o.cu = o.u; o.n = clamp(len(add(R.a, [0, G0, 0])) / G0, .4, 8); o.w = 0; o.aoa = 0; o.M = o.V / soundV(o.pos[1]); o.pos = mad(o.pos, o.f, o.V * dt); o.ground = groundAt(o.pos[0], o.pos[2]); const low = o.ground + 34; if (o.pos[1] < low) o.pos[1] += (low - o.pos[1]) * Math.min(1, dt * 5);
}
const apart = (o, me, d0) => { const D = sub(o.pos, me.pos), d = len(D); if (d < d0) o.pos = add(o.pos, mul(d > .1 ? mul(D, 1 / d) : UP, d0 - d)); };
function ride(o, w, dt) {
  const R = o.rail, P = w.play, me = w.me, h = P.h; o.thr = .95; if (R.fly) return R.fly(o, w, dt); if (R.k !== 'hunt' || !h) { o.rail = null; return; }
  const [f, r] = axes(me), [x, , z] = rel(me, o), d = far(o, me), t = h.t += dt, prop = o.p.engine === 'prop', k = prop ? .74 : 1; me.chaser = x < 0 ? o : me.chaser === o ? null : me.chaser;
  if (ON_ME[h.mode]) {
    const s = aimPoint(w, o), aim = norm(add(s, mul(cross(s, UP), Math.sin(w.t * 2.7) * .004))), m = h.mode, base = (m === 'far' ? 760 : m === 'near' ? 232 : 0) * k;
    if (m === 'fast') { const by = d < 215 || h.shots; steer(o, by ? norm(add(f, mul(add(mul(r, z > 0 ? 1 : -1), [0, .55, 0]), clamp(34 / Math.max(d, 40), 0, .42)))) : aim, 1.8, Math.min(me.V + (prop ? 95 : 150), 330), dt); if (!P.ring && !h.shots && t > .25) warn(w, 'fast', prop ? 1.3 : 1.15, 34, .55); }
    else { steer(o, aim, m === 'near' ? 2.0 : 1.5, me.V + clamp((-x - base) * .55, -55, 110), dt); if (!P.ring && t > .3 && t > h.next) { const n = h.shots, last = m === 'far' ? n > 1 : n > 2; if (!last) { warn(w, m, m === 'far' ? n ? .95 : 1.2 : [1.2, 1.0, .9][n], m === 'far' ? 30 : 23, m === 'far' ? .32 : .42); h.next = t + 99; } } if (P.ring) h.next = t + .32; }
    if (d < 900) o.nose = aim; if (m === 'near') h.grip -= dt * (Math.max(0, JUKE.sway(me) - .3) * .30 + (me.move && DODGE[me.move.id] ? me.move.id === 'scissors' ? .30 : .10 : 0) + (me.thr < .3 ? .14 : 0)); P.mode = m; P.grip = h.grip;
    if (P.ring) return; const out = m === 'fast' ? x > 6 || t > 7 : m === 'far' ? h.shots > 1 || h.res?.book : h.grip <= 0 || h.shots > 2; if (!out) return; o.trigger = false; const book = !!h.res?.book || m === 'near' && h.grip <= 0; if (m === 'far' && !book) { h.mode = 'fast'; h.t = h.next = h.shots = 0; return; } h.fooled = book ? 1 : 0; h.mode = 'past'; h.t = h.ft = 0; h.by = 0; P.mode = ''; return;
  }
  /* 前へ抜けた。少しの間、こちらの前で切り返しながら逃げ、当てられるか時間が過ぎれば、ふつうの戦いに戻る */
  if (x > 40) h.ft += dt; if (!h.by && x > 2) { h.by = 1; tell(w, 'by', { o, near: d < 90 }); if (!P.keep) setFoe(w, o, 7); } const F = h.fooled && h.ft < 4, gap = (F ? 104 : 165) * lerp(k, 1, .5), V = x < gap * .72 && h.ft < 1.4 ? me.V + clamp((gap - x) * .6, 30, x < 0 ? 130 : 95) : lerp(prop ? 118 : 160, me.V, .6) + clamp((gap - d) * .42, -24, 44), jt = h.ft / 1.95, sw = jt % 1 < .54 ? (F ? .15 : .36) * h.side * ((jt | 0) % 2 ? -1 : 1) : 0, g = groundAt(o.pos[0], o.pos[2]), hgt = clamp((Math.max(g + 260, me.pos[1] - 20) - o.pos[1]) / 210, -.34, .36);
  steer(o, norm(add(f, add(mul(r, sw - clamp(z / 430, -.5, .5)), [0, hgt + .07 * Math.sin(t * 1.9), 0]))), 1.15, V, dt); apart(o, me, 17); if (h.ft > (F ? 6.4 : 5) || t > 4.4 && x < 0 || t > 11) drop(w);
}

/* ---------- 筋書きで飛ばす時の部品。o.rail = { fly } に入れる ---------- */
/* L のそばの席 [右, 上, 後ろ] m に付く。離れていれば追い付き、近ければ静かに寄る */
const form = (L, seat, { g = 6, sway = .5 } = {}) => ({ k: 'form', fly(o, w, dt) { const l = typeof L === 'function' ? L() : L, f = l.f, r = cross(horiz(f), UP), wob = [Math.sin(w.t * .53 + o.no * 1.7) * sway, Math.sin(w.t * .71 + o.no) * sway * .7, 0], P = add(l.pos, add(mul(r, seat[0] + wob[0]), add([0, seat[1] + wob[1], 0], mul(f, -seat[2])))), d = sub(P, o.pos), D = len(d), along = dot(d, f), look = clamp(l.V * 1.6, 90, 420); if (!o.air) FLYER.take(o); FLYER.pilot(o, norm(sub(add(P, mul(f, look)), o.pos)), l.V + clamp(along * .42, -34, 60), dt, { g: lerp(3.2, g, smooth(D / 200)), p: 1.9, k: lerp(1.1, 1.7, smooth(D / 160)), up: 14, down: -20, soft: .02, floor: 70 }); if (D < 60) { const k = 1 - Math.exp(-dt * .9); o.pos = add(o.pos, mul(d, k * .5)); o.u = o.cu = flat(add(mul(o.u, 1 - k), mul(l.u, k)), o.f); } o.thr = l.thr; } });
/* 決めた点を順に回る。[x, y, z, 速さ] */
const route = (K, { g = 4, end, loop = false, near = 220 } = {}) => { let i = 0; return { k: 'route', fly(o, w, dt) { const q = K[Math.min(i, K.length - 1)], d = sub(q, o.pos); if (i < K.length && Math.hypot(d[0], d[2]) < near + o.V * .6) { i++; if (i >= K.length) { if (loop) i = 0; else end?.(o, w); } } const D = i >= K.length ? norm([o.f[0], 0, o.f[2]]) : norm(sub(K[i], o.pos)); if (!o.air) FLYER.take(o); FLYER.pilot(o, D, q[3] || o.V, dt, { g, p: 1.8, k: 1.1, up: 9, down: -12 }); }, get i() { return i; } }; };
/* D の方へ飛び続ける。関数なら、毎歩聞き直す */
const head = (D, V, opt = {}) => ({ k: 'head', fly(o, w, dt) { const d = typeof D === 'function' ? D(o, w) : D, v = typeof V === 'function' ? V(o, w) : V; if (!d) { o.rail = null; o.air = null; return; } if (!o.air) FLYER.take(o); FLYER.pilot(o, norm(d), v, dt, { ...opt, roll: typeof opt.roll === 'function' ? opt.roll(o, w) : opt.roll ?? null }); } });
/* 何もしていない間だけ、機首を D の方へゆっくり寄せる */
function lead(w, D, rate, dt, all) { const me = w.me, free = all ? 1 : 1 - Math.min(1, Math.hypot(me.sx, me.sy)) * .9; if (me.move) return; me.f = JUKE.turnTo(me.f, D, rate * free * dt); me.nose = me.f; me.u = flat(me.u, me.f); me.cu = flat(me.cu, me.f); }
/* 따라가기 が、昇っていく相手を追い過ぎて失速しないように。2、3秒先の速さが遅いほど上を向ける角を浅くし、遅すぎれば少し下げて速さを取り戻す。機首がもうそれより上なら、相手がどこにいても、いちばん近い水平へ先に戻す(真上を越えて追うと、そこで止まる)。目の前で撃てる時だけは、そのまま狙わせる */
function climb_(o, t, s) {
  const q = (o.V - 24 * Math.max(0, o.f[1])) / o.best.vs; if (q > .95) return null; const D = s.r > 1100 ? s.dir : s.a, top = lerp(-.22, .80, smooth((q - .62) / .33)), near = (1 - smooth((s.r - 260) / 160)) * (1 - smooth((s.off - .12) / .2)) * smooth((o.V / o.Vs - 1.15) / .2), over = smooth((o.f[1] - top - .08) / .35) * (1 - near), y = lerp(Math.min(D[1], lerp(top, Math.max(top, D[1]), near)), Math.min(top, .2), over); if (D[1] <= y && over < .01) return null;
  const h = norm(add(mul(horiz(D), 1 - over), mul(horiz(o.f), over + .02))), c = Math.sqrt(1 - y * y); return [h[0] * c, y, h[2] * c];
}
/* 翼を左右に傾ける合図。t0 から n 度 */
const rockOf = (t, one = 1.35, n = 2) => { const u = t / one; return u < 0 || u > n ? 0 : -.62 * Math.sin(u * 2 * PI) * Math.min(1, u * 5, (n - u) * 5); };

/* ---------- 始める ---------- */
const need = async D => { await Promise.all([...new Set([D.me, D.foe, ...(D.types || [])])].map(needKit)); if (D.realm) await REALM.load(D.realm); if (craft.me?.id !== D.me) await board('me', D.me); if (craft.foe?.id !== D.foe) await board('foe', D.foe); };
/* 並んだ全機に、型に合う形を用意する */
function crew(w) { for (const o of w.all) { const s = o.slot; if (craft[s] && craft[s].id !== o.type) scrap(s); if (!craft[s]) { craft[s] = build(kitNow[o.type], o.type); seen[s] = {}; } craft[s].root.visible = false; } for (const s in craft) if (craft[s] && !w.all.some(o => o.slot === s)) craft[s].root.visible = false; dressAll(); }
/* 型と土地の絵を、暗いうちに1枚ずつ GPU へ送る。1つの画面でまとめて送ると、電話では写しが重なって記憶がふくらむ */
async function send_(D) { const L = [...new Set([D.me, D.foe, ...(D.types || [])])].flatMap(t => { const k = kitNow[t]?.skin; return k ? [k.map, k.roughnessMap, k.bumpMap, k.metalnessMap, k.aoMap] : []; }).concat(Object.values(REALM.S.kit[D.realm]?.t || {})); for (const t of new Set(L)) if (t?.isTexture) { const t0 = performance.now(); renderer.initTexture(t); if (performance.now() - t0 > 1.5) await new Promise(r => setTimeout(r, 8)); } }
async function enter(D, n = 0) {
  await need(D); await send_(D); free_(); if (S.D !== D) { S.same = 0; cut_ = WAR.reel = null; } AIR_.up = D.thin || 0; S.D = D; S.n = n; S.on = true; wet = 0; if (D.realm) { if (REALM.S.on !== D.realm) REALM.show(D.realm); } else if (REALM.S.on) REALM.off(); BASE.home(); const w = S.w = make(D); prefs.me = D.me; prefs.foe = D.foe; D.cast?.(w); veilU.value = 1; wingsUp(w); crew(w); begin(w); crew(w); Object.assign(S, { state: 'fly', failed: null, tip: null, shown: 0, white: S.white || 0, slow: null, dead: 0, eye: null, shot: null, rate: 1, R: 0, warn: 0, pop: null, calm: 0, tags: [], cap: null, told: S.same ? S.told : {} }); PLUME.length = 0; clearBtn(); overT = 0; view.open = 0; paused = false; for (const o of w.all) if (o !== w.me) showPlane(o.slot, o, 0, true); root.classList.remove('quiet'); BRIDGE.off(); SCENE.plain(w); D.dress?.(w); { let n = 0; for (const o of w.all) SCENE.bare(w, o, few && o.team !== w.me.team ? 0 : n++ % 3); } S.lift = S.black > .5; S.lens = S.note = null; w.play.run = D.parts[n](w, w.play, true); w.play.run.next(0); showPlane('me', w.me, 0, true); moveCamera(0, true); post.cut(); if (!S.same) rehearse(w); D.music && SCORE.play(D.music);
}
/* 暗いうちに1度だけ、この先で初めて映る物まで全部描いておく。飛んでいる途中で初めて映ると、その場で材質を作り絵を送るので、電話では画面が一度止まる。
   後から作る物(落下傘、脚、傷)は、見えない大きさの見本で混ぜる */
function rehearse(w) {
  const G = new THREE.Group(), was = [], L = [], mine = new Set(w.all.map(o => craft[o.slot]?.root)), land = world.group, t = renderer.getRenderTarget();
  try {
    for (const [g_, m] of [...WRECK.samples(), ...BASE.sample()]) { const o = new THREE.Mesh(g_, m); o.scale.setScalar(1e-5); G.add(o); } G.position.fromArray(view.pos); scene.add(G); ROLL.ready();
    for (const c of scene.children) { if (c.isLight || !c.visible && c.isGroup && !mine.has(c) && c !== land) continue; L.push(c); c.traverse(o => { if (!o.visible || o.frustumCulled) { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; } }); }
    renderer.setRenderTarget(post.targets.main); for (const c of L) renderer.compile(c, camera, scene); renderer.setRenderTarget(t); skyPaint();
  } catch (e) { console.error('rehearse', e); } finally { renderer.setRenderTarget(t); for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } G.removeFromParent(); }
  const T = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false }); SCENE.S.to = T; try { skyPaint(); } finally { SCENE.S.to = null; T.dispose(); }      // 写真やフィルムに写す時は、画面に出す時と別のシェーダーになる
}
const wingsUp = w => { for (const o of w.all) o.p.sight.gate = 1.3; };
/* 区切りが終わった。次の区切りへ。最後まで来たら tour.js へ返す */
function next(w) { const D = S.D; S.n++; S.same = 0; if (S.n < D.parts.length) { w.play.t = 0; w.play.run = D.parts[S.n](w, w.play, false); w.play.run.next(0); } else { const f = S.then; f?.(); } }
/* 任務の失敗。わけを出して、少し置いてから、同じ区切りの頭から */
/* o.tip 次にやることを一行で  o.cam(t) 失敗した所を見せる画 */
function fail(why, id, o = {}) { const w = S.w; if (S.failed || S.dead) return; S.failed = { t: 0, T: o.cam ? 5.0 : 4.4 }; if (o.cam) shot_(o.cam, 9); w.play.prowl = 0; w.play.talk = null; w.play.ring = w.play.sting = null; if (w.play.h) drop(w, 99); clearBtn(); S.calm = 1; COMM.clear(); if (id) COMM.say(id, { keep: 9 }); COMM.fail(why, o.tip, S.failed.T - .1); SCORE.play('fail'); }
/* 落とされた。同じ区切りの頭から、すぐやり直す */
function again() { S.failed = null; clear_(); if (S.w) S.w.play.run = null; SAGA.S.st && SAGA.S.st.tries++; COMM.reset(); S.same++; S.white = 1; enter(S.D, S.n); }
/* 任務が地上に置いた物を片付ける */
function free_() { const w = S.w; if (w?.free_) { try { w.free_(); } catch {} w.free_ = null; } BASE.off(); }
function leave() { free_(); clear_(); S.on = false; S.failed = null; COMM.reset(); AIR_.up = 0; S.w = null; S.black = 0; S.lens = S.note = null; PLUME.length = 0; BRIDGE.off(); clearBtn(); root.classList.remove('quiet', 'cruise', 'dark', 'still', 'film', 'many', 'asked', 'pics', 'bomb', 'armed', 'gold'); airU.uOver.value[0].w = 0; }

/* ---------- 画面の進み ---------- */
const slowTo = (to, real, back) => { S.slow = { to, real, back, t: 0 }; };
function pace(dt) { if (CODA.S.on) { S.rate = CODA.step(dt); S.dt = dt * S.rate; S.real = dt; return S.rate; } const q = S.slow; let r = 1; if (q) { q.t += dt; r = q.t < q.real ? q.to : lerp(q.to, 1, smooth((q.t - q.real) / q.back)); if (q.t > q.real + q.back) S.slow = null; } if (!$('moves').hidden) r = Math.min(r, .3); r *= FLAIR.pace(dt); if (S.state !== 'fly') r = Math.min(r, S.state === 'hold' ? 0 : 1); S.rate += (r - S.rate) * Math.min(1, dt * (r < S.rate ? 26 : 9)); S.dt = dt * S.rate; S.real = dt; return S.rate; }
function keys_() { const w = fight, P = w.play, k = keys(); if (P.hold || S.shot || S.dead || CODA.S.on) { k.x = k.y = 0; k.fire = false; k.look = false; k.thr = P.hold?.thr ?? .8; } if (P.bomb) { const f = !!k.fire && !P.hold && !S.shot; if (f && P.press === 0) P.bomb(); P.press = k.fire ? 1 : 0; k.fire = false; } if (P.mute) k.fire = false; if (P.cam || w.me.type === 'ki9') { P.trig = !!k.fire; k.fire = false; } if (k.thr === undefined) k.thr = P.h && ON_ME[P.h.mode] ? 1 : !P.off(w.foe) && far(w.foe, w.me) < 95 && rel(w.me, w.foe)[0] > 0 ? .5 : 1; k.msl = k.flare = false; k.easy = false; return k; }

/* ---------- カメラ ---------- */
function cam_(dt, snap) {
  cam.pit = 0; CX = W / 2; CY = H * .5; if (CODA.S.on && CODA.cam(dt)) return true; if (S.shot) { const q = S.shot.cam(dt, S.shot.t += dt); if (q) { SCENE.put(q); return true; } } if (S.dead) return fallen(dt);
  const q = SCENE.level(SCENE.follow(dt, snap), .22), P = fight.play; S.near = snap ? 0 : lerp(S.near || 0, P.cam?.see && P.trig ? 1 : 0, 1 - Math.exp(-dt * 5)); if (S.near > .004) { const k = smooth(S.near); q.f = swing(q.f, fight.me.nose, .55 * k); q.fov = lerp(q.fov, q.fov * .5, k); }      // 사진을 찍는 동안은、円の方へ寄って見る
  S.rise = snap && !P.bomb ? 0 : lerp(S.rise || 0, P.bomb ? 1 : 0, 1 - Math.exp(-dt * 2.4)); if (S.rise > .004) { const k = smooth(S.rise), me = fight.me, d = norm(add(me.nose, mul(me.cu || UP, -.165))); q.p = add(q.p, mul(me.cu || UP, 3.7 * k)); q.f = swing(q.f, d, k); if (q.own) q.own.f = swing(q.own.f, d, k); q.fov *= 1 - .14 * k; }      // 폭격 중에는 기체 위에서 내려다본다。목표가 기수에 가리지 않는다
  eyes_(q, dt); SCENE.put(q); return true;
}
/* 내가 떨어뜨린 적이 떨어지는 것을 잠깐 눈으로 좇는다。카메라를 조금 들어 기체 너머 아래가 보이게 하고、25도까지만 고개를 돌린다。누가 나를 노리면 곧 앞을 본다 */
function eyes_(q, dt) {
  const F = S.fall; if (!F) return; const P = fight.play, me = fight.me, v = seen[F.o.slot]; F.t += dt; if (F.t > 2.6 || !v || F.o.sunk || calm.matches) { S.fall = null; return; }
  const d = norm(sub(v.pos, q.p)), a = Math.acos(clamp(dot(q.f, d), -1, 1)), want = (1 - smooth((F.t - 1.6) / .9)) * smooth((1.3 - a) / .45) * (P.h && ON_ME[P.h.mode] || P.mute ? 0 : 1); F.k += (want - F.k) * (1 - Math.exp(-dt * 4.5)); if (F.k < .004) return;
  const turn = Math.min(.44, Math.max(0, a - .10)) * F.k, low = clamp(-dot(d, me.cu || UP) * 5, 0, 1); q.p = add(q.p, mul(me.cu || UP, 2.9 * F.k * low)); if (turn > .002) { q.f = swing(q.f, d, turn / a); if (q.own) q.own.f = swing(q.own.f, d, turn / a); }
}
function fallen(dt) { if (SCENE.losing(S, dt, 3.3)) { S.dead = 0; S.eye = null; S.on && again(); } return true; }
/* 정찰 사진。今の景色を、長いレンズで1枚だけ写して WAR.pics に残す。q: { p, at, fov }。描く直前に呼ばれる(coda.js の plate) */
function take_() { const q = S.ask, a = view.aim, was = { ...view }, T = new THREE.WebGLRenderTarget(Math.round(600 * W / H), 600, { depthBuffer: false, generateMipmaps: false }); S.ask = null; if (!a) return; aimCamera(q.p, norm(sub(q.at, q.p)), UP, q.fov, true); post.cut(); SCENE.S.to = T; try { skyPaint(); } finally { SCENE.S.to = null; Object.assign(view, was); aimCamera(a.p, a.f, a.u, a.fov, true); post.cut(); } (WAR.pics ||= []).push({ cv: ROLL.print(T.texture) }); T.dispose(); }
const wipePics = () => { WAR.pics = null; for (const k of ['rec0', 'rec1', 'rec2']) { PLATE.T[k]?.dispose(); delete PLATE.T[k]; } };
/* 外から見る画。f(t) → { p, f か at, u, fov } を T 秒。終われば、追う視点へ戻る */
/* 場所を見せる画で、手前に漂っている煙だけを払う。前の戦いで落ちた機体の煙が、ちょうどカメラの前に来ることがある */
function sweep_(p, at) {
  const d = sub(at, p), D = len(d), f = mul(d, 1 / D), in_ = q => { const v = sub(q, p), z = dot(v, f); return z > -60 && z < D * .9 && len(sub(v, mul(f, z))) < 45 + Math.max(0, z) * .6; };
  for (let i = bits.length - 1; i >= 0; i--) if (bits[i].p && in_(bits[i].p)) bits.splice(i, 1); for (const H of PLUME) for (const q of H.T) if (in_(q.p)) q.off = 1;
}
function shot_(f, T, { hold = true, back, open = 0, even = 0 } = {}) { const P = fight.play, K = { t: 0, even, cam(dt, t) { if (t > T) { S.shot = null; if (hold) P.hold = null; back?.(); post.cut(); moveCamera(0, true); return null; } const q = f(t, dt); if (open) sweep_(q.p, q.at); return { p: q.p, f: q.at ? norm(sub(q.at, q.p)) : q.f, u: q.u || UP, fov: q.fov || wideFov(40), lo: q.lo }; } }; S.shot = K; S.fall = null; FLAIR.cut(); if (COMM.S.ban?.hint) COMM.S.ban = null;      /* 탄이 몇 발 남았다는 안내는, 밖에서 찍는 장면까지 따라가지 않는다 */ if (hold) P.hold = { thr: .8 }; post.cut(); return K; }

/* ---------- 出来事 ---------- */
const SAY = { dodge: '고리가 닫힐 때 꺾기', get move() { return touch ? '기동 버튼을 튕겨서 피하기' : '숫자 키로 기동해서 피하기'; }, read: '다른 기동으로 피하기' };
function tip(s, t = 2.2) { S.tip = { s, t, T: t }; }
function event(e) {
  const w = fight, P = w.play; if (e.k === 'war') P.talk?.(e); if (e.k === 'ammo' || e.k === 'call' || e.k === 'down' || e.k === 'mark') return true; if (e.k === 'splash' && REALM.S.now?.Q.snow && groundAt(e.pos[0], e.pos[2]) >= 1) { dustAt(e.pos, e.big); return true; } if (e.k === 'k50') return true; if (e.k !== 'war') return false;
  if (e.what === 'by') { SCENE.passBy(e.o); if (e.near) view.shake = Math.max(view.shake, .9); }
  else if (e.what === 'run') showPlane(e.o.slot, e.o, 0, true), trails[e.o.slot] = [], paths[e.o.slot] = [];
  else if (e.what === 'ring') { S.ringT = 0; SCENE.S.ringT = 0; if (!S.told.dodge) { S.told.dodge = 1; tip(SAY.dodge, 2.4); } else if (!S.used && !S.told.move) { S.told.move = 1; tip(SAY.move); } }
  else if (e.what === 'shot') { SCENE.S.pop = { t: 0, ok: e.lv > 1, r: 0 }; SCENE.S.warn = .5; if (e.id) S.used = 1; if (e.lv > 1) { view.shake = Math.max(view.shake, .5); shot(1200, .14, .5); try { navigator.vibrate?.(14); } catch {} } }
  else if (e.what === 'read') tip(SAY.read, 1.9);
  else if (e.what === 'down') { SAGA.kill(e.o, e.mine); P.onDown?.(e.o, e.mine); if (e.mine) { spot_(e.o); if (!S.shot && !P.mute) { S.fall = { o: e.o, t: 0, k: 0 }; if (w.gone !== undefined) w.gone = -.5; } } }
  else if (e.what === 'lost') { if (S.n >= S.D.parts.length || S.failed) return true; w.me.why ||= MIG52.wayOut(w.me); S.dead = .01; S.eye = S.shot = null; slowTo(.4, 1.2, .3); clearBtn(); COMM.reset(); COMM.fail(me_why(w), w.me.why === 'crash' ? '땅이 가까우면 기수부터 든다' : P.how || '고리가 닫히는 순간에 기동으로 피한다'); SCORE.play('fail'); }
  else if (e.what === 'cut') { moveCamera(0, true); post.cut(); }
  return true;
}
const me_why = w => w.me.why === 'crash' ? '땅에 부딪혔다' : '격추당했다';
function dustAt(p, big) { const q = [p[0], groundAt(p[0], p[2]) + .8, p[2]], k = Math.sqrt(big + .5), L = airU.uSunE.value, K = airU.uSkyE.value, c = [L.x * .10 + K.x * .5, L.y * .10 + K.y * .5, L.z * .10 + K.z * .5]; bit({ p: q, v: [rand(-4, 4), rand(4, 12) * k, rand(-4, 4)], r: rand(1.4, 2.2) * k, grow: rand(5, 9) * k, life: rand(.7, 1.3), col: c, a: .5, drag: 2, fall: 5 }); }

/* ---------- 釦。요기 부르기、답하기、날개 흔들기 ---------- */
const ICON = { gear: '<path d="M6 5 h36 M15 5 v8 M33 5 v8"/><circle cx="15" cy="17" r="4.4"/><circle cx="33" cy="17" r="4.4"/>', right: '<path d="M7 12 h33 M30 3.5 l10 8.5 l-10 8.5"/>', left: '<path d="M41 12 h-33 M18 3.5 l-10 8.5 l10 8.5"/>', prop: '<circle cx="24" cy="12" r="2.6"/><path d="M26.4 10.6 C32 3.4 41 2.4 44.5 5.6 C42 9.6 33 12.4 26.6 12.6 M21.6 13.4 C16 20.6 7 21.6 3.5 18.4 C6 14.4 15 11.6 21.4 11.4"/>', rock: '<path d="M4 17 L20 12.6 L24 5 L28 10.4 L44 6"/><path d="M8 5.5 a22 22 0 0 0 -2.6 4.6 M40 18.5 a22 22 0 0 0 2.6 -4.6"/>', click: '<path d="M16 21 h16 a3 3 0 0 0 3 -3 v-7 a3 3 0 0 0 -3 -3 h-16 a3 3 0 0 0 -3 3 v7 a3 3 0 0 0 3 3z M24 8 v-4"/><path d="M39 9 a9 9 0 0 1 0 11 M9 9 a9 9 0 0 0 0 11"/>', bomb: '<path d="M24 3 c5 3 5 11 0 17 c-5 -6 -5 -14 0 -17z M20 20 h8 M24 17 v5"/>', reel: '<path d="M33 6.5 a11 9 0 1 0 2 8"/><path d="M34.5 2.5 v5 h-6"/>', back: '<path d="M8 12 a16 9 0 0 1 32 0 a16 9 0 0 1 -32 0z"/><circle cx="24" cy="12" r="4"/>' };
{ const c = document.createElement('style'); c.textContent = `.fifty :is(#pad>*,#hold){transition:opacity .5s}.fifty:is(.dark,.still) #hold{opacity:0!important;pointer-events:none!important}.fifty.cruise #pad>:not(#stick),.fifty.dark #pad>*,.fifty.still #pad>*{opacity:0!important;pointer-events:none!important}.fifty.pics #pad>:not(#stick,#fire){opacity:0!important;pointer-events:none!important}.fifty.pics #fire small{display:none!important}.fifty.pics #fire span{font-size:0}.fifty.pics #fire span::after{content:'${$k('찍기')}';font-size:18px}.fifty.bomb #pad>:not(#stick,#fire){opacity:0!important;pointer-events:none!important}.fifty.bomb #fire small,.fifty.bomb #fire #left{display:none!important}.fifty.bomb #fire span{font-size:0}.fifty.bomb #fire span::after{content:'${$k('투하')}';font-size:20px}.fifty.bomb:not(.armed) #fire{opacity:.35}.fifty.bomb.gold #pad>#fire{--arc:#ffc83a;color:#ffe08a;background:rgba(60,44,8,.5);box-shadow:inset 0 0 0 2.5px #ffc83a,0 0 18px rgba(255,200,58,.5)}.ffB{position:absolute;border:0;border-radius:50%;display:grid;place-content:center;justify-items:center;gap:4px;background:rgba(18,26,36,.34);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.8);color:#fff;font:700 13px/1.15 var(--kr);text-shadow:0 0 4px rgba(4,12,30,.8);width:86px;height:86px;animation:ffi .5s both}:lang(en) .ffB span{max-width:70px;text-align:center}.ffB svg{width:42px;height:21px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 2px rgba(4,12,30,.8))}.ffB.mid{left:calc(50% - 43px);bottom:calc(18px + var(--sb,0px))}.ffB.mid.pc{bottom:66px}.ffB.left{left:calc(18px + var(--sl,0px));top:calc(50% - 74px)}.ffB:is(.rt,.lt){top:calc(50% - 50px);width:100px;height:100px;font-size:15px}.ffB.rt{right:calc(24px + var(--sr,0px))}.ffB.lt{left:calc(24px + var(--sl,0px))}.ffB:is(.rt,.lt) svg{width:52px;height:26px;animation:ffGo .55s infinite alternate ease-in-out}.ffB.lt svg{--d:-1}@keyframes ffGo{from{transform:translateX(calc(-3px*var(--d,1)))}to{transform:translateX(calc(4px*var(--d,1)))}}.ffB kbd{position:absolute;right:-7px;top:-3px;min-width:25px;height:25px;border-radius:5px;background:rgba(12,20,32,.86);color:#fff;font:700 13px/1 var(--kr);text-shadow:none}.ffB.hot{box-shadow:inset 0 0 0 2px #ffc83a;color:#ffe9b0;background:rgba(60,44,8,.42)}.ffB.hot svg{stroke:#ffc83a}.ffB.dim{opacity:.4}.ffB.hit{background:rgba(255,255,255,.42)}.ffB.hot{animation:ffi .2s both,ffk 1.2s infinite ease-out}`; document.head.append(c); }
/* id ごとに1つ。at: 'left' 左の親指の上  'mid' 下の中央  'rt' 'lt' 右と左の端(どちらへ折れるか)  key 鍵盤の文字。幾つもあれば並びで */
/* PC では、押すキーを隅に出す */ const KEYS_ = k => { k = [].concat(k)[0]; return { ArrowRight: '→', ArrowLeft: '←', Space: 'SPACE' }[k] || k.replace(/^Key|^Digit/, ''); };
function btn(id, label, { icon = 'click', at = 'left', key = 'KeyT', hot = false, go } = {}) { let b = S.btn[id]; if (!b) { b = S.btn[id] = document.createElement('button'); b.type = 'button'; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); wake(); press(id); }); $('ff').append(b); } b.className = `ffB ${at}${hot ? ' hot' : ''}${touch ? '' : ' pc'}`; if (b.label !== label) { b.innerHTML = `<svg viewBox="0 0 48 24" aria-hidden="true">${ICON[icon]}</svg><span>${$k(label)}</span>${touch ? '' : `<kbd>${KEYS_(key)}</kbd>`}`; b.label = label; } b.go = go; b.key = key; b.hidden = false; { const h = at === 'left' && hot && $('chase')?.getBoundingClientRect(); b.style.top = h && h.height > 20 ? `${Math.round(Math.max(56, h.top - 86 - 12))}px` : ''; }      /* 싸우는 중에는 따라가기 단추 바로 위에 */ return b; }
function press(id) { const b = S.btn[id]; if (!b || b.hidden || paused) return; b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 160); b.go?.(); }
const hide = id => { if (S.btn[id]) S.btn[id].hidden = true; }, clearBtn = () => { for (const k in S.btn) S.btn[k].remove(); S.btn = {}; };
addEventListener('keydown', e => { if (!S.on || e.repeat) return; for (const k in S.btn) { const b = S.btn[k]; if (!b.hidden && ([].concat(b.key).includes(e.code) || b.classList.contains('mid') && (e.code === 'Enter' || e.code === 'Space'))) { e.preventDefault(); return press(k); } } });
/* 無線は、押釦を2度鳴らすだけ。n 回、wait 秒後 */
function tick_(hz, dur, v, late) { const t = ac.currentTime + late, s = ac.createBufferSource(), a = ac.createGain(); s.buffer = bus.noise; a.gain.setValueAtTime(v * .5, t); a.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(filt('bandpass', hz, 1.2, a)); a.connect(bus.sfx); s.start(t, Math.random()); s.stop(t + dur); s.onended = () => a.disconnect(); }
function click_(n = 2, wait_ = 0, v = 1) { if (!ac || !prefs.loud) return; for (let i = 0; i < n; i++) for (const [d, hz, a] of [[0, 2300, .5], [.028, 950, .8]]) tick_(hz, .018, a * v, wait_ + i * .19 + d); }
/* 応えの無い時の、砂を流すような雑音 */
/* 맞는 순간。腹に来る低い音、裂ける金属、耳鳴り。その後の T 秒は、外の音が水の中のように遠くなり、少しずつ戻る。無線の声はそのまま */
function stun(T = 16) {
  if (!ac || !prefs.loud || !bus.veil) return; const t = ac.currentTime, out = gain(volOf('vf') * 1.5, bus.hood), on = (v, d) => { const a = gain(0, out); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .005); a.gain.setTargetAtTime(0, t + .015, d); return a; };
  const osc = (f, g, k, v, d, kind = 'sine') => { const o = ac.createOscillator(); o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(g, t + k); o.connect(on(v, d)); o.start(t); o.stop(t + d * 7); return o; }, puff = (f, q, v, d) => { const s = loop(bus.noise, filt('bandpass', f, q, on(v, d))); s.stop(t + d * 7); };
  osc(84, 26, .32, .95, .34); osc(168, 46, .2, .35, .12); puff(1500, .3, .9, .05); puff(330, .4, .5, .28); for (const [f, d] of [[233, .17], [417, .13], [691, .10], [1127, .07]]) osc(f, f * .97, .6, .085, d, 'triangle'); osc(4700, 4690, 3, .010, 1.7).onended = () => out.disconnect();
  const F = bus.veil.frequency; F.cancelScheduledValues(t); F.setValueAtTime(Math.min(F.value, 9000), t); F.setTargetAtTime(430, t + .05, .10); F.setTargetAtTime(1500, t + T * .55, T * .18); F.setTargetAtTime(20000, t + T, 1.2);
}
const clear_ = () => { if (!ac || !bus.veil) return; const F = bus.veil.frequency, t = ac.currentTime; F.cancelScheduledValues(t); F.setTargetAtTime(20000, t, .1); };
function hiss(T = .9, v = .16) { if (!ac || !prefs.loud) return; const t = ac.currentTime, a = gain(0, bus.fx), f = filt('bandpass', 1700, .5, a), s = loop(bus.noise, f); a.gain.linearRampToValueAtTime(v, t + .03); a.gain.setValueAtTime(v, t + T - .1); a.gain.linearRampToValueAtTime(0, t + T); s.stop(t + T + .05); s.onended = () => a.disconnect(); }

/* ---------- 画面の字と印 ---------- */
const seesHud = o => { const p = spot(vis(o).pos || o.pos); return p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H ? p : null; };
function hud() {
  if (SCENE.S.dark) return; if (CODA.S.on) return CODA.hud(); const w = fight, P = w.play, me = w.me, o = w.foe, dt = S.real || 0; SCENE.S.real = dt; root.classList.toggle('cruise', !!(P.mute && !P.photo && !P.bomb || P.hold || S.shot)); root.classList.toggle('bomb', !!P.bomb); root.classList.toggle('armed', !!P.bomb?.on()); root.classList.toggle('gold', !!P.bomb?.ok()); root.classList.toggle('dark', S.black > .12); root.classList.toggle('still', !!(P.hold || S.shot || S.dead)); if (P.cam?.see || !P.mute) root.classList.toggle('pics', !!P.cam?.see);      /* 撮り終わって釦が消えていく間、「사격 200」に戻って見えないように、操作が戻るまでは撮影の形のまま */ root.classList.toggle('film', RISE.on); veil_(dt); caption(dt); words_(dt); if (S.state !== 'fly' || S.dead || S.lens || S.shot && !S.shot.hud) { S.shown = 0; if (S.failed) HITFX.S.word = null; HITFX.draw(); return; } S.shown = Math.min(1, S.shown + dt * 1.6); S.seen = S.shown * clamp(1 - S.black * 1.6, 0, 1); if (S.seen <= .005) return; g.globalAlpha = S.seen; const off = P.off(o) || S.white > .7, U_ = SCENE.ui;
  if (!P.hold) { allies(w); foes(w, off ? null : o); if ((!P.mute || P.photo) && !FLAIR.aside) U_.sight(me, off ? null : o); if (!off) U_.point(me, o); pips(P); drawBody(me); U_.ring(P, me, dt); const B = COMM.S.ban; S.says = null; if (FLAIR.busy()) { if (!(B && B.t < B.T - .14)) S.says = FLAIR.draw(W / 2, (H < 480 ? SCENE.S.back ? 66 : 53 : 84) + (COMM.S.goal?.bar !== undefined ? 6 : 0)); } else if (!S.tip) U_.line(me); drawMoves(me); if (mayDive()) cueDive(dt); } else foes(w, null, 1); tagged.length = 0; for (const q of S.tags) tag(q);
  root.classList.toggle('many', !!P.swap?.()); if (P.swap?.()) $('swap').hidden = false; root.classList.toggle('asked', Object.values(S.btn).some(b => !b.hidden && b.classList.contains('left')));
  if (S.tip && FLAIR.busy() && S.tip.T < 2.6) S.tip = null; if (S.tip && !FLAIR.busy() && !(COMM.S.ban && !COMM.S.ban.big)) { const q = S.tip; q.t -= dt; const a = clamp(q.t / .35, 0, 1) * clamp((q.T - q.t) / .18, 0, 1); if (q.t <= 0) S.tip = null; else { g.globalAlpha = a; text($k(q.s), W / 2, H * .235, 20, { b: 1, f: KR }); } } g.globalAlpha = 1; HITFX.S.word = null; HITFX.draw(); P.draw?.(g, dt); if (P.cam && !P.mute && !P.hold && !FLAIR.aside) shutter_(P); keyLine_(P, dt); g.globalAlpha = 1;
}
/* PC では、飛び始めの数秒だけキーの案内を出す。最初の任務は長く。写真と投下では、撃つ釦の名を替える */
function keyLine_(P, dt, seen = S.seen) { if (touch || H < 420 || P.hold || S.shot || P.mute && !P.photo && !P.bomb) return; P.keyT = (P.keyT || 0) + dt; const T = TOUR.S.id === 1 ? 16 : 7, a = clamp((T - P.keyT) / .6, 0, 1) * clamp(P.keyT / .4, 0, 1); if (a <= 0) return; g.globalAlpha = seen * a; const fight_ = !P.photo && !P.bomb && !P.cam?.see; keyRow([['방향키', '조종'], ['Space', P.bomb ? '투하' : P.cam ? '촬영' : '사격'], ...(fight_ ? [['Shift', '따라가기'], ['C', '상대 보기']] : []), ['-', ''], ['=', '추력'], ...(fight_ ? [['1', ''], ['0', '기동']] : [])].map(q => q.map(s => $k(s))), H - 104); }
/* 무전と、今やることと、題 */
function words_(dt) { const k = S.dead || S.lens ? 1 : clamp(1 - S.black * 1.2, 0, 1), midway = Object.values(S.btn).some(b => !b.hidden && b.classList.contains('mid')); COMM.top(dt, S.shot && !S.shot.hud && !COMM.S.ban ? 0 : k); COMM.subtitle(H - (midway ? touch ? 124 : 172 : H < 480 ? 28 : 46)); RISE.hud(dt); }
/* 軽くたたいた相手を、表的にする */
function tap(x, y) { const w = S.w; if (!w || S.state !== 'fly' || !w.play.swap?.()) return; let best = null, top = 58; for (const o of w.them) { if (!o.alive || o.sunk || o.hide || o === w.foe) continue; const p = seesHud(o); if (!p) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < top) { top = d; best = o; } } if (!best) return; setFoe(w, best, 9); shot(1600, .06, .4); try { navigator.vibrate?.(12); } catch {} }
/* 写真銃の、撮れた分。照準の円のまわりに弧で */
function shutter_(P) { const C = P.cam, p = spot(mad(vis(fight.me).pos, vis(fight.me).n, 240)); if (!p.on) return; const r = 25, k = clamp(C.t / C.need, 0, 1); g.globalAlpha = S.shown; g.lineCap = 'round'; for (const [wd, c] of [[5, 'rgba(4,14,32,.38)'], [2.6, C.on ? '#ffc61a' : 'rgba(255,248,232,.9)']]) { g.strokeStyle = c; g.lineWidth = wd; if (k > 0) { g.beginPath(); g.arc(p.x, p.y, r, -PI / 2, -PI / 2 + k * 2 * PI); g.stroke(); } if (P.trig) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.beginPath(); g.moveTo(p.x + i * 46, p.y + j * 25); g.lineTo(p.x + i * 46, p.y + j * 34); g.lineTo(p.x + i * 36, p.y + j * 34); g.stroke(); } } g.globalAlpha = 1; }
/* 残りの相手の数。上の真ん中に短い線 */
function pips(P) { const n = P.goal; if (!n || COMM.S.goal?.of) return; const k = Math.min(P.count_ ?? P.kills, n), wd = clamp(150 / n, 10, 26), x0 = W / 2 - (n * (wd + 4) - 4) / 2; for (let i = 0; i < n; i++) { const x = x0 + i * (wd + 4); g.fillStyle = 'rgba(4,14,32,.42)'; g.fillRect(x - 1, 23, wd + 2, 6); g.fillStyle = i < n - k ? '#fff' : 'rgba(255,255,255,.18)'; g.fillRect(x, 24, wd, 4); } }
/* 狙っている相手のほかは、遠い時だけ小さな四隅。画面の外にいて近い物は、縁に小さな三角 */
function foes(w, cur, quiet) { const a0 = g.globalAlpha; for (const o of w.them) { if (o === cur || !o.alive || o.sunk || o.hide || o.rail?.k === 'leave') continue; const p = seesHud(o), r = far(o, w.me); if (p) { const k = smooth((r - 420) / 300) * (r > 5200 ? .4 : .8); if (k <= 0) continue; g.globalAlpha = a0 * k * (quiet ? .6 : 1); const z = 8, l = 3.4; for (const [wd, c] of [[3, 'rgba(4,14,32,.4)'], [1.3, '#ffc9c6']]) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { line(p.x + i * z, p.y + j * z, p.x + i * (z - l), p.y + j * z, wd, c); line(p.x + i * z, p.y + j * z, p.x + i * z, p.y + j * (z - l), wd, c); } } } g.globalAlpha = a0; }
/* 味方。青い小さな三角を上に */
function allies(w) { const a0 = g.globalAlpha; for (const o of w.us) { if (o === w.me || !o.alive || o.sunk || S.tags.some(q => q.o === o)) continue; const p = seesHud(o); if (!p) continue; const r = far(o, w.me), y = p.y - clamp(extentOf(o) * focal() / p.z * .36, 8, 60) - 7; g.globalAlpha = a0 * .85 * smooth((r - 40) / 60); g.beginPath(); g.moveTo(p.x, y + 4); g.lineTo(p.x - 5, y - 4); g.lineTo(p.x + 5, y - 4); g.closePath(); g.lineWidth = 2.6; g.strokeStyle = 'rgba(4,16,52,.5)'; g.stroke(); g.fillStyle = '#a9d3ff'; g.fill(); } g.globalAlpha = a0; }
/* 名札。細い線と、短い名前だけ。q: { o 機体か at 点, s 名, a 濃さ(関数でもよい) } */
/* 場所の名は、自分の機体の後ろに隠れる時は、機体の上へ逃がす */
function tag(q) { const o = q.o; if (o && (!o.alive || o.sunk)) return; const a = (typeof q.a === 'function' ? q.a() : q.a ?? 1) * (q.on ?? S.shown) * clamp(1 - S.black * 1.6, 0, 1); if (a <= .01) return; const P = o ? vis(o).pos || o.pos : q.at, p = spot(P); if (!p.on || p.x < 20 || p.x > W - 20 || p.y < 30 || p.y > H - 20) return; let y = p.y - (o ? clamp(extentOf(o) * focal() / p.z * .36, 6, 60) : 0); const x = Math.round(p.x); if (!o && fight?.me && !S.shot) { const m = spot(vis(fight.me).pos), E = m.on ? extentOf(fight.me) * focal() / m.z : 0, d = Math.abs(p.x - m.x), top = m.y - E * lerp(.17, .05, smooth((d - E * .10) / (E * .10 + 1))), hit = E && d < E * .5 + 16 && y > top && y - 34 < m.y + E * .16; q.lift_ = lerp(q.lift_ ?? (hit ? y - top : 0), hit ? y - top : 0, .10); y -= q.lift_; } y = Math.round(y); g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `600 14px ${KR}`; const s = $k(q.s, 'tag'), w2 = g.measureText(s).width / 2 + 3, tx = clamp(x, w2 + 6, W - w2 - 6); q.hid = lerp(q.hid ?? 0, onPad(tx - w2, y - 18, tx + w2, y + 4) || tx + w2 > W - SR - 52 && y < 52 ? 1 : 0, .2); if (q.hid > .9) return g.restore(); g.globalAlpha *= 1 - q.hid; for (const K of [COMM.S.box, S.says]) if (K && tx + w2 > K[0] && tx - w2 < K[2] && y - 4 > K[1] && y - 34 < K[3]) return g.restore(); let twin = y < 64 && Math.abs(tx - W / 2) < Math.max(120, (COMM.S.wide || 0) / 2 + 10) + w2 && COMM.S.goal ? 1 : 0; for (const r of tagged) if (Math.abs(r.x - tx) < r.w + w2 && Math.abs(r.y - y) < 17) { if (r.s === q.s) twin = 1; else y = r.y - 17; } if (!twin) tagged.push({ x: tx, y, w: w2, s: q.s }); g.shadowColor = 'rgba(8,16,28,.85)'; g.shadowBlur = 5; g.fillStyle = q.warn?.() ? '#ffb27a' : '#fff'; if (!twin) g.fillText(s, tx, y - 20); g.fillRect(x - .5, y - 15, 1, 11); g.restore(); }
let tagged = [];      // 今のコマで名を書いた所。同じ名が重なれば1つにし、別の名なら上へずらす
/* 左下の、時と所 */
const caption_ = s => { S.cap = { s, t: 0 }; };
function caption(dt) { const c = S.cap; if (!c) return; c.t += dt; const T = 4.6, a = clamp((c.t - .4) / .5, 0, 1) * clamp((T - c.t) / .6, 0, 1); if (c.t > T) { S.cap = null; return; } if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `500 15px ${KR}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 8; g.fillStyle = 'rgba(255,255,255,.94)'; g.fillText($k(c.s), Math.max(26, SL + 18), 34); g.restore(); }
/* 黒い画面に、小さな断り書き。1行だけ */
function notice_() { const q = S.note; if (!q) return; q.t += S.real; const a = clamp(q.t / .7, 0, 1) * clamp((q.T - q.t) / .7, 0, 1); if (q.t > q.T) { S.note = null; return; } g.save(); g.globalAlpha = a; g.font = `400 14px ${KR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(236,232,222,.86)'; g.fillText($k(q.s), W / 2, H / 2); g.restore(); }
/* 雲の中の白と、やり直しの白。black は暗転 */
function veil_(dt) { const k = clouded(view.pos); S.fog = (S.fog || 0) + (k * .8 - (S.fog || 0)) * (1 - Math.exp(-dt * 6)); S.white = Math.max(0, S.white - dt / .95); if (S.lift && (S.black = Math.max(0, S.black - dt / 1.3)) <= 0) S.lift = 0; const a = Math.max(smooth(S.white), S.fog); if (a > .004) { g.globalAlpha = 1; g.fillStyle = `rgba(228,232,238,${a})`; g.fillRect(0, 0, W, H); } if (S.black > 0) { g.globalAlpha = 1; g.fillStyle = `rgba(0,0,0,${clamp(S.black, 0, 1)})`; g.fillRect(0, 0, W, H); } if (S.lens) S.lens.t += dt; notice_(); }
const clouded = p => REALM.S.on ? 0 : PEAKS.inSea(p);
const VIEW = { sees(o) { const p = spot(vis(o).pos || o.pos); return p.on && p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40; }, paint(w) { const dt = S.dt || 0; GLIM.sky.length = 0; for (const o of w.all) if (o.alive && !o.sunk && o !== w.me) smokeOf(o, dt); if (PLUME.length) plumes(dt); BASE.smoke(dt); w.play.paint?.(w, dt); if (BRIDGE.S.on) BRIDGE.step(dt, w.play.onBomb); } };
/* 傷んだ機体が引く煙 */
function smokeOf(o, dt) { const near = CODA.S.on || S.shot, sick = o.smoke_ ?? clamp((62 - o.hp) / 46, 0, 1); if (sick <= 0) return; o.puffT = (o.puffT || 0) + dt * o.V / (near ? 1.9 : few ? 9 : 3.6); const n = Math.min(near ? 24 : 10, o.puffT | 0), v = vis(o), z = v.k || 1, L = airU.uSunE.value, K = airU.uSkyE.value; o.puffT -= n; for (let i = 0; i < n; i++) { const p = mad(local(v, [-4.4, .1, 0]), o.f, -o.V * dt * i / n), q = lerp(.62, .06, sick ** .7); bit({ t: dt * i / n, p: add(p, mul(anyDir(), .3)), v: add(mul(o.f, o.V * .06), mul(anyDir(), 1.5)), r: rand(.6, .95) * Math.sqrt(z) * (near ? .7 : 1), grow: rand(3.2, 5.8) * (.6 + sick * .7) * (near ? .62 : 1), life: rand(1.2, 2.4), col: [0, 1, 2].map(j => (L.getComponent(j) * .13 + K.getComponent(j) * .32) * q * 1.5), a: lerp(.26, .62, sick) * (near ? .5 : 1), drag: 1.2 }); } }
/* 長く残る煙。o が通った道に節を置き、風で流れ、崩れながら太っていく。col は煙の明るさ、r 太さ、life 残る秒 */
const PLUME = [];
function plume(o, { life = 22, r = 1, col = [.13, .12, .115], a = .82 } = {}) { const q = { o, T: [], life, r, col, a }; PLUME.push(q); return q; }
function plumes(dt) {
  const Ls = airU.uSunE.value, K = airU.uSkyE.value, raw_ = [0, 1, 2].map(i => Ls.getComponent(i) * .13 + K.getComponent(i) * .62), gray = raw_[0] * .3 + raw_[1] * .5 + raw_[2] * .2, lit = raw_.map(v => lerp(v, gray, .62)); for (const H of PLUME) {
    const o = H.o; if (o && !o.sunk && o.alive && !H.end) { const p = local(vis(o), [-4.4, .1, 0]), l = H.T[H.T.length - 1], gap = clamp(len(sub(p, view.pos)) * .010, few ? 11 : 6.5, 30); if (!l || len(sub(l.p, p)) > gap) H.T.push({ p, t: 0, k: Math.random() * 4 | 0, r: Math.random() * 6.28, j: rand(.82, 1.22), d: [rand(-1, 1), rand(-.4, .9), rand(-1, 1)] }); } while (H.T.length && H.T[0].t > H.life || H.T.length > (few ? 220 : 420)) H.T.shift();
    let b = null; for (const q of H.T) { q.t += dt; q.p = add(q.p, mul(add(mul(q.d, .5 + .10 * q.t), [2.4, .5, 1.2]), dt)); if (q.off) { b = null; continue; } const z = len(sub(q.p, view.pos)), th = lerp(1, 1.7, smooth(q.t / 10)), al = Math.min(1, q.t * 7 + .2) * (1 - smooth((q.t - H.life * .4) / (H.life * .6))) * H.a, rr = Math.max((.8 + 2.3 * Math.pow(q.t, .62)) * H.r, z * .0022 * smooth((q.t + .3) / 1.4)), C = lit.map((v, i) => v * H.col[i] * th); if (b) { const n = len(sub(q.p, b.p)); if (n < 260) { fx.streak(q.p, b.p, rr * 1.0, 2, C, Math.min(al, b.a) * .74); fx.puff(add(mul(q.p, .5), mul(b.p, .5)), rr * 1.55 * q.j, q.k, q.r + q.t * .05, C, al * .52, 0, 0); } } b = { p: q.p, a: al }; }
  }
}
function after(dt) { COMM.duck(dt); SCORE.frame(dt); if (!paused) { COMM.step(dt); if (S.state === 'fly' && !S.dead && S.w) SAGA.log(S.w, S.dt || 0); } tape(); if (cut_ && S.w && (S.w.t > cut_.t || S.w !== cut_.w)) { if (S.w === cut_.w) { const F = cutFilm(7.4, cut_.o, S.D.reel[0], cut_.k); if (F && (!WAR.reel || !WAR.reel.good || F.good > WAR.reel.good)) WAR.reel = F; } cut_ = null; } }
/* ---------- 写真銃の記録。いつも直前の 12 秒を持っておき、keepFilm で切り出す ---------- */
const TAPE_ = []; let film = null;
const poseOf = o => [o.pos, o.nose, o.u, o.f, o.V, o.smoke_ ?? clamp((62 - o.hp) / 46, 0, 1)];
function tape() { const w = S.w; if (!w || CODA.S.on || paused || S.state !== 'fly') return; const l = TAPE_[TAPE_.length - 1]; if (l && (l.w !== w || w.t < l.t)) TAPE_.length = 0; if (l && w.t - l.t < 1 / 40) return; const P = {}; for (const o of w.all) if (!o.sunk && !o.crashed) P[o.slot] = poseOf(o); TAPE_.push({ w, t: w.t, P, fire: !!w.me.firing }); while (TAPE_.length && TAPE_[0].t < w.t - 12) TAPE_.shift(); }
/* 今から before 秒前から、今までを、フィルムにする */
/* on 写した相手(遠ければ、長いレンズにする)  card 始まりの日付の札 */
/* 終わりの名前の横で回す1本(roll.js)。任務の区切りに reel: [札] と書いておけば、落とした所の前後を取っておく。何機か落とせば、いちばんよく写っている1本 */
let cut_ = null; const spot_ = o => { const R = S.D?.reel; if (!R || !o || cut_) return; cut_ = { o, w: S.w, k: S.w.t, t: S.w.t + 1.0 }; };
const keepFilm = (...a) => { WAR.film = cutFilm(...a) || WAR.film; };
/* k: 落ちた時刻  good: よく写っている度合い */
function cutFilm(before, on, card, k) { const w = S.w, L = TAPE_.filter(q => q.w === w && q.t >= w.t - before); if (L.length < 8) return null; const r = on ? Math.max(60, len(sub(on.pos, w.me.pos))) : 0; const F = { L, T: L[L.length - 1].t - L[0].t, card, on: on?.slot, k, fov: r ? clamp(Math.max(2 * Math.atan(on.p.b / .30 / 2 / r), off_(L, on, w.me) * 1.35) * 180 / PI, 6, 15.2) : 0 }; if (on) F.good = worth_(F, on, w.me); return F; }
/* 相手が、フィルムの枠の中に、ほどよい大きさで写っていた割合。落ちる前の3秒を重く見る */
/* .42: 枠を相手の方へ寄せた残り(coda.js の lean) */
function worth_(F, o, me) { const ty = Math.tan(F.fov * PI / 360) / 1.1, k = F.k ?? F.L[F.L.length - 1].t - 1; let s = 0, n = 0; for (const q of F.L) { const wt = q.t > k ? .5 : q.t > k - 3 ? 1 : .55; n += wt; const a = q.P[me.slot], b = q.P[o.slot]; if (!a || !b) continue; const d = sub(b[0], a[0]), f = a[1], u = flat(a[2], f), r = cross(f, u), z = dot(d, f); if (z < 40) continue; const x = Math.abs(dot(d, r) / z) * .42 / (ty * 1.333), y = Math.abs(dot(d, u) / z) * .42 / ty, big = o.p.b / z / (2 * ty * 1.333); s += wt * smooth((1.04 - x) / .16) * smooth((1.04 - y) / .16) * smooth(big / .10) * smooth((1.5 - big) / .6); } return .001 + s / n; }
/* 写した相手が、機首からどれだけ外れていたか(終わりの方の、10のうち7まで)。その分だけ広いレンズにする */
function off_(L, o, me) { const A = L.slice(L.length * .35 | 0).map(q => q.P[o.slot] && q.P[me.slot] ? between(q.P[me.slot][1], norm(sub(q.P[o.slot][0], q.P[me.slot][0]))) : .3).sort((a, b) => a - b); return A.length ? A[A.length * .7 | 0] : 0; }
/* 画の間は、全機を止めておく */
function hold_(w) { const P = w.play; P.run = null; P.h = P.ring = P.sting = null; P.prowl = 0; for (const o of w.all) { o.rail = { k: 'still', fly() {} }; o.trigger = false; if (!o.alive) { o.alive = true; o.popped = 0; o.crashed = false; o.counted = 0; o.hp = 100; o.wreck = null; } } clearBtn(); }
return { S, take: take_, wipePics, wait, till, make, join: join_, put, park, depart, from, rel, axes, far, dirOf, form, route, head, lead, rockOf, charge, fail, tap, get failed() { return S.failed; }, drop, warn, slowTo, shot: shot_, tip, btn, hide, press, clearBtn, click: click_, hiss, stun, unstun: clear_, caption: caption_, tell, need, enter, next, again, leave, pace, keys: keys_, cam: cam_, event, hud, keyLine: keyLine_, after, knowOf, steer, aimPoint, tag, VIEW, ahead, apart, keepFilm, cutFilm, hold_, plume, film, reel: null };
})();
