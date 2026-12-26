'use strict';
/* ==================================================================
   회피と반격の決まり。真後ろ(여섯시)に付かれることを、好機に変える。画面には依存しない
   w.rush がある時だけ働く。訓練と、前の版との照合(tools/base.js など)では付けないので、そちらの結果は1桁も変わらない
   構え   自分を撃とうとする相手は、撃つ前に少しのあいだ構える。自分を狙って撃てるのは一度に1機だけ(w.rush.atk)
   회피   ask(w) で頼む。撃たれる瞬間の .40 秒前から .25 秒後までなら完璧で、相手は勢い余って前へ飛び出す。外せば、ただの素早い横転
   급선회 ボタンを使わなくても、撃たれる直前に急に引くか切り返せば、弾は外れる(strayed)。相手は、その前の1秒の動きが続くと見て待っているため
   반격   完璧に避けた後の4秒(w.rush.turn)。自分の弾が2倍効き、照準の補助も広い
   집중   たまったら dive(w)。自分の時計で4秒(実際には5秒)、相手と相手の弾だけが遅くなる(w.fk, o.tk は相手の時間の進みの割合。普段は 0)
   기세   続けて良い動きをするほど上がる 0〜100。D C B A S の段があり、連続出撃では点に掛かる。w.rush.keep は組をまたいで残る分
   演出役 連続出撃だけ(w.rush.dir)。8〜13秒ごとに1機を選び、画面に映らない所を通して真後ろへ送り込む
   決まり手 エースは1人に1つ、自分だけの攻め方を持つ(TRICK)。ほかの相手の攻撃と交互に使う
   続けて見逃した数(w.rush.keep.skip)。完璧に避ければ 0 に戻る。見逃すほど次の1回が重くなる(w.rush.grow)ので、避けないままでは最初のエースを越えられない
   機体に付ける物: juke 自分の回避の途中  pup 決めた道筋を飛ばされている相手  daze 面食らっている秒数  past 撃った後に前へ抜けていく秒数  safe この時刻までは弾もミサイルも当たらない
   画面に知らせたいことは w.fx に { k: 'rush', what } として積む
   ================================================================== */
