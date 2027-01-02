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
     rise   峠を越えた先の雲の壁へ、相手を追ったまま飛び込む(ここまでは、まだ撃てる)。雲を上へ抜けると、相手が先に昇って宙返りした煙の弧が太陽のそばに残っていて、その先から、もうこちらへ下りてきている。何も見えない雲の中にいる間に、2機を一緒に ARENA へ移す
     joust  太陽を背に、正面から。すれ違ったら、相手は煙を引いて雲の中へ潜り(duck)、自機は自動で回る(wheel。操縦桿に触れれば止まる)。向き直った頃、前の雲から突き抜けてくる(breach)。目に見える所では、本物の飛行機の曲がり方しかしない(flyer.js の pilot)
            当てきれば(P.spent)、すれ違った後の自機は 능선 の方へ抜け、相手は雲から出て後ろに付く
     last   능선 のわき。相手が真後ろに付いて離れない。どの機動も読まれ、推力を絞って速さを捨てた時だけ、頭の上を抜けて前へ出る
     sign   前へ出た相手が水平に戻り、翼を左右に2度傾ける。照準も釦もいつもどおり。撃たなければ、また後ろへ戻ってくる
     part   숨은 끝。1장을 한 번 끝낸 後(P.spare)だけ。撃たずにこちらも翼を傾けると、2機のまま飛び続ける。その後は coda.js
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
/* 雲の中で2機を移す先。q で雲を抜ける。ここから太陽の方へ飛んで1度すれ違うと、능선 の手前に出る。home は、その後もすれ違いを続ける真ん中。drift は、その時の雲の流れ具合(雲の形を決めておく) */
const ARENA = { q: [5530, 0, -4690], home: [6640, 1400, -4140], drift: 40 }, topOf = p => PEAKS.top(p[0], p[2]);
const sd = p => { const d = sub(p, LAST.a); return [dot(d, LAST.f), dot(d, LAST.r)]; }, spotOf = (s, d, y) => { const p = add(LAST.a, add(mul(LAST.f, s), mul(LAST.r, d))); p[1] = y; return p; };
const place = (o, P, f, V) => { o.pos = P; o.f = o.nose = norm(f); o.u = o.cu = flat(UP, o.f); Object.assign(o, { V, n: 1, w: 0, aoa: 0, stall: 0, trace: [], move: null, sunk: false, crashed: false }); };

/* 自機より前にいて、目に見えるか。後ろにいる間は、間合いを作るために、少し無理な動きもさせる */
const ahead = o => { const me = fight?.me; return !!me && o !== me && dot(sub(o.pos, me.pos), me.f) > -12; };
/* ---------- 決めた道を飛ばす ---------- */
/* 速さと向きを少しずつ替えて D の方へ。rate: 1秒に回れる角度(rad)。傾きは、曲がり方から決める */
function steer(o, D, rate, V, dt, roll = 0) {
  const R = o.rail, seen_ = ahead(o); if (seen_) { if (!o.air) FLYER.take(o); return FLYER.pilot(o, D, V, dt, { g: Math.min(8.2, rate * 200 / G0), down: -24, up: 15, p: 3.0, floor: 34, roll: roll || null }); } o.air = null; const a = between(o.f, D), want = Math.min(a * 3.2, rate); R.w = (R.w || 0) + clamp(want - (R.w || 0), -rate * 3 * dt, rate * 2.4 * dt); const f0 = o.f, f1 = a < 1e-4 ? o.f : JUKE.turnTo(o.f, D, R.w * dt);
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
  const P = w.play = { beat: '', t: 0, k: 0, armor: 100, log: [], n: 0, hits: 0, view: {}, off: q => q === o && (o.sunk || o.rail?.k === 'park' || !!o.rail?.up), step, mind, ride, count, tight, flair: 1, dive: () => P.beat === 'one' && o.alive && !o.sunk && P.mode === 'past', move: id => allow(w, id), tale: 1, shelf: () => P.ring || ON_ME[P.mode] || P.mode === 'six' || P.rev?.st === 1 ? 1 : 0, cannot: id => P.beat === 'gorge' ? !TIGHT[id] : null, chase: () => mayFollow(w), track: (q, t, s) => trackIn(w, q, t, s), slide: null, tries: 0, same: 0, sm: 0, wall: 0, hurt: 0, time: 0, seen: 0, ring: null, sting: null, shots: 0, slips: 0, tally: {}, used: '', last: '', grip: 1, ...keep };
  if (at === 'wait') go(w, 'wait'); else set(w, at); return w;
}
/* 途中から。落とされた後もここから始める */
function set(w, at) {
  const P = w.play, me = w.me, o = w.foe; me.hp = 100; me.fire = 0; me.alive = true; me.crashed = false; for (const k in me.fit) me.fit[k] = 1; if (at === 'one') { place(me, add(START, mul(dirOf(HEAD), 900)), dirOf(HEAD), 140); const [f, r] = axes(me), k = ON_ME[P.killer] ? P.killer : 'fast', [a0, a1, a2] = AT[k]; P.n = P.armor < 99 ? 3 : 1; P.last = k; wake_(o); place(o, add(me.pos, add(mul(f, a0 - 150), add(mul(r, a2), [0, a1, 0]))), f, 230); go(w, 'one'); turnTo_(w, k); P.mt = -.9; }
  if (at === 'gorge') enterGorge(w); if (at === 'bend') enterGorge(w, BEND); if (at === 'joust') { const d = dirOf(122, 3); airU.uSeaK.value.z = ARENA.drift; place(me, add(ARENA.q, [d[0] * 160, topOf(ARENA.q) + 190, d[2] * 160]), d, 142); wake_(o); go(w, 'joust'); }
  if (at === 'last') { P.armor = Math.min(P.armor, FLOOR.last); place(me, spotOf(LAST.from, 0, LAST.y + 26), LAST.f, 128); wake_(o); place(o, add(me.pos, add(mul(LAST.f, -330), add(mul(LAST.r, 46), [0, 44, 0]))), LAST.f, 190); go(w, 'last'); turnTo_(w, 'six'); P.next = 1.0; P.slow = P.shots = P.spent = 0; P.used = ''; }
  tell(w, 'cut');
}
const wake_ = o => { o.sunk = false; o.trigger = false; o.offT = 0; tellFresh(o); }, tellFresh = o => { o.fresh = 1; };
/* 弾は積んだ分が全部。飛んでいる間に満ちることはない。残りが少なくなったら1度知らせ、撃ち切ったら、飛んでいる弾が届くのを待って負けとする。その段の初めからやり直せば、また積んである */
const LOW = 420, NEED = { one: 1, dive: 1, gorge: 1, joust: 1, last: 1, sign: 1 };
function rounds(w, dt) { const P = w.play, n = w.me.ammo; if (n > 0) { P.dry = P.none = 0; if (!P.low && n < LOW && NEED[P.beat]) { P.low = 1; tell(w, 'low', { n }); } return; } P.dry = 1; if (NEED[P.beat]) P.none = (P.none || 0) + dt; }

