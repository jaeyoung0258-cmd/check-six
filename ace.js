'use strict';
/* ==================================================================
   1950年代の山場。1952年1月15日の朝、승호리 の鉄橋を落とした帰り道、F-51D 1機と MiG-15 1機の一騎打ち。画面には依存しない(絵と音は fifty.js)
   ふつうの空戦は相手も sim.js の決まりで飛ぶが、ここの相手だけは、見せたい間合いを作れるように決めた道を飛ぶ(o.rail)。自分の弾は同じ決まりで当たる
   w.play.beat
     wait   始まる前。雲海の上をまっすぐ
     in     相手が太陽の側から撃ち下ろし、脇を抜けていく
     one    雲の上。相手は後ろから来て、撃って、前へ抜ける。前にいる間が、こちらの番。来方(P.mode)は3つで、続けて同じ物は来ない
              far 遠くから大きな弾を2発、それから詰めてくる  fast 速さに任せて詰めてくる  near すぐ後ろに張り付いて何度も撃つ
            前にいる間(past)も、急に止まって後ろへ回ろうとする(brake)。推力を絞るか、上へ逃がせば(하이요요)行き過ぎない
     dive   煙を引いて雲の中へ。後を追う。雲の中で、谷の入口へ置き直す
     gorge  凍った川の上を追う。途中で雪崩。その先で相手が頭の上を越えて後ろへ回り(P.rev)、撃ってから、また前へ出る
     rise   峠を越えた先の雲の壁へ、相手を追ったまま飛び込む(ここまでは、まだ撃てる)。雲を上へ抜けると、相手は煙を引いて太陽の方へ離れていき、弧を描いて向き直る(soar)。何も見えない雲の中にいる間に、2機を一緒に ARENA へ移す
     joust  太陽を背に、正面から。すれ違ったら、相手は走り抜けてから弧を描いて向き直り、自機も自動で回って(wheel。操縦桿に触れれば止まる)、また正面から。置き直しはしない
            当てきれば(P.spent)、すれ違った後の自機は 능선 の方へ抜け、相手は回り込んで後ろに付く
     last   능선 のわき。相手が真後ろに付いて離れない。どの機動も読まれ、推力を絞って速さを捨てた時だけ、頭の上を抜けて前へ出る
     sign   前へ出た相手が水平に戻り、翼を左右に2度傾ける。照準も釦もいつもどおり。撃たなければ、また後ろへ戻ってくる
     fall   当たった相手が煙を引いて、능선 の向こうへ下りていく。その後は coda.js
     dead   落とされた(同じ所から、すぐやり直す)
     kill   空中で砕ける     after  静かになる(物語を付けない時の終わり。w.play.tale = 0)
   相手の弾
     撃つ前に輪(P.ring)が閉じる。閉じた時に進路を大きく変えているか、守りの機動の途中なら外れる。物差しはほかのモードと同じ(juke.js の sway と DUCK)
     外れたか当たったかは輪が閉じた時に決まり、飛んでくる弾はその通りに見せるだけ。1回の傷は決めた重さ(toll)
     同じ機動を続けて使うと読まれる。ただし、その来方に合う機動(BOOK)なら、続けて使ってもよい
   相手の残り armor は 100。雲の上では 64、谷では 28 より下へは減らない
   ================================================================== */