const JUKE = (() => {
const EARLY = .40, LATE = .25, TURN = 4, WARNED = [1.15, 1.05, .95, .9, .85], WIND = [.85, .78, .70, .62, .56], EVERY = [9.5, 8.5, 7.5, 6.5, 5.5], TOLL = [5.5, 9, 14, 20, 27];
/* 完璧な回避の時間割(戦いの時計の秒)。cut まではカメラが前から見ていて、時間は .22 倍。pass で相手が頭上を抜け、free で操縦が戻り、end で相手が前に落ち着く */
const PLAN = { pass: .205, cut: .255, roll: .36, free: .44, end: .95 };
/* 良い動き: [기세, 집중] */
const FEAT = { kill: [15, 20], turn: [13, 0], great: [15, 35], near: [4, 8], hit: [.35, .8], bonus: [3, 0], tail: [2.0, 0], slip: [4, 0], shake: [6, 0], swing: [10, 0], book: [5, 0] }, STEPS = [15, 35, 60, 85], RANK = ['D', 'C', 'B', 'A', 'S'], TIMES = [1, 1.2, 1.5, 2, 3], SLOW = .44, DIVE = 4;
const OFTEN = { hit: 1, bonus: 1, tail: 1 };      // 続けても減らない物
const tell = (w, what, more) => w.fx.push({ k: 'rush', what, ...more }), eraNo = w => w.run ? Math.min(w.run.era, 4) : 2;
/* 札の枚数(run.js)。早く押しても完璧になる幅は、「넓은 눈」で広がる */
const card = (w, id) => w.run ? has(w.run, id) : 0, past = w => w.run ? Math.max(0, w.run.era - 4) : 0, early = w => EARLY - .03 * Math.min(6, past(w)) - (w.net?.twist || 0);      // 기록 도전に入ると、時代ごとに幅が少しずつ狭まる
const roof = (o, f) => Math.abs(f[1]) > .96 ? flat(o.cu, f) : flat(UP, f);      // f で飛ぶ時の「上」
const turnTo = (a, b, max) => { const g = between(a, b); if (g < 1e-4) return b; const k = g > 3.1 ? cross(a, Math.abs(a[1]) < .9 ? UP : [1, 0, 0]) : cross(a, b); return norm(spin(a, norm(k), Math.min(g, max))); };
/* [時刻, 位置] の点を、なめらかにつなぐ */
function glide(K, t) {
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1], h = b - a, x = clamp((t - a) / h, 0, 1), y = x * x, z = y * x, m = j => { const A = K[Math.max(0, j - 1)], B = K[Math.min(K.length - 1, j + 1)]; return mul(sub(B[1], A[1]), h / (B[0] - A[0])); };
  return add(add(mul(p, 2 * z - 3 * y + 1), mul(m(i), z - 2 * y + x)), add(mul(q, 3 * y - 2 * z), mul(m(i + 1), z - y)));
}

const fresh = () => ({ mo: 0, rank: 0, peak: 0, top: 0, area: 0, T: 0, idle: 0, last: {}, fo: 0, skip: 0 });
/* 自分に向けた攻撃1回で受ける傷の上限 */
const toll = w => { const X = w.rush; return ((X.firm || TOLL[X.era] * (X.toll || 1)) + (X.firm ? 16 : 9) * past(w)) * (w.run?.twist === 'thin' ? 1.4 : 1) * (1 + (X.grow || 0) * Math.min(4, X.keep.skip || 0)); };
/* 避けなかった1回の傷を、決めた重さまで足す(w.rush.firm がある時、つまり触って遊ぶ時だけ)。弾の散り方しだいで痛かったり痛くなかったりすると、避ける意味が伝わらない。早すぎ・遅すぎでも押していれば半分 */
const tried = w => w.t - (w.rush.tried ?? -9) < 1.5;
/* この1秒で、1秒前の旋回のまま飛び続けた線から横へ何 m それたか。[この m で弾が半分外れる, 全部外れる] */
const JINK = [15, 24], DUCK = [.28, .55], nimble = me => .19 * G0 * Math.sqrt(Math.max(1, Math.min(me.nAv, me.p.tol + .5) ** 2 - 1));      // DUCK: 追う側が主役の時。その機体が1秒で出せる一番大きなずれ(nimble)に対する割合
function strayed(me) {
  const L = me.trace, i = Math.max(0, L.length - 121), q = L[i], T = (L.length - 1 - i) * STEP; if (!q || T < .5) return 0; const a = mul(sub(mul(q.u, q.n), mad(UP, q.f, -q.f[1])), G0), D = sub(me.pos, add(mad(q.pos, q.f, q.V * T), mul(a, T * T / 2))); return len(mad(D, q.f, -dot(D, q.f))) / (T * T);
}
/* 追う側が主役の時の物差し。その機体が1秒で出せる一番大きなずれを 1 とする。続けて同じ向きに回っているだけなら 0.1〜0.2、切り返すと 1 を超える */
const sway = me => strayed(me) / nimble(me);
function settle(w, A) {
  const X = w.rush, me = w.me; if (!X.firm || !(A.own || A.hunt) || !me.alive || me.juke || w.over || w.cleared || A.jink > 1) return; const d = toll(w) * (A.soft || 1) * (tried(w) || A.jink ? .5 : 1) * .75 ** card(w, 'armor') - Math.max(0, A.hp - me.hp); if (d < 1) return; const h = me.p.hull.body, r = cross(me.nose, me.u);
  me.hp -= d; me.hitBy = { by: A.o, how: 'gun', t: w.t }; if (me.hp <= 0) { me.hp = 0; me.why = 'blast'; } for (let i = 0; i < 3; i++) { const at = [lerp(h[0], h[1], .3 + .2 * i), h[2] + (w.rnd() - .5) * h[3], (w.rnd() - .5) * 2 * h[4]]; w.fx.push({ k: 'hit', pos: add(me.pos, add(mul(me.nose, at[0]), add(mul(me.u, at[1]), mul(r, at[2])))), on: me, by: A.o, he: 1.2, zone: 'body', at }); }
}
/* 戦いの始めに、画面(と tools/rush.js)が呼ぶ */
function on(w, more) {
  const e = eraNo(w), first = w.run && !w.run.no; w.rush = { dir: !!w.run, era: e, next: w.t + (first ? 4.2 : 4.6), free: w.t + 2, wait: 0, atk: null, pass: null, turn: null, me: w.me, cool: 0, ask: 0, pop: 0, burn: 0, id: 0, eye: null, calm: false, keep: w.run ? w.run.rush || (w.run.rush = fresh()) : fresh(), fo: 0, foT: 1, fk: 1, hits: w.me.hits, hp: w.me.hp, ouch: 0, near: {}, grade: 'D', pair: null, hunt: !(w.net && !w.net.duo), hunter: null, risk: 0, last: 0, gl: -9, lure: 0, open: 0, stay: 0, cried: 0, n: { trick: {}, atk: 0, own: 0, great: 0, quick: 0, lost: 0, hurt: 0, hurtN: 0 }, ...more }; w.rush.keep.idle = 0; grade(w); { const L = w.them.filter(o => !o.net); if (!w.rush.hunt && first && L.length > 1) lurk(w, L[L.length - 1]); } return w.rush;
}
/* 出撃の最初の組では、1機を初めから後ろに置く。始まってすぐ、避け方を覚えられるように */
function lurk(w, o) { const me = w.me, f = horiz(me.f), r = cross(f, UP); o.pos = add(me.pos, add(mul(f, -1250), add(mul(r, 520), [0, 60, 0]))); o.f = o.nose = norm(sub(add(me.pos, mul(f, 300)), o.pos)); o.u = o.cu = flat(UP, o.f); o.V = me.V * 1.05; o.trace = []; w.rush.fan = o; }
/* 画面に映っていない所か。eye はページが毎フレーム入れるカメラの位置・向き・画角の半分。ない時(画面なしの道具)は、機首から前を見ていると考える */
function unseen(w, p, pad = .10) { const E = w.rush.eye, me = w.me, d = sub(p, E ? E.p : me.pos); return between(E ? E.f : me.nose, norm(d)) > (E ? E.a : .80) + pad; }

/* ---------- 毎ステップ ---------- */
function step(w, dt) {
  const X = w.rush, me = w.me; X.cool = Math.max(0, X.cool - dt); if (X.me !== me) { X.me.juke = null; X.me = me; drop(w); X.turn = null; X.ask = 0; }      // 落とされて僚機を引き継いだ
  mood(w, dt); w.fk = X.fk < .999 && !w.over && !(w.net && !w.net.duo) ? X.fk : 0; for (const o of w.all) if (o.team && !o.net) o.tk = o.pup ? 0 : w.fk;
  if (w.over || w.cleared || !me.alive) { X.pair = null; if (X.atk) drop(w); if (X.turn) endTurn(w); X.pass = null; X.ask = 0; if (w.over || !me.alive) return; }
  if (X.turn && ((X.turn.left -= dt) <= 0 || !X.turn.o.alive)) endTurn(w);
  if (!me.fire) X.burn = 0; else if ((X.burn += dt) > 2.8) douse(w);      // 自分の火は、ほうっておいても3秒ほどで消える。回避の横転なら、その場で消える
  if (X.was && w.t > X.was.t) { const d = Math.max(0, X.was.hp - me.hp); X.n.hurt += d; if (!X.was.own) X.n.hurtN += d; X.was = null; } if (X.pop > 0 && !(me.flareT > 0)) { X.pop--; popFlare(w, me); }
  if (X.dir) for (const o of w.them) if (o.ace) o.thick = X.hunt ? 1 : X.turn ? THICK[1] : X.base ? 1 : THICK[0];      // エースには、ふだんの弾は効きにくく、반격はよく効く(run.js の sting から)
  if (X.hunt) HUNT.step(w, dt); if (w.net && !w.net.duo) DUEL.guard(w); else if (X.atk) press(w, w.fk ? dt * w.fk : dt); else if (X.dir && !w.cleared && !(X.fo > 0)) { X.pair = null; if (!bait(w, dt)) direct(w, dt); }
  if (X.ask > 0) { if (X.hunt || answer(w)) X.ask = 0; else X.ask = Math.max(0, X.ask - dt); }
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
  if (A.st === 'wind' && A.left <= 0) { A.st = 'fire'; A.hp = o.tameHp = me.hp; if (A.soft) o.tameHp += (1 - A.soft) * toll(w); if ((A.own || A.hunt) && !me.juke) { const s = A.hunt && X.hunter ? Math.max(X.hunter.sway, sway(me)) : X.hunt ? sway(me) : strayed(me), K = X.hunt ? DUCK : JINK; A.jink = s > K[1] || X.hunt && HUNT.evading(me) ? 2 : s > K[0] ? 1 : 0; if (A.jink > 1) { X.n.slip = (X.n.slip || 0) + 1; me.safe = Math.max(me.safe || 0, w.t + (A.burst || .8) + .35); if (X.hunt) { feat(w, 'slip'); me.hp = Math.min(100, me.hp + 6 * card(w, 'breath')); } } } tell(w, 'fire', { o }); }      // soft: 続けて来る攻撃は、1回あたりの傷を軽くする
  if (A.own || A.hunt) o.tame = w.t + 1.6; if (A.st === 'fire' && A.left < -(A.own || A.hunt ? A.burst : 1.1)) { X.was = { hp: A.hp, t: w.t + .8, own: A.own }; settle(w, A); if ((A.own || A.hunt) && !me.juke && !tried(w) && !A.jink) X.keep.skip = (X.keep.skip || 0) + 1; if (A.jink > 1) { X.keep.skip = 0; tell(w, 'slip', { o }); } if (A.hunt && X.hunter) X.hunter.shots++; if (A.more > 0) { A.st = 'turn'; return; } finish(w); if (A.own && o.pup && o.pup.k === 'stalk') { goBy(w, o); if (X.hunt && A.jink > 1) o.pup.fooled = 1; } if (X.pair) relay(w, .10); }
}
function finish(w) { const X = w.rush; X.atk = null; X.free = w.t + [3.6, 3.2, 2.8, 2.4, 2.1][X.era] * (X.pace || 1); X.next = Math.max(X.next, w.t + every(w)); X.wait = 0; }
function drop(w, lost) { const X = w.rush, A = X.atk; X.atk = null; if (!A) return; if (A.o.pup) letFly(w, A.o); X.free = w.t + .9; if (lost) X.n.lost++; tell(w, 'gone', { o: A.o }); }
/* 相手(人)が、自分に掛かった敵を撃ってくれた。攻撃は途切れ、敵はしばらくふらつく(duo.js から) */
function foil(w, o) { const X = w.rush, A = X?.atk; if (!A || A.o !== o || A.st === 'fire' && A.left < -.35) return false; X.atk = null; if (o.pup) letFly(w, o); o.daze = Math.max(o.daze || 0, 2.4); X.free = w.t + 1.4; X.next = Math.max(X.next, w.t + every(w)); X.wait = 0; X.pair = null; return true; }
const every = w => { const X = w.rush, L = w.them.filter(o => o.alive && !o.net), ace = L.some(o => o.ace); return Math.max(3.0, EVERY[X.era] - .6 * past(w)) * (X.pace || 1) * (.85 + .3 * w.rnd()) * (ace ? .8 : w.net ? .85 : L.length < 2 ? 1.35 : 1) * (w.me.hp < 35 ? 1.25 : 1); };

/* 自分を撃とうとしている相手を、撃つ前に構えさせる(ai.js の foePilot から)。返り値が true の間だけ撃つ */
function wind(w, o, t, s, aim, dt) {
  const X = w.rush, me = w.me; if (t !== me || !o.team) return aim; let A = X.atk; if (A && (A.o !== o || A.own)) return false;
  if (!A) { if (!aim || !w.hot || w.t < X.free || X.turn || me.juke || me.safe > w.t || w.cleared) return false; X.n.atk++; const T = windOf(w, o); A = X.atk = { id: ++X.id, o, own: false, hunt: X.hunter?.o === o, st: 'wind', t: 0, T, left: T, slip: 0, seen: w.t, burst: .62 + .06 * X.era }; tell(w, 'wind', { o }); }
  A.seen = w.t; if (A.st === 'wind') { A.slip = s.off > .60 || s.r > 1200 ? A.slip + dt : Math.max(0, A.slip - dt); if (A.slip > .30) drop(w, 1); return false; }      // 構えている間は、少しくらいずれても狙い続ける
  return aim || A.left > -.40;
}
const windOf = (w, o) => Math.max(w.rush.hunt ? 1.05 : .38, (w.rush.hunt ? HUNT.RING : WIND)[w.rush.era] * (w.rush.hunt && !w.rush.dir ? .62 : 1) - .045 * past(w)) * (w.run?.twist === 'tight' ? .8 : 1) * (o.ace ? .82 : o.skill === 'vet' ? .9 : 1) + (w.rush.hunt ? .35 * card(w, 'eye') : 0);
/* 自分が誰かに狙われている間は、ほかの相手はミサイルを撃たない */
const busy = w => !!(w.rush.atk || w.rush.turn || w.me.juke || w.me.safe > w.t);

/* ---------- 演出役 ---------- */
function direct(w, dt) {
  const X = w.rush, me = w.me; if (X.hunt && (X.hunter || !w.them.some(o => o.ace && o.alive))) return; if (w.t < X.next || w.t < X.free || X.turn || me.juke || inbound(w, me)) return; const L = w.them.filter(o => o.alive && !o.net && !gone(o) && !(o.daze > 0) && !(o.past > 0) && !o.pup).map(o => ({ o, r: len(sub(o.pos, me.pos)) })).filter(q => q.r < 5200); if (!L.length) return;
  { const B = !X.last && L.find(q => q.o.ace); if (B) { if (scheme(w, B.o)) return; if (!unseen(w, B.o.pos) && (X.stay += dt) < 4.5) { if (X.stay > (BAIT[B.o.ace] ? 3 : .8) && !X.pass && !(B.r < 620 && me.firing)) X.pass = { o: B.o, t: 0, side: w.rnd() < .5 ? -1 : 1 }; return; } } }      // エースの番なのに画面の中にいる時は、少し待ってから、すれ違わせて視界の外へ出す。それでもだめなら、ほかの相手
  if (X.hunt) return; const cost = q => q.r / 2500 + (q.o === w.foe ? 1 : 0) - (q.o.ace ? X.last ? -.8 : 1.6 : 0) - (q.o === X.fan ? 3 : 0) + (q.o.hp < 45 ? .5 : 0), hid = L.filter(q => unseen(w, q.o.pos)).sort((a, b) => cost(a) - cost(b))[0]; if (hid) return send(w, hid.o);
  X.wait += dt; if (X.pass && (!X.pass.o.alive || (X.pass.t += dt) > 9)) { X.pass = null; X.wait = 0; X.next = w.t + 3; }
  if (X.wait > (L.length > 1 ? 2.2 : 1.2) && !X.pass) { const q = L.filter(q => !(q.r < 620 && between(me.nose, norm(sub(q.o.pos, me.pos))) < .22 && w.me.firing)).sort((a, b) => cost(a) - cost(b))[0]; if (q) X.pass = { o: q.o, t: 0, side: w.rnd() < .5 ? -1 : 1 }; }      // みな画面の中にいる時は、1機をすれ違わせて視界の外へ出す
}
/* 見えない所を通して、真後ろへ送り込む */
function send(w, o, kind) {
  const X = w.rush, me = w.me, P = sub(o.pos, me.pos), r = len(P) || 1, b = mul(P, 1 / r), T = windOf(w, o); X.pass = null; X.wait = 0; X.last = X.stay = 0;
  X.atk = { id: ++X.id, o, own: true, st: 'come', t: 0, come: clamp(r / 2600 + between(b, mul(me.f, -1)) / 4.5, .5, 1.7), call: WARNED[X.era] * (o.ace ? .85 : 1), T, left: T, burst: .62 + .06 * X.era, slip: 0, hp: me.hp };
  seize(w, o); if (kind) { X.atk.kind = kind; o.pup.side = (w.rnd() < .5 ? -1 : 1) * (.3 + .3 * w.rnd()); }
}
/* 相手を、決めた道筋で飛ばす用意。まずは今いる所から */
function seize(w, o) { const P = sub(o.pos, w.me.pos), d = len(P) || 1; o.pup = { k: 'stalk', b: mul(P, 1 / d), d, d0: d, t: 0 }; o.move = null; o.past = 0; Object.assign(o.ai, { mode: 'fight', plan: null, rest_: 0, lost: 0, blind: 0, flee: 0, nx: 0, ny: 0 }); o.tgt = w.me; if (o.p0) { o.p = o.p0; o.p0 = null; } }
/* 撃ち終わった相手。自分の脇を追い越して前へ出る。避けなかった時も、撃ち返す機会は残る */
function goBy(w, o, T = 1) { const P = o.pup || {}, me = w.me, { p, f } = core(me), u = roof(me, f), r = cross(f, u), S = sub(o.pos, p), z = dot(S, r), s = Math.abs(z) > 4 ? Math.sign(z) : w.rnd() < .5 ? -1 : 1, k = room(me, o), at = (x, y, z) => add(mul(f, x), add(mul(u, y), mul(r, z * s))); o.pup = P.front ? { k: 'by', t: 0, K: [[0, S], [.26, at(80, 8, 24 * k)], [.40, at(4, 9, 28 * k)], [.60, at(-120, 10, 28 * k)], [1.05, at(-420, 40, 30)]], s, front: 1 } : { k: 'by', t: 0, end: 1.05 * T, K: [[0, S], [.45, at(-120, 6, 30 * k)], [.85, at(8, 9 * k, 40 * k)], [1.05, at(64, 11 * k, 42 * k)]].map(([t, p]) => [t * T, p]), s }; }
const room = (a, b) => clamp((a.p.b + b.p.b) / 21, .9, 1.5);
/* 決めた道筋から、ふつうの飛行へ戻す */
function letFly(w, o, V) { const me = w.me; o.pup = null; o.V = clamp(V || o.V, o.Vs * 1.35, o.p.vne / 3.6 * 1.1); o.f = norm(o.f); o.nose = o.f; o.u = o.cu = roof(o, o.f); o.n = 1; o.w = 0; o.aoa = 0; o.stall = 0; o.trace = []; o.ai.mode = 'fight'; o.ai.plan = null; }

/* 相手の操縦(stepFight から)。null ならいつもの頭で飛ぶ */
function mind(w, o, dt) {
  const X = w.rush, me = w.me; if (!o.team || o.ward) return null; const yp = mad(UP, o.f, -o.f[1]);
  if (o.pup) { const A = X.atk; return { L: yp, fire: !!(A && A.o === o && A.own && A.st === 'fire'), thr: 1 }; }
  if (o.daze > 0) { o.daze -= dt; const r = cross(o.f, roof(o, o.f)), v = me.V + 5 - o.V, up = saveFrom(o, .5); return { L: up || add(yp, add(mul(r, Math.sin(w.t * 5.2) * .35), mul(roof(o, o.f), clamp((.05 - o.f[1]) * 3, -.5, .8)))), fire: false, thr: clamp(.5 + v / 18, .05, 1), brake: v < -14 ? 1 : 0 }; }
  if (o.past > 0) { o.past -= dt; const r = cross(horiz(o.f), UP), up = saveFrom(o, .6), v = me.V + (X.hunt ? 4 : 26) - o.V; return { L: up || toward(o, norm(add(horiz(o.f), add(mul(r, .22 * o.pastS), [0, .10, 0]))), 2.6), fire: false, thr: clamp(.6 + v / 22, .05, 1), brake: v < -22 ? 1 : 0 }; }
  if (X.pass && X.pass.o === o) {              // 自分へ向き直り、脇をすれ違う。この間だけ機体の限りを上げる
    if (!o.p0) { o.p0 = o.p; o.p = { ...o.p, best: null, tol: o.p.tol * 1.55, nMax: o.p.nMax * 1.5, CL: o.p.CL.map(([m, c]) => [m, c * 1.5]), roll: o.p.roll.map(([v, d]) => [v, d * 1.5]) }; } const S = sub(me.pos, o.pos), r = len(S), T = r / Math.max(80, o.V + me.V * .6), side = cross(norm(S), UP), P = add(mad(me.pos, me.f, me.V * Math.min(T, 4) * .8), add(mul(side, 46 * X.pass.side), [0, 12, 0])), up = saveFrom(o, .6);
    return { L: up || toward(o, norm(sub(P, o.pos)), 99), fire: false, thr: 1 };
  }
  if (o.p0) { o.p = o.p0; o.p0 = null; } return X.hunt ? HUNT.mind(w, o, dt) : null;
}

/* ---------- エースの決まり手 ---------- */
/* どれも同じ輪で知らせる。完璧に避ければ相手が長く面食らう
   늙은 여우 brake 後ろに付かれると急に速さを殺し、頭上を越えて真後ろへ回る   혼초 slash 上から続けて3回切り込む。1回ごとに輪が1つ   쌍둥이 twin 1機目のすぐ後に2機目(more)が来る
   그림자 two ミサイルを2発続けて撃ち、その後を追ってくる。2発目を避ければ前へ飛び出す   교관 read 長く撃たれると横転で外し、そのまま真後ろへ回って撃ち返す */
const TRICK = { fox: 'brake', honcho: 'slash', twinA: 'twin', twinB: 'twin', shade: 'two', tutor: 'read' }, BAIT = { fox: 1, tutor: 1 }, THICK = [.85, 1.25], able = o => o.alive && !o.net && !gone(o) && !o.pup && !(o.daze > 0) && !(o.past > 0);
const axes = (f, u) => ({ f, u, r: cross(f, u) }), put = (G, q) => add(mul(G.f, q[0]), add(mul(G.u, q[1]), mul(G.r, q[2]))), take = (G, v) => [dot(v, G.f), dot(v, G.u), dot(v, G.r)];
/* 画面には言葉と輪、無線はその戦いで初めての時だけ */
function cry(w, o, id) { const X = w.rush, q = X.n.trick[id] || (X.n.trick[id] = [0, 0]); q[0]++; X.last = 1; tell(w, 'trick', { o, id }); if (w.run && !X.cried) { X.cried = 1; talk(w, (X.pair || o).ace, 'trick', 9); } }
/* 演出役がエースの番に呼ぶ。始められたら true。여우と교관は、わざと自分の脇を抜けて目の前に出て、こちらの動きを待つ(bait) */
function scheme(w, o) {
  const X = w.rush, me = w.me, k = TRICK[o.ace], S = sub(o.pos, me.pos), r = len(S), hid = unseen(w, o.pos); if (w.t < 3) return false;
  if (k === 'slash') { if (!hid && (r > 2400 || dot(S, me.f) < r * .4)) return false; send(w, o); Object.assign(X.atk, { kind: k, more: hid ? 3 : 2, soft: .45, burst: .42 }); if (!hid) { const T = X.atk.prep = clamp((r - 500) / 800, .5, 1.9), G = axes(horiz(me.f), UP), q = take(G, S); o.pup = { k: 'path', t: 0, G, T: 0, end: T, K: [[0, q], [T * .55, [lerp(q[0], 620, .62), Math.max(q[1], 0) * .4 + 190, q[2] * .5]], [T, [620, 470, 0]]] }; } return true; }      // 見えている時は、前で急に上がってから切り込む
  if (BAIT[o.ace]) { if (!hid) return false; send(w, o); X.atk.kind = 'bait'; return true; }
  if (k === 'two') { if (!hid || !o.msl) return false; send(w, o); X.atk.kind = k; o.msl.n = Math.max(2, o.msl.n); return true; }
  if (k === 'twin') { const b = w.them.find(q => q !== o && TRICK[q.ace] === k && able(q)); if (!b) return false; const [p, q] = hid ? [o, b] : [b, o]; if (!unseen(w, p.pos)) return false; send(w, p); Object.assign(X.atk, { kind: k, soft: .4 }); const front = !unseen(w, q.pos); seize(w, q); q.pup.front = front; q.pup.side = (w.rnd() < .5 ? -1 : 1) * (front ? 1 : .42); X.pair = q; return true; }
  return false;
}
/* 여우は後ろに付かれるのを、교관は長く撃たれるのを待っている。始めたら true */
function bait(w, dt) {
  const X = w.rush, me = w.me, o = w.them.find(o => BAIT[o.ace] && o.alive && !o.net && !gone(o) && !o.pup && !(o.daze > 0)); if (!o || X.turn || me.juke || w.t < 3 || w.t < X.free || w.t > X.open && (X.last || w.t < X.next - 4) || inbound(w, me)) { X.lure = 0; return false; }
  const fox = o.ace === 'fox', S = sub(o.pos, me.pos), r = len(S), off = between(me.nose, norm(S)), m = !fox && r < 1500 && off < .7 && w.missiles.find(m => m.by === me && m.tgt === o && len(sub(o.pos, m.pos)) < 230); if (m) { lose(m, 'turn'); m.dud = 1; vault(w, o, 'read'); return true; }      // 교관は、飛んできたミサイルも読む
  const u = X.hunt ? HUNT.wide(me) * 1.1 : 1, back = r > 90 && r < 620 * u && off < (X.hunt ? .62 : .5) && between(o.f, me.f) < 1.25, k = fox ? back ? 1 : X.hunt ? -.8 : -2 : me.firing && r < 1000 && aimAt(me, o, 0).err < .16 ? 1.8 : back ? .5 : -1; X.lure = Math.max(0, X.lure + k * dt); if (X.lure < 1) return false;      // 교관は、撃たれている時間を濃く数える
  X.lure = 0; vault(w, o, fox ? 'brake' : 'read'); return true;
}
/* 前にいた相手が、急に速さを殺して頭上を越え、真後ろに付く。read はその前に横転で弾を外す */
function vault(w, o, id) {
  const X = w.rush, me = w.me, { p, f } = core(me), G = axes(f, roof(me, f)), q = take(G, sub(o.pos, p)), s = Math.abs(q[2]) > 6 ? Math.sign(q[2]) : w.rnd() < .5 ? -1 : 1, h = id === 'read' ? .55 : 0, T = windOf(w, o) + .55, D = T * .86, y = 19 * room(me, o), a = h ? [q[0] * .92, q[1] * .4 + 4, q[2] * .5 + s * 46] : q; seize(w, o); X.pass = null; X.wait = 0;
  X.atk = { id: ++X.id, o, own: true, kind: id, st: h ? 'call' : 'wind', t: 0, call: h, T, left: T, burst: .62 + .06 * X.era, hp: me.hp, soft: .75 }; X.n.atk++; X.n.own++; if (h) { o.safe = w.t + h + .2; o.sure = 1; }
  o.pup = { k: 'path', t: 0, G, h, s, D, end: h + D, roll: Math.atan2(dot(o.u, G.r), dot(o.u, G.u)), K: [[0, q], ...(h ? [[h * .5, [q[0] * .97, q[1] * .7 + 15, q[2] * .8 + s * 26]], [h, a]] : []), [h + D * .26, [a[0] * .80, Math.max(a[1], 0) * .7 + 12, a[2] * .8]], [h + D * .48, [a[0] * .33, y + 7, a[2] * .4]], [h + D * .63, [-6, y, s * 9]], [h + D * .84, [-172, y, s * 6]], [h + D, [-268, 22, 0]]] }; cry(w, o, id);
}
/* 切り込みの1回分。前か後ろの上から撃ちながら脇を抜け、反対側の上へ上がる */
function swoop(w, A) {
  const X = w.rush, me = w.me, o = A.o, G = axes(horiz(me.f), UP), q = take(G, sub(o.pos, me.pos)), d = q[0] < 0 ? -1 : 1, s = A.s = -(A.s || (w.rnd() < .5 ? -1 : 1)), T = A.T = A.left = windOf(w, o) + .35; A.st = 'wind'; A.t = 0; A.id = ++X.id; A.more--; X.n.atk++; X.n.own++;
  o.pup = { k: 'path', t: 0, G, T: T + A.burst + .02, end: T + 1.85, K: [[0, q], [T, [d * 215, 190, s * 40]], [T + .38, [d * 62, 50, s * 25]], [T + .50, [d * 6, 4, s * 21]], [T + .64, [-d * 66, -34, s * 20]], ...(A.more ? [[T + 1.0, [-d * 250, -40, s * 10]], [T + 1.38, [-d * 430, 110, 0]], [T + 1.85, [-d * 520, 400, 0]]] : [[T + .95, [-d * 190, -30, s * 14]], [T + 1.4, [-d * 285, -8, s * 10]]])] }; if (!A.more) o.pup.end = T + 1.4;      // 最後の1回は、目の前に抜けて止まる
}
/* 2発続けて撃つ。両方が片づくまで見届ける。1発目を避けた時のフレアに2発目が釣られると見せ場が消えるので、フレアには騙されない(tried) */
function salvo(w, A) {
  const X = w.rush, o = A.o, me = w.me, L = A.L || (A.L = []); if (L.length < 2 && A.t > .30 + L.length * (X.calm ? 1.7 : .8)) { const m = fox(w, o, me); m.tame = .3; m.tried = 30; m.pair = L.push(m); X.n.atk++; X.n.own++; }
  if (L.length < 2 || !A.beat && A.t < 8 && L.some(m => m.live && m.tgt === me)) return; const got = A.beat, { p, f } = core(me), S = sub(o.pos, p), G = axes(f, roof(me, f)), s = w.rnd() < .5 ? -1 : 1; finish(w); if (!got) return goBy(w, o);
  X.n.trick.two[1]++; o.pup = { k: 'by', t: 0, s, prize: 1, end: 1.2, K: [[0, S], [.46, put(G, [-150, 14, s * 9])], [.70, put(G, [-8, 14 * room(me, o), s * 11])], [.82, put(G, [78, 13, s * 9])], [1.2, put(G, [282, 5, 0])]] };
}
/* 쌍둥이の2機目。1機目が済んだら、wait 秒おいて自分の輪を始める */
function relay(w, wait) { const X = w.rush, o = X.pair; X.pair = null; if (!o || !o.alive || gone(o) || !o.pup || w.over || w.cleared) return; const T = windOf(w, o) + .24; X.atk = { id: ++X.id, o, own: true, kind: 'more', st: 'call', t: 0, call: wait, T, left: T, burst: .6, hp: w.me.hp, soft: .4 }; X.n.atk++; X.n.own++; }
/* 決まり手の道筋。q は自分を中心にした[前, 上, 右]。G はその向きの基準で、始めた時のまま変えない(vault だけは、途中から今の自分の向きへ移す) */
function path(o, w, dt) {
  const P = o.pup, X = w.rush, me = w.me, A = X.atk, { p: C, f } = core(me), q = glide(P.K, P.t += w.fk ? dt * w.fk : dt); let p = put(P.G, q); if (!P.D) {
    place(o, add(C, p), dt); if (P.t < P.T) { const s = aimAt(o, me, .10); o.nose = turnTo(o.nose, wobble(o, s.a, .0040, dt, w.rnd), (P.t < P.T - .7 ? 5 : 9) * dt); } else o.nose = turnTo(o.nose, o.f, 7 * dt); o.u = flat(norm(add(o.u, mul(roof(o, o.nose), dt * 5))), o.nose); o.cu = o.u; o.n = P.t < P.T ? 3 : 6; o.w = 0; o.thr = 1;
    if (P.t >= P.end && !(A && A.o === o && (A.st === 'turn' || A.st === 'come'))) { const ahead = dot(sub(o.pos, me.pos), me.f) > 0; if (ahead) o.f = norm(add(me.f, [0, .06, 0])); letFly(w, o, ahead ? me.V + 14 : 9e9); if (ahead) { o.past = 2.4; o.pastS = 1; } } return true;
  }
  if (!A || A.o !== o) { o.f = me.f; letFly(w, o, me.V); return false; } const N = axes(f, roof(me, f)), k = P.u = clamp((P.t - P.h) / P.D, 0, 1), e = smooth(k / .72); p = add(mul(p, 1 - e), mul(put(N, q), e)); place(o, add(C, p), dt);
  const c = curve([[0, 0], [.22, 1.05], [.52, .95], [.82, .22], [1, 0]], k), turn = P.h ? 2 * PI * P.s * smooth(P.t / P.h) : 0, n = norm(add(mul(N.f, Math.cos(c)), mul(N.u, Math.sin(c)))); o.nose = turnTo(o.nose, n, 9 * dt); o.u = flat(spin(add(mul(N.u, Math.cos(c)), mul(N.f, -Math.sin(c))), n, P.roll * (1 - smooth(P.t / .25)) + turn), o.nose); o.cu = roof(o, o.nose); o.w = 0; o.n = k > 0 && k < .8 ? 8 : 3; o.thr = k < .7 ? 0 : 1;
  if (P.t >= P.end) { const S = sub(o.pos, C), d = len(S); o.pup = { k: 'stalk', b: mul(S, 1 / d), d, d0: d, t: 0 }; } return true;
}

/* ---------- 決めた道筋 ---------- */
/* fly() の代わりに機体を動かす。位置の差から本当の速さと向きを出すので、描画のこま送りの間もなめらかにつながる */
function move(o, w, dt) { return o.juke ? tuck(o, w, dt) : o.pup.k === 'stalk' ? stalk(o, w, dt) : o.pup.k === 'path' ? path(o, w, dt) : ride(o, w, dt); }
function place(o, p, dt, cap) { const g = groundAt(p[0], p[2]) + 14; if (p[1] < g) p = [p[0], g, p[2]]; const v = mul(sub(p, o.pos), 1 / dt), V = len(v); o.pos = p; if (V > 20) { o.f = mul(v, 1 / V); o.V = Math.min(V, cap || 9e9); } o.ground = g - 14; o.age++; o.stall = 0; o.M = o.V / soundV(p[1]); }
/* 自分の「芯」。横転の途中は、回っている機体ではなく、その真ん中を通る線を基準にする */
const core = me => { const J = me.juke; return J ? { p: J.off ? add(J.C, J.off) : J.C, f: J.f } : { p: me.pos, f: me.f }; };
/* 真後ろの筋が山に掛かる時は、尾根の上を越えてくる高さまで持ち上げる */
function clearBack(me, f, u) { for (const v of [.05, .13, .22, .33, .46, .62]) { const b = norm(add(mul(f, -1), mul(u, v))); let ok = true; for (const d of [130, 260, 390, 520, 640]) { const p = mad(me.pos, b, d); if (p[1] < groundAt(p[0], p[2]) + 28) { ok = false; break; } } if (ok) return v; } return .8; }
/* 前に山がある時は、それを越える角度まで機首を上げておく */
function clearAhead(me, h) { let k = -1; for (const s of [250, 500, 800, 1200, 1700]) { const p = mad(me.pos, h, s); k = Math.max(k, (groundAt(p[0], p[2]) + 90 - me.pos[1]) / s); } return k; }
function stalk(o, w, dt) {
  const P = o.pup, X = w.rush, me = w.me, A = X.pair === o ? { st: 'come' } : X.atk; if (!A || A.o !== o && X.pair !== o) { letFly(w, o, me.V); return false; } P.t += dt; const { p: C, f } = core(me), u = roof(me, f), k = A.st === 'come', up = A.kind === 'slash' ? 1 : 0, far = A.kind === 'hunt'; if ((P.look = (P.look || 0) - dt) <= 0) { P.look = .12; P.want = clearBack(me, f, u); } P.lift = (P.lift ?? P.want) + (P.want - (P.lift ?? P.want)) * Math.min(1, dt * 4); const back = P.front ? norm(add(f, add(mul(u, .10), mul(cross(f, u), .16 * P.side)))) : norm(add(mul(f, -1), add(mul(u, Math.max(P.lift, up)), mul(cross(f, u), P.side || 0))));
  if (P.front) {                             // 前から来る2機目。見えているので、無理のない速さで近づける
    P.b = turnTo(P.b, back, 1.2 * dt); const goal = k ? 900 : A.st === 'call' ? 820 : A.st === 'wind' ? lerp(800, 330, 1 - A.left / A.T) : 240; P.d += clamp(goal - P.d, -760 * dt, 760 * dt);
  } else {
  P.b = turnTo(P.b, back, (k ? 5.5 : 2.2) * dt * clamp(between(P.b, back) / .35, .12, 1)); const goal = k ? up ? 730 : far ? (X.era ? 720 : 780) * HUNT.wide(me) : 640 : A.st === 'two' ? lerp(640, 430, clamp(A.t / 4, 0, 1)) : A.st === 'call' ? lerp(630, 420, A.t / A.call) : A.st === 'wind' ? lerp(420, 300, 1 - A.left / A.T) : lerp(300, 262, clamp(-A.left / A.burst, 0, 1));
  P.d += (goal - P.d) * (1 - Math.exp(-dt * (k ? 5 : 9)));
  } place(o, add(C, mul(P.b, P.d)), dt, P.front ? 0 : me.V * 1.35 + 60);
  const s = aimAt(o, me, .10), sway = .0036 * (1 + Math.abs(me.n - 1) * .22) * (A.st === 'fire' ? 1 : 1.6); o.nose = wobble(o, s.a, sway, dt, w.rnd); o.u = flat(norm(add(mul(u, .5), mul(me.u, .5))), o.nose); o.cu = o.u; o.n = Math.max(1, me.n * .8); o.w = 0; o.thr = 1; return true;
}
/* 自分の飛ぶ線からの相対の位置を、時間割どおりにたどる */
function ride(o, w, dt) {
  const P = o.pup, me = w.me; P.t += dt; if (P.k === 'by') {
    const { p, f } = core(me), g = P.front ? mul(f, -1) : f, end = P.end || 1.05, k = clamp(P.t / end, 0, 1); place(o, add(p, glide(P.K, P.t)), dt, me.V + 420); o.nose = turnTo(o.nose, g, 6 * dt); o.u = flat(spin(roof(me, g), g, P.s * .5 * Math.sin(k * PI)), o.nose); o.n = 2; if (P.prize && P.t > .84 && !P.paid) { P.paid = 1; reward(w, o); tell(w, 'turn', { o }); }
    if (P.t >= end) { o.f = norm(add(g, mul(cross(g, roof(me, g)), P.prize ? 0 : .10 * P.s))); letFly(w, o, P.prize ? me.V * 1.03 + 3 : me.V + (w.rush.hunt ? 40 : 62)); if (P.prize) o.daze = 2.4; else if (P.fooled) { o.daze = 1.8; if (w.team) setFoe(w, o, 3); } else if (!P.front) { o.past = 2.4; o.pastS = P.s; } } return true;
  }
  const J = me.juke || P.G, G = P.G; if (me.juke && me.juke.id === P.id) { G.C = me.juke.C; G.V = me.juke.V; } else G.C = mad(G.C, G.f, G.V * dt);      // 操縦が戻った後は、相手は自分の舵に付いてこない
  const T = P.t / P.slow, q = glide(P.K, T); place(o, add(G.C, q), dt); const roll = P.s * (T < PLAN.pass ? 1.15 * smooth(T / PLAN.pass) : 1.15 * (1 - smooth((T - PLAN.pass) / .5)) + .22 * Math.sin(T * 9) * smooth((T - .4) / .3));
  o.nose = norm(add(G.f, mul(G.u, T < PLAN.pass ? -.10 * smooth(T / PLAN.pass) : -.10 + .16 * smooth((T - PLAN.pass) / .25) - .06 * smooth((T - .5) / .4)))); o.u = flat(spin(G.u, G.f, roll), o.nose); o.cu = o.u; o.n = T < .45 ? 6 : 2.5; o.w = 0; o.thr = 1;
  if (T >= PLAN.end) { o.f = G.f; letFly(w, o, me.V * 1.03 + 3); o.daze = P.daze || (o.ace ? 1.5 : 2.2); } return true;
}

/* ---------- 회피 ---------- */
const ask = w => { if (w && w.rush) w.rush.ask = .22; };                    // 押した瞬間に少し足りなくても(前の回避の直後など)、すぐ後に効かせる
function answer(w) {
  const X = w.rush, me = w.me, A = X.atk; if (!me.alive || me.juke || X.cool > 0) return false; const q = inbound(w, me), gun = A && (A.st === 'wind' || A.st === 'fire') ? A.left : 9;
  if (q && q.eta < Math.max(gun, .3)) { X.cool = 1.2; if (q.eta < 1.0 && q.eta > .12 && q.m.t > .4) { great(w, null, q.m); return true; } X.pop = 3; X.n.quick++; if (me.move) endMove(w, me, me.move.on || w.foe, 'next'); startMove(w, me, w.foe, 'break', { x: 0, y: 0 }); tell(w, 'flare', { early: 1 }); return true; }
  if (gun <= early(w) && gun >= -LATE) { great(w, A.o); return true; } quick(w, A, gun); return true;
}
/* 自分の機体を、今の向きの「中心線」のまわりで動かす用意 */
function tuckOf(w, k, f) { const me = w.me, u = roof(me, f), r = cross(f, u), phi = Math.atan2(dot(me.u, r), dot(me.u, u)); if (me.move) endMove(w, me, me.move.on || w.foe, 'hand'); me.hold = 0; me.stall = 0; me.save = 0; douse(w); return me.juke = { k, id: ++w.rush.id, t: 0, now: w.now, C: me.pos, f, u, r, V: me.V, V0: me.V, phi, size: clamp(me.p.len / 11, .85, 1.7) }; }
/* ただの横転。横へずれながら1回転する */
function quick(w, A, gun) {
  const X = w.rush, me = w.me, tr = me.trace[Math.max(0, me.trace.length - 13)], J = tuckOf(w, 'quick', me.f), z = A ? dot(sub(A.o.pos, me.pos), J.r) : 0; X.n.quick++; J.T = .66; J.s = Math.abs(me.sx) > .25 ? Math.sign(me.sx) : Math.abs(z) > 30 ? -Math.sign(z) : w.rnd() < .5 ? -1 : 1; J.V1 = Math.max(me.V * .90, me.Vs * 1.3); J.w = tr ? mul(sub(me.f, tr.f), 1 / (12 * STEP)) : [0, 0, 0]; me.safe = w.t + J.T * .95; me.sure = 0; X.cool = 1.2; X.tried = w.t; if (w.net && !w.net.duo) DUEL.shield(w, J.T * .95, 0);
  tell(w, 'quick', { o: A?.o, late: A && A.st !== 'come' ? gun < -LATE : null });      // late: 遅すぎた true、早すぎた false、狙われていなかった null
}
/* 完璧な回避。gun: 撃ってきた相手、msl: 飛んできたミサイル */
function great(w, o, m) {
  const X = w.rush, me = w.me, S = sub((m || o).pos, me.pos), r = len(S) || 1, d = mul(S, 1 / r), head = !m && dot(d, me.f) > .45, h0 = Math.abs(me.f[1]) > .985 ? horiz(mul(me.u, -Math.sign(me.f[1]))) : horiz(me.f), sy = clamp(Math.max(me.f[1], clearAhead(me, head ? mul(h0, -1) : h0)), me.pos[1] - me.ground < 320 ? .02 : -.34, .42), f = add(mul(h0, Math.sqrt(1 - sy * sy)), [0, sy, 0]), J = tuckOf(w, 'great', f), k = m ? 1 : room(me, o), slow = X.calm ? 2.1 : 1; X.n.great++; X.keep.skip = 0; feat(w, 'great'); X.cool = .7 * slow; X.ask = 0;
  J.slow = slow; J.o = o; J.m = m; J.how = m ? 'msl' : head ? 'flip' : 'over'; J.s = Math.abs(J.phi) > .30 ? -Math.sign(J.phi) : Math.abs(me.sx) > .25 ? Math.sign(me.sx) : w.rnd() < .5 ? -1 : 1; J.V1 = Math.max(me.V * (m && m.pair === 1 || w.t - X.gl < 3 ? .90 : .70), me.Vs * 1.42); X.gl = w.t; J.a = mul(d, -1); me.safe = w.t + 1.5; me.sure = 1; if (head) J.f1 = norm([-f[0], .02, -f[2]]);
  const A = X.atk, K = A && A.kind; if (m) { if (m.pair) { me.safe = w.t + .5 * slow; X.cool = .46 * slow; if (m.pair > 1) A && (A.beat = 1); } X.pop = 3; m.tgt = null; m.why = 'flare'; m.dud = 1; const c = J.a, side = mul(J.r, J.s * 5); m.pup = { t: 0, slow, id: J.id, G: { C: J.C, V: J.V, f: J.f }, K: [[0, S], [.10, add(mul(c, -Math.min(r * .4, 110)), mul(J.u, 5))], [.17, add(add(mul(c, -34), mul(J.u, 7)), side)], [PLAN.pass, add(mul(J.u, 7), side)], [PLAN.cut, add(add(mul(c, 52), mul(J.u, 8)), side)], [.7, mul(c, 520)]] }; }
  else {
    if (A && A.o === o) finish(w); if (K) { const q = X.n.trick[K === 'more' ? 'twin' : K]; if (q) q[1]++; } X.free = Math.max(X.free, w.t + 3); const c = J.a, F = head ? J.f1 : f, up = J.u, e = Math.abs(dot(d, up)) > .95 ? flat(F, d) : flat(up, d), y = 12.5 * k, side = mul(cross(e, d), -J.s * 4.5 * k); o.move = null;      // e: 相手の筋に直角な「上」。急な角度から来ても、同じ間を空けて抜ける
    o.trace = []; if (o.p0) { o.p = o.p0; o.p0 = null; }
    o.pup = { k: 'over', t: 0, slow, id: J.id, s: J.s, daze: K ? 2.4 : 0, G: { C: J.C, V: J.V, f: head ? J.f1 : f, u: up }, K: [[0, S], [.09, add(mul(c, -Math.min(r * .36, 92)), add(mul(e, 5 * k), mul(side, .5)))], [.15, add(add(mul(c, -40), mul(e, y * .72)), side)], [.19, add(add(mul(c, -9), mul(e, y)), side)], [.215, add(add(mul(c, 9), mul(e, y)), side)], [PLAN.cut, add(add(add(mul(c, 22), mul(F, 26)), mul(e, y * .9)), side)], [.55, add(mul(F, 205), mul(up, 9))], [PLAN.end, add(mul(F, 282), mul(up, 5))], [1.3, add(mul(F, 296), mul(up, 5))]] };
    showers(w, o, J, d, r); reward(w, o, PLAN.end * slow); if (X.pair) { me.safe = w.t + 1.2 * slow; relay(w, PLAN.free * slow + .04); }
  }
  if (w.net && !w.net.duo) DUEL.dodged(w, o, m, J); tell(w, 'great', { o, m, how: J.how });
}
/* 반격の時間を始める。wait: 相手が前に落ち着くまでの秒数 */
function reward(w, o, wait = 0) { const X = w.rush, T = TURN; if (X.turn && X.turn.o !== o && X.turn.o.alive) X.turn.o.struck = 1; X.turn = { o, left: T + wait, T, hp: o.hp }; w.me.edge = 1.9; if (w.team) setFoe(w, o, T + 1); }
/* 撃たれる寸前に避けた時も、弾が脇を抜けていくのが見えるように、もう近くまで来ている弾を足す。safe の間なので当たらない */
function showers(w, o, J, d, r) {
  const g = o.p.guns[0], R = ROUNDS[g.kind], me = w.me, run = { t: w.t, t1: w.t, k: 'gun', by: o.tag, who: o, n: 0, hits: 0, dmg: 0 }; for (let i = 0; i < 11; i++) { const a = w.rnd() * 6.283, q = 2.6 + 3.4 * w.rnd(), side = add(mul(J.u, Math.sin(a) * q), mul(J.r, Math.cos(a) * q)), x = Math.min(r * .8, 16 + i * 19); w.shots.push({ by: o, run, R, pos: add(add(me.pos, mul(d, x)), side), v: add(mul(me.f, me.V), mul(d, -R.v * .92)), age: .05, lit: true, show: 1, id: 1000 + i }); }
}
function tuck(o, w, dt) {
  const J = o.juke, X = w.rush; J.t += dt; o.cmd.fire = o.cmd.fire && J.k === 'great' && J.t > PLAN.cut * J.slow;
  if (J.k === 'quick') {
    const x = clamp(J.t / J.T, 0, 1), e = x * x * (3 - 2 * x), de = 6 * x * (1 - x) / J.T, W0 = 13 * J.size; J.V = lerp(J.V0, J.V1, e); J.f = norm(mad(J.f, J.w, dt * .75)); J.u = roof(o, J.f); J.r = cross(J.f, J.u); J.C = add(J.C, mul(J.f, J.V * dt)); const th = 2 * PI * J.s * e; J.off = add(J.off || [0, 0, 0], add(mul(J.r, J.s * W0 * de * dt), mul(J.u, Math.sin(x * 2 * PI) * 9 * dt)));
    place(o, add(J.C, J.off), dt); pose(o, J, J.phi * (1 - e) + th, .09 * Math.sin(x * PI)); o.w = J.s * 2 * PI * de; o.n = 5; if (J.t >= J.T) free(o, J, J.f, J.V1); return true;
  }
  const T = J.t / J.slow, x = clamp(T / PLAN.roll, 0, 1), e = 1 - (1 - x) ** 1.6; J.V = lerp(J.V0, J.V1, smooth(T / .30));
  if (J.how === 'flip') {                      // 正面から来た相手には、宙返りで向き直る
    const g = PI * smooth(T / .33), h = smooth((T - .20) / .20), D = norm(add(mul(horiz(J.f), Math.cos(g)), mul(UP, Math.sin(g) + .02))); J.C = add(J.C, mul(D, J.V * .55 * dt)); place(o, J.C, dt); const u0 = norm(add(mul(horiz(J.f), -Math.sin(g)), mul(UP, Math.cos(g)))); o.nose = D; o.u = flat(spin(u0, D, J.s * PI * h), D); o.cu = roof(o, D); o.w = 0; o.n = 7; if (T >= PLAN.free) free(o, J, J.f1, J.V1); return true;
  }
  J.C = mad(J.C, J.f, J.V * dt); const th = 2 * PI * J.s * e, R = 3.7 * J.size; place(o, add(J.C, add(mul(J.u, R * (1 - Math.cos(th))), mul(J.r, -R * Math.sin(th)))), dt); pose(o, J, lerp(J.phi, 2 * PI * J.s, e), .17 * (1 - x)); o.w = J.s * 12 * (1 - x); o.n = 1 + 6.5 * (1 - x * .8); if (T >= PLAN.free) free(o, J, J.f, J.V1); return true;
}
function pose(o, J, phi, up) { const u = spin(J.u, J.f, phi); o.nose = norm(mad(J.f, u, up)); o.u = flat(u, o.nose); o.cu = J.u; o.aoa = up; }
function free(o, J, f, V) { o.juke = null; o.f = o.nose = f; o.V = V; o.u = o.cu = roof(o, f); o.w = 0; o.n = 1.2; o.aoa = 0; o.sx = o.sy = 0; o.strain = Math.min(o.strain, .3); o.last = J; }
/* よけられたミサイル(missile.js の rocketry から)。true なら、いつもの誘導はしない */
function whip(w, m, dt) {
  const P = m.pup, me = w.me, G = P.G; P.t += dt; if (me.juke && me.juke.id === P.id) { G.C = me.juke.C; G.V = me.juke.V; } else G.C = mad(G.C, G.f, G.V * dt); const T = P.t / P.slow, p = add(G.C, glide(P.K, T)), v = mul(sub(p, m.pos), 1 / dt); m.pos = p; m.v = v; m.t += dt; m.V = len(v);
  if (m.track.length < 2 || m.t - m.track[m.track.length - 1][3] > .008) m.track.push([p[0], p[1], p[2], m.t]); if (T > .62) { m.pup = null; m.v = mul(norm(v), 620); } return true;
}

/* ---------- 반격 ---------- */
function endTurn(w) { const X = w.rush, T = X.turn; const got = !T.o.alive && T.o.hitBy?.by === w.me; X.turn = null; w.me.edge = 1; if (got) T.o.struck = 1; tell(w, 'end', { o: T.o, got }); }
/* 弾の効き目の倍率(sim.js の wound から) */
function bite(w, by, o) { const X = w.rush; return by === w.me ? (X.turn ? 2 : o.lull || X.fo > 0 ? 1 : X.base || 1) * (X.fo > 0 ? 1.5 : 1) : o === w.me && by.tame > w.t ? (X.toll > 1 ? .8 : .5) * clamp(1 - (by.tameHp - o.hp) / Math.min(110, toll(w)), .05, 1) : 1; }      // 演出役が送り込んだ相手は、よく当たる所から撃つ。1回の攻撃で受ける傷に限りを設ける
/* ---------- 기세と집중 ---------- */
/* 良い動きを数える。同じ動きが15秒以内に続いたら、기세は半分しか上がらない(당기는 弾の1発ずつと、点のおまけは別) */
function feat(w, id, n = 1) {
  const K = w.rush.keep, [mo, fo] = FEAT[id], often = !OFTEN[id] && K.T - (K.last[id] ?? -99) < 15; K.last[id] = K.T; K.idle = 0; K.mo = Math.min(100, K.mo + mo * n * (often ? .5 : 1)); if (w.rush.hunt || w.rush.fo > 0 || K.fo >= 100) return; K.fo = Math.min(100, K.fo + fo * n); if (K.fo >= 100) w.rush.told = 0;
}
/* 毎ステップ:落とした数、当てた数、すれ違い、受けた傷を見て、기세と집중を動かす */
function mood(w, dt) {
  const X = w.rush, K = X.keep, me = w.me; for (const L of [w.them, w.wards]) for (const o of L) {
    if (!o.team) continue; if (!o.alive) { if (!o.seen_) { o.seen_ = 1; if (o.hitBy?.by === me) { feat(w, 'kill'); if (o.struck || X.turn?.o === o || w.t - (o.wasSix ?? -99) < 12) feat(w, 'turn'); } } continue; }
    if (!me.alive || o.pup) continue; const d = sub(o.pos, me.pos), r = dot(d, d), N = X.near[o.slot] || (X.near[o.slot] = { r: 1e9, t: -9 }); if (r < 3600) N.r = Math.min(N.r, r); else if (N.r < 1e9) { const v = len(sub(mul(o.f, o.V), mul(me.f, me.V))); if (v > 55 && w.t - N.t > 6 && !w.cleared) { feat(w, 'near'); tell(w, 'near', { o, d: Math.sqrt(N.r) }); } N.t = w.t; N.r = 1e9; }
  }
  if (me.hits > X.hits) feat(w, 'hit', me.hits - X.hits); X.hits = me.hits; X.ouch -= dt; if (X.hp - me.hp > .3 && X.ouch <= 0 && me.alive) { X.ouch = 1; K.mo = Math.max(0, K.mo - 12); } X.hp = me.hp;
  if (!w.cleared && !w.over) { K.T += dt; K.area += K.mo * dt; if ((K.idle += dt) > 4) K.mo = Math.max(0, K.mo - (1.6 + .7 * K.rank) * dt); K.peak = Math.max(K.peak, K.mo); }
  if (w.rt?.hush) K.idle = 0; else if (K.fo >= 100 && !X.told && !(X.fo > 0) && !w.cleared) { X.told = 1; tell(w, 'full'); }      // 기습の間は、知らせも出さず、下がりもしない
  let r = 0; while (r < 4 && K.mo >= STEPS[r]) r++; if (r < K.rank && K.mo > STEPS[K.rank - 1] - 4) r = K.rank; if (r !== K.rank) { const up = r > K.rank; K.rank = r; K.top = Math.max(K.top, r); grade(w); tell(w, 'rank', { r, up }); } if (w.run) w.run.gain = TIMES[K.rank]; if ((X.gt = (X.gt || 0) - dt) <= 0) { X.gt = .5; grade(w); }
  if (X.fo > 0) { X.fo -= dt; K.fo = Math.max(0, 100 * X.fo / X.foT); if (X.fo <= 0 || !me.alive || w.over || w.cleared) { X.fo = 0; K.fo = 0; tell(w, 'rise'); } } X.fk += clamp((X.fo > 0 ? SLOW : 1) - X.fk, -4 * dt, 2.5 * dt); me.tight = X.fo > 0 ? 0 : 1; if (w.net && !w.net.duo) me.tk = X.fo > 0 && !w.over ? DUEL.SURGE : 0;      // 人どうしの戦いでは、相手を遅くする代わりに自分が速くなる
}
/* 終わりの画面に出す段。続けて保てた高さと、いちばん高かった所から決める */
function grade(w) { const X = w.rush, K = X.keep, v = (K.T > 1 ? K.area / K.T : K.mo) * .7 + K.peak * .3; let r = 0; while (r < 4 && v >= STEPS[r]) r++; X.grade = RANK[r]; }
/* たまった집중を使う */
function dive(w) { const X = w && w.rush; if (!X || X.fo > 0 || X.keep.fo < 100 || !w.me.alive || w.over || w.cleared || w.rt?.hush) return false; X.fo = X.foT = DIVE; tell(w, 'dive'); return true; }

/* 今押せば完璧になるか */
const ripe = w => { const X = w.rush, A = X && X.atk; return !!(A && (A.st === 'wind' || A.st === 'fire') && A.left <= early(w) && A.left >= -LATE && !w.me.juke && !(X.cool > 0)); };

return { strayed, sway, goBy, foil, place, glide, feat, letFly, drop, send, dive, RANK, TIMES, STEPS, ripe, early, LATE, PLAN, TURN, on, step, wind, busy, mind, move, whip, ask, bite, unseen };
})();