/* ---------- 毎ステップ ---------- */
function step(w, dt) {
  const P = w.play, me = w.me, o = w.foe; P.t += dt; if (P.beat !== 'wait' && P.beat !== 'after' && P.beat !== 'kill') P.time += dt; if (o.offT > 0 && (o.offT -= dt) <= 0) o.trigger = false; tally(w); rounds(w, dt); for (const G of o.guns) G.ammo = G.g.rounds;
  me.reins = REINS[P.beat] || 5; me.edge = P.beat === 'rise' && !P.k ? 1e-6 : 1;      // 雲の壁へ向かう間は、lead が狙いも合わせる。照準の補助まで働くと、機体が無駄に傾く
  if (me.alive) { near(w, dt); for (const k in me.fit) me.fit[k] = 1; me.fire = 0; aimed(w, dt); stings(w, dt); } BEAT[P.beat]?.(w, P, me, o, dt);
}
/* 当てた数を、相手の残りへ。同じ所で長引いたら、1発を少しずつ重くする */
function tally(w) { const P = w.play, L = w.hitLog; for (; P.seen < L.length; P.seen++) { const h = L[P.seen]; if (h.by !== 'me' || h.on !== w.foe) continue; P.hits++; const was = P.armor, long = P.beat === 'joust' ? 1 + .4 * clamp(P.pass - 2, 0, 4) : 1 + 1.2 * clamp((P.t - 40) / 45, 0, 1), fl = P.beat === 'joust' ? P.tale ? P.pass > 1 ? FLOOR.last : 25 : far(w.foe, w.me) > 640 ? 1 : 0 : P.beat === 'sign' ? P.mt < ROCK.kill ? 3 : 0 : FLOOR[P.beat] ?? 0, k = (WORTH[P.beat] || 0) * (h.zone === 'engine' || h.zone === 'pilot' ? 1.5 : 1) * long; P.armor = Math.max(Math.min(was, fl), was - k); if (fl === 0 && P.armor < 1.2) P.armor = 0; for (const q of [86, 74, 64, 50, 40, 28, 14]) if (was > q && P.armor <= q) tell(w, 'torn', { at: q, zone: h.zone }); } }
/* 地面。まともに当たれば終わり、浅ければ機体を削って滑る */
function near(w, dt) {
  const P = w.play, me = w.me, g = groundAt(me.pos[0], me.pos[2]), h = me.pos[1] - g; P.wall = Math.max(0, P.wall - dt); if (h > 7) return; const e = 6, n = norm([groundAt(me.pos[0] - e, me.pos[2]) - groundAt(me.pos[0] + e, me.pos[2]), 2 * e, groundAt(me.pos[0], me.pos[2] - e) - groundAt(me.pos[0], me.pos[2] + e)]), into = -dot(me.f, n);
  if (P.beat === 'rise') { me.pos[1] = Math.max(me.pos[1], g + 7); return; } if (into > .60) { if (h < 3) { me.hp = 0; me.why = 'crash'; me.pos[1] = g + 3; } return; } me.pos[1] = Math.max(me.pos[1], g + 4.2); if (into > -.02) { me.f = norm(mad(me.f, n, into + .05)); me.nose = me.f; me.u = flat(me.u, me.f); } if (P.wall <= 0) { P.wall = .55; harm(w, 11 + 44 * Math.max(0, into)); me.V *= .965; tell(w, 'scrape', { pos: [me.pos[0], g + 1, me.pos[2]] }); }
}
/* 同じ所で何度も落とされた時は、3度落とされた後から傷を少しずつ軽くする */
const mercy = P => Math.max(.5, 1 - .13 * Math.max(0, P.same - 2));
/* 落ち方は、よく当たった所で決める。翼なら折れ、尾なら千切れ、胴なら火を引いて落ちる。爆発の玉にすると、自分の機体が隠れて何も見えない */
const wayOut = (me, why) => { if (why) return why; const T = me.took || {}, z = ['body', 'wingL', 'wingR', 'tail'].sort((a, b) => (T[b] || 0) - (T[a] || 0))[0]; if (z[0] === 'w') { me.fit[z] = .1; return 'wing'; } return z === 'tail' ? 'tail' : 'fire'; };
function harm(w, d, why) { const me = w.me; me.hp -= d; w.play.hurt += d; if (me.hp <= 0) { me.hp = 0; me.why = me.why || wayOut(me, why); } }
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
/* 谷の中の機動(moves.js の flyMove から)。終われば null。壁に寄りすぎた時は dodgeWall が代わる
   P.high(谷底からの高さ)は最初の1歩の後に決まる。場面が始まった瞬間に釦を押されても、位置が壊れないようにする */
function tight(o, m, dt) {
  m.t += dt; const T = m.tight, f = o.f, r = cross(horiz(f), UP), yp = mad(UP, f, -f[1]), k = m.t / T, P = m.play, lift = clamp((P?.beat === 'gorge' ? (92 - (P.high ?? 92)) / 300 : .05) - f[1] * 1.6, -.45, .5); if (k >= 1) return null;
  if (m.id === 'barrel') { m.a += 2 * PI / T * dt; const e1 = flat(UP, f), e2 = cross(f, e1), u = add(mul(e1, Math.cos(m.a)), mul(e2, Math.sin(m.a) * m.side)); return { L: add(mul(u, 2.6), mul(yp, .5)), top: u, thr: .6 }; }
  if (m.id === 'break') { const s = k < .52 ? 1 : -1; return { L: bend(o, add(mul(r, m.side * s), [0, lift, 0]), o.nAv * .95), thr: .5 }; }
  const s = m.t < .55 ? 1 : ((m.t - .55) / .72 | 0) % 2 ? 1 : -1; return { L: bend(o, add(mul(r, m.side * s), [0, lift, 0]), o.nAv * .92), thr: .05 };
}
/* 따라가기 が効くか。相手が前にいる間だけ。後ろに回られている間は、付けたままでも何もしない(追って上を向くと、避ける役にも立たない)。前へ抜けたら、また追い始める */
function mayFollow(w) { const P = w.play, o = w.foe, b = P.beat; return !P.off(o) && !(b === 'one' && P.mode === 'hook' && P.mt > .4) && (b === 'one' || b === 'dive' || b === 'gorge' || b === 'joust' || b === 'last' || b === 'sign' && o.rail?.k !== 'soar') && !w.me.rail && rel(w.me, o)[0] > 8; }

/* 谷での 따라가기。相手が川の曲がりの先にいる間は、川に沿って飛び、見通せる所へ来たら照準を合わせに行く。ふつうに追うと、角を近道して壁へ向かう */
function trackIn(w, o, t, s) { const P = w.play; if (P.beat !== 'gorge') return null; const at = PEAKS.at(P.sp + 165), [u, h] = line(P.sp + 165), D = norm(sub(add(at.p, add(mul(at.r, u * .7), [0, h * .85 + 12, 0])), o.pos)), k = smooth((.46 - between(s.a, D)) / .22) * smooth((.62 - s.off) / .2); return k > .01 ? norm(add(mul(D, 1 - k), mul(s.a, k))) : D; }