const MIG52 = (() => {
const START = [-8700, 1800, -4420], HEAD = 117.5, D2 = PI / 180, dirOf = (az, el = 0) => [Math.sin(az * D2) * Math.cos(el * D2), Math.sin(el * D2), -Math.cos(az * D2) * Math.cos(el * D2)], SUNWARD = dirOf(125.5, 7.7);
const FLOOR = { one: 64, dive: 64, gorge: 28, rise: 28, joust: 0, last: 8 }, WORTH = { one: .38, dive: .38, gorge: .42, rise: .42, joust: 1.0, sign: 1.1 };      // WORTH: 1発で減る量。F-51 は、よく狙えば1秒に30発ほど当てる
const REINS = { one: 3.8, gorge: 5, joust: 6, last: 4, sign: 4.4 };      // 따라가기 に任せた時に引く G。手で引けば 7 まで出るので、自分で操れる人ほどよく当たる
const BEND = 4060, REV = 4110, PASS_S = 7440, SLIDE = { s: 3560, side: -1, from: 3050 };
const tell = (w, what, more) => w.fx.push({ k: 'k50', what, ...more }), far = (a, b) => len(sub(a.pos, b.pos)), rnd = (w, a, b) => a + (b - a) * w.rnd();
const go = (w, beat) => { const P = w.play; P.beat = beat; P.t = 0; P.k = 0; P.log.push([beat, +w.t.toFixed(1), Math.round(P.armor), Math.round(w.me.hp)]); tell(w, 'beat', { beat }); };
const axes = me => { const f = horiz(me.f); return [f, cross(f, UP)]; };
const rel = (me, o) => { const [f, r] = axes(me), d = sub(o.pos, me.pos); return [dot(d, f), d[1], dot(d, r)]; };
/* 最後の1合の場所。능선 のわきを南西へ飛ぶ。s 道のり、d 右へのずれ。from から始め、相手が前へ出るまでは wait より先へ進まない。over で相手が 능선 を越え、向こう側へ見えなくなる */
const LAST = { a: [5000, 0, -2500], f: dirOf(225), from: -1720, wait: -900, end: -560, y: 1500, over: [560, 372, 1462] }; LAST.r = cross(LAST.f, UP);
/* 雲の中で2機を移す先。ここから太陽の方へ飛んで1度すれ違うと、능선 の手前に出る。home は、その後もすれ違いを続ける真ん中 */
const ARENA = { q: [5530, 0, -4690], home: [6640, 1400, -4140], top: PEAKS.SEA.base + PEAKS.SEA.amp * .42 };
const sd = p => { const d = sub(p, LAST.a); return [dot(d, LAST.f), dot(d, LAST.r)]; }, spotOf = (s, d, y) => { const p = add(LAST.a, add(mul(LAST.f, s), mul(LAST.r, d))); p[1] = y; return p; };
const place = (o, P, f, V) => { o.pos = P; o.f = o.nose = norm(f); o.u = o.cu = flat(UP, o.f); Object.assign(o, { V, n: 1, w: 0, aoa: 0, stall: 0, trace: [], move: null, sunk: false, crashed: false }); };

/* ---------- 決めた道を飛ばす ---------- */
/* 速さと向きを少しずつ替えて D の方へ。rate: 1秒に回れる角度(rad)。傾きは、曲がり方から決める */
function steer(o, D, rate, V, dt, roll = 0) {
  const R = o.rail, a = between(o.f, D), want = Math.min(a * 3.2, rate); R.w = (R.w || 0) + clamp(want - (R.w || 0), -rate * 3 * dt, rate * 2.4 * dt); const f0 = o.f, f1 = a < 1e-4 ? o.f : JUKE.turnTo(o.f, D, R.w * dt);
  o.V += clamp(V - o.V, -95 * dt, 70 * dt); lean(o, f0, f1, dt, roll); o.pos = mad(o.pos, o.f, o.V * dt); o.ground = groundAt(o.pos[0], o.pos[2]); const low = o.ground + 34; if (o.pos[1] < low) o.pos[1] += (low - o.pos[1]) * Math.min(1, dt * 5);
}
/* 機首と、傾き。roll は足して回す角(ロール) */
function lean(o, f0, f1, dt, roll = 0) {
  const R = o.rail, k = mul(sub(f1, f0), o.V / Math.max(dt, 1e-4)); R.a = R.a ? add(mul(R.a, 1 - Math.min(1, dt * 7)), mul(k, Math.min(1, dt * 7))) : k; const up = norm(add(add(R.a, [0, G0, 0]), mul(o.u, 2))); let u = flat(up, f1); if (roll) u = spin(u, f1, roll); const q = 1 - Math.exp(-dt * (roll ? 16 : 6.5)); o.u = flat(add(mul(o.u, 1 - q), mul(u, q)), f1); o.f = f1; o.nose = norm(add(f1, mul(o.u, clamp(len(R.a) * .0011, 0, .07)))); o.cu = o.u; o.n = clamp(len(add(R.a, [0, G0, 0])) / G0, .4, 8); o.w = 0; o.aoa = 0; o.M = o.V / soundV(o.pos[1]);
}
/* [時刻, 自分から見た位置(前 上 右)] の点をなめらかに。JUKE.glide と同じ */
function curve(K, t) { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1], h = b - a, x = clamp((t - a) / h, 0, 1), y = x * x, z = y * x, m = j => { const A = K[Math.max(0, j - 1)], B = K[Math.min(K.length - 1, j + 1)]; return mul(sub(B[1], A[1]), h / (B[0] - A[0])); }; return add(add(mul(p, 2 * z - 3 * y + 1), mul(m(i), z - 2 * y + x)), add(mul(q, 3 * y - 2 * z), mul(m(i + 1), z - y))); }
/* 自分のそばを抜ける。もとになる向きは、始めた時の自分の向き */
function slip(o, w, dt) { const R = o.rail, me = w.me; R.t += dt; if (!R.f) [R.f, R.r] = axes(me); const q = curve(R.K, R.t), P = add(me.pos, add(add(mul(R.f, q[0]), mul(R.r, q[2])), [0, q[1], 0])), v = sub(P, o.pos), V = len(v) / Math.max(dt, 1e-4), f0 = o.f, f1 = V > 20 ? norm(v) : o.f; o.V = clamp(V, 60, 420); lean(o, f0, f1, dt); o.pos = P; o.ground = groundAt(P[0], P[2]); return R.t >= R.K[R.K.length - 1][0]; }

/* ---------- 用意 ---------- */
function make(at = 'wait', keep) {
  const w = newFight({ me: 'p51', foe: 'mig15', us: 1, them: 1, skill: 'vet', start: 'front', alt: 1800, arms: false, seed: (Math.random() * 1e9) | 0, at: [START[0], START[2]] }), me = w.me, o = w.foe, f = dirOf(HEAD);
  place(me, START.slice(), f, 138); place(o, add(START, [-900, 500, -600]), f, 200); me.ammo = 1880; w.hot = true; w.limit = 9e9; me.thr = .8; me.grip = 1.55; me.bold = 1; me.p = { ...me.p, best: null, roll: me.p.roll.map(([v, d]) => [v, d * 1.7]), rollT: .14, gOn: 12 }; me.safe = 9e9; me.sure = 1; o.guard = 0; o.rail = { k: 'park' }; o.sunk = true; o.tracer = 1; me.skim = q => dodgeWall(w, q);      // safe: 飛んでくる弾そのものでは傷付かない。傷は sting が付ける
  const P = w.play = { beat: '', t: 0, k: 0, armor: 100, log: [], n: 0, hits: 0, view: {}, off: q => q === o && (o.sunk || o.rail?.k === 'park'), step, mind, ride, count, tight, move: id => allow(w, id), tale: 1, shelf: () => P.ring || ON_ME[P.mode] || P.mode === 'six' || P.rev?.st === 1 ? 1 : 0, cannot: id => P.beat === 'gorge' ? !TIGHT[id] : null, chase: () => mayFollow(w), track: (q, t, s) => trackIn(w, q, t, s), slide: null, tries: 0, same: 0, sm: 0, wall: 0, hurt: 0, time: 0, seen: 0, ring: null, sting: null, shots: 0, slips: 0, tally: {}, used: '', last: '', grip: 1, ...keep };
  if (at === 'wait') go(w, 'wait'); else set(w, at); return w;
}
/* 途中から。落とされた後もここから始める */
function set(w, at) {
  const P = w.play, me = w.me, o = w.foe; me.hp = 100; me.fire = 0; me.alive = true; me.crashed = false; for (const k in me.fit) me.fit[k] = 1; if (at === 'one') { place(me, add(START, mul(dirOf(HEAD), 900)), dirOf(HEAD), 140); const [f, r] = axes(me), k = ON_ME[P.killer] ? P.killer : 'fast', [a0, a1, a2] = AT[k]; P.n = P.armor < 99 ? 3 : 1; P.last = k; wake_(o); place(o, add(me.pos, add(mul(f, a0 - 150), add(mul(r, a2), [0, a1, 0]))), f, 230); go(w, 'one'); turnTo_(w, k); P.mt = -.9; }
  if (at === 'gorge') enterGorge(w); if (at === 'bend') enterGorge(w, BEND); if (at === 'joust') { const d = dirOf(122, 3); place(me, add(ARENA.q, [d[0] * 160, ARENA.top + 210, d[2] * 160]), d, 142); wake_(o); go(w, 'joust'); }
  if (at === 'last') { P.armor = Math.min(P.armor, FLOOR.last); place(me, spotOf(LAST.from, 0, LAST.y + 26), LAST.f, 128); wake_(o); place(o, add(me.pos, add(mul(LAST.f, -330), add(mul(LAST.r, 46), [0, 44, 0]))), LAST.f, 190); refill(me, 520); go(w, 'last'); turnTo_(w, 'six'); P.next = 1.0; P.slow = P.shots = P.spent = 0; P.used = ''; }
  tell(w, 'cut');
}
const wake_ = o => { o.sunk = false; o.trigger = false; o.offT = 0; tellFresh(o); }, tellFresh = o => { o.fresh = 1; };
/* 弾を満たす。n より少ない時だけ */
const refill = (me, n) => { if (me.ammo >= n) return; me.ammo = n; for (const G of me.guns) G.ammo = Math.round(n / me.guns.length); };

/* ---------- 毎ステップ ---------- */
function step(w, dt) {
  const P = w.play, me = w.me, o = w.foe; P.t += dt; if (P.beat !== 'wait' && P.beat !== 'after' && P.beat !== 'kill') P.time += dt; if (o.offT > 0 && (o.offT -= dt) <= 0) o.trigger = false; tally(w); for (const G of o.guns) G.ammo = G.g.rounds;
  me.reins = REINS[P.beat] || 5; me.edge = P.beat === 'rise' && !P.k ? 1e-6 : 1;      // 雲の壁へ向かう間は、lead が狙いも合わせる。照準の補助まで働くと、機体が無駄に傾く
  if (me.alive) { near(w, dt); for (const k in me.fit) me.fit[k] = 1; me.fire = 0; aimed(w, dt); stings(w, dt); } BEAT[P.beat]?.(w, P, me, o, dt);
}
/* 当てた数を、相手の残りへ */
function tally(w) { const P = w.play, L = w.hitLog; for (; P.seen < L.length; P.seen++) { const h = L[P.seen]; if (h.by !== 'me' || h.on !== w.foe) continue; P.hits++; const was = P.armor, fl = P.beat === 'joust' ? P.tale ? P.pass > 1 ? FLOOR.last : 25 : far(w.foe, w.me) > 640 ? 1 : 0 : P.beat === 'sign' ? P.mt < ROCK.kill ? 3 : 0 : FLOOR[P.beat] ?? 0, k = (WORTH[P.beat] || 0) * (h.zone === 'engine' || h.zone === 'pilot' ? 1.5 : 1); P.armor = Math.max(Math.min(was, fl), was - k); if (fl === 0 && P.armor < 1.2) P.armor = 0; for (const q of [86, 74, 64, 50, 40, 28, 14]) if (was > q && P.armor <= q) tell(w, 'torn', { at: q, zone: h.zone }); } }
/* 地面。まともに当たれば終わり、浅ければ機体を削って滑る */
function near(w, dt) {
  const P = w.play, me = w.me, g = groundAt(me.pos[0], me.pos[2]), h = me.pos[1] - g; P.wall = Math.max(0, P.wall - dt); if (h > 7) return; const e = 6, n = norm([groundAt(me.pos[0] - e, me.pos[2]) - groundAt(me.pos[0] + e, me.pos[2]), 2 * e, groundAt(me.pos[0], me.pos[2] - e) - groundAt(me.pos[0], me.pos[2] + e)]), into = -dot(me.f, n);
  if (P.beat === 'rise') { me.pos[1] = Math.max(me.pos[1], g + 7); return; } if (into > .60) { if (h < 3) { me.hp = 0; me.why = 'crash'; me.pos[1] = g + 3; } return; } me.pos[1] = Math.max(me.pos[1], g + 4.2); if (into > -.02) { me.f = norm(mad(me.f, n, into + .05)); me.nose = me.f; me.u = flat(me.u, me.f); } if (P.wall <= 0) { P.wall = .55; harm(w, 11 + 44 * Math.max(0, into)); me.V *= .965; tell(w, 'scrape', { pos: [me.pos[0], g + 1, me.pos[2]] }); }
}
/* 同じ所で何度も落とされた時は、3度落とされた後から傷を少しずつ軽くする */
const mercy = P => Math.max(.5, 1 - .13 * Math.max(0, P.same - 2));
function harm(w, d, why) { const me = w.me; me.hp -= d; w.play.hurt += d; if (me.hp <= 0) { me.hp = 0; me.why = me.why || why || 'blast'; } }
/* 谷では、当たる直前にだけ、壁から身をかわす。ふだんの操縦(sim.js の saveFrom)は早く引き起こしすぎて、谷を飛べない */
function dodgeWall(w, o) {
  const f = o.f, a = mul(sub(mul(o.u, o.n), mad(UP, f, -f[1])), G0 * .5); for (const t of [.3, .6, .9, 1.25, 1.7, 2.2]) { const q = add(mad(o.pos, f, o.V * t), mul(a, t * t)), g = groundAt(q[0], q[2]), room = t < .7 ? 9 : t < 1.5 ? 15 : 10; if (q[1] - g > room) continue; const e = 14, n = norm([groundAt(q[0] - e, q[2]) - groundAt(q[0] + e, q[2]), 2.2 * e, groundAt(q[0], q[2] - e) - groundAt(q[0], q[2] + e)]), d = add(n, [0, .35, 0]), l = mad(d, f, -dot(d, f)); if (len(l) < .1) return mul(flat(UP, f), Math.max(1.2, o.nAv)); return mul(norm(l), Math.max(1.4, o.nAv * (t < .7 ? 1 : t < 1.5 ? .86 : .62))); }
  return null;
}
/* 後を追わせる手助け。何も倒していない時ほど強く、D の方へ機首を向ける */
function lead(w, D, rate, dt, all) { const me = w.me, free = all ? 1 : 1 - Math.min(1, Math.hypot(me.sx, me.sy)) * .8; me.f = JUKE.turnTo(me.f, D, rate * free * dt); me.nose = me.f; me.u = flat(me.u, me.f); me.cu = flat(me.cu, me.f); }

/* 見せ場の間は、遅くなりすぎないように速さを少し足す */
const push = (me, V, dt) => { if (me.V < V) me.V += (V - me.V) * .7 * dt; };
/* 推力の効き。ふだんの F-51 は、絞っても1秒に数 m しか遅くならない。ここでは間合いを推力で合わせられるように、レバーの位置に見合う速さ(lo〜hi)へ早く寄せる */
const drive = (me, lo, hi, k, dt) => { const d = lerp(lo, hi, clamp(me.thr, 0, 1)) - me.V; me.V += d * (d < 0 ? k * 1.5 : k) * dt; };

/* 長引いて山から離れすぎた時に、少しずつ戻る向き(右 +)。相手の逃げる先と、何もしていない時の自分の向きに足す */
function homeward(me) { const dx = 250 - me.pos[0], dz = -350 - me.pos[2], L = Math.hypot(dx, dz); if (L < 8200) return 0; const f = horiz(me.f), a = (dx * f[0] + dz * f[2]) / L, s = dot([dx / L, 0, dz / L], cross(f, UP)); return a > .7 ? 0 : (s < 0 ? -1 : 1) * .34 * smooth((L - 8200) / 2600); }

/* 谷に沿わせる手助け。1.5秒後に壁へ寄りすぎる向きの時だけ、川の方へ少し回す */
function hug(w, P, me, dt) { const p1 = mad(me.pos, me.f, me.V * 1.5), q = PEAKS.near(p1, P.sp), over = Math.abs(q.d) - 88; if (over <= 0) return; const at = PEAKS.at(q.s + 40), T = add(at.p, mul(at.r, Math.sign(q.d) * 45)), D = norm([T[0] - me.pos[0], 0, T[2] - me.pos[2]]); lead(w, norm([D[0], me.f[1], D[2]]), .30 * clamp(over / 90, 0, 1), dt, 1); }

/* ---------- 狙われている間 ---------- */
/* 守りの機動と、来方ごとの定石。言葉は機動の一覧に添えてある物と同じ(멀리서 겨눌 때, 빨리 덮칠 때, 바짝 붙었을 때) */
const DODGE = { break: 1, barrel: 1, scissors: 1, spiral: 1, splits: 1, immel: 1 }, BOOK = { far: 'break', fast: 'barrel', near: 'scissors' }, ON_ME = { far: 1, fast: 1, near: 1 };
/* 今の動きで外れるか。0 当たる  1 半分  2 外れる */
const swerve = me => { if (me.move && DODGE[me.move.id] && me.move.t > .35) return 2; const s = JUKE.sway(me); return s > JUKE.DUCK[1] ? 2 : s > JUKE.DUCK[0] ? 1 : 0; };
/* 相手は傷付くほど手が早くなる。同じ所で2度落とされたら、初めの早さに戻す */
const haste = P => lerp(P.beat === 'one' ? lerp(.80, 1, clamp((P.armor - 66) / 28, 0, 1)) : .88, 1, clamp((P.same - 1) / 2, 0, 1));
/* 輪を出す。T 秒で閉じ、burst 秒撃つ。toll は当たった時の傷 */
function warn(w, shape, T, toll, burst) { const P = w.play; T *= haste(P); P.shape = shape; P.ring = { t: 0, T, toll, burst, st: 0, ok: 0 }; P.res = null; tell(w, 'ring', { o: w.foe, shape }); }
function aimed(w, dt) {
  const P = w.play, R = P.ring, me = w.me, o = w.foe; if (!R) return; R.t += dt; if (R.st) { if (R.t > R.T + R.burst + .2) { P.ring = null; P.shots++; } return; } R.ok = swerve(me); if (R.t < R.T) return;
  let lv = R.ok; const id = me.move && DODGE[me.move.id] && lv > 1 ? me.move.id : '', book = !!id && BOOK[P.shape] === id; if (id && id === P.used && !book) { lv = 0; tell(w, 'read'); } if (P.beat === 'last') { lv = P.k ? 2 : lv > 1 ? 1 : 0; if (!P.k) tell(w, 'only'); } if (lv > 1) P.used = id;
  R.st = 1; R.lv = lv; o.trigger = true; o.offT = R.burst; P.tally[P.shape + lv] = (P.tally[P.shape + lv] || 0) + 1; const L = me.trace, q = L[Math.max(0, L.length - 1 - Math.round(.55 / STEP))]; R.ghost = lv > 1 && q ? { p: q.pos, v: mul(q.f, q.V), a: mul(sub(mul(q.u, q.n), mad(UP, q.f, -q.f[1])), G0), t: .55 } : null;
  if (lv > 1) P.slips++; else P.sting = { left: 4, wait: clamp(far(o, me) / 900, .12, .6), d: R.toll * mercy(P) * (lv ? .5 : 1) / 4 }; P.res = { lv, id, book }; if (book || lv > 1 && P.shape === 'near') P.grip -= book ? .5 : .2; tell(w, 'shot', { o, lv, id, book });
}
/* 当たった弾。撃ち始めから、弾の届く時間だけ遅れて、4つに分けて来る */
function stings(w, dt) {
  const P = w.play, S = P.sting, me = w.me; if (!S) return; if ((S.wait -= dt) > 0) return; S.wait = .11; S.left--; const h = me.p.hull.body, r = cross(me.nose, me.u), z = ['wingL', 'body', 'wingR', 'tail'][w.rnd() * 4 | 0], s = z === 'wingL' ? -1 : z === 'wingR' ? 1 : 0, at = [z === 'tail' ? h[0] + 1 : lerp(h[0], h[1], .30 + .3 * w.rnd()), h[2] + (w.rnd() - .3) * h[3], s ? s * (1.4 + 3.2 * w.rnd()) : (w.rnd() - .5) * h[4]];
  me.took[z] = (me.took[z] || 0) + 1; me.hitBy = { by: w.foe, how: 'gun', t: w.t }; harm(w, S.d); w.fx.push({ k: 'hit', pos: add(me.pos, add(mul(me.nose, at[0]), add(mul(me.u, at[1]), mul(r, at[2])))), on: me, by: w.foe, he: 1.1, zone: z, at }); if (S.left <= 0) P.sting = null;
}
/* 相手の機首を向ける先。外れると決まった弾は、避けずに飛んでいた時に居たはずの所へ */
function aimPoint(w, o) {
  const P = w.play, me = w.me, R = P.ring, G = R?.st ? R.ghost : null; if (!G) { const s = aimAt(o, me, .05); return s.a; }
  G.t += STEP; const d = len(sub(me.pos, o.pos)), T = G.t + d / 900, q = add(add(G.p, mul(G.v, T)), mul(G.a, T * T / 2)); return norm(sub(q, o.pos));
}
/* 機動の釦。雲の上と、正面の1騎打ちでは、ふつうの機動がそのまま使える。横転と시저스だけは、すぐ撃ち返せるように短くまとめた形。谷では狭いので3つだけ */
const TIGHT = { break: 1.35, barrel: 1.7, scissors: 3.1 };
function allow(w, id) { const P = w.play, b = P.beat; if (b === 'one' || b === 'joust' || b === 'last') { const T = { barrel: 2.2, scissors: 3.0 }[id]; if (!T) return true; startTight(w, id, T); return false; } if (b === 'gorge') { if (TIGHT[id]) startTight(w, id); else tell(w, 'narrow'); } return false; }
function startTight(w, id, T = TIGHT[id]) { const P = w.play, me = w.me, side = id === 'scissors' || Math.abs(P.d || 0) < 26 ? Math.sign(me.sx) || (w.rnd() < .5 ? -1 : 1) : -Math.sign(P.d); me.move = { id, tight: T, play: P, t: 0, st: 0, s: 0, side, on: w.foe, held: { x: me.sx, y: me.sy }, h0: horiz(me.f), r0: cross(horiz(me.f), UP), a: 0 }; me.hold = 0; tell(w, 'tight', { id }); }
/* 谷の中の機動(moves.js の flyMove から)。終われば null。壁に寄りすぎた時は dodgeWall が代わる */
function tight(o, m, dt) {
  m.t += dt; const T = m.tight, f = o.f, r = cross(horiz(f), UP), yp = mad(UP, f, -f[1]), k = m.t / T, P = m.play, lift = clamp((P?.beat === 'gorge' ? (92 - P.high) / 300 : .05) - f[1] * 1.6, -.45, .5); if (k >= 1) return null;
  if (m.id === 'barrel') { m.a += 2 * PI / T * dt; const e1 = flat(UP, f), e2 = cross(f, e1), u = add(mul(e1, Math.cos(m.a)), mul(e2, Math.sin(m.a) * m.side)); return { L: add(mul(u, 2.6), mul(yp, .5)), top: u, thr: .6 }; }
  if (m.id === 'break') { const s = k < .52 ? 1 : -1; return { L: bend(o, add(mul(r, m.side * s), [0, lift, 0]), o.nAv * .95), thr: .5 }; }
  const s = m.t < .55 ? 1 : ((m.t - .55) / .72 | 0) % 2 ? 1 : -1; return { L: bend(o, add(mul(r, m.side * s), [0, lift, 0]), o.nAv * .92), thr: .05 };
}
/* 따라가기 が効くか。相手が前にいる間だけ。後ろに回られている間は、付けたままでも何もしない(追って上を向くと、避ける役にも立たない)。前へ抜けたら、また追い始める */
function mayFollow(w) { const P = w.play, o = w.foe, b = P.beat; return !P.off(o) && (b === 'one' || b === 'dive' || b === 'gorge' || b === 'joust' || b === 'last' || b === 'sign' && o.rail?.k !== 'soar') && !w.me.rail && rel(w.me, o)[0] > 8; }

/* 谷での 따라가기。相手が川の曲がりの先にいる間は、川に沿って飛び、見通せる所へ来たら照準を合わせに行く。ふつうに追うと、角を近道して壁へ向かう */
function trackIn(w, o, t, s) { const P = w.play; if (P.beat !== 'gorge') return null; const at = PEAKS.at(P.sp + 165), [u, h] = line(P.sp + 165), D = norm(sub(add(at.p, add(mul(at.r, u * .7), [0, h * .85 + 12, 0])), o.pos)), k = smooth((.46 - between(s.a, D)) / .22) * smooth((.62 - s.off) / .2); return k > .01 ? norm(add(mul(D, 1 - k), mul(s.a, k))) : D; }

const BEAT = {
  wait(w, P, me) { me.pos[1] += (START[1] - me.pos[1]) * .002; },
  /* 太陽の側から撃ち下ろして、すぐ脇を抜ける */
  in(w, P, me, o, dt) {
    if (P.k === 0 && P.t > 3.1) { P.k = 1; wake_(o); const [f, r] = axes(me); place(o, add(me.pos, add(mul(f, -1050), add(mul(r, 230), [0, 470, 0]))), mul(f, 1), 300); o.rail = { k: 'by', t: 0, K: [[0, [-1050, 470, 230]], [.95, [-420, 190, 100]], [1.55, [-60, 30, 26]], [1.75, [40, 14, 15]], [2.25, [160, 18, -6]], [3.0, [200, 24, -24]], [3.9, [225, 26, -34]]] }; tell(w, 'come', { o }); }
    if (P.k === 1 && o.rail.t > .35 && o.rail.t < 1.45) o.trigger = true; else o.trigger = false; if (P.k === 1 && o.rail.t > 1.58) { P.k = 2; tell(w, 'by', { o, near: 1 }); } if (P.k === 2 && o.rail.t > 2.9) { go(w, 'one'); turnTo_(w, 'past'); } void dt;
  },
  one(w, P, me, o, dt) {
    drive(me, 106, 172, .30, dt); push(me, 100, dt); const x = rel(me, o)[0]; if (me.move && x > 60 && P.ft > .25 && P.mode === 'past' && (me.move.id === 'scissors' || me.move.id === 'spiral' || me.move.id === 'break')) endMove(w, me, o, 'done');
    if (!me.move && x < 8) { const f = spin(horiz(me.f), UP, -homeward(me)); lead(w, norm([f[0], clamp((1800 - me.pos[1]) / 1500, -.20, .16), f[2]]), .22, dt); }      // 相手が後ろにいて、何もしていない間は、ゆっくり水平に戻る
    if (P.armor <= FLOOR.one && !ON_ME[P.mode] && P.mode !== 'hook' && x > 40) { P.ring = null; go(w, 'dive'); turnTo_(w, 'sink'); }
  },
  dive(w, P, me, o, dt) {
    lead(w, norm(sub(add(o.pos, [0, -30, 0]), me.pos)), P.t < 1 ? .25 : .75, dt); if (me.move && P.t > .8) endMove(w, me, o, 'done'); P.k = PEAKS.inSea(me.pos) > .5 || P.t > 4.6 ? P.k + dt : 0; if (P.k > .55) enterGorge(w);
  },
  gorge(w, P, me, o, dt) {
    const q = PEAKS.near(me.pos, P.sp); P.sp = q.s; P.d = q.d; P.high = me.pos[1] - q.y; if (P.slide) slide(w, P, me, dt); else if (P.sm > SLIDE.from && !P.slid) { P.slid = 1; P.slide = { t: 0, hit: 0 }; o.trigger = true; o.offT = .7; tell(w, 'slide'); }
    drive(me, 116, 184, .42, dt); if (!me.move) hug(w, P, me, dt); if (P.high > 520) lead(w, norm(sub(add(o.pos, [0, -60, 0]), me.pos)), .8, dt);      // 谷から出てしまったら、引き戻す
    if (!me.move && rel(me, o)[0] < 8) lead(w, norm([me.f[0], clamp((95 - P.high) / 220, -.35, .22), me.f[2]]), .5, dt);      // 後ろに回られている間も、谷の底から離れすぎないように、高さだけ手助けする
    if (q.s > BEND && !P.save) P.save = P.armor; if (!P.rev && q.s > (P.revAt || REV) && q.s < 5800) { const hard = P.revAt ? 1 : 0; P.rev = { st: 0, t: 0, side: P.d > 0 ? -1 : 1, hard, max: hard ? 2 : 4, end: hard ? 6450 : 5650 }; } if (q.s > PASS_S - 260) go(w, 'rise');
  },
  /* 峠を越え、雲を突き抜けて太陽の中へ */
  rise(w, P, me, o, dt) {
    if (me.move) endMove(w, me, o, 'done'); P.ring = P.sting = null; o.trigger = false;
    if (P.k === 0) { const q = PEAKS.near(me.pos, P.sp), T = PEAKS.at(q.s + 330); P.sp = q.s; P.d = q.d; P.high = me.pos[1] - q.y; drive(me, 120, 182, .42, dt); const R = norm([T.p[0] - me.pos[0], (q.s < PASS_S ? 862 : 852) - me.pos[1], T.p[2] - me.pos[2]]), g = groundAt(me.pos[0], me.pos[2]); lead(w, me.pos[1] - g < 60 ? R : norm(add(mul(R, .3), mul(aimAt(me, o, 0).a, .7))), P.t < .8 ? .5 : .9, dt, P.t > 2.6 ? 1 : 0); P.fog = PEAKS.inSea(me.pos) > .5 ? (P.fog || 0) + dt : 0; if (P.fog > .5) aloft(w); else if (P.t > 9) { tell(w, 'white'); if (P.t > 9.4) aloft(w); } return; }
    const d = norm(sub(o.pos, me.pos)), k = smooth((me.pos[1] - ARENA.top - 50) / 170), D = norm(add(mul(dirOf(123, lerp(26, 12, k)), 1 - .5 * k), mul(d, .5 * k))); lead(w, D, .8, dt, 1); push(me, 138, dt); if (o.rail.faced) { P.cont = 1; go(w, 'joust'); }
  },
  /* 1度のすれ違いで2回撃ってくる。1回目は遠くから。避けて、すぐ狙い直す。2回目の輪は、閉じる前にこちらの弾を当てれば破れる(先に当てた方が勝つ) */
  joust(w, P, me, o, dt) {
    if (P.k === 0) { const cont = P.cont; P.cont = 0; P.k = 1; P.v = 0; P.pass = (P.pass || 0) + 1; const first = P.pass === 1; if (first) P.armor0 = P.armor = Math.min(P.armor, 46); if (!cont) { wake_(o); place(o, add(me.pos, add(mul(SUNWARD, 2450), [0, 40, 0])), mul(SUNWARD, -1), 205); } o.rail = { k: 'joust', ph: w.rnd() * 6, a: o.rail?.a, w: o.rail?.w }; P.t = 0; P.used = ''; tell(w, 'joust', { o, first, cont }); refill(me, 520); }
    if (!me.rail) drive(me, 116, 168, .25, dt); const d = sub(o.pos, me.pos), x = dot(d, me.f), D = len(d); if (P.k === 1 && !me.rail && P.t < 1.6) lead(w, norm(d), .55, dt); if (!P.tale && P.armor <= 0) return burst(w); if (P.tale && P.armor <= FLOOR.last && !P.spent) { P.spent = 1; P.ring = P.sting = null; o.trigger = false; tell(w, 'spent', { o }); }
    if (!P.spent && P.k === 1 && !P.ring && P.v === 0 && D < 1760) { P.v = 1; warn(w, 'head', P.pass > 1 ? 1.0 : 1.2, 36, .55); } if (!P.spent && P.k === 1 && !P.ring && P.v === 1 && D < 880) { P.v = 2; P.h2 = P.hits; warn(w, 'duel', .80, 36, .5); } if (P.ring && !P.ring.st && P.ring.t > .1 && P.shape === 'duel' && P.hits > P.h2 + 4) { P.ring = null; tell(w, 'broke', { o }); }
    if (P.k === 1 && (x < 0 || D < 40)) { P.k = 2; P.at = P.t; o.trigger = false; tell(w, 'by', { o, near: D < 60 }); P.side = dot(d, cross(horiz(me.f), UP)) > 0 ? 1 : -1; runOut(w); } if (P.k !== 2) return; const u = P.t - P.at;
    if (u > .30 && !me.rail) { const c = me.cmd || {}, L_ = P.spent ? lineOf(me) : d, off = between(horiz(me.f), horiz(L_)); P.idle = Math.hypot(c.x || 0, c.y || 0) > .15 ? 0 : (P.idle || 0) + dt; if (P.wheel && P.spent && off < .9) lead(w, norm(add(horiz(L_), [0, clamp((LAST.y + 26 - me.pos[1]) / 460, -.12, .12), 0])), .34, dt); if (!P.wheel || off > (P.spent ? .9 : .35) && P.idle > .25) { P.side = P.wheel ? Math.sign(dot(L_, cross(horiz(me.f), UP))) || 1 : P.side; P.wheel = 1; P.idle = 0; me.rail = { k: 'wheel', t: 0, s: P.side, line: P.spent ? 1 : 0, w: 0 }; } }      // 手で動かして止めた後も、離せばまた回す
    if (!P.spent) { if (o.rail.faced || u > 11) { P.k = 0; P.cont = 1; P.wheel = 0; } return; }
    /* 仕留めきった後。相手が回り込んで後ろに付いたら、最後の1合へ。山から離れすぎていたら、そこだけは白くして 능선 へ移す */
    const q = rel(me, o), [s, e] = sd(me.pos); if (o.rail.faced && !me.rail && q[0] < -120 && q[0] > -390 && Math.abs(q[2]) < 190 || u > 12) { if (s < -4200 || s > -650 || Math.abs(e) > 900 || u > 12) { tell(w, 'white'); if (P.gone_ = (P.gone_ || 0) + dt, P.gone_ > .4) { me.rail = null; set(w, 'last'); } return; } onSix(w); }
  },
  /* 능선 のわき。進みすぎないように、2機と弾をまとめて少しずつ引き戻す(雲も山も遠いので、目には分からない) */
  last(w, P, me, o, dt) {
    drive(me, 80, 140, .55, dt); const [s, d] = sd(me.pos), k = clamp((LAST.wait - s) / 700, (P.k ? .45 : .22) * (1 - smooth((s - LAST.wait) / 320)), 1); if (k < 1) haul(w, -(1 - k) * me.V * dt); if (!me.move) lead(w, norm(add(LAST.f, add(mul(LAST.r, clamp(-d / 700, -.3, .3)), [0, clamp((LAST.y - me.pos[1]) / 460, -.16, .16), 0]))), .36, dt);
    if (P.k) { if (o.rail.k !== 'by') { go(w, 'sign'); turnTo_(w, 'sign'); } return; } P.slow = me.thr < .17 ? P.slow + dt : 0; if (P.slow < .26 || P.t < .9) return;
    P.k = 1; P.ring = P.sting = null; o.trigger = false; if (me.move) endMove(w, me, o, 'done'); const q = rel(me, o); o.rail = { k: 'by', a: o.rail.a, t: 0, K: [[0, q], [.70, [q[0] * .52, lerp(q[1], 13, .7), q[2] * .5 + 3]], [1.25, [-26, 13.5, 7]], [1.62, [14, 13, 6]], [2.3, [40, 9.5, 3]], [3.1, [49, 6, 1]], [3.5, [50, 4.6, 0]]] }; tell(w, 'over', { o });
  },
  /* 撃たなければ、しばらく前を飛んだ後、左の上へ離れ、大きく回って、また後ろに付く */
  sign(w, P, me, o, dt) {
    drive(me, 88, 142, .45, dt); const [s, e] = sd(me.pos), k = clamp((LAST.end - s) / 260, .10 * (1 - smooth((s - LAST.end) / 160)), 1); if (k < 1) haul(w, -(1 - k) * me.V * dt); if (!me.move) lead(w, o.rail.k === 'soar' ? norm(add(LAST.f, add(mul(LAST.r, clamp(-e / 700, -.3, .3)), [0, clamp((LAST.y - me.pos[1]) / 460, -.16, .16), 0]))) : norm(sub(add(o.pos, [0, -2, 0]), me.pos)), .30, dt); if (P.armor <= 0) return felled(w); if (P.t > ROCK.stay && o.rail.k !== 'soar') o.rail = { k: 'soar', a: o.rail.a, w: o.rail.w, t: 0, d: norm(add(LAST.f, add(mul(LAST.r, -.42), [0, .62, 0]))), v: me.V + 135, away: 1.5, up: norm(add(mul(LAST.r, -1), [0, .55, 0])), q: 1.7, hunt: 1 }; const q = rel(me, o); if (o.rail.faced && q[0] < -120 && q[0] > -390 && Math.abs(q[2]) < 190) onSix(w);
  },
  fall(w, P, me, o) { me.fire = 0; if (P.t > 6 && !P.gone && o.sunk) P.gone = P.t; },
  kill(w, P, me, o, dt) { void o; if (P.t < 3) lead(w, dirOf(124, 5), .25, dt); if (P.t > 8.5) go(w, 'after'); if (me.V < 130) me.V += 12 * dt; },
  after(w, P, me, o, dt) { lead(w, dirOf(124, 1.5), .2, dt); if (me.V < 128) me.V += 12 * dt; }
};
/* 雲の中で、2機を ARENA へ。相手はもう雲の上へ抜けて、太陽の方へ離れていくところ */
function aloft(w) {
  const P = w.play, me = w.me, o = w.foe, V = Math.max(me.V, 146); place(me, [ARENA.q[0], ARENA.top - 66, ARENA.q[2]], dirOf(122, 26), V); wake_(o); place(o, add(me.pos, mul(dirOf(119, 21), 640)), dirOf(121, 15), 470); o.rail = { k: 'soar', t: 0, d: dirOf(122, 4), v: 505, away: 2.6, up: dirOf(122 + 84, 13), q: 1.5 }; for (let i = w.shots.length - 1; i >= 0; i--) w.shots.splice(i, 1); P.k = 1; P.fog = 0; tell(w, 'enter', { up: 1 });
}
/* すれ違った後の相手。走り抜けてから、弧を描いて向き直る。戦いの場所が 능선 から離れていかないよう、走り抜ける向きを少し home へ寄せる */
function runOut(w) { const P = w.play, o = w.foe, f = horiz(o.f), H = sub(ARENA.home, o.pos), L = Math.hypot(H[0], H[2]) || 1, k = clamp((L - 500) / 1600, 0, .9), D = norm(add(mul(f, 1), [H[0] / L * k, clamp((ARENA.home[1] + 60 - o.pos[1]) / 900, -.10, .22), H[2] / L * k])), r = cross(f, UP), s = P.spent ? Math.sign(dot(LAST.f, cross(horiz(w.me.f), UP))) || 1 : w.rnd() < .5 ? -1 : 1; o.rail = { k: 'soar', a: o.rail.a, w: 0, t: 0, d: D, v: P.spent ? 330 : 470, away: P.spent ? 1.2 : 3.2, up: norm(add(mul(r, s), [0, .20, 0])), q: P.spent ? 1.6 : 1.5, hunt: P.spent ? 1 : 0 }; P.wheel = 0; }
/* 後ろに付いた相手と、最後の1合を始める。位置は動かさない */
function onSix(w) { const P = w.play, me = w.me; P.armor = Math.min(P.armor, FLOOR.last); me.rail = null; refill(me, 520); go(w, 'last'); turnTo_(w, 'six'); P.next = 1.2; P.slow = P.shots = P.spent = P.gone_ = 0; P.used = ''; }
/* 2機と弾を、道に沿って d だけずらす。間合いは変わらない */
function haul(w, d) { const D = mul(LAST.f, d); for (const o of w.all) o.pos = add(o.pos, D); for (const b of w.shots) b.pos = add(b.pos, D); }
/* 翼を傾ける合図。from 秒から、1回 one 秒で、左右に n 度。kill 秒より前は、当てても落ちない。stay 秒まで水平に飛ぶ */
const ROCK = { from: .55, one: 1.12, n: 2, kill: 2.6, stay: 7.6 }, rock = t => { const u = (t - ROCK.from) / ROCK.one; return u < 0 || u > ROCK.n ? 0 : -.80 * Math.sin(u * 2 * PI) * Math.min(1, u * 5, (ROCK.n - u) * 5); };
function felled(w) {
  const P = w.play, o = w.foe, me = w.me; for (let i = w.shots.length - 1; i >= 0; i--) if (w.shots[i].by === o) w.shots.splice(i, 1); P.ring = P.sting = null; if (me.move) endMove(w, me, o, 'done'); o.trigger = false; P.win = P.time; P.roll = rock(P.mt); const X = spotOf(...LAST.over), L = len(sub(X, o.pos)), F = norm([Math.sin(262 * D2), -.115, -Math.cos(262 * D2)]);
  o.rail = { k: 'fall', a: o.rail.a, t: 0, T: clamp(L / 156, 5.4, 8.4), p: o.pos, v: mul(o.f, o.V), X, F, r: P.roll }; me.rail = { k: 'calm', a: [0, 0, 0], y: me.pos[1] }; go(w, 'fall'); tell(w, 'felled', { o });
}
function burst(w) { const P = w.play, o = w.foe, me = w.me; for (let i = w.shots.length - 1; i >= 0; i--) if (w.shots[i].by === o) w.shots.splice(i, 1); P.ring = P.sting = null; if (me.move) endMove(w, me, o, 'done'); o.trigger = false; o.hp = 0; o.alive = false; o.why = 'blast'; o.hitBy = { by: me, how: 'gun', t: w.t }; P.win = P.time; P.kpos = o.pos; P.kvel = mul(o.f, o.V); go(w, 'kill'); tell(w, 'kill', { o }); }
function enterGorge(w, s0 = 260) {
  const P = w.play, me = w.me, o = w.foe, late = s0 > 1000, q = PEAKS.at(s0); P.ring = P.sting = P.rev = null; P.revAt = 0; P.used = ''; P.fooled = 0; me.move = null; place(me, add(q.p, [0, late ? 120 : 520, 0]), norm(add(q.f, [0, late ? 0 : -.20, 0])), Math.max(162, Math.min(me.V, 185))); wake_(o); refill(me, 1880); P.sm = s0 + (late ? 220 : 300); P.sp = s0; P.slid = late ? 1 : 0; P.slide = null; P.gap = 300; o.rail = { k: 'road', j: 0, jt: 0 }; const m = PEAKS.at(P.sm), [mu, mh] = line(P.sm); place(o, add(m.p, add(mul(m.r, mu), [0, mh, 0])), m.f, 180); if (me.hp < 100) me.hp = Math.min(100, me.hp + 40); go(w, 'gorge'); tell(w, 'enter');
}

/* ---------- 雪崩 ---------- */
/* 左の斜面から落ちてくる。t 秒後の先頭の、川の中心からの横位置と、雲の高さ */
const FRONT = t => { const x = lerp(-300, 60, clamp((t - .5) / 3.4, 0, 1) ** 1.35); return { x, top: 60 + 95 * smooth((t - .8) / 2.6) }; };
function slide(w, P, me, dt) { const L = P.slide; L.t += dt; if (L.t > 11) { P.slide = null; return; } const F = FRONT(L.t), on = Math.abs(P.sp - SLIDE.s) < 185 && L.t > .8 && P.d < F.x && P.high < F.top; if (on) { if (!L.hit) tell(w, 'powder'); L.hit += dt; harm(w, 34 * dt); me.V -= 22 * dt; } else L.hit = Math.max(0, L.hit - dt * .5); }

/* ---------- 相手の飛び方 ---------- */
/* 次の来方。初めの3回は易しい順。その後は、続けて同じ物が来ないように選ぶ */
function pick(w) { const P = w.play, L = ['fast', 'far', 'near'], k = P.n < 3 ? L[P.n] : L.filter(q => q !== P.last)[w.rnd() * 2 | 0]; P.last = k; return k; }
const AT = { far: [-860, 190, 170], fast: [-600, 225, 240], near: [-430, 90, 110] };      // 後ろへ置く場所 [前, 上, 右]
function turnTo_(w, m, more) {
  const P = w.play, o = w.foe; P.mode = m; P.mt = 0; P.dealt = P.armor; o.rail = { k: 'free', a: o.rail?.a }; if (ON_ME[m]) { P.shots = 0; P.next = 0; P.shape = m; P.grip = 1; P.fooled = 0; P.res = null; refill(w.me, 420); tell(w, 'run', { o, shape: m }); }
  if (m === 'past') { P.ft = 0; P.by = 0; P.way = w.rnd() < .5 ? -1 : 1; P.dance = P.fooled || P.n < 1 ? '' : P.brk && w.rnd() < .38 ? w.rnd() < .5 ? 'roll' : 'turn' : 'brake'; P.at = 1.5 + w.rnd() * .9; } if (m === 'hook') { P.side = w.rnd() < .5 ? -1 : 1; P.fooled = 0; } if (m === 'brake') { P.brk = 1; tell(w, 'brake', { o }); } Object.assign(P, more);
}
function mind(w, o) { return { L: UP, thr: 1, fire: !!o.trigger }; }
/* すれ違いざまに、機体どうしが重ならないように */
const apart = (o, me, d0) => { const D = sub(o.pos, me.pos), d = len(D); if (d < d0) o.pos = add(o.pos, mul(d > .1 ? mul(D, 1 / d) : UP, d0 - d)); };
function ride(o, w, dt) {
  const R = o.rail, P = w.play, me = w.me; o.thr = 1; if (R.k === 'park') { o.sunk = true; return; } if (R.k === 'by') { if (slip(o, w, dt) && P.beat === 'last') o.rail = { k: 'free', a: R.a }; return; } if (R.k === 'road') return road(o, w, dt); if (R.k === 'joust') return charge(o, w, dt); if (R.k === 'fall') return sink(o, w, dt); if (R.k === 'calm') return calmly(o, w, dt); if (R.k === 'soar') return soar(o, w, dt); if (R.k === 'wheel') return wheel(o, w, dt); if (R.fly) return R.fly(o, w, dt); P.mt += dt; const [f, r] = axes(me), [x, y, z] = rel(me, o), d = far(o, me), t = P.mt, low = PEAKS.SEA.base + PEAKS.SEA.amp + 150; void y;
  if (P.mode === 'hook') {                    // 上へ回り込んで見えなくなり、後ろの上から出てくる。傷付くほど、戻ってくるのが早い
    const a = t < 1.1 ? add(mul(f, 1), add(mul(r, .95 * P.side), [0, .55, 0])) : sub(add(me.pos, add(mul(f, -700), add(mul(r, 420 * P.side), [0, 260, 0]))), o.pos); steer(o, norm(a), 1.7, t < 1.1 ? me.V + 95 : 330, dt); const hid = !P.view.sees?.(o);
    if (t > lerp(1.5, 2.1, clamp((P.armor - 64) / 36, 0, 1)) && hid || t > 4.5) { const k = pick(w), [a0, a1, a2] = AT[k]; P.n++; place(o, add(me.pos, add(mul(f, a0), add(mul(r, a2 * P.side), [0, a1, 0]))), norm(add(f, add(mul(r, -a2 / -a0 * P.side), [0, -a1 / -a0, 0]))), me.V + 120); o.rail.a = null; tellFresh(o); turnTo_(w, k); } return;
  }
  if (ON_ME[P.mode]) {                        // 後ろから
    const s = aimPoint(w, o), aim = norm(add(s, mul(cross(s, UP), Math.sin(w.t * 2.7) * .004))), m = P.mode, base = m === 'far' ? 760 : m === 'near' ? 232 : 0;
    if (m === 'fast') { const by = d < 215 || P.shots; steer(o, by ? norm(add(f, mul(add(mul(r, z > 0 ? 1 : -1), [0, .55, 0]), clamp(34 / Math.max(d, 40), 0, .42)))) : aim, 1.8, Math.min(me.V + 150, 330), dt); if (!P.ring && !P.shots && t > .25) warn(w, 'fast', 1.15, 42, .55); }
    else { steer(o, aim, m === 'near' ? 2.0 : 1.5, me.V + clamp((-x - base) * .55, -55, 110), dt); if (!P.ring && t > .3 && t > P.next) { const n = P.shots, last = m === 'far' ? n > 1 : n > 2; if (!last) { warn(w, m, m === 'far' ? n ? .95 : 1.15 : [1.15, 1.0, .9][n], m === 'far' ? 36 : 27, m === 'far' ? .32 : .42); P.next = t + 99; } } if (P.ring) P.next = t + .32; }
    if (d < 900) o.nose = aim; if (m === 'near') P.grip -= dt * (Math.max(0, JUKE.sway(me) - .3) * .30 + (me.move && DODGE[me.move.id] ? me.move.id === 'scissors' ? .30 : .10 : 0) + (me.thr < .3 ? .14 : 0));
    if (P.ring) return; const out = m === 'fast' ? x > 6 || t > 7 : m === 'far' ? P.shots > 1 || P.res?.book : P.grip <= 0 || P.shots > 2; if (!out) return; o.trigger = false; const book = !!P.res?.book || m === 'near' && P.grip <= 0;
    if (m === 'far' && !book) { turnTo_(w, 'fast'); P.next = 0; return; } P.fooled = book ? 1 : 0; turnTo_(w, 'past'); return;
  }
  if (P.mode === 'past') {                    // 前へ抜けた後。1秒ほど鋭く切り返しては、少しの間まっすぐ飛ぶ。まっすぐの間が狙い目。定石で外した後(fooled)は、しばらく勢いを殺される。ft: 前に出てからの秒
    if (x > 40) P.ft += dt; if (!P.by && x > 2) { P.by = 1; if (P.n) tell(w, 'by', { o, near: d < 90, fooled: P.fooled }); } const F = P.fooled && P.ft < 4.0, cut = P.dealt - P.armor, T = P.fooled ? 6.6 : P.n ? 5.2 : 4.4, gap = F ? 104 : 168 + 34 * Math.sin(t * .9), V = x < gap * .72 && P.ft < 1.4 ? me.V + clamp((gap - x) * .6, 30, x < 0 ? 140 : 105) : lerp(F ? 130 : 154, me.V, .55) + clamp((gap - d) * .42, -24, 44), A = F ? .15 : .34 + Math.min(P.n, 4) * .025, jt = P.ft / 1.95, u = P.ft - P.at, turn = P.dance === 'turn' && u > 0 && u < 3.2 ? P.way * (u < 1.7 ? .62 : -.62) : 0, sw = turn || (jt % 1 < .54 ? A * P.way * ((jt | 0) % 2 ? -1 : 1) : 0), h = clamp((Math.max(low, me.pos[1] - 26 - Math.min(P.ft * 9, 30)) - o.pos[1]) / 210, -.30, .34), roll = P.dance === 'roll' && u > 0 && u < 1.05 ? u / 1.05 * 2 * PI * P.way : 0;
    steer(o, norm(add(mul(f, 1), add(mul(r, sw + homeward(me) - clamp(z / 430, -.5, .5)), [0, h + .08 * Math.sin(t * 1.9) + (roll ? -.34 * Math.sin(roll * P.way) : 0), 0]))), 1.2, V, dt, roll); apart(o, me, 17);
    if (P.dance === 'brake' && u > 0 && x > 50 && x < 270 && Math.abs(z) < x * .55) return void turnTo_(w, 'brake', { side: P.way }); if (P.ft > T || cut > (P.fooled ? 13 : 9) || t > 4.2 && x < 0 || t > 11) turnTo_(w, 'hook'); return;
  }
  if (P.mode === 'brake') {                   // 急に止まる。そのまま追えば行き過ぎて、後ろを取られる
    const D = norm(add(mul(f, 1), add(mul(r, .10 * P.side - clamp(z / 500, -.3, .3)), [0, t < .9 ? .36 : t < 1.8 ? .06 : -.02, 0]))); steer(o, D, 1.4, t < 2.8 ? 88 : 150, dt); apart(o, me, 17); if (x < -14) { tell(w, 'by', { o, near: d < 70 }); turnTo_(w, 'near'); P.next = .5; P.last = 'near'; return; } if (t > 3.0) { P.fooled = 1; turnTo_(w, 'past'); tell(w, 'missed', { o }); } return;
  }
  if (P.mode === 'six') {                     // 真後ろに張り付く。どう避けても付いてくる
    const s = aimPoint(w, o), aim = norm(add(s, mul(cross(s, UP), Math.sin(w.t * 2.7) * .004))); steer(o, aim, 2.2, me.V + clamp((-x - 205) * .6, -50, 110), dt); if (d < 900) o.nose = aim; if (!P.ring && t > P.next && -x < 330) { warn(w, 'near', P.shots ? 1.15 : 1.5, 27, .42); P.next = t + 99; } if (P.ring) P.next = t + .62; return;
  }
  if (P.mode === 'sign') {                    // 前へ出て、水平に戻り、翼を左右に2度
    const [, q] = sd(o.pos), up = t > ROCK.stay ? smooth((t - ROCK.stay) / 1.2) : 0; steer(o, norm(add(LAST.f, add(mul(LAST.r, clamp(-q / 520, -.10, .10) - .5 * up), [0, clamp((me.pos[1] + 4.2 - o.pos[1]) / 160, -.14, .12) + .5 * up, 0]))), .8, me.V + clamp(((up ? 420 : 50) - x) * .8, -45, 90), dt, rock(t)); return;
  }
  if (P.mode === 'sink') { const D = norm(add(mul(f, 1), add(mul(r, .12 * Math.sin(t * 1.4)), [0, t < .8 ? .12 : -.62, 0]))); steer(o, D, 1.3, me.V + clamp((330 - d) * .3, -20, 70), dt, t < .9 ? t / .9 * PI : t < 1.7 ? PI * (1 - (t - .9) / .8) : 0); if (o.pos[1] < 760) o.pos[1] = 760; }
}
/* 谷の道。前もって決めた [道のり, 川の中心からの横のずれ, 川からの高さ]。撃たれれば、小さく切り返す */
const LINE = [[0, 0, 330], [700, 8, 240], [1000, -20, 130], [1350, 34, 84], [1700, -30, 70], [2050, -18, 64], [2450, -12, 60], [2800, 30, 84], [3150, 20, 92], [3560, 62, 120], [3950, 10, 84], [4300, -28, 60], [4650, -30, 62], [5000, -24, 64], [5350, 32, 92], [5700, 38, 70], [6050, -22, 62], [6400, -16, 64], [6800, -8, 72], [7150, -6, 88], [PASS_S, 0, 98], [7740, 0, 112], [8050, 0, 172], [8350, 0, 240], [8650, 0, 290], [8840, 0, 300]];      // 切り返しと、まっすぐ飛ぶ所を交互に
const line = s => { let i = 0; while (i < LINE.length - 2 && s > LINE[i + 1][0]) i++; const q = curve(LINE.map(([a, u, h]) => [a, [0, h, u]]), s); return [q[2], q[1]]; };
function road(o, w, dt) {
  const P = w.play, R = o.rail, me = w.me, V = P.rev; if (V && V.st < 3 && P.beat === 'gorge') return over(o, w, dt, V); const gap = P.sm - (P.sp ?? 0), rest = clamp((P.sm - 700) / 500, 0, 1), want = P.gap = lerp(270, 178 + 34 * Math.sin(P.sm / 520), rest), Vf = P.beat === 'rise' ? 215 : clamp(lerp(160, me.V * clamp(dot(me.f, PEAKS.at(P.sp ?? 0).f), .5, 1), .62) + (want - gap) * .30, 96, 240) * (R.wait > 0 ? .86 : 1); if (R.wait > 0) R.wait -= dt; R.v = (R.v ?? 170) + clamp(Vf - (R.v ?? 170), -75 * dt, 55 * dt); P.sm += R.v * dt; R.jt -= dt; const hot = P.hits > (R.h || 0); R.h = P.hits; if (hot && R.jt <= 0) { R.jt = 1.25; R.jw = w.rnd() < .5 ? -1 : 1; }
  R.j = (R.j || 0) + ((R.jt > .35 ? (R.jw || 0) * 24 : 0) - (R.j || 0)) * Math.min(1, dt * 3.0); const q = PEAKS.at(P.sm), [u, h] = line(P.sm), T = add(q.p, add(mul(q.r, u + R.j), [0, h, 0])); along(o, T, dt, 'road'); if (P.beat === 'rise' && P.sm > 8650) o.rail = { k: 'park' };
}
/* 決めた点を通す。向きは動いた方へ、少し遅れて。道の決め方が替わった時(key)は、その時のずれを1秒ほどかけて消す */
function along(o, T, dt, key, lift = 0) { const R = o.rail; if (R.key !== key) { if (R.key) R.off = sub(add(o.pos, mul(o.f, o.V * dt)), T); R.key = key; } if (R.off) { T = add(T, R.off); R.off = len(R.off) < .3 ? null : mul(R.off, Math.exp(-dt * 1.7)); } const g = groundAt(T[0], T[2]) + 24; if (T[1] < g) T[1] = g; const f0 = o.f, v = sub(T, o.pos), l = len(v), D = l > .05 ? mul(v, 1 / l) : o.f, f1 = JUKE.turnTo(o.f, lift ? norm(add(D, [0, lift, 0])) : D, 3.2 * dt); o.V = l / Math.max(dt, 1e-4); lean(o, f0, f1, dt); o.pos = T; o.ground = g - 24; }
/* 谷で頭の上を越え、後ろへ回る。st: 0 前で急に止まる  1 後ろから撃つ  2 また上を抜けて前へ  3 終わり。0 の間に行き過ぎずにいれば、あきらめてまた逃げる。ただし先で、もう1度だけ、前より急に止まる(hard) */
function over(o, w, dt, V) {
  const P = w.play, me = w.me; V.t += dt; const gap = P.sm - P.sp, U = () => { const q = PEAKS.at(P.sm), [u, h] = line(P.sm); return [q, u, h]; };
  if (V.st === 0) {
    if (!V.told) { V.told = 1; V.v = o.V; V.h0 = 0; tell(w, 'brake', { o }); } V.v += clamp((V.hard ? 84 : 92) - V.v, (V.hard ? -105 : -70) * dt, 40 * dt); P.sm += (gap < -40 ? me.V - 160 : V.v) * dt; const [q, u, h] = U(), b = Math.exp(-((gap / 62) ** 2)), up = 40 * smooth(V.t / 1.6), base = add(q.p, add(mul(q.r, u), [0, h + up, 0])), top = add(me.pos, add(mul(q.f, gap), add(mul(q.r, 9 * V.side), [0, 24, 0]))); along(o, add(mul(base, 1 - b), mul(top, b)), dt, 'stop', gap > 0 ? .34 : 0);
    if (gap < 6 && !V.by) { V.by = 1; tell(w, 'by', { o, near: 1 }); } if (gap < -205) { V.st = 1; V.t = 0; P.shots = 0; P.next = .2; P.grip = 1; P.shape = 'near'; P.used = ''; } else if (V.t > (V.hard ? 5.2 : 4.6) && gap > 14) { V.st = 3; o.rail.v = 100; o.rail.wait = 2.2; if (!V.hard) { P.revAt = Math.max(P.sp + 480, 5150); P.rev = null; } tell(w, 'missed', { o }); } return;
  }
  if (V.st === 1) {
    P.sm = P.sp - 212 + 10 * Math.sin(V.t * 1.7); const [q] = U(); V.u = (V.u ?? P.d) + ((P.d || 0) - (V.u ?? P.d)) * Math.min(1, dt * 1.4); V.h = (V.h ?? P.high) + (P.high - (V.h ?? P.high)) * Math.min(1, dt * 1.6); along(o, add(q.p, add(mul(q.r, clamp(V.u, -70, 70)), [0, Math.max(V.h + 15, 44), 0])), dt, 'six'); o.nose = aimPoint(w, o); if (!P.ring && V.t > P.next) { if (P.shots >= V.max || P.grip <= 0 || P.sp > V.end) { V.st = 2; V.t = 0; V.side = (P.d || 0) > 0 ? -1 : 1; V.slow = P.grip <= .45; return; } warn(w, 'near', [1.1, .95, .86, .86][P.shots], 32, .42); P.next = V.t + 99; } if (P.ring) P.next = V.t + .3; return;
  }
  V.v = me.V + (gap < 40 ? 150 : clamp(((V.slow ? 110 : 178) - gap) * 1.4, 0, 150)); P.sm += V.v * dt; const [q, u, h] = U(), b = Math.exp(-((gap / 80) ** 2)), k = smooth((gap + 212) / 380), base = add(q.p, add(mul(q.r, lerp(V.u || 0, u, k)), [0, lerp((V.h || 70) + 15, h, k), 0])), top = add(me.pos, add(mul(q.f, gap), add(mul(q.r, 13 * V.side), [0, 17, 0]))); along(o, add(mul(base, 1 - b), mul(top, b)), dt, 'by'); if (gap > 0 && !V.by2) { V.by2 = 1; tell(w, 'by', { o, near: 1 }); } if (gap > (V.slow ? 96 : 160)) { V.st = 3; o.rail.v = V.slow ? 150 : 205; o.rail.wait = V.slow ? 2.4 : 0; }
}
/* 力の抜けた機体。いま向いている方から、능선 の上の1点へなめらかに曲がり、越えた後は沈んで隠れる */
function sink(o, w, dt) {
  const R = o.rail, T = R.T, V = 160, at = t => { if (t >= T) { const u = t - T; return add(R.X, add(mul(R.F, V * u), [0, -3.4 * u * u, 0])); } const x = t / T, y = x * x, z = y * x; return add(add(mul(R.p, 2 * z - 3 * y + 1), mul(R.v, (z - 2 * y + x) * T)), add(mul(R.X, 3 * y - 2 * z), mul(R.F, V * (z - y) * T))); };
  const p0 = at(R.t); R.t += dt; const p1 = at(R.t), v = sub(p1, p0), f0 = o.f, f1 = JUKE.turnTo(o.f, norm(v), 1.6 * dt); o.V = len(v) / Math.max(dt, 1e-4); lean(o, f0, f1, dt, R.r * Math.exp(-R.t * 2.4) + .34 * smooth((R.t - 2.4) / 3) + .05 * Math.sin(R.t * 2.3)); o.pos = p1; o.thr = Math.max(0, .5 - R.t); o.ground = groundAt(p1[0], p1[2]); if (R.t > T + 2.6 || p1[1] < o.ground + 6) o.sunk = true;
}
/* 静かに飛び続ける自機。능선 から少しずつ離れる */
function calmly(o, w, dt) { const R = o.rail, t = w.play.t, az = lerp(225, 203, smooth((t - 1.2) / 8)); steer(o, norm(add(dirOf(az), [0, clamp((LAST.y - 14 - o.pos[1]) / 420, -.08, .10), 0])), .10, 114, dt); o.thr = .72; o.fire = 0; void R; }
/* 離れて、向き直る。away 秒は d の方へ走り、その後は up(上と横を混ぜた向き)へ引いて、頂を越えて自分の方へ落ちてくる。煙の筋が、その道を空に残す。faced: 向き直り終わった。hunt: そのまま後ろの位置へ付きに来る */
function soar(o, w, dt) {
  const R = o.rail, me = w.me, d = sub(me.pos, o.pos), D = len(d), to = mul(d, 1 / (D || 1)); R.t += dt; if (R.t < R.away) { o.V += clamp(R.v - o.V, -120 * dt, 150 * dt); steer(o, R.d, .8, R.v, dt); return; }
  if (R.hunt && R.faced) { const f = horiz(me.f), x = dot(sub(o.pos, me.pos), f), aim = sub(add(me.pos, add(mul(f, -210), [0, 18, 0])), o.pos), a = x < -260 ? norm(aim) : norm(add(f, mul(norm(aim), .5))); steer(o, a, 1.6, me.V + clamp((-x - 235) * .6, -62, 300), dt); return; }
  const u = R.t - R.away, a = between(o.f, to), T = a > .9 ? norm(add(R.up, mul(to, Math.max(0, u - .45) * 1.15))) : to; steer(o, T, R.q, 255, dt); if (a < .20 && u > .5) R.faced = 1;
}
/* 능선 へ向かう線の、少し先の点まで */
function lineOf(o) { const [s] = sd(o.pos); return sub(spotOf(clamp(s + 620, -3600, -700), 0, LAST.y + 26), o.pos); }
/* 自機を傾けて回す。すれ違った側へ回り始め、相手(line なら 능선 への道)の方へ向いたら終わり。操縦桿に触れたら、その場で返す */
function wheel(o, w, dt) {
  const R = o.rail, P = w.play, c = o.cmd || {}, foe = w.foe, cu = o.cu, f = horiz(o.f); R.t += dt; if (Math.hypot(c.x || 0, c.y || 0) > .3 && R.t > .15 || o.move || !o.alive) { o.rail = null; o.w = 0; o.pos = mad(o.pos, o.f, o.V * dt); return; }
  const T = R.line ? lineOf(o) : sub(foe.pos, o.pos); let D = norm(horiz(T)); D = norm([D[0], clamp(T[1] / len(T), -.16, .22), D[2]]); const a = between(o.f, D); if (a > 1.9) D = norm(add(spin(f, UP, (R.line ? -Math.sign(dot(D, cross(f, UP)) || 1) : -R.s) * 1.45), [0, .05, 0]));
  steer(o, D, 1.12, 150, dt); o.nose = o.f; const q = 1 - Math.exp(-dt * 3.4); o.cu = flat(add(mul(flat(cu, o.f), 1 - q), mul(flat(UP, o.f), q)), o.f); o.n = Math.min(o.n, 5.2); if (c.thr !== undefined) o.thr += (c.thr - o.thr) * Math.min(1, dt * 6); o.stall = 0; o.shake = Math.max(0, (o.shake || 0) - dt); if (a < .09 && R.t > .6 || R.t > 7) { o.rail = null; o.w = 0; } void P;
}
/* 正面から。2度目からは、少し横へ振りながら来る */
function charge(o, w, dt) { const me = w.me, P = w.play, d = sub(me.pos, o.pos), D = len(d), past = P.k === 2, r = cross(horiz(o.f), UP), wv = P.pass > 1 ? .055 * Math.sin(P.t * 2.1 + (o.rail.ph || 0)) * smooth((D - 420) / 500) : 0, A = past ? norm(add(o.f, [0, .3, 0])) : norm(add(mul(d, 1 / D), mul(add(mul(r, .55), [0, .35, 0]), clamp(26 / Math.max(D, 60), 0, .16) + wv))); steer(o, A, past ? .5 : 1.1, past ? 260 : 212, dt); if (!past && D < 1500) o.nose = norm(add(aimPoint(w, o), mul(r, Math.sin(w.t * 5.1) * .004))); }
function count(w) { const P = w.play, me = w.me; if (me.hp <= 0 && P.beat !== 'dead' && P.beat !== 'kill' && P.beat !== 'after' && P.beat !== 'fall') { me.alive = false; me.move = null; me.hitBy = me.hitBy || { by: w.foe, how: 'gun', t: w.t }; P.from = { in: 'one', dive: 'one', rise: 'joust', gorge: P.save ? 'bend' : 'gorge', sign: 'last' }[P.beat] || P.beat; P.ring = P.sting = null; w.foe.trigger = false; go(w, 'dead'); } }
/* 落とされた後、どこまで減らした所から始めるか */
const keepOf = (P, at) => ({ one: [73, 82, 91].find(v => P.armor <= v) || 100, gorge: FLOOR.one, bend: P.save || FLOOR.one, joust: Math.min(P.armor0 || 40, 40), last: FLOOR.last })[at];
return { make, set, go, rel, FRONT, SLIDE, PASS_S, SUNWARD, dirOf, FLOOR, START, LAST, ROCK, BEAT, line, keepOf, swerve, steer, lean, place, sd, spotOf };
})();
