'use strict';
/* ==================================================================
   レーダーミサイルと、それを撃ち合う遠い戦い。2010~20년대 の機体(halls.js の3)が、どのモードでも使う。画面に出す物は scope.js
     撃つ側    自分のレーダー(機首から ±GIM 度)で捉えれば撃てる。撃った後も、ミサイルが自分で探し始めるまでは捉え続けて、行き先を送る。途中で見失えば、ミサイルは最後に聞いた所へ向かう
     ミサイル  行き先まで live(m)に近付くと、自分のレーダーに火を入れる(m.awake)。狙われた側に警報が鳴るのは、この時から
     避ける側  レーダーは、近付く速さの違いで機体と地面を見分けている。真横を向いて飛べば、地面と同じ速さになって消える(HIDE)。下へ降りながらだと、なお消えやすい。その間にまいたチャフにも引っ掛かる。まだ遠ければ、背を向けて走るだけでも届かない
   積んだミサイルの状態 A は missile.js の seek と同じ形。足した物は trk 捉え続けているか(弾が残っていなくても)、zone 0 届かない / 1 届く / 2 背を向けて逃げても届く、max と sure その境目の距離(m)
   ほかの人のミサイルは、狙われた人の端末で飛ばした物が本物。撃った人がだれを捉えているかは、姿に付いてくる印(versus.js の state の 256)と、相手の席(pack の g)で知る
   ================================================================== */
/* ミサイルの運動の値は missile.js と同じ。short 釦に書く短い名前。radar: 1  live 自分で探し始める距離  eye 探し始めた後に 5m² の物が見える距離  acq 見失った物を探せる幅(度)  chaff 横を向いた相手がまいたチャフに引っ掛かる割合 */
Object.assign(MISSILES, {
  aim120c: { name: NAMES.aim120c, m: 161, mp: 48, T: 11.5, burn: 7.5, S: .028, CL: 13, g: 30, tvc: 0, tau: .20, nav: 4.0, gim: 60, slew: 40, range: 32000, front: 1, fuse: 8, war: 18, life: 75, lock: 1, smoke: .34, len: 3.66, dia: .178, span: .447, radar: 1, live: 12000, eye: 15000, acq: 15, chaff: .10 },
  meteor: { name: NAMES.meteor, m: 190, mp: 62, T: 5.0, burn: 22, S: .032, CL: 12, g: 32, tvc: 0, tau: .20, nav: 4.0, gim: 60, slew: 40, range: 40000, front: 1, fuse: 8, war: 20, life: 85, lock: 1, smoke: .22, len: 3.65, dia: .178, span: .64, radar: 1, live: 12000, eye: 15000, acq: 15, chaff: .09 },
  nkmrm: { name: NAMES.nkmrm, short: NAMES.nkmrm_, m: 190, mp: 56, T: 12.0, burn: 7.5, S: .034, CL: 12, g: 28, tvc: 0, tau: .24, nav: 3.8, gim: 50, slew: 34, range: 28000, front: 1, fuse: 9, war: 22, life: 70, lock: 1, smoke: .55, len: 3.9, dia: .203, span: .67, radar: 1, live: 11000, eye: 12500, acq: 12, chaff: .14 }
});
for (const k of ['aim120c', 'meteor', 'nkmrm']) MISSILES[k].id = k;