const BEAT = {
  wait(w, P, me) { me.pos[1] += (START[1] - me.pos[1]) * .002; },
  /* 太陽の側から撃ち下ろして、すぐ脇を抜ける */
  in(w, P, me, o, dt) {
    if (P.k === 0 && P.t > 2.2) { P.k = 1; wake_(o); const [f, r] = axes(me); place(o, add(me.pos, add(mul(f, -560), add(mul(r, 140), [0, 250, 0]))), mul(f, 1), 270); o.rail = { k: 'by', t: 0, K: [[0, [-560, 250, 140]], [1.2, [-368, 160, 90]], [2.3, [-190, 80, 48]], [3.1, [-70, 30, 25]], [3.55, [-6, 15, 16]]] }; tell(w, 'come', { o }); }
    if (P.k === 1 && o.rail.t > 1.7 && o.rail.t < 2.85) o.trigger = true; else o.trigger = false; if (P.k === 1 && o.rail.t > 3.0) { P.k = 2; tell(w, 'by', { o, near: 1 }); } if (P.k === 2 && o.rail.t >= 3.55) { o.V = me.V + 118; go(w, 'one'); turnTo_(w, 'past'); } void dt;
  },
  one(w, P, me, o, dt) {
    drive(me, 106, 172, .30, dt); push(me, 100, dt); const x = rel(me, o)[0]; if (me.move && x > 60 && P.ft > .25 && P.mode === 'past' && me.move.t > P.ft && (me.move.id === 'scissors' || me.move.id === 'spiral' || me.move.id === 'break')) endMove(w, me, o, 'done');
    if (!me.move && (x < 8 || P.mode === 'hook' && P.mt > .4)) { const f = spin(horiz(me.f), UP, -homeward(me)); lead(w, norm([f[0], clamp((1800 - me.pos[1]) / 1500, -.20, .16), f[2]]), .22, dt); }      // 相手が後ろにいて、何もしていない間は、ゆっくり水平に戻る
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
    if (P.k === 0) { const q = PEAKS.near(me.pos, P.sp), T = PEAKS.at(q.s + 330); P.sp = q.s; P.d = q.d; P.high = me.pos[1] - q.y; drive(me, 120, 182, .42, dt); const R = norm([T.p[0] - me.pos[0], (q.s < PASS_S ? 862 : 852) - me.pos[1], T.p[2] - me.pos[2]]), g = groundAt(me.pos[0], me.pos[2]); lead(w, me.pos[1] - g < 60 ? R : norm(add(mul(R, .3), mul(aimAt(me, o, 0).a, .7))), P.t < .8 ? .5 : .9, dt, P.t > 2.6 ? 1 : 0); P.fog = PEAKS.inSea(me.pos) > .5 ? (P.fog || 0) + dt : 0; if (P.fog > 1.15) aloft(w); else if (P.t > 9) { tell(w, 'white'); if (P.t > 9.4) aloft(w); } return; }
    P.out = PEAKS.inSea(me.pos) < .3 ? (P.out || 0) + dt : 0; const d = norm(sub(o.pos, me.pos)), k = smooth(P.out / 1.1), D = norm(add(mul(dirOf(122.5, lerp(26, 9, k)), 1 - .6 * k), mul(d, .6 * k))); lead(w, D, .75, dt, 1); push(me, 138, dt); if (P.out > .45 || P.k2 > 6) { P.cont = 1; go(w, 'joust'); } P.k2 = (P.k2 || 0) + dt;
  },
  /* 1度のすれ違いで2回撃ってくる。1回目は遠くから。避けて、すぐ狙い直す。2回目の輪は、閉じる前にこちらの弾を当てれば破れる(先に当てた方が勝つ) */
  joust(w, P, me, o, dt) {
    if (P.k === 0) { const cont = P.cont; P.cont = 0; P.k = 1; P.pass = (P.pass || 0) + 1; P.v = P.pass > 1 ? 1 : 0; const first = P.pass === 1; if (first) P.armor0 = P.armor = Math.min(P.armor, 46); if (!cont) { wake_(o); const D = dirOf(125.5, 8); place(o, add(me.pos, mul(D, 2300)), mul(D, -1), 222); } if (o.rail?.k !== 'joust') o.rail = { k: 'joust', ph: w.rnd() * 6 }; P.t = 0; P.used = ''; tell(w, 'joust', { o, first, cont }); }
    if (!me.rail) drive(me, 116, 168, .25, dt); const d = sub(o.pos, me.pos), x = dot(d, me.f), D = len(d); if (P.k === 1 && o.rail.up && o.pos[1] > topOf(o.pos) + 4) { o.rail.up = 0; tell(w, 'breach', { o }); }
    if (P.k === 1 && !me.rail && P.t < 1.6 && !o.rail.up) lead(w, norm(d), .55, dt); if (!P.tale && P.armor <= 0) return burst(w); if (P.tale && P.armor <= FLOOR.last && !P.spent) { P.spent = 1; P.ring = P.sting = null; o.trigger = false; tell(w, 'spent', { o }); }
    if (!P.spent && P.k === 1 && !P.ring && P.v === 0 && D < 1760) { P.v = 1; warn(w, 'head', 1.2, 28, .55); } if (!P.spent && P.k === 1 && !P.ring && (P.v === 1 && D < (P.pass > 1 ? 1080 : 880) || P.v === 2 && P.pass > 1 && P.pass < 4 && D < 560)) { P.v++; P.h2 = P.hits; warn(w, 'duel', P.v > 2 ? .66 : .80, 28, P.v > 2 ? .36 : .5); } if (P.ring && !P.ring.st && P.ring.t > .1 && P.shape === 'duel' && P.hits > P.h2 + 4) { P.ring = null; tell(w, 'broke', { o }); }
    if (P.k === 1 && (x < 0 || D < 40)) { P.k = 2; P.at = P.t; o.trigger = false; tell(w, 'by', { o, near: D < 60 }); P.side = dot(d, cross(horiz(me.f), UP)) > 0 ? 1 : -1; parting(w); } if (P.k !== 2) return; const u = P.t - P.at;
    if (u > .30 && !me.rail) { const c = me.cmd || {}, L_ = P.spent ? horiz(lineOf(me)) : P.face, off = between(horiz(me.f), L_); P.idle = Math.hypot(c.x || 0, c.y || 0) > .15 ? 0 : (P.idle || 0) + dt; if (P.wheel && P.spent && off < .9) lead(w, norm(add(L_, [0, clamp((LAST.y + 26 - me.pos[1]) / 460, -.12, .12), 0])), .34, dt); if (!P.wheel || off > (P.spent ? .9 : .5) && P.idle > .25) { P.side = P.wheel ? Math.sign(dot(L_, cross(horiz(me.f), UP))) || 1 : P.side; P.wheel = 1; P.idle = 0; me.rail = { k: 'wheel', t: 0, s: P.side, line: P.spent ? 1 : 0 }; } }      // 手で動かして止めた後も、離せばまた回す
    if (!P.spent) { if (o.sunk && (u > 5.4 && between(horiz(me.f), P.face) < .40 || u > 8.6)) breach(w); return; }
    /* 仕留めきった後。相手が雲から出て後ろに付いたら、最後の1合へ。山から離れすぎていたら、そこだけは白くして 능선 へ移す */
    if (o.sunk && u > 4.6 && !(me.rail && between(horiz(me.f), horiz(lineOf(me))) > .7)) { const f = horiz(me.f); wake_(o); place(o, add(me.pos, add(mul(f, -880), [0, -150, 0])), f, 260); o.rail = { k: 'soar', t: 9, away: 0, hunt: 1, faced: 1, q: 1.6 }; }
    const q = rel(me, o), [s, e] = sd(me.pos); if (o.rail.faced && !me.rail && q[0] < -120 && q[0] > -390 && Math.abs(q[2]) < 190 || u > 15) { if (s < -4200 || s > -500 || Math.abs(e) > 900 || u > 15) { tell(w, 'white'); if (P.gone_ = (P.gone_ || 0) + dt, P.gone_ > .4) { me.rail = null; set(w, 'last'); } return; } onSix(w); }
  },
  /* 능선 のわき。進みすぎないように、2機と弾をまとめて少しずつ引き戻す(雲も山も遠いので、目には分からない) */
  last(w, P, me, o, dt) {
    drive(me, 80, 140, .55, dt); const [s, d] = sd(me.pos), k = clamp((LAST.wait - s) / 700, (P.k ? .45 : .22) * (1 - smooth((s - LAST.wait) / 320)), 1); if (k < 1) haul(w, -(1 - k) * me.V * dt); if (!me.move) lead(w, norm(add(LAST.f, add(mul(LAST.r, clamp(-d / 700, -.3, .3)), [0, clamp((LAST.y - me.pos[1]) / 460, -.16, .16), 0]))), .36, dt);
    if (P.k) { if (o.rail.k === 'by' && !P.over && o.rail.t > o.rail.K[3][0] - .45) { P.over = 1; tell(w, 'over', { o }); } if (o.rail.k !== 'by') { o.V = me.V + 66; go(w, 'sign'); turnTo_(w, 'sign'); } return; } P.slow = me.thr < .17 ? P.slow + dt : 0; if (P.slow < .26 || P.t < .9) return;
    P.k = 1; P.ring = P.sting = null; o.trigger = false; if (me.move) endMove(w, me, o, 'done'); const q = rel(me, o); o.rail = { k: 'by', a: o.rail.a, t: 0, K: [[0, q], [.8, [q[0] * .62, lerp(q[1], 13, .6), q[2] * .6 + 3]], [1.55, [q[0] * .29, 14, q[2] * .2 + 6]], [2.3, [-5, 13.5, 7]]] }; P.over = 0; tell(w, 'slowed');
  },
  /* 撃たなければ、しばらく前を飛んだ後、左の上へ離れ、大きく回って、また後ろに付く */
  sign(w, P, me, o, dt) {
    drive(me, 88, 142, .45, dt); const [s, e] = sd(me.pos), k = clamp((LAST.end - s) / 260, .10 * (1 - smooth((s - LAST.end) / 160)), 1); if (k < 1) haul(w, -(1 - k) * me.V * dt); if (!me.move) lead(w, o.rail.k === 'soar' ? norm(add(LAST.f, add(mul(LAST.r, clamp(-e / 700, -.3, .3)), [0, clamp((LAST.y - me.pos[1]) / 460, -.16, .16), 0]))) : norm(sub(add(o.pos, [0, -2, 0]), me.pos)), .30, dt); if (P.armor <= 0) return felled(w); if (P.t > stay(P) && o.rail.k !== 'soar') o.rail = { k: 'soar', a: o.rail.a, w: o.rail.w, t: 0, d: norm(add(LAST.f, add(mul(LAST.r, -.42), [0, .62, 0]))), v: me.V + 135, away: 1.5, up: norm(add(mul(LAST.r, -1), [0, .55, 0])), q: 1.7, hunt: 1 }; const q = rel(me, o); if (o.rail.faced && q[0] < -120 && q[0] > -390 && Math.abs(q[2]) < 190) onSix(w);
  },
  /* k: 2機とも、決めた道に載っている(together) */
  part(w, P, me, o, dt) {
    me.fire = 0; if (P.k) return; me.V += (120 - me.V) * .7 * dt; const [s] = sd(me.pos), k = clamp((LAST.end - s) / 260, 0, 1); if (k < 1) haul(w, -(1 - k) * me.V * dt); lead(w, norm(sub(add(o.pos, [0, -2, 0]), me.pos)), .30, dt, 1); const u = P.t - .15, T = ROCK.one * ROCK.n; if (u > 0 && u < T + .3) me.u = me.cu = flat(spin(flat(UP, me.f), me.f, rock(ROCK.from + u)), me.f);
  },
  fall(w, P, me, o) { me.fire = 0; if (P.t > 6 && !P.gone && o.sunk) P.gone = P.t; },
  kill(w, P, me, o, dt) { void o; if (P.t < 3) lead(w, dirOf(124, 5), .25, dt); if (P.t > 8.5) go(w, 'after'); if (me.V < 130) me.V += 12 * dt; },
  after(w, P, me, o, dt) { lead(w, dirOf(124, 1.5), .2, dt); if (me.V < 128) me.V += 12 * dt; }
};
/* 雲の中で、2機を ARENA へ。何も見えない白さの中で、雲の形も決めた所へ送る。相手は先に抜けて大きく回り、もう太陽の中から下りてきている。煙の弧(arch。古い方から)だけが、来た道を空に残している */
function aloft(w) {
  const P = w.play, me = w.me, o = w.foe, V = Math.max(me.V, 146), up = dirOf(122, 26); airU.uSeaK.value.z = ARENA.drift; const Q = [ARENA.q[0], topOf(ARENA.q), ARENA.q[2]], K = [[700, 95, -3], [1300, 98, 5], [2000, 101.5, 10.5], [2700, 106.5, 14], [3280, 113.5, 15.2], [3440, 120.5, 13.8], [2960, 125.4, 11]].map(([r, az, el]) => add(Q, mul(dirOf(az, el), r))); K[0][1] = topOf(K[0]) - 20;
  place(me, mad(Q, up, -V * 2.1), up, V); wake_(o); const X = K[K.length - 1]; place(o, X, norm(add(norm(sub(Q, X)), [0, -.08, 0])), 222); FLYER.take(o); o.rail = { k: 'joust', ph: w.rnd() * 6 }; for (let i = w.shots.length - 1; i >= 0; i--) w.shots.splice(i, 1); P.k = 1; P.fog = P.out = P.k2 = 0; tell(w, 'enter', { up: 1, arch: K });
}
/* すれ違った後。相手は傾いて雲へ潜り(duck)、自機は次に向かう方 P.face へ回る。回る側と向きは、次にすれ違う所が 능선 の線の手前(home)から離れすぎず、山にふさがれないように選ぶ */
function parting(w) {
  const P = w.play, me = w.me, o = w.foe, f = horiz(me.f), r = cross(f, UP), H = sd(ARENA.home), g = P.side; let best = null; for (const s of [g, -g]) for (const a of [0, .16, -.16, .34, -.34, .55, -.55]) { const F = spin(mul(f, -1), UP, a), q = add(add(me.pos, mul(r, s * 360)), mul(F, 900)), [x, e] = sd(q); let c = Math.max(0, Math.abs(x - H[0]) - 500) + .6 * Math.max(0, Math.abs(e) - 600) + (s === g ? 0 : 160) + Math.abs(a) * 220; for (const d of [500, 1000, 1500, 2000, 2500]) { const X = add(add(me.pos, mul(r, s * 360)), mul(F, d)); c += Math.max(0, groundAt(X[0], X[2]) + 110 - Math.max(me.pos[1], 1330)) * 3; } if (!best || c < best.c) best = { c, F, s }; }
  P.face = best.F; P.side = best.s; P.wheel = P.idle = 0; const of = horiz(o.f), or = cross(of, UP), room = k => { const X = add(o.pos, add(mul(of, 800), mul(or, 260 * k))); return topOf(X) - groundAt(X[0], X[2]); }; o.rail = { k: 'duck', t: 0, s: room(1) > room(-1) + 80 ? 1 : room(-1) > room(1) + 80 ? -1 : g };
}
/* 傾いて引き、雲へ潜る。面の下まで沈んだら、いないものとする */
function duck(o, w, dt) { const R = o.rail; R.t += dt; if (o.sunk) return; if (!o.air) FLYER.take(o); const f = horiz(o.f), D = R.t < .4 ? o.f : norm(add(add(f, mul(cross(f, UP), .5 * R.s)), [0, -1.05, 0])), top = topOf(o.pos); FLYER.pilot(o, D, 238, dt, { g: 8.2, p: 3.4, k: 2.2, up: 12 }); if (!R.wet && o.pos[1] < top + 6) { R.wet = 1; tell(w, 'duck', { o }); } if (o.pos[1] < top - 70 || R.t > 7) { o.sunk = true; o.V = 0; } }
/* 前の雲から突き抜けてくる。いちばん低い所を選び、顔を出すまでは印も出さない(rail.up) */
function breach(w) {
  const P = w.play, me = w.me, o = w.foe, f = horiz(me.f), s = P.pass % 2 ? 1 : -1; let best = null; for (const a of [.10, .20, .30, -.12, -.24]) for (const r of [1420, 1560, 1700]) { const F = spin(f, UP, a * s), X = add(me.pos, mul(F, r)), y = topOf(X); let c = Math.max(0, y - me.pos[1] + 90) + Math.abs(y - (me.pos[1] - 210)) * .25 + Math.abs(r - 1500) * .1 + (a < 0 ? 24 : 0); for (const u of [.3, .5, .7, .85, 1]) { const Z = add(me.pos, mul(F, r * u)); c += Math.max(0, groundAt(Z[0], Z[2]) + 40 - lerp(me.pos[1], y - 60, u)) * 2; } if (!best || c < best.c) best = { c, F, X: [X[0], y, X[2]] }; }
  const D = norm(add(mul(best.F, -1), [0, clamp((me.pos[1] - best.X[1]) / 520, .42, .74), 0])); wake_(o); place(o, mad(best.X, D, -214 * .55), D, 214); FLYER.take(o); o.rail = { k: 'joust', ph: w.rnd() * 6, up: 1 }; P.k = 0; P.cont = 1; P.wheel = 0; me.rail = me.rail && null;
}
/* 後ろに付いた相手と、最後の1合を始める。位置は動かさない */
/* 残りの弾が少ないほど、あと少しで落ちる所まで傷んでいることにする。最後の最後で、撃ち切って負けにならないように */
function onSix(w) { const P = w.play, me = w.me; P.armor = Math.min(P.armor, FLOOR.last, 1.3 + me.ammo / 50); me.rail = null; go(w, 'last'); turnTo_(w, 'six'); P.next = 1.2; P.slow = P.shots = P.spent = P.gone_ = 0; P.used = ''; }
/* 2機と弾を、道に沿って d だけずらす。間合いは変わらない */
function haul(w, d) { const D = mul(LAST.f, d); for (const o of w.all) o.pos = add(o.pos, D); for (const b of w.shots) b.pos = add(b.pos, D); }
/* 翼を傾ける合図。from 秒から、1回 one 秒で、左右に n 度。kill 秒より前は、当てても落ちない。stay 秒まで水平に飛ぶ */
const ROCK = { from: 2.2, one: 1.5, n: 2, kill: 4.4, stay: 9.4 }, rock = t => { const u = (t - ROCK.from) / ROCK.one; return u < 0 || u > ROCK.n ? 0 : -.66 * Math.sin(u * 2 * PI) * Math.min(1, u * 5, (ROCK.n - u) * 5); };
/* 相手が前にいる長さ。숨은 끝 が開いている時は、応えるかどうか決める間だけ長い */
const stay = P => P.beat === 'part' ? 1e9 : P.spare ? 17 : ROCK.stay;
/* 翼を傾けて応える */
function answer(w) { const P = w.play, me = w.me, o = w.foe; if (P.beat !== 'sign' || P.armor <= 0) return false; P.ring = P.sting = null; w.shots.length = 0; o.trigger = false; if (me.move) endMove(w, me, o, 'done'); go(w, 'part'); tell(w, 'part', { o }); return true; }
/* 2機を、カメラと同じ速さで進む1点のまわりに置く。X 始まりの点、az 向き、el 上り(度)、V 速さ  L: [機体, [[秒, [前, 上, 右]] …], 迎え角] … 。傾きは、横への動きから決める */
function together(w, { X, az, el = 1, V = 120 }, L) {
  const F = dirOf(az, el), f0 = horiz(F), R = cross(f0, UP), base = t => mad(X, F, V * t); w.play.k = 1;
  L.forEach(([o, K, aoa = 2], j) => { let t = 0; const at = t => { const q = curve(K, clamp(t, K[0][0], K[K.length - 1][0])); return add(base(t), add(mul(f0, q[0]), add(mul(R, q[2] + .55 * Math.sin(t * .62 + j * 1.9)), [0, q[1] + .32 * Math.sin(t * .8 + j * 2.7), 0]))); };
    const put = dt => { t += dt; const p = at(t), a = at(t - .06), b = at(t + .06), f = norm(sub(b, a)), side = dot(sub(add(a, b), mul(p, 2)), R) / .0036; o.pos = p; o.f = f; o.nose = norm(add(f, [0, Math.tan(aoa * D2), 0])); o.u = o.cu = flat(norm(add(mul(R, side + G0 * (.020 * Math.sin(t * 1.3 + j) + .012 * Math.sin(t * 2.7 + j * 3))), [0, G0, 0])), o.nose); Object.assign(o, { V, n: 1, w: 0, aoa: 0, stall: 0, shake: 0, thr: .7, fire: 0, trigger: false, ground: groundAt(p[0], p[2]) }); };
    o.air = null; o.rail = { k: 'pair', fly: (o_, w_, dt) => put(dt) }; put(0); });
  return base;
}
function felled(w) {
  const P = w.play, o = w.foe, me = w.me; for (let i = w.shots.length - 1; i >= 0; i--) if (w.shots[i].by === o) w.shots.splice(i, 1); P.ring = P.sting = null; if (me.move) endMove(w, me, o, 'done'); o.trigger = false; P.win = P.time; P.roll = rock(P.mt); const X = spotOf(...LAST.over), L = len(sub(X, o.pos)), F = norm([Math.sin(262 * D2), -.115, -Math.cos(262 * D2)]);
  o.rail = { k: 'fall', a: o.rail.a, t: 0, T: clamp(L / 156, 5.4, 8.4), p: o.pos, v: mul(o.f, o.V), X, F, r: P.roll }; me.rail = { k: 'calm', a: [0, 0, 0], y: me.pos[1] }; go(w, 'fall'); tell(w, 'felled', { o });
}
function burst(w) { const P = w.play, o = w.foe, me = w.me; for (let i = w.shots.length - 1; i >= 0; i--) if (w.shots[i].by === o) w.shots.splice(i, 1); P.ring = P.sting = null; if (me.move) endMove(w, me, o, 'done'); o.trigger = false; o.hp = 0; o.alive = false; o.why = 'blast'; o.hitBy = { by: me, how: 'gun', t: w.t }; P.win = P.time; P.kpos = o.pos; P.kvel = mul(o.f, o.V); go(w, 'kill'); tell(w, 'kill', { o }); }
function enterGorge(w, s0 = 260) {
  const P = w.play, me = w.me, o = w.foe, late = s0 > 1000, q = PEAKS.at(s0); P.ring = P.sting = P.rev = null; P.revAt = 0; P.used = ''; P.fooled = 0; me.move = null; place(me, add(q.p, [0, late ? 120 : 520, 0]), norm(add(q.f, [0, late ? 0 : -.20, 0])), Math.max(162, Math.min(me.V, 185))); wake_(o); P.sm = s0 + (late ? 220 : 300); P.sp = s0; P.slid = late ? 1 : 0; P.slide = null; P.gap = 300; o.rail = { k: 'road', j: 0, jt: 0 }; const m = PEAKS.at(P.sm), [mu, mh] = line(P.sm); place(o, add(m.p, add(mul(m.r, mu), [0, mh, 0])), m.f, 180); go(w, 'gorge'); tell(w, 'enter');
}

