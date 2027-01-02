'use strict';
/* ==================================================================
   狙われることと、相手を決めた道筋で飛ばすこと。画面には依存しない
   w.rush がある時だけ働く。訓練では付けないので、そちらの結果は変わらない
   構え   自分を撃とうとする相手は、撃つ前に少しのあいだ構える。自分を狙って撃てるのは一度に1機だけ(w.rush.atk)
   外れる 撃たれる瞬間までに進路を大きく変えていれば、その1回は外れる(sway)。相手は、その前の1秒の動きが続くと見て待っているため。守りの機動の途中でも外れる(hunt.js の evading)
   기세   続けて良い動きをするほど上がる 0〜100。D C B A S の段があり、連続出撃では点に掛かる。w.rush.keep は組をまたいで残る分
   演出役 連続出撃だけ(w.rush.dir)。画面に映らない所を通して真後ろへ送り込む。だれを、いつ送るかは hunt.js
   決まり手 エースは1人に1つ、自分だけの攻め方を持つ(TRICK)。ほかの相手の攻撃と交互に使う
   続けて見逃した数(w.rush.keep.skip)。避ければ 0 に戻る。見逃すほど次の1回が重くなる(w.rush.grow)
   機体に付ける物: pup 決めた道筋を飛ばされている相手  daze 面食らっている秒数  past 撃った後に前へ抜けていく秒数  safe この時刻までは弾が当たらない
   画面に知らせたいことは w.fx に { k: 'rush', what } として積む
   ================================================================== */