const RADAR = (() => {
/* GIM レーダーの首振り(度)  LOCK 捉えるまで(秒)  KEEP 見えなくなっても覚えている間(秒)  HIDE 真横を向いた相手が消える、近付く速さ(m/s)  MEMO ミサイルが、見失った相手を探し続ける秒  NEAR これより近ければ、いつもの近い戦い(m) */
const GIM = 60, LOCK = 1.3, KEEP = .8, HIDE = 52, MEMO = 2.2, NEAR = 6500;
/* 機体ごとの [5m² の物を見付ける距離(m), 自分が正面から見える大きさ(m²), 横を向いた時の消えやすさ(1 がふつう。小さい機体や、妨害のうまい機体ほど大きい。勝率が揃うように合わせた値)] */
const SETS = { f16c: [78000, 3, .72], f15k: [95000, 12, .7], fa50: [58000, 1.2, 2.1], f35a: [92000, .004, 1.05], kf21: [84000, .8, .78], mig29: [66000, 5, 1.6] }, setOf = id => SETS[id] || [60000, 5, 1], big = id => Math.pow(setOf(id)[1] / 5, .25);
const sight = (by, t) => setOf(by)[0] * big(t);      // by のレーダーが t を見付ける距離
/* o に積んであるレーダーミサイル。無ければ null */
const of = o => o.rack ? o.rack.find(A => A.K.radar) || null : o.msl && o.msl.K.radar ? o.msl : null;
/* o が、だれかのレーダーに捉えられているか。by(撃った側)が o を捉えているか */
const tracks = (by, o) => { if (!by.alive) return false; if (by.net) return !!(by.bits_ & 256) && (!o || by.eye_ === undefined || by.eye_ === o.seat); const A = of(by); return !!(A && A.trk && (!o || A.of === o)); };
const spiked = (w, o) => w.all.filter(e => e.team !== o.team && e.alive && tracks(e, o));
/* o が、警報の鳴ったレーダーミサイルに追われているか */
const chased = (w, o) => w.missiles.some(m => m.K.radar && m.awake && m.tgt === o);
/* いままく物がチャフか(釦の名前と、飛び出す物の見た目)。熱を追うミサイルが来ていれば、いつでもフレア */
const foil = (w, o) => !w.missiles.some(m => m.tgt === o && !m.K.radar) && (chased(w, o) || w.all.every(e => e.team === o.team || !e.alive || len(sub(e.pos, o.pos)) > NEAR));
/* pos から見た t が、真横を向いて地面と見分けられなくなっているか。見上げる時は後ろが空なので、ほとんど消えない */
const gate = (pos, t) => HIDE * setOf(t.type)[2] * (t.pos[1] < pos[1] + 250 ? 1 : .35), slide = (t, dir) => Math.abs(dot(t.f, dir) * t.V), hidden = (pos, t, dir) => slide(t, dir) < gate(pos, t);

/* ---------- 届く距離 ---------- */
/* 高さごとに、向かってくる相手 on、撃たれた時から背を向けて走る相手 cold、ミサイルが探し始めてから背を向けた相手 sure に届く、いちばん遠い距離。初めて聞かれた時に1度だけ、実際に飛ばして確かめる */
const HIGH = [500, 3000, 6000, 10000], memo = {};
function runs(K, h, R, act) {
  const V = .85 * soundV(h), m = { pos: [0, h, 0], v: [0, 0, -V], t: 0, a: [0, 0, 0] }, dt = .15; let p = [0, h, -R], th = act === 'cold' ? PI : 0, best = 1e9;
  for (let i = 0; i < 620; i++) {
    const D = sub(p, m.pos), r = len(D); if (act === 'sure' && (r < K.live || th > 0)) th = Math.min(PI, th + 5 * G0 / V * dt); const f = [Math.sin(th), 0, Math.cos(th)], v = mul(f, V); p = mad(p, v, dt); boost(m, K, m.t > .4 ? add(chase(m, K, D, v), [0, loft(r), 0]) : null, dt);
    const d = len(sub(p, m.pos)); if (d < best) best = d; else if (m.t > 2 && d > best + 90 && r < 2500) return best < 60; if (m.t > K.burn && m.V < 290 + (act === 'on' ? 0 : 60)) return best < 60;
  } return false;
}
const loft = r => r > 13000 ? .55 * G0 : 0;      // 遠い間は、空気の薄い上の方を通る
function table(K) {
  return memo[K.id] || (memo[K.id] = HIGH.map(h => Object.fromEntries(['on', 'cold', 'sure'].map(act => { let a = 3000, b = 80000; for (let i = 0; i < 7; i++) { const c = (a + b) / 2; if (runs(K, h, c, act)) a = c; else b = c; } return [act, a]; }))));
}
/* o から t へ撃つ時の [届く距離, 逃げても届く距離] */
function reach(K, o, t) {
  const T = table(K), h = clamp((o.pos[1] + t.pos[1]) / 2, HIGH[0], HIGH[HIGH.length - 1]); let i = 0; while (i < HIGH.length - 2 && h > HIGH[i + 1]) i++; const k = (h - HIGH[i]) / (HIGH[i + 1] - HIGH[i]), at = q => lerp(T[i][q], T[i + 1][q], k), near = -dot(t.f, norm(sub(t.pos, o.pos))); return [lerp(at('cold'), at('on'), (near + 1) / 2), Math.min(at('sure'), lerp(at('cold'), at('sure'), clamp(near + 1, 0, 1)))];
}

/* ---------- 撃つ側 ---------- */
function seek(w, o, t, dt, A) {
  const K = A.K, P = sub(t.pos, o.pos), r = len(P), dir = mul(P, 1 / r), off = between(o.nose, dir), far = sight(o.type, t.type); if (A.of !== t) { A.of = t; A.lock = 0; } A.rest = Math.max(0, A.rest - dt); A.r = r; A.off = off; A.sig = 1; A.reach = far;
  const up = t.alive && !t.p.surf && o.alive && !(w.quiet > w.t), side = up && hidden(o.pos, t, dir), see = up && r < far && off < GIM * DEG && !side && !groundBetween(o.pos, t.pos);
  A.why = !up || !A.n ? '' : r >= far ? 'dim' : off >= GIM * DEG ? 'off' : side ? 'side' : ''; if (see) { A.lock = Math.min(1, A.lock + dt / LOCK); A.gone = 0; } else if ((A.gone = (A.gone || 0) + dt) > KEEP || !up) A.lock = A.lock >= 1 ? 0 : Math.max(0, A.lock - dt * 2);
  A.trk = A.lock >= 1; A.on = A.trk && A.n > 0; if ((A.look = (A.look || 0) - dt) <= 0) { A.look = .25; [A.max, A.sure] = reach(K, o, t); } A.zone = r < A.sure ? 2 : r < A.max ? 1 : 0;
}

/* ---------- 飛んでいるミサイル ---------- */
/* 誘導の要求加速度を返す。m.idea は、相手がいると思っている所と速さ */
function guide(w, m, dt) {
  const K = m.K, t = m.prey; if (!m.tgt) return null; if (!t.alive) { lose(m, 'gone'); return null; } const tv = mul(t.f, t.V), D = sub(t.pos, m.pos), r = len(D), dir = mul(D, 1 / r), I = m.idea || (m.idea = { p: t.pos, v: tv }), nose = norm(m.v), off = between(nose, dir);
  if (!m.awake && m.t > .8 && len(sub(I.p, m.pos)) < K.live) { m.awake = 1; m.woke = w.t; w.fx.push({ k: 'awake', m }); }
  const near = r < K.eye * big(t.type), clear = m.awake && near && off < K.gim * DEG && !groundBetween(m.pos, t.pos), side = hidden(m.pos, t, dir); let see = false;
  if (clear && (m.dark || 0) < .25) see = !side; else if (clear) see = !side && between(norm(sub(I.p, m.pos)), dir) < K.acq * DEG; if (!see && !(m.awake && near) && tracks(m.by, t)) see = true;      // まだ自分で見えない間は、母機から聞く
  if (see) { I.p = t.pos; I.v = tv; m.dark = m.seek = 0; } else { I.p = mad(I.p, I.v, dt); m.dark = (m.dark || 0) + dt; if (m.awake && near && (m.seek = (m.seek || 0) + dt) > MEMO) lose(m, off > K.gim * DEG ? 'gimbal' : m.seek < m.dark - 1.5 ? 'link' : 'notch'); }
  const P = sub(I.p, m.pos), d = len(P); m.hid = m.awake && near && side; m.eta = r / Math.max(60, dot(sub(m.v, tv), dir)); if (t === w.me) m.ripe = m.awake && m.eta < 9 && slide(t, dir) < gate(m.pos, t) * 2.4 ? 1 : 0;      // ripe: チャフのまき時
  if (m.awake && near) for (const f of w.flares) if (f.by === t && f.t < 1 && !f.ask[m.id] && m.tgt) { f.ask[m.id] = 1; const k = slide(t, dir) / gate(m.pos, t), p = K.chaff * clamp(1.5 - k / 2, .05, 1) * Math.pow(.86, m.tried++); if (w.rnd() < p) lose(m, 'chaff'); }
  return m.t > .5 ? add(chase(m, K, P, I.v), [0, loft(d), 0]) : null;
}
/* 避ける向き。ミサイルから見て真横の、いまの進む向きに近い方へ、少し降りながら */
function beam(o, m, side = 0) {
  const d = horiz(sub(m.pos, o.pos)), r = cross(d, UP), s = side || Math.sign(dot(o.f, r)) || 1, room = o.pos[1] - o.ground; return norm(add(mul(r, s), mul(UP, room > 1500 ? -.16 : room > 700 ? -.05 : .04)));
}

/* ---------- 遠い戦いの飛ばし方 ----------
   撃つ、撃ったら斜めを向いて(近付き過ぎずに)行き先を送る、警報が鳴ったら真横を向くか逃げる、をくり返す。近付いたら null を返して、いつもの近い戦いに任せる
   人の代わりに飛ばす相手(versus.js の brain と hands)も、機械の相手と僚機(ai.js の aloof)も、これで決める
   me 飛ばす機体  e 狙う相手  m 覚え書きを置く所(m.far)  rnd 乱数  free いま撃ってよいか
   q.wit 警報に気付いて動ける割合。うまい人ほど、引き付けてから撃つ(nerve 届く距離の何割で撃つか)  q.dare 1発目を撃つ距離を、腕とは別に決める時の、その割合  q.pause 次を撃つまで(秒)  q.turn 撃った後に機首を外す角度(度)
   返す物: d 機首を向けたい方  flare チャフをまく  msl 撃つ */
function plan(w, me, e, m, { wit = .5, dare = 1.02 - .62 * wit, pause = 6, turn = 46 }, rnd, dt, free = true) {
  if (!e.alive || me.stall) return null; const B = m.far?.of === e ? m.far : m.far = { ...m.far, of: e, shot: -99, nerve: 0, way: 0 }, A = of(me), s = aimAt(me, e, 0);
  const near = inbound(w, me), mis = near && near.m.K.radar ? near.m : null; if (mis && B.id !== mis.id) Object.assign(B, { id: mis.id, at: w.t + (rnd() < wit + .1 ? .4 + 1.2 * rnd() : 3 + 3 * rnd()), run: mis.r0 > reach(mis.K, mis.by, me)[1] * 1.1 && rnd() < wit, side: 0, slop: (rnd() - .5) * (1 - wit) * .9, pop: .3 });
  if (mis && w.t > B.at) {
    const to = sub(me.pos, mis.pos), dir = norm(to); B.side ||= Math.sign(dot(me.f, cross(horiz(mul(to, -1)), UP))) || (rnd() < .5 ? -1 : 1); B.pop -= dt; const flare = !B.run && me.flares > 0 && B.pop <= 0 && slide(me, dir) < gate(mis.pos, me) * 2.4; if (flare) B.pop = .6 + .8 * rnd();
    return { d: B.run ? [dir[0], -.06, dir[2]] : spin(beam(me, mis, B.side), UP, B.slop), flare };
  }
  if (s.r < 7500 || !A) return null; const up = clamp((e.pos[1] - me.pos[1]) / s.r, -.3, .3), mine = w.missiles.filter(a => a.by === me && a.K.radar && a.tgt && a.prey === e), dim = sight(e.type, me.type) * 1.15;
  if (mine.some(a => !a.awake)) { B.way ||= rnd() < .5 ? -1 : 1; const d = spin(horiz(s.dir), UP, -B.way * turn * DEG); return { d: [d[0], up, d[2]] }; } B.way = 0;
  B.nerve ||= clamp(dare + .2 * (rnd() - .5), .45, .97); const shot = free && A.on && s.r < (B.shot < 0 && dim > A.sure * 1.2 ? A.max * B.nerve : A.sure) && w.t - B.shot > pause;      // 1発目だけは遠くから撃って、相手に避けさせる。後は逃げても届く所まで待つ。相手のレーダーに映りにくい機体は、1発目から待てる
  if (shot) { B.shot = w.t; B.nerve = 0; } return { d: [s.dir[0], up + (s.r > 20000 ? .05 : 0), s.dir[2]], msl: shot };
}
const turnTo = (o, d) => { const h = horiz(o.f), g = horiz(d), a = Math.atan2(dot(g, cross(h, UP)), dot(g, h)); return { x: clamp(a * 1.8, -1, 1), y: clamp((clamp(d[1], -.5, .5) - o.f[1]) * 3, -.6, .7) }; };
/* 人の代わりに、スティックで飛ばす */
function fly(w, m, q, dt) { const k = plan(w, w.me, w.foe, m, { wit: q.wit }, m.rnd, dt); return k && { ...turnTo(w.me, k.d), quick: 10, help: 0, thr: 1, flare: k.flare, msl: k.msl }; }
return { GIM, NEAR, SETS, sight, of, tracks, spiked, chased, foil, slide, gate, hidden, reach, table, seek, guide, beam, plan, fly };
})();