/* ---------- 雪崩 ---------- */
/* 左の斜面から落ちてくる。t 秒後の先頭の、川の中心からの横位置と、雲の高さ */
const FRONT = t => { const x = lerp(-300, 60, clamp((t - .5) / 3.4, 0, 1) ** 1.35); return { x, top: 60 + 95 * smooth((t - .8) / 2.6) }; };
function slide(w, P, me, dt) { const L = P.slide; L.t += dt; if (L.t > 11) { P.slide = null; return; } const F = FRONT(L.t), on = Math.abs(P.sp - SLIDE.s) < 185 && L.t > .8 && P.d < F.x && P.high < F.top; if (on) { if (!L.hit) tell(w, 'powder'); L.hit += dt; P.snow = w.t; harm(w, 34 * dt); me.V -= 22 * dt; } else L.hit = Math.max(0, L.hit - dt * .5); }

/* ---------- 相手の飛び方 ---------- */
/* 次の来方。初めの3回は易しい順。その後は、続けて同じ物が来ないように選ぶ */
function pick(w) { const P = w.play, L = ['fast', 'far', 'near'], k = P.n < 3 ? L[P.n] : L.filter(q => q !== P.last)[w.rnd() * 2 | 0]; P.last = k; return k; }
const AT = { far: [-860, 190, 170], fast: [-600, 225, 240], near: [-430, 90, 110] };      // 後ろへ置く場所 [前, 上, 右]
function turnTo_(w, m, more) {
  const P = w.play, o = w.foe; P.mode = m; P.mt = 0; P.dealt = P.armor; o.rail = { k: 'free', a: o.rail?.a }; if (ON_ME[m]) { P.shots = 0; P.next = 0; P.shape = m; P.grip = 1; P.fooled = 0; P.res = null; tell(w, 'run', { o, shape: m }); }
  if (m === 'past') { P.ft = 0; P.by = 0; P.way = w.rnd() < .5 ? -1 : 1; P.dance = P.fooled || P.n < 1 ? '' : P.brk && w.rnd() < .38 ? w.rnd() < .5 ? 'roll' : 'turn' : 'brake'; P.at = 1.5 + w.rnd() * .9; } if (m === 'hook') { P.side = w.rnd() < .5 ? -1 : 1; P.fooled = 0; } if (m === 'brake') { P.brk = 1; tell(w, 'brake', { o }); } Object.assign(P, more);
}
function mind(w, o) { return { L: UP, thr: 1, fire: !!o.trigger }; }
/* すれ違いざまに、機体どうしが重ならないように */
const apart = (o, me, d0) => { const D = sub(o.pos, me.pos), d = len(D); if (d < d0) o.pos = add(o.pos, mul(d > .1 ? mul(D, 1 / d) : UP, d0 - d)); };
function ride(o, w, dt) {
  const R = o.rail, P = w.play, me = w.me; o.thr = 1; if (R.k === 'park') { o.sunk = true; return; } if (R.k === 'by') { if (slip(o, w, dt) && P.beat === 'last') o.rail = { k: 'free', a: R.a }; return; } if (R.k === 'road') return road(o, w, dt); if (R.k === 'joust') return charge(o, w, dt); if (R.k === 'duck') return duck(o, w, dt); if (R.k === 'fall') return sink(o, w, dt); if (R.k === 'calm') return calmly(o, w, dt); if (R.k === 'soar') return soar(o, w, dt); if (R.k === 'wheel') return wheel(o, w, dt); if (R.fly) return R.fly(o, w, dt); P.mt += dt; const [f, r] = axes(me), [x, y, z] = rel(me, o), d = far(o, me), t = P.mt, low = PEAKS.SEA.base + PEAKS.SEA.amp + 150; void y;
  if (P.mode === 'hook') {                    // 上へ引いて、頭の上へ抜ける。F-51 では付いていけない(따라가기 も、ここでは追わない)。画面から出たら、後ろの上から出てくる。傷付くほど、戻ってくるのが早い。手で追い続けて見失わなければ、急に止まってかわそうとするか、また前を逃げる
    const up = norm(add(mul(f, .10), add(mul(r, .22 * P.side), [0, 1, 0]))); if (ahead(o)) { if (!o.air) FLYER.take(o); FLYER.pilot(o, up, me.V + 60, dt, { g: 10.5, p: 3.4, k: 3, up: 16, down: -20, floor: 34 }); } else steer(o, up, 1.7, me.V + 95, dt); const hid = !P.view.sees?.(o); if (t > 3.3 && !hid) { if (P.dance !== 'brake' && x > 40) { P.dance = 'brake'; turnTo_(w, 'brake', { side: P.side }); return; } turnTo_(w, 'past'); P.fooled = P.by = 1; return; }
    if (t > lerp(1.5, 2.1, clamp((P.armor - 64) / 36, 0, 1)) && hid) { const k = pick(w), [a0, a1, a2] = AT[k]; P.n++; place(o, add(me.pos, add(mul(f, a0), add(mul(r, a2 * P.side), [0, a1, 0]))), norm(add(f, add(mul(r, -a2 / -a0 * P.side), [0, -a1 / -a0, 0]))), me.V + 120); o.rail.a = null; tellFresh(o); turnTo_(w, k); } return;
  }
  if (ON_ME[P.mode]) {                        // 後ろから
    const s = aimPoint(w, o), aim = norm(add(s, mul(cross(s, UP), Math.sin(w.t * 2.7) * .004))), m = P.mode, base = m === 'far' ? 760 : m === 'near' ? 232 : 0;
    if (m === 'fast') { const by = d < 215 || P.shots; steer(o, by ? norm(add(f, mul(add(mul(r, z > 0 ? 1 : -1), [0, .55, 0]), clamp(34 / Math.max(d, 40), 0, .42)))) : aim, 1.8, Math.min(me.V + 150, 330), dt); if (!P.ring && !P.shots && t > .25) warn(w, 'fast', 1.15, 32, .55); }
    else { steer(o, aim, m === 'near' ? 2.0 : 1.5, me.V + clamp((-x - base) * .55, -55, 110), dt); if (!P.ring && t > .3 && t > P.next) { const n = P.shots, last = m === 'far' ? n > 1 : n > 2; if (!last) { warn(w, m, m === 'far' ? n ? .95 : 1.15 : [1.15, 1.0, .9][n], m === 'far' ? 27 : 20, m === 'far' ? .32 : .42); P.next = t + 99; } } if (P.ring) P.next = t + .32; }
    if (d < 900) o.nose = aim; if (m === 'near') P.grip -= dt * (Math.max(0, JUKE.sway(me) - .3) * .30 + (me.move && DODGE[me.move.id] ? me.move.id === 'scissors' ? .30 : .10 : 0) + (me.thr < .3 ? .14 : 0));
    if (P.ring) return; const out = m === 'fast' ? x > 6 || t > 7 : m === 'far' ? P.shots > 1 || P.res?.book : P.grip <= 0 || P.shots > 2; if (!out) return; o.trigger = false; const book = !!P.res?.book || m === 'near' && P.grip <= 0;
    if (m === 'far' && !book) { turnTo_(w, 'fast'); P.next = 0; return; } P.fooled = book ? 1 : 0; turnTo_(w, 'past'); return;
  }
  if (P.mode === 'past') {                    // 前へ抜けた後。1秒ほど鋭く切り返しては、少しの間まっすぐ飛ぶ。まっすぐの間が狙い目。定石で外した後(fooled)は、しばらく勢いを殺される。ft: 前に出てからの秒
    if (x > 40) P.ft += dt; if (!P.by && x > 2) { P.by = 1; if (P.n) tell(w, 'by', { o, near: d < 90, fooled: P.fooled }); } const F = P.fooled && P.ft < 4.0, cut = P.dealt - P.armor, T = P.fooled ? 6.6 : P.n ? 5.2 : 4.4, gap = F ? 104 : 168 + 34 * Math.sin(t * .9), V = x < gap * .72 && P.ft < 1.4 ? me.V + clamp((gap - x) * .6, 30, x < 0 ? 140 : 105) : lerp(F ? 130 : 154, me.V, .55) + clamp((gap - d) * .42, -24, 44), A = F ? .15 : .34 + Math.min(P.n, 4) * .025, jt = P.ft / 1.95, u = P.ft - P.at, turn = P.dance === 'turn' && u > 0 && u < 3.2 ? P.way * (u < 1.7 ? .62 : -.62) : 0, sw = turn || (jt % 1 < .54 ? A * P.way * ((jt | 0) % 2 ? -1 : 1) : 0), h = clamp((Math.max(low, me.pos[1] - 26 - Math.min(P.ft * 9, 30) - clamp((me.pos[1] - 2050) * .3, 0, 240)) - o.pos[1]) / 210, -.36, .34), roll = P.dance === 'roll' && u > 0 && u < 1.05 ? u / 1.05 * 2 * PI * P.way : 0;
    steer(o, norm(add(mul(f, 1), add(mul(r, sw + homeward(me) - clamp(z / 430, -.5, .5)), [0, h + .08 * Math.sin(t * 1.9) + (roll ? -.34 * Math.sin(roll * P.way) : 0), 0]))), 1.2, V, dt, roll); apart(o, me, 17);
    if (P.dance === 'brake' && u > 0 && x > 50 && x < 270 && Math.abs(z) < x * .55) return void turnTo_(w, 'brake', { side: P.way }); if (P.ft > T || cut > (P.fooled ? 13 : 9) || t > 4.2 && x < 0 || t > 11) turnTo_(w, 'hook'); return;
  }
  if (P.mode === 'brake') {                   // 急に止まる。そのまま追えば行き過ぎて、後ろを取られる
    const D = norm(add(mul(f, 1), add(mul(r, .10 * P.side - clamp(z / 500, -.3, .3)), [0, t < 1.1 ? .40 : t < 2.4 ? .10 : -.02, 0]))); steer(o, D, 1.4, t < 5.2 ? 86 : 150, dt); apart(o, me, 17); if (x < -14) { tell(w, 'by', { o, near: d < 70 }); turnTo_(w, 'near'); P.next = .5; P.last = 'near'; return; } if (t > 5.4 || t > 4.2 && x > 70) { P.fooled = 1; turnTo_(w, 'past'); tell(w, 'missed', { o }); } return;
  }
  if (P.mode === 'six') {                     // 真後ろに張り付く。どう避けても付いてくる
    const s = aimPoint(w, o), aim = norm(add(s, mul(cross(s, UP), Math.sin(w.t * 2.7) * .004))); steer(o, aim, 2.2, me.V + clamp((-x - 205) * .6, -50, 110), dt); if (d < 900) o.nose = aim; if (!P.ring && t > P.next && -x < 330) { warn(w, 'near', P.shots ? 1.15 : 1.5, 27, .42); P.next = t + 99; } if (P.ring) P.next = t + .62; return;
  }
  if (P.mode === 'sign') {                    // 前へ出て、水平に戻り、翼を左右に2度
    const [, q] = sd(o.pos), up = t > stay(P) ? smooth((t - stay(P)) / 1.2) : 0; steer(o, norm(add(LAST.f, add(mul(LAST.r, clamp(-q / 520, -.10, .10) - .5 * up), [0, clamp((me.pos[1] + 4.2 - o.pos[1]) / 160, -.14, .12) + .5 * up, 0]))), .8, me.V + clamp(((up ? 420 : 50) - x) * .8, -45, 90), dt, rock(t)); return;
  }
  if (P.mode === 'sink') { const D = norm(add(mul(f, 1), add(mul(r, .12 * Math.sin(t * 1.4)), [0, t < .8 ? .12 : -.62, 0]))); steer(o, D, 1.3, me.V + clamp((330 - d) * .3, -20, 70), dt, t < .9 ? t / .9 * PI : t < 1.7 ? PI * (1 - (t - .9) / .8) : 0); if (o.pos[1] < 760) o.pos[1] = 760; }
}
/* 谷の道。前もって決めた [道のり, 川の中心からの横のずれ, 川からの高さ]。撃たれれば、小さく切り返す */
const LINE = [[0, 0, 330], [700, 8, 240], [1000, -20, 130], [1350, 34, 84], [1700, -30, 70], [2050, -18, 64], [2450, -12, 60], [2800, 30, 84], [3150, 20, 92], [3560, 62, 120], [3950, 10, 84], [4300, -28, 60], [4650, -30, 62], [5000, -24, 64], [5350, 32, 92], [5700, 38, 70], [6050, -22, 62], [6400, -16, 64], [6800, -8, 72], [7150, -6, 88], [PASS_S, 0, 98], [7740, 0, 112], [8050, 0, 172], [8350, 0, 240], [8650, 0, 290], [8840, 0, 300]];      // 切り返しと、まっすぐ飛ぶ所を交互に
const line = s => { let i = 0; while (i < LINE.length - 2 && s > LINE[i + 1][0]) i++; const q = curve(LINE.map(([a, u, h]) => [a, [0, h, u]]), s); return [q[2], q[1]]; };
function road(o, w, dt) {
  const P = w.play, R = o.rail, me = w.me, V = P.rev; if (V && V.st < 3 && P.beat === 'gorge') return over(o, w, dt, V); P.sm = PEAKS.near(o.pos, P.sm).s; const gap = P.sm - (P.sp ?? 0), rest = clamp((P.sm - 700) / 500, 0, 1), want = P.gap = lerp(270, 184 + 34 * Math.sin(P.sm / 520), rest), Vt = P.beat === 'rise' ? 214 : clamp(lerp(160, me.V * clamp(dot(me.f, PEAKS.at(P.sp ?? 0).f), .5, 1), .62) + (want - gap) * .34, 100, 250) * (R.wait > 0 ? .84 : 1); if (R.wait > 0) R.wait -= dt;
  R.jt = (R.jt || 0) - dt; const hot = P.hits > (R.h || 0); R.h = P.hits; if (hot && R.jt <= 0) { R.jt = rnd(w, 1.9, 2.5); R.jw = w.rnd() < .5 ? -1 : 1; } R.j = (R.j || 0) + ((R.jt > .9 ? (R.jw || 0) * 34 : 0) - (R.j || 0)) * Math.min(1, dt * 2.6); track_(o, P.sm, R.j, 0, Vt, dt);
}
/* 川に沿った線の、少し先を見て追う。撃たれた時は、機体を傾けて左右へかわす */
function track_(o, s, j, up, V, dt, top) { if (!o.air) FLYER.take(o); const L = o.V * 1.12 + 26, q = PEAKS.at(s + L), [u, h] = line(s + L), T = add(q.p, add(mul(q.r, clamp(u + j, -78, 78)), [0, h + up, 0])); if (top !== undefined) T[1] = Math.max(T[1], top); FLYER.pilot(o, norm(sub(T, o.pos)), V, dt, { g: 8.6, p: 3.1, k: 2.5, soft: .012, up: 15, down: -24, floor: 24 }); }
/* 決めた点を通す。向きは動いた方へ、少し遅れて。道の決め方が替わった時(key)は、その時のずれを1秒ほどかけて消す */
function along(o, T, dt, key, lift = 0) { const R = o.rail; o.air = null; if (R.key !== key) { if (R.key) R.off = sub(add(o.pos, mul(o.f, o.V * dt)), T); R.key = key; } if (R.off) { T = add(T, R.off); R.off = len(R.off) < .3 ? null : mul(R.off, Math.exp(-dt * 1.7)); } const g = groundAt(T[0], T[2]) + 24; if (T[1] < g) T[1] = g; const f0 = o.f, v = sub(T, o.pos), l = len(v), D = l > .05 ? mul(v, 1 / l) : o.f, f1 = JUKE.turnTo(o.f, lift ? norm(add(D, [0, lift, 0])) : D, 3.2 * dt); o.V = l / Math.max(dt, 1e-4); lean(o, f0, f1, dt); o.pos = T; o.ground = g - 24; }
/* 谷で頭の上を越え、後ろへ回る。st: 0 前で急に止まる  1 後ろから撃つ  2 また上を抜けて前へ  3 終わり。0 の間に行き過ぎずにいれば、あきらめてまた逃げる。ただし先で、もう1度だけ、前より急に止まる(hard) */
function over(o, w, dt, V) {
  const P = w.play, me = w.me; V.t += dt; const gap = P.sm - P.sp, U = () => { const q = PEAKS.at(P.sm), [u, h] = line(P.sm); return [q, u, h]; };
  if (V.st === 0) {
    if (!V.told) { V.told = 1; tell(w, 'brake', { o }); } if (gap > -26) { P.sm = PEAKS.near(o.pos, P.sm).s; track_(o, P.sm, (V.j = (V.j || 0) + (12 * V.side - (V.j || 0)) * Math.min(1, dt)), 34 * smooth(V.t / 1.5), V.hard ? 84 : 94, dt, gap < 130 ? me.pos[1] + 30 : undefined); } else { o.air = null; P.sm += (me.V - 150) * dt; const [q, u, h] = U(); along(o, add(q.p, add(mul(q.r, u), [0, Math.max(h + 34, P.high + 26), 0])), dt, 'stop'); }      // 空気ブレーキを開いて、少し昇りながら遅くなる。後ろへ抜けた後は見えないので、急いで間を取る
    if (gap < 6 && !V.by) { V.by = 1; tell(w, 'by', { o, near: 1 }); } if (gap < -205) { V.st = 1; V.t = 0; P.shots = 0; P.next = .2; P.grip = 1; P.shape = 'near'; P.used = ''; } else if (V.t > (V.hard ? 6.6 : 6.0) && gap > 14) { V.st = 3; o.rail.v = 100; o.rail.wait = 2.2; if (!V.hard) { P.revAt = Math.max(P.sp + 480, 5150); P.rev = null; } tell(w, 'missed', { o }); } return;
  }
  if (V.st === 1) {
    P.sm = P.sp - 212 + 10 * Math.sin(V.t * 1.7); const [q] = U(); V.u = (V.u ?? P.d) + ((P.d || 0) - (V.u ?? P.d)) * Math.min(1, dt * 1.4); V.h = (V.h ?? P.high) + (P.high - (V.h ?? P.high)) * Math.min(1, dt * 1.6); along(o, add(q.p, add(mul(q.r, clamp(V.u, -70, 70)), [0, Math.max(V.h + 15, 44), 0])), dt, 'six'); o.nose = aimPoint(w, o); if (!P.ring && V.t > P.next) { if (P.shots >= V.max || P.grip <= 0 || P.sp > V.end) { V.st = 2; V.t = 0; V.side = (P.d || 0) > 0 ? -1 : 1; V.slow = P.grip <= .45; return; } warn(w, 'near', [1.1, .95, .86, .86][P.shots], 32, .42); P.next = V.t + 99; } if (P.ring) P.next = V.t + .3; return;
  }
  if (gap < -8) { V.v = me.V + lerp(58, 150, smooth((-gap - 20) / 110)); P.sm += V.v * dt; const [q, u, h] = U(), b = Math.exp(-((gap / 80) ** 2)), k = smooth((gap + 212) / 380), base = add(q.p, add(mul(q.r, lerp(V.u || 0, u, k)), [0, lerp((V.h || 70) + 15, h, k), 0])), top = add(me.pos, add(mul(q.f, gap), add(mul(q.r, 13 * V.side), [0, 17, 0]))); o.air = null; along(o, add(mul(base, 1 - b), mul(top, b)), dt, 'by'); }
  else { P.sm = PEAKS.near(o.pos, P.sm).s; const g_ = V.slow ? 104 : 165; track_(o, P.sm, 13 * V.side * (1 - smooth(gap / 90)), 0, me.V + clamp((g_ - gap) * .42, -20, 58), dt, gap < 45 ? me.pos[1] + 13 : undefined); } if (gap > 0 && !V.by2) { V.by2 = 1; tell(w, 'by', { o, near: 1 }); } if (gap > (V.slow ? 90 : 140)) { V.st = 3; o.rail.v = V.slow ? 150 : 205; o.rail.wait = V.slow ? 2.4 : 0; }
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
/* 自機を傾けて回す。すれ違った側へ回り始め、P.face(line なら 능선 への道)の方へ向いたら終わり。操縦桿に触れたら、その場で返す。カメラの上下(cu)は、機体ほどには傾けない */
function wheel(o, w, dt) {
  const R = o.rail, P = w.play, c = o.cmd || {}, cu = o.cu, f = horiz(o.f); R.t += dt; if (Math.hypot(c.x || 0, c.y || 0) > .3 && R.t > .15 || o.move || !o.alive) { o.rail = o.air = null; o.w = 0; o.pos = mad(o.pos, o.f, o.V * dt); return; }
  const T = R.line ? horiz(lineOf(o)) : P.face || f, a = between(f, T), H = a > 1.35 ? spin(f, UP, (R.line ? -Math.sign(dot(T, cross(f, UP)) || 1) : -R.s) * 1.3) : T, ahead_ = d => { const q = mad(o.pos, H, d); return groundAt(q[0], q[2]); }, y = Math.max(R.line ? LAST.y + 26 : Math.max(topOf(o.pos) + 210, 1330), ahead_(350) + 110, ahead_(800) + 90), D = norm(add(H, [0, clamp((y - o.pos[1]) / 800, -.10, .24), 0])); if (!o.air) FLYER.take(o);
  FLYER.pilot(o, D, 118, dt, { g: 8.4, p: 2.8, k: 1.8, down: -12, up: 9 }); const q = 1 - Math.exp(-dt * 3.4); o.cu = flat(add(mul(flat(cu, o.f), 1 - q), mul(flat(UP, o.f), q)), o.f); o.n = Math.min(o.n, 5.2); if (c.thr !== undefined) o.thr += (c.thr - o.thr) * Math.min(1, dt * 6); o.stall = 0; o.shake = Math.max(0, (o.shake || 0) - dt); if (a < .10 && R.t > .6 || R.t > 10) { o.rail = o.air = null; o.w = 0; }
}
/* 正面から。撃つ間は狙いの方へ飛び、最後は自機のわきを抜ける。機首は、飛んでいる向きから大きくは外れない */
function charge(o, w, dt) {
  const me = w.me, P = w.play, R = o.rail, d = sub(me.pos, o.pos), D = len(d), to = mul(d, 1 / D), r = cross(horiz(o.f), UP), s = R.s || (R.s = dot(d, r) > 0 ? -1 : 1); if (!o.air) FLYER.take(o); const aim = D < 1500 && P.beat === 'joust' ? aimPoint(w, o) : to, wv = P.pass > 1 && !R.up ? .045 * Math.sin(P.t * 2.0 + (R.ph || 0)) * smooth((D - 700) / 500) : 0, side = clamp(24 / Math.max(D, 60), 0, .34) * smooth((560 - D) / 300);
  const T = R.up ? o.f : norm(add(aim, add(mul(r, s * side + wv), [0, side * .55, 0]))); FLYER.pilot(o, T, 216, dt, { g: 8.4, p: 3.2, k: 2.4, soft: .02, up: 14, down: -14 }); if (D < 1300 && !R.up) { const a = between(o.f, aim); o.nose = a < 1e-3 ? o.nose : JUKE.turnTo(o.nose, aim, Math.min(a, .07)); }
}
function count(w) { const P = w.play, me = w.me, none = me.hp > 0 && P.none > 1.5; if ((me.hp <= 0 || none) && P.beat !== 'dead' && P.beat !== 'kill' && P.beat !== 'after' && P.beat !== 'fall' && P.beat !== 'part') { me.move = null; if (none) me.why = 'dry'; else { me.why = me.why || wayOut(me); me.alive = false; me.hitBy = me.hitBy || { by: w.foe, how: 'gun', t: w.t }; } P.from = { in: 'one', dive: 'one', rise: 'joust', gorge: P.save ? 'bend' : 'gorge', sign: 'last' }[P.beat] || P.beat; P.ring = P.sting = null; w.foe.trigger = false; go(w, 'dead'); } }
/* 落とされた後、どこまで減らした所から始めるか */
const keepOf = (P, at) => ({ one: [73, 82, 91].find(v => P.armor <= v) || 100, gorge: FLOOR.one, bend: P.save || FLOOR.one, joust: Math.min(P.armor0 || 40, 40), last: FLOOR.last })[at];
return { tight, startTight, make, set, go, rel, FRONT, SLIDE, PASS_S, SUNWARD, dirOf, FLOOR, START, LAST, ARENA, ROCK, BEAT, line, answer, together, topOf, keepOf, wayOut, swerve, steer, lean, place, sd, spotOf };
})();