const JUKE = (() => {
const WARNED = [1.15, 1.05, .95, .9, .85], EVERY = [9.5, 8.5, 7.5, 6.5, 5.5], TOLL = [5.5, 9, 14, 20, 27];
/* 良い動きで上がる기세 */
const FEAT = { kill: 15, turn: 13, near: 4, hit: .35, bonus: 3, tail: 2.0, slip: 4, shake: 6, swing: 10, book: 5 }, STEPS = [15, 35, 60, 85], RANK = ['D', 'C', 'B', 'A', 'S'], TIMES = [1, 1.2, 1.5, 2, 3];
const OFTEN = { hit: 1, bonus: 1, tail: 1 };      // 続けても減らない物
const tell = (w, what, more) => w.fx.push({ k: 'rush', what, ...more }), eraNo = w => w.run ? Math.min(w.run.era, 4) : 2;
/* 札の枚数(run.js)と、最後の時代を越えてからの段数 */
const card = (w, id) => w.run ? has(w.run, id) : 0, past = w => w.run ? Math.max(0, w.run.era - 4) : 0;
const roof = (o, f) => Math.abs(f[1]) > .96 ? flat(o.cu, f) : flat(UP, f);      // f で飛ぶ時の「上」
const turnTo = (a, b, max) => { const g = between(a, b); if (g < 1e-4) return b; const k = g > 3.1 ? cross(a, Math.abs(a[1]) < .9 ? UP : [1, 0, 0]) : cross(a, b); return norm(spin(a, norm(k), Math.min(g, max))); };
/* [時刻, 位置] の点を、なめらかにつなぐ */
function glide(K, t) {
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1], h = b - a, x = clamp((t - a) / h, 0, 1), y = x * x, z = y * x, m = j => { const A = K[Math.max(0, j - 1)], B = K[Math.min(K.length - 1, j + 1)]; return mul(sub(B[1], A[1]), h / (B[0] - A[0])); };
  return add(add(mul(p, 2 * z - 3 * y + 1), mul(m(i), z - 2 * y + x)), add(mul(q, 3 * y - 2 * z), mul(m(i + 1), z - y)));
}

const fresh = () => ({ mo: 0, rank: 0, peak: 0, top: 0, area: 0, T: 0, idle: 0, last: {}, skip: 0 });
/* 自分に向けた攻撃1回で受ける傷の上限 */
const toll = w => { const X = w.rush; return ((X.firm || TOLL[X.era] * (X.toll || 1)) + (X.firm ? 16 : 9) * past(w)) * (w.run?.twist === 'thin' ? 1.4 : 1) * (1 + (X.grow || 0) * Math.min(4, X.keep.skip || 0)); };
/* この1秒で、1秒前の旋回のまま飛び続けた線から横へ何 m それたか。DUCK: [弾が半分外れる, 全部外れる] ずれ。物差しは、その機体が1秒で出せる一番大きなずれ(nimble) */
const DUCK = [.28, .55], nimble = me => .19 * G0 * Math.sqrt(Math.max(1, Math.min(me.nAv, me.p.tol + .5) ** 2 - 1));
function strayed(me) {
  const L = me.trace, i = Math.max(0, L.length - 121), q = L[i], T = (L.length - 1 - i) * STEP; if (!q || T < .5) return 0; const a = mul(sub(mul(q.u, q.n), mad(UP, q.f, -q.f[1])), G0), D = sub(me.pos, add(mad(q.pos, q.f, q.V * T), mul(a, T * T / 2))); return len(mad(D, q.f, -dot(D, q.f))) / (T * T);
}
/* その機体が1秒で出せる一番大きなずれを 1 とする。続けて同じ向きに回っているだけなら 0.1〜0.2、切り返すと 1 を超える */
const sway = me => strayed(me) / nimble(me);
function settle(w, A) {
  const X = w.rush, me = w.me; if (!X.firm || !(A.own || A.hunt) || !me.alive || w.over || quiet(w) || A.jink > 1) return; const d = toll(w) * (A.soft || 1) * (A.jink ? .5 : 1) * .75 ** card(w, 'armor') - Math.max(0, A.hp - me.hp); if (d < 1) return; const h = me.p.hull.body, r = cross(me.nose, me.u);
  me.hp -= d; me.hitBy = { by: A.o, how: 'gun', t: w.t }; if (me.hp <= 0) { me.hp = 0; me.why = 'blast'; } for (let i = 0; i < 3; i++) { const at = [lerp(h[0], h[1], .3 + .2 * i), h[2] + (w.rnd() - .5) * h[3], (w.rnd() - .5) * 2 * h[4]]; w.fx.push({ k: 'hit', pos: add(me.pos, add(mul(me.nose, at[0]), add(mul(me.u, at[1]), mul(r, at[2])))), on: me, by: A.o, he: 1.2, zone: 'body', at }); }
}
/* 戦いの始めに、画面が呼ぶ。firm 避け損ねた1回の重さ  grow 続けて見逃した時の増え方  base 自分の弾の効き目  pace 狙われる間隔 */
function on(w, more) {
  const e = eraNo(w), first = w.run && !w.run.no; w.rush = { dir: !!w.run, era: e, next: w.t + (first ? 4.2 : 4.6), free: w.t + 2, atk: null, pass: null, me: w.me, burn: 0, id: 0, eye: null, calm: false, keep: w.run ? w.run.rush || (w.run.rush = fresh()) : fresh(), hits: w.me.hits, hp: w.me.hp, ouch: 0, near: {}, grade: 'D', pair: null, hunter: null, risk: 0, last: 0, gl: -9, lure: 0, open: 0, stay: 0, cried: 0, n: { trick: {}, atk: 0, own: 0, slip: 0, lost: 0, hurt: 0, hurtN: 0 }, ...more }; w.rush.keep.idle = 0; grade(w); return w.rush;
}
/* 画面に映っていない所か。eye はページが毎フレーム入れるカメラの位置・向き・画角の半分。ない時(画面なしの道具)は、機首から前を見ていると考える */
function unseen(w, p, pad = .10) { const E = w.rush.eye, me = w.me, d = sub(p, E ? E.p : me.pos); return between(E ? E.f : me.nose, norm(d)) > (E ? E.a : .80) + pad; }

/* ---------- 毎ステップ ---------- */
function step(w, dt) {
  const X = w.rush, me = w.me; if (X.me !== me) { X.me = me; drop(w); }      // 落とされて僚機を引き継いだ
  mood(w, dt); for (const o of w.all) if (o.team && !o.net) o.tk = 0;
  if (w.over || quiet(w) || !me.alive) { X.pair = null; if (X.atk) drop(w); X.pass = null; if (w.over || !me.alive) return; }
  if (!me.fire) X.burn = 0; else if ((X.burn += dt) > 2.8) douse(w);      // 自分の火は、ほうっておいても3秒ほどで消える
  if (X.was && w.t > X.was.t) { const d = Math.max(0, X.was.hp - me.hp); X.n.hurt += d; if (!X.was.own) X.n.hurtN += d; X.was = null; }
  HUNT.step(w, dt); if (faceoff(w)) DUEL.guard(w); else if (X.atk) press(w, dt); else if (X.dir && !quiet(w)) { X.pair = null; if (!bait(w, dt)) direct(w, dt); }
}
function douse(w) { if (!w.me.fire) return; w.me.fire = 0; w.rush.burn = 0; w.me.lit_ = 0; tell(w, 'out'); }
/* 攻撃を1段ずつ進める。come 見えない所を回ってくる → call 「여섯시!」 → wind 構え → fire 撃つ */
function press(w, dt) {
  const X = w.rush, A = X.atk, o = A.o, me = w.me; if (!o.alive || gone(o)) return drop(w); A.t += dt;
  if (A.st === 'come') {
    if (A.prep ? A.t < A.prep : A.t < A.come || between(o.pup.b, mul(me.f, -1)) > (A.kind === 'slash' ? 1.15 : A.kind === 'hunt' ? .9 : .5)) return; if (A.kind === 'bait') { X.atk = null; X.last = 1; X.next = w.t + 7; X.open = w.t + 5; return goBy(w, o); } if (A.kind === 'hunt') { X.atk = null; return HUNT.loose(w, o); } if (A.kind) cry(w, o, A.kind); if (A.kind === 'slash') return swoop(w, A);
    A.t = 0; if (A.kind === 'two') { A.st = 'two'; return; } A.st = 'call'; X.n.atk++; X.n.own++; if (!A.kind) tell(w, 'six', { o }); return;
  }
  if (A.st === 'call') { if (A.t > A.call) { A.st = 'wind'; A.t = 0; A.left = A.T; tell(w, A.kind === 'more' ? 'again' : 'wind', { o }); } return; }
  if (A.st === 'two') return salvo(w, A); if (A.st === 'turn') { if (o.pup.t >= o.pup.end) { swoop(w, A); tell(w, 'again', { o }); } return; }
  A.left -= dt; if (!A.own && w.t - A.seen > .3) return drop(w, 1);
  if (A.st === 'wind' && A.left <= 0) { A.st = 'fire'; A.hp = o.tameHp = me.hp; if (A.soft) o.tameHp += (1 - A.soft) * toll(w); if (A.own || A.hunt) { const s = A.hunt && X.hunter ? Math.max(X.hunter.sway, sway(me)) : sway(me); A.jink = s > DUCK[1] || HUNT.evading(me) ? 2 : s > DUCK[0] ? 1 : 0; if (A.jink > 1) { X.n.slip++; me.safe = Math.max(me.safe || 0, w.t + (A.burst || .8) + .35); feat(w, 'slip'); me.hp = Math.min(100, me.hp + 6 * card(w, 'breath')); } } tell(w, 'fire', { o }); }      // soft: 続けて来る攻撃は、1回あたりの傷を軽くする
  if (A.own || A.hunt) o.tame = w.t + 1.6; if (A.st === 'fire' && A.left < -(A.own || A.hunt ? A.burst : 1.1)) { X.was = { hp: A.hp, t: w.t + .8, own: A.own }; settle(w, A); if ((A.own || A.hunt) && !A.jink) X.keep.skip = (X.keep.skip || 0) + 1; if (A.jink > 1) { X.keep.skip = 0; tell(w, 'slip', { o }); } if (A.hunt && X.hunter) X.hunter.shots++; if (A.more > 0) { A.st = 'turn'; return; } finish(w); if (A.own && o.pup && o.pup.k === 'stalk') { goBy(w, o); if (A.jink > 1) o.pup.fooled = 1; } if (X.pair) relay(w, .10); }
}
function finish(w) { const X = w.rush; X.atk = null; X.free = w.t + [3.6, 3.2, 2.8, 2.4, 2.1][X.era] * (X.pace || 1); X.next = Math.max(X.next, w.t + every(w)); }
function drop(w, lost) { const X = w.rush, A = X.atk; X.atk = null; if (!A) return; if (A.o.pup) letFly(w, A.o); X.free = w.t + .9; if (lost) X.n.lost++; tell(w, 'gone', { o: A.o }); }
/* 相手(人)が、自分に掛かった敵を撃ってくれた。攻撃は途切れ、敵はしばらくふらつく(duo.js から) */
function foil(w, o) { const X = w.rush, A = X?.atk; if (!A || A.o !== o || A.st === 'fire' && A.left < -.35) return false; X.atk = null; if (o.pup) letFly(w, o); o.daze = Math.max(o.daze || 0, 2.4); X.free = w.t + 1.4; X.next = Math.max(X.next, w.t + every(w)); X.pair = null; return true; }
const every = w => { const X = w.rush, L = w.them.filter(o => o.alive && !o.net), ace = L.some(o => o.ace); return Math.max(3.0, EVERY[X.era] - .6 * past(w)) * (X.pace || 1) * (w.me.p.shy || 1) * (.85 + .3 * w.rnd()) * (ace ? .8 : w.net ? .85 : L.length < 2 ? 1.35 : 1) * (w.me.hp < 35 ? 1.25 : 1); };

/* 自分を撃とうとしている相手を、撃つ前に構えさせる(ai.js の foePilot から)。返り値が true の間だけ撃つ */
function wind(w, o, t, s, aim, dt) {
  const X = w.rush, me = w.me; if (t !== me || !o.team) return aim; let A = X.atk; if (A && (A.o !== o || A.own)) return false;
  if (!A) { if (!aim || !w.hot || w.t < X.free || me.safe > w.t || quiet(w)) return false; X.n.atk++; const T = windOf(w, o); A = X.atk = { id: ++X.id, o, own: false, hunt: X.hunter?.o === o, st: 'wind', t: 0, T, left: T, slip: 0, seen: w.t, burst: .62 + .06 * X.era }; tell(w, 'wind', { o }); }
  A.seen = w.t; if (A.st === 'wind') { A.slip = s.off > .60 || s.r > 1200 ? A.slip + dt : Math.max(0, A.slip - dt); if (A.slip > .30) drop(w, 1); return false; }      // 構えている間は、少しくらいずれても狙い続ける
  return aim || A.left > -.40;
}
const windOf = (w, o) => Math.max(1.05, HUNT.RING[w.rush.era] * (w.rush.dir ? 1 : .62) - .045 * past(w)) * (w.run?.twist === 'tight' ? .8 : 1) * (o.ace ? .82 : o.skill === 'vet' ? .9 : 1) * Math.sqrt(w.me.p.shy || 1) + .35 * card(w, 'eye');
/* 自分が誰かに狙われている間は、ほかの相手はミサイルを撃たない */
const busy = w => !!(w.rush.atk || w.me.safe > w.t);

/* ---------- 演出役 ---------- */
/* エースの番を作る。画面の中にいる時は、少し待ってから、すれ違わせて視界の外へ出す。それでもだめなら、ほかの相手に任せる */
function direct(w, dt) {
  const X = w.rush, me = w.me; if (X.hunter || X.last || w.t < X.next || w.t < X.free || inbound(w, me)) return; const far = o => len(sub(o.pos, me.pos)), o = w.them.find(o => o.ace && able(o) && far(o) < (w.bvr ? 3500 : 5200)); if (!o || scheme(w, o)) return;
  if (!unseen(w, o.pos) && (X.stay += dt) < 4.5 && X.stay > (BAIT[o.ace] ? 3 : .8) && !X.pass && !(far(o) < 620 && me.firing)) X.pass = { o, t: 0, side: w.rnd() < .5 ? -1 : 1 };
}
/* 見えない所を通して、真後ろへ送り込む */
function send(w, o, kind) {
  const X = w.rush, me = w.me, P = sub(o.pos, me.pos), r = len(P) || 1, b = mul(P, 1 / r), T = windOf(w, o); X.pass = null; X.last = X.stay = 0;
  X.atk = { id: ++X.id, o, own: true, st: 'come', t: 0, come: clamp(r / 2600 + between(b, mul(me.f, -1)) / 4.5, .5, 1.7), call: WARNED[X.era] * (o.ace ? .85 : 1), T, left: T, burst: .62 + .06 * X.era, slip: 0, hp: me.hp };
  seize(w, o); if (kind) { X.atk.kind = kind; o.pup.side = (w.rnd() < .5 ? -1 : 1) * (.3 + .3 * w.rnd()); }
}
/* 相手を、決めた道筋で飛ばす用意。まずは今いる所から */
function seize(w, o) { const P = sub(o.pos, w.me.pos), d = len(P) || 1; o.pup = { k: 'stalk', b: mul(P, 1 / d), d, d0: d, t: 0 }; o.move = null; o.past = 0; Object.assign(o.ai, { mode: 'fight', plan: null, rest_: 0, lost: 0, blind: 0, flee: 0, nx: 0, ny: 0 }); o.tgt = w.me; if (o.p0) { o.p = o.p0; o.p0 = null; } }
/* 撃ち終わった相手。自分の脇を追い越して前へ出る。避けなかった時も、撃ち返す機会は残る */
function goBy(w, o, T = 1) { const P = o.pup || {}, me = w.me, p = me.pos, f = me.f, u = roof(me, f), r = cross(f, u), S = sub(o.pos, p), z = dot(S, r), s = Math.abs(z) > 4 ? Math.sign(z) : w.rnd() < .5 ? -1 : 1, k = room(me, o), at = (x, y, z) => add(mul(f, x), add(mul(u, y), mul(r, z * s))); o.pup = P.front ? { k: 'by', t: 0, K: [[0, S], [.26, at(80, 8, 24 * k)], [.40, at(4, 9, 28 * k)], [.60, at(-120, 10, 28 * k)], [1.05, at(-420, 40, 30)]], s, front: 1 } : { k: 'by', t: 0, end: 1.05 * T, K: [[0, S], [.45, at(-120, 6, 30 * k)], [.85, at(8, 9 * k, 40 * k)], [1.05, at(64, 11 * k, 42 * k)]].map(([t, p]) => [t * T, p]), s }; }
const room = (a, b) => clamp((a.p.b + b.p.b) / 21, .9, 1.5);
/* 決めた道筋から、ふつうの飛行へ戻す */
function letFly(w, o, V) { const me = w.me; o.pup = null; o.V = clamp(V || o.V, o.Vs * 1.35, o.p.vne / 3.6 * 1.1); o.f = norm(o.f); o.nose = o.f; o.u = o.cu = roof(o, o.f); o.n = 1; o.w = 0; o.aoa = 0; o.stall = 0; o.trace = []; o.ai.mode = 'fight'; o.ai.plan = null; }

/* 相手の操縦(stepFight から)。null ならいつもの頭で飛ぶ */
function mind(w, o, dt) {
  const X = w.rush, me = w.me; if (!o.team || o.ward) return null; const yp = mad(UP, o.f, -o.f[1]);
  if (o.pup) { const A = X.atk; return { L: yp, fire: !!(A && A.o === o && A.own && A.st === 'fire'), thr: 1 }; }
  if (o.daze > 0) { o.daze -= dt; const r = cross(o.f, roof(o, o.f)), v = me.V + 5 - o.V, up = saveFrom(o, .5); return { L: up || add(yp, add(mul(r, Math.sin(w.t * 5.2) * .35), mul(roof(o, o.f), clamp((.05 - o.f[1]) * 3, -.5, .8)))), fire: false, thr: clamp(.5 + v / 18, .05, 1), brake: v < -14 ? 1 : 0 }; }
  if (o.past > 0) { o.past -= dt; const r = cross(horiz(o.f), UP), up = saveFrom(o, .6), v = me.V + 4 - o.V; return { L: up || toward(o, norm(add(horiz(o.f), add(mul(r, .22 * o.pastS), [0, .10, 0]))), 2.6), fire: false, thr: clamp(.6 + v / 22, .05, 1), brake: v < -22 ? 1 : 0 }; }
  if (X.pass && X.pass.o === o) {              // 自分へ向き直り、脇をすれ違う。この間だけ機体の限りを上げる
    if (!o.p0) { o.p0 = o.p; o.p = { ...o.p, best: null, tol: o.p.tol * 1.55, nMax: o.p.nMax * 1.5, CL: o.p.CL.map(([m, c]) => [m, c * 1.5]), roll: o.p.roll.map(([v, d]) => [v, d * 1.5]) }; } const S = sub(me.pos, o.pos), r = len(S), T = r / Math.max(80, o.V + me.V * .6), side = cross(norm(S), UP), P = add(mad(me.pos, me.f, me.V * Math.min(T, 4) * .8), add(mul(side, 46 * X.pass.side), [0, 12, 0])), up = saveFrom(o, .6);
    return { L: up || toward(o, norm(sub(P, o.pos)), 99), fire: false, thr: 1 };
  }
  if (o.p0) { o.p = o.p0; o.p0 = null; } return HUNT.mind(w, o, dt);
}

/* ---------- エースの決まり手 ---------- */
/* どれも同じ輪で知らせる。完璧に避ければ相手が長く面食らう
   늙은 여우 brake 後ろに付かれると急に速さを殺し、頭上を越えて真後ろへ回る   혼초 slash 上から続けて3回切り込む。1回ごとに輪が1つ   쌍둥이 twin 1機目のすぐ後に2機目(more)が来る
   그림자 two ミサイルを2発続けて撃ち、その後を追ってくる。2発目を避ければ前へ飛び出す   교관 read 長く撃たれると横転で外し、そのまま真後ろへ回って撃ち返す */
const TRICK = { fox: 'brake', honcho: 'slash', twinA: 'twin', twinB: 'twin', shade: 'two', tutor: 'read' }, BAIT = { fox: 1, tutor: 1 }, able = o => o.alive && !o.net && !gone(o) && !o.pup && !(o.daze > 0) && !(o.past > 0);
const axes = (f, u) => ({ f, u, r: cross(f, u) }), put = (G, q) => add(mul(G.f, q[0]), add(mul(G.u, q[1]), mul(G.r, q[2]))), take = (G, v) => [dot(v, G.f), dot(v, G.u), dot(v, G.r)];
/* 画面には言葉と輪、無線はその戦いで初めての時だけ */
function cry(w, o, id) { const X = w.rush, q = X.n.trick[id] || (X.n.trick[id] = [0, 0]); q[0]++; X.last = 1; tell(w, 'trick', { o, id }); if (w.run && !X.cried) { X.cried = 1; talk(w, (X.pair || o).ace, 'trick', 9); } }
/* 演出役がエースの番に呼ぶ。始められたら true。여우と교관は、わざと自分の脇を抜けて目の前に出て、こちらの動きを待つ(bait) */
function scheme(w, o) {
  const X = w.rush, me = w.me, k = TRICK[o.ace], S = sub(o.pos, me.pos), r = len(S), hid = unseen(w, o.pos); if (w.t < 3) return false;
  if (k === 'slash') { if (!hid && (r > 2400 || dot(S, me.f) < r * .4)) return false; send(w, o); Object.assign(X.atk, { kind: k, more: hid ? 3 : 2, soft: .45, burst: .42 }); if (!hid) { const T = X.atk.prep = clamp((r - 500) / 800, .5, 1.9), G = axes(horiz(me.f), UP), q = take(G, S); o.pup = { k: 'path', t: 0, G, T: 0, end: T, K: [[0, q], [T * .55, [lerp(q[0], 620, .62), Math.max(q[1], 0) * .4 + 190, q[2] * .5]], [T, [620, 470, 0]]] }; } return true; }      // 見えている時は、前で急に上がってから切り込む
  if (BAIT[o.ace]) { if (!hid) return false; send(w, o); X.atk.kind = 'bait'; return true; }
  if (k === 'two') { const A = slung(o)[0]; if (!hid || !A) return false; send(w, o); X.atk.kind = k; o.msl = A; A.n = Math.max(2, A.n); return true; }
  if (k === 'twin') { const b = w.them.find(q => q !== o && TRICK[q.ace] === k && able(q)); if (!b) return false; const [p, q] = hid ? [o, b] : [b, o]; if (!unseen(w, p.pos)) return false; send(w, p); Object.assign(X.atk, { kind: k, soft: .4 }); const front = !unseen(w, q.pos); seize(w, q); q.pup.front = front; q.pup.side = (w.rnd() < .5 ? -1 : 1) * (front ? 1 : .42); X.pair = q; return true; }
  return false;
}
/* 여우は後ろに付かれるのを、교관は長く撃たれるのを待っている。始めたら true */
function bait(w, dt) {
  const X = w.rush, me = w.me, o = w.them.find(o => BAIT[o.ace] && o.alive && !o.net && !gone(o) && !o.pup && !(o.daze > 0)); if (!o || w.t < 3 || w.t < X.free || w.t > X.open && (X.last || w.t < X.next - 4) || inbound(w, me)) { X.lure = 0; return false; }
  const fox = o.ace === 'fox', S = sub(o.pos, me.pos), r = len(S), off = between(me.nose, norm(S)), m = !fox && r < 1500 && off < .7 && w.missiles.find(m => m.by === me && m.tgt === o && len(sub(o.pos, m.pos)) < 230); if (m) { lose(m, 'turn'); m.dud = 1; vault(w, o, 'read'); return true; }      // 교관は、飛んできたミサイルも読む
  const u = HUNT.wide(me) * 1.1, back = r > 90 && r < 620 * u && off < .62 && between(o.f, me.f) < 1.25, k = fox ? back ? 1 : -.8 : me.firing && r < 1000 && aimAt(me, o, 0).err < .16 ? 1.8 : back ? .5 : -1; X.lure = Math.max(0, X.lure + k * dt); if (X.lure < 1) return false;      // 교관は、撃たれている時間を濃く数える
  X.lure = 0; vault(w, o, fox ? 'brake' : 'read'); return true;
}
/* 前にいた相手が、急に速さを殺して頭上を越え、真後ろに付く。read はその前に横転で弾を外す */
function vault(w, o, id) {
  const X = w.rush, me = w.me, f = me.f, G = axes(f, roof(me, f)), q = take(G, sub(o.pos, me.pos)), s = Math.abs(q[2]) > 6 ? Math.sign(q[2]) : w.rnd() < .5 ? -1 : 1, h = id === 'read' ? .55 : 0, T = windOf(w, o) + .55, D = T * .86, y = 19 * room(me, o), a = h ? [q[0] * .92, q[1] * .4 + 4, q[2] * .5 + s * 46] : q; seize(w, o); X.pass = null;
  X.atk = { id: ++X.id, o, own: true, kind: id, st: h ? 'call' : 'wind', t: 0, call: h, T, left: T, burst: .62 + .06 * X.era, hp: me.hp, soft: .75 }; X.n.atk++; X.n.own++; if (h) { o.safe = w.t + h + .2; o.sure = 1; }
  o.pup = { k: 'path', t: 0, G, h, s, D, end: h + D, roll: Math.atan2(dot(o.u, G.r), dot(o.u, G.u)), K: [[0, q], ...(h ? [[h * .5, [q[0] * .97, q[1] * .7 + 15, q[2] * .8 + s * 26]], [h, a]] : []), [h + D * .26, [a[0] * .80, Math.max(a[1], 0) * .7 + 12, a[2] * .8]], [h + D * .48, [a[0] * .33, y + 7, a[2] * .4]], [h + D * .63, [-6, y, s * 9]], [h + D * .84, [-172, y, s * 6]], [h + D, [-268, 22, 0]]] }; cry(w, o, id);
}
/* 切り込みの1回分。前か後ろの上から撃ちながら脇を抜け、反対側の上へ上がる */
function swoop(w, A) {
  const X = w.rush, me = w.me, o = A.o, G = axes(horiz(me.f), UP), q = take(G, sub(o.pos, me.pos)), d = q[0] < 0 ? -1 : 1, s = A.s = -(A.s || (w.rnd() < .5 ? -1 : 1)), T = A.T = A.left = windOf(w, o) + .35; A.st = 'wind'; A.t = 0; A.id = ++X.id; A.more--; X.n.atk++; X.n.own++;
  o.pup = { k: 'path', t: 0, G, T: T + A.burst + .02, end: T + 1.85, K: [[0, q], [T, [d * 215, 190, s * 40]], [T + .38, [d * 62, 50, s * 25]], [T + .50, [d * 6, 4, s * 21]], [T + .64, [-d * 66, -34, s * 20]], ...(A.more ? [[T + 1.0, [-d * 250, -40, s * 10]], [T + 1.38, [-d * 430, 110, 0]], [T + 1.85, [-d * 520, 400, 0]]] : [[T + .95, [-d * 190, -30, s * 14]], [T + 1.4, [-d * 285, -8, s * 10]]])] }; if (!A.more) o.pup.end = T + 1.4;      // 最後の1回は、目の前に抜けて止まる
}
/* 2発続けて撃つ。両方が片づくまで見届けてから、脇を抜ける。フレアには騙されにくい(tried) */
function salvo(w, A) {
  const X = w.rush, o = A.o, me = w.me, L = A.L || (A.L = []); if (L.length < 2 && A.t > .30 + L.length * (X.calm ? 1.7 : .8)) { const m = fox(w, o, me); m.tame = .3; m.tried = 30; L.push(m); X.n.atk++; X.n.own++; }
  if (L.length < 2 || A.t < 8 && L.some(m => m.live && m.tgt === me)) return; finish(w); goBy(w, o);
}
/* 쌍둥이の2機目。1機目が済んだら、wait 秒おいて自分の輪を始める */
function relay(w, wait) { const X = w.rush, o = X.pair; X.pair = null; if (!o || !o.alive || gone(o) || !o.pup || w.over || w.cleared) return; const T = windOf(w, o) + .24; X.atk = { id: ++X.id, o, own: true, kind: 'more', st: 'call', t: 0, call: wait, T, left: T, burst: .6, hp: w.me.hp, soft: .4 }; X.n.atk++; X.n.own++; }
/* 決まり手の道筋。q は自分を中心にした[前, 上, 右]。G はその向きの基準で、始めた時のまま変えない(vault だけは、途中から今の自分の向きへ移す) */
function path(o, w, dt) {
  const P = o.pup, X = w.rush, me = w.me, A = X.atk, C = me.pos, f = me.f, q = glide(P.K, P.t += dt); let p = put(P.G, q); if (!P.D) {
    place(o, add(C, p), dt); if (P.t < P.T) { const s = aimAt(o, me, .10); o.nose = turnTo(o.nose, wobble(o, s.a, .0040, dt, w.rnd), (P.t < P.T - .7 ? 5 : 9) * dt); } else o.nose = turnTo(o.nose, o.f, 7 * dt); o.u = flat(norm(add(o.u, mul(roof(o, o.nose), dt * 5))), o.nose); o.cu = o.u; o.n = P.t < P.T ? 3 : 6; o.w = 0; o.thr = 1;
    if (P.t >= P.end && !(A && A.o === o && (A.st === 'turn' || A.st === 'come'))) { const ahead = dot(sub(o.pos, me.pos), me.f) > 0; if (ahead) o.f = norm(add(me.f, [0, .06, 0])); letFly(w, o, ahead ? me.V + 14 : 9e9); if (ahead) { o.past = 2.4; o.pastS = 1; } } return true;
  }
  if (!A || A.o !== o) { o.f = me.f; letFly(w, o, me.V); return false; } const N = axes(f, roof(me, f)), k = P.u = clamp((P.t - P.h) / P.D, 0, 1), e = smooth(k / .72); p = add(mul(p, 1 - e), mul(put(N, q), e)); place(o, add(C, p), dt);
  const c = curve([[0, 0], [.22, 1.05], [.52, .95], [.82, .22], [1, 0]], k), turn = P.h ? 2 * PI * P.s * smooth(P.t / P.h) : 0, n = norm(add(mul(N.f, Math.cos(c)), mul(N.u, Math.sin(c)))); o.nose = turnTo(o.nose, n, 9 * dt); o.u = flat(spin(add(mul(N.u, Math.cos(c)), mul(N.f, -Math.sin(c))), n, P.roll * (1 - smooth(P.t / .25)) + turn), o.nose); o.cu = roof(o, o.nose); o.w = 0; o.n = k > 0 && k < .8 ? 8 : 3; o.thr = k < .7 ? 0 : 1;
  if (P.t >= P.end) { const S = sub(o.pos, C), d = len(S); o.pup = { k: 'stalk', b: mul(S, 1 / d), d, d0: d, t: 0 }; } return true;
}

/* ---------- 決めた道筋 ---------- */
/* fly() の代わりに機体を動かす。位置の差から本当の速さと向きを出すので、描画のこま送りの間もなめらかにつながる */
function move(o, w, dt) { return o.pup.k === 'stalk' ? stalk(o, w, dt) : o.pup.k === 'path' ? path(o, w, dt) : ride(o, w, dt); }
function place(o, p, dt, cap) { const g = groundAt(p[0], p[2]) + 14; if (p[1] < g) p = [p[0], g, p[2]]; const v = mul(sub(p, o.pos), 1 / dt), V = len(v); o.pos = p; if (V > 20) { o.f = mul(v, 1 / V); o.V = Math.min(V, cap || 9e9); } o.ground = g - 14; o.age++; o.stall = 0; o.M = o.V / soundV(p[1]); }
/* 真後ろの筋が山に掛かる時は、尾根の上を越えてくる高さまで持ち上げる */
function clearBack(me, f, u) { for (const v of [.05, .13, .22, .33, .46, .62]) { const b = norm(add(mul(f, -1), mul(u, v))); let ok = true; for (const d of [130, 260, 390, 520, 640]) { const p = mad(me.pos, b, d); if (p[1] < groundAt(p[0], p[2]) + 28) { ok = false; break; } } if (ok) return v; } return .8; }
function stalk(o, w, dt) {
  const P = o.pup, X = w.rush, me = w.me, A = X.pair === o ? { st: 'come' } : X.atk; if (!A || A.o !== o && X.pair !== o) { letFly(w, o, me.V); return false; } P.t += dt; const C = me.pos, f = me.f, u = roof(me, f), k = A.st === 'come', up = A.kind === 'slash' ? 1 : 0, far = A.kind === 'hunt'; if ((P.look = (P.look || 0) - dt) <= 0) { P.look = .12; P.want = clearBack(me, f, u); } P.lift = (P.lift ?? P.want) + (P.want - (P.lift ?? P.want)) * Math.min(1, dt * 4); const back = P.front ? norm(add(f, add(mul(u, .10), mul(cross(f, u), .16 * P.side)))) : norm(add(mul(f, -1), add(mul(u, Math.max(P.lift, up)), mul(cross(f, u), P.side || 0))));
  if (P.front) {                             // 前から来る2機目。見えているので、無理のない速さで近づける
    P.b = turnTo(P.b, back, 1.2 * dt); const goal = k ? 900 : A.st === 'call' ? 820 : A.st === 'wind' ? lerp(800, 330, 1 - A.left / A.T) : 240; P.d += clamp(goal - P.d, -760 * dt, 760 * dt);
  } else {
  P.b = turnTo(P.b, back, (k ? 5.5 : 2.2) * dt * clamp(between(P.b, back) / .35, .12, 1)); const goal = k ? up ? 730 : far ? (X.era ? 720 : 780) * HUNT.wide(me) : 640 : A.st === 'two' ? lerp(640, 430, clamp(A.t / 4, 0, 1)) : A.st === 'call' ? lerp(630, 420, A.t / A.call) : A.st === 'wind' ? lerp(420, 300, 1 - A.left / A.T) : lerp(300, 262, clamp(-A.left / A.burst, 0, 1));
  P.d += (goal - P.d) * (1 - Math.exp(-dt * (k ? 5 : 9)));
  } place(o, add(C, mul(P.b, P.d)), dt, P.front ? 0 : me.V * 1.35 + 60);
  const s = aimAt(o, me, .10), sway = .0036 * (1 + Math.abs(me.n - 1) * .22) * (A.st === 'fire' ? 1 : 1.6); o.nose = wobble(o, s.a, sway, dt, w.rnd); o.u = flat(norm(add(mul(u, .5), mul(me.u, .5))), o.nose); o.cu = o.u; o.n = Math.max(1, me.n * .8); o.w = 0; o.thr = 1; return true;
}
/* 自分の脇を抜けていく。自分の位置からの相対の道筋を、時間割どおりにたどる */
function ride(o, w, dt) {
  const P = o.pup, me = w.me, g = P.front ? mul(me.f, -1) : me.f, end = P.end || 1.05; P.t += dt; const k = clamp(P.t / end, 0, 1); place(o, add(me.pos, glide(P.K, P.t)), dt, me.V + 420); o.nose = turnTo(o.nose, g, 6 * dt); o.u = flat(spin(roof(me, g), g, P.s * .5 * Math.sin(k * PI)), o.nose); o.n = 2;
  if (P.t >= end) { o.f = norm(add(g, mul(cross(g, roof(me, g)), .10 * P.s))); letFly(w, o, me.V + 40); if (P.fooled) { o.daze = 1.8; if (w.team) setFoe(w, o, 3); } else if (!P.front) { o.past = 2.4; o.pastS = P.s; } } return true;
}

/* 弾の効き目の倍率(sim.js の wound から) */
function bite(w, by, o) { const X = w.rush; return by === w.me ? o.lull ? 1 : X.base || 1 : o === w.me && by.tame > w.t ? (X.toll > 1 ? .8 : .5) * clamp(1 - (by.tameHp - o.hp) / Math.min(110, toll(w)), .05, 1) : 1; }      // 演出役が送り込んだ相手は、よく当たる所から撃つ。1回の攻撃で受ける傷に限りを設ける
/* ---------- 기세 ---------- */
/* 良い動きを数える。同じ動きが15秒以内に続いたら、기세は半分しか上がらない(당기는 弾の1発ずつと、点のおまけは別) */
function feat(w, id, n = 1) {
  const K = w.rush.keep, often = !OFTEN[id] && K.T - (K.last[id] ?? -99) < 15; K.last[id] = K.T; K.idle = 0; K.mo = Math.min(100, K.mo + FEAT[id] * n * (often ? .5 : 1));
}
/* 毎ステップ:落とした数、当てた数、すれ違い、受けた傷を見て、기세を動かす */
function mood(w, dt) {
  const X = w.rush, K = X.keep, me = w.me; for (const L of [w.them, w.wards]) for (const o of L) {
    if (!o.team) continue; if (!o.alive) { if (!o.seen_) { o.seen_ = 1; if (o.hitBy?.by === me) { feat(w, 'kill'); if (w.t - (o.wasSix ?? -99) < 12) feat(w, 'turn'); } } continue; }
    if (!me.alive || o.pup) continue; const d = sub(o.pos, me.pos), r = dot(d, d), N = X.near[o.slot] || (X.near[o.slot] = { r: 1e9, t: -9 }); if (r < 3600) N.r = Math.min(N.r, r); else if (N.r < 1e9) { const v = len(sub(mul(o.f, o.V), mul(me.f, me.V))); if (v > 55 && w.t - N.t > 6 && !w.cleared) { feat(w, 'near'); tell(w, 'near', { o, d: Math.sqrt(N.r) }); } N.t = w.t; N.r = 1e9; }
  }
  if (me.hits > X.hits) feat(w, 'hit', me.hits - X.hits); X.hits = me.hits; X.ouch -= dt; if (X.hp - me.hp > .3 && X.ouch <= 0 && me.alive) { X.ouch = 1; K.mo = Math.max(0, K.mo - 12); } X.hp = me.hp;
  if (!w.cleared && !w.over) { K.T += dt; K.area += K.mo * dt; if ((K.idle += dt) > 4) K.mo = Math.max(0, K.mo - (1.6 + .7 * K.rank) * dt); K.peak = Math.max(K.peak, K.mo); }
  if (w.rt?.hush) K.idle = 0;      // 기습の間は、下がらない
  let r = 0; while (r < 4 && K.mo >= STEPS[r]) r++; if (r < K.rank && K.mo > STEPS[K.rank - 1] - 4) r = K.rank; if (r !== K.rank) { const up = r > K.rank; K.rank = r; K.top = Math.max(K.top, r); grade(w); tell(w, 'rank', { r, up }); } if (w.run) w.run.gain = TIMES[K.rank]; if ((X.gt = (X.gt || 0) - dt) <= 0) { X.gt = .5; grade(w); }
}
/* 終わりの画面に出す段。続けて保てた高さと、いちばん高かった所から決める */
function grade(w) { const X = w.rush, K = X.keep, v = (K.T > 1 ? K.area / K.T : K.mo) * .7 + K.peak * .3; let r = 0; while (r < 4 && v >= STEPS[r]) r++; X.grade = RANK[r]; }
return { sway, DUCK, roof, turnTo, goBy, foil, place, glide, feat, letFly, drop, send, RANK, TIMES, STEPS, on, step, wind, busy, mind, move, bite, unseen };
})();
